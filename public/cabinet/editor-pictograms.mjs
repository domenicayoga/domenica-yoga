const pathOK=v=>typeof v==='string'&&v.length<=250&&v.split('/').every(s=>s!=='.'&&s!=='..'&&/^[\p{L}\p{M}\p{N}_. ()-]+$/u.test(s))&&/\.(svg|gif|png|webp)$/i.test(v);
function files(){try{return JSON.parse(document.querySelector('#dy-cabinet')?.dataset.pictograms||'[]').filter(pathOK)}catch{return []}}
const label=v=>v.split('/').pop().replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ');
const words={ua:['Піктограма','Стандартна','Ширина колонок'],en:['Pictogram','Default','Column width'],fr:['Pictogramme','Par défaut','Largeur des colonnes']};
function generic(kind){const n=document.createElement('span');n.className='dy-pictogram';n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+(kind==='book'?'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15"/>':'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>')+'</svg>';return n}
export function pictogram(value,kind='workout',fallback=true){
 if(!pathOK(value)){
  if(!fallback)return null;
  const universal=kind==='workout'&&files().find(v=>/^(universal|general|workout|training|movement)[._ -]/i.test(v.split('/').pop()));
  if(universal)return pictogram(universal,kind,false);
  return generic(kind)
 }
 const n=document.createElement('span');n.className='dy-pictogram';n.setAttribute('aria-hidden','true');const img=document.createElement('img');img.alt='';img.src='/assets/icons/pictograms/'+value.split('/').map(encodeURIComponent).join('/');img.decoding='async';img.onerror=()=>n.replaceChildren(generic(kind));n.append(img);return n;
}
export function pictogramPicker(value,lang,change,kind='workout'){
 const w=words[lang]||words.ua,wrap=document.createElement('div');wrap.className='dy-re-field dy-pictogram-picker';
 const heading=document.createElement('span');heading.textContent=w[0];const details=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div');grid.className='dy-pictogram-options';details.append(summary,grid);wrap.append(heading,details);
 let selected=value||'';const choices=['',...new Set([...files(),...(pathOK(value)?[value]:[])])];
 function draw(){summary.replaceChildren(pictogram(selected,kind),document.createTextNode(selected?label(selected):w[1]));grid.replaceChildren();for(const name of choices){const b=document.createElement('button');b.type='button';b.className='dy-pictogram-option';b.setAttribute('aria-pressed',String(name===selected));b.append(pictogram(name,kind),document.createTextNode(name?label(name):w[1]));b.onclick=()=>{selected=name;change(name);draw();details.open=false;summary.focus()};grid.append(b)}}
 draw();return wrap;
}
export function resizableEditor(host,kind,lang){
 const head=host.querySelector('.dy-re-head'),grid=host.querySelector('.dy-re-grid');if(!head||!grid)return;
 const key='dy-editor-columns-'+kind,w=words[lang]||words.ua;
 let sizes=[28,40,32];try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===3&&v.every((x,i)=>Number.isFinite(x)&&x>=[20,29,23][i])&&Math.abs(v.reduce((a,b)=>a+b,0)-100)<.01)sizes=v}catch{}
 const apply=()=>{host.style.setProperty('--dy-editor-columns',sizes.map(n=>'minmax(0,'+n+'fr)').join(' '));handles.forEach((h,i)=>h.setAttribute('aria-valuenow',String(Math.round(sizes.slice(0,i+1).reduce((a,b)=>a+b,0)))))};
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(sizes))}catch{}};
 const min=[20,29,23],handles=[];
 function move(i,start,delta){const bounded=Math.max(min[i]-start[i],Math.min(start[i+1]-min[i+1],delta));sizes=[...start];sizes[i]+=bounded;sizes[i+1]-=bounded;apply()}
 for(let i=0;i<2;i++){const h=document.createElement('button');h.type='button';h.className='dy-editor-resize';h.setAttribute('role','separator');h.setAttribute('aria-label',w[2]+' '+(i+1));h.setAttribute('aria-orientation','vertical');h.setAttribute('aria-valuemin','0');h.setAttribute('aria-valuemax','100');h.title=w[2];head.children[i].append(h);handles.push(h);
  h.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();h.focus();const start=[...sizes],x=e.clientX,width=head.getBoundingClientRect().width;h.setPointerCapture(e.pointerId);h.onpointermove=p=>move(i,start,(p.clientX-x)/width*100);const end=()=>{h.onpointermove=null;h.onpointerup=null;h.onpointercancel=null;h.onlostpointercapture=null;host.classList.remove('is-resizing');store()};host.classList.add('is-resizing');h.onpointerup=h.onpointercancel=h.onlostpointercapture=end};
  h.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();move(i,[...sizes],e.key==='ArrowLeft'?-2:2);store()};
  h.ondblclick=()=>{sizes=[28,40,32];apply();store()};
 }
 apply();
}
