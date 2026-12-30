// Explicitly consented ROOT ecommerce only. No account IDs, emails, order references,
// card/payment-provider data, health data or cabinet URLs sent to Google.
const COURSE='healthy-body-stage-1',ID='G-D9Z5QYWKEM';
const Q=(e,s,...a)=>e.DB.prepare(s).bind(...a);
const epoch=()=>Math.floor(Date.now()/1000);
export async function saleAnalytics(e,a,b,send=fetch){
 const t=epoch(), name=b?.event;
 if(!e.GA4_API_SECRET||a.admin||b?.consent!==true||!['begin_checkout','purchase'].includes(name)||
    typeof b.client_id!=='string'||!/^\d{1,20}\.\d{1,20}$/.test(b.client_id)||
    !Number.isSafeInteger(b.session_id)||b.session_id<=0||b.session_id>t+60||
    typeof b.order_reference!=='string'||!/^dy-[a-f0-9-]{36}$/i.test(b.order_reference))return {state:'skipped'};
 const o=await Q(e,`SELECT order_reference,product_type,amount_minor,currency,status,provider_status,paid_at,created_at
   FROM sales_orders WHERE order_reference=? AND user_id=? AND course_id=? AND product_type='course'`,b.order_reference,a.id,COURSE).first();
 if(!o||o.currency!=='UAH'||!Number.isSafeInteger(o.amount_minor)||o.amount_minor<=0||o.created_at<t-72*3600||o.created_at>t+60)return {state:'skipped'};
 if(name==='begin_checkout'&&(o.status!=='pending'||t-o.created_at>900))return {state:'skipped'};
 if(name==='purchase'&&(o.status!=='paid'||o.provider_status!=='Approved'||!o.paid_at))return {state:o.status==='pending'?'pending':'skipped'};
 if(name==='purchase'&&(o.paid_at<t-72*3600||o.paid_at>t+60))return {state:'skipped'};
 // Atomic claim: at most one transmission attempt per order/event.
 await Q(e,'CREATE TABLE IF NOT EXISTS ga4_sales_events (event_key TEXT PRIMARY KEY, created_at INTEGER NOT NULL)').run();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('dy-root-ga4:'+o.order_reference));
 const tx=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 const claim=await Q(e,'INSERT OR IGNORE INTO ga4_sales_events(event_key,created_at) VALUES(?,?)',name+':'+tx,t).run();
 if(!claim.meta.changes)return {state:'recorded'};
 const value=o.amount_minor/100;
 const params={currency:'UAH',value,items:[{item_id:'ROOT',item_name:'ROOT.',price:value,quantity:1}],engagement_time_msec:1};
 if(t-b.session_id<=86400)params.session_id=b.session_id;
 if(name==='purchase')params.transaction_id=tx;
 const payload={client_id:b.client_id,consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},events:[{name,params}]};
 if(name==='purchase')payload.timestamp_micros=o.paid_at*1000000;
 try{
  const result=await send('https://www.google-analytics.com/mp/collect?measurement_id='+ID+'&api_secret='+encodeURIComponent(e.GA4_API_SECRET),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(3500)});
  // Do not retry an uncertain send (avoid double attribution). GA HTTP 2xx is acceptance, not proof of report processing.
  return {state:result.ok?'recorded':'unconfirmed'};
 }catch{return {state:'unconfirmed'};}
}
