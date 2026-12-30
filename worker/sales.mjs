import { createHmac, timingSafeEqual } from 'node:crypto';
const ORIGIN='https://domenicayoga.com', COURSE='healthy-body-stage-1', CLUB='movement-club', DAY=86400;
const now=()=>Math.floor(Date.now()/1000);
const fail=(code,status=400)=>{throw Object.assign(Error(code),{code,status})};
const need=(v,code='invalid',status=400)=>{if(!v)fail(code,status)};
const q=(e,s,...a)=>e.DB.prepare(s).bind(...a);
const langs=['ua','en','fr'];
const products=[['stage1-course','course','ROOT.','ROOT.','ROOT.',90],['stage1-extension','extension','Продовження доступу','Access extension','Prolongation de l’accès',30]];
const configured=e=>!!e.WAYFORPAY_MERCHANT_ACCOUNT&&!!e.WAYFORPAY_SECRET_KEY;
const ready=e=>configured(e)&&e.WAYFORPAY_ENABLED==='true';
const allowed=(e,a)=>configured(e)&&!a.admin&&(ready(e)||(!!e.WAYFORPAY_TEST_EMAIL&&e.WAYFORPAY_TEST_EMAIL.trim().toLowerCase()===a.email));
// Club is a separate entitlement; live sales require an explicit release flag.
const clubAllowed=(e,a)=>allowed(e,a)&&(!ready(e)||e.STUDIO_CLUB_SALES_ENABLED==='true');
const catalog=[{id:COURSE,title_ua:'ROOT.',title_en:'ROOT.',title_fr:'ROOT.'},{id:CLUB,title_ua:'FLOW.',title_en:'FLOW.',title_fr:'FLOW.'}];
const clubTitles=['FLOW.','FLOW.','FLOW.'];
const offerTitle=(p,lang)=>p.course_id===CLUB?'FLOW.':p.course_id===COURSE&&p.product_type==='course'?'ROOT.':p['title_'+lang];
export function clubAccessFromGrants(grants,at=now()){
 let start=null,end=null;
 for(const g of grants){
  if(end===null||g.paid_at>end){start=g.paid_at;end=g.paid_at+g.access_days*DAY;}
  else end+=g.access_days*DAY;
 }
 return {id:CLUB,state:end===null?'none':at<start?'upcoming':at>=end?'expired':'active',start,end};
}
export async function clubAccess(e,a){
 const {results}=await q(e,"SELECT o.paid_at,g.access_days FROM sales_access_grants g JOIN sales_orders o USING(order_reference) LEFT JOIN sales_refund_decisions d USING(order_reference) WHERE g.course_id=? AND o.course_id=? AND g.user_id=? AND o.user_id=? AND g.status='applied' AND o.paid_at IS NOT NULL AND (d.action IS NULL OR d.action='keep') ORDER BY o.paid_at,o.order_reference",CLUB,CLUB,a.id,a.id).all();
 return clubAccessFromGrants(results);
}
export const sign=(key,parts)=>createHmac('md5',key).update(parts.map(v=>v??'').join(';'),'utf8').digest('hex');
function matches(a,b){return typeof a==='string'&&/^[a-f0-9]{32}$/i.test(a)&&timingSafeEqual(Buffer.from(a.toLowerCase(),'hex'),Buffer.from(b,'hex'))}
async function seed(e){
 await e.DB.batch(products.map(([id,type,ua,en,fr,days])=>q(e,"INSERT OR IGNORE INTO sales_products(id,course_id,product_type,title_ua,title_en,title_fr,price_minor,currency,access_days,active) VALUES(?,?,?,?,?,?,0,'EUR',?,0)",id,COURSE,type,ua,en,fr,days)));
 try{await q(e,"INSERT OR IGNORE INTO sales_products(id,course_id,product_type,title_ua,title_en,title_fr,price_minor,currency,access_days,active) VALUES(?,?,?,?,?,?,150000,'UAH',30,0)",'club-month',CLUB,'course',...clubTitles).run();
 return !!await q(e,'SELECT id FROM sales_products WHERE id=? AND course_id=?','club-month',CLUB).first();
 }catch{return false}
}
export async function salesAdmin(e,path,method,b,actor){
 const clubReady=await seed(e);
 if(method==='GET'&&path.endsWith('/sales')){const {results:products}=await q(e,'SELECT * FROM sales_products WHERE course_id IN (?,?) ORDER BY course_id,product_type,id',COURSE,CLUB).all();const {results:orders}=await q(e,"SELECT o.*,g.status AS grant_status,d.action AS refund_action,d.actor AS refund_actor,f.state AS refund_request_state,f.reason_code AS refund_reason_code,f.created_at AS refund_requested_at FROM sales_orders o LEFT JOIN sales_access_grants g USING(order_reference) LEFT JOIN sales_refund_decisions d USING(order_reference) LEFT JOIN sales_refund_requests f USING(order_reference) ORDER BY CASE WHEN o.status='review' AND d.order_reference IS NULL OR f.state IN ('requested','unknown','processing','declined') THEN 0 ELSE 1 END,o.created_at DESC LIMIT 200").all();const dt=new Date(),month=Math.floor(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth(),1)/1000);const summary=await q(e,"SELECT COALESCE(SUM(amount_minor),0) AS confirmed_minor,COALESCE(SUM(CASE WHEN product_type='course' AND course_id='healthy-body-stage-1' THEN 1 ELSE 0 END),0) AS courses,COALESCE(SUM(CASE WHEN product_type='extension' THEN 1 ELSE 0 END),0) AS extensions,COALESCE(SUM(CASE WHEN course_id='movement-club' THEN 1 ELSE 0 END),0) AS club FROM sales_orders WHERE status='paid' AND paid_at>=?",month).first();const review=await q(e,"SELECT COUNT(*) AS n FROM sales_orders o WHERE status='review' AND NOT EXISTS(SELECT 1 FROM sales_refund_decisions d WHERE d.order_reference=o.order_reference)").first();const {results:reviews}=await q(e,"SELECT o.*,g.status AS grant_status,g.new_starts_at,g.new_ends_at,g.previous_ends_at,r.starts_at AS current_start,r.ends_at AS current_end,r.revoked AS current_revoked FROM sales_orders o LEFT JOIN sales_access_grants g USING(order_reference) LEFT JOIN enrollments r ON r.email=o.email AND o.course_id='healthy-body-stage-1' WHERE o.status='review' AND NOT EXISTS(SELECT 1 FROM sales_refund_decisions d WHERE d.order_reference=o.order_reference) ORDER BY o.created_at DESC LIMIT 200").all();const candidates=await q(e,reversalCandidate(false).replace('o.order_reference=? AND ','')).all();const reversible=new Set(candidates.results.map(x=>x.order_reference));for(const row of reviews){row.can_reverse=reversible.has(row.order_reference);if(row.course_id===CLUB){const ca=await clubAccess(e,{id:row.user_id});row.current_start=ca.start;row.current_end=ca.end;row.current_revoked=ca.state==='none';row.can_reverse=!!await q(e,clubReversal,row.order_reference).first();}}return {products,orders:orders.map(o=>({...o,display_status:paymentView(o)})),reviews,courseId:COURSE,catalog:clubReady?catalog:catalog.slice(0,1),clubReady,clubLiveEnabled:e.STUDIO_CLUB_SALES_ENABLED==='true',testEmail:configured(e)&&!ready(e)?(e.WAYFORPAY_TEST_EMAIL||null):null,summary:{...summary,review:review.n},enabled:ready(e),testMode:configured(e)&&!!e.WAYFORPAY_TEST_EMAIL&&!ready(e)}}
 if(method==='POST'&&path.endsWith('/sales/refund/check'))return adminRefund(e,b,actor,true);
 if(method==='POST'&&path.endsWith('/sales/refund'))return adminRefund(e,b,actor,false);
 if(method==='POST'&&path.endsWith('/sales/save')){
 const existing=b.id?await q(e,'SELECT * FROM sales_products WHERE id=? AND course_id=?',String(b.id),String(b.course_id||COURSE)).first():null;
 const create=b.create===true&&!b.id;need(existing||create);const courseId=existing?.course_id||String(b.course_id||COURSE);need([COURSE,CLUB].includes(courseId));need(courseId!==CLUB||clubReady,'club_schema_unavailable',409);
 const type=existing?.product_type||b.product_type;need((courseId===CLUB?['course']:['course','extension']).includes(type));
 const price=Number(b.price_minor),days=Number(b.access_days),active=b.active===true?1:0;need(Number.isSafeInteger(price)&&price>=0&&price<=100000000&&(!active||price>0)&&['EUR','UAH'].includes(b.currency)&&Number.isInteger(days)&&days>=(courseId===COURSE&&type==='course'?56:1)&&days<=365);
 if(create){const id=(courseId===CLUB?'club':'stage1')+'-'+type+'-'+crypto.randomUUID(),titles=courseId===CLUB?clubTitles:type==='course'?products[0].slice(2,5):products[1].slice(2,5);await q(e,'INSERT INTO sales_products(id,course_id,product_type,title_ua,title_en,title_fr,price_minor,currency,access_days,active) VALUES(?,?,?,?,?,?,?,?,?,?)',id,courseId,type,...titles,price,b.currency,days,active).run();return {ok:true,id};}
 await q(e,'UPDATE sales_products SET price_minor=?,currency=?,access_days=?,active=?,updated_at=? WHERE id=? AND course_id=?',price,b.currency,days,active,now(),b.id,courseId).run();return {ok:true,id:b.id};}
 if(method==='POST'&&path.endsWith('/sales/review')){
 const ref=String(b.order_reference||'');need(/^dy-[a-f0-9-]{36}$/.test(ref));need(['reverse','keep'].includes(b.action));
 if(b.action==='reverse'){const o=await q(e,'SELECT course_id FROM sales_orders WHERE order_reference=?',ref).first();need(await (o?.course_id===CLUB?resolveClubRefund(e,ref,actor):resolveRefund(e,ref,actor,false)),'access_changed',409);}
 else {const token=crypto.randomUUID();const [result]=await e.DB.batch([q(e,`INSERT OR IGNORE INTO sales_refund_decisions(order_reference,email,action,actor,decided_at,token) SELECT order_reference,email,'keep',?,?,? FROM sales_orders WHERE order_reference=? AND status='review'`,actor,now(),token,ref),q(e,`INSERT OR IGNORE INTO sales_review_history(token,order_reference,email,action,actor,decided_at) SELECT token,order_reference,email,action,actor,decided_at FROM sales_refund_decisions WHERE token=?`,token)]);need(result.meta.changes===1,'access_changed',409);}
 return {ok:true};}
 fail('not_found',404);
}
async function getEnrollment(e,a){return q(e,'SELECT * FROM enrollments WHERE email=? OR user_id=? LIMIT 1',a.email,a.id).first()}
// An inactive enrollment is not a permanent ban. Only a new paid order may
// reopen it. Each repurchase is bound to the exact inactive enrollment at checkout.
const ownsEnrollment=(r,a)=>!!r&&r.email.toLowerCase()===a.email&&(!r.user_id||r.user_id===a.id);
const inactiveEnrollment=(r,a)=>ownsEnrollment(r,a)&&(!!r.revoked||r.ends_at<=now());
function eligible(p,a,r){if(p.product_type==='course')return !r||inactiveEnrollment(r,a);return ownsEnrollment(r,a)&&!r.revoked}
export async function ensureRootRepurchase(e){
 await q(e,'CREATE TABLE IF NOT EXISTS sales_root_repurchase (order_reference TEXT PRIMARY KEY, email TEXT NOT NULL, user_id TEXT, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, enrollment_created_at INTEGER NOT NULL, revoked INTEGER NOT NULL, valid INTEGER NOT NULL DEFAULT 1)').run();
}

// Public catalog never exposes test-mode prices, extensions or account data.
export async function publicCourseOffers(e,lang){
 if(!ready(e)||!e.DB)return {products:[]};
 const {results}=await q(e,"SELECT id,title_ua,title_en,title_fr,currency,price_minor,access_days FROM sales_products WHERE course_id=? AND product_type='course' AND active=1 AND price_minor>0 ORDER BY currency,price_minor,access_days,id",COURSE).all();
 const locale=langs.includes(lang)?lang:'ua';
 return {products:results.map(p=>({id:p.id,title:'ROOT.',currency:p.currency,price_minor:p.price_minor,access_days:p.access_days}))};
}
export async function salesProducts(e,a,lang){if(!allowed(e,a))return {products:[]};const r=await getEnrollment(e,a);const {results}=await q(e,'SELECT * FROM sales_products WHERE course_id IN (?,?) AND active=1 AND price_minor>0',COURSE,CLUB).all();return {products:results.filter(p=>p.course_id===CLUB?clubAllowed(e,a):eligible(p,a,r)).map(p=>({id:p.id,course_id:p.course_id,title:offerTitle(p,lang),product_type:p.product_type,currency:p.currency,price_minor:p.price_minor,access_days:p.access_days}))}}
async function quote(p){if(p.currency==='UAH')return {minor:p.price_minor,rate:null,date:null};let r;try{const res=await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=EUR&json',{signal:AbortSignal.timeout(8000)});if(!res.ok)throw Error();[r]=await res.json()}catch{fail('rate_unavailable',503)};need(r?.cc==='EUR'&&Number.isFinite(r.rate)&&r.rate>0&&/^\d{2}\.\d{2}\.\d{4}$/.test(r.exchangedate),'rate_unavailable',503);const [d,m,y]=r.exchangedate.split('.');const rateDate=`${y}-${m}-${d}`;const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const kyiv=`${parts.year}-${parts.month}-${parts.day}`;need(rateDate===kyiv,'rate_unavailable',503);const minor=Math.round(p.price_minor*r.rate);need(Number.isSafeInteger(minor)&&minor>0&&minor<=100000000,'invalid_amount');return {minor,rate:String(r.rate),date:rateDate}}
export async function checkout(e,a,b,lang){need(allowed(e,a),'sales_disabled',503);need(langs.includes(lang));const p=await q(e,'SELECT * FROM sales_products WHERE id=? AND course_id IN (?,?) AND active=1 AND price_minor>0',String(b.id||''),COURSE,CLUB).first();need(p,'not_found',404);const r=await getEnrollment(e,a);need(p.course_id===CLUB?clubAllowed(e,a):eligible(p,a,r),'access_changed',409);const fx=await quote(p);const order='dy-'+crypto.randomUUID(),ts=now(),amount=(fx.minor/100).toFixed(2),title=offerTitle(p,lang).replaceAll(';',',');const fields={merchantAccount:e.WAYFORPAY_MERCHANT_ACCOUNT,merchantAuthType:'SimpleSignature',merchantDomainName:'domenicayoga.com',merchantTransactionType:'SALE',merchantTransactionSecureType:'AUTO',regularMode:'none',orderReference:order,orderDate:String(ts),amount,currency:'UAH','productName[]':title,'productCount[]':'1','productPrice[]':amount,orderTimeout:'900',clientEmail:a.email,serviceUrl:ORIGIN+'/api/cabinet/sales/callback',returnUrl:ORIGIN+'/api/cabinet/sales/return/'+lang,language:lang==='ua'?'UA':lang.toUpperCase()};fields.merchantSignature=sign(e.WAYFORPAY_SECRET_KEY,[fields.merchantAccount,fields.merchantDomainName,order,ts,amount,'UAH',title,1,amount]);const insert=q(e,'INSERT INTO sales_orders(order_reference,product_id,course_id,user_id,email,language,product_title,product_type,original_price_minor,original_currency,exchange_rate,exchange_rate_date,amount_minor,currency,access_days,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',order,p.id,p.course_id,a.id,a.email,lang,title,p.product_type,p.price_minor,p.currency,fx.rate,fx.date,fx.minor,'UAH',p.access_days,ts,ts);
 if(p.course_id===COURSE&&p.product_type==='course'&&r){
  await ensureRootRepurchase(e);
  const [snapshot]=await e.DB.batch([
   q(e,`INSERT INTO sales_root_repurchase(order_reference,email,user_id,starts_at,ends_at,enrollment_created_at,revoked)
    SELECT ?,r.email,r.user_id,r.starts_at,r.ends_at,r.created_at,r.revoked FROM enrollments r
    WHERE r.email=? AND (r.user_id=? OR r.user_id IS NULL) AND (r.revoked=1 OR r.ends_at<=?)
    AND r.starts_at=? AND r.ends_at=? AND r.created_at=? AND r.revoked=? AND r.user_id IS ?
    AND NOT EXISTS(SELECT 1 FROM enrollments other WHERE other.user_id=? AND other.email<>r.email)`,
    order,a.email,a.id,ts,r.starts_at,r.ends_at,r.created_at,r.revoked,r.user_id,a.id),
   insert]);
  need(snapshot.meta.changes===1,'access_changed',409);
 }else await insert.run();return {fields,amount_minor:fx.minor,order_reference:order}}
const PAYMENT_WINDOW=900;
const pendingStatus=o=>!o.paid_at&&(o.status==='pending'||(o.status==='declined'&&!!o.provider_status))&&!['Declined','Expired'].includes(o.provider_status);
function paymentView(o){
 if(o.refund_action||o.status==='review'||o.status==='paid')return o.status;
 if(o.provider_status==='Expired')return 'expired';
 if(o.provider_status==='Declined')return 'declined';
 if(o.provider_status)return 'processing';
 return o.status==='pending'&&now()>=o.created_at+PAYMENT_WINDOW?'link_expired':o.status;
}
function existingForm(e,o){
 const amount=(o.amount_minor/100).toFixed(2),lang=o.language;
 const fields={merchantAccount:e.WAYFORPAY_MERCHANT_ACCOUNT,merchantAuthType:'SimpleSignature',merchantDomainName:'domenicayoga.com',merchantTransactionType:'SALE',merchantTransactionSecureType:'AUTO',regularMode:'none',orderReference:o.order_reference,orderDate:String(o.created_at),amount,currency:o.currency,'productName[]':o.product_title,'productCount[]':'1','productPrice[]':amount,orderTimeout:String(PAYMENT_WINDOW),clientEmail:o.email,serviceUrl:ORIGIN+'/api/cabinet/sales/callback',returnUrl:ORIGIN+'/api/cabinet/sales/return/'+lang,language:lang==='ua'?'UA':lang.toUpperCase()};
 fields.merchantSignature=sign(e.WAYFORPAY_SECRET_KEY,[fields.merchantAccount,fields.merchantDomainName,o.order_reference,o.created_at,amount,o.currency,o.product_title,1,amount]);
 return {fields,amount_minor:o.amount_minor,order_reference:o.order_reference};
}
async function inspectOutstanding(e,o){
 let b;
 try{b=await checkedStatus(e,o)}catch(err){
  // The documented no-transaction response can omit signed order fields. It
  // is never used to mark payment as failed or alter grants.
  if(err.code==='refund_check_fields_1127'&&!o.provider_status&&!o.paid_at)return 'not_found';
  return 'unknown';
 }
 await callback(e,new Request(ORIGIN+'/api/cabinet/sales/callback',{method:'POST',body:JSON.stringify(b)}));
 return canonicalStatus(b.transactionStatus);
}
export async function checkStudentOrder(e,a,b){
 need(configured(e)&&!a.admin,'sales_disabled',403);
 const o=await q(e,"SELECT * FROM sales_orders WHERE order_reference=? AND user_id=? AND email=?",String(b.order_reference||''),a.id,a.email).first();
 need(o,'not_found',404);need(pendingStatus(o),'access_changed',409);
 const state=await inspectOutstanding(e,o);
 return {state:['not_found','unknown','Expired','Declined','Approved'].includes(state)?state:'processing'};
}
// Serialize checkout preparation across tabs. No charge is initiated here.
// Reuse the same still-valid offer if the provider has not registered it;
// signed in-flight or unknown payment states must not create another order.
export async function checkoutForStudent(e,a,b,lang){
 need(allowed(e,a),'sales_disabled',503);need(langs.includes(lang));
 const p=await q(e,'SELECT * FROM sales_products WHERE id=? AND course_id IN (?,?) AND active=1 AND price_minor>0',String(b.id||''),COURSE,CLUB).first();
 need(p,'not_found',404);
 const r=await getEnrollment(e,a);need(p.course_id===CLUB?clubAllowed(e,a):eligible(p,a,r),'access_changed',409);
 await q(e,'CREATE TABLE IF NOT EXISTS sales_checkout_locks (user_id TEXT PRIMARY KEY, token TEXT NOT NULL, expires_at INTEGER NOT NULL)').run();
 const token=crypto.randomUUID(),ts=now();
 const lock=await q(e,'INSERT INTO sales_checkout_locks(user_id,token,expires_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE sales_checkout_locks.expires_at<=?',a.id,token,ts+180,ts).run();
 need(lock.meta.changes===1,'payment_check_required',409);
 try{
  const {results}=await q(e,"SELECT * FROM sales_orders WHERE user_id=? AND course_id=? AND product_type=? AND paid_at IS NULL AND (status='pending' OR (status='declined' AND COALESCE(provider_status,'') NOT IN ('Declined','Expired'))) AND COALESCE(provider_status,'') NOT IN ('Declined','Expired') ORDER BY created_at DESC LIMIT 11",a.id,p.course_id,p.product_type).all();
  need(results.length<=10,'payment_check_required',409);
  let reuse=null;
  for(const o of results){
   const state=await inspectOutstanding(e,o);
   if(state==='Expired'||state==='Declined')continue;
   need(state==='not_found','payment_check_required',409);
   if(now()>=o.created_at+PAYMENT_WINDOW)continue;
   need(!reuse&&o.email===a.email&&o.product_id===p.id&&o.access_days===p.access_days&&o.original_price_minor===p.price_minor&&o.original_currency===p.currency,'payment_check_required',409);
   if(p.course_id===COURSE&&p.product_type==='course'&&r){
    await ensureRootRepurchase(e);
    const snap=await q(e,'SELECT * FROM sales_root_repurchase WHERE order_reference=? AND valid=1',o.order_reference).first();
    need(snap&&snap.email===r.email&&snap.user_id===r.user_id&&snap.starts_at===r.starts_at&&snap.ends_at===r.ends_at&&snap.enrollment_created_at===r.created_at&&snap.revoked===r.revoked,'payment_check_required',409);
   }
   reuse=o;
  }
  if(reuse){
   const latest=await q(e,'SELECT * FROM sales_orders WHERE order_reference=?',reuse.order_reference).first();
   need(latest&&latest.status==='pending'&&!latest.paid_at&&!latest.provider_status&&now()<latest.created_at+PAYMENT_WINDOW,'payment_check_required',409);
   need(p.course_id===CLUB?clubAllowed(e,a):eligible(p,a,await getEnrollment(e,a)),'access_changed',409);
   return existingForm(e,latest);
  }
  return await checkout(e,a,b,lang);
 }finally{await q(e,'DELETE FROM sales_checkout_locks WHERE user_id=? AND token=?',a.id,token).run()}
}
export async function myOrders(e,a){const {results}=await q(e,'SELECT o.order_reference,o.product_id,o.course_id,o.product_type,o.product_title,o.amount_minor,o.currency,o.status,o.created_at,o.provider_status,o.paid_at,o.email AS order_email,d.action AS refund_action FROM sales_orders o LEFT JOIN sales_refund_decisions d USING(order_reference) WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 10',a.id).all();return {orders:results.map(({order_email,...o})=>({...o,display_status:paymentView(o),can_check:configured(e)&&!a.admin&&order_email===a.email&&pendingStatus(o)}))}}

function minorAmount(x){const s=String(x);if(!/^\d{1,9}(\.\d{1,2})?$/.test(s))return -1;const [a,b='']=s.split('.');return Number(a)*100+Number(b.padEnd(2,'0'))}
// Only the access that can still be attributed to this exact purchase may be reversed.
// All comparisons and the decision are committed in the same D1 batch.
const fullRefund="o.provider_status IN ('Refunded','Voided') AND EXISTS(SELECT 1 FROM sales_payment_events ev WHERE ev.order_reference=o.order_reference AND ev.transaction_status=o.provider_status AND ev.amount_minor=o.amount_minor AND ev.currency=o.currency)";
// A confirmed full club refund removes only the corresponding paid period.
const clubReversal=`SELECT o.order_reference,o.email FROM sales_orders o JOIN sales_access_grants g USING(order_reference) WHERE o.order_reference=? AND o.course_id='movement-club' AND g.course_id=o.course_id AND g.status='applied' AND o.status='review' AND o.paid_at IS NOT NULL AND ${fullRefund}`;
async function resolveClubRefund(e,ref,actor){
 const token=crypto.randomUUID(),ts=now();
 const result=await e.DB.batch([
 q(e,`INSERT OR IGNORE INTO sales_refund_decisions(order_reference,email,action,actor,decided_at,token,reopen_allowed) SELECT order_reference,email,'rollback',?,?,?,0 FROM (${clubReversal})`,actor,ts,token,ref),
 q(e,`INSERT OR IGNORE INTO sales_review_history(token,order_reference,email,action,actor,decided_at) SELECT token,order_reference,email,action,actor,decided_at FROM sales_refund_decisions WHERE token=?`,token)
 ]);return result[0].meta.changes===1;
}
const exactGrant="g.status='applied' AND r.email=g.email AND r.user_id=g.user_id AND r.starts_at=g.new_starts_at AND r.ends_at=g.new_ends_at AND r.revoked=0 AND NOT EXISTS(SELECT 1 FROM sales_access_grants other LEFT JOIN sales_refund_decisions od ON od.order_reference=other.order_reference WHERE other.email=g.email AND other.course_id=g.course_id AND other.order_reference<>g.order_reference AND other.status='applied' AND (od.action IS NULL OR od.action='keep') AND (other.applied_at>g.applied_at OR other.new_ends_at>=g.new_ends_at))";
const reversalCandidate=(auto)=>`SELECT o.order_reference,g.email,CASE WHEN g.grant_type='course' THEN 'revoke' ELSE 'rollback' END AS action FROM sales_orders o JOIN sales_access_grants g USING(order_reference) JOIN enrollments r ON r.email=g.email WHERE o.order_reference=? AND o.course_id='healthy-body-stage-1' AND g.course_id=o.course_id AND o.status='review' AND o.paid_at IS NOT NULL AND ${fullRefund} AND ${exactGrant} AND (g.grant_type='course' OR (g.grant_type='extension' AND g.previous_ends_at IS NOT NULL AND g.previous_starts_at=g.new_starts_at)) ${auto?"AND EXISTS(SELECT 1 FROM sales_grant_guards gg WHERE gg.order_reference=o.order_reference)":""}`;
async function resolveRefund(e,ref,actor,auto=false){
 const token=crypto.randomUUID(),ts=now();
 const decision=q(e,`INSERT OR IGNORE INTO sales_refund_decisions(order_reference,email,action,actor,decided_at,token,reopen_allowed) SELECT c.order_reference,c.email,c.action,?,?,?,CASE WHEN c.action='revoke' THEN 1 ELSE 0 END FROM (${reversalCandidate(auto)}) c`,actor,ts,token,ref);
 const statements=[decision,q(e,`INSERT OR IGNORE INTO sales_review_history(token,order_reference,email,action,actor,decided_at) SELECT token,order_reference,email,action,actor,decided_at FROM sales_refund_decisions WHERE token=?`,token),
 q(e,`UPDATE enrollments SET revoked=CASE WHEN (SELECT action FROM sales_refund_decisions WHERE token=?)='revoke' THEN 1 ELSE revoked END, ends_at=CASE WHEN (SELECT action FROM sales_refund_decisions WHERE token=?)='rollback' THEN (SELECT previous_ends_at FROM sales_access_grants WHERE order_reference=?) ELSE ends_at END WHERE email=(SELECT email FROM sales_refund_decisions WHERE token=?)`,token,token,ref,token),
 q(e,`UPDATE email_events SET status='skipped',processed_at=? WHERE status='pending' AND email=(SELECT email FROM sales_refund_decisions WHERE token=?) AND ends_at=(SELECT new_ends_at FROM sales_access_grants WHERE order_reference=?) AND event_type IN ('welcome','extended','closing')`,ts,token,ref)];
 const result=await e.DB.batch(statements);return result[0].meta.changes===1;
}
const canRepurchase=`r.revoked=1 AND r.email=o.email AND r.user_id=o.user_id AND EXISTS(SELECT 1 FROM sales_refund_decisions rd JOIN sales_access_grants rg USING(order_reference) WHERE rd.email=r.email AND rg.course_id='healthy-body-stage-1' AND rd.action='revoke' AND rd.reopen_allowed=1 AND o.created_at>=rd.decided_at AND NOT EXISTS(SELECT 1 FROM sales_root_repurchase sr WHERE sr.order_reference=o.order_reference) AND rg.user_id=r.user_id AND rg.new_starts_at=r.starts_at AND rg.new_ends_at=r.ends_at)`;
export async function callback(e,req){
 need(e.DB&&e.WAYFORPAY_MERCHANT_ACCOUNT&&e.WAYFORPAY_SECRET_KEY,'setup',503);need(req.method==='POST','method',405);const raw=await req.text();need(raw.length<=32000);let b;try{b=JSON.parse(raw)}catch{fail('invalid')};need(b&&typeof b==='object'&&b.merchantAccount===e.WAYFORPAY_MERCHANT_ACCOUNT&&typeof b.orderReference==='string'&&/^dy-[a-f0-9-]{36}$/.test(b.orderReference),'invalid',403);const s=paymentSignature(e,b);need(s,'invalid_signature',403);const ref=b.orderReference,ts=now(),amount=minorAmount(b.amount),status=canonicalStatus(b.transactionStatus);need(amount>=0&&status.length<=40&&status.length>0&&typeof b.currency==='string'&&b.currency.length<=3);const o=await q(e,'SELECT * FROM sales_orders WHERE order_reference=?',ref).first();need(o,'not_found',404);
 const valid=amount===o.amount_minor&&b.currency===o.currency;const approved=status==='Approved'&&String(b.reasonCode)==='1100'&&valid;const event=q(e,'INSERT OR IGNORE INTO sales_payment_events(event_key,order_reference,transaction_status,amount_minor,currency,reason_code,received_at,processed_at) VALUES(?,?,?,?,?,?,?,?)',s,ref,status,amount,b.currency,String(b.reasonCode??'').slice(0,30),ts,ts);
 if(!approved){const review=!valid||status==='Approved'||['Refunded','Voided','Chargeback','RefundInProcessing','RefundedPartially'].includes(status);await e.DB.batch([event,...(['Refunded','Voided'].includes(status)&&valid?[q(e,`DELETE FROM sales_refund_decisions WHERE order_reference=? AND action='keep' AND EXISTS(SELECT 1 FROM sales_orders o WHERE o.order_reference=? AND COALESCE(o.provider_status,'') NOT IN ('Refunded','Voided'))`,ref,ref)]:[]),q(e,`UPDATE sales_orders SET provider_status=?,updated_at=?,status=CASE WHEN ? THEN 'review' WHEN paid_at IS NOT NULL OR status='review' THEN status WHEN ?='Declined' THEN 'declined' ELSE status END WHERE order_reference=? AND NOT EXISTS(SELECT 1 FROM sales_refund_decisions d WHERE d.order_reference=sales_orders.order_reference) AND (provider_status IS NULL OR provider_status NOT IN ('Refunded','Voided') OR ? IN ('Refunded','Voided'))`,status,ts,review?1:0,status,ref,status)]);if(['Refunded','Voided'].includes(status)&&valid){if(o.course_id===CLUB)await resolveClubRefund(e,ref,'automatic');else await resolveRefund(e,ref,'automatic',true);await refundState(e,ref,'confirmed',status,b.reasonCode);}else if(valid&&status==='RefundInProcessing'){await refundState(e,ref,'processing',status,b.reasonCode);}}
 else if(o.course_id===CLUB){
 // Repeated or reordered provider callbacks cannot add time twice or restore a refunded order.
 await e.DB.batch([event,
 q(e,"UPDATE sales_orders SET status='paid',provider_status='Approved',paid_at=COALESCE(paid_at,?),updated_at=? WHERE order_reference=? AND status IN ('pending','declined','paid')",ts,ts,ref),
 q(e,`INSERT OR IGNORE INTO sales_access_grants(order_reference,user_id,email,course_id,grant_type,access_days,previous_starts_at,previous_ends_at,new_starts_at,new_ends_at,status,applied_at) SELECT order_reference,user_id,email,course_id,product_type,access_days,NULL,NULL,paid_at,paid_at+access_days*86400,'applied',? FROM sales_orders WHERE order_reference=? AND course_id=? AND status='paid' AND paid_at IS NOT NULL`,ts,ref,CLUB)]);
 }
 else {await ensureRootRepurchase(e);const stm=[event,
 q(e,"UPDATE sales_orders SET status='paid',provider_status='Approved',paid_at=COALESCE(paid_at,?),updated_at=? WHERE order_reference=? AND status IN ('pending','declined','paid')",ts,ts,ref),
 q(e,`INSERT OR IGNORE INTO sales_access_grants(order_reference,user_id,email,course_id,grant_type,access_days,previous_starts_at,previous_ends_at,new_starts_at,new_ends_at,status)
 SELECT o.order_reference,o.user_id,o.email,o.course_id,o.product_type,o.access_days,NULL,NULL,?,?+o.access_days*86400,'pending' FROM sales_orders o WHERE o.order_reference=? AND o.status='paid' AND o.course_id=? AND o.product_type='course' AND (NOT EXISTS(SELECT 1 FROM enrollments r WHERE r.email=o.email OR r.user_id=o.user_id) OR EXISTS(SELECT 1 FROM enrollments r WHERE ${canRepurchase}) OR EXISTS(
 SELECT 1 FROM sales_root_repurchase sr JOIN enrollments r ON r.email=sr.email
 WHERE sr.order_reference=o.order_reference AND sr.valid=1 AND r.email=o.email AND (r.user_id=o.user_id OR r.user_id IS NULL)
 AND r.user_id IS sr.user_id AND r.starts_at=sr.starts_at AND r.ends_at=sr.ends_at AND r.created_at=sr.enrollment_created_at AND r.revoked=sr.revoked
 AND (r.revoked=1 OR r.ends_at<=o.created_at)
 AND NOT EXISTS(SELECT 1 FROM enrollments other WHERE other.user_id=o.user_id AND other.email<>r.email)))`,ts,ts,ref,COURSE),
 q(e,`INSERT OR IGNORE INTO sales_access_grants(order_reference,user_id,email,course_id,grant_type,access_days,previous_starts_at,previous_ends_at,new_starts_at,new_ends_at,status)
 SELECT o.order_reference,o.user_id,o.email,o.course_id,o.product_type,o.access_days,r.starts_at,r.ends_at,r.starts_at,MAX(r.ends_at,?)+o.access_days*86400,'pending' FROM sales_orders o JOIN enrollments r ON r.email=o.email AND (r.user_id=o.user_id OR r.user_id IS NULL) WHERE o.order_reference=? AND o.status='paid' AND o.course_id=? AND o.product_type='extension' AND r.revoked=0 AND NOT EXISTS(SELECT 1 FROM enrollments other WHERE other.user_id=o.user_id AND other.email<>r.email)`,ts,ref,COURSE),
 q(e,`INSERT INTO enrollments(email,user_id,starts_at,ends_at,created_at) SELECT email,user_id,new_starts_at,new_ends_at,? FROM sales_access_grants WHERE order_reference=? AND status='pending' AND grant_type='course' ON CONFLICT(email) DO UPDATE SET user_id=excluded.user_id,starts_at=excluded.starts_at,ends_at=excluded.ends_at,created_at=excluded.created_at,revoked=0`,ts,ref),
 q(e,`UPDATE enrollments SET ends_at=(SELECT new_ends_at FROM sales_access_grants WHERE order_reference=?),user_id=COALESCE(user_id,(SELECT user_id FROM sales_access_grants WHERE order_reference=?)) WHERE email=(SELECT email FROM sales_access_grants WHERE order_reference=? AND status='pending' AND grant_type='extension')`,ref,ref,ref),
 ];if(e.EMAIL_AUTOMATION_ENABLED==='true'){stm.push(q(e,`INSERT OR IGNORE INTO email_preferences(email,language) SELECT o.email,o.language FROM sales_orders o JOIN sales_access_grants g USING(order_reference) WHERE o.order_reference=? AND g.status='pending'`,ref),q(e,`INSERT OR IGNORE INTO email_events(event_key,email,event_type,starts_at,ends_at,created_at) SELECT CASE WHEN g.grant_type='course' THEN 'welcome:sale:'||g.order_reference ELSE 'extended:sale:'||g.order_reference END,g.email,CASE WHEN g.grant_type='course' THEN 'welcome' ELSE 'extended' END,r.starts_at,r.ends_at,? FROM sales_access_grants g JOIN enrollments r ON r.email=g.email WHERE g.order_reference=? AND g.status='pending'`,ts,ref));}stm.push(q(e,"UPDATE sales_root_repurchase SET valid=0 WHERE email=(SELECT email FROM sales_access_grants WHERE order_reference=? AND status='pending')",ref),q(e,"UPDATE sales_refund_decisions SET reopen_allowed=0 WHERE order_reference IN (SELECT order_reference FROM sales_access_grants WHERE course_id='healthy-body-stage-1') AND email=(SELECT email FROM sales_access_grants WHERE order_reference=? AND status='pending' AND grant_type='course')",ref),q(e,"INSERT OR IGNORE INTO sales_grant_guards(order_reference,email) SELECT order_reference,email FROM sales_access_grants WHERE order_reference=? AND status='pending'",ref),q(e,"UPDATE sales_access_grants SET status='applied',applied_at=? WHERE order_reference=? AND status='pending'",ts,ref),q(e,"UPDATE sales_orders SET status='review' WHERE order_reference=? AND status='paid' AND NOT EXISTS(SELECT 1 FROM sales_access_grants WHERE order_reference=? AND status='applied')",ref,ref));await e.DB.batch(stm);}
 return {orderReference:ref,status:'accept',time:ts,signature:sign(e.WAYFORPAY_SECRET_KEY,[ref,'accept',ts])};
}

// Only admin routes can call this function. One outbound REFUND at most per order.
// The provider's short refund response is not enough to reverse access.
const WFP_API='https://api.wayforpay.com/api';
function canonicalStatus(value){
 const raw=String(value||'');
 return ['Approved','Declined','Refunded','Voided','Chargeback','RefundInProcessing','RefundedPartially','Pending','InProcessing','WaitingAuthComplete','Expired'].find(x=>x.toLowerCase()===raw.toLowerCase())||raw;
}
// A CHECK_STATUS response is verified before it can affect access or initiate a refund.
function paymentSignature(e,b){
 const fields=[b.merchantAccount,b.orderReference,b.amount,b.currency,b.authCode,b.cardPan,b.transactionStatus,b.reasonCode];
 const values=[b.amount],minor=minorAmount(b.amount);
 // JSON may remove trailing decimal zeroes; only equivalent monetary representations are accepted.
 if(minor>=0){values.push((minor/100).toFixed(2),String(minor/100));}
 for(const amount of new Set(values)){const sig=sign(e.WAYFORPAY_SECRET_KEY,fields.map((v,i)=>i===2?amount:v));if(matches(b.merchantSignature,sig))return sig;}
 return null;
}
function networkDiagnostic(err,signal){
 if(signal.aborted||err?.name==='TimeoutError'||err?.name==='AbortError')return 'refund_check_timeout';
 const message=String(err?.message||'').toLowerCase();
 if(/redirect|unsupported|not implemented|invalid.*option/.test(message))return 'refund_check_runtime';
 if(/dns|enotfound|eai_again|name resolution/.test(message))return 'refund_check_dns';
 if(/tls|ssl|certificate/.test(message))return 'refund_check_tls';
 if(/connection|econnreset|econnrefused|socket/.test(message))return 'refund_check_connection';
 return 'refund_check_network';
}
async function providerCall(payload){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),12000);
 try{
  // Workers on older compatibility dates do not support redirect:'error'.
  // Manual redirect handling never forwards signed payment requests.
  let res;try{res=await fetch(WFP_API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),redirect:'manual',signal:controller.signal});}catch(err){fail(networkDiagnostic(err,controller.signal),409)}
  if(res.status>=300&&res.status<400)fail('refund_check_http_'+res.status,409);
  if(!res.ok)fail('refund_check_http_'+res.status,409);
  let data;try{data=await res.json()}catch{fail(controller.signal.aborted?'refund_check_timeout':'refund_check_json',409)}
  if(!data||typeof data!=='object'||Array.isArray(data))fail('refund_check_json',409);
  return data;
 }finally{clearTimeout(timer)}
}
const providerReason=b=>/^\d{3,5}$/.test(String(b?.reasonCode??''))?String(b.reasonCode):null;
async function checkedStatus(e,o){
 const merchantAccount=e.WAYFORPAY_MERCHANT_ACCOUNT,orderReference=o.order_reference;
 const b=await providerCall({transactionType:'CHECK_STATUS',merchantAccount,orderReference,merchantSignature:sign(e.WAYFORPAY_SECRET_KEY,[merchantAccount,orderReference]),apiVersion:1});
 const code=providerReason(b),suffix=code?'_'+code:'';
 if(b.merchantAccount==null||b.orderReference==null||b.amount==null||b.currency==null)fail('refund_check_fields'+suffix,409);
 need(b.merchantAccount===merchantAccount,'refund_check_merchant'+suffix,409);
 need(b.orderReference===orderReference,'refund_check_reference'+suffix,409);
 need(b.currency===o.currency,'refund_check_currency'+suffix,409);
 need(minorAmount(b.amount)===o.amount_minor,'refund_check_amount'+suffix,409);
 need(typeof b.merchantSignature==='string'&&b.merchantSignature.length>0,'refund_check_signature_missing'+suffix,409);
 need(paymentSignature(e,b),'refund_check_signature_invalid'+suffix,409);
 need(typeof b.transactionStatus==='string'&&b.transactionStatus.length>0,'refund_check_status_missing'+suffix,409);
 return b;
}
function diagnosticError(err){return /^refund_check_(?:timeout|network|runtime|dns|tls|connection|json|http_[1-5]\d{2}|(?:fields|merchant|reference|currency|amount|signature_missing|signature_invalid|status_missing)(?:_\d{3,5})?)$/.test(err?.code||'')?err.code:'refund_check_failed'}
function statusDiagnostic(b,o){
 const status=canonicalStatus(b.transactionStatus),reason=providerReason(b),refundMinor=b.refundAmount==null?null:minorAmount(b.refundAmount);
 return {ok:true,verified:true,provider_status:['Approved','Declined','Refunded','Voided','Chargeback','RefundInProcessing','RefundedPartially','Pending','InProcessing','WaitingAuthComplete','Expired'].includes(status)?status:'Other',reason_code:reason,eligible:status==='Approved'&&reason==='1100'&&(refundMinor===null||refundMinor===0)&&o.status==='paid'&&o.provider_status==='Approved'};
}
async function refundState(e,ref,state,status=null,reason=null){
 await q(e,"UPDATE sales_refund_requests SET state=?,provider_status=?,reason_code=?,updated_at=? WHERE order_reference=? AND state<>'confirmed'",state,status,reason==null?null:String(reason).slice(0,30),now(),ref).run();
}
async function reconcileRefund(e,o,b){
 const ref=o.order_reference,status=canonicalStatus(b.transactionStatus),reported=b.refundAmount==null?null:minorAmount(b.refundAmount);
 if(['Refunded','Voided'].includes(status)&&(reported===null||reported===o.amount_minor||(status==='Voided'&&reported===0))){
  await callback(e,new Request(ORIGIN+'/api/cabinet/sales/callback',{method:'POST',body:JSON.stringify(b)}));
  await refundState(e,ref,'confirmed',status,b.reasonCode);return 'confirmed';
 }
 if(status==='RefundInProcessing'||status==='RefundedPartially'){
  await callback(e,new Request(ORIGIN+'/api/cabinet/sales/callback',{method:'POST',body:JSON.stringify(b)}));
  await refundState(e,ref,status==='RefundInProcessing'?'processing':'unknown',status,b.reasonCode);return status==='RefundInProcessing'?'processing':'unknown';
 }
 return 'unknown';
}
async function adminRefund(e,b,actor,checkOnly){
 need(configured(e),'setup',503);
 const ref=String(b.order_reference||'');need(/^dy-[a-f0-9-]{36}$/.test(ref));
 const o=await q(e,'SELECT * FROM sales_orders WHERE order_reference=?',ref).first();need(o&&o.paid_at&&o.amount_minor>0,'not_found',404);
 let existing=await q(e,'SELECT * FROM sales_refund_requests WHERE order_reference=?',ref).first();
 if(checkOnly){
  if(!existing){try{return statusDiagnostic(await checkedStatus(e,o),o)}catch(err){return {ok:false,diagnostic:diagnosticError(err)}}}
  if(existing.state!=='confirmed'){
   try{const status=await checkedStatus(e,o);await reconcileRefund(e,o,status);}catch(err){return {ok:false,state:existing.state,diagnostic:diagnosticError(err)};}
  }
  return {ok:true,state:(await q(e,'SELECT state FROM sales_refund_requests WHERE order_reference=?',ref).first()).state};
 }
 need(!existing&&o.status==='paid'&&o.provider_status==='Approved','refund_unavailable',409);
 const comment=String(b.comment||'').trim();
 need(b.confirm===true&&Number.isInteger(b.amount_minor)&&b.amount_minor===o.amount_minor&&b.currency===o.currency&&comment.length>=3&&comment.length<=250,'refund_confirmation',400);
 let pre;try{pre=await checkedStatus(e,o)}catch(err){fail(diagnosticError(err),409)}
 const before=canonicalStatus(pre.transactionStatus);
 if(before!=='Approved'||String(pre.reasonCode)!=='1100'||(pre.refundAmount!=null&&minorAmount(pre.refundAmount)!==0)){
  await reconcileRefund(e,o,pre);fail('refund_unavailable',409);
 }
 const ts=now(),reservation=await q(e,"INSERT OR IGNORE INTO sales_refund_requests(order_reference,amount_minor,currency,comment,actor,created_at,updated_at,state) SELECT order_reference,amount_minor,currency,?,?,?,?, 'requested' FROM sales_orders WHERE order_reference=? AND status='paid' AND provider_status='Approved' AND paid_at IS NOT NULL AND amount_minor=? AND currency=?",comment,actor,ts,ts,ref,o.amount_minor,o.currency).run();
 need(reservation.meta.changes===1,'refund_unavailable',409);
 const merchantAccount=e.WAYFORPAY_MERCHANT_ACCOUNT,amount=(o.amount_minor/100).toFixed(2),currency=o.currency;
 try{
  const result=await providerCall({transactionType:'REFUND',merchantAccount,orderReference:ref,amount,currency,comment,merchantSignature:sign(e.WAYFORPAY_SECRET_KEY,[merchantAccount,ref,amount,currency]),apiVersion:1});
  const shortSig=sign(e.WAYFORPAY_SECRET_KEY,[merchantAccount,ref,result.transactionStatus,result.reasonCode]);
  const trusted=result.merchantAccount===merchantAccount&&result.orderReference===ref&&matches(result.merchantSignature,shortSig);
  const st=canonicalStatus(result.transactionStatus);
  await refundState(e,ref,trusted&&st==='Declined'?'declined':trusted&&st==='RefundInProcessing'?'processing':'unknown',trusted?st||null:null,trusted?result.reasonCode:null);
 }catch{await refundState(e,ref,'unknown');}
 // Do not resend REFUND on timeout, error, or ambiguous response. Only CHECK_STATUS.
 try{const status=await checkedStatus(e,o);await reconcileRefund(e,o,status);}catch{/* Later signed callback or manual status check will reconcile. */}
 existing=await q(e,'SELECT state FROM sales_refund_requests WHERE order_reference=?',ref).first();
 return {ok:true,state:existing.state};
}
