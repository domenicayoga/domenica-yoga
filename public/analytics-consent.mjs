// Public-page GA4 only. No account, payment, health, or advertising events.
export const ID = 'G-D9Z5QYWKEM';
export const KEY = 'dy_analytics_consent_v1';
export const MAX_AGE = 180 * 86400;
export function publicPage(path) {
  return /^\/(en|fr|ua)(\/|$)/.test(path) && !/(^|\/)(account|cabinet|checkout|payment|auth|api)(\/|$)/i.test(path);
}
export function readChoice(storage, now=Date.now()) {
  try {
    const v=JSON.parse(storage.getItem(KEY));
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
export function initAnalytics(doc=document,win=window){
  if(!publicPage(win.location.pathname))return;
  const banner=doc.getElementById('dy-cookie-banner');
  if(!banner)return;
  const prefs=[...doc.querySelectorAll('[data-cookie-preferences]')];
  const close=banner.querySelector('[data-cookie-close]');
  let storage;try{storage=win.localStorage;}catch{}
  let choice=readChoice(storage);
  let loaded=false;
  const disable='ga-disable-'+ID;
  win[disable]=true;
  function start(){
    if(loaded||choice!=='granted')return;
    loaded=true;win[disable]=false;
    win.dataLayer=win.dataLayer||[];
    win.gtag=function(){win.dataLayer.push(arguments);};
    win.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    win.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    win.gtag('js',new Date());
    const location=cleanLocation(win.location.href);
    const referrer=cleanReferrer(doc.referrer);
    win.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:MAX_AGE,cookie_update:false,page_location:location,page_referrer:referrer});
    win.gtag('event','page_view',{send_to:ID,page_location:location,page_referrer:referrer,page_title:doc.title});
    const tag=doc.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+ID;
    tag.dataset.dyAnalytics='true';doc.head.appendChild(tag);
  }
  function clearCookies(){
    for(const entry of doc.cookie.split(';')){
      const name=entry.split('=')[0].trim();
      if(!/^_ga(?:_[A-Z0-9]+)?$/i.test(name))continue;
      for(const domain of ['', '; Domain='+win.location.hostname,'; Domain=domenicayoga.com']){
        doc.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;
      }
    }
  }
  function setChoice(next){
    const wasLoaded=loaded;
    choice=next;
    try{storage?.setItem(KEY,JSON.stringify({choice,at:Date.now()}));}catch{}
    banner.hidden=true;
    if(choice==='granted')start();
    else{
      win[disable]=true;clearCookies();
      // Remove the already executed tag by navigating to a fresh, non-tracking document.
      if(wasLoaded)win.location.reload();
    }
  }
  prefs.forEach(button=>{button.hidden=false;button.addEventListener('click',()=>{banner.hidden=false;close.hidden=!choice;banner.querySelector('[data-cookie-choice="denied"]').focus();});});
  banner.querySelectorAll('[data-cookie-choice]').forEach(button=>button.addEventListener('click',()=>setChoice(button.dataset.cookieChoice)));
  close.addEventListener('click',()=>{if(choice){banner.hidden=true;prefs[0]?.focus();}});
  win.addEventListener('storage',event=>{
    if(event.key!==KEY&&event.key!==null)return;
    const updated=readChoice(storage);
    if(updated===choice)return;
    win[disable]=true;
    if(loaded){clearCookies();win.location.reload();return;}
    choice=updated;banner.hidden=!!choice;
    if(choice==='granted')start();
  });
  banner.hidden=!!choice;
  if(choice==='granted')start();
}
if(typeof document!=='undefined')initAnalytics();
