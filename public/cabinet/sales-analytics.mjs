const KEY='dy_cookie_preferences_v2',CONTEXT='dy_root_sales_context_v1',ORDER='dy_root_sales_order_v1';
const MAX=180*864e5;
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
 const c=salesContext(win);if(!c||!/^dy-[a-f0-9-]{36}$/i.test(ref))return;
 try{win.sessionStorage.setItem(ORDER,JSON.stringify({ref,at:Date.now()}));}catch{return}
 try{await api('sales/analytics',{...c,event:'begin_checkout',order_reference:ref})}catch{}
}
export async function saleReturned(api,win=window,attempt=0){
 let order;try{order=read(win.sessionStorage,ORDER)}catch{return}
 if(!order)return;
 const c=salesContext(win);
 try{
 if(!c||Date.now()-order.at>72*3600e3){win.sessionStorage.removeItem(ORDER);return}
 const result=await api('sales/analytics',{...c,event:'purchase',order_reference:order.ref});
 if(result.state!=='pending')win.sessionStorage.removeItem(ORDER);
 else if(attempt<3&&typeof win.setTimeout==='function')win.setTimeout(()=>saleReturned(api,win,attempt+1),5000);
 }catch{}
}
