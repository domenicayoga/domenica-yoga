const P=['ROOT','FLOW','LIFE'],DAY=86400000;
const fields={Transactions:['transaction_id','date','client_id','product','amount_uah','fee_uah','status'],Costs:['month','product','ad_spend_uah','fixed_cost_uah'],Funnel:['period','product','traffic','leads','orders','paid','completed'],Activity:['client_id','product','start_date','last_active_date','progress_pct']};
const money=v=>v==null?'—':'₴'+Math.round(v).toLocaleString('uk-UA').replace(/\s/g,' ');
const number=v=>v==null?'—':Math.round(v).toLocaleString('uk-UA').replace(/\s/g,' ');
const percent=v=>v==null?'—':v.toFixed(1).replace('.',',')+'%';
const ratio=(a,b)=>a==null||!b?null:a/b;
const pct=(a,b)=>{const r=ratio(a,b);return r==null?null:100*r};
const iso=d=>new Date(d).toISOString().slice(0,10),ms=d=>Date.parse(d+'T00:00:00Z'),shift=(d,n)=>iso(ms(d)+n*DAY);
const inRange=(d,a,b)=>d&&d>=a&&d<=b;
const weekStart=d=>shift(d,-((new Date(ms(d)).getUTCDay()+6)%7));
const weekDate=w=>shift(weekStart(w.slice(0,4)+'-01-04'),(Number(w.slice(6))-1)*7);
const days=(a,b)=>Array.from({length:Math.max(0,Math.round((ms(b)-ms(a))/DAY)+1)},(_,i)=>shift(a,i));
const sum=(r,k)=>r.reduce((n,x)=>n+Number(x[k]||0),0);
const key=r=>JSON.stringify([r.transaction_id,r.status]);
export function mergeData(data){
 const tx=new Map(data.transactions.map(r=>[key(r),r]));
 for(const r of data.inputs.Transactions){const old=tx.get(key(r));tx.set(key(r),old?{...old,fee_uah:r.fee_uah??old.fee_uah}:{...r})}
 const settled=new Set([...tx.values()].filter(r=>r.status==='refunded').map(r=>r.transaction_id));
 const transactions=[...tx.values()].filter(r=>r.status!=='pending_refund'||!settled.has(r.transaction_id));
 const acts=new Map(data.activity.map(r=>[JSON.stringify([r.client_id,r.product,r.start_date]),r]));
 for(const r of data.inputs.Activity)acts.set(JSON.stringify([r.client_id,r.product,r.start_date]),r);
 return {...data,transactions,activity:[...acts.values()]};
}
function cost(data,a,b,products){
 let ad=0,fixed=0,known=true;
 const months=[...new Set(days(a,b).map(d=>d.slice(0,7)))];
 for(const m of months){
  const first=m+'-01',next=new Date(ms(first));next.setUTCMonth(next.getUTCMonth()+1);const last=shift(iso(next),-1);
  const fraction=(ms(b<last?b:last)-ms(a>first?a:first)+DAY)/(ms(last)-ms(first)+DAY);
  const all=data.inputs.Costs.find(r=>r.month===m&&r.product==='ALL');
  for(const p of products){
   const row=data.inputs.Costs.find(r=>r.month===m&&r.product===p);
   if(!row&&!all){known=false;continue}
   ad+=fraction*((row?.ad_spend_uah||0)+(all?.ad_spend_uah||0)/3);
   fixed+=fraction*((row?.fixed_cost_uah||0)+(all?.fixed_cost_uah||0)/3);
  }
 }
 return {ad:known?ad:null,fixed:known?fixed:null};
}
export function calculate(data,a,b,products){
 const history=data.transactions.filter(r=>products.includes(r.product)),records=history.filter(r=>inRange(r.date,a,b));
 const paid=records.filter(r=>r.status==='paid'),refunds=records.filter(r=>r.status==='refunded'),pending=records.filter(r=>r.status==='pending_refund');
 const gross=sum(paid,'amount_uah'),actual=sum(refunds,'amount_uah'),expected=sum(pending,'amount_uah'),fees=paid.some(r=>r.fee_uah==null)?null:sum(paid,'fee_uah');
 const {ad,fixed}=cost(data,a,b,products),profit=fees==null||ad==null||fixed==null?null:gross-actual-fees-ad-fixed;
 const first=new Map();for(const r of history.filter(r=>r.status==='paid'&&r.date<=b)){if(!first.has(r.client_id)||first.get(r.client_id)>r.date)first.set(r.client_id,r.date)}
 const newClients=[...first.values()].filter(d=>inRange(d,a,b)).length;
 const allPaid=history.filter(r=>r.status==='paid'&&r.date<=b),clients=new Set(allPaid.map(r=>r.client_id)),ltv=ratio(sum(allPaid,'amount_uah'),clients.size),cac=ratio(ad,newClients);
 return {gross,actual,expected,fees,ad,fixed,profit,margin:pct(profit,gross),sales:paid.length,aov:ratio(gross,paid.length),refundRate:pct(refunds.length,paid.length),ltv,cac,newClients,records};
}
const funnelKeys=['traffic','leads','orders','paid','completed'];
function funnel(data,a,b,ps){
 const rows=data.inputs.Funnel.filter(r=>ps.includes(r.product)&&weekDate(r.period)>=a&&shift(weekDate(r.period),6)<=b);
 const weeks=[...new Set(rows.map(r=>r.period))];
 const vals=funnelKeys.map(k=>rows.length?sum(rows,k):null);
 const old=data.inputs.Funnel.filter(r=>ps.includes(r.product)&&shift(weekDate(r.period),6)<a);
 const base=funnelKeys.map((k,i)=>i?old.map(r=>r[funnelKeys[i-1]]?100*(1-r[k]/r[funnelKeys[i-1]]):null).filter(v=>v!=null):[]);
 const drops=vals.map((n,i)=>i&&vals[i-1]?100*(1-n/vals[i-1]):null);
 return {vals,drops,bottleneck:drops.map((v,i)=>v!=null&&base[i].length>0&&v>sum(base[i].map(x=>({x})),'x')/base[i].length*1.15),weeks:weeks.length,complete:weeks.every(w=>ps.every(p=>rows.some(r=>r.period===w&&r.product===p)))};
}
const el=(tag,cls='',value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const button=(s,fn)=>{const b=el('button','dy-btn',s);b.type='button';b.onclick=fn;return b};
const panel=title=>{const p=el('section','dy-panel dy-ov-panel');p.append(el('h3','',title));return p};
const table=(heads,rows)=>{const wrap=el('div','dy-ov-scroll'),t=el('table','dy-ov-table'),h=el('thead'),hr=el('tr');for(const v of heads)hr.append(el('th','',v));h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const v of row){const td=el('td');if(v instanceof Node)td.append(v);else td.textContent=v;tr.append(td)}b.append(tr)}t.append(b);wrap.append(t);return wrap};
function trend(data,a,b,ps,compare,previous){
 const p=panel('Тренди'),daily=days(a,b).map(d=>({d,...calculate(data,d,d,ps)})),prior=compare?days(...previous).map(d=>calculate(data,d,d,ps)):[];
 const W=720,H=248,L=76,R=54,T=16,B=36,plotW=W-L-R,plotH=H-T-B;
 const moneyVals=[...daily,...prior].flatMap(x=>[x.gross,x.profit]).filter(x=>x!=null);
 const lo=Math.min(0,...moneyVals),hi=Math.max(1,...moneyVals),margins=[...daily,...prior].map(x=>x.margin).filter(x=>x!=null),ml=Math.min(0,...margins),mh=Math.max(100,...margins);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Дохід, прибуток та маржа за датами');
 const add=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;svg.append(n);return n};
 const x=i=>L+(daily.length===1?plotW/2:i/(daily.length-1)*plotW),y=(v,margin=false)=>T+plotH*((margin?mh:hi)-v)/(margin?mh-ml:hi-lo);
 let peak=0,lastWeek='';daily.forEach((v,i)=>{const w=weekStart(v.d);if(w!==lastWeek){lastWeek=w;peak=0}peak=Math.max(peak,v.gross);if(peak>0&&v.gross<peak*.85){const width=plotW/Math.max(1,daily.length-1);add('rect',{x:Math.max(L,x(i)-width/2),y:T,width:Math.min(L+plotW,x(i)+width/2)-Math.max(L,x(i)-width/2),height:plotH,fill:'#b86e59',opacity:.14})}});
 for(let i=0;i<=4;i++){const f=i/4,yy=T+f*plotH;add('line',{x1:L,x2:W-R,y1:yy,y2:yy,stroke:'#e8e4de'});add('text',{x:L-6,y:yy+4,'text-anchor':'end',fill:'#607C91','font-size':11},money(hi-f*(hi-lo)));add('text',{x:W-R+6,y:yy+4,fill:'#607C91','font-size':11},Math.round(mh-f*(mh-ml))+'%')}
 const step=Math.max(1,Math.ceil(daily.length/6));daily.forEach((v,i)=>{if(i%step===0||i===daily.length-1)add('text',{x:x(i),y:H-11,'text-anchor':'middle',fill:'#607C91','font-size':11},v.d.slice(5))});
 const series=[['gross','#242b38','Дохід'],['profit','#d4a017','Прибуток'],['margin','#607c91','Маржа %']];
 for(const [k,c] of series)for(const [arr,dashed] of [[daily,false],[prior,true]]){let path='',points=[];arr.forEach((v,i)=>{if(v[k]==null){points=[];return}const xx=x(i),yy=y(v[k],k==='margin');path+=(points.length?' L':' M')+xx+' '+yy;points.push(i);if(arr.length===1)add('circle',{cx:xx,cy:yy,r:3,fill:c})});if(path)add('path',{d:path,stroke:c,'stroke-width':2,fill:'none',...(dashed?{'stroke-dasharray':'5 5',opacity:.65}:{})})}
 const legend=el('div','dy-ov-legend');for(const [,color,label] of series){const s=el('span','',label),dot=el('i');dot.style.background=color;s.prepend(dot);legend.append(s)}if(compare)legend.append(el('span','','– – Попередній період'));p.append(legend,svg,el('small','dy-ov-muted','Тепла зона: дохід нижче тижневого піку більш ніж на 15%.'));return p;
}
function cohorts(data,a,b,ps){
 const p=panel('Когорти · Retention'),asOf=b<data.today?b:data.today,groups=new Map();
 for(const r of data.activity.filter(r=>ps.includes(r.product)&&inRange(r.start_date,a,asOf))){const k=weekStart(r.start_date);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 const body=[...groups].sort(([x],[y])=>x.localeCompare(y)).map(([w,rs])=>[w+' · '+rs.length,...[1,2,3,4].map(i=>{const eligible=rs.filter(r=>shift(r.start_date,7*i-1)<=asOf);if(!eligible.length)return '—';const active=eligible.filter(r=>r.last_active_date&&(r.last_active_date>=shift(r.start_date,7*i-1)||(r.progress_pct===100&&r.last_active_date<=asOf))).length;const v=100*active/eligible.length;const cell=el('span','dy-ov-heat',percent(v));cell.style.backgroundColor=`rgba(212,160,23,${.07+v/100*.43})`;cell.title=active+' / '+eligible.length;return cell})]);
 if(body.length)p.append(table(['Старт','W1','W2','W3','W4'],body));else p.append(el('p','dy-ov-muted','Немає даних про старт учнів.'));
 p.append(el('small','dy-ov-muted','Частка тих, хто завершив курс або мав активність не раніше кінця тижня; незавершені періоди — «—». Оцінка за останньою зафіксованою активністю, не відвідування.'));return p;
}
function csvCell(value){let s=String(value??'');if(/^[=+\-@\t\r]/.test(s)&&typeof value!=='number')s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
function download(rows,name){const blob=new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function parseCSV(input){let out=[],row=[],val='',quoted=false;const text=input.replace(/^\ufeff/,'');const delim=text.split(/\r?\n/,1)[0].includes(';')?';':',';for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){val+='"';i++}else quoted=!quoted}else if(!quoted&&c===delim){row.push(val);val=''}else if(!quoted&&c==='\n'){row.push(val.replace(/\r$/,''));out.push(row);row=[];val=''}else val+=c}if(quoted)throw Error('Незакриті лапки у CSV');if(val||row.length){row.push(val.replace(/\r$/,''));out.push(row)}const head=out.shift()?.map(v=>v.trim());if(!head)return [];return out.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]??''])))}
export async function renderOverview(target,{api,notice,onProduct}){
 const wrap=el('div','dy-overview');target.append(wrap);wrap.append(el('p','dy-ov-muted','Завантаження огляду…'));
 let data=mergeData(await api('admin/overview/data'));if(!wrap.isConnected)return;
 wrap.replaceChildren();
 let a=data.today.slice(0,7)+'-01',b=data.today,selected='ALL',compare=false,currentKind='Transactions';
 const toolbar=el('div','dy-ov-toolbar'),from=el('input'),to=el('input');from.type=to.type='date';from.value=a;to.value=b;
 const range=el('div','dy-ov-dates');for(const [label,i] of [['Від',from],['До',to]]){const l=el('label','',label);l.append(i);range.append(l)}
 const presets=el('select');for(const [v,label] of [['','Період'],['month','Цей місяць'],['last','Минулий місяць'],['7','Останні 7 днів'],['30','Останні 30 днів'],['90','Останні 90 днів']]){const o=el('option','',label);o.value=v;presets.append(o)}
 const toggle=el('label','dy-ov-toggle'),check=el('input');check.type='checkbox';toggle.append(check,document.createTextNode('Попередній період'));
 const product=el('select');for(const p of ['ALL',...P]){const o=el('option','',p==='ALL'?'Усі 3 продукти':p);o.value=p;product.append(o)}
 const dashboard=el('div','dy-ov-dashboard'),message=el('p','dy-ov-muted');const sources=el('details','dy-panel dy-ov-sources');sources.append(el('summary','','Джерела даних'));const editor=el('div');sources.append(editor);
 toolbar.append(range,presets,toggle,product,button('Експорт CSV',()=>{const ps=selected==='ALL'?P:[selected],m=calculate(data,a,b,ps);const keys=['gross','profit','margin','sales','aov','actual','expected','ltv','cac','fees','ad','fixed','newClients'];const rows=[['date_from','date_to','product',...keys],...ps.concat(selected==='ALL'?['ALL']:[]).map(p=>{const v=calculate(data,a,b,p==='ALL'?P:[p]);return [a,b,p,...keys.map(k=>v[k])]})];download(rows,'overview-'+a+'-'+b+'.csv')}));wrap.append(toolbar,message,dashboard,sources);
 const refresh=async()=>{data=mergeData(await api('admin/overview/data'));paint();drawSources()};
 function paint(){
  const ps=selected==='ALL'?P:[selected],n=days(a,b).length,previous=[shift(a,-n),shift(a,-1)],m=calculate(data,a,b,ps),old=compare?calculate(data,...previous,ps):null,f=funnel(data,a,b,ps),fo=funnel(data,...previous,ps);
  dashboard.replaceChildren();
  message.textContent=[...data.warnings,m.profit==null?'Для прибутку потрібні всі комісії та витрати за період (можна вказати 0).':'',compare?'Порівняння: '+previous.join(' — '):''].filter(Boolean).join(' · ');
  const row=el('div','dy-ov-kpis');
  const metrics=[['Валовий дохід',money(m.gross),'',m.gross,old?.gross],['Чистий прибуток',money(m.profit),'Маржа '+percent(m.margin),m.profit,old?.profit],['Продажі / AOV',number(m.sales),'AOV '+money(m.aov),m.sales,old?.sales],['Повернення · фактично',money(m.actual),'Очікувані '+money(m.expected),m.actual,old?.actual],['LTV / CAC',money(m.ltv),'CAC '+money(m.cac),m.ltv,old?.ltv]];
  for(const [label,val,sub,now,before] of metrics){const k=panel(label);k.append(el('strong','dy-ov-value',val));if(sub)k.append(el('small','',sub));if(old&&now!=null&&before!=null&&before!==0)k.append(el('small','dy-ov-muted',(now>=before?'+':'')+percent((now-before)/Math.abs(before)*100)+' до попер. періоду'));row.append(k)}
  dashboard.append(row);
  const second=el('div','dy-ov-row2'),fun=panel('Воронка'),labels=['Трафік','Реєстрація','Заявка','Оплата','Дійшли до кінця'];
  for(let i=0;i<labels.length;i++){const r=el('div','dy-ov-funnel-row'),top=el('div','dy-ov-funnel-label');top.append(el('span','',labels[i]),el('strong','',number(f.vals[i])));const bar=el('div','dy-ov-bar'),fill=el('div');fill.style.width=(pct(f.vals[i],f.vals[0])||0)+'%';bar.append(fill);r.append(top,bar);if(i){const line=el('small','dy-ov-muted','Відвал '+percent(f.drops[i])+(f.vals[i-1]!=null?' · '+number(f.vals[i-1]-f.vals[i])+' осіб':''));if(f.bottleneck[i])line.append(el('span','dy-ov-badge','Вузьке місце'));r.append(line)}fun.append(r)}
  fun.append(el('small','dy-ov-muted',f.weeks?'Повні ISO-тижні: '+f.weeks+(f.complete?'':' · неповні дані продуктів')+'. Норма — середній відвал за попередні тижні.':'Немає даних за повні тижні обраного періоду.'));second.append(trend(data,a,b,ps,compare,previous),fun);dashboard.append(second);
  const third=el('div','dy-ov-row3'),unit=panel('Юніт-економіка'),rows=P.map(p=>{const v=calculate(data,a,b,[p]),price=data.prices[p]||[],distinct=[...new Set(price)],status=v.profit==null||!v.sales?'—':v.margin<0||v.refundRate>15?'Критично':v.margin<20||v.refundRate>5?'Увага':'Стабільно';const link=button(p,()=>onProduct(p));link.className='dy-ov-product';return [link,distinct.length===1?money(distinct[0]):distinct.length>1?money(Math.min(...distinct))+'–'+money(Math.max(...distinct)):money(v.aov),number(v.sales),percent(v.margin),percent(v.refundRate),el('span','dy-ov-status '+(status==='Критично'?'is-bad':status==='Увага'?'is-warn':''),status)]});
  unit.append(table(['Продукт','Ціна','К-сть','Маржа','Поверн.','Статус'],selected==='ALL'?rows:rows.filter((_,i)=>P[i]===selected)));
  const alerts=panel('Алерти та аномалії'),items=[],conversion=pct(f.vals[3],f.vals[0]),priorConversion=pct(fo.vals[3],fo.vals[0]),prev=calculate(data,...previous,ps);
  if(conversion!=null&&priorConversion>0&&Math.abs(conversion/priorConversion-1)>.15)items.push('Конверсія '+(conversion<priorConversion?'впала':'зросла')+': '+percent(priorConversion)+' → '+percent(conversion));
  if(m.refundRate!=null&&prev.refundRate!=null&&m.refundRate>prev.refundRate*1.15)items.push('Зростання повернень: '+percent(prev.refundRate)+' → '+percent(m.refundRate));
  if(m.profit!=null&&m.profit-m.expected<0)items.push('Ризик дефіциту: прибуток не покриває очікувані повернення (не прогноз залишку на рахунку).');
  if(items.length)for(const s of items.slice(0,3))alerts.append(el('p','dy-ov-alert',s));else alerts.append(el('p','dy-ov-muted','Немає виявлених аномалій за доступними даними.'));
  third.append(unit,cohorts(data,a,b,ps),alerts);dashboard.append(third);
 }
 function change(){if(!from.value||!to.value||from.value>to.value||ms(to.value)-ms(from.value)>366*DAY){message.textContent='Оберіть коректний період до 367 днів.';return}a=from.value;b=to.value;paint()}
 from.onchange=to.onchange=()=>{presets.value='';change()};check.onchange=()=>{compare=check.checked;paint()};product.onchange=()=>{selected=product.value;paint()};
 presets.onchange=()=>{const v=presets.value;if(!v)return;const today=data.today,first=today.slice(0,7)+'-01';if(v==='month'){from.value=first;to.value=today}else if(v==='last'){to.value=shift(first,-1);from.value=to.value.slice(0,7)+'-01'}else{from.value=shift(today,1-Number(v));to.value=today}change()};
 function drawSources(edit=null){
  editor.replaceChildren();const tabs=el('div','dy-ov-tabs');for(const kind of Object.keys(fields)){const b=button(kind,()=>{currentKind=kind;drawSources()});if(kind===currentKind)b.classList.add('primary');tabs.append(b)}editor.append(tabs);
  editor.append(el('p','dy-ov-muted',({Transactions:'Оплати WayForPay підтягуються автоматично. Для комісії вкажіть той самий transaction_id (номер замовлення); інші оплати додавайте з унікальним ID. Повернення — окремий рядок із датою події.',Costs:'Вкажіть витрати або 0 за кожен місяць. ALL розподіляється порівну між трьома продуктами; витрати розподіляються пропорційно дням.',Funnel:'Вносьте підсумки за повний ISO-тиждень (2026-W49).',Activity:'Прогрес ROOT / FLOW підтягується з кабінету; LIFE та уточнення можна внести вручну.'})[currentKind]));
  const cols=fields[currentKind],bar=el('div','dy-ov-tabs'),file=el('input');file.type='file';file.accept='.csv,text/csv';file.hidden=true;
  const save=async(rows,replace_id)=>{try{await api('admin/overview/inputs',{kind:currentKind,rows,replace_id});await refresh();notice('Збережено')}catch(e){notice(e.code?.startsWith('overview_')?'Перевірте поля: '+e.code:e.message,true)}};
  file.onchange=async()=>{try{const rows=parseCSV(await file.files[0].text());if(!rows.length||rows.length>100)throw Error('CSV: від 1 до 100 рядків за раз.');if(!cols.every(k=>Object.hasOwn(rows[0],k)))throw Error('Перевірте назви колонок CSV.');if(confirm('Додати або оновити '+rows.length+' записів?'))await save(rows)}catch(e){notice(e.message,true)}finally{file.value=''}};
  bar.append(button('+ Додати',()=>drawSources({})),button('CSV шаблон',()=>download([cols],currentKind+'.csv')),button('Завантажити CSV',()=>file.click()),file);editor.append(bar);
  if(edit){const form=el('form','dy-ov-form');for(const k of cols){const label=el('label','',k);let input;if(k==='product'||k==='status'){input=el('select');const opts=k==='product'?[...P,...(currentKind==='Costs'?['ALL']:[])]:['paid','refunded','pending_refund'];for(const v of opts){const o=el('option','',v);o.value=v;input.append(o)}}else{input=el('input');input.type=k==='month'?'month':k==='period'?'week':k.includes('date')?'date':/uah|pct|traffic|leads|orders|completed|^paid$/.test(k)?'number':'text';if(input.type==='number'){input.min='0';input.step='any'}}input.name=k;if(edit[k]!=null)input.value=edit[k];input.required=!['fee_uah','last_active_date','progress_pct'].includes(k);label.append(input);form.append(label)}const submit=el('button','dy-btn primary','Зберегти');submit.type='submit';form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;await save([Object.fromEntries(new FormData(form))],edit.id);submit.disabled=false};form.append(submit,button('Скасувати',()=>drawSources()));editor.append(form)}
  const manual=data.inputs[currentKind];const auto=currentKind==='Transactions'?data.transactions.filter(r=>r.automatic):currentKind==='Activity'?data.activity.filter(r=>r.automatic):[];const list=[...manual,...auto.filter(r=>!manual.some(m=>currentKind==='Transactions'?key(m)===key(r):m.client_id===r.client_id&&m.product===r.product&&m.start_date===r.start_date))];
  if(list.length){const max=100;editor.append(table([...cols,''],list.slice(0,max).map(r=>{const controls=el('div','dy-ov-tabs');controls.append(button(r.automatic?'Уточнити':'Ред.',()=>drawSources({...r})));if(!r.automatic)controls.append(button('×',async()=>{if(!confirm('Видалити запис?'))return;try{await api('admin/overview/inputs',{kind:currentKind,remove:r.id});await refresh()}catch(e){notice(e.message,true)}}));return [...cols.map(k=>r[k]??'—'),controls]})));if(list.length>max)editor.append(el('small','dy-ov-muted','Показано перші 100; усі записи враховано у розрахунках.'))}else editor.append(el('p','dy-ov-muted','Записів ще немає.'));
 }
 paint();drawSources();
}
