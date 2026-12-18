const words={
 ua:{buy:'Придбати курс',days:'днів доступу',from:'Від',prices:'Обрати тариф у кабінеті',error:'Не вдалося завантажити тарифи. Перевір їх в особистому кабінеті.'},
 en:{buy:'Buy the course',days:'days of access',from:'From',prices:'Choose an offer in your account',error:'Could not load prices. Check the offers in your account.'},
 fr:{buy:'Acheter le programme',days:'jours d’accès',from:'À partir de',prices:'Choisir un tarif dans mon espace',error:'Impossible de charger les tarifs. Consultez-les dans votre espace.'}
};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const valid=p=>p&&typeof p.title==='string'&&['EUR','UAH'].includes(p.currency)&&Number.isSafeInteger(p.price_minor)&&p.price_minor>0&&Number.isInteger(p.access_days)&&p.access_days>=56&&p.access_days<=365;
export async function loadPublicCourse(root){
 const lang=root.dataset.courseSales;if(!Object.hasOwn(words,lang))return;
 const t=words[lang],offers=root.querySelector('[data-course-offers]'),hero=root.querySelector('[data-course-price]');
 if(!offers||!hero)return;
 const money=p=>new Intl.NumberFormat(lang==='ua'?'uk-UA':lang,{style:'currency',currency:p.currency}).format(p.price_minor/100);
 let rows;
 try{
  const res=await fetch('/api/cabinet/sales/catalog?lang='+lang,{cache:'no-store'});
  if(!res.ok)throw Error();
  const data=await res.json();if(!Array.isArray(data.products))throw Error();
  rows=data.products.filter(valid);
 }catch{const message=offers.querySelector('[data-course-message]')||offers.querySelector('p');if(message)message.textContent=t.error;return;}
 if(!rows.length)return;
 const card=el('article','price-card');
 for(const p of rows){
  const line=el('p');line.append(el('strong','',money(p)),document.createTextNode(' · '+p.access_days+' '+t.days));card.append(line);
 }
 const link=el('a','btn primary',t.prices);link.href='/'+lang+'/account/';card.append(link);
 offers.replaceChildren(card);
 const note=root.querySelector('[data-course-price-note]');if(note)note.textContent=note.dataset.liveLabel||'';
 const currencies=new Set(rows.map(p=>p.currency));
 if(currencies.size===1){const cheapest=rows.reduce((a,b)=>a.price_minor<=b.price_minor?a:b);hero.textContent=(rows.length>1?t.from+' ':'')+money(cheapest);}else if(note){hero.textContent=t.prices;}
 for(const a of root.querySelectorAll('[data-course-buy]'))a.textContent=t.buy;
 const euro=root.querySelector('[data-course-eur]');if(euro)euro.hidden=!rows.some(p=>p.currency==='EUR');
}
export async function loadStudioCatalog(root){
 const lang=root.dataset.studioCatalog;if(!Object.hasOwn(words,lang))return;
 const price=root.querySelector('[data-studio-price]'),note=root.querySelector('[data-studio-price-note]');if(!price||!note)return;
 try{
  const response=await fetch('/api/cabinet/sales/catalog?lang='+lang,{cache:'no-store'});
  if(!response.ok)return;
  const data=await response.json();if(!Array.isArray(data.products))return;
  const rows=data.products.filter(valid);if(!rows.length)return;
  const currencies=new Set(rows.map(p=>p.currency));
  if(currencies.size===1){const cheapest=rows.reduce((a,b)=>a.price_minor<=b.price_minor?a:b);price.textContent=(rows.length>1?words[lang].from+' ':'')+new Intl.NumberFormat(lang==='ua'?'uk-UA':lang,{style:'currency',currency:cheapest.currency}).format(cheapest.price_minor/100);}
  else price.textContent=words[lang].prices;
  note.textContent='';
 }catch{/* Retain explicitly labelled planned launch price. */}
}
if(typeof document!=='undefined'){
 for(const root of document.querySelectorAll('[data-course-sales]'))loadPublicCourse(root);
 for(const root of document.querySelectorAll('[data-studio-catalog]'))loadStudioCatalog(root);
}
