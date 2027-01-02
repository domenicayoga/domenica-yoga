import {studentsList} from './students.mjs';
function check(ok){if(!ok)throw Object.assign(Error('invalid'),{status:400,code:'invalid'})}
function date(s){check(typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s);return s}
export async function attendance(env,a,b){
 check(a.admin&&b);const day=date(b.day),db=env.DB;
 const q=(s,...args)=>args.length?db.prepare(s).bind(...args):db.prepare(s);
 await db.batch([q('CREATE TABLE IF NOT EXISTS life_periods(student TEXT, start TEXT, end TEXT, actor TEXT, PRIMARY KEY(student,start))'),q('CREATE TABLE IF NOT EXISTS life_visits(student TEXT, day TEXT, actor TEXT, PRIMARY KEY(student,day))')]);
 const {students,warnings}=await studentsList(env,a);
 const paid=students.filter(s=>s.email&&s.finance.LIFE.gross>s.finance.LIFE.refunded&&['paid','paid_pending','partial_refund'].includes(s.finance.LIFE.status));
 const key=s=>s.email.toLowerCase();
 const student=paid.find(s=>key(s)===b.student);
 if(b.action==='period'){
  check(student&&date(b.start)<=date(b.end));
  await q('INSERT OR REPLACE INTO life_periods VALUES(?,?,?,?)',b.student,b.start,b.end,a.id).run()
 }else if(b.action==='mark'){
  check(student&&typeof b.present==='boolean'&&day<=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date()));
  check(await q('SELECT 1 FROM life_periods WHERE student=? AND start<=? AND end>=?',b.student,day,day).first());
  await (b.present?q('INSERT OR REPLACE INTO life_visits VALUES(?,?,?)',b.student,day,a.id):q('DELETE FROM life_visits WHERE student=? AND day=?',b.student,day)).run()
 }else check(b.action==='list');
 const [p,v]=await db.batch([q('SELECT * FROM life_periods ORDER BY start DESC'),q('SELECT student,day FROM life_visits ORDER BY day DESC')]);
 return {warning:!!warnings.length,rows:paid.map(s=>{
 const id=key(s),periods=p.results.filter(x=>x.student===id),active=periods.find(x=>x.start<=day&&x.end>=day),period=active||periods[0];
 return {id,email:s.email,name:[s.first_name,s.last_name].filter(Boolean).join(' ')||s.email,active:!!active,start:period?.start,end:period?.end,dates:v.results.filter(x=>x.student===id).map(x=>x.day)}
 })}
}
