// Consent-gated GA4 and Meta Pixel; no account, checkout or health-page tracking.
export const ID = 'G-D9Z5QYWKEM';
export const KEY = 'dy_cookie_preferences_v2';
export const LEGACY_KEY = 'dy_analytics_consent_v1';
export const PIXEL_ID = '1159228097027563';
export const MAX_AGE = 180 * 86400;
export function publicPage(path) {
  return /^\/(en|fr|ua)(\/|$)/.test(path) && !/(^|\/)(account|cabinet|checkout|payment|auth|api)(\/|$)/i.test(path);
}
export function readChoice(storage, now=Date.now()) {
  try {
    const v=JSON.parse(storage.getItem(LEGACY_KEY));
    return v && ['granted','denied'].includes(v.choice) &&
      Number.isFinite(v.at) && v.at<=now && now-v.at<MAX_AGE*1000 ? v.choice : null;
  } catch {return null;}
}
export function cleanLocation(href) {
  const u=new URL(href);
  const output=new URL(u.origin+u.pathname);
  // Retain conventional campaign labels, not arbitrary URL parameters or fragments.
  for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']){
    const v=u.searchParams.get(key);
    if(v && /^[a-z0-9._~-]{1,100}$/i.test(v))output.searchParams.set(key,v);
  }
  return output.href;
}
export function cleanReferrer(referrer) {
  try {const u=new URL(referrer);return u.protocol==='https:'||u.protocol==='http:'?u.origin+'/':'';}catch{return '';}
}
export function readPreferences(storage,now=Date.now()){
  try{
    const v=JSON.parse(storage.getItem(KEY));
    if(v && typeof v.analytics==='boolean' && typeof v.marketing==='boolean' &&
       Number.isFinite(v.at) && v.at<=now && now-v.at<MAX_AGE*1000)
      return {analytics:v.analytics,marketing:v.marketing,complete:typeof v.sales==='boolean'};
  }catch{}
  // Reuse a still-valid analytics choice, never extend it to marketing.
  return {analytics:readChoice(storage,now)==='granted',marketing:false,complete:false};
}
export function analyticsPage(path){
  return publicPage(path) && !/^\/(en\/resources|fr\/ressources|ua\/materialy)(\/|$)/i.test(path);
}
const home=/^\/(ua|en|fr)\/?$/;
const safeCampaigns={
  utm_source:/^(instagram|facebook|meta|ig|fb)$/,
  utm_medium:/^(social|paid_social|organic_social|cpc|bio|story|reels)$/,
  utm_campaign:/^(root|flow|life|domenicayoga|website|launch|root_launch)$/,
  utm_content:/^(bio|story|reels|post|ad|profile)$/
};
export function metaPage(href,referrer=''){
  try{
    const u=new URL(href);
    if(u.origin!=='https://domenicayoga.com'||!home.test(u.pathname)||u.hash)return false;
    const seen=new Set();
    for(const [k,v] of u.searchParams){
      if(seen.has(k))return false;
      seen.add(k);
      if(k==='fbclid'){if(!/^[a-zA-Z0-9_-]{1,250}$/.test(v))return false;}
      else if(!Object.hasOwn(safeCampaigns,k)||!safeCampaigns[k].test(v))return false;
    }
    if(!referrer)return true;
    const r=new URL(referrer);
    if(r.protocol!=='https:'||r.username||r.password||r.port||r.search||r.hash)return false;
    if(r.origin===u.origin)return home.test(r.pathname)||r.pathname==='/';
    return r.pathname==='/' && /^(?:(?:www|l|lm|m)\.)?(?:instagram\.com|facebook\.com|google\.com|google\.fr|google\.com\.ua)$/.test(r.hostname);
  }catch{return false;}
}
const rootPages=new Set(['/ua/kurs-8-tyzhniv','/en/8-week-course','/fr/programme-8-semaines']);
export function isRootPage(path){return rootPages.has(path.replace(/\/$/,''));}
export function rootItem(){return {item_id:'ROOT',item_name:'ROOT.',quantity:1};}
export function rootAccountClick(event,location){
  const a=event.target?.closest?.('a');
  if(!a||!a.closest('[data-course-sales]')||
     !(a.hasAttribute('data-course-buy')||a.closest('[data-course-offers]')))return false;
  try{
    const url=new URL(a.href,location.href);
    const lang=location.pathname.split('/')[1];
    return url.origin===new URL(location.href).origin&&url.pathname.replace(/\/$/,'')===`/${lang}/account`&&!url.search&&!url.hash;
  }catch{return false;}
}
export function initAnalytics(doc=document,win=window){
  if(!publicPage(win.location.pathname))return;
  const banner=doc.getElementById('dy-cookie-banner');
  if(!banner)return;
  const prefs=[...doc.querySelectorAll('[data-cookie-preferences]')];
  const options=banner.querySelector('[data-cookie-options]');
  const analyticsBox=banner.querySelector('[data-cookie-analytics]');
  const marketingBox=banner.querySelector('[data-cookie-marketing]');
  let storage;try{storage=win.localStorage;}catch{}
  let choice=readPreferences(storage);
  let analyticsLoaded=false,metaLoaded=false;
  const salesKey='dy_root_sales_context_v1';
  function captureSalesContext(){
    if(!isRootPage(win.location.pathname)||!analyticsLoaded||!choice.analytics)return;
    let p;try{p=JSON.parse(storage.getItem(KEY));}catch{return}
    if(!p||p.sales!==true||p.analytics!==true)return;
    const at=p.at;
    win.gtag('get',ID,'client_id',client_id=>{
      win.gtag('get',ID,'session_id',raw=>{
        try{
          const latest=JSON.parse(storage.getItem(KEY)),session_id=Number(raw);
          if(latest?.at!==at||latest.sales!==true||latest.analytics!==true||
            !/^\d{1,20}\.\d{1,20}$/.test(client_id)||!Number.isSafeInteger(session_id)||session_id<=0)return;
          win.sessionStorage.setItem(salesKey,JSON.stringify({client_id,session_id,consentAt:at,at:Date.now()}));
        }catch{}
      });
    });
  }
  const disable='ga-disable-'+ID;
  win[disable]=true;
  function startAnalytics(){
    if(analyticsLoaded||!choice.analytics||!analyticsPage(win.location.pathname))return;
    analyticsLoaded=true;win[disable]=false;
    win.dataLayer=win.dataLayer||[];
    win.gtag=function(){win.dataLayer.push(arguments);};
    win.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    win.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    win.gtag('js',new Date());
    const location=cleanLocation(win.location.href);
    const referrer=cleanReferrer(doc.referrer);
    win.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:MAX_AGE,cookie_update:false,page_location:location,page_referrer:referrer});
    win.gtag('event','page_view',{send_to:ID,page_location:location,page_referrer:referrer,page_title:doc.title});
    if(isRootPage(win.location.pathname)){
      win.gtag('event','view_item',{send_to:ID,items:[rootItem()],page_location:location,page_referrer:referrer});
      doc.addEventListener('click',event=>{
        if(!choice.analytics||win[disable]||event.isTrusted===false||!rootAccountClick(event,win.location))return;
        win.gtag('event','root_account_click',{send_to:ID,items:[rootItem()],page_location:location,transport_type:'beacon'});
      },true);
    }
    const tag=doc.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+ID;
    tag.dataset.dyAnalytics='true';doc.head.appendChild(tag);
  }
  function startMeta(){
    if(metaLoaded||!choice.marketing||!metaPage(win.location.href,doc.referrer)||win.fbq)return;
    metaLoaded=true;
    const fbq=win.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments);};
    win._fbq=fbq;fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
    fbq('consent','grant');
    fbq('set','autoConfig',false,PIXEL_ID);
    fbq('init',PIXEL_ID);
    fbq('trackSingle',PIXEL_ID,'PageView');
    const tag=doc.createElement('script');tag.async=true;tag.src='https://connect.facebook.net/en_US/fbevents.js';
    tag.referrerPolicy='no-referrer';tag.dataset.dyMeta='true';doc.head.appendChild(tag);
  }
  function clearCookies(pattern){
    for(const entry of doc.cookie.split(';')){
      const name=entry.split('=')[0].trim();
      if(!pattern.test(name))continue;
      for(const domain of ['', '; Domain='+win.location.hostname,'; Domain=domenicayoga.com']){
        doc.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;
      }
    }
  }
  function apply(next){
    const revokeGA=analyticsLoaded&&!next.analytics, revokeMeta=metaLoaded&&!next.marketing;
    choice=next;
    if(!choice.analytics){try{win.sessionStorage.removeItem(salesKey);win.sessionStorage.removeItem('dy_root_sales_order_v1');}catch{}win[disable]=true;clearCookies(/^_ga(?:_[A-Z0-9]+)?$/i);}
    if(!choice.marketing){
      if(revokeMeta)win.fbq('consent','revoke');
      clearCookies(/^_fb[pc]$/);
    }
    if(revokeGA||revokeMeta){win.location.reload();return;}
    startAnalytics();startMeta();captureSalesContext();
  }
  function render(){
    analyticsBox.checked=choice.analytics;marketingBox.checked=choice.marketing;
    banner.hidden=choice.complete;options.open=false;
  }
  function setChoice(analytics,marketing){
    const next={analytics,marketing,complete:true};
    try{storage?.setItem(KEY,JSON.stringify({analytics,marketing,sales:analytics,at:Date.now()}));storage?.removeItem(LEGACY_KEY);}catch{}
    apply(next);render();
  }
  prefs.forEach(button=>{button.hidden=false;button.addEventListener('click',()=>{
    render();banner.hidden=false;options.open=true;banner.querySelector('[data-cookie-choice="denied"]').focus();
  });});
  banner.querySelectorAll('[data-cookie-choice]').forEach(button=>button.addEventListener('click',()=>{
    const yes=button.dataset.cookieChoice==='granted';setChoice(yes,yes);
  }));
  banner.querySelector('[data-cookie-save]').addEventListener('click',()=>setChoice(analyticsBox.checked,marketingBox.checked));
  win.addEventListener('storage',event=>{
    if(event.key!==KEY&&event.key!==LEGACY_KEY&&event.key!==null)return;
    const updated=readPreferences(storage);
    if(updated.analytics===choice.analytics&&updated.marketing===choice.marketing&&updated.complete===choice.complete)return;
    apply(updated);render();
  });
  render();apply(choice);
}
if(typeof document!=='undefined')initAnalytics();
