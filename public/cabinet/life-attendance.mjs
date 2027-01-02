export function life(app,api,row,full){
 function add(parent,tag,text){const n=document.createElement(tag);if(text)n.textContent=text;parent.append(n);return n}
 const box=add(app,'section');box.className='life-roll';
 const head=add(box,'header');add(head,'strong','LIFE · Присутність');add(head,'button','Студія').onclick=full;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date());
 function date(p,v,label){const x=add(p,'input');x.type='date';x.value=v;x.setAttribute('aria-label',label);return x}
 const day=date(box,today,'Дата тренування');day.max=today;
 const search=add(box,'input');search.type='search';search.placeholder='Ім’я або email';
 const toggle=add(box,'button'),summary=add(box,'p'),msg=add(box,'div'),list=add(box,'div');msg.role='status';box.append(row);
 let data=[],periods=false,busy=false;
 function draw(){
  list.replaceChildren();toggle.textContent=periods?'До відвідуваності':'Оплачені підписки';
  const active=data.filter(x=>x.active);
  summary.textContent='Присутні '+active.filter(x=>x.dates.includes(day.value)).length+' / '+active.length;
  for(const s of (periods?data:active).filter(s=>(s.name+' '+s.email).toLowerCase().includes(search.value.trim().toLowerCase()))){
   const item=add(list,'article');
   if(periods){
    add(item,'strong',s.name);add(item,'small',s.email);
    const from=date(add(item,'label','Від '),s.start||day.value,'Від'),to=date(add(item,'label','До '),s.end||'','До');
    add(item,'button','Зберегти період').onclick=()=>{if(!from.value||to.value<from.value){msg.textContent='Перевір обидві дати';return}run({action:'period',student:s.id,start:from.value,end:to.value})}
   }else{
    const yes=s.dates.includes(day.value),button=add(item,'button',(yes?'✓  ':'○  ')+s.name);button.setAttribute('aria-pressed',String(yes));button.onclick=()=>run({action:'mark',student:s.id,present:!yes});
   }
   const history=add(item,'details');add(history,'summary','Відвідування · '+s.dates.length);add(history,'p',s.dates.join(' · ')||'Поки немає');
  }
  if(!list.children.length)add(list,'p',search.value?'Нікого не знайдено':periods?'Немає оплат LIFE у CRM.':'Немає активних періодів. Перевір оплачені підписки.')
 }
 async function run(payload){
  if(busy||!day.value||day.value>today)return;
  busy=true;day.disabled=toggle.disabled=search.disabled=list.inert=true;msg.textContent='Оновлення…';
  try{const r=await api('admin/life-attendance',{...payload,day:day.value});data=r.rows;draw();msg.textContent=r.warning?'Частина джерел CRM недоступна.':payload.action==='list'?'':'Збережено'}
  catch{data=[];list.replaceChildren();summary.textContent='';msg.textContent='Не вдалося підтвердити дані. ';add(msg,'button','Оновити').onclick=()=>run({action:'list'})}
  finally{busy=false;day.disabled=toggle.disabled=search.disabled=list.inert=false}
 }
 toggle.onclick=()=>{periods=!periods;draw()};search.oninput=draw;day.onchange=()=>{if(!day.value||day.value>today)day.value=today;run({action:'list'})};run({action:'list'})
}
