import {bindSortable,sortHandle,moveItem} from './editor-sortable.mjs?v=2340';
import {pictogram,pictogramPicker,resizableEditor} from './editor-pictograms.mjs?v=2320';
const LANGS=['ua','en','fr'];
const copy={
 ua:['Розділи','Додати','Редагування','Як бачить учень','Зберегти','Є зміни','Збережено','Назва розділу','Текст','Зображення','Відео','Опубліковано','Чернетка','Скасувати зміни','Видалити блок','Вище','Нижче','Посилання на зображення','Alt (опис зображення)','Посилання на відео','Перевірити','Відтворити','Новий розділ','Скасувати незбережені зміни?','Немає матеріалів','Завантаження…','Не вдалося завантажити','Додати блок','Посилання','Змінити порядок після збереження','Введи назву та заповни посилання.','Відео готується'],
 en:['Sections','Add','Edit','Student preview','Save','Unsaved changes','Saved','Section title','Text','Image','Video','Published','Draft','Discard changes','Remove block','Move up','Move down','Image URL','Alt (image description)','Video URL','Check','Play','New section','Discard unsaved changes?','No materials','Loading…','Could not load','Add block','Link','Save changes before reordering','Enter a title and fill in the links.','Video not ready'],
 fr:['Sections','Ajouter','Modifier','Aperçu élève','Enregistrer','Modifications','Enregistré','Titre de la section','Texte','Image','Vidéo','Publié','Brouillon','Annuler les modifications','Supprimer le bloc','Monter','Descendre','URL de l’image','Alt (description de l’image)','Lien vidéo','Vérifier','Lire','Nouvelle section','Annuler les modifications non enregistrées ?','Aucun support','Chargement…','Chargement impossible','Ajouter un bloc','Lien','Enregistrez avant de réordonner','Saisissez un titre et les liens.','Vidéo indisponible']
};
const el=(tag,cls='',str)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(str!==undefined)n.textContent=str;return n};
const button=(txt,fn,cls='dy-btn')=>{const n=el('button',cls,txt);n.type='button';n.onclick=fn;return n};
const clone=x=>JSON.parse(JSON.stringify(x));
const icon=(kind)=>{const paths={text:'<path d="M5 5h14M12 5v14m-4 0h8"/>',image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>'};const n=el('span','dy-k-icon');n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+paths[kind]+'</svg>';return n};

const safeURL=x=>{try{const u=new URL(x,location.origin);return u.protocol==='https:'&&!u.username&&!u.password&&(String(x).startsWith('/assets/')||/^https:\/\//i.test(x))?u.href:null}catch{return null}};
const videoKey=c=>c==='ua'?'video_uid':'video_uid_'+c;
function fromRow(row){
 let blocks;try{blocks=JSON.parse(row.knowledge_blocks)}catch{}
 const titles={},result={};
 for(const c of LANGS){titles[c]=row['title_'+c]||'';result[c]=Array.isArray(blocks?.[c])?blocks[c]:[...(row['text_'+c]?[{kind:'text',text:row['text_'+c]}]:[]),...(row[videoKey(c)]?[{kind:'video',url:row[videoKey(c)]}]:[])]}
 return {id:row.id||0,titles,blocks:result,published:!!row.published,pictogram:row.pictogram||''};
}
// Safe, small formatting subset; never interpret raw HTML.
function inline(parent,str){
 const re=/\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g;let cursor=0;
 for(const m of str.matchAll(re)){parent.append(document.createTextNode(str.slice(cursor,m.index)));let node;
  if(m[1])node=el('strong','',m[1]);else if(m[2])node=el('u','',m[2]);else if(m[3])node=el('em','',m[3]);else if(safeURL(m[5])){node=el('a','',m[4]);node.href=safeURL(m[5]);node.target='_blank';node.rel='noopener noreferrer'}else node=document.createTextNode(m[0]);
  parent.append(node);cursor=m.index+m[0].length;
 }parent.append(document.createTextNode(str.slice(cursor)));
}
function rich(text){
 const out=el('div','dy-knowledge-text');let list=null;
 for(const line of String(text||'').split('\n')){const m=line.match(/^(?:[•-]\s+|(\d+)\.\s+)(.*)$/);
  if(m){const tag=m[1]?'OL':'UL';if(list?.tagName!==tag){list=el(tag.toLowerCase());out.append(list)}const li=el('li');inline(li,m[2]);list.append(li)}
  else{list=null;const p=el('p');if(line)inline(p,line);else p.append(el('br'));out.append(p)}
 }return out;
}
function image(block){const url=safeURL(block.url);if(!url)return null;const img=el('img','dy-knowledge-image');img.src=url;img.alt=block.alt||'';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';return img}
export function renderKnowledgeBlocks(target,blocks,{lang,play,videoFrame,title}){
 const w=copy[lang]||copy.ua;
 for(const [index,b] of blocks.entries()){
  if(b.kind==='text')target.append(rich(b.text));
  if(b.kind==='image'){const img=image(b);if(img)target.append(img)}
  if(b.kind==='video'){const holder=el('div','dy-knowledge-player'),start=button('▷ '+w[21],async()=>{start.disabled=true;try{const data=await play(b,index);if(holder.isConnected)holder.replaceChildren(videoFrame(data.url,title))}catch{if(holder.isConnected){holder.replaceChildren(el('p','dy-error',w[31]),start);start.disabled=false}}});holder.append(start);target.append(holder)}
 }
}
export async function renderKnowledgeEditor(target,{lang,api,videoFrame,notice,initialId,onSelect,onSaved,bookIcon,section="library"}){
 const w=copy[lang]||copy.ua,route=section==="prep"?"admin/preparation":"admin/knowledge";
 const delText={ua:"Видалити розділ?",en:"Delete section?",fr:"Supprimer la section ?"}[lang];
 let materials=[],draft=null,baseline=null,code=lang,busy=true;
 const host=el('section','dy-root-editor dy-knowledge-editor'),head=el('div','dy-re-head'),grid=el('div','dy-re-grid');
 const listHead=el('div','dy-re-head-cell'),editHead=el('div','dy-re-head-cell'),previewHead=el('div','dy-re-head-cell dy-re-preview-head');
 const list=el('section','dy-re-list'),edit=el('section','dy-re-edit'),preview=el('section','dy-re-preview');
 const state=el('span','dy-re-state');state.setAttribute('role','status');
 const save=button(w[4],()=>persist(),'dy-btn primary'),add=button('+ '+w[1],()=>open({}),'dy-btn');
 listHead.append(el('h3','',w[0]),add);editHead.append(el('h3','',w[2]));previewHead.append(el('h3','',w[3]),state,save);
 head.append(listHead,editHead,previewHead);grid.append(list,edit,preview);host.append(head,grid);target.append(host);resizableEditor(host,section==='prep'?'prep':'knowledge',lang);
 const dirty=()=>!!draft&&JSON.stringify(draft)!==JSON.stringify(baseline);
 const canLeave=()=>!busy&&(!dirty()||window.confirm(w[23]));
 const unload=e=>{if(host.isConnected&&(dirty()||busy)){e.preventDefault();e.returnValue=''}};
 window.addEventListener('beforeunload',unload);
 const observer=new MutationObserver(()=>{if(!host.isConnected){window.removeEventListener('beforeunload',unload);observer.disconnect()}});observer.observe(document.body,{childList:true,subtree:true});
 const titleFor=r=>r.titles[code]||r.titles.ua||r.titles.en||r.titles.fr||w[22];
 const load=async()=>{const result=await api(route);materials=result.materials;};
 function open(row,force=false){if(!force&&!canLeave())return;draft=fromRow(row);baseline=clone(draft);if(draft.id)onSelect(draft.id);draw();}
 function drawList(){
  list.replaceChildren();const items=el('div','dy-re-items');
  for(const [i,row] of materials.entries()){
   const r=row.id===draft?.id?draft:fromRow(row),active=row.id===draft?.id,item=el('div','dy-k-item'+(active?' is-active':''));
   const select=button('',()=>{if(!active)open(row)},'dy-k-select');select.append(pictogram(r.pictogram,'book',false)||bookIcon(),el('span','dy-k-item-copy',titleFor(r)));
   const status=el('small','dy-k-status',r.published?w[11]:w[12]);status.prepend(el('i','dy-re-status-dot'+(r.published?' is-published':'')));select.lastChild.append(status);
   select.setAttribute('aria-current',String(active));const actions=el('span','dy-k-order');
   const remove=button("×",()=>archive(row),"dy-k-small");remove.title=delText;remove.setAttribute("aria-label",delText);remove.disabled=busy||dirty();actions.append(remove);
   item.classList.add('dy-sortable-row');item.dataset.sortKey=String(row.id);select.dataset.sortSurface='';item.append(sortHandle(lang,busy||dirty()||materials.length<2),select,actions);items.append(item)
  }
  if(!materials.length)items.append(el('p','dy-muted',w[24]));list.append(items);bindSortable(items,{group:'material-sections',canStart:()=>!busy&&!dirty(),onMove:reorder});
 }
 function field(label,control){const wrap=el('label','dy-re-field',label);wrap.append(control);return wrap}
 function input(value,change,textarea=false,max=1500){const n=el(textarea?'textarea':'input');n.value=value||'';n.maxLength=max;n.oninput=()=>{change(n.value);update()};return n}
 function move(from,to){if(busy||!draft)return;draft.blocks[code]=moveItem(draft.blocks[code],from,to);draw()}
 function drawForm(){
  edit.replaceChildren();if(!draft)return;
  const langs=el('div','dy-re-langs');for(const c of LANGS){const q=button(c.toUpperCase(),()=>{if(!busy){code=c;draw()}},c===code?'is-active':'');q.setAttribute('aria-pressed',String(c===code));langs.append(q)}
  edit.append(langs,field(w[7],input(draft.titles[code],v=>draft.titles[code]=v,false,140)),pictogramPicker(draft.pictogram,lang,v=>{draft.pictogram=v;update()},'book',api));
  const toolbar=el('nav','dy-k-tools');for(const [kind,i] of [['text',8],['image',9],['video',10]]){const addBlock=button(w[i],()=>{if(draft.blocks[code].length>=30)return;draft.blocks[code].push(kind==='text'?{kind,text:''}:kind==='image'?{kind,url:'',alt:''}:{kind,url:''});draw()},'dy-btn');addBlock.prepend(icon(kind));toolbar.append(addBlock)}
  edit.append(toolbar);
  for(const [i,b] of draft.blocks[code].entries()){
   const box=el('article','dy-k-block'),bar=el('div','dy-k-block-head');bar.append(icon(b.kind),el('strong','',w[b.kind==='text'?8:b.kind==='image'?9:10]));
   box.dataset.sortKey=String(i);bar.dataset.sortSurface='';bar.prepend(sortHandle(lang,busy||draft.blocks[code].length<2));
   const del=button('×',()=>{if(window.confirm(w[14]+"?")){draft.blocks[code].splice(i,1);draw()}},'dy-k-small');del.title=w[14];del.setAttribute('aria-label',w[14]);bar.append(del);box.append(bar);
   const body=el('div','dy-k-block-body');
   if(b.kind==='text'){
    const text=input(b.text,v=>b.text=v,true,7000),format=el('div','dy-re-format');text.rows=4;
    function apply(left,right=left){const a=text.selectionStart,z=text.selectionEnd;const part=text.value.slice(a,z);text.setRangeText(left+part+right,a,z,'end');text.dispatchEvent(new Event('input'));text.focus()}
    for(const [symbol,l,r] of [['B','**','**'],['I','*','*'],['U','__','__'],['•','• ',''],['1.','1. ','']])format.append(button(symbol,()=>apply(l,r),'dy-k-small'));
    format.append(button('↗',()=>{const url=window.prompt(w[28]+' (https://)');if(url&&safeURL(url)&&/^https:\/\//i.test(url))apply('[',']('+url+')')},'dy-k-small'));
    body.append(format,text);
   }else if(b.kind==='image'){
    const thumb=el('div','dy-k-thumb'),refreshThumb=()=>{thumb.replaceChildren();const img=image(b);if(img)thumb.append(img);thumb.hidden=!img};const url=input(b.url,v=>{b.url=v;refreshThumb()});url.placeholder='/assets/… / https://…';const alt=input(b.alt,v=>{b.alt=v;refreshThumb()},false,300);body.append(thumb,field(w[17],url),field(w[18],alt));refreshThumb();
   }else{
    const url=input(b.url,v=>b.url=v);url.placeholder='YouTube / Vimeo / Cloudflare Stream ID';const row=el('div','dy-re-video-row'),check=button(w[20],async()=>{check.disabled=true;try{const p=await api(route+'/preview',{url:b.url});if(body.isConnected)player.replaceChildren(videoFrame(p.url,titleFor(draft)))}catch(e){if(body.isConnected)player.replaceChildren(el('small','dy-error',e.message||w[31]))}finally{check.disabled=false}}),player=el('div','dy-k-check-result');url.addEventListener('input',()=>player.replaceChildren());row.append(url,check);body.append(field(w[19],row),player);
   }
   box.append(body);edit.append(box);
  }
  const bottom=el('div','dy-re-bottom'),label=el('label','dy-k-published'),check=el('input');check.type='checkbox';check.checked=draft.published;check.onchange=()=>{draft.published=check.checked;label.lastChild.textContent=check.checked?w[11]:w[12];update()};label.append(check,el('span','',draft.published?w[11]:w[12]));bottom.append(label,button(w[13],()=>{if(!dirty()||window.confirm(w[23])){draft=clone(baseline);draw()}},'dy-re-link'));edit.append(bottom);bindSortable(edit,{group:'material-blocks',canStart:()=>!busy&&!!draft,onMove:move});
 }
 function update(){
  state.textContent=dirty()?w[5]:w[6];save.disabled=busy||!draft||(!dirty()&&!!draft.id);add.disabled=busy;edit.inert=busy;
  drawList();preview.replaceChildren();if(!draft)return;const card=el('div','dy-re-preview-card dy-k-preview');const h=el('h3','dy-pictogram-title',titleFor(draft));h.prepend(pictogram(draft.pictogram,'book',false)||bookIcon());card.append(h);
  const blocks=draft.blocks[code].length?draft.blocks[code]:LANGS.map(c=>draft.blocks[c]).find(a=>a.length)||[];
  renderKnowledgeBlocks(card,blocks,{lang:code,title:titleFor(draft),videoFrame,play:b=>api(route+'/preview',{url:b.url})});preview.append(card)
 }
 function draw(){drawForm();update()}
 async function reorder(from,to){if(busy||dirty())return;const previous=materials;materials=moveItem(materials,from,to);const ids=materials.map(r=>r.id);busy=true;update();try{await api(route+'/reorder',{ids});await load();await onSaved();notice(w[6])}catch(e){materials=previous;notice(e.message||w[26],true)}finally{busy=false;update()}}
 async function archive(row){if(busy||dirty()||!window.confirm(delText))return;busy=true;update();try{await api(route+"/delete",{id:row.id});await load();if(draft?.id===row.id)open(materials[0]||{},true);await onSaved();notice(w[6])}catch(e){notice(e.message||w[26],true)}finally{busy=false;update()}}
 async function persist(){
  if(!draft||busy)return;
  if(!Object.values(draft.titles).some(s=>s.trim())||Object.values(draft.blocks).flat().some(b=>b.kind!=='text'&&!b.url.trim())){notice(w[30],true);return}
  busy=true;host.classList.add('is-saving');for(const n of edit.querySelectorAll('input,textarea,button'))n.disabled=true;update();
  try{const result=await api(route+'/save',draft);await load();draft=fromRow(materials.find(r=>r.id===result.id)||{id:result.id,knowledge_blocks:JSON.stringify(draft.blocks),published:draft.published,pictogram:draft.pictogram,...Object.fromEntries(LANGS.map(c=>['title_'+c,draft.titles[c]]))});baseline=clone(draft);onSelect(result.id);await onSaved();notice(w[6])}
  catch(e){notice(e.message||w[26],true)}
  finally{busy=false;host.classList.remove('is-saving');if(host.isConnected)draw()}
 }
 state.textContent=w[25];add.disabled=save.disabled=true;
 try{await load();if(host.isConnected){busy=false;open(materials.find(r=>r.id===initialId)||materials[0]||{},true)}}catch(e){busy=false;if(host.isConnected){state.textContent=w[26];list.append(button(w[20],async()=>{try{await load();open(materials[0]||{},true)}catch(err){notice(err.message,true)}}));notice(e.message||w[26],true)}}
 return {canLeave};
}
