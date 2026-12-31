import {pictogramValue,ensurePictogram} from './pictogram.mjs';
import {clubAccess} from './sales.mjs';
const DAY=86400, now=()=>Math.floor(Date.now()/1000), q=(e,s,...a)=>e.DB.prepare(s).bind(...a);
const need=(v,code='invalid',status=400)=>{if(!v)throw Object.assign(Error(code),{code,status})};
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function parisParts(sec){return Object.fromEntries(fmt.formatToParts(new Date(sec*1000)).map(x=>[x.type,x.value]))}
export function parisLocal(sec){const p=parisParts(sec);return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute}
export function parseParis(s){
 need(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s));
 const base=Date.parse(s+'Z')/1000;need(Number.isSafeInteger(base));
 const result=[base-3600,base-7200].filter(x=>parisLocal(x)===s);need(result.length===1,'invalid_paris_time');return result[0];
}
export function nextSlots(at, weeks=4){
 const p=parisParts(at),d=new Date(p.year+'-'+p.month+'-'+p.day+'T00:00:00Z'),out=[];
 for(let i=0;i<weeks*7;i++){const day=d.getUTCDay();if([2,5,0].includes(day)){const start=parseParis(d.toISOString().slice(0,10)+'T'+(day===0?'08:00':'12:00'));if(start>at)out.push(start)}d.setUTCDate(d.getUTCDate()+1)}
 return out;
}
export async function ensureClub(e){
 await e.DB.batch([
 q(e,`CREATE TABLE IF NOT EXISTS club_sessions(id TEXT PRIMARY KEY,starts_at INTEGER NOT NULL UNIQUE,duration INTEGER NOT NULL,title TEXT NOT NULL,meet_url TEXT NOT NULL DEFAULT '',published INTEGER NOT NULL DEFAULT 0,cancelled INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL)`),
 q(e,`CREATE TABLE IF NOT EXISTS club_recordings(id TEXT PRIMARY KEY,title TEXT NOT NULL,recorded_at INTEGER NOT NULL,duration INTEGER NOT NULL,kind TEXT NOT NULL,equipment TEXT NOT NULL,description TEXT NOT NULL,video_uid TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL)`),
 q(e,`CREATE TABLE IF NOT EXISTS club_manual_access(user_id TEXT PRIMARY KEY,email TEXT NOT NULL,starts_at INTEGER NOT NULL,ends_at INTEGER NOT NULL,revoked INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,actor TEXT NOT NULL)`),
 q(e,'CREATE INDEX IF NOT EXISTS club_recording_date ON club_recordings(recorded_at)')]);
}
export function mergeAccess(p,m,at=now()){
 if(!m||m.revoked)return p;
 const manual={id:p.id,start:m.starts_at,end:m.ends_at,state:at<m.starts_at?'upcoming':at>=m.ends_at?'expired':'active'};
 if(p.state==='active'&&manual.state==='active')return {...p,start:Math.min(p.start,manual.start),end:Math.max(p.end,manual.end)};
 if(p.state==='active')return p;if(manual.state==='active')return manual;
 if(p.state==='upcoming'&&manual.state==='upcoming')return p.start<=manual.start?p:manual;
 if(p.state==='upcoming')return p;if(manual.state==='upcoming')return manual;
 return p.end&&p.end>m.ends_at?p:manual;
}
export async function effectiveClubAccess(e,a){
 const paid=await clubAccess(e,a);let manual=null;
 try{manual=await q(e,'SELECT * FROM club_manual_access WHERE user_id=?',a.id).first()}catch(err){if(!String(err.message).includes('no such table'))throw err}
 return mergeAccess(paid,manual);
}
const trim=(x,max,required=false)=>{const s=String(x??'').trim();need(s.length<=max&&(!required||s.length));return s};
const integer=(v,min,max)=>{v=Number(v);need(Number.isInteger(v)&&v>=min&&v<=max);return v};
export function meetLink(s){
 s=trim(s,500);if(!s)return '';
 if(/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(s))return 'https://meet.google.com/'+s.toLowerCase();
 if(/^meet\.google\.com\//i.test(s))s='https://'+s;
 let u;try{u=new URL(s)}catch{need(false,'invalid_meet')}
 const m=u.pathname.match(/^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\/?$/i);
 need(u.protocol==='https:'&&u.host==='meet.google.com'&&!u.username&&!u.password&&m,'invalid_meet');
 return 'https://meet.google.com/'+m[1].toLowerCase()
}
const ytId=/^[A-Za-z0-9_-]{11}$/,driveId=/^[A-Za-z0-9_-]{10,150}$/,resourceKey=/^[A-Za-z0-9_-]{1,200}$/;
export function videoSource(provider,raw){
 raw=trim(raw,1000);need(['youtube','drive','stream'].includes(provider),'club_invalid_video');
 if(!raw)return '';
 if(provider==='stream'){need(/^[a-f0-9]{32}$/i.test(raw),'club_invalid_video');return raw}
 if(provider==='youtube'&&ytId.test(raw))return 'yt:'+raw;
 if(provider==='drive'&&driveId.test(raw))return 'drive:'+raw;
 let u;try{u=new URL(raw)}catch{need(false,'club_invalid_video')}
 need(u.protocol==='https:'&&!u.username&&!u.password,'club_invalid_video');
 if(provider==='youtube'){
  let id='';
  if(u.host==='youtu.be')id=u.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(u.host))id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  need(id&&ytId.test(id),'club_invalid_video');return 'yt:'+id
 }
 need(u.host==='drive.google.com','club_invalid_video');
 const id=u.pathname==='/open'?u.searchParams.get('id'):u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/(?:view|preview|edit))?\/?$/)?.[1];
 const key=u.searchParams.get('resourcekey');need(id&&driveId.test(id)&&(!key||resourceKey.test(key)),'club_invalid_video');return 'drive:'+id+(key?':'+key:'')
}
function externalVideo(stored){
 const [type,id,key]=stored.split(':');
 if(type==='yt'&&ytId.test(id))return {url:'https://www.youtube-nocookie.com/embed/'+id,external_url:'https://www.youtube.com/watch?v='+id,provider:'youtube'};
 if(type==='drive'&&driveId.test(id)&&(!key||resourceKey.test(key))){const query=key?'?resourcekey='+encodeURIComponent(key):'';return {url:'https://drive.google.com/file/d/'+id+'/preview'+query,external_url:'https://drive.google.com/file/d/'+id+'/view'+query,provider:'drive'}}
 return null
}
const categories=['mobility','strength','balance','recovery','mixed'];
const equipmentList=['mat','roller','balls','blocks','softball','fitball','weights','none'];
function cleanEquipment(v){need(Array.isArray(v)&&v.every(x=>equipmentList.includes(x)));const set=[...new Set(v)];need(!set.includes('none')||set.length===1);return set.join(',')}
const safeSession=(r,at)=>({id:r.id,title:r.title,starts_at:r.starts_at,duration:r.duration,cancelled:!!r.cancelled,joinable:!r.cancelled&&!!r.meet_url&&at>=r.starts_at-900&&at<r.starts_at+r.duration*60,hasLink:!!r.meet_url});
const safeRecording=r=>({id:r.id,title:r.title,recorded_at:r.recorded_at,duration:r.duration,kind:r.kind,equipment:r.equipment.split(',').filter(Boolean),description:r.description,expires:r.recorded_at+90*DAY});
// FLOW: 12 intentionally numbered slots in each calendar-month programme.
const levels=['easy','medium','hard'];
const flowMonthAt=at=>parisLocal(at).slice(0,7);
export function flowMonthWindow(month){
 need(typeof month==='string'&&/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(month),'invalid');
 const start=parseParis(month+'-01T00:00');
 return {start,end:start+90*DAY};
}
const flowVisible=(month,at)=>{const {start,end}=flowMonthWindow(month);return start<=at&&at<end};
async function ensureFlow(e){
 await e.DB.batch([
  q(e,`CREATE TABLE IF NOT EXISTS flow_workouts(month TEXT NOT NULL,slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 12),title TEXT NOT NULL,duration INTEGER NOT NULL,difficulty TEXT NOT NULL CHECK(difficulty IN ('easy','medium','hard')),kind TEXT NOT NULL,equipment TEXT NOT NULL,description TEXT NOT NULL,video_uid TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,PRIMARY KEY(month,slot))`),
  q(e,`CREATE TABLE IF NOT EXISTS flow_progress(user_id TEXT NOT NULL,month TEXT NOT NULL,slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 12),completed_at INTEGER NOT NULL,PRIMARY KEY(user_id,month,slot))`),
  q(e,`CREATE TABLE IF NOT EXISTS flow_editor_meta(record_key TEXT PRIMARY KEY, difficulty TEXT NOT NULL DEFAULT '',goal TEXT NOT NULL DEFAULT '',sort_order INTEGER,recorded_at INTEGER)`),
  q(e,`CREATE TABLE IF NOT EXISTS flow_recording_progress(user_id TEXT NOT NULL,recording_id TEXT NOT NULL,completed_at INTEGER NOT NULL,PRIMARY KEY(user_id,recording_id))`)
 ]);
}
// The existing admin writes club_recordings. Read those records directly instead
// of copying or assigning unstable slots. Their original 90-day access remains.
const safeLegacyFlow=(r,completed)=>({...safeRecording(r),month:flowMonthAt(r.recorded_at),recording_id:r.id,difficulty:null,available:!!r.video_uid,completed});
const legacyEligible=(e,at,id)=>q(e,"SELECT * FROM club_recordings WHERE id=? AND published=1 AND recorded_at>? AND recorded_at<=? AND video_uid<>''",id,at-90*DAY,at).first();
const safeFlow=(r,completed)=>({month:r.month,slot:r.slot,title:r.title,duration:r.duration,difficulty:r.difficulty,kind:r.kind,equipment:r.equipment.split(',').filter(Boolean),description:r.description,available:!!r.video_uid,completed});
// Metadata keeps original recording UUIDs and monthly slot IDs unchanged.
const flowKey=r=>r.recording_id!==undefined?'r:'+r.recording_id:'m:'+r.month+':'+r.slot;
const rankFlow=(rows,meta)=>rows.sort((a,b)=>(meta.get(flowKey(a))?.sort_order??1e9)-(meta.get(flowKey(b))?.sort_order??1e9));
async function flowMetadata(e){return new Map((await q(e,'SELECT * FROM flow_editor_meta').all()).results.map(r=>[r.record_key,r]))}
async function editorRows(e,month,meta){
 const {start}=flowMonthWindow(month),next=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),1)).toISOString().slice(0,7),end=flowMonthWindow(next).start;
 const monthly=(await q(e,'SELECT * FROM flow_workouts WHERE month=? ORDER BY slot',month).all()).results;
 const legacy=(await q(e,'SELECT * FROM club_recordings WHERE recorded_at>=? AND recorded_at<? ORDER BY recorded_at,id',start,end).all()).results;
 return rankFlow([...monthly.map(r=>({...r,recorded_at:meta.get('m:'+month+':'+r.slot)?.recorded_at||start})),...legacy.map(r=>({...r,month,recording_id:r.id,difficulty:meta.get('r:'+r.id)?.difficulty||''}))],meta).map(r=>({...r,key:flowKey(r),recorded:parisLocal(r.recorded_at),goal:meta.get(flowKey(r))?.goal||'',pictogram:meta.get(flowKey(r))?.pictogram||'',equipment:r.equipment.split(',').filter(Boolean)}));
}
async function flowEditorApi(e,path,b,stream,at){
 const meta=await flowMetadata(e);
 if(path==='admin/club/flow/editor'){
  const month=b.month||flowMonthAt(at);flowMonthWindow(month);
  const monthly=(await q(e,'SELECT DISTINCT month FROM flow_workouts').all()).results;
  const legacy=(await q(e,'SELECT recorded_at FROM club_recordings').all()).results;
  const months=[...new Set([month,flowMonthAt(at),...monthly.map(r=>r.month),...legacy.map(r=>flowMonthAt(r.recorded_at))])].sort().reverse();
  return {month,months,rows:await editorRows(e,month,meta)};
 }
 if(path==='admin/club/flow/editor/preview'){
  const uid=videoSource(b.provider||'youtube',b.video_uid);need(uid,'club_invalid_video');
  return externalVideo(uid)||stream(e,uid,true);
 }
 if(path==='admin/club/flow/editor/order'){
  const month=b.month,rows=await editorRows(e,month,meta),keys=b.keys;
  need(Array.isArray(keys)&&keys.length===rows.length&&new Set(keys).size===keys.length&&keys.every(k=>rows.some(r=>r.key===k)));
  if(keys.length)await e.DB.batch(keys.map((key,i)=>q(e,'INSERT INTO flow_editor_meta(record_key,sort_order) VALUES(?,?) ON CONFLICT(record_key) DO UPDATE SET sort_order=excluded.sort_order',key,i)));
  return {ok:true};
 }
 if(path==='admin/club/flow/editor/save'){
  const key=trim(b.key,100),month=b.month;flowMonthWindow(month);
  const rows=await editorRows(e,month,meta),old=key?rows.find(r=>r.key===key):null;need(!key||old,'not_found',404);
  const title=trim(b.title,140,true),duration=integer(b.duration,1,180),difficulty=trim(b.difficulty,20),kind=trim(old?.kind||'mixed',30),equipment=cleanEquipment(b.equipment),description=trim(b.description,3000),goal=trim(b.goal,400),uid=videoSource(b.provider||'youtube',b.video_uid),published=b.published===true?1:0;
  need((levels.includes(difficulty)||(!difficulty&&(!old||old.recording_id)))&&categories.includes(kind));
  const when=old&&b.recorded===old.recorded?old.recorded_at:parseParis(b.recorded),newMonth=flowMonthAt(when);flowMonthWindow(newMonth);
  need(old&&when===old.recorded_at||when>at-366*DAY&&when<at+366*DAY);
  if(published){need(uid||old&&!old.recording_id,'club_invalid_video');if(uid&&!externalVideo(uid))await stream(e,uid)}
  let resultKey,record;
  if(old&&!old.recording_id){
   need(newMonth===month,'invalid');resultKey=key;
   record=q(e,'UPDATE flow_workouts SET title=?,duration=?,difficulty=?,kind=?,equipment=?,description=?,video_uid=?,published=?,updated_at=? WHERE month=? AND slot=?',title,duration,difficulty,kind,equipment,description,uid,published,at,month,old.slot);
  }else{
   const id=old?.recording_id||crypto.randomUUID();resultKey='r:'+id;
   record=q(e,'INSERT INTO club_recordings(id,title,recorded_at,duration,kind,equipment,description,video_uid,published,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,recorded_at=excluded.recorded_at,duration=excluded.duration,kind=excluded.kind,equipment=excluded.equipment,description=excluded.description,video_uid=excluded.video_uid,published=excluded.published,updated_at=excluded.updated_at',id,title,when,duration,kind,equipment,description,uid,published,at);
  }
  const order=old&&newMonth===month?meta.get(resultKey)?.sort_order??null:null;
  const mark=Object.hasOwn(b,'pictogram')?pictogramValue(b.pictogram):meta.get(resultKey)?.pictogram||'';await ensurePictogram(e.DB,'flow_editor_meta');
  await e.DB.batch([record,q(e,'INSERT INTO flow_editor_meta(record_key,difficulty,goal,sort_order,recorded_at,pictogram) VALUES(?,?,?,?,?,?) ON CONFLICT(record_key) DO UPDATE SET difficulty=excluded.difficulty,goal=excluded.goal,sort_order=excluded.sort_order,recorded_at=excluded.recorded_at,pictogram=excluded.pictogram',resultKey,difficulty,goal,order,when,mark)]);
  return {ok:true,key:resultKey,month:newMonth};
 }
 need(false,'not_found',404);
}
async function flowApi(e,a,path,method,b,stream,at){
 await ensureFlow(e);
 if(path.startsWith('admin/')){
  need(a.admin,'forbidden',403);
  if((path==='admin/club/flow/editor'||path.startsWith('admin/club/flow/editor/'))&&method==='POST')return flowEditorApi(e,path,b,stream,at);
  if(path==='admin/club/flow'&&method==='POST'){
   const month=b.month||flowMonthAt(at);flowMonthWindow(month);
   const workouts=(await q(e,'SELECT * FROM flow_workouts WHERE month=? ORDER BY slot',month).all()).results;
   const legacy=(await q(e,'SELECT id,title,duration,kind,equipment,description,video_uid FROM club_recordings ORDER BY recorded_at DESC LIMIT 200').all()).results;
   return {month,workouts,legacy};
  }
  if(path==='admin/club/flow/save'&&method==='POST'){
   const month=b.month;flowMonthWindow(month);const slot=integer(b.slot,1,12),title=trim(b.title,140,true),duration=integer(b.duration,1,180),difficulty=trim(b.difficulty,20),kind=trim(b.kind||'mixed',30),equipment=cleanEquipment(b.equipment),description=trim(b.description,3000),uid=videoSource(b.provider||'youtube',b.video_uid),published=b.published===true?1:0;
   need(levels.includes(difficulty)&&categories.includes(kind),'invalid');
   if(published&&uid&&!externalVideo(uid))await stream(e,uid);
   await q(e,`INSERT INTO flow_workouts(month,slot,title,duration,difficulty,kind,equipment,description,video_uid,published,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(month,slot) DO UPDATE SET title=excluded.title,duration=excluded.duration,difficulty=excluded.difficulty,kind=excluded.kind,equipment=excluded.equipment,description=excluded.description,video_uid=excluded.video_uid,published=excluded.published,updated_at=excluded.updated_at`,month,slot,title,duration,difficulty,kind,equipment,description,uid,published,at).run();
   return {ok:true,month,slot};
  }
  need(false,'not_found',404);
 }
 const access=await effectiveClubAccess(e,a);need(a.admin||access.state==='active','locked',403);
 if(path==='club/flow'&&method==='GET'){
  const current=flowMonthAt(at),old=flowMonthAt(at-90*DAY);
  const rows=(await q(e,'SELECT * FROM flow_workouts WHERE published=1 AND month>=? AND month<=? ORDER BY month DESC,slot',old,current).all()).results.filter(r=>flowVisible(r.month,at));
  const progress=(await q(e,'SELECT month,slot FROM flow_progress WHERE user_id=? AND month>=? AND month<=?',a.id,old,current).all()).results;
  const done=new Set(progress.map(r=>r.month+':'+r.slot));
  const recordings=(await q(e,"SELECT * FROM club_recordings WHERE published=1 AND recorded_at>? AND recorded_at<=? AND video_uid<>'' ORDER BY recorded_at,id",at-90*DAY,at).all()).results;
  const legacyProgress=(await q(e,'SELECT recording_id FROM flow_recording_progress WHERE user_id=?',a.id).all()).results;
  const legacyDone=new Set(legacyProgress.map(r=>r.recording_id));
  const months=[...new Set([current,...rows.map(r=>r.month),...recordings.map(r=>flowMonthAt(r.recorded_at))])].sort().reverse();
  const meta=await flowMetadata(e);
  return {current,programs:months.map(month=>({month,workouts:rankFlow([
   ...rows.filter(r=>r.month===month).map(r=>safeFlow(r,done.has(month+':'+r.slot))),
   ...recordings.filter(r=>flowMonthAt(r.recorded_at)===month).map(r=>safeLegacyFlow(r,legacyDone.has(r.id)))
  ],meta).map(r=>({...r,difficulty:r.recording_id?meta.get(flowKey(r))?.difficulty||r.difficulty:r.difficulty,goal:meta.get(flowKey(r))?.goal||'',pictogram:meta.get(flowKey(r))?.pictogram||''}))}))};
 }
 if(['club/flow/play','club/flow/complete'].includes(path)&&method==='POST'){
  if(b.recording_id!==undefined){
   const id=trim(b.recording_id,60,true),row=await legacyEligible(e,at,id);
   need(row&&flowMonthAt(row.recorded_at)===b.month,'not_found',404);
   if(path==='club/flow/play')return externalVideo(row.video_uid)||stream(e,row.video_uid,true,Math.min(row.recorded_at+90*DAY,a.admin?Infinity:access.end));
   need(typeof b.completed==='boolean','invalid');
   if(b.completed)await q(e,'INSERT OR IGNORE INTO flow_recording_progress(user_id,recording_id,completed_at) VALUES(?,?,?)',a.id,id,at).run();
   else await q(e,'DELETE FROM flow_recording_progress WHERE user_id=? AND recording_id=?',a.id,id).run();
   return {ok:true,completed:b.completed};
  }
  const month=b.month,slot=integer(b.slot,1,12);need(flowVisible(month,at),'locked',403);
  const row=await q(e,'SELECT * FROM flow_workouts WHERE month=? AND slot=? AND published=1',month,slot).first();need(row&&row.video_uid,'not_found',404);
  if(path==='club/flow/play')return externalVideo(row.video_uid)||stream(e,row.video_uid,true,Math.min(flowMonthWindow(month).end,a.admin?Infinity:access.end));
  need(typeof b.completed==='boolean','invalid');
  if(b.completed)await q(e,'INSERT OR IGNORE INTO flow_progress(user_id,month,slot,completed_at) VALUES(?,?,?,?)',a.id,month,slot,at).run();
  else await q(e,'DELETE FROM flow_progress WHERE user_id=? AND month=? AND slot=?',a.id,month,slot).run();
  return {ok:true,completed:b.completed};
 }
 need(false,'not_found',404);
}
export async function clubApi(e,a,path,method,b,stream){
 if(/^(admin\/)?club\/flow(?:\/|$)/.test(path)){if(path.startsWith('admin/'))need(a.admin,'forbidden',403);await ensureClub(e);return flowApi(e,a,path,method,b,stream,now())}

 const at=now();
 if(path.startsWith('admin/')){need(a.admin,'forbidden',403);await ensureClub(e);const op=path.slice(6);
  if(op==='club'&&method==='GET'){
   const sessions=(await q(e,'SELECT * FROM club_sessions WHERE starts_at>=? ORDER BY starts_at LIMIT 150',at-7*DAY).all()).results;
   const recordings=(await q(e,'SELECT * FROM club_recordings ORDER BY recorded_at DESC LIMIT 200').all()).results;
   return {sessions,recordings};
  }
  if(op==='club/members'&&method==='POST'){
   const offset=integer(b.offset??0,0,100000),query='%'+trim(b.query??'',150).toLowerCase()+'%';
   const members=(await q(e,`SELECT user_id,MAX(email) email FROM (SELECT user_id,email FROM sales_orders WHERE course_id='movement-club' AND paid_at IS NOT NULL UNION ALL SELECT user_id,email FROM club_manual_access) WHERE LOWER(email) LIKE ? GROUP BY user_id ORDER BY email LIMIT 16 OFFSET ?`,query,offset).all()).results;
   const more=members.length>15;members.splice(15);
   for(const m of members){m.paid=await clubAccess(e,{id:m.user_id});m.manual=await q(e,'SELECT starts_at,ends_at,revoked FROM club_manual_access WHERE user_id=?',m.user_id).first();m.access=mergeAccess(m.paid,m.manual,at)}
   return {members,more};
  }
  if(op==='club/generate'&&method==='POST'){
   const url=meetLink(b.meet_url),title=trim(b.title,140,true),slots=nextSlots(at,integer(b.weeks,1,8)),published=b.published===true?1:0;need(!published||url,'invalid_meet');
   const results=slots.length?await e.DB.batch(slots.map(start=>q(e,'INSERT OR IGNORE INTO club_sessions(id,starts_at,duration,title,meet_url,published,updated_at) VALUES(?,?,?,?,?,?,?)',crypto.randomUUID(),start,60,title,url,published,at))):[];
   const created=results.reduce((n,r)=>n+Number(r.meta?.changes||0),0);return {ok:true,created,skipped:slots.length-created};
  }
  if(op==='club/session'&&method==='POST'){
   const id=b.id?trim(b.id,60,true):crypto.randomUUID(),start=parseParis(b.start),duration=integer(b.duration,10,180),title=trim(b.title,140,true),link=meetLink(b.meet_url),pub=b.published===true?1:0,cancel=b.cancelled===true?1:0;
   need(!pub||cancel||link,'invalid_meet');need(start>at-30*DAY&&start<at+366*DAY);
   const other=await q(e,'SELECT id FROM club_sessions WHERE starts_at=? AND id<>?',start,id).first();need(!other,'club_slot_exists',409);
   await q(e,'INSERT INTO club_sessions(id,starts_at,duration,title,meet_url,published,cancelled,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET starts_at=excluded.starts_at,duration=excluded.duration,title=excluded.title,meet_url=excluded.meet_url,published=excluded.published,cancelled=excluded.cancelled,updated_at=excluded.updated_at',id,start,duration,title,link,pub,cancel,at).run();return {ok:true,id};
  }
  if(op==='club/recording'&&method==='POST'){
   const id=b.id?trim(b.id,60,true):crypto.randomUUID(),when=parseParis(b.recorded),duration=integer(b.duration,1,180),title=trim(b.title,140,true),kind=trim(b.kind,30),equipment=cleanEquipment(b.equipment),desc=trim(b.description,3000),uid=videoSource(b.provider||'stream',b.video_uid),pub=b.published===true?1:0;
   need(categories.includes(kind)&&when<=at&&when>at-366*DAY);if(pub){need(uid,'club_invalid_video');need(when+90*DAY>at,'club_recording_expired',409);if(!externalVideo(uid))await stream(e,uid)}
   await q(e,'INSERT INTO club_recordings(id,title,recorded_at,duration,kind,equipment,description,video_uid,published,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,recorded_at=excluded.recorded_at,duration=excluded.duration,kind=excluded.kind,equipment=excluded.equipment,description=excluded.description,video_uid=excluded.video_uid,published=excluded.published,updated_at=excluded.updated_at',id,title,when,duration,kind,equipment,desc,uid,pub,at).run();return {ok:true,id};
  }
  if(op==='club/grant'&&method==='POST'){
   const email=trim(b.email,254,true).toLowerCase(),days=integer(b.days,1,365);
   const users=(await a.clerk.users.getUserList({query:email,limit:20})).data;
   const u=users.find(u=>!u.banned&&!u.locked&&u.emailAddresses.some(x=>x.id===u.primaryEmailAddressId&&x.verification?.status==='verified'&&x.emailAddress.toLowerCase()===email));need(u,'club_user_not_found',404);
   await q(e,`INSERT INTO club_manual_access(user_id,email,starts_at,ends_at,updated_at,actor) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,starts_at=CASE WHEN club_manual_access.revoked=0 AND club_manual_access.ends_at>excluded.starts_at THEN club_manual_access.starts_at ELSE excluded.starts_at END,ends_at=CASE WHEN club_manual_access.revoked=0 AND club_manual_access.ends_at>excluded.starts_at THEN club_manual_access.ends_at+(excluded.ends_at-excluded.starts_at) ELSE excluded.ends_at END,revoked=0,updated_at=excluded.updated_at,actor=excluded.actor`,u.id,email,at,at+days*DAY,at,a.email).run();return {ok:true};
  }
  if(op==='club/revoke'&&method==='POST'){await q(e,'UPDATE club_manual_access SET revoked=1,updated_at=?,actor=? WHERE user_id=?',at,a.email,trim(b.user_id,150,true)).run();return {ok:true}}
  need(false,'not_found',404);
 }
 const access=await effectiveClubAccess(e,a);need(a.admin||access.state==='active','locked',403);await ensureClub(e);
 if(path==='club'&&method==='GET'){
  const sessions=(await q(e,'SELECT * FROM club_sessions WHERE published=1 AND starts_at+duration*60>? AND starts_at<? ORDER BY starts_at LIMIT 100',at,at+60*DAY).all()).results.map(r=>safeSession(r,at));
  const recordings=(await q(e,'SELECT * FROM club_recordings WHERE published=1 AND recorded_at>? AND recorded_at<=? ORDER BY recorded_at DESC LIMIT 200',at-90*DAY,at).all()).results.map(safeRecording);
  return {sessions,recordings,access};
 }
 if(path==='club/join'&&method==='POST'){
  const r=await q(e,'SELECT * FROM club_sessions WHERE id=? AND published=1',trim(b.id,60,true)).first();need(r&&!r.cancelled,'not_found',404);need(a.admin||safeSession(r,at).joinable,'club_not_started',409);need(r.meet_url,'invalid_meet',409);return {url:meetLink(r.meet_url)};
 }
 if(path==='club/play'&&method==='POST'){
  const r=await q(e,'SELECT * FROM club_recordings WHERE id=? AND published=1 AND recorded_at>? AND recorded_at<=?',trim(b.id,60,true),at-90*DAY,at).first();need(r,'not_found',404);return externalVideo(r.video_uid)||stream(e,r.video_uid,true,Math.min(r.recorded_at+90*DAY,a.admin?Infinity:access.end));
 }
 need(false,'not_found',404);
}
