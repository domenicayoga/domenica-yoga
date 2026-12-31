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
