export function pictogramValue(value){
 if(value==='')return '';
 if(typeof value==='string'&&value.length<=250&&value.split('/').every(s=>s!=='.'&&s!=='..'&&/^[\p{L}\p{M}\p{N}_. ()-]+$/u.test(s))&&/\.(svg|gif|png|webp)$/i.test(value))return value;
 throw Object.assign(Error('invalid'),{code:'invalid',status:400});
}
export async function ensurePictogram(db,table){
 if(!['root_lesson_editor_meta','flow_editor_meta','course_materials'].includes(table))throw Error('invalid table');
 const exists=async()=> (await db.prepare('PRAGMA table_info('+table+')').all()).results.some(c=>c.name==='pictogram');
 if(!await exists()){try{await db.prepare("ALTER TABLE "+table+" ADD COLUMN pictogram TEXT NOT NULL DEFAULT ''").run()}catch(e){if(!await exists())throw e}}
}
