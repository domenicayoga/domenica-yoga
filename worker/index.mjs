import {attendance} from './attendance.mjs';
import {studentsList,studentProfile,studentFlowExtend,studentRootProgress,studentFlowRestore,studentFlowProgress} from './students.mjs';
import {overviewData,overviewSave} from './overview.mjs';
import {pictogramList,pictogramUpload,pictogramImage} from './pictogram-upload.mjs';
import {knowledgeAdmin,knowledgeForStudent,knowledgePlay,ensureMaterials} from './knowledge-editor.mjs';
import {rootEditorMeta,ensureRootEditor,rootEditorRows,rootEditorStatement,rootEditorGoal,rootEditorArchive,rootEditorReorder} from './root-editor.mjs';
import {rootUnlockDay,rootLesson} from './root-schedule.mjs';
import {saleAnalytics} from './sales-analytics.mjs';
import {salesAdmin,salesProducts,publicCourseOffers,checkoutForStudent,checkStudentOrder,myOrders,callback,ensureRootRepurchase} from './sales.mjs';
import {effectiveClubAccess,clubApi} from './club.mjs';
import {rememberLanguage,enqueue,completeEvent,tick,emailAdmin} from './email.mjs';
import {ensureStudioTables} from './studio.mjs';
import { createClerkClient, verifyToken } from '@clerk/backend';
import { DAY, ORIGIN, epoch, access, canWatch, publicLesson, clerkIssuer, isStudioAdmin, youtubeId, youtubePlayback, videoChoice, videoLanguages } from './policy.mjs';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(data,status=200)=>Response.json(data,{status,headers});
const err=(code,status)=>Object.assign(new Error(code),{status,code});
const need=(condition,code,status=400)=>{if(!condition)throw err(code,status)};
const langOf=x=>['en','fr','ua'].includes(x)?x:'en';
const enabled=e=>e.CABINET_ENABLED==='true' && !!e.DB && !!e.CLERK_SECRET_KEY && !!e.CLERK_PUBLISHABLE_KEY;
const emailOf=u=>u.emailAddresses.find(e=>e.id===u.primaryEmailAddressId && e.verification?.status==='verified')?.emailAddress?.trim().toLowerCase();
async function authenticate(req,env){
 const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]; need(token,'login',401);
 const clerk=createClerkClient({secretKey:env.CLERK_SECRET_KEY});
 let claims; try { claims=await verifyToken(token,{secretKey:env.CLERK_SECRET_KEY,authorizedParties:[ORIGIN],issuer:clerkIssuer(env.CLERK_PUBLISHABLE_KEY)}); } catch {throw err('login',401)}
 need(claims.sub&&claims.sid&&claims.azp===ORIGIN&&claims.iss===clerkIssuer(env.CLERK_PUBLISHABLE_KEY)&&(!claims.sts||claims.sts==='active'),'login',401);
 const user=await clerk.users.getUser(claims.sub); const email=emailOf(user); need(email&&!user.banned&&!user.locked,'verify_email',403);
 return {id:claims.sub,email,clerk,admin:isStudioAdmin(user)};
}
async function enrollment(env,a){
 let e=await env.DB.prepare('SELECT * FROM enrollments WHERE user_id=?').bind(a.id).first();
 if(!e){await env.DB.prepare('UPDATE enrollments SET user_id=? WHERE email=? AND user_id IS NULL AND revoked=0').bind(a.id,a.email).run(); e=await env.DB.prepare('SELECT * FROM enrollments WHERE user_id=?').bind(a.id).first();} return e;
}
async function body(req,limit=70000){need(req.headers.get('Content-Type')?.includes('application/json'),'invalid'); const t=await req.text();need(t.length<limit,'invalid'); try{return JSON.parse(t)}catch{throw err('invalid',400)}}
async function stream(env,uid,issue=false,endsAt=null){
 need(/^[a-f0-9]{32}$/i.test(uid||''),'invalid_video'); need(env.CF_ACCOUNT_ID&&env.CF_STREAM_TOKEN,'stream_setup',503);
 const root=`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/stream/${uid}`;
 const auth={Authorization:`Bearer ${env.CF_STREAM_TOKEN}`};
 const res=await fetch(root,{headers:auth}); const info=await res.json();
 need(res.ok&&info.success&&info.result?.readyToStream&&info.result?.requireSignedURLs===true,'private_video_required',409);
 need(Array.isArray(info.result.allowedOrigins)&&info.result.allowedOrigins.length===1&&info.result.allowedOrigins[0]==='domenicayoga.com','private_video_required',409);
 const host=new URL(info.result.playback?.hls||info.result.preview).hostname; need(/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(host),'stream_setup',503);
 if(!issue)return true;
 const exp=Math.min(epoch()+3600,endsAt||Infinity); need(exp>epoch(),'locked',403);
 const result=await fetch(root+'/token',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({exp,downloadable:false})});const data=await result.json();need(result.ok&&data.success&&typeof data.result?.token==='string','stream_setup',503);
 return {url:`https://${host}/${encodeURIComponent(data.result.token)}/iframe`,expires:exp};
}
function localizedIds(b){return ['video_uid_en','video_uid_fr','bonus_video_uid_en','bonus_video_uid_fr'].map(k=>{const raw=String(b[k]||'').trim(),id=youtubeId(raw);need(!raw||id,'invalid_video');return id;});}
async function validateLesson(env,b,publish){
 const id=Number(b.id),duration=Number(b.duration);need(Number.isInteger(id)&&id>=1&&id<=40&&Number.isInteger(duration)&&duration>=1&&duration<=180,'invalid');const day=rootUnlockDay(id);
 const raw=String(b.video_uid||'').trim();const uid=youtubeId(raw)||raw;if(uid&&!youtubeId(raw)){need(/^[a-f0-9]{32}$/i.test(uid),'invalid_video');if(publish)await stream(env,uid);}const fields=['title_en','title_fr','title_ua','text_en','text_fr','text_ua'].map(k=>String(b[k]||'').trim());need(fields.every((x,i)=>x.length<=(i<3?140:4000)),'invalid');
 const extra=['equipment_ua','equipment_en','equipment_fr','bonus_ua','bonus_en','bonus_fr'].map(k=>String(b[k]||'').trim());need(extra.every((x,i)=>x.length<=(i<3?400:4000)),'invalid');const bonusRaw=String(b.bonus_video_uid||'').trim(),bonusUid=youtubeId(bonusRaw);need(!bonusRaw||bonusUid,'invalid_video');

 const localized=localizedIds(b); return {id,day,duration,uid,fields,extra,bonusUid,localized};
}
async function api(req,env,url){
 const path=url.pathname.replace(/\/$/,'');
 need(url.origin===ORIGIN,'invalid_origin',403);
 if(path==='/api/cabinet/sales/catalog'&&req.method==='GET')return json(enabled(env)?await publicCourseOffers(env,langOf(url.searchParams.get('lang'))):{products:[]});
 if(path==='/api/cabinet/config'&&req.method==='GET')return json({enabled:!!enabled(env),...(enabled(env)?{key:env.CLERK_PUBLISHABLE_KEY,issuer:clerkIssuer(env.CLERK_PUBLISHABLE_KEY)}:{})});
 if(/^\/api\/cabinet\/sales\/return\/(ua|en|fr)$/.test(path)&&['GET','POST'].includes(req.method))return Response.redirect(ORIGIN+'/'+path.split('/').pop()+'/account/',303);
 if(path==='/api/cabinet/sales/callback')return json(await callback(env,req));
 need(enabled(env),'setup',503);
 const pictogramAsset=path.match(/^\/api\/cabinet\/pictograms\/([a-f0-9]{32})\.png$/);
 if(pictogramAsset&&req.method==='GET')return pictogramImage(env.DB,pictogramAsset[1]);
 if(req.method!=='GET')need(req.headers.get('Origin')===ORIGIN,'invalid_origin',403);
 const a=await authenticate(req,env); const now=epoch(); const lang=langOf(url.searchParams.get('lang'));
 if(path==='/api/cabinet/me'&&req.method==='GET'){
 if(!a.admin)await rememberLanguage(env,a.email,lang).catch(()=>{}); const e=await enrollment(env,a); const active=access(e,now); const state=!e?'none':e.revoked?'revoked':now<e.starts_at?'upcoming':now>=e.ends_at?'expired':'active';
 const {results:lessons}=active||a.admin?await env.DB.prepare('SELECT * FROM lessons ORDER BY id').all():{results:[]};
 const {results:progress}=active?await env.DB.prepare('SELECT lesson_id FROM progress WHERE user_id=?').bind(a.id).all():{results:[]};
 const materials=active||a.admin?(await env.DB.prepare('SELECT * FROM course_materials WHERE published=1 ORDER BY section,sort_order,id').all()).results:[];
 const prepDone=active?(await env.DB.prepare('SELECT material_id FROM prep_progress WHERE user_id=?').bind(a.id).all()).results.map(x=>x.material_id):[];
 const safeMaterials=materials.map(m=>({id:m.id,section:m.section,title:m['title_'+lang]||m.title_ua||m.title_en||m.title_fr,text:m['text_'+lang]||m.text_ua||m.text_en||m.text_fr,hasVideo:!!videoChoice(m,lang).uid,videoLanguages:videoLanguages(m),videoLanguage:videoChoice(m,lang).language,completed:prepDone.includes(m.id),pictogram:m.pictogram||'',...(knowledgeForStudent(m,lang)?{knowledge:knowledgeForStudent(m,lang)}:{})}));
 const rootMetadata=new Map((lessons.length?await rootEditorRows(env.DB):[]).map(r=>[r.lesson_id,r]));const club=await effectiveClubAccess(env,a);const done=new Set(progress.map(x=>x.lesson_id));return json({club,materials:safeMaterials,admin:a.admin,email:a.email,state,start:e?.starts_at??null,end:e?.ends_at??null,lessons:lessons.filter(l=>!rootMetadata.get(l.id)?.root_archived).map(l=>{const safe=publicLesson(rootLesson(l),e,now,done,lang,a.admin&&!active);safe.order=rootMetadata.get(l.id)?.root_order??l.id;return safe.available?{...safe,goal:rootEditorGoal(rootMetadata.get(l.id),lang),pictogram:rootMetadata.get(l.id)?.pictogram||''}:safe}),completed:done.size});
 }
 const lessonMatch=path.match(/^\/api\/cabinet\/lesson\/(\d+)\/(play|complete|bonus)$/);
 if(lessonMatch&&req.method==='POST'){
 const id=Number(lessonMatch[1]);need(id>=1&&id<=40,'not_found',404);const storedLesson=await env.DB.prepare('SELECT * FROM lessons WHERE id=?').bind(id).first();need(storedLesson&&!(await rootEditorRows(env.DB)).find(r=>r.lesson_id===id)?.root_archived,'not_found',404);const l=rootLesson(storedLesson);const e=await enrollment(env,a);
 if(lessonMatch[2]==='bonus'){need(a.admin||canWatch(e,l,now),'locked',403);const chosen=videoChoice(l,lang,"bonus_video_uid");const playback=youtubePlayback(chosen.uid);need(playback,'unpublished',409);return json({...playback,language:chosen.language});}
 if(lessonMatch[2]==='play'){need(a.admin||canWatch(e,l,now),'locked',403);const chosen=videoChoice(l,lang);need(chosen.uid,'unpublished',409);return json({...((youtubePlayback(chosen.uid)) || await stream(env,chosen.uid,true,a.admin?null:e.ends_at)),language:chosen.language});}
 need(canWatch(e,l,now),'locked',403);await env.DB.prepare('INSERT INTO progress(user_id,lesson_id,completed_at) VALUES(?,?,?) ON CONFLICT(user_id,lesson_id) DO UPDATE SET completed_at=excluded.completed_at').bind(a.id,id,now).run();if(env.EMAIL_AUTOMATION_ENABLED==='true')await completeEvent(env,e).catch(()=>console.error('Email completion enqueue failed'));return json({ok:true});
 }
 const materialMatch=path.match(/^\/api\/cabinet\/material\/(\d+)\/(play|complete)$/);
 if(materialMatch&&req.method==='POST'){
 const e=await enrollment(env,a);need(access(e,now)||a.admin,'locked',403);const m=await env.DB.prepare('SELECT * FROM course_materials WHERE id=? AND published=1').bind(Number(materialMatch[1])).first();need(m,'not_found',404);
 if(materialMatch[2]==='play'){const chosen=videoChoice(m,lang);const playback=youtubePlayback(chosen.uid);need(playback,'unpublished',409);return json({...playback,language:chosen.language});}
 need(access(e,now)&&m.section==='prep','locked',403);const b=await body(req);if(b.completed===false){await env.DB.prepare('DELETE FROM prep_progress WHERE user_id=? AND material_id=?').bind(a.id,m.id).run()}else{await env.DB.prepare('INSERT INTO prep_progress(user_id,material_id,completed_at) VALUES(?,?,?) ON CONFLICT(user_id,material_id) DO UPDATE SET completed_at=excluded.completed_at').bind(a.id,m.id,now).run()}return json({ok:true});
 }
 const knowledgeMatch=path.match(/^\/api\/cabinet\/knowledge\/(\d+)\/play$/);
 if(knowledgeMatch&&req.method==='POST'){
  const e=await enrollment(env,a);need(access(e,now)||a.admin,'locked',403);
  const material=await env.DB.prepare("SELECT * FROM course_materials WHERE id=? AND section IN ('prep','library') AND published=1").bind(Number(knowledgeMatch[1])).first();need(material,'not_found',404);
  const b=await body(req,4000);return json(await knowledgePlay(env,material,lang,b.index,stream,a.admin?null:e.ends_at));
 }
 if(path.startsWith('/api/cabinet/admin/'))need(a.admin,'forbidden',403);
 if(path==='/api/cabinet/admin/life-attendance'&&req.method==='POST')return json(await attendance(env,a,await body(req,2000)));
 if(path==='/api/cabinet/admin/students'&&req.method==='GET')return json(await studentsList(env,a));
 if(path==='/api/cabinet/admin/students/profile'&&req.method==='POST')return json(await studentProfile(env,a,await body(req,12000)));
 if(path==='/api/cabinet/admin/students/flow-extend'&&req.method==='POST')return json(await studentFlowExtend(env,a,await body(req)));
 if(path==='/api/cabinet/admin/students/root-progress'&&req.method==='POST')return json(await studentRootProgress(env,a,await body(req)));
 if(path==='/api/cabinet/admin/students/flow-restore'&&req.method==='POST')return json(await studentFlowRestore(env,a,await body(req)));
 if(path==='/api/cabinet/admin/students/flow-progress'&&req.method==='POST')return json(await studentFlowProgress(env,a,await body(req)));
 if(path==='/api/cabinet/admin/overview/data'&&req.method==='GET')return json(await overviewData(env.DB));
 if(path==='/api/cabinet/admin/overview/inputs'&&req.method==='POST')return json(await overviewSave(env.DB,await body(req,400000)));
 if(path==='/api/cabinet/admin/pictograms'&&req.method==='GET')return json(await pictogramList(env.DB));
 if(path==='/api/cabinet/admin/pictograms'&&req.method==='POST')return json(await pictogramUpload(env.DB,await body(req,190000)));
 const materialAdmin=path.match(/^\/api\/cabinet\/admin\/(knowledge|preparation)(?:\/(.*))?$/);
 if(materialAdmin)return json(await knowledgeAdmin(env,materialAdmin[2]||'',req.method,req.method==='POST'?await body(req,150000):{},stream,materialAdmin[1]==='preparation'?'prep':'library'));

 if(/^\/api\/cabinet\/(admin\/)?club(?:\/|$)/.test(path)&&['GET','POST'].includes(req.method))return json(await clubApi(env,a,path.slice('/api/cabinet/'.length),req.method,req.method==='POST'?await body(req):{},stream));
 if(path==='/api/cabinet/admin/sales'&&req.method==='GET'||['/api/cabinet/admin/sales/save','/api/cabinet/admin/sales/review','/api/cabinet/admin/sales/refund','/api/cabinet/admin/sales/refund/check'].includes(path)&&req.method==='POST')return json(await salesAdmin(env,path,req.method,req.method==='POST'?await body(req):{},a.email));
 if(path==='/api/cabinet/sales/products'&&req.method==='GET')return json(await salesProducts(env,a,lang));
 if(path==='/api/cabinet/sales/orders'&&req.method==='GET')return json(await myOrders(env,a));
 if(path==='/api/cabinet/sales/analytics'&&req.method==='POST'){try{return json(await saleAnalytics(env,a,await body(req,4000)))}catch{return json({state:'unconfirmed'})}}
 if(path==='/api/cabinet/sales/checkout'&&req.method==='POST')return json(await checkoutForStudent(env,a,await body(req),lang));
 if(path==='/api/cabinet/sales/orders/check'&&req.method==='POST')return json(await checkStudentOrder(env,a,await body(req)));
 if(['/api/cabinet/admin/email','/api/cabinet/admin/email/save','/api/cabinet/admin/email/test'].includes(path)&&['GET','POST'].includes(req.method))return json(await emailAdmin(env,path,req.method,req.method==='POST'?await body(req):{},a.email));
 if(path==='/api/cabinet/admin/root-editor'&&req.method==='GET'){
 await ensureRootEditor(env.DB);return json({meta:await rootEditorRows(env.DB)});}
 if(path==='/api/cabinet/admin/root-editor/delete'&&req.method==='POST'){const {id}=await body(req);need(Number.isInteger(id)&&id>=1&&id<=40,'invalid');need(await rootEditorArchive(env.DB,id),'not_found',404);return json({ok:true});}
 if(path==='/api/cabinet/admin/root-editor/reorder'&&req.method==='POST'){const {week,ids}=await body(req);need(Number.isInteger(week)&&week>=1&&week<=8,'invalid');need(await rootEditorReorder(env.DB,week,ids),'drafts_changed',409);return json({ok:true});}
 if(path==='/api/cabinet/admin/lesson/preview'&&req.method==='POST'){
 const b=await body(req,4000),code=b.language;need(['ua','en','fr'].includes(code),'invalid');
 const raw=String(b.value||'').trim();need(raw.length<=1000,'invalid_video');
 const uid=youtubeId(raw);if(uid)return json(youtubePlayback(uid));
 need(code==='ua'&&/^[a-f0-9]{32}$/i.test(raw),'invalid_video');return json(await stream(env,raw,true));}
 if(path==='/api/cabinet/admin/drafts'&&req.method==='GET'){
  await ensureStudioTables(env.DB);await ensureRootEditor(env.DB);const lessonDrafts=(await env.DB.prepare('SELECT d.payload FROM studio_lesson_drafts d LEFT JOIN root_lesson_editor_meta m ON m.lesson_id=d.lesson_id WHERE COALESCE(m.root_archived,0)=0 ORDER BY d.lesson_id').all()).results.map(r=>JSON.parse(r.payload));return json({lessonDrafts});}
 if(path==='/api/cabinet/admin/materials'&&req.method==='GET'){return json({materials:(await env.DB.prepare('SELECT * FROM course_materials ORDER BY section,sort_order,id').all()).results});}
 if(path==='/api/cabinet/admin/publish-section'&&req.method==='POST'){
 const b=await body(req);const section=b.section;need(['prep','library','lessons'].includes(section)&&Array.isArray(b.ids)&&b.ids.length>0&&b.ids.length<=200&&b.ids.every(id=>Number.isSafeInteger(id)&&id>0),'invalid');
 const ids=[...new Set(b.ids)].sort((a,b)=>a-b);need(ids.length===b.ids.length,'invalid');
 const same=rows=>JSON.stringify(rows.map(r=>r.id).sort((a,b)=>a-b))===JSON.stringify(ids);
 if(section!=='lessons'){
  await ensureMaterials(env.DB);const {results}=await env.DB.prepare('SELECT id FROM course_materials WHERE section=? AND published=0 AND root_archived=0').bind(section).all();need(same(results),'drafts_changed',409);
 const result=await env.DB.prepare('UPDATE course_materials SET published=1 WHERE section=? AND published=0 AND root_archived=0 AND id IN (SELECT value FROM json_each(?))').bind(section,JSON.stringify(ids)).run();return json({count:result.meta.changes});}
 await ensureRootEditor(env.DB);const {results}=await env.DB.prepare('SELECT d.lesson_id AS id,d.payload FROM studio_lesson_drafts d LEFT JOIN root_lesson_editor_meta m ON m.lesson_id=d.lesson_id WHERE COALESCE(m.root_archived,0)=0 ORDER BY d.lesson_id').all();need(same(results)&&ids.length<=40,'drafts_changed',409);
 const live=(await env.DB.prepare('SELECT * FROM lessons ORDER BY id').all()).results;const stm=[];const snapshots=[],metaStm=[];await ensureRootEditor(env.DB);
 for(const row of results){const draft=JSON.parse(row.payload);need(draft.id===row.id,'invalid');const old=live.find(l=>l.id===row.id);need(old,'invalid');
 // Bulk publication must never silently erase an existing video.
 if(!draft.video_uid&&old.video_uid)draft.video_uid=old.video_uid;if(!draft.bonus_video_uid&&old.bonus_video_uid)draft.bonus_video_uid=old.bonus_video_uid;
 for(const k of ['video_uid_en','video_uid_fr','bonus_video_uid_en','bonus_video_uid_fr'])if(!draft[k]&&old[k])draft[k]=old[k];const {id,day,duration,uid,fields,extra,bonusUid,localized}=await validateLesson(env,draft,true);
 stm.push(env.DB.prepare('UPDATE lessons SET unlock_day=?,duration=?,video_uid=?,title_en=?,title_fr=?,title_ua=?,text_en=?,text_fr=?,text_ua=?,equipment_ua=?,equipment_en=?,equipment_fr=?,bonus_ua=?,bonus_en=?,bonus_fr=?,bonus_video_uid=?,video_uid_en=?,video_uid_fr=?,bonus_video_uid_en=?,bonus_video_uid_fr=? WHERE id=? AND EXISTS (SELECT 1 FROM studio_lesson_drafts WHERE lesson_id=? AND payload=?)').bind(day,duration,uid||null,...fields,...extra,bonusUid,...localized,id,id,row.payload));snapshots.push({id,payload:row.payload});const meta=rootEditorStatement(env.DB,id,rootEditorMeta(draft),row.payload);if(meta)metaStm.push(meta);}
 const updateCount=stm.length;stm.push(...metaStm);for(let i=0;i<snapshots.length;i+=5)stm.push(env.DB.prepare("DELETE FROM studio_lesson_drafts WHERE EXISTS (SELECT 1 FROM json_each(?) j WHERE json_extract(j.value,'$.id')=lesson_id AND json_extract(j.value,'$.payload')=payload)").bind(JSON.stringify(snapshots.slice(i,i+5))));
 const outcome=await env.DB.batch(stm);return json({count:outcome.slice(0,updateCount).reduce((n,r)=>n+(r.meta.changes||0),0)});
 }
 if(path==='/api/cabinet/admin/material'&&req.method==='POST'){
 const b=await body(req),id=Number(b.id),section=b.section,order=Number(b.sort_order);need(['prep','library'].includes(section)&&Number.isInteger(order)&&order>=0&&order<=9999,'invalid');
 const fields=['title_ua','title_en','title_fr','text_ua','text_en','text_fr'].map(k=>String(b[k]||'').trim());need(fields.some((x,i)=>i<3&&x)&&fields.every((x,i)=>x.length<=(i<3?140:7000)),'invalid');
 const raw=String(b.video_uid||'').trim(),uid=youtubeId(raw);need(!raw||uid,'invalid_video');const localized=localizedIds(b).slice(0,2);const published=b.published===true||b.published==='1'?1:0;
 if(id){await ensureMaterials(env.DB);need(Number.isInteger(id)&&id>0,'invalid');need(await env.DB.prepare('SELECT id FROM course_materials WHERE id=? AND root_archived=0').bind(id).first(),'not_found',404);await env.DB.prepare('UPDATE course_materials SET section=?,sort_order=?,title_ua=?,title_en=?,title_fr=?,text_ua=?,text_en=?,text_fr=?,video_uid=?,video_uid_en=?,video_uid_fr=?,published=? WHERE id=?').bind(section,order,...fields,uid,...localized,published,id).run()}else{await env.DB.prepare('INSERT INTO course_materials(section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,video_uid,video_uid_en,video_uid_fr,published) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(section,order,...fields,uid,...localized,published).run()}return json({ok:true});
 }

 if(path==='/api/cabinet/admin/overview'&&req.method==='GET'){
 const {results:lessons}=await env.DB.prepare('SELECT * FROM lessons ORDER BY id').all();const {results:students}=await env.DB.prepare('SELECT email,starts_at,ends_at,revoked FROM enrollments ORDER BY created_at DESC LIMIT 200').all();const counts=await env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN revoked=0 AND starts_at<=? AND ends_at>? THEN 1 ELSE 0 END),0) AS active FROM enrollments').bind(now,now).first();return json({lessons:lessons.map(rootLesson),students,counts});}
 if(path==='/api/cabinet/admin/clients'&&req.method==='GET'){
 const query=(url.searchParams.get('query')||'').trim().slice(0,200);const offset=Number(url.searchParams.get('offset')||0);need(Number.isSafeInteger(offset)&&offset>=0,'invalid');
 const limit=20;const page=await a.clerk.users.getUserList({limit,offset,...(query?{query}:{})});
 const clients=await Promise.all(page.data.map(async u=>{const email=emailOf(u)||null;const e=await env.DB.prepare('SELECT email,starts_at,ends_at,revoked,user_id FROM enrollments WHERE user_id=? OR (user_id IS NULL AND email=?) ORDER BY CASE WHEN user_id=? THEN 0 ELSE 1 END LIMIT 1').bind(u.id,email||'',u.id).first();return {id:u.id,email,name:[u.firstName,u.lastName].filter(Boolean).join(' '),eligible:!!email&&!u.banned&&!u.locked,enrollment:e?{email:e.email,starts_at:e.starts_at,ends_at:e.ends_at,revoked:e.revoked}:null};}));
 return json({clients,total:page.totalCount,offset,limit});}
 if(path==='/api/cabinet/admin/grant'&&req.method==='POST'){
 const b=await body(req);const email=String(b.email||'').trim().toLowerCase();need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=254,'invalid');const start=Number(b.start);const days=Number(b.days);need(Number.isInteger(start)&&Math.abs(start-now)<365*DAY&&Number.isInteger(days)&&days>=56&&days<=365,'invalid');
 let userId=null;if(b.user_id){const u=await a.clerk.users.getUser(String(b.user_id));need(emailOf(u)===email&&!u.banned&&!u.locked,'invalid');userId=u.id;}
 const existing=await env.DB.prepare('SELECT * FROM enrollments WHERE email=? OR user_id=?').bind(email,userId).first();need(!existing,'already_enrolled',409);
 await env.DB.prepare('INSERT INTO enrollments(email,user_id,starts_at,ends_at,created_at) VALUES(?,?,?,?,?)').bind(email,userId,start,start+days*DAY,now).run();if(env.EMAIL_AUTOMATION_ENABLED==='true')await enqueue(env,{email,starts_at:start,ends_at:start+days*DAY,created_at:now},'welcome').catch(()=>console.error('Email grant enqueue failed'));return json({ok:true});}
 if(path==='/api/cabinet/admin/edit-access'&&req.method==='POST'){
 const b=await body(req);const email=String(b.email||'').trim().toLowerCase();const start=b.start,end=b.end;
 need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=254&&Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>0&&end>start&&end<=253402300799,'invalid');
 await ensureRootRepurchase(env);const [result]=await env.DB.batch([env.DB.prepare('UPDATE enrollments SET starts_at=?,ends_at=? WHERE email=? AND starts_at=? AND ends_at=?').bind(start,end,email,b.previous_start,b.previous_end),env.DB.prepare('DELETE FROM sales_grant_guards WHERE email=?').bind(email),env.DB.prepare('UPDATE sales_refund_decisions SET reopen_allowed=0 WHERE email=?').bind(email),env.DB.prepare('UPDATE sales_root_repurchase SET valid=0 WHERE email=?').bind(email)]);
 need(result.meta?.changes===1,'access_changed',409);if(env.EMAIL_AUTOMATION_ENABLED==='true'&&end>b.previous_end)await enqueue(env,await env.DB.prepare('SELECT * FROM enrollments WHERE email=?').bind(email).first(),'extended').catch(()=>console.error('Email extension enqueue failed'));return json({ok:true});}
 if(path==='/api/cabinet/admin/revoke'&&req.method==='POST'){
 const b=await body(req);const email=String(b.email||'').trim().toLowerCase();await ensureRootRepurchase(env);await env.DB.batch([env.DB.prepare('UPDATE enrollments SET revoked=? WHERE email=?').bind(b.revoked===false?0:1,email),env.DB.prepare('DELETE FROM sales_grant_guards WHERE email=?').bind(email),env.DB.prepare('UPDATE sales_refund_decisions SET reopen_allowed=0 WHERE email=?').bind(email),env.DB.prepare('UPDATE sales_root_repurchase SET valid=0 WHERE email=?').bind(email)]);return json({ok:true});}
 if(path==='/api/cabinet/admin/invite'&&req.method==='POST'){
 const b=await body(req);const email=String(b.email||'').trim().toLowerCase();const e=await env.DB.prepare('SELECT email FROM enrollments WHERE email=? AND revoked=0').bind(email).first();need(e,'invalid');
 try{await a.clerk.invitations.createInvitation({emailAddress:email,notify:true});}catch{throw err('invite_failed',409)}return json({ok:true});}
 if(['/api/cabinet/admin/lesson','/api/cabinet/admin/lesson-draft'].includes(path)&&req.method==='POST'){
 const b=await body(req);const {id,day,duration,uid,fields,extra,bonusUid,localized}=await validateLesson(env,b,path.endsWith('/lesson'));const meta=rootEditorMeta(b);need(await env.DB.prepare('SELECT id FROM lessons WHERE id=?').bind(id).first()&&!(await rootEditorRows(env.DB)).find(r=>r.lesson_id===id)?.root_archived,'not_found',404);
 await ensureStudioTables(env.DB);
 if(path.endsWith('/lesson-draft')){const draft={id,unlock_day:day,duration,video_uid:uid||'',bonus_video_uid:bonusUid||'',...meta};['video_uid_en','video_uid_fr','bonus_video_uid_en','bonus_video_uid_fr'].forEach((k,i)=>draft[k]=localized[i]||'');['title_en','title_fr','title_ua','text_en','text_fr','text_ua','equipment_ua','equipment_en','equipment_fr','bonus_ua','bonus_en','bonus_fr'].forEach((k,i)=>draft[k]=[...fields,...extra][i]);await env.DB.prepare('INSERT INTO studio_lesson_drafts(lesson_id,payload) VALUES(?,?) ON CONFLICT(lesson_id) DO UPDATE SET payload=excluded.payload').bind(id,JSON.stringify(draft)).run();return json({ok:true});}
 await ensureRootEditor(env.DB);const metaStmt=rootEditorStatement(env.DB,id,meta);
 await env.DB.batch([env.DB.prepare('UPDATE lessons SET unlock_day=?,duration=?,video_uid=?,title_en=?,title_fr=?,title_ua=?,text_en=?,text_fr=?,text_ua=?,equipment_ua=?,equipment_en=?,equipment_fr=?,bonus_ua=?,bonus_en=?,bonus_fr=?,bonus_video_uid=?,video_uid_en=?,video_uid_fr=?,bonus_video_uid_en=?,bonus_video_uid_fr=? WHERE id=?').bind(day,duration,uid||null,...fields,...extra,bonusUid,...localized,id),...(metaStmt?[metaStmt]:[]),env.DB.prepare('DELETE FROM studio_lesson_drafts WHERE lesson_id=?').bind(id)]);return json({ok:true});}
 throw err('not_found',404);
}
export default {async scheduled(controller,env,ctx){ctx.waitUntil(tick(env));},async fetch(req,env){const url=new URL(req.url); if(url.pathname.startsWith('/api/cabinet/')){try{return await api(req,env,url)}catch(e){if(!e.status)console.error('Cabinet API internal failure',e.name);return json({error:e.code||'server'},e.status||500)}}return env.ASSETS.fetch(req)}};
