// Decorative only. No storage, network calls, or changes to payment or lesson state.
export function sailingPosition(viewportHeight, scrollY, routeLength) {
  const max = Math.max(1, routeLength - viewportHeight);
  return Math.min(1, Math.max(0, scrollY / max));
}
// For a surface with monotonically increasing x, find the actual SVG point at x.
export function surfacePointAtX(path,x) {
  let lo=0, hi=path.getTotalLength();
  for(let i=0;i<20;i++){
    const mid=(lo+hi)/2;
    if(path.getPointAtLength(mid).x<x)lo=mid;else hi=mid;
  }
  return path.getPointAtLength((lo+hi)/2);
}
export function sailingGeometry(path,width,height,size,progress){
  const center=size/2+Math.max(0,width-size)*progress;
  const x=center/width*1440;
  const point=surfacePointAtX(path,x);
  const a=surfacePointAtX(path,Math.max(0,x-8));
  const b=surfacePointAtX(path,Math.min(1440,x+8));
  const slope=Math.atan2((b.y-a.y)*height/64,(b.x-a.x)*width/1440)*180/Math.PI;
  return {x:center,y:point.y*height/64-size*.74,tilt:Math.max(-7,Math.min(7,slope))};
}
export function growFlowLeaves(mark){
  const leaves=[...mark.querySelectorAll('[data-leaf-delay]')];
  for(const leaf of leaves){
    const anim=leaf.querySelector('animateTransform');
    if(typeof anim?.beginElementAt!=='function')continue;
    try{
      leaf.setAttribute('transform','scale(0)');
      anim.beginElementAt(Number(leaf.dataset.leafDelay));
    }catch{leaf.removeAttribute('transform');}
  }
}
export function attachStudioDetails(doc= document, win=window) {
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
  const details=[...doc.querySelectorAll('[data-detail-reveal]')];
  let observer;
  if (!reduced.matches && 'IntersectionObserver' in win) {
    observer=new win.IntersectionObserver(entries=>{
      for (const entry of entries) if(entry.isIntersecting){
        if(!reduced.matches){
          if(entry.target.classList.contains('mark-flow'))growFlowLeaves(entry.target);
          entry.target.classList.add('is-seen');
        }
        observer.unobserve(entry.target);
      }
    },{threshold:.2});
    details.forEach(el=>observer.observe(el));
  }
  const dock=doc.querySelector('[data-detail-dock]'), track=doc.querySelector('[data-detail-sail]');
  let queued=false;
  const draw=()=>{
    queued=false;
    if(!dock||!track)return;
    const rect=dock.getBoundingClientRect();
    const y=win.scrollY||0;
    const arrived=rect.bottom<=win.innerHeight;
    const active=!reduced.matches && !arrived;
    const progress=active?sailingPosition(win.innerHeight,y,y+rect.bottom):1;
    track.classList.toggle('is-sailing',active);
    track.classList.toggle('is-docked',!active);
    const surface=track.querySelector('[data-sea-surface]');
    const ship=track.querySelector('.detail-moving-ship');
    if(!surface||!ship||!track.clientWidth)return;
    const size=ship.clientWidth||46;
    const g=sailingGeometry(surface,track.clientWidth,track.clientHeight,size,progress);
    track.style.setProperty('--sail-x',g.x.toFixed(2)+'px');
    track.style.setProperty('--sail-y',g.y.toFixed(2)+'px');
    track.style.setProperty('--sail-tilt',(reduced.matches?0:g.tilt).toFixed(2)+'deg');
  };
  const schedule=()=>{if(!queued){queued=true;win.requestAnimationFrame(draw);}};
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches){
      observer?.disconnect();
      details.forEach(el=>{
        el.classList.remove('is-seen');
        el.querySelectorAll('[data-leaf-delay]').forEach(leaf=>{
          const anim=leaf.querySelector('animateTransform');
          try{anim?.endElement?.();}catch{}
          // End any scheduled SMIL intervals and preserve the original static leaf.
          anim?.remove();
          leaf.removeAttribute('transform');
        });
      });
    }
    schedule();
  });
  if(!dock||!track)return;
  win.addEventListener('scroll',schedule,{passive:true});
  win.addEventListener('resize',schedule,{passive:true});
  if('ResizeObserver' in win){const resize=new win.ResizeObserver(schedule);resize.observe(dock.closest('main')||doc.body);}
  draw();
}
if(typeof document!=='undefined')attachStudioDetails();
