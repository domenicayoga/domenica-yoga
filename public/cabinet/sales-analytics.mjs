const KEY='dy_cookie_preferences_v2',CONTEXT='dy_root_sales_context_v1',ORDER='dy_root_sales_order_v1';
const MAX=180*864e5;
const ROOT='healthy-body-stage-1';
// Stable product identity, independent of title or locale. The Worker separately
// verifies course_id, product_type, order owner and payment state against D1.
export function isRootCourseOffer(product){
 if(!product||(product.course_id&&product.course_id!==ROOT))return false;
 if(product.product_type!=null)return product.course_id===ROOT&&product.product_type==='course';
 return typeof product.id==='string'&&/^stage1-course(?:-[a-f0-9-]{36})?$/i.test(product.id);
}
function report(event,state){
 // Only fixed status labels, never identity, order reference or analytics identifiers.
 const safe=['recorded','skipped','pending','unconfirmed','no_context','request_failed'];
 console.info('[Domenica GA4] '+event+': '+(safe.includes(state)?state:'unconfirmed'));
}
function read(store,key){try{return JSON.parse(store.getItem(key))}catch{return null}}
export function salesContext(win=window){
 try{
 const p=read(win.localStorage,KEY),c=read(win.sessionStorage,CONTEXT),now=Date.now();
 if(!p||p.analytics!==true||p.sales!==true||!Number.isFinite(p.at)||p.at>now||now-p.at>=MAX||
 !c||c.consentAt!==p.at||!Number.isFinite(c.at)||c.at>now||now-c.at>72*3600e3||
 !/^\d{1,20}\.\d{1,20}$/.test(c.client_id)||!Number.isSafeInteger(c.session_id)||c.session_id<=0)return null;
 return {client_id:c.client_id,session_id:c.session_id,consent:true};
 }catch{return null}
}
export async function saleStarted(api,ref,win=window){
 const c=salesContext(win);if(!c){report('begin_checkout','no_context');return}if(!/^dy-[a-f0-9-]{36}$/i.test(ref))return;
 try{win.sessionStorage.setItem(ORDER,JSON.stringify({ref,at:Date.now()}));}catch{return}
 try{const result=await api('sales/analytics',{...c,event:'begin_checkout',order_reference:ref});report('begin_checkout',result.state)}catch{report('begin_checkout','request_failed')}
}
export async function saleReturned(api,win=window,attempt=0){
 let order;try{order=read(win.sessionStorage,ORDER)}catch{return}
 if(!order)return;
 const c=salesContext(win);
 try{
 if(!c||Date.now()-order.at>72*3600e3){win.sessionStorage.removeItem(ORDER);return}
 const result=await api('sales/analytics',{...c,event:'purchase',order_reference:order.ref});
 report('purchase',result.state);
 if(result.state!=='pending')win.sessionStorage.removeItem(ORDER);
 else if(attempt<3&&typeof win.setTimeout==='function')win.setTimeout(()=>saleReturned(api,win,attempt+1),5000);
 }catch{}
}

// Refund adjustments use active consent and an existing GA browser identifier;
// no tracking tag is loaded in the cabinet. No personal data is sent.
export function refundContext(win=window){
 try{
 const p=read(win.localStorage,KEY),now=Date.now();
 if(!p||p.analytics!==true||p.sales!==true||!Number.isFinite(p.at)||p.at>now||now-p.at>=MAX)return null;
 const c=salesContext(win);
 if(c)return {client_id:c.client_id,consent:true};
 const ga=win.document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('_ga='));
 const m=/^_ga=GA\d+\.\d+\.(\d{1,20}\.\d{1,20})$/.exec(ga||'');
 return m?{client_id:m[1],consent:true}:null;
 }catch{return null}
}
let refundRunning=false;
export async function saleRefunds(api,win=window){
 if(refundRunning||!refundContext(win))return;
 refundRunning=true;
 try{
 const result=await api('sales/orders');
 for(const order of (result.orders||[]).filter(o=>o.course_id===ROOT&&['Refunded','Voided'].includes(o.provider_status)).slice(0,20)){
 const c=refundContext(win);if(!c)break;
 if(!/^dy-[a-f0-9-]{36}$/i.test(order.order_reference))continue;
 try{const r=await api('sales/analytics',{...c,event:'refund',order_reference:order.order_reference});report('refund',r.state)}catch{report('refund','request_failed')}
 }
 }catch{}finally{refundRunning=false}
}
