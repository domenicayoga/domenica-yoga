import {bindSortable,sortHandle,moveItem} from './editor-sortable.mjs?v=2340';
import {pictogram,pictogramPicker,resizableEditor} from './editor-pictograms.mjs?v=2320';
// ROOT Studio only. Existing 40 lesson IDs and localized fields are preserved.
const C={
 ua:['Тренування','Редагування','Як бачить учень','Зберегти','Є незбережені зміни','Збережено','Тиждень','Назва','Складність','Тривалість','Інвентар','Ціль тренування','Опис','Посилання на відео','Перевірити','Чернетка','Опубліковано','Скасувати зміни','Легкий','Середній','Високий','Не задано','хв','Бонус','Залишити незбережені зміни?','Натисни «Перевірити» та запусти відео у цьому плеєрі.','Чернетка не замінює опубліковану версію.','Позначити як виконане','Відео не додано','Додати','Додати пункт списку','Нумерований пункт','Збережена чернетка','Поточна опублікована версія','Мова вмісту','Проблема з відео? Перевір дозволи на вбудовування.','Власний інвентар','Підтвердити публікацію?','Зміни відхилено','Поточний запис','Зберігаємо…'],
 en:['Workouts','Edit','Student preview','Save','Unsaved changes','Saved','Week','Title','Difficulty','Duration','Equipment','Workout goal','Description','Video link','Check','Draft','Published','Discard changes','Easy','Medium','High','Not set','min','Bonus','Discard unsaved changes?','Press Check, then play the video in this player.','Drafts do not replace the published version.','Mark as completed','No video added','Add','Add bullet','Add numbered item','Saved draft','Current published version','Content language','Video problem? Check embedding permissions.','Custom equipment','Confirm publication?','Changes discarded','Current workout','Saving…'],
 fr:['Séances','Modifier','Aperçu élève','Enregistrer','Modifications non enregistrées','Enregistré','Semaine','Titre','Difficulté','Durée','Matériel','Objectif de la séance','Description','Lien vidéo','Vérifier','Brouillon','Publié','Annuler les modifications','Facile','Intermédiaire','Intense','Non défini','min','Bonus','Abandonner les modifications non enregistrées ?','Clique sur Vérifier, puis lance la vidéo ici.','Un brouillon ne remplace pas la version publiée.','Marquer comme terminée','Aucune vidéo','Ajouter','Ajouter une puce','Ajouter un élément numéroté','Brouillon enregistré','Version publiée actuelle','Langue du contenu','Problème vidéo ? Vérifie les autorisations d’intégration.','Matériel personnalisé','Confirmer la publication ?','Modifications annulées','Séance actuelle','Enregistrement…']
};
const LANGS=['ua','en','fr'],LEVELS=['','easy','medium','hard'];
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const b=(label,fn,cls='')=>{const n=el('button',cls,label);n.type='button';n.onclick=fn;return n};
const clone=x=>JSON.parse(JSON.stringify(x));
const videoKey=(code,bonus=false)=>(bonus?'bonus_video_uid':'video_uid')+(code==='ua'?'':'_'+code);
const valueFor=(row,base,code)=>row[base+'_'+code]||row[base+'_ua']||row[base+'_en']||row[base+'_fr']||'';
const hasVideo=row=>LANGS.some(c=>row[videoKey(c)]);
export function rootEditorPayload(row){
 const out={id:Number(row.id),duration:Number(row.duration),difficulty:row.difficulty||'',pictogram:row.pictogram||''};
 for(const c of LANGS){for(const k of ['title','text','equipment','bonus','goal'])out[k+'_'+c]=row[k+'_'+c]??'';for(const bonus of [false,true])out[videoKey(c,bonus)]=row[videoKey(c,bonus)]??''}
 return out;
}
export function equipmentToggle(row,names,on){
 for(const [i,c] of LANGS.entries()){
  const k='equipment_'+c,parts=String(row[k]||'').split(' · ').filter(Boolean);
  if(on&&!parts.includes(names[i]))parts.push(names[i]);
  if(!on)for(let j=parts.length-1;j>=0;j--)if(parts[j]===names[i])parts.splice(j,1);
  row[k]=parts.join(' · ');
 }
}
export function renderRootEditor(target,{lang,api,data,stored,meta,initialId,onSelect,inventory,equipmentLang,videoFrame,lessonEquipmentImages,notice,onSaved,addBulk}){
 const w=C[lang]||C.ua;
 const live=new Map(data.lessons.map(r=>[r.id,r]));
 const drafts=new Map(stored.lessonDrafts.map(r=>[r.id,r]));
 const metadata=new Map(meta.map(r=>[r.lesson_id,r]));
 const archived=id=>!!metadata.get(id)?.root_archived,order=id=>metadata.get(id)?.root_order??id;
 const filled=r=>LANGS.some(c=>['title','text','equipment','bonus','goal'].some(k=>r[k+'_'+c]||metadata.get(r.id)?.[k+'_'+c])||r[videoKey(c)]||r[videoKey(c,true)])||!!metadata.get(r.id)?.pictogram||!!metadata.get(r.id)?.difficulty||drafts.has(r.id);
 const available=data.lessons.filter(r=>!archived(r.id));
 const first=available.find(filled)||available[0];
 let id=live.has(initialId)&&!archived(initialId)&&filled(live.get(initialId))?initialId:first?.id,week=id?Math.floor((id-1)/5)+1:1,code=lang;
 const labels={ua:['Видалити тренування?','Немає вільних слотів','Вище','Нижче'],en:['Archive workout?','No free slots','Move up','Move down'],fr:['Archiver la séance ?','Aucune place libre','Monter','Descendre']}[lang];
 let row,baseline,status,baselineStatus,busy=false,checked='',seq=0,frame=null;
 const host=el('section','dy-root-editor'),head=el('div','dy-re-head'),grid=el('div','dy-re-grid');
 const list=el('section','dy-re-list'),editor=el('section','dy-re-edit'),preview=el('section','dy-re-preview');
 const listHead=el('div','dy-re-head-cell'),editHead=el('div','dy-re-head-cell'),previewHead=el('div','dy-re-head-cell dy-re-preview-head');
 const save=b(w[3],()=>persist(),'dy-btn primary'),state=el('span','dy-re-state');state.setAttribute('role','status');
 const add=b('+ '+w[29],()=>{const free=slots().find(x=>!filled(x));if(free)open(free.id);else notice(labels[1],true)},'dy-re-add');
 listHead.append(el('h3','',w[0]),add);editHead.append(el('h3','',w[1]));previewHead.append(el('h3','',w[2]),state,save);
 head.append(listHead,editHead,previewHead);grid.append(list,editor,preview);host.append(head,grid);target.append(host);resizableEditor(host,'root',lang);
 const dirty=()=>!!row&&(JSON.stringify(rootEditorPayload(row))!==JSON.stringify(rootEditorPayload(baseline))||status!==baselineStatus);
 const canLeave=()=>!busy&&(!dirty()||window.confirm(w[24]));
 const unload=e=>{if(host.isConnected&&(dirty()||busy)){e.preventDefault();e.returnValue=''}};
 window.addEventListener('beforeunload',unload);
 const observer=new MutationObserver(()=>{if(!host.isConnected){window.removeEventListener('beforeunload',unload);observer.disconnect();++seq}});
 observer.observe(document.body,{childList:true,subtree:true});
 function resetVideo(){++seq;checked='';frame=null}
 function open(next,force=false){
  if(!force&&!canLeave())return;
  id=next;week=Math.floor((id-1)/5)+1;onSelect(id);
  const old=live.get(id)||{},draft=drafts.get(id);
  row=clone({...old,...metadata.get(id),...draft,id});baseline=clone(row);
  status=baselineStatus=draft||!hasVideo(old)?'draft':'published';resetVideo();drawList();drawForm();update();
 }
 function slots(){return [...live.values()].filter(r=>!archived(r.id)&&Math.floor((r.id-1)/5)+1===week).sort((a,b)=>order(a.id)-order(b.id))}
 async function reorder(from,to){if(busy||dirty())return;const rows=slots(),shown=rows.filter(filled),sorted=moveItem(shown,from,to);let i=0;const ids=rows.map(r=>filled(r)?sorted[i++].id:r.id),previous=new Map(ids.map(id=>[id,metadata.get(id)]));ids.forEach((id,i)=>metadata.set(id,{...metadata.get(id),root_order:(week-1)*5+i+1}));busy=true;update();try{await api('admin/root-editor/reorder',{week,ids});await onSaved?.(true);notice(w[5])}catch(e){for(const [id,value] of previous){if(value)metadata.set(id,value);else metadata.delete(id)}notice(e.message,true)}finally{busy=false;drawList();update()}}
 async function archive(old){if(busy||dirty()||!window.confirm(labels[0]))return;busy=true;update();try{await api('admin/root-editor/delete',{id:old.id});metadata.set(old.id,{...metadata.get(old.id),root_archived:1});await onSaved?.(true);if(id===old.id){const next=slots().find(filled);if(next)open(next.id,true);else{row=baseline=null;id=undefined;editor.replaceChildren();previewTitle.replaceChildren();previewCard.hidden=true}}notice(w[5])}catch(e){notice(e.message,true)}finally{busy=false;drawList();update()}}
 function drawList(){
  list.replaceChildren();const weeks=el('nav','dy-re-weeks');weeks.setAttribute('aria-label',w[6]);
  for(let n=1;n<=8;n++){const q=b(String(n),()=>{if(n===week)return;if(!canLeave())return;week=n;const first=slots().find(filled);if(first)open(first.id,true);else{row=baseline=null;id=undefined;editor.replaceChildren();previewCard.hidden=true;drawList();update()}},n===week?'is-active':'');q.setAttribute('aria-pressed',String(n===week));weeks.append(q)}
  const rows=slots().filter(r=>filled(r)||r.id===id);add.disabled=busy||!slots().some(r=>!filled(r));
  list.append(weeks,el('p','dy-re-week-label',w[6]+' '+week+' · '+rows.length));
  const items=el('div','dy-re-items');
  for(const old of rows){
   const r=old.id===id?row:{...old,...drafts.get(old.id)},isDraft=old.id===id?status==='draft':drafts.has(old.id)||!hasVideo(old);
   const item=b('',()=>{if(old.id!==id)open(old.id)},'dy-re-item'+(old.id===id?' is-active':''));
   item.setAttribute('aria-current',old.id===id?'true':'false');item.dataset.lesson=String(old.id);
   const label=el('span','dy-re-item-title dy-pictogram-title');label.append(pictogram(r.pictogram),el('span','',valueFor(r,'title',code)||w[0]+' '+r.id));
   const marker=el('i','dy-re-status-dot'+(isDraft?'':' is-published'));marker.title=isDraft?w[15]:w[16];
   item.append(el('span','dy-re-number',String(r.id).padStart(2,'0')),label,el('span','dy-re-minutes',r.duration+' '+w[22]),marker);const wrap=el('div','dy-k-item dy-sortable-row'),actions=el('span','dy-k-order');if(filled(old)){wrap.dataset.sortKey=String(old.id);item.dataset.sortSurface=''}const handle=sortHandle(lang,busy||dirty()||!filled(old)||slots().filter(filled).length<2);const remove=b('×',()=>archive(old),'dy-k-small');remove.title=labels[0];remove.disabled=busy||dirty()||!filled(old);actions.append(remove);wrap.append(handle,item,actions);items.append(wrap)
  }
  list.append(items);bindSortable(items,{group:'root-workouts',canStart:()=>!busy&&!dirty(),onMove:reorder});
  if(addBulk&&[...drafts.keys()].some(id=>!archived(id))){const box=el('div','dy-re-bulk');addBulk(box,[...drafts.keys()].filter(id=>!archived(id)),canLeave);list.append(box)}
 }
 function refreshListRow(){
  const item=list.querySelector('[data-lesson="'+id+'"]');if(!item)return;
  item.querySelector('.dy-re-item-title').replaceChildren(pictogram(row.pictogram),el('span','',valueFor(row,'title',code)||w[0]+' '+id));
  item.querySelector('.dy-re-minutes').textContent=row.duration+' '+w[22];
  const mark=item.querySelector('i');mark.classList.toggle('is-published',status==='published');mark.title=status==='published'?w[16]:w[15];
 }
 function addField(label,input){const wrap=el('label','dy-re-field',label);wrap.append(input);return wrap}
 function input(k,type='text',limit=0){const n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;if(limit)n.maxLength=limit;n.value=row[k]??'';n.oninput=()=>{row[k]=n.value;if(k===videoKey(code))resetVideo();update()};return n}
 function selectField(values,selected,change){const n=el('select');for(const [v,t] of values){const o=el('option','',t);o.value=v;n.append(o)}n.value=selected;n.onchange=()=>{change(n.value);update()};return n}
 function drawForm(){
  editor.replaceChildren();
  const languages=el('div','dy-re-langs');languages.setAttribute('aria-label',w[34]);
  for(const c of LANGS){const q=b(c.toUpperCase(),()=>{if(c===code||busy)return;code=c;resetVideo();drawForm();drawList();update()},c===code?'is-active':'');q.setAttribute('aria-pressed',String(c===code));languages.append(q)}editor.append(languages);
  editor.append(addField(w[7],input('title_'+code,'text',140)),pictogramPicker(row.pictogram,lang,v=>{row.pictogram=v;update()},'workout',api));
  const pair=el('div','dy-re-pair'),level=selectField(LEVELS.map((v,i)=>[v,w[i===0?21:17+i]]),row.difficulty||'',v=>row.difficulty=v);
  const duration=input('duration','number');duration.min='1';duration.max='180';duration.step='1';
  pair.append(addField(w[8],level),addField(w[9]+' · '+w[22],duration));editor.append(pair);
  const gearField=el('fieldset','dy-re-gear');gearField.append(el('legend','',w[10]));const gearOptions=el('div','dy-re-gear-options');
  const custom=input('equipment_'+code,'text',400);
  const syncChecks=()=>{for(const n of gearOptions.querySelectorAll('input'))n.checked=String(row['equipment_'+code]||'').split(' · ').includes(n.value)};
  for(const [key,names] of inventory){const label=el('label','dy-re-gear-option'),check=el('input');check.type='checkbox';check.value=names[equipmentLang(code)];const img=el('img');img.src='/assets/equipment/'+key+'.webp';img.alt='';check.onchange=()=>{equipmentToggle(row,names,check.checked);custom.value=row['equipment_'+code]||'';update()};label.append(check,img,el('span','',check.value));gearOptions.append(label)}
  const original=custom.oninput;custom.oninput=()=>{original();syncChecks()};
  gearField.append(gearOptions,addField(w[36],custom));editor.append(gearField);syncChecks();
  editor.append(addField(w[11],input('goal_'+code,'text',300)));
  const desc=input('text_'+code,'textarea',4000);desc.rows=7;
  const descBox=el('div','dy-re-description'),format=el('div','dy-re-format');format.setAttribute('role','group');format.setAttribute('aria-label',w[12]);
  const insert=prefix=>{const start=desc.selectionStart,end=desc.selectionEnd,part=desc.value.slice(start,end);const val=prefix+part;desc.setRangeText(val,start,end,'end');desc.dispatchEvent(new Event('input'));desc.focus()};
  const bullet=b('•',()=>insert('• ')),number=b('1.',()=>insert('1. '));bullet.title=w[30];number.title=w[31];bullet.setAttribute('aria-label',w[30]);number.setAttribute('aria-label',w[31]);format.append(bullet,number);descBox.append(format,desc);editor.append(addField(w[12],descBox));
  const video=el('div','dy-re-video-row'),url=input(videoKey(code),'text',1000),check=b(w[14],()=>verify(),'dy-re-link');url.inputMode='url';video.append(url,check);editor.append(addField(w[13],video));
  const bonus=el('details','dy-re-bonus');bonus.append(el('summary','',w[23]),addField(w[12],input('bonus_'+code,'textarea',4000)),addField(w[13],input(videoKey(code,true),'text',1000)));editor.append(bonus);
  const bottom=el('div','dy-re-bottom'),st=selectField([['draft',w[15]],['published',w[16]]],status,v=>status=v);
  bottom.append(addField(w[15]+' / '+w[16],st),b(w[17],()=>{if(busy)return;row=clone(baseline);status=baselineStatus;resetVideo();drawForm();update();state.textContent=w[38]},'dy-re-link'));editor.append(bottom,el('small','dy-muted',w[26]));
 }
 const previewTitle=el('h4'),previewTime=el('span'),previewGear=el('div','dy-re-preview-gear'),previewGoal=el('p'),previewDesc=el('p','dy-text'),videoHost=el('div','dy-re-video-preview'),videoNote=el('small','dy-muted'),previewCard=el('div','dy-re-preview-card'),previewTop=el('div','dy-re-preview-top');
 previewTop.append(previewTitle,previewTime);const completion=el('div','dy-re-completion','○  '+w[27]);
 previewCard.append(previewTop,previewGear,previewGoal,previewDesc,videoHost,videoNote,completion);preview.append(previewCard);
 function update(){
  if(!row){save.disabled=true;state.textContent='';return}
  previewCard.hidden=false;
  state.textContent=busy?w[40]:dirty()?w[4]:drafts.has(id)?w[32]:w[5];save.disabled=busy||!dirty();
  editor.inert=busy;list.inert=busy;drawList();refreshListRow();
  previewTitle.replaceChildren();const dot=el('i','dy-re-level '+(row.difficulty||'unknown'));previewTitle.append(pictogram(row.pictogram),dot,document.createTextNode(valueFor(row,'title',code)||w[7]));
  previewTime.textContent=(row.duration||'—')+' '+w[22];
  previewGear.replaceChildren();const gear=valueFor(row,'equipment',code);const images=lessonEquipmentImages(gear);if(images)previewGear.append(images);if(gear)previewGear.append(el('span','',gear));previewGear.hidden=!gear;
  const goal=valueFor(row,'goal',code);previewGoal.replaceChildren();if(goal)previewGoal.append(el('strong','',w[11]+': '),document.createTextNode(goal));previewGoal.hidden=!goal;
  previewDesc.textContent=valueFor(row,'text',code);previewDesc.hidden=!previewDesc.textContent;
  if(!frame){videoHost.replaceChildren(el('span','',hasVideo(row)?w[25]:w[28]));videoNote.textContent=''}
 }
 async function verify(){
  const value=String(row[videoKey(code)]||'').trim();if(!value){notice(w[28],true);return}
  const current=++seq;frame=null;videoHost.replaceChildren(el('span','',w[40]));
  try{const result=await api('admin/lesson/preview',{language:code,value});if(current!==seq||!host.isConnected)return;if(!result?.url)throw Error(w[35]);frame=videoFrame(result.url,valueFor(row,'title',code));videoHost.replaceChildren(frame);checked=value;videoNote.textContent=w[35]}
  catch(e){if(current!==seq||!host.isConnected)return;videoHost.replaceChildren(el('p','dy-error',e.message||w[35]));videoNote.textContent=''}
 }
 async function persist(){
  if(busy||!dirty())return;const payload=rootEditorPayload(row);if(!LANGS.some(c=>payload['title_'+c].trim())){notice(w[7],true);return}
  if(!Number.isInteger(payload.duration)||payload.duration<1||payload.duration>180){notice(w[9]+' 1–180',true);return}
  if(status==='published'&&!hasVideo(row)){notice(w[28],true);return}
  if(status==='published'&&!window.confirm(w[37]))return;
  busy=true;update();
  try{await api(status==='published'?'admin/lesson':'admin/lesson-draft',payload);if(status==='published'){live.set(id,clone(row));metadata.set(id,{...metadata.get(id),...clone(row)});drafts.delete(id)}else drafts.set(id,clone(row));baseline=clone(row);baselineStatus=status;drawList();await onSaved?.(status==='published');notice(w[5])}
  catch(e){notice(e.message,true)}
  finally{busy=false;update()}
 }
 if(id!==undefined)open(id,true);else{previewCard.hidden=true;drawList();update()}
 return {canLeave,isDirty:dirty};
}
