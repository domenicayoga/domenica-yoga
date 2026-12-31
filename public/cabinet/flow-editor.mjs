import {bindSortable,sortHandle,moveItem} from './editor-sortable.mjs?v=2340';
import {pictogram,pictogramPicker,resizableEditor} from './editor-pictograms.mjs?v=2320';
// FLOW Studio: uses the same scoped editor styles and video component as ROOT.
const copy={
 ua:['Записи','Редагування','Як бачить учень','Зберегти','Є незбережені зміни','Збережено','Місяць','Назва','Складність','Тривалість','Інвентар','Ціль тренування','Опис','Посилання на відео','Перевірити','Чернетка','Опубліковано','Скасувати зміни','Легкий','Середній','Високий','Не задано','хв','Дата запису (Париж)','Залишити незбережені зміни?','Натисни «Перевірити» та запусти відео.','Завантаження…','Позначити як виконане','Відео не додано','Додати','Без інвентарю','Попередній перегляд','Вище','Нижче','Джерело відео','У цьому місяці немає записів','Зберігаємо…','Змінено порядок','Інший місяць','Новий запис','Поточний запис','Відтворення потрібно перевірити вручну.'],
 en:['Recordings','Edit','Student preview','Save','Unsaved changes','Saved','Month','Title','Difficulty','Duration','Equipment','Workout goal','Description','Video link','Check','Draft','Published','Discard changes','Easy','Medium','High','Not set','min','Recording date (Paris)','Discard unsaved changes?','Press Check, then play the video.','Loading…','Mark as completed','No video added','Add','No equipment','Preview','Move up','Move down','Video source','No recordings this month','Saving…','Order saved','Another month','New recording','Current recording','Verify playback manually.'],
 fr:['Enregistrements','Modifier','Aperçu élève','Enregistrer','Modifications non enregistrées','Enregistré','Mois','Titre','Difficulté','Durée','Matériel','Objectif de la séance','Description','Lien vidéo','Vérifier','Brouillon','Publié','Annuler les modifications','Facile','Intermédiaire','Intense','Non défini','min','Date de séance (Paris)','Abandonner les modifications ?','Clique sur Vérifier, puis lance la vidéo.','Chargement…','Marquer comme terminée','Aucune vidéo','Ajouter','Sans matériel','Aperçu','Monter','Descendre','Source vidéo','Aucun enregistrement ce mois-ci','Enregistrement…','Ordre enregistré','Autre mois','Nouvel enregistrement','Enregistrement actuel','Vérifie la lecture manuellement.']
};
const E=(tag,cls='',txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const B=(txt,fn,cls='dy-btn')=>{const n=E('button',cls,txt);n.type='button';n.onclick=fn;return n};
const clone=x=>JSON.parse(JSON.stringify(x));
const gearMap={mat:'mat',roller:'roller',balls:'massage-balls',blocks:'blocks',softball:'soft-ball',fitball:'fitness-ball',weights:'weights',none:''};
function localNow(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
function draft(r){const raw=r.video_uid||'',parts=raw.split(':'),provider=raw.startsWith('yt:')?'youtube':raw.startsWith('drive:')?'drive':raw?'stream':'youtube';return {key:r.key||'',title:r.title||'',duration:r.duration||30,difficulty:r.difficulty||'',equipment:[...(r.equipment||[])],goal:r.goal||'',description:r.description||'',recorded:r.recorded,provider,video_uid:provider==='youtube'?parts[1]||'':provider==='drive'?'https://drive.google.com/file/d/'+parts[1]+'/view'+(parts[2]?'?resourcekey='+encodeURIComponent(parts[2]):''):raw,published:!!r.published,pictogram:r.pictogram||''}}
export function renderFlowEditor(target,{lang,api,inventory,equipmentLang,videoFrame,notice}){
 const w=copy[lang]||copy.ua,locale=lang==='ua'?'uk-UA':lang,base='admin/club/flow/editor';
 const host=E('section','dy-root-editor dy-flow-editor'),head=E('div','dy-re-head'),grid=E('div','dy-re-grid'),list=E('section','dy-re-list'),edit=E('section','dy-re-edit'),preview=E('section','dy-re-preview');
 const lh=E('div','dy-re-head-cell'),eh=E('div','dy-re-head-cell'),ph=E('div','dy-re-head-cell dy-re-preview-head'),state=E('span','dy-re-state');state.setAttribute('role','status');
 const add=B('+ '+w[29],()=>{if(canLeave())newRecord()},'dy-btn dy-re-add'),save=B(w[3],persist,'dy-btn primary');
 lh.append(E('h3','',w[0]),add);eh.append(E('h3','',w[1]));ph.append(E('h3','',w[2]),state,save);head.append(lh,eh,ph);grid.append(list,edit,preview);host.append(head,grid);target.append(host);resizableEditor(host,'flow',lang);
 let month='',months=[],rows=[],row=null,baseline=null,busy=false,seq=0,frame=null,verified='',failed=false;
 const dirty=()=>!!row&&JSON.stringify(row)!==JSON.stringify(baseline);
 const canLeave=()=>!busy&&(!dirty()||confirm(w[24]));
 function unload(e){if(host.isConnected&&(dirty()||busy)){e.preventDefault();e.returnValue=''}}
 window.addEventListener('beforeunload',unload);const obs=new MutationObserver(()=>{if(!host.isConnected){window.removeEventListener('beforeunload',unload);obs.disconnect();seq++}});obs.observe(document.body,{childList:true,subtree:true});
 const monthLabel=m=>new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00Z'));
 const gear=v=>inventory.find(([id])=>id===gearMap[v]);
 const gearLabel=v=>v==='none'?w[30]:gear(v)?.[1][equipmentLang(lang)]||v;
 function status(){edit.inert=busy;save.disabled=busy||!row||(!dirty()&&!!row.key);add.disabled=busy||!month;for(const control of edit.querySelectorAll('input,select,textarea,button'))control.disabled=busy;state.textContent=busy?w[36]:dirty()?w[4]:row?.key?w[5]:'';for(const h of list.querySelectorAll('[data-sort-handle]'))h.disabled=busy||dirty()||rows.length<2}
 function resetVideo(){seq++;frame=null;verified='';failed=false}
 function selectRecord(r){row=r?draft(r):null;baseline=clone(row);resetVideo();drawList();drawForm();update()}
 function newRecord(){selectRecord({recorded:month===localNow().slice(0,7)?localNow():month+'-01T08:00',difficulty:'easy',duration:30})}
 async function fetchMonth(m,key){busy=true;status();try{const data=await api(base,{month:m});if(!host.isConnected)return;month=data.month;months=data.months;rows=data.rows;selectRecord(rows.find(r=>r.key===key)||rows[0]||null)}catch(e){if(host.isConnected){notice(e.message,true);if(!month){list.replaceChildren(E('p','dy-error',e.message),B(w[14],()=>fetchMonth(m,key)))}}}finally{busy=false;status();if(month)drawList()}}
 function drawList(){
  list.replaceChildren();if(!month){list.append(E('p','dy-muted',w[26]));return}
  const sel=E('select');sel.setAttribute('aria-label',w[6]);for(const m of months){const o=E('option','',monthLabel(m));o.value=m;sel.append(o)}const other=E('option','',w[38]);other.value='other';sel.append(other);sel.value=month;sel.disabled=busy;
  sel.onchange=()=>{const v=sel.value;sel.value=month;if(!canLeave())return;if(v==='other'){const p=E('input');p.type='month';p.value=month;p.setAttribute('aria-label',w[6]);p.onchange=()=>{if(p.value&&p.value!==month)fetchMonth(p.value)};list.insertBefore(p,sel.nextSibling);p.focus()}else fetchMonth(v)};
  list.append(sel,E('p','dy-re-week-label',rows.length+' · '+w[0].toLowerCase()));
  const items=E('div','dy-re-items');
  rows.forEach((r,i)=>{
   const wrap=E('div','dy-flow-record-row'),current=r.key===row?.key,entry=current?row:r,open=B('',()=>{if(!current&&canLeave())selectRecord(r)},'dy-re-item'+(current?' is-active':''));open.disabled=busy;open.setAttribute('aria-current',String(current));
   const marker=E('i','dy-re-status-dot'+(entry.published?' is-published':''));marker.title=entry.published?w[16]:w[15];
   const name=E('span','dy-re-item-title dy-pictogram-title');name.append(pictogram(entry.pictogram),E('span','',entry.title||w[39]));open.append(E('span','dy-re-number',String(i+1).padStart(2,'0')),name,E('span','dy-re-minutes',entry.duration+' '+w[22]),marker);
   wrap.classList.add('dy-sortable-row');wrap.dataset.sortKey=r.key;open.dataset.sortSurface='';wrap.append(sortHandle(lang,busy||dirty()||rows.length<2),open);items.append(wrap)
  });if(row&&!row.key)items.append(E('p','dy-re-week-label','+ '+w[39]));list.append(items);bindSortable(items,{group:'flow-workouts',canStart:()=>!busy&&!dirty(),onMove:move});if(!rows.length&&!row)list.append(E('p','dy-muted',w[35]));
 }
 async function move(from,to){if(busy||dirty())return;const key=row?.key,previous=rows;rows=moveItem(rows,from,to);const order=rows.map(r=>r.key);busy=true;status();drawList();try{await api(base+'/order',{month,keys:order});await fetchMonth(month,key);notice(w[37])}catch(e){rows=previous;notice(e.message,true)}finally{busy=false;status();drawList()}}
 function field(label,key,type='text',options){const wrap=E('label','dy-re-field',label),n=E(options?'select':type==='textarea'?'textarea':'input');if(options){for(const [val,txt] of options){const o=E('option','',txt);o.value=val;n.append(o)}}else if(type!=='textarea')n.type=type;n.value=row[key]??'';if(key==='recorded'&&row.key.startsWith('m:')){n.min=month+'-01T00:00';const last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).toISOString().slice(0,10);n.max=last+'T23:59'}if(key==='duration'){n.min=1;n.max=180;n.step=1}if(key==='title')n.maxLength=140;if(key==='goal')n.maxLength=400;if(key==='description')n.maxLength=3000;
  n.oninput=()=>{row[key]=type==='number'?Number(n.value):n.value;if(key==='provider'||key==='video_uid')resetVideo();update();if(key==='title'||key==='duration')drawList()};wrap.append(n);return wrap}
 function drawForm(){
  edit.replaceChildren();if(!row){edit.append(E('p','dy-muted',w[35]));return}
  const title=field(w[7],'title'),pair=E('div','dy-re-pair');pair.append(field(w[8],'difficulty','text',[['',w[21]],['easy','🟢 '+w[18]],['medium','🟡 '+w[19]],['hard','⚫ '+w[20]]]),field(w[9]+' · '+w[22],'duration','number'));
  const fs=E('fieldset','dy-re-gear'),opts=E('div','dy-re-gear-options');fs.append(E('legend','',w[10]),opts);
  for(const key of Object.keys(gearMap)){const l=E('label','dy-re-gear-option'),c=E('input');c.type='checkbox';c.checked=row.equipment.includes(key);const g=gear(key);if(g){const img=E('img');img.src='/assets/equipment/'+g[0]+'.webp';img.alt='';l.append(img)}c.onchange=()=>{row.equipment=c.checked?(key==='none'?['none']:[...row.equipment.filter(x=>x!=='none'&&x!==key),key]):row.equipment.filter(x=>x!==key);for(const cb of opts.querySelectorAll('input'))cb.checked=row.equipment.includes(cb.value);update()};c.value=key;l.append(c,E('span','',gearLabel(key)));opts.append(l)}
  const video=field(w[13],'video_uid'),linkRow=E('div','dy-re-video-row'),input=video.lastChild;linkRow.append(input,B(w[14]+' ↗',checkVideo,'dy-re-link'));video.append(linkRow);
  const bottom=E('div','dy-re-bottom'),pub=E('label','dy-flow-publish'),toggle=E('input');toggle.type='checkbox';toggle.checked=row.published;const pubText=E('span','',row.published?w[16]:w[15]);toggle.onchange=()=>{row.published=toggle.checked;pubText.textContent=row.published?w[16]:w[15];update();drawList()};pub.append(toggle,pubText);
  bottom.append(field(w[23],'recorded','datetime-local'),pub);
  edit.append(title,pictogramPicker(row.pictogram,lang,v=>{row.pictogram=v;update();drawList()},'workout',api),pair,fs,field(w[11],'goal'),field(w[12],'description','textarea'),field(w[34],'provider','text',[['youtube','YouTube'],['drive','Google Drive'],['stream','Cloudflare Stream']]),video,bottom,B(w[17],()=>{if(busy)return;if(!row.key){selectRecord(rows[0]||null);return}row=clone(baseline);resetVideo();drawForm();update();drawList()},'dy-re-link'));
 }
 function update(){
  status();if(!row){preview.replaceChildren();return}
  const card=E('div','dy-re-preview-card'),top=E('div','dy-re-preview-top'),title=E('h4'),dot=E('i','dy-re-level '+(row.difficulty||'unknown'));title.append(pictogram(row.pictogram),dot,document.createTextNode(row.title||w[7]));top.append(title,E('span','','◷ '+row.duration+' '+w[22]));card.append(top);
  const equipment=E('div','dy-re-preview-gear');const grouped=E('div','dy-session-equipment');for(const key of row.equipment){const g=gear(key),item=E('div');if(g){const img=E('img');img.src='/assets/equipment/'+g[0]+'.webp';img.alt='';item.append(img)}item.append(E('small','',gearLabel(key)));grouped.append(item)}equipment.append(grouped);card.append(equipment);
  if(row.goal){const p=E('p'),strong=E('strong','',w[11]+': ');p.append(strong,document.createTextNode(row.goal));card.append(p)}if(row.description)card.append(E('p','dy-text',row.description));
  const player=E('div','dy-re-video-preview');if(frame)player.append(frame);else player.append(E('span',failed?'dy-error':'',row.video_uid?w[25]:w[28]));card.append(player);
  if(verified)card.append(E('p','dy-muted',w[41]));card.append(E('div','dy-re-completion','○ '+w[27]));preview.replaceChildren(card);
 }
 async function checkVideo(){if(!row||busy)return;const ticket=++seq,payload={provider:row.provider,video_uid:row.video_uid};try{const data=await api(base+'/preview',payload);if(!host.isConnected||ticket!==seq)return;frame=videoFrame(data.url,row.title||w[13]);verified=data.url;failed=false;update()}catch(e){if(ticket===seq){frame=null;failed=true;update();notice(e.message,true)}}}
 async function persist(){if(!row||busy)return;busy=true;status();try{const result=await api(base+'/save',{...row,month});baseline=clone(row);await fetchMonth(result.month,result.key);notice(w[5])}catch(e){notice(e.message,true)}finally{busy=false;status()}}
 fetchMonth();return {canLeave};
}
