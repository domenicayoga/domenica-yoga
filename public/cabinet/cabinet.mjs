import {renderRootEditor} from './root-editor.mjs?v=2011';
import {saleStarted,saleReturned,saleRefunds,isRootCourseOffer} from './sales-analytics.mjs?v=198';
import {renderClubAdmin} from './club.mjs?v=2012';
import {renderFlowEditor} from './flow-editor.mjs?v=2012';
import {renderClubSpace,flowRoute,flowUrl} from './flow-library.mjs?v=2010';
import {inventory,equipmentLang} from './equipment.mjs';
const root=document.querySelector('#dy-cabinet'), app=document.querySelector('#dy-app'), lang=root.dataset.lang;
const salesWords=({ua:['Продажі','Продукти та ціни','Транзакції (останні 200)','Продажі вимкнено','Продажі активні','Ціна','Валюта','Днів доступу','Доступний для купівлі','Оплатити','До оплати','Підтвердити перехід до WayForPay?','Історія моїх замовлень','Поки немає транзакцій','Після оплати повернися до кабінету та онови сторінку.','Перевірка платежу виконується сервером.','Замовлення','Статус','Сума','Дата','Придбати / продовжити доступ','Оплачені замовлення (останні 200)','Експорт CSV','Перевірити вручну'],en:['Sales','Products and prices','Transactions (latest 200)','Sales disabled','Sales enabled','Price','Currency','Access days','Available for purchase','Pay','Amount due','Continue to WayForPay?','My orders','No transactions yet','After payment return to your account and refresh.','Payment is verified by the server.','Order','Status','Amount','Date','Buy / extend access','Paid orders (latest 200)','Export CSV','Manual review'],fr:['Ventes','Produits et tarifs','Transactions (200 dernières)','Ventes désactivées','Ventes actives','Prix','Devise','Jours d’accès','Disponible à l’achat','Payer','Montant dû','Continuer vers WayForPay ?','Mes commandes','Aucune transaction','Après le paiement, revenez dans votre espace et actualisez la page.','Le serveur vérifie le paiement.','Commande','Statut','Montant','Date','Acheter / prolonger l’accès','Commandes payées (200 dernières)','Exporter CSV','Vérification manuelle']}[lang]);
const words={
 en:['Cabinet is being prepared.','Sign in','Create an account','My course','8-week movement course','Lessons completed','Access until','Week','Lesson','Watch','Opens','Video coming soon','Mark as completed','Completed','Sign out','No active course yet. Contact Domenica to arrange access.','Contact Domenica','Access expired or revoked.','Course starts','Admin studio','Students','Grant access','Email','Start date','Access days','Save','Send invitation','Revoke','Restore','Edit lesson','YouTube link or video ID','Unlock day (0 = start)','Minutes','Title','Lesson text','Saved','Something went wrong. Please try again.','Refresh video','Back to lessons','Video not ready or not private. Enable signed URLs and restrict origins.','An enrollment already exists.','Invitation could not be sent. Check Clerk invitations or send your existing student the login link.','Please verify your email.','Video service not configured.','Preview (admin)','Continue','No lessons published yet.','Your access begins on','Your account'],
 fr:['Votre espace est en préparation.','Connexion','Créer un compte','Mon programme','Programme de mouvement – 8 semaines','Séances terminées','Accès jusqu’au','Semaine','Séance','Regarder','Disponible le','Vidéo à venir','Marquer comme terminée','Terminée','Déconnexion','Aucun programme actif. Contactez Domenica pour obtenir un accès.','Contacter Domenica','Accès expiré ou révoqué.','Début du programme','Administration','Élèves','Donner accès','E-mail','Date de début','Jours d’accès','Enregistrer','Envoyer une invitation','Révoquer','Rétablir','Modifier la séance','Lien YouTube ou identifiant vidéo','Jour d’ouverture (0 = début)','Minutes','Titre','Texte de la séance','Enregistré','Une erreur est survenue. Réessayez.','Actualiser la vidéo','Retour aux séances','Vidéo non prête ou non privée. Activez les URL signées et limitez les origines.','Cet accès existe déjà.','Invitation non envoyée. Vérifiez Clerk ou envoyez le lien de connexion à votre élève.','Vérifiez votre e-mail.','Service vidéo non configuré.','Aperçu (admin)','Continuer','Aucune séance publiée.','Votre accès commence le','Votre compte'],
 ua:['Кабінет готується до запуску.','Увійти','Створити акаунт','Мій курс','8 тижнів руху','Тренувань виконано','Доступ до','Тиждень','Тренування','Дивитися','Відкриється','Відео готується','Позначити виконаним','Виконано','Вийти','Поки немає активного курсу. Напиши Доменіці, щоб отримати доступ.','Написати Доменіці','Доступ закінчився або був скасований.','Початок курсу','Адмінка','Учні','Надати доступ','Email','Дата початку','Днів доступу','Зберегти','Надіслати запрошення','Скасувати доступ','Відновити','Редагувати тренування','Посилання YouTube або ID відео','День відкриття (0 = старт)','Хвилини','Назва','Текст тренування','Збережено','Сталася помилка. Спробуй ще раз.','Оновити відео','До списку уроків','Відео не готове або не захищене. Увімкни підписані URL та обмеж домени.','Доступ для цього учня вже існує.','Не вдалося надіслати запрошення. Перевір Clerk або надішли учневі посилання на вхід.','Підтвердь email.','Відеосервіс не налаштовано.','Перегляд (адмін)','Продовжити','Поки не опубліковано уроків.','Твій доступ починається','Твій акаунт']};
const t=words[lang]||words.en;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function btn(label,fn,primary=false){const b=el('button','dy-btn'+(primary?' primary':''),label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){notice(e.message||t[36],true)}finally{b.disabled=false}};return b}
function notice(text,error=false){let n=app.querySelector('.dy-student-profile #dy-profile-notice')||document.querySelector('#dy-notice');if(!n){n=el('p','dy-message');n.id='dy-notice';app.prepend(n)}n.hidden=false;n.textContent=text;n.classList.toggle('dy-error',error)}
const panel=()=>el('div','dy-panel');const date=x=>x?new Intl.DateTimeFormat(lang==='ua'?'uk-UA':lang,{dateStyle:'medium',timeZone:'Europe/Paris'}).format(new Date(x*1000)):'—';
const contact=()=>{const a=el('a','dy-btn',t[16]);a.href=lang==='ua'?'https://t.me/domenicayoga':'https://wa.me/33769113567';return a};
const studioWords={ua:['Моя студія','Перегляд учня','Активні доступи','Усього записів','Тренування','Відео додано','Керування доступом','Відео та тексти'],en:['My studio','Student preview','Active access','Enrollments','Lessons','Videos added','Manage access','Video and text'],fr:['Mon studio','Aperçu élève','Accès actifs','Inscriptions','Séances','Vidéos ajoutées','Gérer les accès','Vidéos et textes']}[lang]||[];
let studioMode=true,studentTab='prep',currentWeek=1,openMaterial=null,sourceDrafts=null;
const ui={ua:['Підготовка','Тренування','Знання','Прогрес','ROOT.','Перед початком','Два дні відпочинку','Інвентар','Бонус','Підготовчі матеріали','Опубліковано','Чернетка','Новий матеріал','Порядок','Розділ','Показати відео','Поки немає опублікованих матеріалів','Завершено','Графік відкриття','Відпочинок','Підготовка виконана'],en:['Start','Sessions','Knowledge','Progress','ROOT.','Before you start','Two rest days','Equipment','Bonus','Course materials','Published','Draft','New material','Order','Section','Watch video','No published materials yet','Completed','Release calendar','Rest','Preparation completed'],fr:['Préparation','Séances','Savoirs','Progrès','ROOT.','Avant de commencer','Deux jours de repos','Matériel','Bonus','Supports du cours','Publié','Brouillon','Nouveau support','Ordre','Section','Voir la vidéo','Aucun support publié pour le moment','Terminé','Calendrier des séances','Repos','Préparation terminée']}[lang]||[];
const cms={ua:{tabs:['Огляд','Учні','Тренування','Підготовка','Знання','Імпорт'],draft:'Зберегти чернетку',publish:'Опублікувати зміни',confirm:'Опублікувати зміни тренування для учнів?',saved:'Чернетка збережена',editing:'Редагування чернетки',live:'Поточна версія',choose:'Вибір інвентарю',apply:'Застосувати вибраний інвентар',custom:'За потреби відредагуй текст інвентарю вручну.',import:'Імпортувати 49 матеріалів',imported:'Оригінали вже збережені у студії. Повторний імпорт не потрібен.',importConfirm:'Імпортувати вихідні матеріали як чернетки? Старі відео не публікуються.',importHelp:'Одноразовий імпорт: 32 тренування, 12 матеріалів та 5 бонусів. Оригінали зберігаються приватно; уроки — окремими чернетками.',invalid:'Невідповідний JSON курсу',draftFlag:'Чернетка',statuses:['Виконано','Доступне','Майбутнє / відео готується','Відпочинок'],empty:'Обери файл або матеріал',copy:'Копіювати оригінал',minutes:'хв',show:'Зберегти матеріал',warning:'Перевір медичні рекомендації та заміни старі відео перед публікацією.'},en:{tabs:['Overview','Students','Sessions','Preparation','Knowledge','Import'],draft:'Save draft',publish:'Publish changes',confirm:'Publish this session for students?',saved:'Draft saved',editing:'Editing draft',live:'Current version',choose:'Select equipment',apply:'Apply equipment selection',custom:'Edit equipment text manually if needed.',import:'Import 49 materials',imported:'Originals are saved in your studio. No need to import again.',importConfirm:'Import the original content as drafts? Old videos will not be published.',importHelp:'One-time import: 32 sessions, 12 materials and 5 bonuses. Originals remain private; sessions become separate drafts.',invalid:'Invalid course JSON',draftFlag:'Draft',statuses:['Completed','Available','Upcoming / video pending','Rest'],empty:'Choose a file or material',copy:'Copy original',minutes:'min',show:'Save material',warning:'Review medical guidance and replace old videos before publishing.'},fr:{tabs:['Aperçu','Élèves','Séances','Préparation','Savoirs','Import'],draft:'Enregistrer le brouillon',publish:'Publier les modifications',confirm:'Publier cette séance pour les élèves ?',saved:'Brouillon enregistré',editing:'Modification du brouillon',live:'Version actuelle',choose:'Choisir le matériel',apply:'Appliquer la sélection',custom:'Modifiez le texte du matériel si nécessaire.',import:'Importer 49 supports',imported:'Les originaux sont enregistrés. Aucun nouvel import nécessaire.',importConfirm:'Importer les contenus en brouillons ? Les anciennes vidéos ne seront pas publiées.',importHelp:'Import unique : 32 séances, 12 supports et 5 bonus. Les originaux restent privés ; les séances sont des brouillons séparés.',invalid:'JSON du cours invalide',draftFlag:'Brouillon',statuses:['Terminé','Disponible','À venir / vidéo en préparation','Repos'],empty:'Choisir un fichier ou un support',copy:'Copier l’original',minutes:'min',show:'Enregistrer le support',warning:'Vérifiez les recommandations médicales et remplacez les anciennes vidéos avant publication.'}}[lang]||{};
let adminTab=0,adminLesson=1,adminMaterial=0,adminLanguage=lang,rootEditorGuard=null;
function leaveRootEditor(){if(rootEditorGuard&&!rootEditorGuard.canLeave())return false;rootEditorGuard=null;return true}
function languageTabs(form,groups){const bar=el('div','dy-lang-tabs');const buttons=[];const select=code=>{adminLanguage=code;for(const [k,g] of Object.entries(groups))g.hidden=k!==code;for(const [k,b] of buttons){b.classList.toggle('primary',k===code);b.setAttribute('aria-pressed',String(k===code))}};for(const code of ['ua','en','fr']){const b=btn(code.toUpperCase(),()=>select(code));buttons.push([code,b]);bar.append(b)}form.append(bar,...Object.values(groups));select(adminLanguage);}
function lessonEquipmentImages(value){const chosen=inventory.filter(([,names])=>names.some(n=>String(value||'').split(' · ').includes(n)));if(!chosen.length)return null;const grid=el('div','dy-session-equipment');for(const [id,names] of chosen){const card=el('div'),img=el('img');img.src='/assets/equipment/'+id+'.webp';img.alt=names[equipmentLang(lang)];img.loading='lazy';card.append(img,el('small','',img.alt));grid.append(card)}return grid;}
// Student lesson: each piece of equipment has one caption; preserve custom equipment.
const studentGearAliases={
 roller:['рол','ролл','масажний ролик','foam roll','roller','rouleau'],
 'massage-balls':['м’ячі','м’ячики','масажні м’ячі','масажний м’яч','масажний м’ячик','massage ball','balles de massage'],
 blocks:['блоки','йога блоки','блок','blocks','yoga block','briques'],
 'soft-ball':['м’який м’ячик','м’який м’яч','soft ball','pilates ball','ballon souple'],
 'fitness-ball':['фітбол','великий м’яч','exercise ball','fitball','ballon de fitness'],
 blanket:['ковдра','рушник','blanket','towel','couverture','serviette'],
 weights:['гантелі','пляшки','dumbbells','water bottles','haltères','bouteilles']
};
const gearNorm=value=>String(value||'').trim().toLowerCase().replace(/[’‘`ʼ]/g,"'").replace(/[.!]+$/,'').replace(/\s+/g,' ');
const gearParts=value=>String(value||'').split(/\s*·\s*|,|;/).map(x=>x.trim()).filter(Boolean);
function studentGearItems(value){
 const seen=new Set(),items=[];
 for(const raw of gearParts(value)){
  const match=inventory.find(([id,names])=>[...names,...(studentGearAliases[id]||[])].some(n=>gearNorm(n)===gearNorm(raw)));
  const key=match?'asset:'+match[0]:'text:'+gearNorm(raw);
  if(seen.has(key))continue;seen.add(key);
  items.push({key,id:match?.[0],label:match?match[1][equipmentLang(lang)]:raw,raw});
 }
 return items;
}
function studentEquipmentBlock(items){
 const block=el('div','dy-student-gear'),label=el('p','dy-student-gear-label',practiceWords[3]),grid=el('div','dy-student-gear-grid');
 for(const item of items){
  const card=el('div','dy-student-gear-item');
  if(item.id){
   const image=el('img');image.src='/assets/equipment/'+item.id+'.webp';image.alt='';image.loading='lazy';image.decoding='async';
   image.addEventListener('error',()=>image.remove());card.append(image);
  }
  card.append(el('span','dy-student-gear-caption',item.label));grid.append(card);
 }
 block.append(label,grid);return block;
}
function removeRepeatedGear(text,items){
 if(!items.length)return String(text||'');
 const keys=new Set(items.map(item=>item.key));
 return String(text||'').split(/\r?\n/).filter(line=>{
  const m=line.match(/^\s*(?:Дод\.\s*обладнання|Додаткове обладнання|Додатковий інвентар|Обладнання|Інвентар|Additional equipment|Extra equipment|Equipment|Matériel supplémentaire|Matériel)\s*:\s*(.+)\s*$/i);
  if(!m)return true;
  const listed=studentGearItems(m[1]);
  // Drop only a pure list whose every item is already represented above.
  return !listed.length||!listed.every(item=>keys.has(item.key));
 }).join('\n').trim();
}
function equipmentPicker(form,l){const p=el('fieldset','dy-equipment-picker');p.append(el('legend','',cms.choose));const checks=[],k=equipmentLang(lang);for(const [id,names] of inventory){const label=el('label','dy-equip-option'),im=el('img'),c=el('input');im.src='/assets/equipment/'+id+'.webp';im.alt='';c.type='checkbox';c.checked=names.some((name,i)=>String(l['equipment_'+['ua','en','fr'][i]]||'').split(' · ').includes(name));label.append(im,c,el('span','',names[k]));checks.push([c,names]);p.append(label)}p.append(btn(cms.apply,()=>{for(const [i,code] of ['ua','en','fr'].entries())form.elements['equipment_'+code].value=checks.filter(([c])=>c.checked).map(([,names])=>names[i]).join(' · ')}));p.append(el('small','dy-muted',cms.custom));form.prepend(p);}
function inventoryCards(){const g=el('div','dy-inventory');const k=equipmentLang(lang);for(const [id,names,notes] of inventory){const c=el('article','dy-inventory-card'),im=el('img');im.src='/assets/equipment/'+id+'.webp';im.alt=names[k];im.loading='lazy';im.decoding='async';c.append(im,el('strong','',names[k]),el('small','',notes[k]));g.append(c)}return g}
function videoFrame(url,title){const player=el('div','dy-player'),f=el('iframe');f.src=url;f.title=title;f.allow='autoplay; encrypted-media; picture-in-picture; gyroscope; accelerometer';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';player.append(f);return player}
const prepIcons={
 1:'<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z"/>',
 2:'<path d="m6 18 12-12M3 16l5 5m8-18 5 5M2 19l3 3m14-20 3 3"/><rect x="3" y="12" width="4" height="9" rx="1" transform="rotate(-45 5 16.5)"/><rect x="17" y="3" width="4" height="9" rx="1" transform="rotate(-45 19 7.5)"/>',
 3:'<path d="M9 4H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><rect x="9" y="2" width="7" height="5" rx="1.5"/><path d="m8 11 1.5 1.5 2.5-3M14 11h3M8 16l1.5 1.5 2.5-3M14 16h3"/>',
 4:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 5:'<path d="M7 3c0 3-3 5.5-3 9s3 6 3 9M17 3c0 3 3 5.5 3 9s-3 6-3 9M9 5v4m6-4v4m-6 6v4m6-4v4M10 12h4"/>',
 6:'<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5Z"/>',
 7:'<path d="M10.4 3.9 2 19a1.7 1.7 0 0 0 1.5 2.5h17A1.7 1.7 0 0 0 22 19L13.6 3.9a1.8 1.8 0 0 0-3.2 0ZM12 9v5m0 3v.1"/>',
 8:'<path d="M3 13v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-3"/><rect x="3" y="12" width="4" height="6" rx="1.5"/><rect x="17" y="12" width="4" height="6" rx="1.5"/><path d="M12 20h2"/>'
};
function studentPrepIcon(icon,id){const path=prepIcons[id];if(path){icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>'}}
const studentLinePaths={
 sprout:'<path d="M12 21V10M12 14C5 14 2 9 2 4c6 0 10 3 10 10ZM12 10C12 4 17 2 22 2c0 6-4 9-10 9"/>',
 training:'<path d="m8 16 8-8M5 10 14 19M10 5 19 14"/><rect x="3" y="12" width="3" height="9" rx="1" transform="rotate(-45 4.5 16.5)"/><rect x="18" y="3" width="3" height="9" rx="1" transform="rotate(-45 19.5 7.5)"/>',
 book:'<path d="M12 5C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',
 graph:'<path d="M3 21v-5m5 5V12m5 9V8m5 13V4m-3 3 3-3 3 3"/>',
 mat:'<path d="M3.6 14.6 13.1 5.1a3.4 3.4 0 0 1 4.8 4.8l-9.5 9.5M6 20.4h11.7l4.3-6.6h-8"/><circle cx="6" cy="17" r="3.4"/><circle cx="6" cy="17" r="1.35"/>',
 check:'<path d="m5 12 4 4L19 6"/>',arrow:'<path d="M6 12h12m-5-5 5 5-5 5"/>'
};
function lineIcon(path){const n=el('span','dy-line-icon');n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';return n}
function preparationJourney(container){
 const all=(model.materials||[]).filter(m=>m.section==='prep');
 if(!all.length){container.append(el('p','dy-muted',ui[16]));return}
 const supportIds=[2,4,6,8],steps=all.filter(m=>!supportIds.includes(m.id)),support=supportIds.map(id=>all.find(m=>m.id===id)).filter(Boolean);
 const next=steps.find(m=>!m.completed),done=steps.filter(m=>m.completed).length;
 const count={ua:done+' з '+steps.length+' кроків',en:done+' of '+steps.length+' steps',fr:done+' étapes sur '+steps.length}[lang];
 const head=el('div','dy-journey-head');head.append(el('h2','',ui[5]),el('span','',count));container.append(head);
 const rail=el('div','dy-prep-journey');rail.style.setProperty('--steps',String(Math.max(1,steps.length)));
 const toggle=m=>{openMaterial=openMaterial===m.id?null:m.id;render();if(openMaterial!==null)requestAnimationFrame(()=>document.querySelector('.dy-journey-detail')?.scrollIntoView({block:'nearest',behavior:'smooth'}))};
 for(const m of steps){
  const b=btn('',()=>toggle(m));b.className='dy-journey-step'+(m.completed?' done':m.id===next?.id?' next':'');
  b.setAttribute('aria-expanded',String(openMaterial===m.id));if(m.completed)b.setAttribute('aria-label',m.title+' · '+ui[17]);
  const circle=el('span','dy-journey-circle'),icon=lineIcon(prepIcons[m.id]||studentLinePaths.mat);circle.append(icon);
  if(m.completed||m.id===next?.id){const state=el('span','dy-journey-state');state.append(lineIcon(m.completed?studentLinePaths.check:studentLinePaths.arrow));circle.append(state)}
  b.append(circle,el('span','dy-journey-title',m.title));rail.append(b)
 }
 container.append(rail);
 const actions=el('div','dy-journey-actions'),blocked=!!next||!steps.length;
 const proceed=btn(({ua:'Продовжити',en:'Continue',fr:'Continuer'}[lang])+' →',()=>{if(blocked)return;studentTab='training';openMaterial=null;render()},true);
 proceed.disabled=blocked;
 if(blocked){const hint=el('small','dy-journey-hint',({ua:'Познач усі кроки виконаними, щоб продовжити.',en:'Mark all steps complete to continue.',fr:'Validez toutes les étapes pour continuer.'}[lang]));hint.id='dy-journey-hint';proceed.setAttribute('aria-describedby',hint.id);actions.append(hint)}
 actions.append(proceed);container.append(actions);
 const links=el('div','dy-journey-links');
 for(const m of support){const b=btn('',()=>toggle(m));b.className='dy-journey-link';b.setAttribute('aria-expanded',String(openMaterial===m.id));const label=el('span','dy-journey-link-title',m.title);if(m.completed){const check=lineIcon(studentLinePaths.check);check.classList.add('dy-inline-check');label.append(check);b.setAttribute('aria-label',m.title+' · '+ui[17])}b.append(lineIcon(prepIcons[m.id]),label,lineIcon('<path d="m9 6 6 6-6 6"/>'));links.append(b)}
 if(support.length)container.append(links);
 const active=all.find(m=>m.id===openMaterial);
 if(active){const detail=el('div','dy-journey-detail');container.append(detail);renderMaterialDetails(active,'prep',detail)}
}
function materialGrid(section,container){const list=(model.materials||[]).filter(m=>m.section===section);if(!list.length){container.append(el('p','dy-muted',ui[16]));return}for(let i=0;i<list.length;i+=2){const row=el('div','dy-prep-grid');if(section==='prep'&&root.classList.contains('dy-student-ui'))row.classList.add('dy-student-prep-grid');if(section==='library')row.classList.add('dy-knowledge-grid');for(const m of list.slice(i,i+2)){const b=btn('',()=>{openMaterial=openMaterial===m.id?null:m.id;render()},openMaterial===m.id);b.classList.add('dy-prep-button');const symbols=['↗','▦','✓','▤','◇','+','!','○'];const icon=el('span','dy-prep-icon',section==='prep'?(symbols[m.id-1]||'◇'):'▤');icon.setAttribute('aria-hidden','true');if(section==='prep'&&root.classList.contains('dy-student-ui'))studentPrepIcon(icon,m.id);if(section==='library')icon.replaceChildren(lineIcon(studentLinePaths.book));const title=el('span','dy-prep-title',m.title);if(m.completed){const check=lineIcon(studentLinePaths.check);check.classList.add('dy-inline-check');title.append(check);b.setAttribute('aria-label',m.title+' · '+ui[17])}const toggle=el('span','dy-prep-toggle');toggle.append(lineIcon(openMaterial===m.id?'<path d="M5 12h14"/>':'<path d="M5 12h14m-7-7v14"/>'));toggle.setAttribute('aria-hidden','true');b.append(icon,title,toggle);b.setAttribute('aria-expanded',String(openMaterial===m.id));row.append(b)}container.append(row);const m=list.slice(i,i+2).find(x=>x.id===openMaterial);if(m)renderMaterialDetails(m,section,container)}}
function renderMaterialDetails(m,section,container){const d=panel();d.append(el('h3','',m.title),el('p','dy-text',m.text||''));if(m.id===2)d.append(inventoryCards());if(m.id===8)d.append(contact());if(m.hasVideo)d.append(btn(ui[15],async()=>{await localizedPlayer(d,'material/'+m.id+'/play',m.videoLanguages,m.videoLanguage,m.title)}));if(section==='prep'&&model.state==='active'){const b=btn(m.completed?ui[17]:t[12],async()=>{await api('material/'+m.id+'/complete',{completed:!m.completed});await refresh()},!m.completed);if(m.completed){b.prepend(lineIcon(studentLinePaths.check));b.classList.add('dy-material-completed')}d.append(b)}container.append(d)}
const practiceWords={ua:['Мої тренування','Доступно з','Без додаткового обладнання','Додатковий інвентар','Усі тренування','Попереднє тренування','Наступне тренування','Мій прогрес','Мій шлях','Відкрито за графіком','Твій прогрес','Підготовка','Тренування виконано','Ще один крок до себе!','Опис та рекомендації','Доступні для практики'],en:['My sessions','Available from','No additional equipment','Additional equipment','All sessions','Previous session','Next session','My progress','My journey','Released by schedule','Your progress','Preparation','Session completed','One more step towards yourself!','Description and guidance','Ready to practise'],fr:['Mes séances','Disponible dès le','Aucun matériel supplémentaire','Matériel supplémentaire','Toutes les séances','Séance précédente','Séance suivante','Mes progrès','Mon parcours','Ouvertes selon le calendrier','Vos progrès','Préparation','Séance terminée','Un pas de plus vers soi !','Description et recommandations','Prêtes à pratiquer']}[lang];
const shortDate=x=>new Intl.DateTimeFormat(lang==='ua'?'uk-UA':lang,{day:'2-digit',month:'2-digit',year:'2-digit',timeZone:'Europe/Paris'}).format(new Date(x*1000));
const future=l=>l.unlock!=null&&l.unlock>Date.now()/1000;
const extraEquipment=l=>String(l.equipment||'').replace(/^(?:Дод\.\s*обладнання|Додаткове обладнання|Обладнання|Інвентар|Equipment|Matériel)\s*:\s*/i,'').split(/\s*·\s*|,|;/).map(x=>x.trim()).filter(x=>x&&!inventory[0][1].some(n=>n.toLowerCase()===x.toLowerCase().replace(/[.!]$/,''))).join(' · ');
function meter(label,n,total,color){const wrap=el('div','dy-meter'),row=el('div','dy-meter-label'),pct=total?Math.min(100,n/total*100):0;row.append(el('span','',label),el('strong','',`${n}/${total} · ${Number(pct.toFixed(1)).toLocaleString(lang==='ua'?'uk-UA':lang)}%`));const bar=el('div','dy-progress'),fill=el('span');bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuenow',String(pct));fill.style.width=pct+'%';fill.style.background=color;bar.append(fill);wrap.append(row,bar);return wrap}
function openSession(id){studentTab='training';selected=id;render();if(!compact())requestAnimationFrame(()=>document.querySelector('#dy-detail')?.scrollIntoView({block:'nearest'}))}
function releaseCalendar(container){const group=panel();group.classList.add('dy-rhythm');group.append(el('h3','',practiceWords[8]));const grid=el('div','dy-rhythm-grid');for(let w=1;w<=8;w++){grid.append(el('span','dy-rhythm-week',t[7]+' '+w));for(let d=0;d<5;d++){const l=model.lessons.find(x=>x.id===(w-1)*5+d+1);const state=l?.completed?'done':l?.available?'open':'locked';const c=el('button','dy-rhythm-dot '+state,l?.completed?'✓':String((w-1)*5+d+1));c.type='button';c.disabled=!l?.available;c.setAttribute('aria-label',`${ui[1]} ${l?.id||((w-1)*5+d+1)} · ${l?.completed?t[13]:l?.available?t[9]:l&&future(l)?practiceWords[1]+' '+shortDate(l.unlock):t[11]}`);c.title=c.getAttribute('aria-label');if(l?.available)c.onclick=()=>openSession(l.id);grid.append(c)}const rest=el('span','dy-rhythm-rest');rest.title=ui[19];rest.setAttribute('aria-label',ui[6]);rest.append(el('i'),el('i'));grid.append(rest)}const legend=el('div','dy-calendar-legend');cms.statuses.forEach((v,i)=>{const chip=el('span','dy-calendar-key');chip.append(el('i',['done','open','locked','rest'][i]),el('span','',v));legend.append(chip)});group.append(grid,legend);container.append(group)}

let clerk,model,selected=null;const errors={club_invalid_video:({ua:'Перевір посилання на відео та обрану відеоплатформу.',en:'Check the video link and selected platform.',fr:'Vérifiez le lien vidéo et la plateforme choisie.'}[lang]),invalid_video:({ua:'Встав коректне посилання YouTube або ID відео.',en:'Enter a valid YouTube link or video ID.',fr:'Saisissez un lien YouTube ou un identifiant valide.'}[lang]),login:t[1],verify_email:t[42],private_video_required:t[39],already_enrolled:t[40],invite_failed:t[41],stream_setup:t[43],locked:t[10],unpublished:t[11],setup:t[0],invalid_meet:({ua:'Встав посилання https://meet.google.com/xxx-xxxx-xxx',en:'Enter a valid Google Meet link.',fr:'Saisissez un lien Google Meet valide.'}[lang]),invalid_paris_time:({ua:'Обери коректну та однозначну дату за часом Парижа.',en:'Choose a valid, unambiguous Paris time.',fr:'Choisissez une heure de Paris valide.'}[lang]),club_slot_exists:({ua:'На цю дату і час уже є заняття.',en:'A session already exists at that time.',fr:'Une séance existe déjà à cette heure.'}[lang]),club_user_not_found:({ua:'Не знайдено зареєстрованого учасника з підтвердженим email.',en:'No registered member with a verified email found.',fr:'Aucun membre inscrit avec e-mail vérifié.'}[lang]),club_not_started:({ua:'Вхід відкривається за 15 хв до заняття.',en:'Entry opens 15 minutes before the session.',fr:'L’entrée ouvre 15 minutes avant la séance.'}[lang]),club_recording_expired:({ua:'Минуло 90 днів від дати запису.',en:'The recording is older than 90 days.',fr:'La vidéo a plus de 90 jours.'}[lang])};
async function api(path,body,publicCall=false){const h={};if(!publicCall){const token=await clerk.session?.getToken();if(!token)throw Error(t[1]);h.Authorization='Bearer '+token}if(body!==undefined)h['Content-Type']='application/json';const r=await fetch('/api/cabinet/'+path,{method:body===undefined?'GET':'POST',headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});let d;try{d=await r.json()}catch{throw Error(t[36])}if(!r.ok)throw Object.assign(Error(d.error==='drafts_changed'?bulkWords.changed:d.error==='access_changed'?accessWords[6]:errors[d.error]||t[36]),{code:d.error});return d}
function loadScript(src,key){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';if(key)s.dataset.clerkPublishableKey=key;s.onload=ok;s.onerror=no;document.head.append(s)})}
async function init(){try{const c=await api('config',undefined,true);if(!c.enabled){app.replaceChildren(panel());app.firstChild.append(el('p','',t[0]),contact());return}await loadScript(c.issuer+'/npm/@clerk/ui@1/dist/ui.browser.js');await loadScript(c.issuer+'/npm/@clerk/clerk-js@6/dist/clerk.browser.js',c.key);clerk=window.Clerk;if(!window.__internal_ClerkUICtor)throw new Error("Clerk UI bundle unavailable");await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor}});if(clerk.session){await refresh()}else {try{sessionStorage.removeItem(localeStateKey)}catch{}auth(location.hash.includes('sign-up')?'up':'in')}}catch(e){console.error("[Domenica cabinet] Initialization failed",e?.name||"Error",e?.code||"");app.replaceChildren(panel());app.firstChild.append(el('p','',t[36]),btn(t[45],()=>location.reload(),true),contact())}}
function auth(mode){
 root.classList.add('dy-student-ui','dy-auth-page');
 root.classList.remove('dy-profile-page','roots-app');
 const crumbs=root.querySelector('.dy-student-crumbs');
 if(crumbs){crumbs.hidden=false;crumbs.replaceChildren(el('span','dy-crumb-separator','/'),el('span','',mode==='up'?t[2]:t[1]))}
 root.querySelector('.dy-student-account')?.replaceChildren();
 updateProfileLocaleLinks();
 app.replaceChildren();
 app.append(publicPracticePicker());
 const p=panel();p.classList.add('dy-auth');const nav=el('div','dy-row');const target=el('div','');target.id='dy-clerk';p.append(nav,target);app.append(p);const url=flowRoute()?flowUrl(flowRoute()).href:location.origin+location.pathname+(profileRoute()?'?view=profile':'');nav.append(btn(t[1],()=>switchAuth('in'),mode!=='up'),btn(t[2],()=>switchAuth('up'),mode==='up'));const options={routing:'hash',forceRedirectUrl:url,appearance:{variables:{colorPrimary:'#242B38',colorBackground:'#FFFFFF',colorText:'#242B38',borderRadius:'12px',fontFamily:'Manrope, Arial, sans-serif'}}};if(mode==='up')clerk.mountSignUp(target,options);else clerk.mountSignIn(target,options)}
function switchAuth(mode){const old=document.querySelector('#dy-clerk');if(old){try{clerk.unmountSignIn(old)}catch{}try{clerk.unmountSignUp(old)}catch{}}history.replaceState(null,'',location.pathname+location.search);auth(mode)}
let firstRefresh=true;
async function refresh(){model=await api('me?lang='+lang);if(!model.admin){saleReturned(api).catch(()=>{});saleRefunds(api).catch(()=>{});}if(firstRefresh){firstRefresh=false;localeRestore=takeLocaleNavigation();
 if(!localeRestore&&compact()){
   studentTab='training';
   const ready=model.lessons.filter(x=>x.available).sort((a,b)=>a.id-b.id);
   selected=(ready.find(x=>!x.completed)||ready.at(-1))?.id??null;
 }}render();if(!(model.admin&&studioMode)&&!(studentTab==='training'&&selected!==null))restoreLocaleScroll();}
// Preserve cabinet navigation only during an explicit locale change in this tab.
const localeStateKey='dy-cabinet-locale-navigation-v1';
let localeRestore=null;
function saveLocaleNavigation(event){
 const a=event.target.closest('a');
 if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!model||!clerk?.session)return;
 const url=new URL(a.href,location.href), match=url.pathname.match(/^\/(ua|en|fr)\/account\/?$/);
 if(url.origin!==location.origin||!match||match[1]===lang)return;
 const anchor=document.querySelector('#dy-detail')||document.querySelector('.dy-course-area')||document.querySelector('.dy-cms-body');
 try{sessionStorage.setItem(localeStateKey,JSON.stringify({to:match[1],email:model.email,at:Date.now(),practiceProduct,studioMode,studentTab,selected,openMaterial,adminTab,adminLesson,adminMaterial,y:window.scrollY,offset:anchor?window.scrollY-(anchor.getBoundingClientRect().top+window.scrollY):null}));}catch{}
}
function takeLocaleNavigation(){
 let v;try{v=JSON.parse(sessionStorage.getItem(localeStateKey)||'null');sessionStorage.removeItem(localeStateKey)}catch{return null}
 if(!v||v.to!==lang||v.email!==model.email||!Number.isFinite(v.at)||Date.now()-v.at>120000||Date.now()<v.at)return null;
 if(!model.admin&&model.state!=='active'&&model.club?.state!=='active')return null;
 studioMode=!!model.admin&&v.studioMode===true;practiceProduct=[BASE_ID,CLUB_ID].includes(v.practiceProduct)?v.practiceProduct:null;
 studentTab=['prep','training','library','progress'].includes(v.studentTab)?v.studentTab:'prep';
 selected=studentTab==='training'&&model.lessons?.some(l=>l.id===v.selected)?v.selected:null;
 openMaterial=['prep','library'].includes(studentTab)&&model.materials?.some(m=>m.id===v.openMaterial&&m.section===studentTab)?v.openMaterial:null;
 if(model.admin){adminTab=Number.isInteger(v.adminTab)&&v.adminTab>=0&&v.adminTab<=9?v.adminTab:0;adminLesson=Number.isInteger(v.adminLesson)&&v.adminLesson>=1&&v.adminLesson<=40?v.adminLesson:1;adminMaterial=Number.isInteger(v.adminMaterial)&&v.adminMaterial>=0?v.adminMaterial:0;adminLanguage=lang;}
 return v;
}
function restoreLocaleScroll(){
 const v=localeRestore;if(!v)return;localeRestore=null;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 const anchor=document.querySelector('#dy-detail')||document.querySelector('.dy-course-area')||document.querySelector('.dy-cms-body');
 const y=anchor&&Number.isFinite(v.offset)?anchor.getBoundingClientRect().top+window.scrollY+v.offset:v.y;
 if(Number.isFinite(y))window.scrollTo({top:Math.max(0,y),behavior:'instant'});
 }));
}
root.querySelector('.dy-top nav')?.addEventListener('click',e=>{if(e.target.closest('a')&&root.classList.contains('dy-studio-ui')&&!leaveRootEditor()){e.preventDefault();return}if(!e.defaultPrevented)saveLocaleNavigation(e)});

const studioProductCopy={
 ua:{title:'Мої практики',base:'ROOT.',club:'FLOW.',baseSub:'8 тижнів · 40 тренувань',clubSub:'3 тренування щотижня',active:'Доступ до',none:'Доступ не оформлено',expired:'Доступ завершився',upcoming:'Початок',clubPending:'Простір клубу готується. Розклад і записи з’являться після запуску.',clubTest:'Продаж клубу для всіх ще закритий. В тестовому режимі доступний лише дозволеній адресі.',newClub:'+ Новий абонемент',membership:'Абонемент',product:'Продукт',clubCount:'Абонементів клубу',noOffers:'Наразі немає доступних тарифів.'},
 en:{title:'My practices',base:'ROOT.',club:'FLOW.',baseSub:'8 weeks · 40 sessions',clubSub:'3 live sessions weekly',active:'Access until',none:'No access yet',expired:'Access ended',upcoming:'Starts',clubPending:'The club space is being prepared. Schedule and recordings will appear at launch.',clubTest:'Public club sales are closed. Test sales are limited to the approved address.',newClub:'+ New membership',membership:'Membership',product:'Product',clubCount:'Club memberships',noOffers:'No offers are currently available.'},
 fr:{title:'Mes pratiques',base:'ROOT.',club:'FLOW.',baseSub:'8 semaines · 40 séances',clubSub:'3 séances en direct par semaine',active:'Accès jusqu’au',none:'Aucun accès',expired:'Accès terminé',upcoming:'Début',clubPending:'L’espace club est en préparation. Le planning et les enregistrements seront disponibles au lancement.',clubTest:'La vente publique du club est fermée. Les tests sont réservés à l’adresse autorisée.',newClub:'+ Nouvel abonnement',membership:'Abonnement',product:'Produit',clubCount:'Abonnements club',noOffers:'Aucune offre disponible actuellement.'}
}[lang];
const BASE_ID='healthy-body-stage-1',CLUB_ID='movement-club';
let practiceProduct=null;
function statusLabel(v){const c=studioProductCopy;return v?.state==='active'?c.active+' '+date(v.end):v?.state==='upcoming'?c.upcoming+' '+date(v.start):v?.state==='expired'||v?.state==='revoked'?c.expired:c.none}
const lifeMore={ua:'Дізнатися більше',en:'Learn more',fr:'En savoir plus'}[lang];
// Use the original Astro component, including its SVG and native animation CSS.
const seenMarks=new Set();
function originalMark(kind){
 const mark=root.querySelector('#dy-mark-'+kind)?.content.firstElementChild?.cloneNode(true);
 if(!mark)return el('span','dy-practice-mark');
 mark.classList.add('dy-practice-mark');
 mark.removeAttribute('data-detail-reveal');
 if(kind==='life'||seenMarks.has(kind)||matchMedia('(prefers-reduced-motion: reduce)').matches)return mark;
 const play=()=>{
  if(!mark.isConnected||seenMarks.has(kind))return;
  seenMarks.add(kind);mark.classList.add('is-seen');
  for(const leaf of mark.querySelectorAll('[data-leaf-delay]')){
   const anim=leaf.querySelector('animateTransform');
   try{anim?.beginElementAt?.(Number(leaf.dataset.leafDelay))}catch{}
  }
 };
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();play()}else if(!mark.isConnected)observer.disconnect()});
  requestAnimationFrame(()=>{if(mark.isConnected)observer.observe(mark)});
 }else requestAnimationFrame(play);
 return mark;
}
function productTitle(tag,title){const name=el(tag,'dy-product-name',title.replace(/[.•]$/,''));const dot=el('span','dy-product-dot','•');dot.setAttribute('aria-hidden','true');name.append(dot);return name}
const profileCopy={
 ua:{title:'Мій профіль',name:"Ім'я",close:'Закрити',saved:"Ім'я збережено",empty:'Наразі немає доступних тарифів.'},
 en:{title:'My profile',name:'First name',close:'Close',saved:'Name saved',empty:'No offers are currently available.'},
 fr:{title:'Mon profil',name:'Prénom',close:'Fermer',saved:'Prénom enregistré',empty:'Aucune offre disponible actuellement.'}
}[lang];
function displayName(){return clerk?.user?.firstName||clerk?.user?.fullName||model.email}
function profileEnabled(){return root.classList.contains('dy-student-ui')&&!model.admin}
let profileProduct=null;
function profileRoute(){return new URL(location.href).searchParams.get('view')==='profile'}
function profileUrl(open){const url=new URL(location.href);if(open)url.searchParams.set('view','profile');else url.searchParams.delete('view');return url}
function updateProfileLocaleLinks(){for(const link of root.querySelectorAll('.dy-top nav a')){const url=new URL(link.href,location.href);if(profileRoute())url.searchParams.set('view','profile');else url.searchParams.delete('view');link.href=url.pathname+url.search}}
function openStudentProfile(product=practiceProduct){
 if(!profileEnabled()||!clerk?.user)return;
 profileProduct=product===CLUB_ID?CLUB_ID:BASE_ID;
 if(profileRoute())return;
 history.pushState({dyProfileFromCabinet:true},'',profileUrl(true));
 render();window.scrollTo(0,0);app.querySelector('#dy-profile-title')?.focus({preventScroll:true});
}
function closeStudentProfile(){
 if(profileRoute()&&history.state?.dyProfileFromCabinet){history.back();return}
 if(profileRoute())history.replaceState(null,'',profileUrl(false));
 render();window.scrollTo(0,0);root.querySelector('.dy-profile-trigger')?.focus({preventScroll:true});
}
window.addEventListener('popstate',()=>{if(model&&clerk?.session&&!model.admin&&!compact()){const flow=app.querySelector('.dy-flow-library');if(flow&&!profileRoute()&&(flowRoute()||flow.classList.contains('dy-flow-view-open'))){flow.dispatchEvent(new Event('dy-flow-route'));return}render();window.scrollTo(0,0)}});
function renderStudentProfile(){
 const page=el('section','dy-student-profile');page.setAttribute('aria-labelledby','dy-profile-title');
 const inner=el('div','dy-profile-inner'),head=el('div','dy-profile-head'),title=el('h1','',profileCopy.title);title.id='dy-profile-title';title.tabIndex=-1;
 const close=btn(({ua:'← До кабінету',en:'← Back to account',fr:'← Retour à mon espace'}[lang]),closeStudentProfile);head.append(title,close);inner.append(head);
 const msg=el('p','dy-message dy-profile-feedback');msg.id='dy-profile-notice';msg.hidden=true;msg.setAttribute('role','status');
 const identity=panel();identity.classList.add('dy-profile-identity');
 const nameSlot=el('div','dy-profile-name-slot');
 const nameCopy={ua:['Редагувати ім’я','Скасувати','Не вказано'],en:['Edit name','Cancel','Not set'],fr:['Modifier le prénom','Annuler','Non renseigné']}[lang];
 let savedName=clerk.user.firstName||'',saving=false,feedbackTimer=null;
 function resetMessage(){clearTimeout(feedbackTimer);msg.hidden=true;msg.textContent='';msg.classList.remove('dy-error')}
 function showName(focus=false){
  const read=el('div','dy-profile-name-read'),label=el('span','dy-profile-email-label',profileCopy.name+':'),value=el('span','dy-profile-name-value',savedName||nameCopy[2]);
  const edit=el('button','dy-profile-name-edit');edit.type='button';edit.setAttribute('aria-label',nameCopy[0]);edit.title=nameCopy[0];
  edit.append(lineIcon('<path d="m15 5 4 4M4 20l5-1 11-11a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0L5 15z"/>'));
  edit.onclick=()=>showEdit();read.append(label,value,edit);nameSlot.replaceChildren(read);if(focus)edit.focus();
 }
 function showEdit(){
  resetMessage();const form=el('form','dy-profile-name-form'),label=el('label','',profileCopy.name),input=el('input');input.type='text';input.name='firstName';input.autocomplete='given-name';input.maxLength=80;input.required=true;input.value=savedName;label.append(input);
  const actions=el('div','dy-profile-name-actions'),save=el('button','dy-btn primary',t[25]),cancel=el('button','dy-btn',nameCopy[1]);save.type='submit';cancel.type='button';cancel.onclick=()=>{if(!saving){resetMessage();showName(true)}};
  actions.append(save,cancel);form.append(label,actions);nameSlot.replaceChildren(form);input.focus();input.select();
  form.addEventListener('keydown',e=>{if(e.key==='Escape'&&!saving){e.preventDefault();cancel.click()}});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(saving)return;const name=input.value.trim();if(!name){input.focus();return}
   if(name===savedName){resetMessage();showName(true);return}
   saving=true;save.disabled=cancel.disabled=input.disabled=true;resetMessage();
   try{
    const updated=await clerk.user.update({firstName:name});savedName=updated.firstName||name;
    const trigger=root.querySelector('.dy-profile-trigger');if(trigger)trigger.textContent=savedName;
    if(nameSlot.isConnected){showName(true);notice(profileCopy.saved);const success=msg.textContent;feedbackTimer=setTimeout(()=>{if(msg.isConnected&&!msg.classList.contains('dy-error')&&msg.textContent===success)resetMessage()},3500)}
   }catch(err){if(nameSlot.isConnected){notice(err?.errors?.[0]?.longMessage||err?.message||t[36],true);input.disabled=false;input.focus()}}
   finally{saving=false;save.disabled=cancel.disabled=input.disabled=false}
  });
 }
 showName();
 const emailSlot=el('div','dy-profile-email-slot');
 const emailCopy={
  ua:{label:'Електронна пошта',edit:'Змінити пошту',new:'Нова електронна пошта',send:'Надіслати код',code:'Код підтвердження',confirm:'Підтвердити',sent:'Введи код, надісланий на нову пошту.',failed:'Не вдалося надіслати код. Спробуй пізніше.',invalid:'Не вдалося підтвердити пошту. Перевір код або запроси новий.',same:'Вкажи іншу адресу.',saved:'Пошту змінено.'},
  en:{label:'Email address',edit:'Change email',new:'New email address',send:'Send code',code:'Verification code',confirm:'Confirm',sent:'Enter the code sent to your new email.',failed:'Could not send a code. Try again later.',invalid:'Could not verify the email. Check the code or request a new one.',same:'Enter a different address.',saved:'Email changed.'},
  fr:{label:'Adresse e-mail',edit:'Modifier l’e-mail',new:'Nouvelle adresse e-mail',send:'Envoyer le code',code:'Code de confirmation',confirm:'Confirmer',sent:'Saisissez le code envoyé à votre nouvelle adresse.',failed:'Impossible d’envoyer le code. Réessayez plus tard.',invalid:'Impossible de confirmer l’adresse. Vérifiez le code ou demandez-en un nouveau.',same:'Saisissez une autre adresse.',saved:'Adresse modifiée.'}
 }[lang];
 const pencil='<path d="m15 5 4 4M4 20l5-1 11-11a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0L5 15z"/>';
 function showEmail(focus=false){
  const read=el('div','dy-profile-email-read'),edit=el('button','dy-profile-name-edit');
  edit.type='button';edit.title=emailCopy.edit;edit.setAttribute('aria-label',emailCopy.edit);edit.append(lineIcon(pencil));
  edit.onclick=()=>editEmail();read.append(el('span','dy-profile-email-label',emailCopy.label+':'),el('span','dy-profile-email-value',model.email),edit);emailSlot.replaceChildren(read);if(focus)edit.focus();
 }
 function editEmail(){
  const form=el('form','dy-profile-email-form'),label=el('label','',emailCopy.new),input=el('input');input.type='email';input.autocomplete='email';input.required=true;input.maxLength=254;label.append(input);
  const local=el('p','dy-profile-feedback');local.setAttribute('role','status');local.hidden=true;
  const actions=el('div','dy-profile-name-actions'),submit=el('button','dy-btn primary',emailCopy.send),cancel=el('button','dy-btn',nameCopy[1]);submit.type='submit';cancel.type='button';actions.append(submit,cancel);form.append(label,actions,local);
  let busy=false,challengeId=null,requestedEmail='';
  const feedback=(message,error=false)=>{local.hidden=false;local.textContent=message;local.classList.toggle('dy-error',error)};
  const codeLabel=el('label','',emailCopy.code),code=el('input');code.type='text';code.autocomplete='one-time-code';code.inputMode='numeric';code.maxLength=12;codeLabel.append(code);
  const setBusy=value=>{busy=value;submit.disabled=cancel.disabled=input.disabled=code.disabled=value};
  const reset=()=>{if(busy)return;showEmail(true)};
  cancel.onclick=reset;form.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){e.preventDefault();reset()}});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;setBusy(true);local.hidden=true;
   try{
    if(!challengeId){
     const email=input.value.trim();if(email.toLowerCase()===String(model.email).toLowerCase()){feedback(emailCopy.same,true);return}
     // Server must authenticate, rate-limit and bind this challenge to this student.
     const result=await api('profile/email/request',{email});
     if(!result?.challengeId||typeof result.challengeId!=='string')throw Error('missing_challenge');
     if(!form.isConnected)return;
     challengeId=result.challengeId;requestedEmail=email;input.readOnly=true;code.required=true;form.insertBefore(codeLabel,actions);submit.textContent=emailCopy.confirm;feedback(emailCopy.sent);code.disabled=false;code.focus();
    }else{
     // Only a successful server confirmation may change the displayed/account address.
     const result=await api('profile/email/confirm',{challengeId,code:code.value.trim()});
     if(result?.verified!==true||String(result.email||'').toLowerCase()!==requestedEmail.toLowerCase())throw Error('unconfirmed');
     const latest=await api('me?lang='+lang);
     if(String(latest.email||'').toLowerCase()!==requestedEmail.toLowerCase())throw Error('not_persisted');
     model=latest;if(form.isConnected){render();notice(emailCopy.saved)}
    }
   }catch{if(form.isConnected)feedback(challengeId?emailCopy.invalid:emailCopy.failed,true)}
   finally{setBusy(false)}
  });
  emailSlot.replaceChildren(form);input.focus();
 }
 showEmail();
 identity.append(nameSlot,emailSlot,msg);inner.append(identity);
 const heading=el('h3','dy-profile-access-heading',({ua:'Доступ до практик',en:'Practice access',fr:'Accès aux pratiques'}[lang])),tabs=el('div','dy-profile-tabs'),sales=el('section','dy-profile-sales');inner.append(heading,tabs,sales);page.append(inner);app.append(page);
 const accessAction={ua:['Придбати доступ','Продовжити доступ'],en:['Buy access','Extend access'],fr:['Acheter l’accès','Prolonger l’accès']}[lang];
 function productAction(id){if(id==='life')return lifeMore;const state=id===CLUB_ID?model.club?.state:model.state;if(state==='upcoming')return clubAccessCopy.starts+' '+date(id===CLUB_ID?model.club.start:model.start);return accessAction[state==='active'||id===CLUB_ID&&['expired','revoked'].includes(state)?1:0]}
 function accessHeading(id){const name=id===BASE_ID?'ROOT':id===CLUB_ID?'FLOW':'LIFE',d=el('div','dy-profile-access-path');d.append(productTitle('span',name),lineIcon(studentLinePaths.arrow),el('span','',productAction(id)));return d}

 const buttons=[];
 async function select(id){
  profileProduct=id;
  for(const [key,b] of buttons){b.classList.toggle('is-selected',key===id);b.setAttribute('aria-pressed',String(key===id))}
  const target=el('div','dy-profile-sales-content');sales.replaceChildren(target);target.append(el('p','dy-muted',clubAccessCopy.loading));
  try{
   target.replaceChildren(accessHeading(id));
   if(id===BASE_ID||id===CLUB_ID&&model.club?.state==='active'){await loadStudentSales(target,id,true)}
   else if(id===CLUB_ID){
    const offers=el('div','dy-profile-offers'),history=el('div','dy-profile-orders');target.append(offers,history);
    if(model.club?.state==='upcoming')offers.append(el('p','dy-muted',clubAccessCopy.starts+' '+date(model.club.start)),contact());
    else await loadClubOffers(offers,{preview:false,renew:['expired','revoked'].includes(model.club?.state)});
    await loadClubHistory(history,true);
   }else{const link=el('a','dy-btn',lifeMore+' ↗');link.href=root.dataset.lifeHref;target.append(link)}
  }catch(e){if(target.isConnected)target.append(el('p','dy-error',e.message||t[36]),btn(clubAccessCopy.retry,()=>select(id)))}
 }
 for(const [id,name] of [[BASE_ID,'ROOT'],[CLUB_ID,'FLOW'],['life','LIFE']]){const b=btn(name,()=>select(id));b.classList.add('dy-profile-product',name.toLowerCase());b.replaceChildren(originalMark(name.toLowerCase()),productTitle('span',name));buttons.push([id,b]);tabs.append(b)}
 select(profileProduct|| (practiceProduct===CLUB_ID?CLUB_ID:BASE_ID));
}
function profilePurchase(){return btn(salesWords[20],()=>openStudentProfile(),true)}
function studentHeader(row,enabled){
 root.classList.toggle('dy-student-ui',enabled);
 const crumbs=root.querySelector('.dy-student-crumbs');
 if(crumbs){crumbs.hidden=!enabled;crumbs.replaceChildren();if(enabled&&profileRoute()&&!model.admin){crumbs.append(el('span','dy-crumb-separator','/'),el('span','',profileCopy.title))}else if(enabled){const product=practiceProduct===CLUB_ID?studioProductCopy.club:studioProductCopy.base;const section=practiceProduct===CLUB_ID?'':ui[['prep','training','library','progress'].indexOf(studentTab)]||'';crumbs.append(el('span','dy-crumb-separator','/'),productTitle('span',product));if(section)crumbs.append(el('span','dy-crumb-separator','/'),el('span','',section))}}
 const slot=root.querySelector('.dy-student-account');
 if(enabled&&slot){const name=row.querySelector('span');if(name){if(model.admin)name.textContent=displayName();else{const trigger=btn(displayName(),()=>openStudentProfile());trigger.className='dy-profile-trigger';trigger.title=profileCopy.title;if(profileRoute())trigger.setAttribute('aria-current','page');name.replaceWith(trigger)}}slot.replaceChildren(row)}
 else {slot?.replaceChildren();root.querySelector('.dy-heading').append(row)}
}
function lifeCard(){const card=el('a','dy-practice-card life');card.href=root.dataset.lifeHref;const symbol=originalMark('life');const content=el('span','dy-practice-copy');content.append(productTitle('strong','LIFE'),el('span','dy-practice-status',lifeMore+' ↗'));const lock=el('span','dy-practice-indicator');lock.setAttribute('aria-hidden','true');lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';card.append(symbol,content,lock);return card}
function publicPracticePicker(){
 const c=studioProductCopy,grid=el('div','dy-practice-picker');
 const copy={
  ua:['8 тижнів · 40 тренувань','12 тренувань на місяць','Живі заняття онлайн'],
  en:['8 weeks · 40 sessions','12 sessions per month','Live online sessions'],
  fr:['8 semaines · 40 séances','12 séances par mois','Séances en direct']
 }[lang];
 for(const [i,kind,variant] of [[0,'root','base'],[1,'flow','club'],[2,'life','life']]){
  const card=el('a','dy-practice-card '+variant);card.href=root.dataset[kind+'Href'];
  const content=el('span','dy-practice-copy');content.append(productTitle('strong',kind.toUpperCase()),el('span','dy-practice-status',copy[i]),el('span','dy-public-learn',lifeMore+' ↗'));
  card.append(originalMark(kind),content);grid.append(card)
 }
 const wrap=el('section','dy-practice-switch');wrap.setAttribute('aria-label',c.title);wrap.append(grid);return wrap;
}
function practicePicker(){
 const c=studioProductCopy,grid=el('div','dy-practice-picker'),studentUI=!compact();
 const base={state:model.state,start:model.start,end:model.end};
 if(practiceProduct===null)practiceProduct=model.club?.state==='active'&&model.state!=='active'?CLUB_ID:BASE_ID;
 for(const [id,title,sub,access] of [[BASE_ID,c.base,c.baseSub,base],[CLUB_ID,c.club,c.clubSub,model.club]]){
  const card=el('button','dy-practice-card '+(id===CLUB_ID?'club':'base'));card.type='button';card.setAttribute('aria-pressed',String(practiceProduct===id));
  const symbol=studentUI?originalMark(id===BASE_ID?'root':'flow'):el('span','dy-practice-mark');symbol.setAttribute('aria-hidden','true');
  if(!studentUI)symbol.innerHTML=id===BASE_ID?'<svg viewBox="0 0 120 90" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M23 30 C43 17 65 43 97 30 M23 45 C43 32 65 58 97 45 M23 60 C43 47 65 73 97 60"/></svg>':'<svg viewBox="0 0 80 80"><path d="M35 17C26 27 17 38 13 48H35Z" fill="#242B38"/><path d="M40 7V48H70C67 32 54 17 40 7Z" fill="#F2B500"/><path d="M9 55Q37 60 73 52L63 64H23Z" fill="#242B38"/></svg>';
  const content=el('span','dy-practice-copy');content.append(studentUI?productTitle('strong',title):el('strong','',title),el('small','',sub),el('span','dy-practice-status',statusLabel(access)));card.append(symbol,content);if(studentUI&&practiceProduct===id&&access?.state==='active'){const indicator=el('span','dy-practice-indicator');indicator.append(lineIcon(studentLinePaths.check));indicator.setAttribute('aria-hidden','true');card.append(indicator)}card.onclick=()=>{practiceProduct=id;selected=null;openMaterial=null;render()};grid.append(card)
 }
 if(studentUI)grid.append(lifeCard());const wrap=el('section','dy-practice-switch');wrap.append(el('h2','',c.title),grid);return wrap;
}
const clubAccessCopy={
 ua:{join:'Приєднуйся до клубу',renew:'Повернись до регулярної практики',upcoming:'До зустрічі на тренуваннях!',starts:'Твій абонемент починається',benefits:'Заняття наживо українською та записи протягом 90 днів.',unavailable:'Онлайн-оформлення поки недоступне.',preview:'Оплата доступна в кабінеті учасника.',cta:'Приєднатися',renewCta:'Продовжити',loading:'Перевіряємо доступні тарифи…',error:'Не вдалося завантажити тарифи.',retry:'Повторити'},
 en:{join:'Join the club',renew:'Return to regular practice',upcoming:'See you in class!',starts:'Your membership begins',benefits:'Live sessions in Ukrainian and recordings available for 90 days.',unavailable:'Online enrollment is not available yet.',preview:'Payment is available in the member’s account.',cta:'Join',renewCta:'Renew',loading:'Checking available offers…',error:'Could not load offers.',retry:'Retry'},
 fr:{join:'Rejoindre le club',renew:'Retrouver une pratique régulière',upcoming:'À bientôt en séance !',starts:'Votre abonnement commence le',benefits:'Séances en direct en ukrainien et enregistrements disponibles pendant 90 jours.',unavailable:'L’inscription en ligne n’est pas encore disponible.',preview:'Le paiement est disponible dans l’espace membre.',cta:'Rejoindre',renewCta:'Renouveler',loading:'Vérification des offres…',error:'Impossible de charger les offres.',retry:'Réessayer'}
}[lang]||{};
function renderClub(){
 const state=model.club?.state,preview=!!model.admin,c=clubAccessCopy;
 if(state!=='active'){
  const card=el('div','dy-club-access'),copy=el('div','dy-club-access-copy'),offers=el('div','dy-club-access-offers');
  const upcoming=state==='upcoming',renew=state==='expired'||state==='revoked';
  copy.append(el('h3','',upcoming?c.upcoming:renew?c.renew:c.join),el('p','dy-muted',upcoming?c.starts+' '+date(model.club.start)+'.':c.benefits));
  if(!preview&&flowRoute()){const w=({ua:{expired:'Термін доступу до цього тренування завершився.',locked:'Це тренування доступне лише з активною підпискою FLOW.',back:'До записів FLOW'},en:{expired:'Access to this workout has expired.',locked:'This workout requires an active FLOW membership.',back:'Back to FLOW recordings'},fr:{expired:'L’accès à cette séance a expiré.',locked:'Cette séance nécessite un abonnement FLOW actif.',back:'Retour aux vidéos FLOW'}})[lang];copy.prepend(el('p','dy-muted',renew?w.expired:w.locked));copy.append(btn(w.back,()=>{history.replaceState(null,'',flowUrl());render()}));}
  card.append(copy,offers);app.append(card);
  if(upcoming){offers.append(contact())}
  else if(profileEnabled())offers.append(profilePurchase());
  else loadClubOffers(offers,{preview,renew}).catch(()=>{});
  if(!preview&&!profileEnabled()){const orders=el('div','dy-club-extras');app.append(orders);loadClubHistory(orders).catch(()=>{})}
  return;
 }
 const space=el('div','dy-club-shell');app.append(space);
 renderClubSpace(space,{lang,api,notice,active:true,admin:preview,videoFrame,accessEnd:preview?null:model.club?.end,resumeScope:clerk?.user?.id||model.email}).catch(e=>{if(space.isConnected)space.append(el('p','dy-error',e.message))});
 if(!preview&&!profileEnabled()){const extra=el('div','dy-club-extras');app.append(extra);loadStudentSales(extra,CLUB_ID).catch(()=>{})}
}
async function loadClubOffers(target,{preview,renew}){
 const c=clubAccessCopy;
 target.replaceChildren(el('small','dy-muted',c.loading));
 try{
  const result=await api('sales/products?lang='+lang);
  if(!target.isConnected)return;
  const offers=result.products.filter(x=>(x.course_id||BASE_ID)===CLUB_ID);
  target.replaceChildren();
  if(!offers.length){target.append(el('small','dy-muted',c.unavailable),contact());return}
  for(const product of offers){
   if(preview){
    const row=el('div','dy-club-offer');
    row.append(el('strong','dy-club-price',salesMoney(product.price_minor,product.currency)),el('small','dy-muted',product.access_days+' '+salesWords[7]),el('small','dy-muted',c.preview));target.append(row);
   }else target.append(paymentCard(product,{compact:true,label:renew?c.renewCta:c.cta}));
  }
 }catch(e){
  if(target.isConnected)target.replaceChildren(el('small','dy-muted',c.error),btn(c.retry,()=>loadClubOffers(target,{preview,renew})),contact());
 }
}
async function loadClubHistory(target,profile=false){
 const result=await api('sales/orders');
 if(!target.isConnected)return;
 const orders=result.orders.filter(x=>(x.course_id||BASE_ID)===CLUB_ID);
 if(orders.length){const d=el('details');d.append(el('summary','',salesWords[12]),el('p','dy-muted',salesWords[15]),studentOrderCards(orders));target.append(d)}else if(profile)target.append(el('h3','',salesWords[12]),el('p','dy-muted',salesWords[13]))
}

const installed=matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
const labels={ua:['Профіль','Опис заняття','Тиждень','План','Заняття','Знання','Прогрес'],en:['Profile','Session notes','Week','Prepare','Sessions','Library','Progress'],fr:['Profil','Conseils','Semaine','Préparer','Séances','Infos','Progrès']}[lang];
let weekView=0;
function compact(){return installed && !model.admin && model.state==='active' && practiceProduct!==CLUB_ID}
root.addEventListener('pointerdown',e=>{
 const grid=root.querySelector('.dy-segment-grid');
 if(grid&&!e.target.closest('.dy-segment')){const tip=grid.querySelector(':scope > .dy-segment-tip');if(tip)tip.hidden=true}
});
function compactStudentProgress(target,percent,released){
 const week=Math.max(1,Math.min(8,Math.ceil(released/5))),lessons=new Map(model.lessons.map(l=>[l.id,l])),next=Array.from({length:40},(_,i)=>i+1).find(id=>!lessons.get(id)?.completed);
 const text={ua:{week:'Тиждень '+week+' із 8',count:model.completed+' з 40 тренувань',open:'Відкрити'},en:{week:'Week '+week+' of 8',count:model.completed+' of 40 sessions',open:'Open'},fr:{week:'Semaine '+week+' sur 8',count:model.completed+' séances sur 40',open:'Ouvrir'}}[lang];
 const row=el('div','dy-student-progress-label'),value=el('span','dy-segment-percent');
 const format=p=>Number(p.toFixed(1)).toLocaleString(lang==='ua'?'uk-UA':lang)+'%';
 value.textContent=format(percent);const count=el('span','dy-segment-count');count.append(document.createTextNode(text.count+' · '),value);row.append(el('span','',text.week),count);
 const animated=celebrateId!=null&&lessons.get(celebrateId)?.completed&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(animated){const from=Math.max(0,percent-2.5);value.textContent=format(from);let start;const tick=now=>{if(!value.isConnected)return;if(start===undefined)start=now;const f=Math.min(1,(now-start)/400);value.textContent=format(from+(percent-from)*f);if(f<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
 const grid=el('div','dy-segment-grid');grid.setAttribute('aria-label',text.week+' · '+text.count+' · '+format(percent));
 const tip=el('span','dy-segment-tip');tip.setAttribute('aria-hidden','true');tip.hidden=true;
 let tipOwner=null,hovered=null,keyboardFocused=null,lastPointer='';
 function hideTip(){tipOwner=null;tip.hidden=true}
 function showTip(b){
  tipOwner=b;tip.textContent=b.getAttribute('aria-label');tip.hidden=false;
  const r=b.getBoundingClientRect(),g=grid.getBoundingClientRect();
  tip.style.left=Math.max(0,Math.min(grid.clientWidth-tip.offsetWidth,r.left-g.left+(r.width-tip.offsetWidth)/2))+'px';
  tip.style.top=(r.top-g.top-tip.offsetHeight-3)+'px';
 }
 grid.addEventListener('focusout',e=>{if(!grid.contains(e.relatedTarget)){keyboardFocused=null;hovered=null;hideTip()}});
 grid.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){hovered=null;hideTip()}});

 for(let w=0;w<8;w++){
  const group=el('div','dy-segment-week'),track=el('div','dy-segment-track');
  for(let d=0;d<5;d++){
   const id=w*5+d+1,l=lessons.get(id),state=l?.completed?'done':id===next?'next':'future';
   const b=el('button','dy-segment '+state+(animated&&id===celebrateId?' filling':'')+(animated&&id===next?' pulsing':''));b.type='button';
   const status=l?.available?text.open:l&&future(l)?practiceWords[1]+' '+shortDate(l.unlock):t[11];
   b.setAttribute('aria-label',(l?.title||t[8]+' '+id)+' · '+status);b.setAttribute('aria-disabled',String(!l?.available));b.append(el('span','dy-segment-fill'));
   b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&matchMedia('(any-hover: hover)').matches){hovered=b;showTip(b)}});
   b.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&hovered===b){hovered=null;if(keyboardFocused?.matches(':focus-visible'))showTip(keyboardFocused);else hideTip()}});
   b.addEventListener('pointerdown',e=>{lastPointer=e.pointerType;keyboardFocused=null;hideTip()});
   b.addEventListener('focus',()=>{if(b.matches(':focus-visible')){keyboardFocused=b;if(!hovered)showTip(b)}});
   b.addEventListener('blur',()=>{if(keyboardFocused===b)keyboardFocused=null;if(tipOwner===b&&hovered!==b)hideTip()});
   b.addEventListener('keydown',e=>{if(e.key==='Escape'){keyboardFocused=null;hideTip()}});
   b.addEventListener('click',e=>{if(l?.available){hideTip();openSession(id)}else if(e.detail===0||lastPointer==='touch'||matchMedia('(hover: none)').matches){showTip(b)}else hideTip()});
   track.append(b)
  }
  group.append(track,el('span','dy-segment-week-number',String(w+1)));grid.append(group)
 }
 grid.append(tip);target.classList.add('dy-student-progress');target.append(row,grid);
}
function render(){
 root.classList.remove('dy-auth-page','dy-flow-view');
 root.classList.toggle('dy-studio-ui',!!model.admin&&studioMode);
 if(!model.admin&&!profileRoute()&&flowRoute())practiceProduct=CLUB_ID;
 root.classList.toggle('dy-profile-page',!model.admin&&!compact()&&profileRoute());
 updateProfileLocaleLinks();
 root.classList.toggle('roots-app',compact());
 if(compact())window.scrollTo({top:0,behavior:'instant'});
 app.replaceChildren();document.querySelector('.dy-account-inline')?.remove();const row=el('div','dy-account-inline');row.append(el('span','dy-muted',model.email),btn(t[14],async()=>{if(!leaveRootEditor())return;await clerk.signOut();location.reload()}));studentHeader(row,false);if(model.admin){if(studioMode){studioHeader(row);const admin=el('div','dy-admin');app.append(admin);loadAdmin(admin).catch(e=>notice(e.message,true)).finally(restoreLocaleScroll);return}const nav=el('div','dy-studio-nav');nav.append(btn(studioWords[0],()=>{if(!leaveRootEditor())return;studioMode=true;selected=null;render()}),btn(studioWords[1],()=>{},true));app.append(nav)}if(!model.admin&&!compact()&&profileRoute()){if(practiceProduct===null)practiceProduct=model.club?.state==='active'&&model.state!=='active'?CLUB_ID:BASE_ID;studentHeader(row,true);renderStudentProfile();return}const picker=practicePicker();app.append(picker);studentHeader(row,!compact());if(practiceProduct===CLUB_ID){renderClub();return}if(!model.admin&&model.state!=='active'){const p=panel();p.append(el('h2','',t[3]),el('p','',model.state==='upcoming'?t[47]+' '+date(model.start):model.state==='none'?t[15]:t[17]),contact());app.append(p);if(profileEnabled())p.append(profilePurchase());else loadStudentSales(p).catch(()=>{});return}
 const intro=panel();intro.classList.add('dy-course-intro','dy-compact-intro');const percent=model.completed/40*100;const pr=el('div','dy-course-progress'),copy=el('div');copy.append(el('h2','',ui[4]),el('p','',`${t[6]} ${date(model.end)}`));const ring=el('div','dy-ring',Number(percent.toFixed(1)).toLocaleString(lang==='ua'?'uk-UA':lang)+'%');ring.style.setProperty('--pct',percent+'%');pr.append(copy,ring);const released=model.lessons.filter(l=>l.unlock!=null&&!future(l)).length;const studentUI=root.classList.contains('dy-student-ui');if(studentUI)compactStudentProgress(intro,percent,released);else intro.append(pr,meter(practiceWords[10],model.completed,40,'#F2B500'),meter(practiceWords[9],released,40,'#242B38'));app.append(intro);if(!model.admin&&!studentUI)loadStudentSales(intro).catch(()=>{});
 if(compact()){
 const bar=el('div','ra-bar'),menu=el('details','ra-menu');
 const name=el('strong','', 'ROOTS');name.append(el('span','','.'));
 menu.append(el('summary','',labels[0]),row,picker,intro);
 bar.append(name,el('span','ra-count',model.completed+' / 40'),menu);app.prepend(bar);
 if(selected!=null)weekView=Math.ceil(selected/5);
 }
 const nav=el('div','dy-course-nav');for(const [i,key] of ['prep','training','library','progress'].entries()){const b=btn(compact()?labels[i+3]:ui[i],()=>{studentTab=key;selected=null;openMaterial=null;render()},studentTab===key);b.setAttribute('aria-pressed',String(studentTab===key));if(studentUI)b.prepend(lineIcon(studentLinePaths[['sprout','training','book','graph'][i]]));nav.append(b)}const area=el('section','dy-course-area');if(studentUI){const deck=panel();deck.classList.add('dy-student-deck');deck.append(nav,area);app.append(deck)}else app.append(nav,area);
 if(studentTab==='prep'&&studentUI){preparationJourney(area);return}
 if(studentTab==='prep'){area.append(el('h2','',ui[5]));materialGrid('prep',area);area.append(btn(ui[1]+' →',()=>{studentTab='training';render()},true));return}
 if(studentTab==='library'){area.append(el('h2','',ui[2]));materialGrid('library',area);return}
 if(studentTab==='progress'){const p=panel(),prep=(model.materials||[]).filter(m=>m.section==='prep');p.classList.add('dy-personal-progress');p.append(el('h3','',practiceWords[7]),meter(practiceWords[11],prep.filter(m=>m.completed).length,prep.length,'#607C91'),meter(t[5],model.completed,40,'#F2B500'));if(studentUI)p.append(meter(practiceWords[9],released,40,'#242B38'));area.append(p);releaseCalendar(area);return}
 const lessons=model.lessons.slice().sort((a,b)=>a.id-b.id);const active=lessons.find(l=>l.id===selected);if(active){const back=btn('← '+practiceWords[4],()=>{selected=null;render()});back.classList.add('dy-back');area.append(back);const detail=panel();detail.id='dy-detail';area.append(detail);showLesson(active,false).catch(e=>notice(e.message,true)).finally(restoreLocaleScroll);return}
 const title=el('div','dy-catalog-heading');title.append(el('h2','',practiceWords[0]),el('span','dy-muted',`${lessons.filter(l=>l.available).length}/40 · ${practiceWords[15]}`));area.append(title);
 const weeks=el('div','dy-root-weeks');
 if(compact()){
   if(!weekView)weekView=Math.ceil((lessons.find(x=>x.available&&!x.completed)?.id||lessons.filter(x=>x.available).at(-1)?.id||1)/5);
   const tabs=el('div','ra-weeks');
   for(let n=1;n<=8;n++){
     const b=btn(String(n),()=>{weekView=n;render()},n===weekView);
     b.setAttribute('aria-label',labels[2]+' '+n);b.setAttribute('aria-pressed',String(n===weekView));tabs.append(b);
   }
   area.append(tabs);
 }
 const weekLabel=({ua:'Тиждень',en:'Week',fr:'Semaine'})[lang];
 for(let week=1;week<=8;week++){if(compact()&&week!==weekView)continue;
  const group=lessons.filter(l=>Math.floor((l.id-1)/5)+1===week);if(!group.length)continue;
  const list=panel();list.classList.add('dy-catalog','dy-root-week');
  const header=el('div','dy-root-week-heading');
  header.append(el('h3','',weekLabel+' '+week),el('span','dy-root-week-progress',`${group.filter(l=>l.completed).length}/5 · ${t[13]}`));list.append(header);
  for(const l of group){
   const item=el('button','dy-catalog-row '+(l.completed?'done':l.available?'open':'locked'));item.type='button';item.disabled=!l.available;
   const num=el('span','dy-catalog-num',String(l.id).padStart(2,'0')),info=el('span','dy-catalog-info');
   info.append(el('strong','',l.title||`${ui[1]} ${String(l.id).padStart(2,'0')}`),el('small','',extraEquipment(l)||practiceWords[2]));
   const status=el('span','dy-catalog-status',l.completed?'✓':l.available?'›':future(l)?practiceWords[1]+' '+shortDate(l.unlock):t[11]);
   item.append(num,info,status);if(l.available)item.onclick=()=>openSession(l.id);list.append(item);
  }
  weeks.append(list);
 }
 area.append(weeks);
}
let celebrateId=null;
function sparkle(container){const burst=el('span','dy-sparkle');burst.setAttribute('aria-hidden','true');for(let i=0;i<12;i++){const star=el('i','','✦');star.style.setProperty('--dx',Math.cos(i*Math.PI/6)*68+'px');star.style.setProperty('--dy',Math.sin(i*Math.PI/6)*45+'px');star.style.color=['#F2B500','#607C91','#779A83'][i%3];burst.append(star)}container.append(burst);setTimeout(()=>burst.remove(),1000)}
function videoLanguageLabel(code){return ({ua:'Українська',en:'English',fr:'Français'})[code]||''}
function localizedPlayer(parent,path,langs,initial,title){const choices=el('div','dy-row'),holder=el('div');let version=0;const load=async code=>{const n=++version;holder.replaceChildren();try{const p=await api(path+'?lang='+encodeURIComponent(code),{});if(n!==version||!holder.isConnected)return;holder.replaceChildren(el('small','dy-muted',videoLanguageLabel(p.language)),videoFrame(p.url,title));for(const b of choices.children)b.classList.toggle('primary',b.textContent===videoLanguageLabel(p.language));return true;}catch(e){if(n===version&&holder.isConnected)holder.replaceChildren(el('p','dy-error',e.message),btn(t[37],()=>load(code)));}};if(langs?.length>1){for(const code of langs)choices.append(btn(videoLanguageLabel(code),()=>load(code),code===initial));parent.append(choices)}parent.append(holder);return load(initial||lang);}
async function showLesson(l,scroll=true){selected=l.id;const d=document.querySelector('#dy-detail');d.replaceChildren();const head=el('div','dy-detail-nav');const previous=model.lessons.find(x=>x.id===l.id-1),next=model.lessons.find(x=>x.id===l.id+1);const arrow=(other,label,symbol)=>{if(!other||(compact()&&!other.available))return el('span');const b=btn(symbol,()=>openSession(other.id));b.setAttribute('aria-label',label);b.title=label;return b};const heading=el('div');heading.append(el('span','dy-kicker',`${lang==='ua'?'Тренування':t[8]} ${String(l.id).padStart(2,'0')} / 40`),el('h2','',l.title||`${t[8]} ${l.id}`));head.append(arrow(previous,practiceWords[5],'‹'),heading,arrow(next,practiceWords[6],'›'));d.append(head);if(!l.available){d.append(el('p','dy-locked-message',future(l)?practiceWords[1]+' '+shortDate(l.unlock):t[11]));return}const extra=extraEquipment(l),gearItems=studentGearItems(extra);if(gearItems.length){d.append(studentEquipmentBlock(gearItems))}else d.append(el('p','dy-muted',practiceWords[2]));if(l.goal){const goal=el('p','dy-text dy-lesson-goal');goal.append(el('strong','',({ua:'Ціль тренування',en:'Workout goal',fr:'Objectif de la séance'})[lang]+': '),document.createTextNode(l.goal));d.append(goal)}const guidance=removeRepeatedGear(l.text,gearItems);if(guidance){const text=el(compact()?'details':'div','dy-lesson-guidance');text.append(compact()?el('summary','',labels[1]):el('h3','',practiceWords[14]),el('p','dy-text',guidance));d.append(text)}if(scroll)d.scrollIntoView({behavior:'smooth',block:'start'});const loaded=await localizedPlayer(d,`lesson/${l.id}/play`,l.videoLanguages,l.videoLanguage,l.title||t[8]);if(!loaded||selected!==l.id||!d.isConnected)return;if(l.bonus||l.hasBonusVideo){const bonus=el('details','dy-bonus');bonus.append(el('summary','',ui[8]));if(l.bonus)bonus.append(el('p','dy-text',l.bonus));if(l.hasBonusVideo)bonus.append(btn(ui[15],async()=>{await localizedPlayer(bonus,`lesson/${l.id}/bonus`,l.bonusVideoLanguages,lang,ui[8])}));d.append(bonus)}if(!model.admin||model.state==='active'){const wrap=el('div','dy-complete-wrap'),b=btn(l.completed?'✓ '+practiceWords[12]:t[12],async()=>{await api(`lesson/${l.id}/complete`,{});celebrateId=l.id;await refresh()},true);b.classList.add('dy-complete');if(l.completed){b.classList.add('is-done');b.setAttribute('aria-disabled','true');b.disabled=true}wrap.append(b);d.append(wrap);if(celebrateId===l.id&&l.completed){celebrateId=null;sparkle(wrap);wrap.append(el('small','dy-muted',practiceWords[13]))}}}

function field(form,label,name,type='text',value=''){const l=el('label','',label),i=el(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;i.name=name;i.value=value;l.append(i);form.append(l);return i}
function submit(form,label,fn){const b=el('button','dy-btn primary',label);b.type='submit';form.append(b);form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const result=await fn(Object.fromEntries(new FormData(form)));if(result!==false)notice(t[35])}catch(e){notice(e.message,true)}finally{b.disabled=false}}}
const accessWords=({ua:['Редагувати','Редагувати доступ','Дата завершення','Продовжити на 30 днів','Скасувати','Збереження не змінює статус скасованого доступу. Для активації натисни «Відновити».','Дати доступу змінилися. Онови список і повтори дію.','Дата завершення має бути пізніше дати початку.','Зберегти зміни'],en:['Edit','Edit access','End date','Extend by 30 days','Cancel','Saving does not restore revoked access. Use Restore to activate it.','Access dates have changed. Refresh and retry.','End date must be after start date.','Save changes'],fr:['Modifier','Modifier l’accès','Date de fin','Prolonger de 30 jours','Annuler','La modification ne réactive pas un accès révoqué. Utilisez Rétablir.','Les dates ont changé. Actualisez et réessayez.','La date de fin doit suivre la date de début.','Enregistrer les modifications']}[lang]);
function localAccessDate(sec){const d=new Date(sec*1000);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function editAccess(target,e,adminTarget){
 target.querySelector('.dy-access-editor')?.remove();const p=panel();p.classList.add('dy-access-editor');p.append(el('h3','',accessWords[1]),el('p','dy-muted',e.email));const f=el('form','dy-form');const start=field(f,t[23],'start','datetime-local',localAccessDate(e.starts_at)),end=field(f,accessWords[2],'end','datetime-local',localAccessDate(e.ends_at));start.required=end.required=true;
 const row=el('div','dy-row');row.append(btn(accessWords[3],()=>{const d=new Date(end.value);if(!Number.isFinite(d.getTime()))return;d.setDate(d.getDate()+30);end.value=localAccessDate(d.getTime()/1000)}),btn(accessWords[4],()=>p.remove()));f.append(row);if(e.revoked)f.append(el('p','dy-muted',accessWords[5]));submit(f,accessWords[8],async b=>{const parse=(v,original)=>v===localAccessDate(original)?original:Math.floor(new Date(v).getTime()/1000);const a=parse(b.start,e.starts_at),z=parse(b.end,e.ends_at);if(!Number.isSafeInteger(a)||!Number.isSafeInteger(z)||z<=a)throw Error(accessWords[7]);await api('admin/edit-access',{email:e.email,start:a,end:z,previous_start:e.starts_at,previous_end:e.ends_at});await loadAdmin(adminTarget)});p.append(f);target.append(p);p.scrollIntoView({block:'center',behavior:'smooth'});start.focus();}
async function loadClientDirectory(target,emailField,selectedUser,grantPanel,adminTarget){
 const w=({ua:['Зареєстровані клієнти','Пошук за ім’ям або email','Знайти','Без доступу','Активний доступ','Доступ скасовано','Доступ завершився','Очікує старту','Обрати клієнта','Попередні','Наступні','Немає результатів','Email не підтверджено або акаунт заблоковано','Оновити'],en:['Registered clients','Search name or email','Search','No access','Active access','Revoked','Expired','Upcoming','Select client','Previous','Next','No results','Unverified email or blocked account','Refresh'],fr:['Clients inscrits','Rechercher un nom ou un e-mail','Rechercher','Sans accès','Accès actif','Accès révoqué','Accès expiré','À venir','Choisir ce client','Précédents','Suivants','Aucun résultat','E-mail non vérifié ou compte bloqué','Actualiser']}[lang]);
 const labels=({ua:['Ім’я','Статус','Початок','Доступ до','Дії','Клієнтів','Надати доступ','Записи доступу / запрошення'],en:['Name','Status','Start','Access until','Actions','Clients','Grant access','Access records / invitations'],fr:['Nom','Statut','Début','Accès jusqu’au','Actions','Clients','Donner accès','Inscriptions / invitations']}[lang]);
 target.append(el('h3','',w[0]));const form=el('form','dy-form dy-crm-search'),search=field(form,w[1],'query','search');const results=el('div','dy-crm-results');let offset=0,generation=0;
 const draw=async()=>{const seq=++generation;results.setAttribute('aria-busy','true');try{const data=await api('admin/clients?offset='+offset+'&query='+encodeURIComponent(search.value.trim()));if(seq!==generation||!target.isConnected)return;results.replaceChildren();const count=el('p','dy-muted',labels[5]+': '+data.total);results.append(count);
 if(data.clients.length){const scroll=el('div','dy-crm-scroll');scroll.tabIndex=0;scroll.setAttribute('aria-label',w[0]);const table=el('table','dy-crm-table'),head=el('thead'),hr=el('tr');for(const label of [t[22],labels[0],labels[1],labels[2],labels[3],labels[4]]){const th=el('th','',label);th.scope='col';hr.append(th)}head.append(hr);table.append(head);const tbody=el('tbody');for(const c of data.clients){const tr=el('tr'),e=c.enrollment,now=Date.now()/1000;const status=!c.eligible?12:!e?3:e.revoked?5:e.starts_at>now?7:e.ends_at<=now?6:4;tr.append(el('td','dy-crm-email',c.email||'—'),el('td','',c.name||'—'));const st=el('td'),pill=el('span','dy-crm-status s'+status,w[status]);st.append(pill);tr.append(st,el('td','dy-crm-date',e?date(e.starts_at):'—'),el('td','dy-crm-date',e?date(e.ends_at):'—'));const actions=el('td','dy-crm-actions');if(c.eligible&&!e)actions.append(btn(labels[6],()=>{grantPanel.open=true;emailField.value=c.email;selectedUser.value=c.id;emailField.scrollIntoView({block:'center',behavior:'smooth'});emailField.focus()},true));if(e)actions.append(btn(accessWords[0],()=>editAccess(target,e,adminTarget)),btn(e.revoked?t[28]:t[27],async()=>{await api('admin/revoke',{email:e.email,revoked:!e.revoked});await loadAdmin(adminTarget)}));tr.append(actions);tbody.append(tr)}table.append(tbody);scroll.append(table);results.append(scroll)}else results.append(el('p','',w[11]));const nav=el('div','dy-crm-pages');nav.append(el('span','dy-muted',data.total?`${offset+1}–${Math.min(offset+data.clients.length,data.total)} / ${data.total}`:'0'));if(offset>0)nav.append(btn(w[9],()=>{offset=Math.max(0,offset-data.limit);return draw()}));if(offset+data.limit<data.total)nav.append(btn(w[10],()=>{offset+=data.limit;return draw()}));results.append(nav)}catch(e){if(seq===generation)results.replaceChildren(el('p','dy-error',e.message||t[36]))}finally{if(seq===generation)results.removeAttribute('aria-busy')}};submit(form,w[2],async()=>{offset=0;await draw();return false});form.append(btn(w[13],()=>{search.value='';offset=0;return draw()}));target.append(form,results);await draw();
}
const bulkWords=({ua:{button:'Опублікувати всі чернетки розділу',count:'Чернеток',confirm:n=>`Буде опубліковано ${n} збережених чернеток цього розділу. Перевір тексти, медичні рекомендації та відео. Не збережені у формі зміни не потраплять до публікації. Продовжити?`,success:n=>`Опубліковано: ${n}`,changed:'Список чернеток змінився. Онови сторінку та перевір його.',lesson:'Опубліковані версії тренувань оновляться. Дати відкриття визначаються автоматично за циклом 5+2. Якщо у чернетці немає відео, чинне відео зберігається.'},en:{button:'Publish all drafts in this section',count:'Drafts',confirm:n=>`Publish ${n} saved drafts in this section? Review text, safety guidance and videos first. Unsaved form edits are not included.`,success:n=>`Published: ${n}`,changed:'Drafts changed. Refresh and review the list.',lesson:'Live sessions will be updated. Release dates follow the automatic 5+2 cycle. Existing videos are retained if the draft has no video.'},fr:{button:'Publier tous les brouillons de cette rubrique',count:'Brouillons',confirm:n=>`Publier ${n} brouillons enregistrés dans cette rubrique ? Vérifiez les textes, les consignes de sécurité et les vidéos. Les modifications non enregistrées sont exclues.`,success:n=>`Publiés : ${n}`,changed:'Les brouillons ont changé. Actualisez et vérifiez la liste.',lesson:'Les séances publiées seront mises à jour. Les dates suivent le cycle automatique 5+2. Les vidéos existantes sont conservées si le brouillon est sans vidéo.'}})[lang];
function addBulk(panel,section,ids,adminTarget){const row=el('div','dy-bulk');row.append(el('span','dy-muted',`${bulkWords.count}: ${ids.length}`));if(ids.length){const action=btn(`${bulkWords.button} (${ids.length})`,async()=>{if(!window.confirm(bulkWords.confirm(ids.length)+(section==='lessons'?'\n'+bulkWords.lesson:'')))return;const result=await api('admin/publish-section',{section,ids});await loadAdmin(adminTarget);notice(bulkWords.success(result.count))});row.append(action)}panel.append(row);if(section==='lessons'&&ids.length)panel.append(el('small','dy-muted',bulkWords.lesson));}
const studioMenuCopy={ua:['Студія','Перегляд учня','Продукти','Записи','Учасники'],en:['Studio','Student preview','Products','Recordings','Members'],fr:['Studio','Aperçu élève','Produits','Enregistrements','Membres']}[lang];
function studioHeader(row){
 const crumbs=root.querySelector('.dy-student-crumbs');crumbs.hidden=false;crumbs.replaceChildren(el('span','dy-crumb-separator','|'),el('span','',studioMenuCopy[0]));
 const slot=root.querySelector('.dy-student-account'),old=row.querySelector('span'),preview=btn(studioMenuCopy[1]+' '+displayName(),()=>{if(!leaveRootEditor())return;studioMode=false;selected=null;render()});
 preview.classList.add('dy-studio-preview-trigger');old.replaceWith(preview);slot.replaceChildren(row);
}
function studioMenu(target){
 const nav=el('nav','dy-studio-menu');nav.setAttribute('aria-label',studioMenuCopy[0]);
 const choose=(i)=>{if(adminTab===i||!leaveRootEditor())return;adminTab=i;adminMaterial=0;return loadAdmin(target)};
 const button=(label,i)=>{const b=btn(label,()=>choose(i));b.className='dy-studio-menu-btn'+(adminTab===i?' is-active':'');if(adminTab===i)b.setAttribute('aria-current','page');return b};
 nav.append(button(cms.tabs[0],0),button(cms.tabs[1],1));
 const caption=el('span','dy-studio-menu-label',studioMenuCopy[2]+' ›');nav.append(caption);
 const product=(kind,active,defaultTab,items)=>{
  const group=el('div','dy-studio-product '+kind+(active?' is-active':''));
  const b=btn('',()=>choose(defaultTab));b.className='dy-studio-product-btn';b.append(originalMark(kind),productTitle('span',kind.toUpperCase()));group.append(b);
  if(active){group.append(el('span','dy-studio-chevron','›'));for(const [i,label] of items)group.append(button(label,i))}nav.append(group);
 };
 product('root',[2,3,4,5].includes(adminTab),2,[[3,cms.tabs[3]],[2,cms.tabs[2]],[4,cms.tabs[4]],[5,cms.tabs[5]]]);
 product('flow',[8,9].includes(adminTab),8,[[8,studioMenuCopy[3]],[9,studioMenuCopy[4]]]);
 const life=el('a','dy-studio-product-btn life');life.href=root.dataset.lifeHref;life.append(originalMark('life'),productTitle('span','LIFE'));life.addEventListener('click',e=>{if(!leaveRootEditor())e.preventDefault()});nav.append(life,button(salesWords[0],7),button('Email',6));return nav;
}
async function loadAdmin(target){target.replaceChildren(studioMenu(target));const body=el('div','dy-cms-body');target.append(body);
 if(adminTab===8){rootEditorGuard=renderFlowEditor(body,{lang,api,inventory,equipmentLang,videoFrame,notice});return}
 if(adminTab===9){await renderClubAdmin(body,{lang,api,notice,statusLabel,section:'members'});return}
 const [data,stored]=await Promise.all([api('admin/overview'),api('admin/drafts')]);if(!body.isConnected)return;
 if(adminTab===0){const stats=el('div','dy-studio-stats');for(const [label,value] of [[studioWords[2],data.counts.active],[studioWords[3],data.counts.total],[studioWords[4],data.lessons.length],[studioWords[5],data.lessons.filter(l=>l.video_uid||l.video_uid_en||l.video_uid_fr).length]]){const card=el('div','dy-panel');card.append(el('strong','dy-stat',String(value)),el('p','',label));stats.append(card)}body.append(stats);const p=panel();p.append(el('p','',stored.imported?cms.imported:cms.importHelp),btn(cms.tabs[5],()=>{adminTab=5;return loadAdmin(target)},true));body.append(p);return}
 if(adminTab===1){const p=el('details','dy-panel dy-crm-details');p.append(el('summary','',t[21]));const form=el('form','dy-form');const emailField=field(form,t[22],'email','email');emailField.required=true;const selectedUser=el('input');selectedUser.type='hidden';selectedUser.name='user_id';form.append(selectedUser);emailField.addEventListener('input',()=>{selectedUser.value=''});const start=field(form,t[23],'start','datetime-local',new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16));start.required=true;const days=field(form,t[24],'days','number','90');days.min=56;days.max=365;submit(form,t[25],async b=>{b.start=Math.floor(new Date(b.start).getTime()/1000);await api('admin/grant',b);await loadAdmin(target)});p.append(form);const list=el('div','dy-students');const records=el('details','dy-crm-records');records.append(el('summary','',({ua:'Усі записи доступу та запрошення',en:'All access records and invitations',fr:'Toutes les inscriptions et invitations'}[lang])),list);p.append(records);for(const s of data.students){const item=el('div','dy-student');item.append(el('strong','',s.email),el('p','',`${date(s.starts_at)} — ${date(s.ends_at)}${s.revoked?' · '+t[17]:''}`));const row=el('div','dy-row');row.append(btn(accessWords[0],()=>editAccess(body,s,target)),btn(t[26],async()=>{await api('admin/invite',{email:s.email});notice(t[35])}),btn(s.revoked?t[28]:t[27],async()=>{await api('admin/revoke',{email:s.email,revoked:!s.revoked});await loadAdmin(target)}));item.append(row);list.append(item)}body.append(p);const fallback=panel();fallback.classList.add('dy-crm-fallback');fallback.append(records);body.append(fallback);const directory=panel();body.prepend(directory);loadClientDirectory(directory,emailField,selectedUser,p,target).catch(e=>{directory.append(el('p','dy-error',e.message||t[36]))});return}
 if(adminTab===6){await loadEmailStudio(body,target);return}
 if(adminTab===7){await loadSalesStudio(body,target);return}
 if(adminTab===5){loadSourceViewer(body,stored,target);return}
 if(adminTab===3||adminTab===4){await loadMaterialsEditor(body,adminTab===3?'prep':'library',target);return}
 const metadata=await api('admin/root-editor');if(!body.isConnected)return;
 rootEditorGuard=renderRootEditor(body,{lang,api,data,stored,meta:metadata.meta,initialId:adminLesson,onSelect:id=>{adminLesson=id},inventory,equipmentLang,videoFrame,lessonEquipmentImages,notice,
 onSaved:async published=>{if(published)try{model=await api('me?lang='+lang)}catch{}},
 addBulk:(box,ids,canLeave)=>{const action=btn(bulkWords.button+' ('+ids.length+')',async()=>{if(!canLeave()||!window.confirm(bulkWords.confirm(ids.length)+'\n'+bulkWords.lesson))return;const result=await api('admin/publish-section',{section:'lessons',ids});rootEditorGuard=null;await loadAdmin(target);try{model=await api('me?lang='+lang)}catch{}notice(bulkWords.success(result.count))});box.append(action)}
 });}
function loadSourceViewer(target,stored,adminTarget){const p=panel();p.append(el('h3','',cms.tabs[5]),el('p','',stored.imported?cms.imported:cms.importHelp));const input=el('input');input.type='file';input.accept='.json,application/json';const picker=el('select','dy-material-select'),preview=el('pre','dy-source-draft');let local=null,records=stored.source||[];const draw=()=>{picker.replaceChildren();const blank=el('option','',cms.empty);blank.value='';picker.append(blank);for(const d of records){const o=el('option','',`${d.kind} · ${d.id} · ${d.title}`);o.value=d.key;picker.append(o)}preview.textContent='';picker.hidden=!records.length;preview.hidden=!records.length};picker.onchange=()=>{preview.textContent=records.find(d=>d.key===picker.value)?.original||''};const action=btn(cms.import,async()=>{if(!local||!window.confirm(cms.importConfirm))return;await api('admin/import',local);await loadAdmin(adminTarget);notice(cms.imported)},true);action.disabled=true;if(!stored.imported){input.onchange=async()=>{try{local=null;action.disabled=true;const file=input.files[0];if(!file||file.size>2000000)throw Error();const v=JSON.parse(await file.text());if(!['lessons','library','bonus'].every((k,i)=>Array.isArray(v[k])&&v[k].length===[32,12,5][i]))throw Error();local=v;records=['lessons','library','bonus'].flatMap(kind=>v[kind].map((d,i)=>({kind,id:d.id||i+1,key:kind+':'+(d.id||i+1),title:d.title_ua||d.title,original:d.original_markdown})));draw();action.disabled=false}catch{notice(cms.invalid,true)}};p.append(input,action)}p.append(picker,preview,btn(cms.copy,async()=>{if(preview.textContent)await navigator.clipboard.writeText(preview.textContent)}));target.append(p);draw()}
async function loadMaterialsEditor(target,filter,adminTarget){const data=await api('admin/materials');if(!target.isConnected)return;const p=panel(),picker=el('select','dy-material-select'),wrap=el('div');p.append(el('h3','',filter==='library'?ui[2]:ui[9]));addBulk(p,filter,data.materials.filter(x=>x.section===filter&&!x.published).map(x=>x.id),adminTarget);const fresh=el('option','',ui[12]);fresh.value='0';picker.append(fresh);for(const m of data.materials.filter(x=>x.section===filter)){const o=el('option','',(m.published?'✓ ':'○ ')+(m.title_ua||m.title_en||m.title_fr));o.value=m.id;picker.append(o)}picker.value=String(adminMaterial);if(!picker.value)picker.value='0';const draw=()=>{adminMaterial=Number(picker.value);const m=data.materials.find(x=>String(x.id)===picker.value)||{};wrap.replaceChildren();const f=el('form','dy-form');const section=el('select');section.name='section';for(const [value,title] of [['prep',ui[0]],['library',ui[2]]]){const o=el('option','',title);o.value=value;section.append(o)}section.value=m.section||filter;const sl=el('label','',ui[14]);sl.append(section);f.append(sl);field(f,ui[13],'sort_order','number',m.sort_order||0);const groups={};for(const code of ['ua','en','fr']){const g=el('div','dy-language-fields');groups[code]=g;field(g,'YouTube · '+code.toUpperCase(),code==='ua'?'video_uid':'video_uid_'+code,'text',m[code==='ua'?'video_uid':'video_uid_'+code]||'');field(g,t[33]+' '+code.toUpperCase(),'title_'+code,'text',m['title_'+code]||'');field(g,t[34]+' '+code.toUpperCase(),'text_'+code,'textarea',m['text_'+code]||'')}languageTabs(f,groups);const status=el('select');status.name='published';for(const [value,label] of [['0',ui[11]],['1',ui[10]]]){const o=el('option','',label);o.value=value;status.append(o)}status.value=String(m.published||0);f.append(status);submit(f,cms.show,async b=>{if(b.published==='1'&&!window.confirm(cms.confirm))return false;await api('admin/material',{...b,id:m.id||0});await loadAdmin(adminTarget)});wrap.append(f)};picker.onchange=draw;p.append(picker,wrap);target.append(p);draw()}
init();

async function loadEmailStudio(target,adminTarget){
 const w={ua:['Шаблони листів','Вітання, доступ і підготовка','Завершення курсу / доступу','Продовження доступу','Тема','Текст','Зберегти шаблон','Тест на мою адресу','Історія відправлень','Автоматичне надсилання увімкнено','Автоматичне надсилання вимкнено','Запити прийняті Resend, доставка не підтверджена','Черга подій'],en:['Email templates','Welcome, access and preparation','Course / access ending','Access extension','Subject','Body','Save template','Send test to my address','Sending history','Automation enabled','Automation disabled','Accepted by Resend, delivery not confirmed','Event queue'],fr:['Modèles de courriels','Bienvenue, accès et préparation','Fin du programme / accès','Prolongation de l’accès','Objet','Texte','Enregistrer le modèle','Envoyer un test à mon adresse','Historique','Automatisation activée','Automatisation désactivée','Accepté par Resend, livraison non confirmée','File des événements']}[lang];
 const d=await api('admin/email');if(!target.isConnected)return;const p=panel();p.append(el('h3','',w[0]),el('p','dy-muted',d.enabled?w[9]:w[10]));const sel=el('select','dy-material-select'),ls=el('select','dy-material-select');for(const [i,key] of ['welcome','closing','extended'].entries()){const o=el('option','',w[i+1]);o.value=key;sel.append(o)}for(const code of ['ua','en','fr']){const o=el('option','',code.toUpperCase());o.value=code;ls.append(o)}ls.value=lang;const form=el('form','dy-form');const subject=field(form,w[4],'subject');const text=field(form,w[5],'body','textarea');text.rows=8;const draw=()=>{const t=d.templates.find(x=>x.type===sel.value&&x.language===ls.value);subject.value=t.subject;text.value=t.body};sel.onchange=ls.onchange=draw;submit(form,w[6],async b=>{await api('admin/email/save',{...b,type:sel.value,language:ls.value});Object.assign(d.templates.find(x=>x.type===sel.value&&x.language===ls.value),b)});p.append(sel,ls,form,el('small','dy-muted','{{start}} · {{end}} · {{status}}'),btn(w[7]+' · '+model.email,async()=>{await api('admin/email/test',{type:sel.value,language:ls.value});await loadAdmin(adminTarget);notice(w[11])}));target.append(p);draw();const h=panel();h.append(el('h3','',w[8]),el('p','dy-muted',w[11]));for(const row of d.logs){h.append(el('p','dy-muted',`${row.email} · ${row.template_key} · ${row.language.toUpperCase()} · ${row.status} · ${date(row.sent_at)}${row.error_message?' · '+row.error_message:''}`))}h.append(el('h3','',w[12]));for(const row of d.events)h.append(el('p','dy-muted',`${row.email} · ${row.event_type} · ${row.status} · ${date(row.created_at)}`));target.append(h);
}

const salesMoney=(v,c)=>new Intl.NumberFormat(lang==='ua'?'uk-UA':lang,{style:'currency',currency:c}).format(v/100);
function orderRows(orders,admin=false,action=null){const wrap=el('div','dy-crm-scroll'),table=el('table','dy-crm-table'),head=el('thead'),r=el('tr');for(const label of [salesWords[16],...(admin?[t[22]]:[]),salesWords[18],salesWords[17],salesWords[19],...(action?[refundUI.actions]:[])])r.append(el('th','',label));head.append(r);table.append(head);const tbody=el('tbody');for(const o of orders){const row=el('tr');row.append(el('td','',o.product_title+' · '+o.order_reference));if(admin)row.append(el('td','',o.email));row.append(el('td','',salesMoney(o.amount_minor,o.currency)),el('td','',saleStatus(o)+(admin&&o.provider_status?' · '+o.provider_status:'')),el('td','',date(o.created_at)));if(action){const cell=el('td');cell.append(action(o));row.append(cell)}tbody.append(row)}table.append(tbody);wrap.append(table);wrap.style.overflowX='auto';return wrap}
const saleUI=({
 ua:{course:'Курс',offer:'Продукт / тариф',newOffer:'+ Нове продовження',newBase:'+ Новий тариф курсу',base:'Купівля курсу',ext:'Продовження',test:'Тестові продажі · лише для',review:'Потребують рішення',reason:'Причина',access:'Поточний доступ',reverse:'Скасувати цей доступ',rollback:'Скасувати продовження',keep:'Залишити як є · перевірено',confirm:'Підтверджуєш рішення? Кошти повторно не повертаються.',blocked:'Доступ змінювався або платіж потребує додаткової перевірки. За потреби скоригуй доступ у розділі «Учні», потім познач випадок перевіреним.',empty:'Немає випадків для перевірки',status:['Очікує оплати','Оплачено','Неуспішна оплата','На перевірці','Кошти повернено','Перевірено вручну'],filter:'Пошук за email або номером',all:'Усі',active:'Активний',closed:'Закритий',none:'Немає',created:'Створити',checked:'Рішення збережено',current:'Термін доступу',note:'Новий тариф належить до цього курсу. Доступ до інших курсів буде окремою функцією.'},
 en:{course:'Course',offer:'Product / offer',newOffer:'+ New extension',newBase:'+ New course offer',base:'Course purchase',ext:'Extension',test:'Test sales · only for',review:'Needs a decision',reason:'Reason',access:'Current access',reverse:'Revoke this access',rollback:'Reverse extension',keep:'Keep as is · reviewed',confirm:'Confirm this decision? No additional refund will be issued.',blocked:'Access has changed or the payment needs further review. Adjust access in Students if needed, then mark the case reviewed.',empty:'No cases to review',status:['Awaiting payment','Paid','Payment failed','Under review','Refunded','Reviewed manually'],filter:'Search by email or reference',all:'All',active:'Active',closed:'Closed',none:'None',created:'Create',checked:'Decision saved',current:'Access period',note:'The new offer belongs to this course. Additional independent courses require separate course support.'},
 fr:{course:'Programme',offer:'Produit / tarif',newOffer:'+ Nouvelle prolongation',newBase:'+ Nouveau tarif du programme',base:'Achat du programme',ext:'Prolongation',test:'Ventes de test · uniquement pour',review:'À traiter',reason:'Motif',access:'Accès actuel',reverse:'Révoquer cet accès',rollback:'Annuler la prolongation',keep:'Conserver · vérifié',confirm:'Confirmer cette décision ? Aucun remboursement supplémentaire ne sera effectué.',blocked:'L’accès a changé ou le paiement nécessite une vérification. Corrigez l’accès dans Élèves si nécessaire, puis marquez le dossier vérifié.',empty:'Aucun dossier à vérifier',status:['En attente','Payé','Paiement refusé','À vérifier','Remboursé','Vérifié manuellement'],filter:'Rechercher par email ou référence',all:'Tous',active:'Actif',closed:'Fermé',none:'Aucun',created:'Créer',checked:'Décision enregistrée',current:'Durée d’accès',note:'Le nouveau tarif appartient à ce programme. Les programmes indépendants nécessitent une extension distincte.'}
})[lang];
const refundUI=({
 ua:{actions:'Дії',refund:'Повернути кошти',check:'Перевірити статус',reason:'Причина повернення',confirm:'Підтвердити повне повернення',notice:'Запит на повернення',confirmed:'Повернення підтверджено',requested:'Запит створено',unknown:'Очікує підтвердження',processing:'Повернення обробляється',declined:'Повернення відхилено',help:'Не повторюй повернення. Перевір статус або звернись до WayForPay.',cancel:'Скасувати',warning:'Кошти будуть повернені на початковий спосіб оплати. Доступ зміниться тільки після підтвердження.',failed:'Не вдалося підтвердити можливість повернення. Перевір замовлення в WayForPay та онови сторінку.',portal:'Відкрити WayForPay'},
 en:{actions:'Actions',refund:'Refund',check:'Check status',reason:'Refund reason',confirm:'Confirm full refund',notice:'Refund request',confirmed:'Refund confirmed',requested:'Request created',unknown:'Awaiting confirmation',processing:'Refund processing',declined:'Refund declined',help:'Do not repeat the refund. Check the status or contact WayForPay.',cancel:'Cancel',warning:'Funds will be returned to the original payment method. Access changes only once confirmed.',failed:'Refund eligibility could not be confirmed. Check the order in WayForPay and refresh.',portal:'Open WayForPay'},
 fr:{actions:'Actions',refund:'Rembourser',check:'Vérifier le statut',reason:'Motif du remboursement',confirm:'Confirmer le remboursement intégral',notice:'Demande de remboursement',confirmed:'Remboursement confirmé',requested:'Demande créée',unknown:'En attente de confirmation',processing:'Remboursement en cours',declined:'Remboursement refusé',help:'Ne répétez pas le remboursement. Vérifiez le statut ou contactez WayForPay.',cancel:'Annuler',warning:'Les fonds seront retournés au moyen de paiement initial. L’accès change uniquement après confirmation.',failed:'Impossible de confirmer la possibilité de rembourser. Vérifiez la commande dans WayForPay puis actualisez.',portal:'Ouvrir WayForPay'}
})[lang];
const refundDiag=({
 ua:{button:'Перевірити платіж (без повернення)',pass:'Платіж перевірено',fail:'Перевірка не пройшла',eligible:'Можна ініціювати повернення',blocked:'Повернення наразі недоступне',noPayment:'Кошти не повертаються під час перевірки.'},
 en:{button:'Check payment (no refund)',pass:'Payment verified',fail:'Check failed',eligible:'Refund can be initiated',blocked:'Refund unavailable',noPayment:'This check does not refund money.'},
 fr:{button:'Vérifier le paiement (sans remboursement)',pass:'Paiement vérifié',fail:'Échec de la vérification',eligible:'Remboursement possible',blocked:'Remboursement indisponible',noPayment:'Cette vérification ne rembourse pas les fonds.'}
})[lang];
function diagnosticText(r){
 if(r.diagnostic)return refundDiag.fail+' · '+r.diagnostic;
 if(r.verified)return refundDiag.pass+' · '+r.provider_status+(r.reason_code?' · '+r.reason_code:'')+' · '+(r.eligible?refundDiag.eligible:refundDiag.blocked);
 return refundUI[r.state]||refundUI.unknown;
}
function refundActions(o,reload){
 const box=el('div','dy-refund-actions'),state=o.refund_request_state;
 if(state){
  box.append(el('span','dy-sale-chip',refundUI[state]||refundUI.unknown));
  if(state!=='confirmed'){
   if(o.refund_reason_code)box.append(el('small','dy-muted',String(o.refund_reason_code)));
   box.append(btn(refundUI.check,async()=>{const r=await api('admin/sales/refund/check',{order_reference:o.order_reference});notice(diagnosticText(r),!!r.diagnostic);await reload()}),el('small','dy-muted',refundUI.help));
   const link=el('a','',refundUI.portal+' ↗');link.href='https://m.wayforpay.com/mportal/transaction/index';link.target='_blank';link.rel='noopener noreferrer';box.append(link);
  }
  return box;
 }
 if(o.status!=='paid'||o.provider_status!=='Approved'||!o.paid_at)return el('span','dy-muted','—');
 const toggle=btn(refundUI.refund,()=>{form.hidden=false;toggle.hidden=true;comment.focus()});
 const form=el('div','dy-refund-form');form.hidden=true;
 const label=el('label','',refundUI.reason),comment=el('input');comment.type='text';comment.maxLength=250;comment.required=true;label.append(comment);
 const amount=salesMoney(o.amount_minor,o.currency);
 const confirm=btn(refundUI.confirm+' · '+amount,async()=>{
  if(comment.value.trim().length<3){comment.setCustomValidity(refundUI.reason);comment.reportValidity();return}
  confirm.disabled=true;
  try{const r=await api('admin/sales/refund',{order_reference:o.order_reference,amount_minor:o.amount_minor,currency:o.currency,comment:comment.value.trim(),confirm:true});notice(refundUI[r.state]||refundUI.unknown);await reload()}
  catch(err){notice(refundUI.failed+(typeof err?.code==='string'&&err.code.startsWith('refund_')?' · '+err.code:''),true);try{await reload()}catch{}}
 },true);
 comment.oninput=()=>comment.setCustomValidity('');
 form.append(el('strong','',amount),el('small','dy-muted',o.email),el('small','dy-muted',refundUI.warning),label,confirm,btn(refundUI.cancel,()=>{form.hidden=true;toggle.hidden=false;comment.value='';comment.setCustomValidity('')}));
 const result=el('small','dy-muted');result.setAttribute('role','status');
 const check=btn(refundDiag.button,async()=>{const r=await api('admin/sales/refund/check',{order_reference:o.order_reference});result.textContent=diagnosticText(r);notice(result.textContent,!!r.diagnostic)});
 box.append(toggle,form,check,result);return box;
}
const orderCopy=({
 ua:{expired:'Термін оплати минув',link_expired:'Термін посилання минув',processing:'Платіж перевіряється',check:'Перевірити оплату',retry:'Спробувати ще раз',continue:'Продовжити оплату',notFound:'Платіж ще не знайдено. Якщо кошти списано, не плати повторно.',unknown:'Статус платежу не підтверджено. Не повторюй оплату, доки не буде підтвердження.',blocked:'Попередній платіж ще не підтверджено. Перевір історію замовлень, перш ніж платити знову.',updated:'Статус платежу оновлено.'},
 en:{expired:'Payment window expired',link_expired:'Payment link expired',processing:'Payment being checked',check:'Check payment',retry:'Try again',continue:'Continue payment',notFound:'Payment not found yet. If you were charged, do not pay again.',unknown:'Payment status is unconfirmed. Do not retry until confirmed.',blocked:'Your previous payment is unconfirmed. Check your order history before paying again.',updated:'Payment status updated.'},
 fr:{expired:'Délai de paiement expiré',link_expired:'Lien de paiement expiré',processing:'Paiement en cours de vérification',check:'Vérifier le paiement',retry:'Réessayer',continue:'Continuer le paiement',notFound:'Paiement introuvable pour le moment. Si vous avez été débité, ne payez pas à nouveau.',unknown:'Statut du paiement non confirmé. Ne réessayez pas avant confirmation.',blocked:'Le paiement précédent n’est pas confirmé. Vérifiez vos commandes avant de payer à nouveau.',updated:'Statut du paiement actualisé.'}
})[lang];
function saleStatus(o){
 if(['revoke','rollback'].includes(o.refund_action))return saleUI.status[4];
 if(o.refund_action==='keep')return ['Refunded','Voided'].includes(o.provider_status)?saleUI.status[4]+' · '+saleUI.status[5]:saleUI.status[5];
 if(o.status==='review'&&['Refunded','Voided'].includes(o.provider_status))return saleUI.status[4]+' · '+saleUI.status[3];
 return orderCopy[o.display_status]||saleUI.status[({pending:0,paid:1,declined:2,review:3})[o.display_status||o.status]??3];
}
function statusChip(o){const s=el('span','dy-sale-chip',saleStatus(o));s.dataset.status=o.refund_action?'resolved':o.display_status||o.status;return s}
function studentOrderCards(orders,products=[]){
 const box=el('div','dy-sale-history');
 for(const o of orders){
  const row=el('div','dy-sale-order'),a=el('div'),b=el('div','dy-sale-order-right');
  a.append(el('strong','',o.product_title),el('small','dy-muted',date(o.created_at)));
  b.append(el('strong','',salesMoney(o.amount_minor,o.currency)),statusChip(o));
  if(o.can_check)b.append(btn(orderCopy.check,async()=>{
   const r=await api('sales/orders/check',{order_reference:o.order_reference});
   if(r.state==='not_found'){notice(orderCopy.notFound);return}
   if(r.state==='unknown'){notice(orderCopy.unknown,true);return}
   await refresh();notice(orderCopy.updated);
  }));
  const offer=products.find(p=>p.id===o.product_id)||products.find(p=>p.product_type===o.product_type);
  if(offer&&!o.refund_action&&['pending','link_expired','expired','declined'].includes(o.display_status)){
   b.append(btn(o.display_status==='pending'?orderCopy.continue:orderCopy.retry,()=>{
    const card=[...document.querySelectorAll('[data-sale-product-id]')].find(x=>x.dataset.saleProductId===offer.id);
    if(!card)return;
    const details=card.closest('details');if(details)details.open=true;
    card.scrollIntoView({behavior:'smooth',block:'center'});
    card.querySelector('button')?.focus({preventScroll:true});
   }));
  }
  row.append(a,b);box.append(row);
 }
 return box;
}
function selectField(form,label,name,options){const lab=el('label','',label),sel=el('select');sel.name=name;for(const [v,title] of options){const op=el('option','',title);op.value=v;sel.append(op)}lab.append(sel);form.append(lab);return sel}
let selectedSaleOffer=null,selectedSaleCourse=BASE_ID;
async function loadSalesStudio(target,adminTarget){
 const d=await api('admin/sales');if(!target.isConnected)return;
 const stats=el('div','dy-studio-stats dy-sales-product-stats');const labels=({ua:['Підтверджені оплати за місяць (UTC)','Курсів продано','Продовжень','На ручній перевірці'],en:['Confirmed payments this month (UTC)','Courses sold','Extensions','Manual review'],fr:['Paiements confirmés du mois (UTC)','Cours vendus','Prolongations','À vérifier']}[lang]);
 const reviewPanel=panel();reviewPanel.id='dy-sales-review';
 for(const [i,v] of [salesMoney(d.summary.confirmed_minor,'UAH'),d.summary.courses,d.summary.extensions,d.summary.review,d.summary.club].entries()){
  const card=i===3?el('button','dy-panel dy-sale-review-link'):panel();if(i===3){card.type='button';card.onclick=()=>reviewPanel.scrollIntoView({behavior:'smooth',block:'start'})}
  card.append(el('strong','dy-stat',String(v)),el('p','',(i===4?studioProductCopy.clubCount:labels[i])+(i===3?' ↘':'')));stats.append(card)
 }
 target.append(stats);
 const p=panel();p.append(el('h3','',salesWords[1]),el('small','dy-muted',d.enabled?salesWords[4]:d.testMode?saleUI.test+' '+d.testEmail:salesWords[3]));
 if(d.clubReady===false)p.append(el('p','dy-muted',({ua:'Клуб недоступний: перевір структуру бази D1. Продажі БАЗИ працюють окремо.',en:'Club unavailable: check the D1 database schema. BASE sales remain separate.',fr:'Club indisponible : vérifiez la structure de D1. Les ventes BASE restent séparées.'}[lang])));
 const picker=el('div','dy-sale-pickers'),catalog=d.catalog||[{id:BASE_ID,title_ua:studioProductCopy.base,title_en:studioProductCopy.base,title_fr:studioProductCopy.base}];
 const courseSel=selectField(picker,studioProductCopy.product,'course',catalog.map(x=>[x.id,x['title_'+lang]]));courseSel.value=catalog.some(x=>x.id===selectedSaleCourse)?selectedSaleCourse:BASE_ID;
 const productSel=selectField(picker,saleUI.offer,'offer',[]);
 function fillOffers(){
  selectedSaleCourse=courseSel.value;const club=selectedSaleCourse===CLUB_ID;
  const options=[...d.products.filter(x=>(x.course_id||BASE_ID)===selectedSaleCourse).map(x=>[x.id,(club?studioProductCopy.membership:x.product_type==='course'?saleUI.base:saleUI.ext)+' · '+x.access_days+' '+salesWords[7]+' · '+salesMoney(x.price_minor,x.currency)]),['new-course',club?studioProductCopy.newClub:saleUI.newBase],...(!club?[['new-extension',saleUI.newOffer]]:[])];
  productSel.replaceChildren();for(const [v,title] of options){const op=el('option','',title);op.value=v;productSel.append(op)}
  if(options.some(([id])=>id===selectedSaleOffer))productSel.value=selectedSaleOffer;
 }
 fillOffers();p.append(picker);const editor=el('div');p.append(editor);
 courseSel.onchange=()=>{selectedSaleOffer=null;fillOffers();drawOffer()};
 function drawOffer(){
  selectedSaleOffer=productSel.value;const creating=['new-course','new-extension'].includes(selectedSaleOffer);const product=creating?{product_type:selectedSaleOffer==='new-course'?'course':'extension',currency:'UAH',price_minor:0,access_days:selectedSaleOffer==='new-course'&&selectedSaleCourse===BASE_ID?90:30,active:0}:d.products.find(x=>x.id===selectedSaleOffer);if(!product)return;
  const f=el('form','dy-sale-form');const price=field(f,salesWords[5],'price','number',(product.price_minor/100).toFixed(2));price.min='0';price.step='0.01';price.required=true;
  const currency=selectField(f,salesWords[6],'currency',[['UAH','UAH'],['EUR','EUR']]);currency.value=product.currency;
  const days=field(f,salesWords[7],'days','number',product.access_days);days.min=product.product_type==='course'&&selectedSaleCourse===BASE_ID?'56':'1';days.max='365';days.required=true;
  const active=el('input');active.type='checkbox';active.name='active';active.checked=!!product.active;const al=el('label','dy-sale-check');al.append(active,el('span','',salesWords[8]));f.append(al);
  submit(f,creating?saleUI.created:t[25],async b=>{const r=await api('admin/sales/save',{id:creating?null:product.id,create:creating,course_id:selectedSaleCourse,product_type:product.product_type,price_minor:Math.round(Number(b.price)*100),currency:b.currency,access_days:Number(b.days),active:active.checked});selectedSaleOffer=r.id;await loadAdmin(adminTarget)});
  editor.replaceChildren(f);if(selectedSaleCourse===CLUB_ID&&!d.clubLiveEnabled)editor.append(el('small','dy-muted',studioProductCopy.clubTest));
 }
 productSel.onchange=drawOffer;drawOffer();target.append(p);
 reviewPanel.append(el('h3','',saleUI.review+' · '+d.summary.review));
 if(!d.reviews.length)reviewPanel.append(el('p','dy-muted',saleUI.empty));
 for(const o of d.reviews){
  const card=el('div','dy-sale-review-row'),heading=el('div','dy-sale-review-title');heading.append(el('strong','',o.product_title),statusChip(o));card.append(heading,el('p','',o.email+' · '+salesMoney(o.amount_minor,o.currency)),el('small','dy-muted',o.order_reference),el('p','',saleUI.reason+': '+(o.provider_status||o.status)),el('p','',saleUI.access+': '+(o.current_end?(o.current_revoked?saleUI.closed:date(o.current_start)+' — '+date(o.current_end)):saleUI.none)));
  const actions=el('div','dy-sale-actions');
  const decision=async action=>{if(!window.confirm(saleUI.confirm))return;await api('admin/sales/review',{order_reference:o.order_reference,action});notice(saleUI.checked);await loadAdmin(adminTarget)};
  if(o.can_reverse)actions.append(btn(o.course_id===CLUB_ID||o.product_type==='extension'?saleUI.rollback:saleUI.reverse,()=>decision('reverse'),true));else card.append(el('small','dy-muted',o.course_id===CLUB_ID?refundUI.help:saleUI.blocked));
  actions.append(btn(saleUI.keep,()=>decision('keep')));card.append(actions);reviewPanel.append(card);
 }
 target.append(reviewPanel);
 const h=panel();h.append(el('h3','',salesWords[2]));const controls=el('div','dy-sale-actions'),search=el('input');search.type='search';search.placeholder=saleUI.filter;const holder=el('div');const filtered=()=>d.orders.filter(o=>(o.email+' '+o.order_reference).toLowerCase().includes(search.value.trim().toLowerCase()));
 const draw=()=>{const rows=filtered();holder.replaceChildren(rows.length?orderRows(rows,true,o=>refundActions(o,()=>loadAdmin(adminTarget))):el('p','dy-muted',salesWords[13]))};search.oninput=draw;
 controls.append(search,btn(salesWords[22],()=>{const cols=['order_reference','email','product_title','original_price_minor','original_currency','exchange_rate','exchange_rate_date','amount_minor','currency','status','provider_status','grant_status','refund_action','refund_request_state','refund_reason_code','refund_requested_at','created_at','paid_at'];const esc=v=>'"'+String(v??'').replace(/^[=+@\-\t\r\n]/,"'$&").replaceAll('"','""')+'"';const csv='\ufeff'+[cols.join(','),...filtered().map(o=>cols.map(k=>esc(o[k])).join(','))].join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=el('a');a.href=u;a.download='domenica-sales.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}));h.append(controls,holder);target.append(h);draw()
}

const paymentCopy=({
 ua:{preparing:'Готуємо оплату…',continue:'Перейти до WayForPay ↗',redirecting:'Відкриваємо захищену сторінку оплати…',retry:'Якщо сторінка оплати не відкрилася, спочатку перевір історію замовлень. Якщо оплати не було, можна повторити перехід для цього замовлення.',expired:'Час дії замовлення минув. Перевір історію замовлень та онови сторінку, щоб почати знову.'},
 en:{preparing:'Preparing payment…',continue:'Continue to WayForPay ↗',redirecting:'Opening the secure payment page…',retry:'If the payment page did not open, check your order history first. If you have not paid, you may retry the same order.',expired:'This order has expired. Check your order history and refresh to start again.'},
 fr:{preparing:'Préparation du paiement…',continue:'Accéder à WayForPay ↗',redirecting:'Ouverture de la page de paiement sécurisée…',retry:'Si la page ne s’ouvre pas, vérifiez d’abord vos commandes. Si vous n’avez pas payé, vous pouvez réessayer avec la même commande.',expired:'La commande a expiré. Vérifiez vos commandes et actualisez la page pour recommencer.'}
})[lang];

function paymentCard(product,{compact=false,label=salesWords[9]}={}){
 const card=el('div',compact?'dy-club-offer':'');card.dataset.saleProductId=product.id;
 const description=compact?el('strong','dy-club-price',salesMoney(product.price_minor,product.currency)):el('p','',(isRootCourseOffer(product)?'ROOT.':product.title)+' · '+salesMoney(product.price_minor,product.currency)+' · '+product.access_days+' '+salesWords[7]);
 const action=el('div');
 const prepare=btn(label,async()=>{
  prepare.textContent=paymentCopy.preparing;
  try{
   const data=await api('sales/checkout?lang='+lang,{id:product.id});
   if(!action.isConnected)return;
   if(!data.fields?.merchantSignature||!data.fields?.orderReference||!Number.isSafeInteger(data.amount_minor)||data.amount_minor<=0)throw Error(t[36]);
   if(isRootCourseOffer(product)&&!model.admin)saleStarted(api,data.order_reference).catch(()=>{});
   const form=el('form');
   form.method='POST';
   form.action='https://secure.wayforpay.com/pay';
   form.target='_self';
   form.enctype='application/x-www-form-urlencoded';
   form.acceptCharset='UTF-8';
   for(const [name,value] of Object.entries(data.fields)){
    const input=el('input');input.type='hidden';input.name=name;input.value=String(value);form.append(input);
   }
   const amount=el('p','',salesWords[10]+': '+salesMoney(data.amount_minor,'UAH'));
   const pay=el('button','dy-btn primary',paymentCopy.continue);pay.type='submit';
   const feedback=el('p','dy-muted','');feedback.setAttribute('role','status');
   const expires=Number(data.fields.orderDate)*1000+Number(data.fields.orderTimeout||900)*1000;
   let submitted=false;
   form.addEventListener('submit',event=>{
    if(Number.isFinite(expires)&&Date.now()>=expires){event.preventDefault();pay.disabled=true;feedback.textContent=paymentCopy.expired;return}
    if(submitted){event.preventDefault();return}
    submitted=true;pay.disabled=true;feedback.textContent=paymentCopy.redirecting;
    // Do not prevent the native form POST. If navigation fails, retry the same reference.
    setTimeout(()=>{if(form.isConnected){submitted=false;pay.disabled=false;feedback.textContent=paymentCopy.retry}},10000);
   });
   form.append(amount,pay,feedback);
   action.replaceChildren(form);
   pay.focus({preventScroll:true});
  }catch(err){if(err?.code==='payment_check_required'){notice(orderCopy.blocked,true);return}throw err}finally{prepare.textContent=label}
 },true);
 action.append(prepare);card.append(description);if(compact)card.append(el('small','dy-muted',product.access_days+' '+salesWords[7]));card.append(action);return card;
}
async function loadStudentSales(target,courseId=BASE_ID,profile=false){
 const [p,o]=await Promise.all([api('sales/products?lang='+lang),api('sales/orders')]);
 if(!target.isConnected)return;
 const products=p.products.filter(x=>(x.course_id||BASE_ID)===courseId);const orders=o.orders.filter(x=>(x.course_id||BASE_ID)===courseId);const current=courseId===CLUB_ID?model.club?.state:model.state;
 if(products.length){
  const box=el(!profile&&current==='active'?'details':'div','dy-panel dy-sale-purchase');
  if(!profile)box.append(el(current==='active'?'summary':'h3','',salesWords[20]));box.append(el('p','dy-muted',salesWords[14]));
  for(const product of products)box.append(paymentCard(product));
  target.append(box);
 }else if(profile)target.append(el('p','dy-muted',profileCopy.empty));
 if(orders.length){
  const d=el('details');d.append(el('summary','',salesWords[12]),el('p','dy-muted',salesWords[15]),studentOrderCards(orders,products));target.append(d);
 }else if(profile)target.append(el('h3','',salesWords[12]),el('p','dy-muted',salesWords[13]));
}
