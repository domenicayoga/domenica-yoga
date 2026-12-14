export const DAY = 86400;
export const ORIGIN = 'https://domenicayoga.com';
export const epoch = () => Math.floor(Date.now()/1000);
export function access(e, now) { return !!e && !e.revoked && now >= e.starts_at && now < e.ends_at; }
export function canWatch(e, lesson, now) { return access(e, now) && !!lesson?.video_uid && now >= e.starts_at + lesson.unlock_day * DAY; }
export function publicLesson(l, e, now, done, lang, admin=false) {
 const open = admin || canWatch(e,l,now);
 const unlock = e ? e.starts_at + l.unlock_day*DAY : null;
 const title = l['title_'+lang] || l.title_ua || l.title_en || l.title_fr || '';
 const text = l['text_'+lang] || l.text_ua || l.text_en || l.text_fr || '';
 return {id:l.id, week:Math.floor((l.id-1)/5)+1, duration:l.duration, title, unlock, available:open && !!l.video_uid, ready:!!l.video_uid, completed:done.has(l.id), ...(open&&l.video_uid?{text}:{})};
}
export function clerkIssuer(pk) {
 const m=/^pk_(?:live|test)_([A-Za-z0-9+/=_-]+)$/.exec(pk||''); if(!m) throw Error('Invalid Clerk publishable key');
 const host=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')).replace(/\$$/,'');
 if(!/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/i.test(host)) throw Error('Invalid Clerk issuer');
 return 'https://'+host;
}

export function isStudioAdmin(user) { return user?.privateMetadata?.role === 'admin'; }
