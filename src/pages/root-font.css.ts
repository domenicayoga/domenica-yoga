import {readdirSync} from 'node:fs';
import {join} from 'node:path';
export const prerender=true;
function fonts(dir:string):string[]{
 return readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?fonts(join(dir,f.name)):/favou?rite.*\.(woff2?|ttf|otf)$/i.test(f.name)?[join(dir,f.name)]:[])
}
export function GET(){
 const base=join(process.cwd(),'public');
 const files=fonts(base).sort((a,b)=>Number(/book/i.test(b))-Number(/book/i.test(a)));
 const path=files.find(x=>!/italic|bold|heavy/i.test(x.split('/').pop()!));
 const src=path?',url("'+path.slice(base.length).split('/').map(encodeURIComponent).join('/')+'")':'';
 return new Response('@font-face{font-family:RootBook;src:local("Favorite Book C")'+src+';font-display:swap}',{headers:{'Content-Type':'text/css'}})
}
