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
 }catch{const message=offers.querySelector('p');if(message)message.textContent=t.error;return;}
 if(!rows.length)return;
 const card=el('article','price-card');
 for(const p of rows){
  const line=el('p');line.append(el('strong','',money(p)),document.createTextNode(' · '+p.access_days+' '+t.days));card.append(line);
 }
 const link=el('a','btn primary',t.prices);link.href='/'+lang+'/account/';card.append(link);
 offers.replaceChildren(card);
 const currencies=new Set(rows.map(p=>p.currency));
 if(currencies.size===1){const cheapest=rows.reduce((a,b)=>a.price_minor<=b.price_minor?a:b);hero.textContent=(rows.length>1?t.from+' ':'')+money(cheapest);}
 for(const a of root.querySelectorAll('[data-course-buy]'))a.textContent=t.buy;
 const euro=root.querySelector('[data-course-eur]');if(euro)euro.hidden=!rows.some(p=>p.currency==='EUR');
}
if(typeof document!=='undefined'){const root=document.querySelector('[data-course-sales]');if(root)loadPublicCourse(root);}
