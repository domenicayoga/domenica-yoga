const fail=(code,status=400)=>{throw Object.assign(Error(code),{code,status})};
const idPattern=/^[a-f0-9]{32}$/;
async function ensure(db){await db.prepare("CREATE TABLE IF NOT EXISTS cabinet_pictogram_uploads(id TEXT PRIMARY KEY,name TEXT NOT NULL,png TEXT NOT NULL,created_at INTEGER NOT NULL)").run()}
export async function pictogramList(db){
 await ensure(db);return {icons:(await db.prepare('SELECT id,name FROM cabinet_pictogram_uploads ORDER BY created_at DESC,id').all()).results.map(r=>({value:'uploads/'+r.id+'.png',name:r.name}))}
}
export async function pictogramUpload(db,b){
 const name=typeof b.name==='string'?b.name.trim().slice(0,100):'',encoded=b.png;
 if(!name||typeof encoded!=='string'||encoded.length>180000||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))fail('invalid_pictogram');
 let bytes;try{bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))}catch{fail('invalid_pictogram')}
 const sig=[137,80,78,71,13,10,26,10];if(bytes.length<45||!sig.every((v,i)=>bytes[i]===v)||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')fail('invalid_pictogram');
 const view=new DataView(bytes.buffer);if(view.getUint32(8)!==13||view.getUint32(16)<1||view.getUint32(16)>256||view.getUint32(20)<1||view.getUint32(20)>256)fail('invalid_pictogram');
 // No SVG/HTML is ever served from uploaded content. Browser rasterizes it first.
 await ensure(db);
 const id=crypto.randomUUID().replace(/-/g,''),at=Math.floor(Date.now()/1000);
 // Bound the library to 500 images using an atomic conditional insert.
 const result=await db.prepare('INSERT INTO cabinet_pictogram_uploads(id,name,png,created_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM cabinet_pictogram_uploads)<500').bind(id,name,encoded,at).run();
 if(result.meta.changes!==1)fail('pictogram_limit',409);
 return {value:'uploads/'+id+'.png',name};
}
export async function pictogramImage(db,id){
 if(!idPattern.test(id))fail('not_found',404);
 let r;try{r=await db.prepare('SELECT png FROM cabinet_pictogram_uploads WHERE id=?').bind(id).first()}catch(e){if(!String(e.message).includes('no such table'))throw e}
 if(!r)fail('not_found',404);
 return new Response(Uint8Array.from(atob(r.png),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}});
}
