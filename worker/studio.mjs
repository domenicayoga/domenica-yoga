// Admin-only source archive and editable lesson drafts. No student route reads these tables.
import {youtubeId} from './policy.mjs';
export const lessonFields=['title_en','title_fr','title_ua','text_en','text_fr','text_ua','equipment_ua','equipment_en','equipment_fr','bonus_ua','bonus_en','bonus_fr'];
export function cleanSource(s){return String(s||'').replace(/\[([^\]]*)\]\(https?:\/\/[^)]+\)/gi,(_,label)=>/^https?:\/\//i.test(label)?'':label).replace(/https?:\/\/[^\s<>]+/gi,'').replace(/^# .+\n+/,'').replace(/^#{1,6}\s+/gm,'').replace(/\*\*/g,'').trim();}
export function normalizeImport(data){
 if(!data||!['lessons','library','bonus'].every(k=>Array.isArray(data[k]))||data.lessons.length!==32||data.library.length!==12||data.bonus.length!==5)throw Error('invalid');
 const seen=new Set();const out=[];
 for(const kind of ['lessons','library','bonus'])for(const [i,row] of data[kind].entries()){
  const id=kind==='lessons'?Number(row.id):i+1, title=String(row.title_ua||row.title||'').trim(), original=String(row.original_markdown||'');
  if(!Number.isInteger(id)||id<1||id>(kind==='lessons'?32:data[kind].length)||!title||title.length>140||!original||original.length>20000||seen.has(kind+':'+id))throw Error('invalid');
  seen.add(kind+':'+id);out.push({key:kind+':'+id,kind,id,title,original,video_links:Array.isArray(row.video_links)?row.video_links.filter(v=>typeof v==='string'&&youtubeId(v)).slice(0,20):[],equipment:String(row.equipment_ua||'').slice(0,400)});
 }return out;
}
export function makeLessonDraft(row,source){const d={id:row.id,unlock_day:row.unlock_day,duration:row.duration,video_uid:row.video_uid||'',bonus_video_uid:row.bonus_video_uid||''};for(const k of lessonFields)d[k]=row[k]||'';d.title_ua ||= source.title;d.text_ua ||= cleanSource(source.original);d.equipment_ua ||= source.equipment;return d;}
export async function ensureStudioTables(db){await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS studio_source_drafts (source_key TEXT PRIMARY KEY, payload TEXT NOT NULL)'),db.prepare('CREATE TABLE IF NOT EXISTS studio_lesson_drafts (lesson_id INTEGER PRIMARY KEY, payload TEXT NOT NULL)')]);}
export async function importStudio(db,data){const records=normalizeImport(data);await ensureStudioTables(db);const done=await db.prepare("SELECT source_key FROM studio_source_drafts WHERE source_key='manifest'").first();if(done)return {already:true,count:49};
 const rows=(await db.prepare('SELECT * FROM lessons ORDER BY id').all()).results;const byId=new Map(rows.map(r=>[r.id,r]));const guard="NOT EXISTS (SELECT 1 FROM studio_source_drafts WHERE source_key='manifest')";const stm=[];
 // Group rows so the free D1 plan does not need one query per record. D1 permits at most 5 compound SELECT terms and 100 bound values per statement.
 const insertRows=(table,columns,rows)=>{const max=Math.min(5,Math.floor(100/columns.length));for(let i=0;i<rows.length;i+=max){const chunk=rows.slice(i,i+max);const selects=chunk.map(()=>`SELECT ${columns.map(()=>'?').join(',')} WHERE ${guard}`).join(' UNION ALL ');stm.push(db.prepare(`INSERT OR IGNORE INTO ${table}(${columns.join(',')}) ${selects}`).bind(...chunk.flat()));}};
 insertRows('studio_source_drafts',['source_key','payload'],records.map(r=>[r.key,JSON.stringify(r)]));
 const drafts=records.filter(r=>r.kind==='lessons').map(r=>{const row=byId.get(r.id);if(!row)throw Error('invalid');return [r.id,JSON.stringify(makeLessonDraft(row,r))]});
 insertRows('studio_lesson_drafts',['lesson_id','payload'],drafts);
 for(const r of records.filter(r=>r.kind==='library'&&r.id>1))stm.push(db.prepare(`UPDATE course_materials SET text_ua=? WHERE id=? AND section='library' AND title_ua=? AND published=0 AND text_ua='' AND text_en='' AND text_fr='' AND (video_uid IS NULL OR video_uid='') AND ${guard}`).bind(cleanSource(r.original),100+r.id,r.title));
 // The original preparation document is a single private, editable draft; the eight published prep cards remain unchanged.
 const prep=records.find(r=>r.kind==='library'&&r.id===1);
 insertRows('course_materials',['id','section','sort_order','title_ua','text_ua','published'],[[101,'library',101,prep.title,cleanSource(prep.original),0],...records.filter(r=>r.kind==='bonus').map(r=>[200+r.id,'library',200+r.id,r.title,cleanSource(r.original),0])]);
 stm.push(db.prepare("INSERT OR IGNORE INTO studio_source_drafts(source_key,payload) VALUES('manifest','{}')"));await db.batch(stm);return {already:false,count:records.length};}
