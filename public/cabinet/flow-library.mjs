import {pictogram} from './editor-pictograms.mjs?v=2300';
// FLOW student library. Uses the existing authorized monthly programme API.
const copy = {
  ua: {month:'Місяць',level:'Рівень',equipment:'Інвентар',duration:'Тривалість',levels:['Легкий','Середній','Високий'],gear:['Килимок','Рол','М’ячики','Блоки','М’який м’яч','Фітбол','Гантелі','Без інвентарю'],ranges:['До 20 хв','21–30 хв','31–45 хв','Понад 45 хв'],min:'хв',reset:'Скинути фільтри',loading:'Завантажуємо тренування…',empty:'У цьому місяці ще немає доступних записів.',noMatches:'За вибраними фільтрами тренувань немає.',locked:'Оформи доступ до FLOW, щоб переглядати тренування.',back:'До тренувань',watch:'Відкрити тренування',done:'Виконано',complete:'Позначити виконаним',undo:'Скасувати позначку',external:'Відкрити на відеоплатформі ↗',about:'Про тренування',count:n=>n+' '+(n%10===1&&n%100!==11?'запис':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'записи':'записів')},
  en: {month:'Month',level:'Level',equipment:'Equipment',duration:'Duration',levels:['Easy','Medium','High'],gear:['Mat','Roller','Massage balls','Blocks','Soft ball','Fitball','Weights','No equipment'],ranges:['Up to 20 min','21–30 min','31–45 min','Over 45 min'],min:'min',reset:'Reset filters',loading:'Loading workouts…',empty:'No recordings are available this month yet.',noMatches:'No workouts match your filters.',locked:'Get FLOW access to view workouts.',back:'Back to workouts',watch:'Open workout',done:'Completed',complete:'Mark completed',undo:'Undo completion',external:'Open on video platform ↗',about:'About the workout',count:n=>n+' '+(n===1?'recording':'recordings')},
  fr: {month:'Mois',level:'Niveau',equipment:'Matériel',duration:'Durée',levels:['Facile','Intermédiaire','Intense'],gear:['Tapis','Rouleau','Balles','Blocs','Ballon souple','Fitball','Haltères','Sans matériel'],ranges:['Jusqu’à 20 min','21–30 min','31–45 min','Plus de 45 min'],min:'min',reset:'Réinitialiser les filtres',loading:'Chargement des séances…',empty:'Aucune vidéo disponible ce mois-ci.',noMatches:'Aucune séance ne correspond aux filtres.',locked:'Prends un accès FLOW pour afficher les séances.',back:'Retour aux séances',watch:'Ouvrir la séance',done:'Terminée',complete:'Marquer comme terminée',undo:'Annuler la validation',external:'Ouvrir sur la plateforme ↗',about:'À propos de la séance',count:n=>n+' '+(n===1?'vidéo':'vidéos')}
};
const levels=['easy','medium','hard'];
const gear=['mat','roller','balls','blocks','softball','fitball','weights','none'];
const ranges=['20','30','45','more'];
const E=(tag,cls='',value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const ns='http://www.w3.org/2000/svg';
function icon(kind){
  const svg=document.createElementNS(ns,'svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.5','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
  const shapes={play:[['circle',{cx:12,cy:12,r:10}],['path',{d:'M10 8l6 4-6 4z'}]],clock:[['circle',{cx:12,cy:12,r:9}],['path',{d:'M12 7v5l3 2'}]],check:[['path',{d:'m5 12 4 4 10-10'}]],back:[['path',{d:'m12 6-6 6 6 6M6 12h13'}]]};
  for(const [tag,attrs] of shapes[kind]){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.setAttribute('vector-effect','non-scaling-stroke');svg.append(n)}
  return svg;
}
function gearKeys(r){
  const values=Array.isArray(r.equipment)?r.equipment.filter(Boolean):[];
  const actual=values.filter(x=>x!=='none');
  return actual.length?[...new Set(actual)]:['none'];
}
const gearLabel=(keys,w)=>keys.map(k=>w.gear[gear.indexOf(k)]||k).join(' · ');
const levelLabel=(r,w)=>w.levels[levels.indexOf(r.difficulty)]||'—';
function durationMatch(n,range){
  return !range||(range==='20'&&n<=20)||(range==='30'&&n>=21&&n<=30)||(range==='45'&&n>=31&&n<=45)||(range==='more'&&n>45);
}
function filterRows(rows,f){
  return rows.filter(r=>(!f.level||r.difficulty===f.level)&&(!f.equipment||gearKeys(r).includes(f.equipment))&&durationMatch(Number(r.duration),f.duration));
}
function monthLabel(value,lang){
  const s=new Intl.DateTimeFormat(lang==='ua'?'uk-UA':lang,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'-01T00:00:00Z'));
  return s.charAt(0).toLocaleUpperCase(lang==='ua'?'uk-UA':lang)+s.slice(1);
}
function select(label,opts,value,onChange){
  const s=E('select','dy-flow-filter');s.setAttribute('aria-label',label);
  for(const [v,t] of opts){const o=E('option','',t);o.value=v;s.append(o)}
  s.value=value;s.addEventListener('change',()=>onChange(s.value));return s;
}
function button(label,fn,cls='dy-flow-action'){
  const b=E('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;
}
function levelPart(r,w){
  const part=E('span','dy-flow-meta-part dy-flow-level');
  const dot=E('i','dy-flow-dot '+(levels.includes(r.difficulty)?r.difficulty:'unknown'));dot.setAttribute('aria-hidden','true');
  part.append(dot,E('span','',levelLabel(r,w)));return part;
}
function meta(r,w){
  const m=E('span','dy-flow-meta'),equipment=E('span','dy-flow-meta-part dy-flow-equipment',gearLabel(gearKeys(r),w)),time=E('span','dy-flow-meta-part dy-flow-time');
  time.append(icon('clock'),E('span','',r.duration+' '+w.min));
  m.append(levelPart(r,w),equipment,time);return m;
}
// Both monthly slots and legacy recordings have stable identifiers, never provider URLs.
const rowKey=r=>r.recording_id?'recording:'+r.recording_id:'slot:'+r.slot;
const rowRoute=(month,r)=>r.recording_id?{month,recording_id:r.recording_id}:{month,slot:r.slot};
export function flowRoute(href=location.href){
  const u=new URL(href);
  if(u.searchParams.get('view')==='profile')return null;
  const month=u.searchParams.get('flowMonth'),slot=Number(u.searchParams.get('flowSlot'));
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||''))return null;
  const recording_id=u.searchParams.get('flowRecording');
  if(recording_id&&recording_id.length<=60)return {month,recording_id};
  return Number.isInteger(slot)&&slot>=1&&slot<=12?{month,slot}:null;
}
export function flowUrl(route=null,href=location.href){
  const u=new URL(href);
  u.hash='';
  u.searchParams.delete('flowMonth');u.searchParams.delete('flowSlot');u.searchParams.delete('flowRecording');
  if(route){u.searchParams.set('flowMonth',route.month);if(route.recording_id)u.searchParams.set('flowRecording',route.recording_id);else u.searchParams.set('flowSlot',route.slot)}
  return u;
}
const detailCopy={
 ua:{back:m=>'До записів '+m,of:'з',prev:'Попереднє тренування',next:'Наступне тренування',complete:'Позначити як виконане',done:'Виконано',retry:'Повторити',videoError:'Не вдалося завантажити відео.',unavailable:'Це тренування більше недоступне.',expired:'Термін доступу до тренування завершився.',loading:'Завантажуємо відео…',help:'Якщо відео не відтворюється, спробуй оновити плеєр.',reload:'Оновити плеєр'},
 en:{back:m=>'Back to '+m+' recordings',of:'of',prev:'Previous workout',next:'Next workout',complete:'Mark as completed',done:'Completed',retry:'Retry',videoError:'The video could not be loaded.',unavailable:'This workout is no longer available.',expired:'Your workout access has expired.',loading:'Loading video…',help:'If the video does not play, try reloading the player.',reload:'Reload player'},
 fr:{back:m=>'Retour aux vidéos · '+m,of:'sur',prev:'Séance précédente',next:'Séance suivante',complete:'Marquer comme terminée',done:'Terminée',retry:'Réessayer',videoError:'Impossible de charger la vidéo.',unavailable:'Cette séance n’est plus disponible.',expired:'Ton accès à la séance a expiré.',loading:'Chargement de la vidéo…',help:'Si la vidéo ne fonctionne pas, recharge le lecteur.',reload:'Recharger le lecteur'}
};
function backMonth(month,lang){
 if(lang==='ua')return new Intl.DateTimeFormat('uk-UA',{month:'long',day:'numeric',timeZone:'UTC'}).formatToParts(new Date(month+'-01T00:00:00Z')).find(p=>p.type==='month')?.value||month;
 return monthLabel(month,lang);
}
const sdkPromises={};
function loadPlayerSDK(name,url,ready){
 if(ready())return Promise.resolve();
 if(!sdkPromises[name])sdkPromises[name]=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=url;script.async=true;
  const start=Date.now();const tick=setInterval(()=>{if(ready()){clearInterval(tick);resolve()}else if(Date.now()-start>12000){clearInterval(tick);reject(new Error('SDK unavailable'))}},100);
  script.onerror=()=>{clearInterval(tick);reject(new Error('SDK unavailable'))};document.head.append(script);
 }).catch(e=>{delete sdkPromises[name];throw e});
 return sdkPromises[name];
}
function resumeStore(scope,month,slot){
 const key='dy-flow-resume-v1:'+encodeURIComponent(scope||'local')+':'+month+':'+slot;
 return {read(){try{return Math.max(0,Number(localStorage.getItem(key))||0)}catch{return 0}},write(seconds){try{if(Number.isFinite(seconds)&&seconds>=0)localStorage.setItem(key,String(Math.floor(seconds)))}catch{}}};
}
// Provider-native controls; resume when a supported SDK or HTML5 media is available.
function mountFlowPlayer(frame,v,r,storage,onError,isCurrent,loadingText){
 const url=new URL(v.url,location.href);
 if(url.protocol!=='https:')throw Error('Invalid video URL');
 const yt=v.provider==='youtube'||/^(www\.)?youtube(-nocookie)?\.com$/.test(url.hostname);
 const cf=/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(url.hostname)||url.hostname==='iframe.videodelivery.net';
 const native=/\.(mp4|webm|ogg)$/i.test(url.pathname);
 let stopped=false,save=()=>{},clean=()=>{},timer,loadTimer;
 const alive=()=>!stopped&&isCurrent()&&frame.isConnected;
 const initial=storage.read();
 const loading=E('span','dy-flow-player-loading',loadingText);loading.setAttribute('role','status');
 const ready=()=>{clearTimeout(loadTimer);loading.remove()};
 loadTimer=setTimeout(()=>{if(alive())onError()},25000);
 const fail=()=>{if(alive())onError()};
 if(native){
  const video=E('video','dy-flow-media');video.controls=true;video.autoplay=false;video.preload='metadata';video.playsInline=true;video.src=url.href;
  video.addEventListener('loadedmetadata',()=>{ready();if(initial&&initial<video.duration-3)video.currentTime=initial},{once:true});
  save=()=>storage.write(video.ended?0:video.currentTime);
  video.addEventListener('timeupdate',save);video.addEventListener('ended',save);video.addEventListener('error',fail);
  clean=()=>{video.pause();video.removeAttribute('src');video.load()};frame.replaceChildren(video,loading);
 }else{
  if(yt){url.searchParams.set('autoplay','0');url.searchParams.set('controls','1');url.searchParams.set('playsinline','1');url.searchParams.set('enablejsapi','1');url.searchParams.set('origin',location.origin);if(initial>=3)url.searchParams.set('start',String(initial))}
  if(cf){url.searchParams.set('autoplay','false');url.searchParams.set('controls','true');if(initial>=3)url.searchParams.set('startTime',String(initial))}
  const iframe=E('iframe','dy-flow-media');iframe.src=url.href;iframe.title=r.title;iframe.allow='encrypted-media; picture-in-picture; fullscreen; gyroscope; accelerometer';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.addEventListener('error',fail);iframe.addEventListener('load',ready,{once:true});frame.replaceChildren(iframe,loading);
  if(yt)loadPlayerSDK('yt','https://www.youtube.com/iframe_api',()=>!!window.YT?.Player).then(()=>{
   if(!alive())return;
   const player=new window.YT.Player(iframe,{events:{onReady:()=>{if(!alive())return;save=()=>{try{const t=player.getCurrentTime(),end=player.getDuration();if(player.getPlayerState()===0||end>0&&t>=end-2)storage.write(0);else if(t>0)storage.write(t)}catch{}};timer=setInterval(save,3000)},onStateChange:e=>{if(e.data===0){storage.write(0)}else if(e.data===2)save()},onError:fail}});
   clean=()=>{try{player.destroy()}catch{}};
  }).catch(()=>{});
  if(cf)loadPlayerSDK('cf','https://embed.cloudflarestream.com/embed/sdk.latest.js',()=>typeof window.Stream==='function').then(()=>{
   if(!alive())return;const player=window.Stream(iframe);
   const restore=()=>{if(initial>0&&(!Number.isFinite(player.duration)||initial<player.duration-3))player.currentTime=initial};
   let ended=false;const finish=()=>{ended=true;storage.write(0)};const playing=()=>{ended=false};
   save=()=>{if(!ended&&Number.isFinite(player.currentTime)&&player.currentTime>0)storage.write(player.currentTime)};
   player.addEventListener('loadedmetadata',restore);player.addEventListener('play',playing);player.addEventListener('timeupdate',save);player.addEventListener('ended',finish);player.addEventListener('error',fail);
   clean=()=>{for(const [e,f] of [['loadedmetadata',restore],['play',playing],['timeupdate',save],['ended',finish],['error',fail]])try{player.removeEventListener(e,f)}catch{}};
  }).catch(()=>{});
 }
 const pagehide=()=>save();window.addEventListener('pagehide',pagehide);
 return ()=>{if(stopped)return;stopped=true;save();clearInterval(timer);clearTimeout(loadTimer);window.removeEventListener('pagehide',pagehide);clean()};
}
export async function renderClubSpace(target,{lang,api,notice,active,admin=false,accessEnd,resumeScope}){
  const w=copy[lang]||copy.ua,d=detailCopy[lang]||detailCopy.ua;
  const initialRoute=!admin?flowRoute():null;
  const cabinet=target.closest('.dy-cabinet'),crumbs=cabinet?.querySelector('.dy-student-crumbs');
  const baseCrumbs=crumbs?[...crumbs.childNodes].map(n=>n.cloneNode(true)):[];
  const picker=cabinet?.querySelector('.dy-practice-switch');
  function mode(on){cabinet?.classList.toggle('dy-flow-view',on);if(picker)picker.hidden=on;if(!on&&crumbs)crumbs.replaceChildren(...baseCrumbs.map(n=>n.cloneNode(true)))}
  if(initialRoute)mode(true);
  const host=E('section','dy-flow-library');target.append(host);
  if(!active){host.append(E('p','dy-flow-message',w.locked));return}
  host.setAttribute('aria-busy','true');host.append(E('p','dy-flow-message',w.loading));
  let data;
  try{data=await api('club/flow')}catch(e){if(host.isConnected){host.removeAttribute('aria-busy');host.replaceChildren(E('p','dy-flow-message dy-error',e.code==='locked'?d.expired:e.message));if(initialRoute){mode(false);host.append(button(d.back(backMonth(initialRoute.month,lang)),()=>{history.replaceState(null,'',flowUrl());host.remove();renderClubSpace(target,{lang,api,notice,active,admin,accessEnd,resumeScope})},'dy-flow-detail-link'))}}return}
  if(!host.isConnected)return;
  host.removeAttribute('aria-busy');
  // Server supplies published programmes within the student's access window.
  // A published plan without a playable video is not a recording.
  const programs=(data.programs||[]).map(p=>({...p,workouts:(p.workouts||[]).filter(r=>r.available===true)}));
  let month=programs.some(p=>p.month===data.current)?data.current:programs[0]?.month;
  const saved=initialRoute?history.state?.dyFlowReturn:history.state?.dyFlowLibrary;
  const filters={level:levels.includes(saved?.level)?saved.level:'',equipment:typeof saved?.equipment==='string'?saved.equipment:'',duration:ranges.includes(saved?.duration)?saved.duration:''};
  if(initialRoute&&programs.some(p=>p.month===initialRoute.month))month=initialRoute.month;else if(saved&&programs.some(p=>p.month===saved.month))month=saved.month;
  const rows=()=>programs.find(p=>p.month===month)?.workouts||[];
  const list=E('div','dy-flow-list'),toolbar=E('div','dy-flow-toolbar'),left=E('div','dy-flow-toolbar-left'),right=E('div','dy-flow-toolbar-right'),count=E('span','dy-flow-count'),grid=E('div','dy-flow-grid'),detail=E('section','dy-flow-detail');
  count.setAttribute('role','status');count.setAttribute('aria-live','polite');detail.hidden=true;
  const monthSelect=select(w.month,programs.map(p=>[p.month,monthLabel(p.month,lang)]),month,v=>{month=v;syncEquipment();draw()});
  monthSelect.disabled=!programs.length;left.append(monthSelect,count);
  const levelSelect=select(w.level,[['',w.level],...levels.map((k,i)=>[k,w.levels[i]])],filters.level,v=>{filters.level=v;draw()});
  const equipmentSelect=select(w.equipment,[['',w.equipment]],'',v=>{filters.equipment=v;draw()});
  const durationSelect=select(w.duration,[['',w.duration],...ranges.map((k,i)=>[k,w.ranges[i]])],filters.duration,v=>{filters.duration=v;draw()});
  const reset=button(w.reset,()=>{Object.assign(filters,{level:'',equipment:'',duration:''});levelSelect.value='';equipmentSelect.value='';durationSelect.value='';draw()},'dy-flow-reset');
  right.append(levelSelect,equipmentSelect,durationSelect,reset);toolbar.append(left,right);list.append(toolbar,grid);host.replaceChildren(list,detail);
  let request=0,returnScroll=Number(saved?.scroll)||0,returnSlot=saved?.slot??null,disposePlayer=()=>{},expiryTimer=null,observer=null;
  function syncEquipment(){
    const keys=[...new Set(rows().flatMap(gearKeys))].sort((a,b)=>(gear.indexOf(a)<0?99:gear.indexOf(a))-(gear.indexOf(b)<0?99:gear.indexOf(b)));
    // Keep an active filter even if the new month has no matching equipment.
    if(filters.equipment&&!keys.includes(filters.equipment))keys.push(filters.equipment);
    equipmentSelect.replaceChildren();
    for(const [v,t] of [['',w.equipment],...keys.map(k=>[k,gearLabel([k],w)])]){const o=E('option','',t);o.value=v;equipmentSelect.append(o)}
    equipmentSelect.value=filters.equipment;
  }
  function draw(){
    const shown=filterRows(rows(),filters);count.textContent=w.count(shown.length);
    reset.hidden=!Object.values(filters).some(Boolean);
    grid.replaceChildren();
    if(!shown.length){grid.append(E('p','dy-flow-message',rows().length?w.noMatches:w.empty));return}
    for(const r of shown){
      const card=E('button','dy-flow-card');card.type='button';card.dataset.key=rowKey(r);
      const title=E('span','dy-flow-title',r.title),action=E('span','dy-flow-play');
      title.classList.add('dy-pictogram-title');title.prepend(pictogram(r.pictogram));action.append(icon('play'));
      if(r.completed){const badge=E('span','dy-flow-completed');badge.append(icon('check'));action.append(badge)}
      card.append(title,action,meta(r,w));card.setAttribute('aria-label',r.title+' · '+levelLabel(r,w)+' · '+gearLabel(gearKeys(r),w)+' · '+r.duration+' '+w.min+' · '+(r.completed?w.done+' · ':'')+w.watch);
      card.addEventListener('click',()=>open(r,{fromLibrary:true}));grid.append(card);
    }
  }
  function teardown(){
    ++request;disposePlayer();disposePlayer=()=>{};clearTimeout(expiryTimer);observer?.disconnect();observer=null;
  }
  function restoreList(){
    teardown();detail.replaceChildren();detail.hidden=true;list.hidden=false;host.classList.remove('dy-flow-view-open');mode(false);draw();syncLocale(null);
    const card=[...grid.querySelectorAll('[data-key]')].find(el=>el.dataset.key===returnSlot || el.dataset.key==='slot:'+returnSlot);card?.focus({preventScroll:true});
    requestAnimationFrame(()=>window.scrollTo({top:returnScroll,behavior:'instant'}));
  }
  function syncLocale(route){
    if(admin||!cabinet)return;
    for(const a of cabinet.querySelectorAll('.dy-top nav a')){
      const url=flowUrl(route,a.href);a.href=url.pathname+url.search;
    }
  }
  function back(){
    if(!admin&&history.state?.dyFlowFromLibrary&&flowRoute()){history.back();return}
    if(!admin&&flowRoute())history.replaceState(null,'',flowUrl());
    restoreList();
  }
  function breadcrumb(r){
    if(!crumbs)return;
    const slash=()=>E('span','dy-crumb-separator','/');
    const link=(label)=>{const a=E('a','dy-flow-crumb',label);a.href=flowUrl().href;a.onclick=e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();back()}};return a};
    const flow=link('FLOW');const dot=E('span','dy-product-dot','•');dot.setAttribute('aria-hidden','true');flow.append(dot);
    const title=E('span','dy-flow-crumb-title',r.title);title.setAttribute('aria-current','page');title.title=r.title;
    crumbs.replaceChildren(slash(),flow,slash(),link(monthLabel(month,lang)),slash(),title);
  }
  function open(r,{fromLibrary=false,routeOnly=false}={}){
    if(fromLibrary){
      returnScroll=window.scrollY;returnSlot=rowKey(r);
      if(!admin){
        const state={month,...filters,scroll:returnScroll,slot:returnSlot};
        history.replaceState({...history.state,dyFlowLibrary:state},'',location.href);
        history.pushState({dyFlowFromLibrary:true,dyFlowReturn:state},'',flowUrl(rowRoute(month,r)));
      }
    }else if(!admin&&!routeOnly)history.replaceState({...history.state},'',flowUrl(rowRoute(month,r)));
    teardown();const token=request,selectedMonth=month;
    list.hidden=true;detail.hidden=false;host.classList.add('dy-flow-view-open');mode(true);breadcrumb(r);syncLocale(rowRoute(month,r));detail.replaceChildren();
    const nav=E('div','dy-flow-detail-nav'),goBack=button(d.back(backMonth(month,lang)),back,'dy-flow-detail-link dy-flow-detail-back');goBack.prepend(icon('back'));
    const all=rows(),index=all.findIndex(x=>rowKey(x)===rowKey(r)),other=E('div','dy-flow-detail-pager');
    function move(row){if(row)open(row)}
    const prev=button(d.prev,()=>move(all[index-1]),'dy-flow-detail-link');prev.prepend(icon('back'));prev.disabled=index<=0;prev.hidden=index<=0;
    const next=button(d.next,()=>move(all[index+1]),'dy-flow-detail-link');const arrow=icon('back');arrow.classList.add('dy-flow-next-icon');next.append(arrow);next.disabled=index>=all.length-1;next.hidden=index>=all.length-1;
    const counter=E('span','dy-flow-detail-count',(index+1)+' '+d.of+' '+all.length);counter.setAttribute('aria-live','polite');other.append(prev,counter,next);nav.append(goBack,other);
    const heading=E('h1','dy-flow-sr-only',r.title),frame=E('div','dy-flow-player-frame');frame.setAttribute('aria-label',r.title);frame.append(E('p','dy-flow-player-message',d.loading));
    const info=E('div','dy-flow-info'),status=E('span','dy-flow-player-status');status.setAttribute('role','status');
    const complete=button('',async()=>{
      complete.disabled=true;
      try{const result=await api('club/flow/complete',{...rowRoute(selectedMonth,r),completed:!r.completed});r.completed=!!result.completed;
        if(!detail.hidden&&token===request)setComplete();else if(!list.hidden&&host.isConnected)draw();
      }catch(e){if(token===request&&e.code==='locked')playerError(d.expired,false);else notice(e.message,true)}
      finally{if(token===request&&!blocked)complete.disabled=false}
    },'dy-flow-complete');
    function setComplete(){complete.replaceChildren(E('span','dy-flow-complete-dot'),E('span','',r.completed?d.done:d.complete));if(r.completed)complete.firstChild.append(icon('check'));complete.setAttribute('aria-pressed',String(!!r.completed));complete.title=r.completed?w.undo:d.complete}
    setComplete();complete.disabled=true;info.append(meta(r,w),complete);detail.append(heading,nav,frame,info,status);
    let blocked=false,loadSeq=0;
    const current=()=>token===request&&frame.isConnected;
    const storage=resumeStore(resumeScope,selectedMonth,r.recording_id?'recording:'+r.recording_id:r.slot);
    function playerError(message,canRetry){
      if(!current())return;++loadSeq;disposePlayer();disposePlayer=()=>{};blocked=!canRetry;if(blocked)complete.disabled=true;
      const box=E('div','dy-flow-player-error');box.append(E('p','',message));
      if(canRetry)box.append(button(d.retry,loadVideo,'dy-flow-player-retry'));frame.replaceChildren(box);status.replaceChildren();
    }
    function loadVideo(){
      if(!current())return;
      const seq=++loadSeq;blocked=false;complete.disabled=true;disposePlayer();disposePlayer=()=>{};frame.replaceChildren(E('p','dy-flow-player-message',d.loading));status.replaceChildren();
      api('club/flow/play',rowRoute(selectedMonth,r)).then(v=>{
        if(!current()||seq!==loadSeq||blocked)return;
        if(!v?.url)throw Error(d.videoError);
        disposePlayer=mountFlowPlayer(frame,v,r,storage,()=>playerError(d.videoError,true),current,d.loading);complete.disabled=false;
        const reload=button(d.reload,loadVideo,'dy-flow-player-reload');reload.title=d.help;status.append(reload);
        if(Number(accessEnd)>0&&Number(accessEnd)*1000<=Date.now())playerError(d.expired,false);
      }).catch(e=>{if(current()&&seq===loadSeq&&!blocked)playerError(e.code==='locked'?d.expired:e.code==='not_found'?d.unavailable:d.videoError,!['locked','not_found'].includes(e.code))});
    }
    if(!admin&&Number(accessEnd)>0){
      const checkExpiry=()=>{if(!current())return;const delay=Number(accessEnd)*1000-Date.now();if(delay<=0)playerError(d.expired,false);else expiryTimer=setTimeout(checkExpiry,Math.min(delay,2147483647))};
      checkExpiry();
    }
    observer=new MutationObserver(()=>{if(!host.isConnected)teardown()});observer.observe(document.body,{childList:true,subtree:true});
    goBack.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});if(!blocked)loadVideo();
  }
  function routeChanged(){
    const route=!admin?flowRoute():null;
    if(!route){restoreList();return}
    const programme=programs.find(p=>p.month===route.month),row=programme?.workouts.find(r=>rowKey(r)===rowKey(route));
    if(!row){
      if(!admin)history.replaceState(null,'',flowUrl());restoreList();grid.prepend(E('p','dy-flow-message dy-error',d.unavailable));return;
    }
    month=route.month;monthSelect.value=month;syncEquipment();draw();open(row,{routeOnly:true});
  }
  host.addEventListener('dy-flow-route',routeChanged);
  syncEquipment();draw();
  if(initialRoute)routeChanged();
}
