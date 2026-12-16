export const DAY = 86400;
export const ORIGIN = 'https://domenicayoga.com';
export const epoch = () => Math.floor(Date.now()/1000);
export function access(e, now) { return !!e && !e.revoked && now >= e.starts_at && now < e.ends_at; }
export function canWatch(e, lesson, now) { return access(e, now) && !!(lesson && videoChoice(lesson,"ua").uid) && now >= e.starts_at + lesson.unlock_day * DAY; }
export function publicLesson(l, e, now, done, lang, admin=false) {
 const open = admin || canWatch(e,l,now); const choice=videoChoice(l,lang);
 const unlock = e ? e.starts_at + l.unlock_day*DAY : null;
 const title = l['title_'+lang] || l.title_ua || l.title_en || l.title_fr || '';
 const text = l['text_'+lang] || l.text_ua || l.text_en || l.text_fr || '';
 const equipment=l['equipment_'+lang]||l.equipment_ua||l.equipment_en||l.equipment_fr||'';
 const bonus=l['bonus_'+lang]||l.bonus_ua||l.bonus_en||l.bonus_fr||'';
 return {id:l.id, week:Math.floor((l.id-1)/5)+1, duration:l.duration, title, equipment, unlock, available:open && !!choice.uid, ready:!!choice.uid, completed:done.has(l.id), ...(open&&choice.uid?{text,bonus,hasBonusVideo:!!videoChoice(l,lang,"bonus_video_uid").uid,videoLanguages:videoLanguages(l),videoLanguage:choice.language,bonusVideoLanguages:videoLanguages(l,"bonus_video_uid")}:{})};
}
export function clerkIssuer(pk) {
 const m=/^pk_(?:live|test)_([A-Za-z0-9+/=_-]+)$/.exec(pk||''); if(!m) throw Error('Invalid Clerk publishable key');
 const host=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')).replace(/\$$/,'');
 if(!/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/i.test(host)) throw Error('Invalid Clerk issuer');
 return 'https://'+host;
}

export function isStudioAdmin(user) { return user?.privateMetadata?.role === 'admin'; }

// Keep the existing video_uid column; YouTube IDs are 11 chars, Stream IDs 32 hex chars.
export function youtubeId(value) {
 const s=String(value??'').trim();
 const valid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{11}$/.test(x);
 if(valid(s))return s;
 let u;try{u=new URL(s)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const parts=u.pathname.split('/').filter(Boolean);let id;
 if(u.hostname==='youtu.be'&&parts.length===1)id=parts[0];
 else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){
  if(u.pathname==='/watch')id=u.searchParams.get('v');
  else if(parts.length===2&&['embed','shorts','live'].includes(parts[0]))id=parts[1];
 }else if(['youtube-nocookie.com','www.youtube-nocookie.com'].includes(u.hostname)&&parts.length===2&&parts[0]==='embed')id=parts[1];
 return valid(id)?id:null;
}
export function youtubePlayback(id){return /^[A-Za-z0-9_-]{11}$/.test(id||'')?{url:`https://www.youtube-nocookie.com/embed/${id}`,provider:'youtube'}:null;}

export function videoLanguages(row,base='video_uid'){return ['ua','en','fr'].filter(code=>!!row[code==='ua'?base:base+'_'+code]);}
export function videoChoice(row,lang,base='video_uid'){for(const code of [...new Set([lang,'ua','en','fr'])]){const uid=row[code==='ua'?base:base+'_'+code];if(uid)return {uid,language:code};}return {uid:null,language:null};}
