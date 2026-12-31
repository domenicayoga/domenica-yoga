import {approvedPictograms} from './pictogram-catalog.mjs?v=2310';
const pathOK=v=>typeof v==='string'&&v.length<=250&&v.split('/').every(s=>s!=='.'&&s!=='..'&&/^[\p{L}\p{M}\p{N}_. ()-]+$/u.test(s))&&/\.(svg|gif|png|webp)$/i.test(v);
const uploaded=v=>/^uploads\/[a-f0-9]{32}\.png$/.test(v);
let uploads=[],listRequest=null;
function discoveredFiles(){
 try{return JSON.parse(document.querySelector('#dy-cabinet')?.dataset.pictograms||'[]').filter(pathOK)}catch{return []}
}
function staticValue(value,discovered=discoveredFiles()){
 if(!pathOK(value)||uploaded(value))return value;
 const name=value.split('/').pop();
 // Old approved/ values remain valid; stored uploads keep their API route.
 if(value.startsWith('approved/')&&discovered.includes(name))return name;
 if(discovered.includes(value))return value;
 if(discovered.includes(name))return name;
 const matches=discovered.filter(v=>v.split('/').pop()===name);
 if(matches.length===1)return matches[0];
 return value.startsWith('approved/')?name:value;
}
function files(){
 const discovered=discoveredFiles();
 const builtins=approvedPictograms.map(n=>staticValue(n,discovered));
 return [...new Set([...builtins,...discovered,...uploads.map(x=>x.value)])];
}
const translations={
 ua:['Основи руху','Дихання','Мобільність','Гнучкість','Сила','Витривалість','Відновлення','Розслаблення','Баланс','Статика','Кор','Косі м’язи','Хребет','Грудний відділ','Поперек','Таз','Кульшові суглоби','М’язи тазового дна','Ноги','Стопи','Ротація','МФР','Присідання','Кішка','Собака мордою вниз','Плечолопатковий ритм','Плечові суглоби','Стабільність таза','Стабільність лопаток','Стабільність тулуба','Діастаз'],
 fr:['Bases du mouvement','Respiration','Mobilité','Souplesse','Force','Endurance','Récupération','Relaxation','Équilibre','Statique','Centre','Obliques','Colonne','Thorax','Lombaires','Bassin','Hanches','Plancher pelvien','Jambes','Pieds','Rotation','Relâchement myofascial','Squat','Chat','Chien tête en bas','Rythme scapulo-huméral','Épaules','Stabilité du bassin','Stabilité scapulaire','Stabilité du tronc','Diastasis']
};
const label=(v,lang)=>{const saved=uploads.find(x=>x.value===v);if(saved)return saved.name;const name=v.split('/').pop(),i=approvedPictograms.indexOf(name);return translations[lang]?.[i]|| (uploaded(v)?({ua:'Власна піктограма',en:'Custom pictogram',fr:'Pictogramme personnalisé'}[lang]):name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '))};
const words={ua:['Піктограма','Стандартна','Ширина колонок','+ Додати піктограму','Завантаження…','Не вдалося завантажити. Спробуй ще раз.','Назва піктограми','Завантажено. Збережи тренування або розділ.'],en:['Pictogram','Default','Column width','+ Add pictogram','Uploading…','Could not upload. Please try again.','Pictogram name','Uploaded. Save the workout or section.'],fr:['Pictogramme','Par défaut','Largeur des colonnes','+ Ajouter un pictogramme','Chargement…','Échec du chargement. Réessayez.','Nom du pictogramme','Ajouté. Enregistrez la séance ou la section.']};
function generic(kind){const n=document.createElement('span');n.className='dy-pictogram';n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+(kind==='book'?'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15"/>':'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>')+'</svg>';return n}
export function pictogram(value,kind='workout',fallback=true){
 if(!pathOK(value)){if(!fallback)return null;return generic(kind)}
 const resolved=staticValue(value);
 const n=document.createElement('span');n.className='dy-pictogram';n.setAttribute('aria-hidden','true');const img=document.createElement('img');img.alt='';img.src=uploaded(resolved)?'/api/cabinet/pictograms/'+resolved.split('/').pop():'/assets/pictograms/'+resolved.split('/').map(encodeURIComponent).join('/');img.decoding='async';
 img.onerror=()=>n.replaceChildren(generic(kind));n.append(img);return n;
}
async function loadUploads(api){if(!api)return;if(!listRequest)listRequest=api('admin/pictograms').then(r=>{uploads=r.icons.filter(x=>uploaded(x.value)&&typeof x.name==='string');return uploads}).catch(e=>{listRequest=null;throw e});return listRequest}
async function raster(file){
 if(!file||file.size>2*1024*1024||!(/\.(svg|gif|png|webp|jpe?g)$/i.test(file.name)))throw Error('invalid image');
 // Force the image type from the accepted extension; load as an image, not a document.
 const ext=file.name.split('.').pop().toLowerCase(),mime={svg:'image/svg+xml',gif:'image/gif',png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg'}[ext];
 const url=URL.createObjectURL(new Blob([file],{type:mime}));try{
 const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('invalid dimensions');
 const ratio=Math.min(1,256/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
 let png=canvas.toDataURL('image/png').split(',')[1];if(png.length>180000){const small=document.createElement('canvas');small.width=Math.max(1,Math.round(canvas.width*.65));small.height=Math.max(1,Math.round(canvas.height*.65));small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);png=small.toDataURL('image/png').split(',')[1]}if(png.length>180000)throw Error('image too large');return png;
 }finally{URL.revokeObjectURL(url)}
}
export function pictogramPicker(value,lang,change,kind='workout',api){
 const w=words[lang]||words.ua,wrap=document.createElement('div');wrap.className='dy-re-field dy-pictogram-picker';
 const heading=document.createElement('span');heading.textContent=w[0];const details=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div');grid.className='dy-pictogram-options';details.append(summary,grid);wrap.append(heading,details);
 let selected=staticValue(value||''),uploading=false;const status=document.createElement('small');status.setAttribute('role','status');
 function choose(name){selected=name;change(name);draw();details.open=false;summary.focus()}
 function draw(){summary.replaceChildren(pictogram(selected,kind),document.createTextNode(selected?label(selected,lang):w[1]));grid.replaceChildren();for(const name of ['',...new Set([...files(),...(pathOK(selected)?[selected]:[])])]){const b=document.createElement('button');b.type='button';b.className='dy-pictogram-option';b.setAttribute('aria-pressed',String(name===selected));b.append(pictogram(name,kind),document.createTextNode(name?label(name,lang):w[1]));b.onclick=()=>{if(!uploading)choose(name)};grid.append(b)}}
 if(api){
 const file=document.createElement('input');file.type='file';file.accept='.svg,.gif,.png,.webp,.jpg,.jpeg';file.hidden=true;
 const add=document.createElement('button');add.type='button';add.className='dy-btn dy-pictogram-add';add.textContent=w[3];add.onclick=()=>file.click();
 file.onchange=async()=>{const f=file.files?.[0];file.value='';if(!f||uploading)return;const name=prompt(w[6],f.name.replace(/\.[^.]+$/,''));if(!name?.trim())return;
 uploading=true;add.disabled=true;status.textContent=w[4];try{await loadUploads(api).catch(()=>{});const result=await api('admin/pictograms',{name:name.trim(),png:await raster(f)});uploads=[result,...uploads.filter(x=>x.value!==result.value)];if(wrap.isConnected){choose(result.value);status.textContent=w[7]}}catch{if(wrap.isConnected)status.textContent=w[5]}finally{uploading=false;add.disabled=false}};
 wrap.append(add,file,status);
 loadUploads(api).then(()=>{if(wrap.isConnected)draw()}).catch(()=>{if(wrap.isConnected)status.textContent=w[5]});
 details.addEventListener('toggle',()=>{if(details.open)loadUploads(api).then(()=>{if(wrap.isConnected)draw()}).catch(()=>{})});
 }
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
