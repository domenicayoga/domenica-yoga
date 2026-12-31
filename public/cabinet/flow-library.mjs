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
export async function renderClubSpace(target,{lang,api,notice,active,videoFrame}){
  const w=copy[lang]||copy.ua;
  const host=E('section','dy-flow-library');target.append(host);
  if(!active){host.append(E('p','dy-flow-message',w.locked));return}
  host.setAttribute('aria-busy','true');host.append(E('p','dy-flow-message',w.loading));
  let data;
  try{data=await api('club/flow')}catch(e){if(host.isConnected){host.removeAttribute('aria-busy');host.replaceChildren(E('p','dy-flow-message dy-error',e.message))}return}
  if(!host.isConnected)return;
  host.removeAttribute('aria-busy');
  // Server supplies published programmes within the student's access window.
  // A published plan without a playable video is not a recording.
  const programs=(data.programs||[]).map(p=>({...p,workouts:(p.workouts||[]).filter(r=>r.available===true).sort((a,b)=>a.slot-b.slot)}));
  let month=programs.some(p=>p.month===data.current)?data.current:programs[0]?.month;
  const filters={level:'',equipment:'',duration:''};
  const rows=()=>programs.find(p=>p.month===month)?.workouts||[];
  const list=E('div','dy-flow-list'),toolbar=E('div','dy-flow-toolbar'),left=E('div','dy-flow-toolbar-left'),right=E('div','dy-flow-toolbar-right'),count=E('span','dy-flow-count'),grid=E('div','dy-flow-grid'),detail=E('section','dy-flow-detail');
  count.setAttribute('role','status');count.setAttribute('aria-live','polite');detail.hidden=true;
  const monthSelect=select(w.month,programs.map(p=>[p.month,monthLabel(p.month,lang)]),month,v=>{month=v;syncEquipment();draw()});
  monthSelect.disabled=!programs.length;left.append(monthSelect,count);
  const levelSelect=select(w.level,[['',w.level],...levels.map((k,i)=>[k,w.levels[i]])],'',v=>{filters.level=v;draw()});
  const equipmentSelect=select(w.equipment,[['',w.equipment]],'',v=>{filters.equipment=v;draw()});
  const durationSelect=select(w.duration,[['',w.duration],...ranges.map((k,i)=>[k,w.ranges[i]])],'',v=>{filters.duration=v;draw()});
  const reset=button(w.reset,()=>{Object.assign(filters,{level:'',equipment:'',duration:''});levelSelect.value='';equipmentSelect.value='';durationSelect.value='';draw()},'dy-flow-reset');
  right.append(levelSelect,equipmentSelect,durationSelect,reset);toolbar.append(left,right);list.append(toolbar,grid);host.replaceChildren(list,detail);
  let request=0,returnScroll=0,returnSlot=null;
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
      const card=E('button','dy-flow-card');card.type='button';card.dataset.slot=String(r.slot);
      const title=E('span','dy-flow-title',r.title),action=E('span','dy-flow-play');
      action.append(icon('play'));
      if(r.completed){const badge=E('span','dy-flow-completed');badge.append(icon('check'));action.append(badge)}
      card.append(title,action,meta(r,w));card.setAttribute('aria-label',r.title+' · '+levelLabel(r,w)+' · '+gearLabel(gearKeys(r),w)+' · '+r.duration+' '+w.min+' · '+(r.completed?w.done+' · ':'')+w.watch);
      card.addEventListener('click',()=>open(r));grid.append(card);
    }
  }
  function back(){
    ++request;detail.replaceChildren();detail.hidden=true;list.hidden=false;draw();
    const card=grid.querySelector('[data-slot="'+returnSlot+'"]');
    card?.focus({preventScroll:true});window.scrollTo({top:returnScroll,behavior:'instant'});
  }
  function open(r){
    returnScroll=window.scrollY;returnSlot=r.slot;
    const token=++request,selectedMonth=month;
    list.hidden=true;detail.hidden=false;detail.replaceChildren();
    const goBack=button(w.back,back,'dy-flow-back');goBack.prepend(icon('back'));
    const heading=E('h2','dy-flow-detail-title',r.title),player=E('div','dy-flow-video');
    player.append(E('p','dy-flow-message',w.loading));detail.append(goBack,heading,meta(r,w),player);
    const complete=button(r.completed?'✓ '+w.undo:w.complete,async()=>{
      complete.disabled=true;
      try{const result=await api('club/flow/complete',{month:selectedMonth,slot:r.slot,completed:!r.completed});r.completed=!!result.completed;
        if(!detail.hidden&&token===request){complete.textContent=r.completed?'✓ '+w.undo:w.complete;complete.setAttribute('aria-pressed',String(r.completed))}
        else if(!list.hidden&&host.isConnected)draw();
      }catch(e){notice(e.message,true)}finally{complete.disabled=false}
    });
    complete.setAttribute('aria-pressed',String(!!r.completed));complete.disabled=true;detail.append(complete);
    if(r.description){const about=E('div','dy-flow-about');about.append(E('h3','',w.about),E('p','',r.description));detail.append(about)}
    goBack.focus({preventScroll:true});host.scrollIntoView({block:'start',behavior:'instant'});
    api('club/flow/play',{month:selectedMonth,slot:r.slot}).then(v=>{
      if(token!==request||!player.isConnected)return;
      player.replaceChildren(videoFrame(v.url,r.title));complete.disabled=false;
      if(v.external_url){const a=E('a','dy-flow-external',w.external);a.href=v.external_url;a.target='_blank';a.rel='noopener noreferrer';player.append(a)}
    }).catch(e=>{if(token===request&&player.isConnected)player.replaceChildren(E('p','dy-flow-message dy-error',e.message))});
  }
  syncEquipment();draw();
}
