import {pictogramValue,ensurePictogram} from './pictogram.mjs';
import {youtubeId,youtubePlayback} from './policy.mjs';
const LANGS=['ua','en','fr'];
const fail=(code='invalid',status=400)=>{throw Object.assign(Error(code),{code,status})};
const need=(v,code,status)=>{if(!v)fail(code,status)};
const text=(v,max)=>{need(typeof v==='string'&&v.length<=max);return v};
function imageUrl(v){
 if(/^\/assets\/[a-zA-Z0-9_./%\-]+$/.test(v)&&!v.includes('..')&&!v.includes('%'))return v;
 try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}
 fail('invalid_image');
}
function videoSpec(v){
 const yt=youtubeId(v);if(yt)return {type:'youtube',id:yt};
 if(/^[a-f0-9]{32}$/i.test(v))return {type:'stream',id:v};
 try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname)){const m=u.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);if(m){const hash=m[2]||u.searchParams.get('h');return {type:'vimeo',id:m[1],hash:hash&&/^[a-zA-Z0-9]+$/.test(hash)?hash:null}}}}catch{}
 fail('invalid_video');
}
function normalized(raw){
 need(raw&&typeof raw==='object'&&!Array.isArray(raw));
 const result={};
 for(const c of LANGS){const list=raw[c];need(Array.isArray(list)&&list.length<=30);result[c]=list.map(b=>{
  need(b&&['text','image','video'].includes(b.kind));
  if(b.kind==='text')return {kind:'text',text:text(b.text,7000)};
  const url=text(b.url,1500).trim();need(url.length>0,b.kind==='video'?'invalid_video':'invalid_image');
  if(b.kind==='image')return {kind:'image',url:imageUrl(url),alt:text(b.alt||'',300)};
  videoSpec(url);return {kind:'video',url};
 })}
 return result;
}
function saved(row){if(!row?.knowledge_blocks)return null;try{return JSON.parse(row.knowledge_blocks)}catch{return null}}
export function knowledgeForStudent(row,lang){
 if(!['library','prep'].includes(row.section))return null;
 const data=saved(row);if(!data)return null;
 const code=LANGS.includes(lang)?lang:'ua';
 const chosen=data[code]?.length?code:LANGS.find(c=>data[c]?.length)||code;
 return {language:chosen,blocks:(data[chosen]||[]).map((b,index)=>b.kind==='video'?{kind:'video',index}:b)};
}
export async function ensureMaterials(db){
 for(const [name,type] of [['knowledge_blocks','TEXT'],['root_archived','INTEGER NOT NULL DEFAULT 0']]){
  const cols=(await db.prepare('PRAGMA table_info(course_materials)').all()).results;
  if(!cols.some(c=>c.name===name)){try{await db.prepare('ALTER TABLE course_materials ADD COLUMN '+name+' '+type).run()}catch(e){const fresh=(await db.prepare('PRAGMA table_info(course_materials)').all()).results;if(!fresh.some(c=>c.name===name))throw e}}
 }
}
async function playback(value,stream,env,end=null){
 const s=videoSpec(value);
 if(s.type==='youtube')return youtubePlayback(s.id);
 if(s.type==='stream')return stream(env,s.id,true,end);
 return {url:'https://player.vimeo.com/video/'+s.id+(s.hash?'?h='+encodeURIComponent(s.hash):''),provider:'vimeo'};
}
export async function knowledgePlay(env,material,lang,index,stream,end){
 const data=knowledgeForStudent(material,lang);need(data&&Number.isInteger(index),'not_found',404);
 const block=saved(material)?.[data.language]?.[index];need(block?.kind==='video','not_found',404);
 return playback(block.url,stream,env,end);
}
export async function knowledgeAdmin(env,path,method,b,stream,section="library"){
 need(["prep","library"].includes(section));
 const db=env.DB;
 if(path==='preview'&&method==='POST')return playback(text(b.url,1500),stream,env);
 await ensureMaterials(db);await ensurePictogram(db,'course_materials');
 if(path===''&&method==='GET')return {materials:(await db.prepare("SELECT * FROM course_materials WHERE section=? AND root_archived=0 ORDER BY sort_order,id").bind(section).all()).results};
 if(path==='reorder'&&method==='POST'){
  const existing=(await db.prepare("SELECT id FROM course_materials WHERE section=? AND root_archived=0").bind(section).all()).results.map(r=>r.id).sort((a,b)=>a-b);
  need(Array.isArray(b.ids)&&b.ids.length===existing.length&&JSON.stringify([...b.ids].sort((a,b)=>a-b))===JSON.stringify(existing),'drafts_changed',409);
  await db.batch(b.ids.map((id,i)=>db.prepare("UPDATE course_materials SET sort_order=? WHERE id=? AND section=? AND root_archived=0").bind(i+1,id,section)));return {ok:true};
 }
 if(path==='delete'&&method==='POST'){
  const id=Number(b.id);need(Number.isSafeInteger(id)&&id>0);
  const r=await db.prepare('UPDATE course_materials SET root_archived=1,published=0 WHERE id=? AND section=? AND root_archived=0').bind(id,section).run();need(r.meta.changes===1,'not_found',404);return {ok:true};
 }
 if(path==='save'&&method==='POST'){
  const id=Number(b.id),blocks=normalized(b.blocks),titles=LANGS.map(c=>text(b.titles?.[c]??'',140).trim());
  need(titles.some(Boolean)&&Number.isSafeInteger(id)&&id>=0&&typeof b.published==='boolean');
  const legacy=LANGS.map(c=>blocks[c].filter(x=>x.kind==='text').map(x=>x.text).join('\n\n').slice(0,7000));
  const videos=LANGS.map(c=>{const v=blocks[c].find(x=>x.kind==='video');return v?youtubeId(v.url)||null:null});
  const payload=JSON.stringify(blocks);need(payload.length<=85000);
  const mark=Object.hasOwn(b,'pictogram')?pictogramValue(b.pictogram):id?(await db.prepare("SELECT pictogram FROM course_materials WHERE id=? AND section=? AND root_archived=0").bind(id,section).first())?.pictogram||'':'';
  const fields=[...titles,...legacy,...videos,b.published?1:0,payload,mark];
  if(id){
   const r=await db.prepare("UPDATE course_materials SET title_ua=?,title_en=?,title_fr=?,text_ua=?,text_en=?,text_fr=?,video_uid=?,video_uid_en=?,video_uid_fr=?,published=?,knowledge_blocks=?,pictogram=? WHERE id=? AND section=? AND root_archived=0").bind(...fields,id,section).run();
   need(r.meta.changes===1,'not_found',404);return {id};
  }
  const r=await db.prepare("INSERT INTO course_materials(section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,video_uid,video_uid_en,video_uid_fr,published,knowledge_blocks,pictogram) VALUES(?,(SELECT COALESCE(MAX(sort_order),0)+1 FROM course_materials WHERE section=? AND root_archived=0),?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id").bind(section,section,...fields).first();
  return {id:r.id};
 }
 fail('not_found',404);
}
