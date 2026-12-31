// Shared vertical sorting for ROOT and FLOW. No new dependencies.
export function moveItem(items,from,to){
 const result=items.slice();
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=result.length||to>=result.length||from===to)return result;
 result.splice(to,0,result.splice(from,1)[0]);return result;
}
const wording={ua:'Перетягнути для зміни порядку. Клавіші вгору або вниз.',en:'Drag to reorder. Use Up or Down to move.',fr:'Glisser pour réorganiser. Utiliser Haut ou Bas.'};
export function sortHandle(lang,disabled=false){
 const h=document.createElement('button');h.type='button';h.className='dy-sort-handle';h.dataset.sortHandle='';
 h.disabled=disabled;h.title=h.getAttribute('aria-label')||wording[lang]||wording.ua;h.setAttribute('aria-label',h.title);
 return h;
}
const bindings=new WeakMap();
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function layoutRect(n){
 const r=n.getBoundingClientRect(),t=getComputedStyle(n).transform;
 let y=0;if(t&&t!=='none')try{y=new DOMMatrixReadOnly(t).m42}catch{}
 return {top:r.top-y,bottom:r.bottom-y,height:r.height};
}
function scrollHost(n){
 for(let p=n;p&&p!==document.body;p=p.parentElement){if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+1)return p}
 return window;
}
export function bindSortable(container,{group,canStart=()=>true,onMove}){
 bindings.get(container)?.();
 container.dataset.sortGroup=group;
 const children=()=>[...container.children].filter(n=>n.hasAttribute('data-sort-key'));
 let drag=null,suppress=false,suppressTimer=0,frame=0,animations=new Map();
 function stopAnimations(){for(const a of animations.values())a.cancel();animations.clear()}
 function flip(change){
  const before=new Map(children().filter(n=>n!==drag.item).map(n=>[n,n.getBoundingClientRect().top]));
  stopAnimations();change();
  if(reduceMotion())return;
  for(const [n,y] of before){const d=y-n.getBoundingClientRect().top;if(Math.abs(d)>1){const a=n.animate([{transform:'translateY('+d+'px)'},{transform:'translateY(0)'}],{duration:170,easing:'cubic-bezier(.2,.8,.2,1)'});animations.set(n,a);a.onfinish=()=>{if(animations.get(n)===a){animations.delete(n);a.cancel()}}}}
 }
 function render(){
  if(!drag?.active||!container.isConnected)return;
  const {item,y,offset}=drag,others=children().filter(n=>n!==item),r=layoutRect(item);
  const mid=y-offset+r.height/2;
  const to=others.filter(n=>{const b=layoutRect(n);return mid>b.top+b.height/2}).length;
  const current=children().indexOf(item);
  if(to!==current)flip(()=>{const target=others[to];if(target)container.insertBefore(item,target);else if(others.length)container.insertBefore(item,others.at(-1).nextSibling)});
  const pos=layoutRect(item);
  item.style.transform='translateY('+(y-offset-pos.top)+'px)';
 }
 function tick(){
  if(!drag?.active||!container.isConnected){if(drag)finish(false);return}
  const sc=drag.scroll,rect=sc===window?{top:0,bottom:innerHeight}:sc.getBoundingClientRect(),top=Math.max(0,rect.top),bottom=Math.min(innerHeight,rect.bottom);
  const y=drag.y,edge=54,velocity=y<top+edge?-Math.min(15,Math.max(0,(top+edge-y)/3)):y>bottom-edge?Math.min(15,Math.max(0,(y-bottom+edge)/3)):0;
  if(velocity){sc.scrollBy(0,velocity);render()}
  frame=requestAnimationFrame(tick);
 }
 function onDown(e){
  if(e.button!==0||e.isPrimary===false||drag||!canStart()||children().length<2)return;
  const target=e.target instanceof Element?e.target:null;if(!target)return;
  const handle=target.closest('[data-sort-handle]'),surface=target.closest('[data-sort-surface]');
  if(!handle&&(!surface||e.pointerType==='touch'||target.closest('input,textarea,select,a,[data-sort-ignore]')||(target.closest('button')&&target.closest('button')!==surface)))return;
  if(handle?.disabled)return;
  const item=(handle||surface).closest('[data-sort-key]');if(!item||item.parentElement!==container)return;
  drag={item,id:e.pointerId,x:e.clientX,y:e.clientY,startY:e.clientY,offset:e.clientY-item.getBoundingClientRect().top,original:children(),originalChildren:[...container.children],active:false,scroll:scrollHost(container)};
  document.addEventListener('pointermove',onPointerMove,{passive:false});
  document.addEventListener('pointerup',onUp);document.addEventListener('pointercancel',onCancel);document.addEventListener('keydown',onEscape);window.addEventListener('blur',onBlur);
 }
 function onPointerMove(e){
  if(!drag||e.pointerId!==drag.id)return;
  drag.y=e.clientY;
  if(!drag.active){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.startY)<5)return;
   if(!canStart()){finish(false);return}
   drag.active=true;drag.item.classList.add('dy-sort-lift');container.classList.add('dy-sort-dragging');
   try{container.setPointerCapture(e.pointerId)}catch{}
   frame=requestAnimationFrame(tick);
  }
  e.preventDefault();render();
 }
 function onUp(e){if(drag?.id===e.pointerId)finish(true)}
 function onCancel(e){if(drag?.id===e.pointerId)finish(false)}
 function onEscape(e){if(e.key==='Escape'&&drag){e.preventDefault();finish(false)}}
 function onBlur(){finish(false)}
 function finish(commit){
  if(!drag)return;
  const d=drag,from=d.original.indexOf(d.item),to=children().indexOf(d.item);drag=null;
  document.removeEventListener('pointermove',onPointerMove);document.removeEventListener('pointerup',onUp);document.removeEventListener('pointercancel',onCancel);document.removeEventListener('keydown',onEscape);window.removeEventListener('blur',onBlur);
  cancelAnimationFrame(frame);stopAnimations();
  try{if(container.hasPointerCapture(d.id))container.releasePointerCapture(d.id)}catch{}
  d.item.style.removeProperty('transform');d.item.classList.remove('dy-sort-lift');container.classList.remove('dy-sort-dragging');
  if(!d.active)return;
  suppress=true;clearTimeout(suppressTimer);suppressTimer=setTimeout(()=>{suppress=false},350);
  // Restore the original DOM synchronously; the owning editor redraws its state on commit.
  if(container.isConnected){
   for(const node of d.originalChildren)if(node.parentElement===container)container.append(node);
   if(commit&&from!==to&&to>=0&&canStart())onMove(from,to);
  }
 }
 function click(e){if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false}}
 async function key(e){
  if(!['ArrowUp','ArrowDown'].includes(e.key)||!canStart())return;
  const h=e.target.closest?.('[data-sort-handle]');if(!h||h.disabled)return;
  const list=children(),from=list.indexOf(h.closest('[data-sort-key]')),to=from+(e.key==='ArrowUp'?-1:1);
  if(from<0||to<0||to>=list.length)return;e.preventDefault();e.stopPropagation();
  await onMove(from,to);
  requestAnimationFrame(()=>{const current=[...document.querySelectorAll('[data-sort-group]')].find(n=>n.dataset.sortGroup===group);const rows=current&&[...current.children].filter(n=>n.hasAttribute('data-sort-key'));rows?.[to]?.querySelector('[data-sort-handle]')?.focus()});
 }
 container.addEventListener('pointerdown',onDown);container.addEventListener('click',click,true);container.addEventListener('keydown',key);
 bindings.set(container,()=>{finish(false);clearTimeout(suppressTimer);container.removeEventListener('pointerdown',onDown);container.removeEventListener('click',click,true);container.removeEventListener('keydown',key)});
}
