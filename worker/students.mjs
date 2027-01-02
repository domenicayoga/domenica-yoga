import {clubAccessFromGrants,clubAccess} from './sales.mjs';
import {mergeAccess,ensureClub} from './club.mjs';
import {isStudioAdmin} from './policy.mjs';
import {rootEditorRows} from './root-editor.mjs';
const DAY=86400, now=()=>Math.floor(Date.now()/1000), q=(e,s,...a)=>e.DB.prepare(s).bind(...a);
const need=(v,code='invalid',status=400)=>{if(!v)throw Object.assign(Error(code),{code,status})};
const emailOf=u=>u?.emailAddresses?.find(x=>x.id===u.primaryEmailAddressId)?.emailAddress?.trim().toLowerCase()||'';
const verified=u=>!!u?.emailAddresses?.some(x=>x.id===u.primaryEmailAddressId&&x.verification?.status==='verified')&&!u.banned&&!u.locked;
const email=v=>{const s=String(v||'').trim().toLowerCase();need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)&&s.length<=254);return s};
const trim=(x,n)=>{const s=String(x??'').trim();need(s.length<=n);return s};
const group=(list,key)=>{const m=new Map();for(const r of list){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
async function rows(e,sql,...args){const result=await q(e,sql,...args).all();return result.results||[]}
async function optional(e,sql,warnings,source){try{return await rows(e,sql)}catch(err){if(!/no such table/i.test(String(err.message)))throw err;if(source)warnings.push(source);return []}}
async function ensure(e){await q(e,`CREATE TABLE IF NOT EXISTS student_crm(email TEXT PRIMARY KEY COLLATE NOCASE,first_name TEXT,last_name TEXT,phone TEXT NOT NULL DEFAULT '',telegram TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',updated_at INTEGER NOT NULL)`).run()}
const course={'healthy-body-stage-1':'ROOT','movement-club':'FLOW','life':'LIFE'};
const state=(r,at)=>!r?'none':r.revoked?'revoked':r.starts_at>at?'upcoming':r.ends_at<=at?'expired':'active';
const currentMonth=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
export async function studentsList(e,a){
 await ensure(e);await ensureClub(e);
 const warnings=[],users=[];let offset=0;
 while(true){const page=await a.clerk.users.getUserList({limit:100,offset});if(page.totalCount>2000)need(false,'students_limit',413);users.push(...page.data);need(users.length<=2000,'students_limit',413);offset+=page.data.length;if(offset>=page.totalCount||!page.data.length)break}
 const at=now(),month=currentMonth();
 const [profiles,root,manual,grants,orders,rootProgress,prep,flow,legacy,workouts,recordings,manualPayments,refunds,lessonRows,meta]=await Promise.all([
 rows(e,'SELECT * FROM student_crm'),rows(e,'SELECT * FROM enrollments'),rows(e,'SELECT * FROM club_manual_access'),
 optional(e,`SELECT g.user_id,o.paid_at,g.access_days FROM sales_access_grants g JOIN sales_orders o USING(order_reference) LEFT JOIN sales_refund_decisions d USING(order_reference) WHERE g.course_id='movement-club' AND o.course_id='movement-club' AND g.user_id=o.user_id AND g.status='applied' AND o.paid_at IS NOT NULL AND (d.action IS NULL OR d.action='keep') ORDER BY o.paid_at,o.order_reference`,warnings,'FLOW: недоступні дані оплачених доступів'),
 optional(e,`SELECT order_reference,email,user_id,course_id,amount_minor,currency,status,provider_status,paid_at,created_at FROM sales_orders`,warnings,'Продажі: джерело недоступне'),
 rows(e,'SELECT user_id,lesson_id,completed_at FROM progress'),optional(e,'SELECT user_id,completed_at FROM prep_progress',warnings,'ROOT: недоступний прогрес підготовки'),
 optional(e,'SELECT user_id,month,slot,completed_at FROM flow_progress',warnings,''),
 optional(e,'SELECT user_id,recording_id,completed_at FROM flow_recording_progress',warnings,''),
 optional(e,"SELECT month,slot,title FROM flow_workouts WHERE published=1 AND video_uid<>''",warnings,''),rows(e,"SELECT id,title,recorded_at FROM club_recordings WHERE published=1 AND video_uid<>''"),
 optional(e,"SELECT payload FROM overview_inputs WHERE kind='Transactions'",warnings,''),
 optional(e,`SELECT ev.order_reference,MAX(ev.received_at) AS refunded_at FROM sales_payment_events ev JOIN sales_orders o USING(order_reference) WHERE ev.transaction_status IN ('Refunded','Voided') AND ev.amount_minor=o.amount_minor AND ev.currency=o.currency AND ev.received_at>=o.paid_at GROUP BY ev.order_reference`,warnings,'Продажі: недоступні фактичні повернення'),
 rows(e,'SELECT id,title_ua,title_en,title_fr FROM lessons'),rootEditorRows(e.DB)
 ]);
 const rootByEmail=new Map(root.map(r=>[r.email.toLowerCase(),r])),rootById=new Map(root.filter(r=>r.user_id).map(r=>[r.user_id,r]));
 const prof=new Map(profiles.map(r=>[r.email.toLowerCase(),r])),man=new Map(manual.map(r=>[r.user_id,r])),grantById=group(grants,r=>r.user_id),orderById=group(orders,r=>r.user_id),orderByEmail=group(orders,r=>String(r.email||'').toLowerCase()),rprog=group(rootProgress,r=>r.user_id),pprog=group(prep,r=>r.user_id),fprog=group(flow,r=>r.user_id),lprog=group(legacy,r=>r.user_id);
 const archived=new Set(meta.filter(x=>x.root_archived).map(x=>x.lesson_id)),order=new Map(meta.map(x=>[x.lesson_id,x.root_order]));
 const lessons=lessonRows.filter(l=>!archived.has(l.id)).sort((x,y)=>(order.get(x.id)||x.id)-(order.get(y.id)||y.id));
 const actualRefund=new Set(refunds.map(r=>r.order_reference));const manualTx=manualPayments.map(r=>JSON.parse(r.payload));const manualByEmail=group(manualTx,r=>String(r.client_id||'').toLowerCase());
 const registered=new Set(users.map(emailOf)),records=[];
 const contactEmails=new Set([...root.map(r=>r.email.toLowerCase()),...profiles.map(r=>r.email),...orders.map(r=>String(r.email||'').toLowerCase()),...manual.map(r=>r.email.toLowerCase()),...manualTx.map(r=>String(r.client_id||'').toLowerCase()).filter(x=>x.includes('@'))]);
 function build(u,mail){
  const id=u?.id||null,profile=prof.get(mail)||{},eligible=!!u&&verified(u);
  const byEmail=rootByEmail.get(mail),r=(id&&rootById.get(id))||(!byEmail?.user_id||byEmail.user_id===id?byEmail:null),paid=clubAccessFromGrants(grantById.get(id)||[],at),m=man.get(id),fa=mergeAccess(paid,m,at);
  const rdone=rprog.get(id)||[],prepDone=pprog.get(id)||[],fdone=fprog.get(id)||[],ldone=lprog.get(id)||[];
  const completedIds=new Set(rdone.map(v=>v.lesson_id)),validDone=lessons.filter(l=>completedIds.has(l.id)).length;
  const monthly=workouts.filter(w=>w.month===month),monthlyLegacy=recordings.filter(v=>v.recorded_at<=at&&new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).format(new Date(v.recorded_at*1000)).slice(0,7)===month);
  const monthlyDone=monthly.filter(w=>fdone.some(x=>x.month===month&&x.slot===w.slot)).length+monthlyLegacy.filter(w=>ldone.some(x=>x.recording_id===w.id)).length;
  const count=monthly.length+monthlyLegacy.length,knownActivity=Math.max(0,...[...rdone,...prepDone,...fdone,...ldone].map(x=>x.completed_at)),last=Math.max(knownActivity,Math.floor(Number(u?.lastActiveAt||u?.lastSignInAt||0)/1000));
  const orderRows=[...new Map([...(orderByEmail.get(mail)||[]),...(id?orderById.get(id)||[]:[])].map(o=>[o.order_reference,o])).values()];
  const finance={};for(const p of ['ROOT','FLOW','LIFE']){
   const list=orderRows.filter(o=>course[o.course_id]===p),realIds=new Set(list.map(o=>o.order_reference)),external=[...(manualByEmail.get(mail)||[]),...(id?manualByEmail.get(id.toLowerCase())||[]:[])].filter(o=>o.product===p&&!realIds.has(o.transaction_id));
   const uah=list.filter(o=>o.currency==='UAH'),gross=uah.filter(o=>o.paid_at).reduce((n,o)=>n+o.amount_minor/100,0)+external.filter(o=>o.status==='paid').reduce((n,o)=>n+o.amount_uah,0);
   const refunded=uah.filter(o=>o.paid_at&&actualRefund.has(o.order_reference)).reduce((n,o)=>n+o.amount_minor/100,0)+external.filter(o=>o.status==='refunded').reduce((n,o)=>n+o.amount_uah,0);
   const pending=uah.some(o=>o.status==='pending'&&!o.paid_at),hasPaid=uah.some(o=>o.paid_at)||external.some(o=>o.status==='paid'),hasRefund=refunded>0;
   finance[p]={gross,refunded,status:hasPaid?(gross<=refunded&&hasRefund?'refunded':hasRefund?'partial_refund':pending?'paid_pending':'paid'):pending?'pending':'none',other_currency:list.some(o=>o.currency!=='UAH'),orders:list.length,external:external.length};
  }
  const access={ROOT:{state:state(r,at),start:r?.starts_at??null,end:r?.ends_at??null,email:r?.email||mail,done:validDone,total:lessons.length,completed:validDone===lessons.length&&lessons.length>0,has:!!r,ids:[...completedIds]},FLOW:{state:fa.state,start:fa.start??null,end:fa.end??null,paidState:paid.state,manual:!!m,manualRevoked:!!m?.revoked,manualEnd:m?.ends_at??null,items:[...monthly.map(w=>({slot:w.slot,title:w.title,done:fdone.some(x=>x.month===month&&x.slot===w.slot)})),...monthlyLegacy.map(w=>({recording_id:w.id,title:w.title,done:ldone.some(x=>x.recording_id===w.id)}))],has:!!m||paid.state!=='none',done:monthlyDone,total:count,month,completed:false},LIFE:{state:'none',has:false,done:null,total:null}};
  if(m?.revoked&&paid.state!=='active'&&paid.state!=='upcoming'&&fa.state!=='active')access.FLOW.state='revoked';
  return {id,email:mail,registered:!!u,eligible,first_name:profile.first_name??u?.firstName??'',last_name:profile.last_name??u?.lastName??'',phone:profile.phone||'',telegram:profile.telegram||'',note:profile.note||'',last_active:last||null,access,finance};
 }
 for(const u of users){const mail=emailOf(u);if(mail&&!isStudioAdmin(u)){records.push(build(u,mail));contactEmails.delete(mail)}}
 for(const mail of contactEmails)if(mail&&!registered.has(mail))records.push(build(null,mail));
 return {students:records,lessons,month,now:at,warnings};
}
export async function studentProfile(e,a,b){
 await ensure(e);const mail=email(b.email);
 if(b.id){const u=await a.clerk.users.getUser(String(b.id));need(emailOf(u)===mail&&!isStudioAdmin(u),'invalid')}
 const tg=trim(b.telegram,80).replace(/^@/,'');need(!tg||/^[A-Za-z0-9_]{5,32}$/.test(tg));
 await q(e,`INSERT INTO student_crm(email,first_name,last_name,phone,telegram,note,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET first_name=excluded.first_name,last_name=excluded.last_name,phone=excluded.phone,telegram=excluded.telegram,note=excluded.note,updated_at=excluded.updated_at`,mail,trim(b.first_name,80),trim(b.last_name,80),trim(b.phone,80),tg,trim(b.note,4000),now()).run();return {ok:true};
}
export async function studentFlowExtend(e,a,b){
 const u=await a.clerk.users.getUser(String(b.id||''));need(verified(u)&&!isStudioAdmin(u)&&emailOf(u)===email(b.email),'invalid');
 await ensureClub(e);const at=now(),paid=await clubAccess(e,{id:u.id}),m=await q(e,'SELECT * FROM club_manual_access WHERE user_id=?',u.id).first(),effective=mergeAccess(paid,m,at);
 need(effective.state==='active'||effective.state==='upcoming','invalid');
 need(effective.end===b.previous_end,'access_changed',409);
 const end=effective.end+14*DAY;
 await q(e,`INSERT INTO club_manual_access(user_id,email,starts_at,ends_at,revoked,updated_at,actor) VALUES(?,?,?,?,0,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,starts_at=excluded.starts_at,ends_at=excluded.ends_at,revoked=0,updated_at=excluded.updated_at,actor=excluded.actor`,u.id,emailOf(u),effective.start,end,at,a.email).run();return {ok:true};
}
export async function studentRootProgress(e,a,b){
 const u=await a.clerk.users.getUser(String(b.id||''));need(verified(u)&&!isStudioAdmin(u)&&emailOf(u)===email(b.email));const id=Number(b.lesson_id);need(Number.isInteger(id)&&id>=1&&id<=40&&typeof b.complete==='boolean');
 need(await q(e,'SELECT email FROM enrollments WHERE user_id=? OR (user_id IS NULL AND email=?)',u.id,emailOf(u)).first());need(!(await rootEditorRows(e.DB)).some(r=>r.lesson_id===id&&r.root_archived));
 if(b.complete)await q(e,'INSERT OR IGNORE INTO progress(user_id,lesson_id,completed_at) VALUES(?,?,?)',u.id,id,now()).run();else await q(e,'DELETE FROM progress WHERE user_id=? AND lesson_id=?',u.id,id).run();return {ok:true};
}

export async function studentFlowRestore(e,a,b){
 const u=await a.clerk.users.getUser(String(b.id||''));need(verified(u)&&!isStudioAdmin(u)&&emailOf(u)===email(b.email));
 await ensureClub(e);const r=await q(e,'UPDATE club_manual_access SET revoked=0,updated_at=?,actor=? WHERE user_id=? AND revoked=1 AND ends_at=? AND ends_at>?',now(),a.email,u.id,b.previous_end,now()).run();need(r.meta?.changes===1,'access_changed',409);return {ok:true};
}
export async function studentFlowProgress(e,a,b){
 const u=await a.clerk.users.getUser(String(b.id||''));need(verified(u)&&!isStudioAdmin(u)&&emailOf(u)===email(b.email)&&typeof b.complete==='boolean'&&b.month===currentMonth());
 await ensureClub(e);const paid=await clubAccess(e,{id:u.id}),m=await q(e,'SELECT * FROM club_manual_access WHERE user_id=?',u.id).first();need(m||paid.state!=='none');
 if(b.recording_id){await q(e,'CREATE TABLE IF NOT EXISTS flow_recording_progress(user_id TEXT NOT NULL,recording_id TEXT NOT NULL,completed_at INTEGER NOT NULL,PRIMARY KEY(user_id,recording_id))').run();const id=trim(b.recording_id,60);const r=await q(e,"SELECT recorded_at FROM club_recordings WHERE id=? AND published=1 AND video_uid<>'' AND recorded_at<=?",id,now()).first();need(r&&new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).format(new Date(r.recorded_at*1000)).slice(0,7)===b.month);if(b.complete)await q(e,'INSERT OR IGNORE INTO flow_recording_progress(user_id,recording_id,completed_at) VALUES(?,?,?)',u.id,id,now()).run();else await q(e,'DELETE FROM flow_recording_progress WHERE user_id=? AND recording_id=?',u.id,id).run()}
 else{const slot=Number(b.slot);need(Number.isInteger(slot)&&slot>=1&&slot<=12&&await q(e,"SELECT slot FROM flow_workouts WHERE month=? AND slot=? AND published=1 AND video_uid<>''",b.month,slot).first());if(b.complete)await q(e,'INSERT OR IGNORE INTO flow_progress(user_id,month,slot,completed_at) VALUES(?,?,?,?)',u.id,b.month,slot,now()).run();else await q(e,'DELETE FROM flow_progress WHERE user_id=? AND month=? AND slot=?',u.id,b.month,slot).run()}return {ok:true};
}
