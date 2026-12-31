import {pictogramValue,ensurePictogram} from './pictogram.mjs';
// Optional ROOT metadata; existing lessons, access and progress are untouched.
const fields=['difficulty','goal_ua','goal_en','goal_fr','pictogram'];
const valid=new Set(['','easy','medium','hard']);
export function rootEditorMeta(value={}){
 const result={};
 for(const k of fields){
  if(!Object.hasOwn(value,k))continue;
  const v=k==='pictogram'?pictogramValue(value[k]):String(value[k]??'').trim();
  if(k==='difficulty'?!valid.has(v):v.length>300)throw Object.assign(Error('invalid'),{code:'invalid',status:400});
  result[k]=v;
 }
 return result;
}
export async function ensureRootEditor(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS root_lesson_editor_meta(lesson_id INTEGER PRIMARY KEY,difficulty TEXT NOT NULL DEFAULT '',goal_ua TEXT NOT NULL DEFAULT '',goal_en TEXT NOT NULL DEFAULT '',goal_fr TEXT NOT NULL DEFAULT '')").run();
 await ensurePictogram(db,'root_lesson_editor_meta');
 for(const [name,type] of [['root_archived','INTEGER NOT NULL DEFAULT 0'],['root_order','INTEGER']]){const cols=(await db.prepare('PRAGMA table_info(root_lesson_editor_meta)').all()).results;if(!cols.some(c=>c.name===name)){try{await db.prepare('ALTER TABLE root_lesson_editor_meta ADD COLUMN '+name+' '+type).run()}catch(e){const fresh=(await db.prepare('PRAGMA table_info(root_lesson_editor_meta)').all()).results;if(!fresh.some(c=>c.name===name))throw e}}}
}
export async function rootEditorRows(db){
 try{return (await db.prepare('SELECT * FROM root_lesson_editor_meta').all()).results}
 catch(e){if(String(e.message).includes('no such table'))return [];throw e}
}
export function rootEditorStatement(db,id,meta,snapshot=null){
 const keys=fields.filter(k=>Object.hasOwn(meta,k));
 if(!keys.length)return null;
 const check=snapshot===null?'':' WHERE EXISTS (SELECT 1 FROM studio_lesson_drafts WHERE lesson_id=? AND payload=?)';
 const sql='INSERT INTO root_lesson_editor_meta(lesson_id,'+keys.join(',')+') SELECT '+Array(keys.length+1).fill('?').join(',')+check+' ON CONFLICT(lesson_id) DO UPDATE SET '+keys.map(k=>k+'=excluded.'+k).join(',');
 // SQLite needs a WHERE on INSERT..SELECT before ON CONFLICT to avoid ambiguity.
 return db.prepare(snapshot===null?sql.replace(' ON CONFLICT',' WHERE 1 ON CONFLICT'):sql).bind(id,...keys.map(k=>meta[k]),...(snapshot===null?[]:[id,snapshot]));
}
export function rootEditorGoal(meta,lang){return meta?.['goal_'+lang]||meta?.goal_ua||meta?.goal_en||meta?.goal_fr||''}

export async function rootEditorArchive(db,id){
 await ensureRootEditor(db);
 const r=await db.prepare('INSERT INTO root_lesson_editor_meta(lesson_id,root_archived) SELECT id,1 FROM lessons WHERE id=? ON CONFLICT(lesson_id) DO UPDATE SET root_archived=1 WHERE root_archived=0').bind(id).run();
 return r.meta.changes===1;
}
export async function rootEditorReorder(db,week,ids){
 await ensureRootEditor(db);
 const start=(week-1)*5+1;
 const existing=(await db.prepare('SELECT l.id FROM lessons l LEFT JOIN root_lesson_editor_meta m ON m.lesson_id=l.id WHERE l.id BETWEEN ? AND ? AND COALESCE(m.root_archived,0)=0 ORDER BY l.id').bind(start,start+4).all()).results.map(r=>r.id);
 if(!Array.isArray(ids)||ids.length!==existing.length||JSON.stringify([...ids].sort((a,b)=>a-b))!==JSON.stringify(existing))return false;
 if(ids.length)await db.batch(ids.map((id,i)=>db.prepare('INSERT INTO root_lesson_editor_meta(lesson_id,root_order) VALUES(?,?) ON CONFLICT(lesson_id) DO UPDATE SET root_order=excluded.root_order WHERE root_archived=0').bind(id,start+i)));
 return true;
}
