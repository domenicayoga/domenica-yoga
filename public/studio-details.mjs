// Decorative only. No storage, network calls, or changes to payment or lesson state.
export function sailingPosition(viewportHeight, scrollY, routeLength) {
  const max = Math.max(1, routeLength - viewportHeight);
  return Math.min(1, Math.max(0, scrollY / max));
}
export function attachStudioDetails(doc= document, win=window) {
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
  const details=[...doc.querySelectorAll('[data-detail-reveal]')];
  let observer;
  if (!reduced.matches && 'IntersectionObserver' in win) {
    observer=new win.IntersectionObserver(entries=>{
      for (const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('is-seen');observer.unobserve(entry.target);
      }
    },{threshold:.2});
    details.forEach(el=>observer.observe(el));
  }
  const dock=doc.querySelector('[data-detail-dock]'), track=doc.querySelector('[data-detail-sail]');
  if(!dock||!track)return;
  let queued=false;
  const draw=()=>{
    queued=false;
    const rect=dock.getBoundingClientRect();
    const y=win.scrollY||0;
    const arrived=rect.bottom<=win.innerHeight-4 && y>0;
    const active=!reduced.matches && y>120 && !arrived;
    const progress=sailingPosition(win.innerHeight,y,y+rect.bottom);
    track.classList.toggle('is-sailing',active);
    track.classList.toggle('is-docked',!active);
    track.style.setProperty('--sail-progress',String(active?progress:1));
  };
  const schedule=()=>{if(!queued){queued=true;win.requestAnimationFrame(draw);}};
  win.addEventListener('scroll',schedule,{passive:true});
  win.addEventListener('resize',schedule,{passive:true});
  reduced.addEventListener?.('change',()=>{if(reduced.matches)observer?.disconnect();schedule();});
  if('ResizeObserver' in win){const resize=new win.ResizeObserver(schedule);resize.observe(dock.closest('main')||doc.body);}
  draw();
}
if(typeof document!=='undefined')attachStudioDetails();
