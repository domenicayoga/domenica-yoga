const products=['ROOT','FLOW','LIFE'];
const courseMap={'healthy-body-stage-1':'ROOT','movement-club':'FLOW','life':'LIFE'};
const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const day=n=>n?dateFmt.format(new Date(Number(n)*1000)):null;
const fail=(code,status=400)=>{throw Object.assign(new Error(code),{code,status})};
const fmtDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)fail('overview_invalid_date');return s};
const str=(v,max=200)=>{const s=String(v??'').trim();if(!s||s.length>max)fail('overview_invalid_field');return s};
const num=(v,max=1e10,integer=false)=>{if(v===''||v==null||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>max||(integer&&!Number.isInteger(Number(v))))fail('overview_invalid_number');return Number(v)};
const prod=(v,all=false)=>{if(!products.includes(v)&&!(all&&v==='ALL'))fail('overview_invalid_product');return v};
const week=w=>{if(!/^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/.test(w))fail('overview_invalid_week');const y=Number(w.slice(0,4)),n=Number(w.slice(6)),d=new Date(Date.UTC(y,0,4));d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7)+(n-1)*7+3);if(d.getUTCFullYear()!==y)fail('overview_invalid_week');return w};
const kinds=['Transactions','Costs','Funnel','Activity'];
function validate(kind,r){
 if(!r||typeof r!=='object')fail('overview_invalid_field');
 let x,id;
 if(kind==='Transactions'){
  const status=str(r.status);if(!['paid','refunded','pending_refund'].includes(status))fail('overview_invalid_status');
  x={transaction_id:str(r.transaction_id),date:fmtDate(r.date),client_id:str(r.client_id).toLowerCase(),product:prod(r.product),amount_uah:num(r.amount_uah),fee_uah:r.fee_uah===''||r.fee_uah==null?null:num(r.fee_uah),status};
  id=JSON.stringify([x.transaction_id,status]);
 }else if(kind==='Costs'){
  const month=str(r.month);fmtDate(month+'-01');
  x={month,product:prod(r.product,true),ad_spend_uah:num(r.ad_spend_uah),fixed_cost_uah:num(r.fixed_cost_uah)};id=JSON.stringify([month,x.product]);
 }else if(kind==='Funnel'){
  x={period:week(str(r.period)),product:prod(r.product),...Object.fromEntries(['traffic','leads','orders','paid','completed'].map(k=>[k,num(r[k],1e9,true)]))};if([x.traffic,x.leads,x.orders,x.paid].some((v,i)=>v<[x.leads,x.orders,x.paid,x.completed][i]))fail('overview_invalid_funnel');id=JSON.stringify([x.period,x.product]);
 }else if(kind==='Activity'){
  x={client_id:str(r.client_id).toLowerCase(),product:prod(r.product),start_date:fmtDate(r.start_date),last_active_date:r.last_active_date?fmtDate(r.last_active_date):null,progress_pct:r.progress_pct===''||r.progress_pct==null?null:num(r.progress_pct,100)};
  if(x.last_active_date&&x.last_active_date<x.start_date)fail('overview_invalid_date');id=JSON.stringify([x.client_id,x.product,x.start_date]);
 }else fail('overview_invalid_kind');
 return {id,...x};
}
async function ensure(db){await db.prepare('CREATE TABLE IF NOT EXISTS overview_inputs (kind TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(kind,id))').run()}
async function rows(db,sql,...args){const result=await db.prepare(sql).bind(...args).all();return result.results||[]}
async function optional(db,sql,warnings,source){try{return await rows(db,sql)}catch(e){if(!/no such table/i.test(String(e.message)))throw e;warnings.push(source);return []}}
export async function overviewSave(db,b){
 if(!kinds.includes(b.kind))fail('overview_invalid_kind');await ensure(db);
 if(b.remove){await db.prepare('DELETE FROM overview_inputs WHERE kind=? AND id=?').bind(b.kind,str(b.remove,1000)).run();return {ok:true}}
 if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100)fail('overview_invalid_rows');
 const checked=b.rows.map(r=>validate(b.kind,r));const statements=checked.map(r=>db.prepare('INSERT INTO overview_inputs(kind,id,payload,updated_at) VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at').bind(b.kind,r.id,JSON.stringify(r),Math.floor(Date.now()/1000)));
 if(b.replace_id&&checked.length===1&&b.replace_id!==checked[0].id)statements.unshift(db.prepare('DELETE FROM overview_inputs WHERE kind=? AND id=?').bind(b.kind,str(b.replace_id,1000)));
 await db.batch(statements);return {ok:true};
}
export async function overviewData(db){
 await ensure(db);const warnings=[];
 const inputs=Object.fromEntries(kinds.map(k=>[k,[]]));
 for(const r of await rows(db,'SELECT kind,payload FROM overview_inputs ORDER BY kind,id LIMIT 20001')){
  if(inputs[r.kind])inputs[r.kind].push(JSON.parse(r.payload));
 }
 if(Object.values(inputs).flat().length>20000)fail('overview_data_limit',413);
 const orders=await optional(db,`SELECT order_reference,course_id,email,user_id,amount_minor,currency,paid_at FROM sales_orders WHERE paid_at IS NOT NULL AND paid_at>0 LIMIT 20001`,warnings,'Оплати WayForPay недоступні');
 if(orders.length>20000)fail('overview_data_limit',413);
 const payments=await optional(db,`SELECT e.order_reference,MIN(e.received_at) AS refunded_at FROM sales_payment_events e JOIN sales_orders o ON o.order_reference=e.order_reference WHERE e.transaction_status IN ('Refunded','Voided') AND e.amount_minor=o.amount_minor AND e.currency=o.currency AND e.received_at>=o.paid_at GROUP BY e.order_reference`,warnings,'Фактичні повернення WayForPay недоступні');
 const requests=await optional(db,`SELECT order_reference,amount_minor,currency,created_at,updated_at,state FROM sales_refund_requests WHERE state IN ('requested','unknown','processing','confirmed') ORDER BY updated_at`,warnings,'Заявки на повернення недоступні');
 const refunds=new Map(payments.map(r=>[r.order_reference,r.refunded_at]));
 const pending=new Map(),confirmed=new Map();for(const r of requests){if(r.state==='confirmed')confirmed.set(r.order_reference,r);else pending.set(r.order_reference,r)}
 const transactions=[];const activity=[];const flowStarts=new Map();
 for(const o of orders){
  const product=courseMap[o.course_id];if(!product||o.currency!=='UAH'){warnings.push('Інші продукти або валюти не включені');continue}
  const client_id=String(o.email||o.user_id||o.order_reference).toLowerCase(),base={transaction_id:o.order_reference,client_id,product,amount_uah:Number(o.amount_minor)/100,fee_uah:null,automatic:true};
  transactions.push({...base,date:day(o.paid_at),status:'paid'});
  const refund=refunds.get(o.order_reference),confirmedRequest=confirmed.get(o.order_reference),request=pending.get(o.order_reference);
  if(refund)transactions.push({...base,date:day(refund),status:'refunded'});
  else if(confirmedRequest&&confirmedRequest.currency==='UAH')transactions.push({...base,amount_uah:Number(confirmedRequest.amount_minor)/100,date:day(confirmedRequest.updated_at||confirmedRequest.created_at),status:'refunded'});
  else if(request&&request.currency==='UAH')transactions.push({...base,amount_uah:Number(request.amount_minor)/100,date:day(request.created_at),status:'pending_refund'});
  if(product==='FLOW'&&(!flowStarts.has(client_id)||o.paid_at<flowStarts.get(client_id).start)){flowStarts.set(client_id,{client_id,user_id:o.user_id,start:o.paid_at})}
 }
 const prices={};for(const p of await optional(db,`SELECT course_id,price_minor,currency FROM sales_products WHERE active=1`,warnings,'Ціни продуктів недоступні'))if(courseMap[p.course_id]&&p.currency==='UAH'){const product=courseMap[p.course_id];(prices[product]??=[]).push(Number(p.price_minor)/100)}
 const root=await optional(db,`SELECT e.email,e.user_id,e.starts_at,(SELECT MAX(completed_at) FROM progress WHERE user_id=e.user_id AND completed_at>=e.starts_at) AS workout_at,(SELECT MAX(completed_at) FROM prep_progress WHERE user_id=e.user_id AND completed_at>=e.starts_at) AS prep_at,(SELECT COUNT(*) FROM progress WHERE user_id=e.user_id AND completed_at>=e.starts_at) AS completed FROM enrollments e`,warnings,'Прогрес ROOT недоступний');
 for(const r of root)activity.push({client_id:String(r.email||r.user_id).toLowerCase(),product:'ROOT',start_date:day(r.starts_at),last_active_date:day(Math.max(r.workout_at||0,r.prep_at||0)),progress_pct:Math.min(100,r.completed/40*100),automatic:true});
 for(const r of await optional(db,'SELECT email,user_id,starts_at FROM club_manual_access WHERE revoked=0',warnings,'Ручні доступи FLOW недоступні')){const client_id=String(r.email||r.user_id).toLowerCase();if(!flowStarts.has(client_id)||r.starts_at<flowStarts.get(client_id).start)flowStarts.set(client_id,{client_id,user_id:r.user_id,start:r.starts_at})}
 const flowTimes=new Map();for(const table of ['flow_progress','flow_recording_progress'])for(const r of await optional(db,'SELECT user_id,MAX(completed_at) AS active FROM '+table+' GROUP BY user_id',warnings,'Прогрес FLOW недоступний'))flowTimes.set(r.user_id,Math.max(flowTimes.get(r.user_id)||0,r.active||0));
 for(const r of flowStarts.values()){const a=flowTimes.get(r.user_id)||0;activity.push({client_id:r.client_id,product:'FLOW',start_date:day(r.start),last_active_date:a>=r.start?day(a):null,progress_pct:null,automatic:true})}
 return {today:day(Date.now()/1000),transactions,activity,prices,inputs,warnings:[...new Set(warnings)]};
}
