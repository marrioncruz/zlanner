(()=>{
const app=document.getElementById('app');
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d||1)};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const today=()=>{const t=new Date();return t.getFullYear()<2027?new Date(2027,0,1):t};

/* ---------- photos: kept in this browser's IndexedDB ---------- */
const SITE=true; // the GitHub Pages build: no account, no Pi server
const PH={db:null,urls:new Map()};
const idbOpen=()=>PH.db||(PH.db=new Promise((res,rej)=>{const r=indexedDB.open('zlanner',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const idbDo=async(mode,fn)=>{const d=await idbOpen();return new Promise((res,rej)=>{const t=d.transaction('photos',mode),st=t.objectStore('photos');const r=fn(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})};
async function loadPhotos(){try{const d=await idbOpen();await new Promise((res,rej)=>{const t=d.transaction('photos','readonly'),c=t.objectStore('photos').openCursor();c.onsuccess=()=>{const cur=c.result;if(cur){PH.urls.set(cur.key,URL.createObjectURL(cur.value));cur.continue()}};t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){}}
window.ZlannerPhotos={all:async()=>{const out={};const d=await idbOpen();await new Promise((res,rej)=>{const t=d.transaction('photos','readonly'),c=t.objectStore('photos').openCursor();c.onsuccess=()=>{const cur=c.result;if(cur){out[cur.key]=cur.value;cur.continue()}};t.oncomplete=res;t.onerror=()=>rej(t.error)});return out},
  put:async(id,blob)=>{await idbDo('readwrite',st=>st.put(blob,id));PH.urls.set(id,URL.createObjectURL(blob))},
  clear:async()=>{await idbDo('readwrite',st=>st.clear());PH.urls.clear()},count:()=>PH.urls.size};

/* ---------- storage: one document per planner page ---------- */
let db=null,base=null,piDocs=null,mode='connecting';
const store={}; // key -> {data, loaded, dirty:{}, timer, saving, off}
const local={get(k){try{return JSON.parse(localStorage.getItem('zlanner:'+k))||{}}catch(e){return{}}},set(k,v){try{localStorage.setItem('zlanner:'+k,JSON.stringify(v))}catch(e){}}};
const status=()=>{const el=document.getElementById('status');if(!el)return;
  const waiting=mode==='db'&&Object.values(store).some(s=>!s.loaded);
  const pending=Object.values(store).some(s=>s.saving||Object.keys(s.dirty).length);
  el.textContent=mode==='connecting'?'Opening your planner…':mode==='local'?'Saved in this browser only':mode==='error'&&piDocs?'Could not save to the Pi. Trying again.':mode==='pi'?(pending?'Saving…':'Saved on this Pi'):mode==='error'?'Could not save. Your typing is still here; trying again.':pending?'Saving…':waiting?'Loading your entries…':'Saved to your account'};
let used=new Set();
function page(key){
  used.add(key);
  if(store[key])return store[key];
  const s=store[key]={data:{},loaded:false,dirty:{},saving:false};
  if(mode==='local'){s.data=local.get(key);s.loaded=true}
  else if(piDocs){s.data=Object.assign({},piDocs[key]);s.loaded=true}
  else if(mode!=='connecting')watch(key,s);
  return s;
}
function watch(key,s){
  s.off=db.doc(base+'/'+key).onSnapshot(snap=>{
    if(!snap.exists && snap.metadata&&snap.metadata.fromCache)return;
    s.data=Object.assign({},snap.exists?snap.data():{},s.dirty);
    const fresh=!(snap.metadata&&snap.metadata.fromCache),first=fresh&&!s.loaded;if(fresh)s.loaded=true;refresh(key);if(first&&Object.keys(s.dirty).length)schedule(key);
  },()=>{mode='error';status()});
}
function schedule(key){const s=store[key];clearTimeout(s.timer);s.timer=setTimeout(()=>save(key),700);status()}
async function save(key){
  const s=store[key];
  if(!s||!Object.keys(s.dirty).length)return;
  if(mode==='local'){local.set(key,s.data);s.dirty={};return status()}
  if(piDocs){ // saving to the little server on the Raspberry Pi
    if(s.saving)return;const sent=Object.assign({},s.dirty),body=JSON.stringify(s.data);s.saving=true;status();
    try{const r=await fetch('api/doc/'+key,{method:'PUT',headers:{'Content-Type':'application/json'},body,keepalive:body.length<20000});if(!r.ok)throw 0;
      piDocs[key]=JSON.parse(body);for(const k in sent)if(s.dirty[k]===sent[k])delete s.dirty[k];mode='pi';s.saving=false;if(Object.keys(s.dirty).length)schedule(key)}
    catch(e){s.saving=false;mode='error';s.timer=setTimeout(()=>save(key),5000)}
    return status()}
  if(!db||!s.loaded||s.saving||!Object.keys(s.dirty).length)return;
  const sent=Object.assign({},s.dirty);s.saving=true;status();
  try{await db.doc(base+'/'+key).set(Object.assign({},s.data));
    for(const k in sent)if(s.dirty[k]===sent[k])delete s.dirty[k];
    mode='db';s.saving=false;if(Object.keys(s.dirty).length)schedule(key)}
  catch(e){s.saving=false;mode='error';s.timer=setTimeout(()=>save(key),5000)}
  status();
}
function put(key,f,v){const s=page(key);s.data[f]=v;s.dirty[f]=v;schedule(key);
  const m=/^(day|week)-(\d{4}-\d\d-\d\d)$/.exec(key); // mark the calendar
  if(m&&m[1]==='day'){const ix=page('index');if(!ix.data[m[2]]){ix.data[m[2]]=1;ix.dirty[m[2]]=1;schedule('index')}}
}
addEventListener('visibilitychange',()=>{if(document.hidden)for(const k in store)save(k)});

/* ---------- building blocks ---------- */
const h=(tag,attrs,...kids)=>{const e=document.createElement(tag);for(const k in attrs||{}){const v=attrs[k];if(v==null||v===false)continue;if(k.startsWith('on'))e[k]=v;else if(k==='class')e.className=v;else e.setAttribute(k,v===true?'':v)}e.append(...kids.flat().filter(x=>x!=null));return e};
let bound=[],after=[];
function field(key,f,type,label,extra){
  let el;
  if(type==='area')el=h('textarea',{rows:extra||4,'aria-label':label});
  else if(type==='select')el=h('select',{'aria-label':label},['',...extra].map(o=>h('option',{value:o},o||'—')));
  else el=h('input',{type:type||'text','aria-label':label,step:type==='number'?'any':null,inputmode:type==='number'?'decimal':null});
  const b={key,f,el};bound.push(b);show(b);
  el.addEventListener(type==='checkbox'||type==='select'?'change':'input',()=>{put(key,f,type==='checkbox'?el.checked:el.value);after.forEach(fn=>fn())});
  return el;
}
function show({key,f,el}){const v=page(key).data[f];if(el.type==='checkbox')el.checked=!!v;else if(el!==document.activeElement)el.value=v==null?'':v}
function refresh(key){bound.filter(b=>b.key===key).forEach(show);after.forEach(fn=>fn());status()}
const sec=(title,...body)=>h('section',null,h('h2',{class:'cond'},title),...body);
const cols=(a,b)=>h('div',{class:'cols'},h('div',null,a),h('div',null,b));
const lines=(key,id,n,nums)=>Array.from({length:n},(_,i)=>h('div',{class:'line'},nums?h('label',null,String(i+1)):null,field(key,id+i,'text',id+' '+(i+1))));
const checks=(key,id,n,labels)=>Array.from({length:labels?labels.length:n},(_,i)=>h('div',{class:'line'},field(key,id+'c'+i,'checkbox','done'),labels?h('span',null,labels[i]):field(key,id+i,'text',id+' '+(i+1))));
const area=(key,id,title,rows)=>sec(title,field(key,id,'area',title,rows));
/* table: cols = [[heading,type,options]] ; rows = labels[] or a starting count that can grow */
function table(key,id,columns,rows,opt={}){
  const grow=typeof rows==='number';
  const body=h('tbody');
  const addRow=i=>body.append(h('tr',null,grow?null:h('td',{class:'k'},rows[i]),columns.map((c,j)=>h('td',null,field(key,`${id}-${i}-${j}`,c[1],c[0]+' row '+(i+1),c[2])))));
  let n=0;
  const fill=()=>{const want=grow?Math.max(rows,page(key).data[id+'-n']||0):rows.length;while(n<want)addRow(n++)};
  fill();if(grow)after.push(fill);
  const head=h('tr',null,grow?null:h('th',null,opt.first||''),columns.map(c=>h('th',null,c[0])));
  const t=h('table',null,h('thead',null,head),body);
  if(opt.total){const foot=h('tr');t.append(h('tfoot',null,foot));
    const sum=()=>{foot.replaceChildren();if(!grow)foot.append(h('td',null,'Total'));columns.forEach((c,j)=>{let v=null;if(c[1]==='number'){v=0;for(let i=0;i<n;i++)v+=Number(page(key).data[`${id}-${i}-${j}`])||0}foot.append(h('td',null,v==null?(grow&&j===0?'Total':''):v.toLocaleString('en-US',{maximumFractionDigits:2})))})};
    sum();after.push(sum)}
  return h('div',null,h('div',{class:'scroll'},t),grow?h('button',{class:'add',onclick:()=>{put(key,id+'-n',n+1);fill()}},'+ Add a row'):null);
}
const PLATE=i=>`p${i}.jpg`;
const plates=(a,b,c)=>h('div',{class:'plates'},h('img',{class:'big',src:PLATE(a),alt:''}),h('div',{class:'stack'},h('img',{src:PLATE(b),alt:''}),h('img',{src:PLATE(c),alt:''})));
function title(text,prev,next,now){return h('div',{class:'title'},h('h1',{class:'cond'},text),prev?h('div',{class:'step'},h('a',{class:'btn',href:'#'+prev,'aria-label':'Previous'},'←'),h('a',{class:'btn',href:'#'+now},'Today'),h('a',{class:'btn',href:'#'+next,'aria-label':'Next'},'→')):null)}
const subnav=(items,cur)=>h('div',{class:'sub'},items.map(([hash,label])=>h('a',{class:'btn'+(hash===cur?' fill':''),href:'#'+hash},label)));

/* ---------- pages ---------- */
const DAYTIMES=['7:00','8:00','9:00','10:00','11:00','12:00','1:00','2:00','3:00','4:00','5:00','6:00','7:00 pm','8:00 pm','9:00 pm'];
/* what a day holds, for the Year grid and the month calendar: scheduled times, priorities, and the day's first photo */
function glance(ds){const d=page('day-'+ds).data,items=[];
  for(let i=0;i<DAYTIMES.length;i++){const v=String(d['time'+i]||'').trim();if(v)items.push(DAYTIMES[i].replace(' pm','p')+' '+v)}
  for(let i=0;i<5;i++){const v=String(d['pri'+i]||'').trim();if(v)items.push(v)}
  const p=(d.photos||[])[0];return {items,photo:p?p.id:''}}
function paintDay(a,ds){
  const on=!!page('index').data[ds];a.classList.toggle('has',on);
  const g=on?glance(ds):{items:[],photo:''},sig=g.items.join('\n')+'|'+g.photo.length+g.photo.slice(-24);
  if(a.dataset.sig===sig)return;a.dataset.sig=sig;
  let di=a.querySelector('.di');if(!di){di=h('span',{class:'di'});a.append(di)}
  di.replaceChildren(...[...(g.items.length>3?g.items.slice(0,2):g.items).map(t=>h('span',{class:'it'},t)),g.items.length>3?h('span',{class:'it'},'+'+(g.items.length-2)+' more'):null].filter(Boolean));
  a.classList.toggle('ph',!!g.photo);
  a.style.backgroundImage=g.photo?'linear-gradient(rgba(42,20,24,.12),rgba(42,20,24,.7)),url("'+photoSrc(g.photo)+'")':'';
}
function dayView(d){
  const k='day-'+iso(d),mk='habits-'+iso(d).slice(0,7),dn=d.getDate();
  const habits=h('div');
  let sig=null;const drawHabits=()=>{const names=Array.from({length:8},(_,i)=>page(mk).data['name'+i]||'');if(names.join('|')===sig)return;sig=names.join('|');
    bound=bound.filter(b=>!habits.contains(b.el));
    habits.replaceChildren(...names.flatMap((n,i)=>n?[h('div',{class:'line'},field(mk,`h-${i}-${dn}`,'checkbox',n),h('span',null,n))]:[]));
    if(!habits.children.length)habits.append(h('p',null,'Name your habits under ',h('a',{href:'#habits-'+iso(d).slice(0,7)},'Month → Habits and mood'),' and they show up here.'))};
  drawHabits();after.push(drawHabits);
  const times=DAYTIMES;
  const water=h('div',{class:'pills'},Array.from({length:8},(_,i)=>h('label',null,field(k,'water'+i,'checkbox','Glass '+(i+1)),String(i+1))));
  const moods=['Great','Good','Okay','Low','Rough'];
  const lead=sec('Priority list',lines(k,'pri',5,true));lead.className='lead';
  const ds=iso(d),tags=h('div',{class:'pills'},LIFE.map(([n],i)=>{const box=h('input',{type:'checkbox','aria-label':n});
    const sync=()=>box.checked=tagged(ds).includes(i+1);sync();after.push(sync);
    box.onchange=()=>{const set=new Set(tagged(ds));box.checked?set.add(i+1):set.delete(i+1);put('lifemap',ds,[...set].sort((a,b)=>a-b).join(','));after.forEach(fn=>fn())};
    return h('label',null,box,n)}));
  return [plates(1,4,6),
    title(d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}),'day-'+iso(addDays(d,-1)),'day-'+iso(addDays(d,1)),'day-'+iso(today())),
    cols([lead,sec('Daily plan',times.map((t,i)=>h('div',{class:'line'},h('label',{style:'min-width:54px'},t),field(k,'time'+i,'text',t))))],
         [sec('Morning routine',checks(k,'am',6)),sec('Evening routine',checks(k,'pm',6)),area(k,'dump','Brain dump',8)]),
    cols([sec('Gratitude log',lines(k,'grat',5,true)),area(k,'affirm','Affirmations',4)],
         [sec('Habits',habits),sec('Mood',['Morning','Midday','Night'].map((n,i)=>h('div',{class:'line'},h('label',{style:'min-width:64px'},n),field(k,'mood'+i,'select',n+' mood',moods)))),sec('Water intake',water)]),
    sec('How today ran',h('div',{class:'line'},h('label',{style:'min-width:96px'},'Work'),field(k,'zw','select','Kind of work',ZONES.work)),h('div',{class:'line'},h('label',{style:'min-width:96px'},'Energy'),field(k,'ze','select','Energy',ZONES.energy)),h('div',{class:'line'},h('label',{style:'min-width:96px'},'Body'),field(k,'zn','select','Body state',ZONES.body)),h('div',{class:'line'},h('label',{style:'min-width:96px'},'What got me here'),field(k,'zt','text','What got me here'))),
    sec('Areas of life I touched today',h('p',null,'Tick the parts of your life this day belonged to. ',h('a',{href:'#wheel-'+d.getFullYear()},'See the wheel')),tags),
    zineBox(k,'A line, a scene, a thing you want kept. This goes into your year-end zine.')];
}
function weekView(d,tab){
  const s=monday(d),k='week-'+iso(s),days=Array.from({length:7},(_,i)=>addDays(s,i));
  const names=days.map(x=>DOW[x.getDay()]+' '+x.getDate());
  const go=n=>`${tab}-${iso(addDays(s,n))}`;
  let body;
  if(tab==='week'){const t=table(k,'ov',[['Appointments and deadlines'],['Top task']],names,{first:'Day'});
    t.querySelectorAll('td.k').forEach((td,i)=>td.replaceChildren(h('a',{href:'#day-'+iso(days[i])},names[i])));
    const lead=sec('Weekly overview',t);lead.className='lead';
    body=[lead,cols(sec('Weekly goals',checks(k,'goal',6)),sec('Sunday reset',checks(k,'reset',0,['Clear inbox','Review calendar','Plan meals','Laundry','Tidy desk',"Set next week's top 3"]))),
      sec('Areas of life this week',h('p',null,'Up to three of the 12 areas to come back to. Your year focus is on ',h('a',{href:'#wheel-'+monday(d).getFullYear()},'the wheel page'),'.'),[0,1,2].map(i=>h('div',{class:'line'},field(k,'fa'+i,'select','Area '+(i+1),AREA_NAMES),field(k,'ft'+i,'text','What I will do for it')))),
      controlBox(k),
      sec('Where this week sat',h('p',null,'Comfort, stretch, growth, or panic?'),h('div',{class:'line'},field(k,'zg','select','Where this week sat',ZONES.growth),field(k,'zgt','text','The stretch I took'))),
      sec('Weekly reflection',h('div',{class:'cols'},[['worked','What worked'],['didnt',"What didn't"],['change','What changes next week']].map(([id,l])=>h('div',null,h('b',null,l),field(k,id,'area',l,4))))),zineBox(k,'Anything from this week you want in the year-end zine.')];}
  else if(tab==='home'){const lead=sec('Meal planner',table(k,'meal',[['Breakfast'],['Lunch'],['Dinner']],names,{first:'Day'}));lead.className='lead';
    body=[lead,cols(sec('Self care',checks(k,'care',8)),sec('Cleaning schedule',table(k,'clean',[['Task'],['Done','checkbox']],names,{first:'Day'})))];}
  else{const lead=sec('Content calendar',table(k,'cc',[['Piece'],['Format'],['Status','select',['Idea','Reporting','Drafting','Editing','Published']]],names,{first:'Day'}));lead.className='lead';
    body=[lead,sec('Budget tracker',table(k,'bud',[['Item'],['Category'],['Planned','number'],['Spent','number']],8,{total:true}))];}
  return [plates(0,3,5),title('Week of '+s.toLocaleDateString('en-US',{month:'long',day:'numeric'}),go(-7),go(7),tab+'-'+iso(today())),
    subnav([[go(0).replace(tab,'week'),'Overview'],[go(0).replace(tab,'home'),'Home and habits'],[go(0).replace(tab,'work'),'Content and budget']],go(0)),...body];
}
function monthView(d,tab){
  const y=d.getFullYear(),m=d.getMonth(),ym=`${y}-${pad(m+1)}`,count=new Date(y,m+1,0).getDate();
  const k=tab+'-'+ym,go=n=>{const x=new Date(y,m+n,1);return `${tab}-${x.getFullYear()}-${pad(x.getMonth()+1)}`};
  const nowk=`${tab}-${iso(today()).slice(0,7)}`;
  const grid=(id,first,rowLabels,cell)=>h('div',{class:'scroll grid31'},h('table',null,h('thead',null,h('tr',null,h('th',null,first),Array.from({length:count},(_,i)=>h('th',null,String(i+1))))),h('tbody',null,rowLabels.map((r,i)=>h('tr',null,h('td',null,r),Array.from({length:count},(_,j)=>h('td',null,cell(i,j+1))))))));
  let body;
  if(tab==='month'){
    const cells=DOW.map(x=>h('i',null,x));for(let i=0;i<new Date(y,m,1).getDay();i++)cells.push(h('span'));
    const links=[];for(let i=1;i<=count;i++){const ds=`${ym}-${pad(i)}`;const a=h('a',{class:'wide'+(ds===iso(new Date())?' now':''),href:'#day-'+ds},String(i));links.push([ds,a]);cells.push(a)}
    const mark=()=>links.forEach(([ds,a])=>paintDay(a,ds));mark();after.push(mark);
    body=[h('div',{class:'cal'},cells),sec('Area of the month',h('div',{class:'line'},field(k,'am','select','Area of the month',AREA_NAMES),field(k,'amt','text','The one thing I will do for it'))),cols(sec('Monthly goals',checks(k,'goal',8)),sec('Monthly reflection',[['proud','Proud of'],['hard','Hard part'],['carry','Carry forward']].map(([id,l])=>h('div',null,h('b',null,l),field(k,id,'area',l,3)))))];
  }else if(tab==='money'){
    const cats=['Income','Housing','Food','Transit','Health','Subscriptions','Fun','Other'];
    const t=table(k,'bud',[['Planned','number'],['Actual','number']],cats,{first:'Category'});
    t.querySelector('thead tr').append(h('th',null,'Left'));
    const lefts=[...t.querySelectorAll('tbody tr')].map(tr=>{const td=h('td');tr.append(td);return td});
    const calc=()=>lefts.forEach((td,i)=>{const a=page(k).data[`bud-${i}-0`],b=page(k).data[`bud-${i}-1`];td.textContent=(a||b)?((Number(a)||0)-(Number(b)||0)).toLocaleString('en-US',{maximumFractionDigits:2}):''});calc();after.push(calc);
    const lead=sec('Budget tracker',t);lead.className='lead';
    body=[lead,sec('Bill payments',table(k,'bill',[['Bill'],['Due'],['Amount','number'],['Paid','checkbox']],8,{total:true})),sec('Savings tracker',table(k,'save',[['Goal'],['Target','number'],['Added','number'],['Total','number']],4))];
  }else if(tab==='habits'){
    const lead=sec('Habit tracker',grid('h','Habit',Array.from({length:8},(_,i)=>field(k,'name'+i,'text','Habit '+(i+1))),(i,day)=>field(k,`h-${i}-${day}`,'checkbox',`Habit ${i+1}, day ${day}`)));lead.className='lead';
    const moods=['Great','Good','Okay','Low','Rough'];
    body=[lead,sec('Mood tracker',grid('m','Mood',moods,(i,day)=>{const f='mood-'+day;const r=h('input',{type:'checkbox','aria-label':`${moods[i]}, day ${day}`});const sync=()=>r.checked=page(k).data[f]===moods[i];sync();after.push(sync);r.onchange=()=>{put(k,f,r.checked?moods[i]:'');after.forEach(fn=>fn())};return r}))];
  }else{
    const lead=sec('Monthly content planner',table(k,'cp',[['Date'],['Piece'],['Where'],['Status','select',['Idea','Reporting','Drafting','Editing','Published']]],8));lead.className='lead';
    body=[lead,sec('Social calendar',table(k,'sc',[['Week'],['Platform'],['Post'],['Date']],6)),cols(area(k,'dump','Content brain dump',10),sec('Ideas and inspiration',table(k,'idea',[['Idea'],['Source']],8)))];
  }
  return [plates(5,1,3),title(MONTHS[m]+' '+y,go(-1),go(1),nowk),
    subnav([['month','Calendar'],['money','Money'],['habits','Habits and mood'],['content','Content desk']].map(([t,l])=>[`${t}-${ym}`,l]),k),...body];
}
function yearView(y,tab){
  const k=tab+'-'+y,sub=yearSub(y,k);
  const head=[plates(5,2,6),title(String(y),tab+'-'+(y-1),tab+'-'+(y+1),tab+'-'+today().getFullYear()),sub];
  if(tab==='year'){
    const columns=MONTHS.map((n,m)=>{const c=new Date(y,m+1,0).getDate();return h('div',null,h('b',{class:'cond'},n.slice(0,3).toUpperCase()),Array.from({length:c},(_,i)=>{const ds=`${y}-${pad(m+1)}-${pad(i+1)}`;const a=h('a',{href:'#day-'+ds},h('span',{class:'dn'},h('span',{class:'n'},String(i+1)),h('span',{class:'w'},DOW[new Date(y,m,i+1).getDay()][0])));a.dataset.d=ds;return a}))});
    const g=h('div',{class:'yearv'},columns);const mark=()=>g.querySelectorAll('a').forEach(a=>paintDay(a,a.dataset.d));mark();after.push(mark);
    return [...head,h('div',{class:'scroll'},g)];
  }
  if(tab==='before'){
    const pm=y-1,first=new Date(pm,11,1),cells=DOW.map(x=>h('i',null,x));for(let i=0;i<first.getDay();i++)cells.push(h('span'));
    const links=[];for(let i=1;i<=31;i++){const ds=`${pm}-12-${pad(i)}`;const a=h('a',{class:'wide'+(ds===iso(new Date())?' now':''),href:'#day-'+ds},String(i));links.push([ds,a]);cells.push(a)}
    const mark=()=>links.forEach(([ds,a])=>paintDay(a,ds));mark();after.push(mark);
    const lead=sec('December '+pm+', day by day',h('p',null,'Anything you plan or photograph in December lands here, so it has a home before the new year begins. Tap a day to open it.'),h('div',{class:'cal'},cells));lead.className='lead';
    return [...head,lead,cols(sec('Looking back at '+pm,[['proud','What I am proud of'],['hard','What was hard'],['learned','What I learned'],['letgo','What I am leaving behind']].map(([id,l])=>h('div',null,h('b',null,l),field(k,id,'area',l,3)))),
      sec('Carrying into '+y,[['word','My word or theme for '+y],['first','The first thing I will do in January'],['keep','What I will keep doing'],['start','What I will start']].map(([id,l])=>h('div',null,h('b',null,l),field(k,id,'area',l,3))))),
      sec('Where I am starting from',h('p',null,'Score the 12 areas of life honestly before the year begins. ',h('a',{href:'#wheel-'+y},'Open the wheel page')),wheelSvg(y,true))];}
  if(tab==='goals'){const lead=sec('Annual goals',table(k,'annual12',[['Goal'],['By']],LIFE.map(([n],i)=>h('a',{href:`#area-${i+1}-${y}`},`${i+1}. ${n}`)),{first:'Area'}));lead.className='lead';
    return [...head,lead,sec('90 day planner',table(k,'q',[['Goal'],['Days 1–30'],['Days 31–60'],['Days 61–90']],4)),sec('Career goals',table(k,'career',[['Goal'],['Next step'],['Due'],['Status']],5)),sec('Personal growth',checks(k,'grow',5))];}
  const prompts=['A picture','A word','A place','A person','A piece of work','A feeling'].map((n,i)=>h('label',{class:'card'},h('b',null,n),field(k,'vis'+i,'area',n,3)));
  const tapBox=h('label',{class:'line'},h('span',null,'Photos I tap over from my phone land here, not on today\'s page'));
  const tapTo=h('input',{type:'checkbox','aria-label':'Phone taps go to the pin wall'});const syncTap=()=>tapTo.checked=page('me').data.tapto==='wall';syncTap();after.push(syncTap);
  tapTo.onchange=()=>{put('me','tapto',tapTo.checked?'wall':'day');after.forEach(fn=>fn())};tapBox.prepend(tapTo);
  const lead=sec('Vision board',h('p',null,'Pin what you want your year to look like. Photos and your own words sit on one wall. What you pin goes into the long view of your zine.'),tapBox,pinWall(k,prompts));lead.className='lead';
  return [...head,lead,cols(sec('Dream life design',['Where I live','What I make','Who is with me','An ordinary day'].map((n,i)=>h('div',null,h('b',null,n),field(k,'dream'+i,'area',n,2)))),
    sec('Life wheel',h('p',null,'Your 12 areas of life, scored through the year. ',h('a',{href:'#wheel-'+y},'Open the wheel page')),wheelSvg(y,true))),
    cols(sec('Bucket list',checks(k,'bucket',10)),area(k,'manifest','Manifestation journal',10))];
}

/* ---------- the 12 areas of life ---------- */
const LIFE=window.LIFE,AREA_NAMES=LIFE.map(x=>x[0]),SCORES=Array.from({length:11},(_,i)=>String(i));
const lifeYear=()=>today().getFullYear();
const tagged=ds=>String(page('lifemap').data[ds]||'').split(',').filter(Boolean).map(Number);
function daysPerArea(y){const out=LIFE.map(()=>[]),m=page('lifemap').data;for(const d in m)if(d.startsWith(y+'-'))tagged(d).forEach(n=>{if(out[n-1])out[n-1].push(d)});out.forEach(l=>l.sort());return out}
function lifeScores(y){const d=page('wheel-'+y).data;return LIFE.map((_,i)=>{let now=null;for(let j=0;j<5;j++){const v=d[`lw-${i}-${j}`];if(v!==''&&v!=null&&!isNaN(v))now=+v}
  const s=d[`lw-${i}-0`];return {start:s===''||s==null||isNaN(s)?null:+s,now}})}
function wheelSvg(y,link){
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),C=230,R=150;
  svg.setAttribute('viewBox','-70 0 600 460');svg.setAttribute('role','img');svg.setAttribute('aria-label','The 12 areas of life wheel');svg.style.width='100%';
  const el=(t,at,text)=>{const e=document.createElementNS(NS,t);for(const n in at)e.setAttribute(n,at[n]);if(text!=null)e.textContent=text;svg.append(e);return e};
  const P=(a,r)=>[C+r*Math.sin(a),C-r*Math.cos(a)];
  const wedge=(i,r)=>{const [x0,y0]=P(lifeAngle(i,0),r),[x1,y1]=P(lifeAngle(i,1),r);return `M${C},${C} L${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1} Z`};
  const draw=()=>{svg.replaceChildren();const sc=lifeScores(y);
    for(let r=2;r<=10;r+=2)el('circle',{cx:C,cy:C,r:R*r/10,fill:'none',stroke:'#dcc9a0'});
    sc.forEach((s,i)=>{if(s.now!=null)el('path',{d:wedge(i,Math.max(R*s.now/10,2)),fill:'#8e2a17','fill-opacity':.8});
      if(s.start!=null&&s.now!=null&&s.start!==s.now){const [x0,y0]=P(lifeAngle(i,.04),R*s.start/10),[x1,y1]=P(lifeAngle(i,.96),R*s.start/10);el('path',{d:`M${x0},${y0} A${R*s.start/10},${R*s.start/10} 0 0 1 ${x1},${y1}`,fill:'none',stroke:'#2a1418','stroke-width':3})}});
    LIFE.forEach(([n],i)=>{const [x,yy]=P(lifeAngle(i,0),R);el('line',{x1:C,y1:C,x2:x,y2:yy,stroke:'#2a1418','stroke-width':.7});
      const a=lifeAngle(i),[tx,ty]=P(a,R+12),sn=Math.sin(a),cs=Math.cos(a);
      const t=el('text',{x:tx,y:ty+(cs>.6?-2:cs<-.6?12:4),'text-anchor':sn>.04?'start':sn<-.04?'end':'middle','font-size':13,fill:'#2a1418','font-weight':700},`${i+1} ${n}${sc[i].now!=null?' '+sc[i].now:''}`);
      if(link)t.style.cursor='pointer',t.addEventListener('click',()=>location.hash=`area-${i+1}-${y}`)});
    el('circle',{cx:C,cy:C,r:R,fill:'none',stroke:'#2a1418','stroke-width':1.5})};
  draw();after.push(draw);return svg;
}
const yearSub=(y,cur)=>subnav([[`before-${y}`,'Before '+y],[`year-${y}`,'At a glance'],[`goals-${y}`,'Goals'],[`vision-${y}`,'Vision'],[`wheel-${y}`,'The 12 areas'],[`who-${y}`,'Who I am this year']],cur);
function lifeView(y){
  const k='wheel-'+y,days=daysPerArea(y);
  const rows=LIFE.map(([n],i)=>h('a',{href:`#area-${i+1}-${y}`},`${i+1}. ${n}`));
  const checks=LIFE_CHECKS.map(c=>[c,'select',SCORES]);
  const lead=sec('The 12 areas of life',h('p',null,'Score each area from 0 to 10 at five check-ins: January, April, July, October and December. Filled wedges show your latest score. A black tick shows where you began in January. Tap an area name to open its page.'),
    h('div',{class:'wheelbox'},wheelSvg(y,true)),table(k,'lw',checks,rows,{first:'Area'}));lead.className='lead';
  const focus=sec('Where I put my year',h('p',null,'Pick up to three areas to carry this year, and say why. They show up on your weekly and monthly pages as the ones to come back to.'),
    [0,1,2].map(i=>h('div',{class:'line'},h('label',null,String(i+1)),field(k,'foc'+i,'select','Focus area '+(i+1),AREA_NAMES),field(k,'why'+i,'text','Why this one'))));
  const barBox=h('div',{class:'bars'});
  const drawBars=()=>{const dd=daysPerArea(y),most=Math.max(1,...dd.map(l=>l.length));barBox.replaceChildren(...LIFE.map(([n],i)=>h('div',{class:'row'},h('a',{href:`#area-${i+1}-${y}`,style:'min-width:120px;color:inherit;font-weight:700'},n),h('span',{class:'bar',style:`width:${Math.round(dd[i].length/most*100)}%;min-width:${dd[i].length?2:0}px`}),h('b',null,String(dd[i].length)))))};
  drawBars();after.push(drawBars);
  const bars=sec('Where my days went',h('p',null,'Tag a day with the areas you touched on its daily page. They count here.'),barBox);
  const cards=sec('The areas and their parts',h('div',{class:'areas'},LIFE.map(([n,subs],i)=>h('a',{href:`#area-${i+1}-${y}`},h('i',null,String(i+1).padStart(2,'0')),h('b',{class:'cond'},n),h('small',null,subs.join(' · '))))));
  return [plates(3,5,1),title(String(y),'wheel-'+(y-1),'wheel-'+(y+1),'wheel-'+lifeYear()),yearSub(y,k),lead,focus,bars,cards];
}
function areaView(n,y){
  const [name,subs]=LIFE[n-1],k=`area-${n}-${y}`,go=d=>`area-${(n-1+d+12)%12+1}-${y}`;
  
  const head=h('div',{class:'title'},h('h1',{class:'cond'},`${n}. ${name}`),h('div',{class:'step'},h('a',{class:'btn',href:'#'+go(-1),'aria-label':'Previous area'},'←'),h('a',{class:'btn',href:'#wheel-'+y},'All 12'),h('a',{class:'btn',href:'#'+go(1),'aria-label':'Next area'},'→')));
  const where=h('p');const upd=()=>{const s=lifeScores(y)[n-1];where.replaceChildren(s.now==null?'Not scored yet. ':`Score now: ${s.now} of 10${s.start!=null&&s.start!==s.now?` (began the year at ${s.start})`:''}. `,h('a',{href:'#wheel-'+y},'Score it on the wheel page'),(t=>t.length?` · ${t.length} day${t.length===1?'':'s'} tagged`:'')(daysPerArea(y)[n-1]))};upd();after.push(upd);
  const lead=sec('Five parts of '+name.toLowerCase(),where,table(k,'sub',[['Where it stands'],['This year I want']],subs,{first:'Part'}));lead.className='lead';
  const recentBox=h('div');
  const drawRecent=()=>{const r=daysPerArea(y)[n-1].slice(-6).reverse();recentBox.replaceChildren(...(r.length?r.map(d=>h('div',{class:'line'},h('a',{href:'#day-'+d,style:'color:inherit'},parse(d).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})))):[h('p',null,'Tag a day on its daily page and it lists here.')]))};
  drawRecent();after.push(drawRecent);
  return [plates(n%7,(n+2)%7,(n+4)%7),head,yearSub(y,'wheel-'+y),lead,
    cols(sec('What a 10 looks like',field(k,'ten','area','What a 10 looks like',5)),sec('Goals for this area',table(k,'goal',[['Goal'],['First step'],['By']],4))),
    cols(sec('Small things I will do',checks(k,'do',5)),sec('Days I touched this',recentBox)),
    zineBox(k,'What this area was this year, in your words. It goes into the long view of your zine.')];
}

/* ---------- zones, control and "who I am" (from her reference boards) ---------- */
const ZONES={work:['Focused work','Creative work','Planning','Learning','Errands and admin','Caring for others','Resting'],
  energy:['In flow','At my peak','Steady','Low','Running on fumes','Recovering'],
  body:['Settled','Alert','Fight','Flight','Freeze','Fawn','Shutdown'],
  growth:['Comfort','Stretch','Growth','Panic']};
const controlBox=k=>{
  const out=field(k,'out','area','What I am setting down',3),inn=field(k,'inc','area','What I am holding',5);
  out.placeholder='others\' opinion of me, the future, the past, outcomes, aging, what others say about me…';
  inn.placeholder='my boundaries, my response, my energy, my self-talk, the way I speak, who I spend my time with…';
  return sec('Holding and setting down',h('p',null,'Sort what is weighing on you. Spend this week\'s energy inside the line.'),
    h('div',{class:'ctrl'},h('b',{class:'cond'},'What I am setting down'),out,h('div',{class:'blob'},h('b',{class:'cond'},'What I am holding'),inn)))};
function whoView(y){
  const k='who-'+y;
  const cell=(area,label,id,rows,cls)=>{const c=h('div',{class:'cell '+(cls||''),style:'grid-area:'+area},h('b',null,label),field(k,id,rows?'area':'text',label,rows));return c};
  const pt=h('div',{class:'cell portraitcell',style:'grid-area:pt'});
  const input=h('input',{type:'file',accept:'image/*',class:'hide','aria-label':'Add a photo of me'});let sig=null;
  const drawPt=()=>{const p=(page(k).data.photos||[])[0],s=p?p.id:'';if(s===sig)return;sig=s;
    pt.replaceChildren(h('b',null,'Me this year'),p?h('img',{src:photoSrc(p.id),alt:'Your self-portrait',class:'portrait'}):h('span',{class:'empty'},'Add a photo, or leave room to draw.'),h('label',{class:'btn'},p?'Change':'+ Add',input))};
  drawPt();after.push(drawPt);
  input.onchange=async()=>{const f=input.files[0];input.value='';if(!f)return;try{const old=(page(k).data.photos||[])[0],p=await shrink(f),id=await keepPhoto(p),s=await whenLoaded(k);
    put(k,'photos',[{id,w:p.w,h:p.h,cap:''}]);after.forEach(fn=>fn());if(old)dropPhoto(old.id)}catch(e){}};
  const favs=['Food','Book or magazine','Film','Colour','Song or album','Show','Place','A line I love'];
  const fv=h('div',{class:'cell',style:'grid-area:fv'},h('b',null,'Right now'),h('div',{class:'favs'},favs.map((n,i)=>h('div',{class:'line'},h('label',{style:'min-width:118px'},n),field(k,'fav'+i,'text',n)))));
  const grid=h('div',{class:'who'},pt,h('div',{class:'cell titlecell',style:'grid-area:tt'},h('h1',{class:'cond'},'Who I am this year')),
    cell('nm','My name','name'),cell('nk','What people call me','nick'),cell('hb','What I do for fun','hob',3),
    cell('bn','Where I began','born',2),cell('bd','Birthday','bday'),cell('fm','My people','fam',3),
    cell('pr','Something I am proud of','proud',4),cell('lv','Places I have lived','lived',3),cell('lk','Who I look up to','look',3),
    cell('pe','Pets','pets',2),fv,cell('nv','Never yet…','never',3),cell('fr','Where my free time goes','free',3),
    cell('rc','A recent moment I keep','recent',4),cell('tc','What I value in people who guide me','teacher',6),cell('ch','A childhood memory I return to','child',3));
  return [plates(6,2,4),title(String(y)),yearSub(y,k),h('p',null,'Write this at the start of the year, then read it again in December. What you write goes into the long view of your zine.'),grid];
}
function projectsView(n){
  const list=page('projects');const k='project-'+n;
  const pick=h('div',{class:'sub'});let sig=null;
  const drawPick=()=>{const c=Math.max(1,list.data.count||1,n);const names=Array.from({length:c},(_,i)=>page('project-'+(i+1)).data.goal||'Project '+(i+1));if(names.join('|')===sig)return;sig=names.join('|');
    pick.replaceChildren(...names.map((t,i)=>h('a',{class:'btn'+(i+1===n?' fill':''),href:'#projects-'+(i+1)},t)),h('button',{class:'btn',onclick:()=>{put('projects','count',c+1);location.hash='projects-'+(c+1)}},'+ New project'))};
  drawPick();after.push(drawPick);
  const lead=sec('Project planning',[['goal','Goal'],['deadline','Deadline'],['people','People'],['done','Done looks like']].map(([id,l])=>h('div',{class:'line'},h('label',{style:'min-width:110px'},l),field(k,id,'text',l))),table(k,'step',[['Step'],['Owner'],['Due'],['Done','checkbox']],6));lead.className='lead';
  return [plates(4,0,2),title('Projects and meetings'),pick,lead,
    cols(sec('Launch checklist',checks(k,'launch',0,['Final edit','Fact check','Art and captions','Test links','Announcement copy','Schedule posts','Publish','Follow up'])),
      sec('Priority matrix',['Urgent and important: do','Important, not urgent: schedule','Urgent, not important: delegate','Neither: drop'].map((l,i)=>h('div',null,h('b',null,l),field(k,'matrix'+i,'area',l,3))))),
    area(k,'notes','Meeting notes',10)];
}
function businessView(){
  const k='business';const lead=sec('Business goals',table(k,'goal',[['Goal'],['Measure'],['Due'],['Status']],4));lead.className='lead';
  return [plates(2,6,4),title('Business'),lead,sec('Client tracker',table(k,'client',[['Client'],['Work'],['Due'],['Fee','number'],['Paid','checkbox']],6,{total:true})),
    sec('Income and expenses',table(k,'ledger',[['Date'],['Description'],['In','number'],['Out','number']],8,{total:true})),
    sec('Financial freedom',['Monthly cost of my life','Income not tied to hours','Debt left to pay','Emergency fund, now and target','Next milestone'].map((l,i)=>h('div',{class:'line'},h('label',{style:'min-width:190px'},l),field(k,'free'+i,'text',l))))];
}
function contentsList(){
  const t=today(),rows=[['Daily','day-'+iso(t)],['Weekly','week-'+iso(t)],['Monthly','month-'+iso(t).slice(0,7)],['The year','year-'+t.getFullYear()],['Goals','goals-'+t.getFullYear()],['Vision','vision-'+t.getFullYear()],['The 12 areas','wheel-'+t.getFullYear()],['Who I am this year','who-'+t.getFullYear()],['Projects','projects-1'],['Business','business'],['Your zine','zine-2027']];
  return h('div',{class:'toc',role:'navigation','aria-label':'Table of contents'},h('h2',{class:'cond'},'Table of contents'),h('div',null,rows.map(([l,u],i)=>h('a',{href:'#'+u},h('b',null,String(i+1).padStart(2,'0')),h('span',{class:'cond'},l)))));
}
const ZMARK='<svg viewBox="60 465 1320 1160" width="34" height="30" aria-hidden="true" style="display:block"><polygon points="102,528 1361,528 1361,799 642,1350 1361,1350 1361,1618 102,1618 102,1348 822,797 102,797" fill="#dfb55b"/><polygon points="72,477 1338,477 1338,748 612,1300 1338,1300 1338,1568 72,1568 72,1298 808,746 72,746" fill="none" stroke="#000" stroke-width="12" stroke-linejoin="miter"/></svg>';
const zmark=()=>{const s=document.createElement('span');s.className='zmark';s.innerHTML=ZMARK;return s};
function coverView(){
  const d=iso(today());
  return h('div',{class:'cover'},h('div',{class:'mast'},h('span',null,'Studio Constellation'),h('span',null,'The 2027 edition')),
    h('h1',{class:'cond'},'Zlanner'),h('div',{class:'bar cond'},['Daily','Weekly','Monthly','Goals','Business'].map(x=>h('span',null,x))),
    h('img',{src:'zcover.jpg',alt:'A large gold Z with a black outline over woven red, blue and cream streaks',class:'zcover'}),
    h('div',{class:'belongs'},h('label',{class:'cond'},'Belongs to'),field('me','name','text','Your name')),
    h('a',{class:'btn fill',href:'#day-'+d},'Open the planner'),
    contentsList());
}

/* ---------- everything written, for the zine ---------- */
async function allDocs(){
  for(let i=0;i<100&&mode==='connecting';i++)await new Promise(r=>setTimeout(r,200));
  const docs={};
  if(mode==='local'){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('zlanner:'))docs[k.slice(8)]=local.get(k.slice(8))}}catch(e){}}
  else if(piDocs){Object.assign(docs,piDocs)}
  else{const q=await db.collection(base).limit(1000).get();q.docs.forEach(d=>docs[d.id]=d.data())}
  for(const k in store)docs[k]=Object.assign({},docs[k],store[k].data);
  return docs;
}
const zineBox=(k,hint)=>sec('For the zine',h('p',null,hint),field(k,'zine','area','For the zine',5),photoBox(k));

/* ---------- photos ---------- */
const photoSrc=id=>!id?'':id.startsWith('idb:')?(PH.urls.get(id)||''):/^data:/.test(id)||id.startsWith('photos/')?id:'/_blob/'+id;
async function shrink(file){ // smaller JPEG: quicker to save, still sharp on a half-letter page
  const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();
    const max=SITE||window.claude||piDocs?1600:700,r=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
    const cv=document.createElement('canvas');cv.width=Math.round(img.naturalWidth*r);cv.height=Math.round(img.naturalHeight*r);
    const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(img,0,0,cv.width,cv.height);
    const blob=await new Promise(res=>cv.toBlob(res,'image/jpeg',.85));
    return {blob,w:cv.width,h:cv.height,data:()=>cv.toDataURL('image/jpeg',.8)};
  }finally{URL.revokeObjectURL(url)}
}
async function keepPhoto(p){
  if(piDocs){const r=await fetch('api/photo',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:p.blob});if(!r.ok)throw 0;return (await r.json()).id}
  if(SITE){const id='idb:'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);await window.ZlannerPhotos.put(id,p.blob);return id}
  if(!window.claude)return p.data();
  const a=await claude.use('assets');if(!a)throw 0;return (await a.upload(p.blob)).id;
}
async function dropPhoto(id){try{if(SITE&&String(id).startsWith('idb:')){await idbDo('readwrite',st=>st.delete(id));const u=PH.urls.get(id);if(u)URL.revokeObjectURL(u);PH.urls.delete(id);return}if(window.claude&&!piDocs){const a=await claude.use('assets');if(a)await a.delete(id)}}catch(e){}}
async function whenLoaded(k){for(let i=0;i<150;i++){if(page(k).loaded)return page(k);await new Promise(r=>setTimeout(r,200))}throw 0}

/* ---------- the pin wall: photos and words on one masonry board ---------- */
function pinWall(k,cards){
  const wall=h('div',{class:'pins'}),msg=h('p',{role:'status'});
  const list=()=>page(k).data.photos||[];
  let sig=null;
  const pin=ph=>{
    const cap=h('input',{type:'text','aria-label':'Caption',placeholder:'Add a caption'});cap.value=ph.cap||'';
    cap.oninput=()=>put(k,'photos',list().map(x=>x.id===ph.id?Object.assign({},x,{cap:cap.value}):x));
    let sure=false;
    const del=h('button',{class:'x','aria-label':'Remove this pin',onclick:async()=>{
      if(!sure){sure=true;del.textContent='Tap again to remove';setTimeout(()=>{sure=false;del.textContent='×'},4000);return}
      put(k,'photos',list().filter(x=>x.id!==ph.id));after.forEach(fn=>fn());
      dropPhoto(ph.id)}},'×');
    return h('figure',{class:'pin'},h('div',{class:'ph'},h('img',{src:photoSrc(ph.id),alt:ph.cap||'A pin',style:`aspect-ratio:${ph.w||4}/${ph.h||3}`}),del),cap)};
  const draw=()=>{const now=list().map(x=>x.id).join();if(now===sig)return;sig=now;
    const out=[],ps=list().map(pin);
    ps.forEach((p,i)=>{out.push(p);if(i%2===1&&cards[(i-1)/2])out.push(cards[(i-1)/2])});
    cards.slice(Math.floor(ps.length/2)).forEach(c=>out.push(c));
    wall.replaceChildren(...out)};
  draw();after.push(draw);
  const input=h('input',{type:'file',accept:'image/*',multiple:true,class:'hide','aria-label':'Add photos to the pin wall'});
  input.onchange=async()=>{
    const files=[...input.files];input.value='';let failed=0;
    for(let i=0;i<files.length;i++){
      msg.textContent=`Pinning photo ${i+1} of ${files.length}…`;
      try{const p=await shrink(files[i]),id=await keepPhoto(p),s=await whenLoaded(k);
        put(k,'photos',[...(s.data.photos||[]),{id,w:p.w,h:p.h,cap:''}]);after.forEach(fn=>fn())}
      catch(e){failed++}}
    msg.textContent=failed?`${failed} photo${failed>1?'s':''} could not be pinned. A JPEG or PNG works best.`:'';
  };
  return h('div',null,h('div',{class:'sub'},h('label',{class:'btn fill'},'+ Pin photos',input)),msg,wall);
}
function photoBox(k){
  const grid=h('div',{class:'photos'}),msg=h('p',{role:'status'});
  const list=()=>page(k).data.photos||[];
  let sig=null;
  const draw=()=>{const now=list().map(x=>x.id).join();if(now===sig)return;sig=now;
    grid.replaceChildren(...list().map(ph=>{
      const cap=h('input',{type:'text','aria-label':'Caption',placeholder:'Caption'});cap.value=ph.cap||'';
      cap.oninput=()=>put(k,'photos',list().map(x=>x.id===ph.id?Object.assign({},x,{cap:cap.value}):x));
      let sure=false;
      const del=h('button',{class:'add',onclick:async()=>{
        if(!sure){sure=true;del.textContent='Tap again to remove';setTimeout(()=>{sure=false;del.textContent='Remove'},4000);return}
        put(k,'photos',list().filter(x=>x.id!==ph.id));after.forEach(fn=>fn());
        dropPhoto(ph.id)}},'Remove');
      return h('figure',null,h('img',{src:photoSrc(ph.id),alt:ph.cap||'Your photo'}),cap,del)}))};
  draw();after.push(draw);
  const input=h('input',{type:'file',accept:'image/*',multiple:true,class:'hide','aria-label':'Add photos'});
  input.onchange=async()=>{
    const files=[...input.files];input.value='';let failed=0;
    for(let i=0;i<files.length;i++){
      msg.textContent=`Adding photo ${i+1} of ${files.length}…`;
      try{const p=await shrink(files[i]),id=await keepPhoto(p),s=await whenLoaded(k);
        put(k,'photos',[...(s.data.photos||[]),{id,w:p.w,h:p.h,cap:''}]);after.forEach(fn=>fn())}
      catch(e){failed++}
    }
    msg.textContent=failed?`${failed} photo${failed>1?'s':''} could not be added. A JPEG or PNG works best.`:'';
  };
  return h('div',null,grid,h('label',{class:'btn'},'+ Add photos',input),msg);
}

/* ---------- photos tapped over from a phone (Pi only) ---------- */
function note(text){const n=h('div',{class:'toast',role:'status'},text);document.body.append(n);setTimeout(()=>n.remove(),6000)}
// The e-ink page reloads when the writing has changed and then settled, so the panel is not redrawn mid-sentence.
async function watchFrame(shown,last){
  try{const now=await (await fetch('api/docs')).text();
    if(shown===undefined)shown=now;else if(now!==shown&&now===last)return location.reload();
    last=now}catch(e){}
  setTimeout(()=>watchFrame(shown,last),Number(new URLSearchParams(location.search).get('every'))||60000);
}
// scans the wand saved to its card: the Pi finds them, the browser shrinks them and puts them on the Textures shelf
async function checkScans(){
  try{const items=await (await fetch('api/scans')).json();
    if(items.length){const k='zine-'+today().getFullYear(),s=await whenLoaded(k),made=[],done=[];
      for(const it of items){try{
        const raw=await (await fetch(it.id)).blob(),p=await shrink(raw),id=await keepPhoto(p);made.push({id,w:p.w,h:p.h,cap:''});done.push(it.id)}catch(e){}}
      if(made.length){put(k,'tex',[...(s.data.tex||[]),...made]);await save(k);after.forEach(fn=>fn());
        note(`${made.length} scan${made.length>1?'s':''} added to your Textures`)}
      if(done.length&&!page(k).dirty.tex)await fetch('api/scans/done',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(done)});
    }
  }catch(e){}
  setTimeout(checkScans,5000);
}
async function checkInbox(){
  try{const items=await (await fetch('api/inbox')).json();
    if(items.length){const toWall=page('me').data.tapto==='wall',k=toWall?'vision-'+lifeYear():'day-'+iso(today()),s=await whenLoaded(k),have=s.data.photos||[];
      const fresh=items.filter(x=>!have.some(y=>y.id===x.id)).map(x=>({id:x.id,w:x.w,h:x.h,cap:''}));
      if(fresh.length){put(k,'photos',[...have,...fresh]);await save(k);after.forEach(fn=>fn());
        note(`${fresh.length} photo${fresh.length>1?'s':''} from your phone, ${toWall?'on your pin wall':'on '+parse(iso(today())).toLocaleDateString('en-US',{month:'long',day:'numeric'})}`)}
      if(!page(k).dirty.photos) // only clear the inbox once the page has really been saved
        await fetch('api/inbox/done',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(items.map(x=>x.id))});
    }
  }catch(e){}
  setTimeout(checkInbox,3000);
}

/* ---------- router ---------- */
// stop listening to pages that are off screen (there is a limit on live listeners)
function release(){for(const k in store){const s=store[k];if(!used.has(k)&&!s.saving&&!Object.keys(s.dirty).length){clearTimeout(s.timer);if(s.off)s.off();delete store[k]}}}
function render(){
  bound=[];after=[];used=new Set();
  const [route,...rest]=location.hash.slice(1).split('-');const arg=rest.join('-');
  if(!route||route==='front'){app.replaceChildren(h('div',{class:'wrap zwide'},window.ZlannerFront({h,field,page,put,after,allDocs,photoSrc,iso,today,pad,LIFE,MONTHS,lifeScores,daysPerArea,tagged})));window.ZlannerShell.mark('front','Front page');status();release();return}
  if(route==='backup'){app.replaceChildren(h('div',{class:'wrap'},window.ZlannerBackup({h,allDocs,store,save,local})));window.ZlannerShell.mark('backup','Back up and move');status();release();return}
  if(route==='cover'){app.replaceChildren(coverView());window.ZlannerShell.mark('cover','Cover');status();release();return}
  if(route==='frame'){ // the second, e-ink screen: only the zine, nothing to type into
    app.replaceChildren(...window.ZlannerZine({h,field,page,put,after,allDocs,photoSrc,frame:true,year:/^\d{4}$/.test(arg)?Number(arg):2027}));return release()}
  const date=/^\d{4}-\d\d(-\d\d)?$/.test(arg)?parse(arg):today();
  const year=/^\d{4}$/.test(arg)?Number(arg):today().getFullYear();
  let body,section;const yr=today().getFullYear();
  if(route==='day'){body=dayView(date);section='Today'}
  else if(['week','home','work'].includes(route)){body=weekView(date,route);section='Weekly'}
  else if(['month','money','habits','content'].includes(route)){body=monthView(date,route);section='Monthly'}
  else if(['year','goals','vision','before'].includes(route)){body=yearView(year,route);section='Year'}
  else if(route==='who'){body=whoView(year);section='Year'}
  else if(route==='wheel'){body=lifeView(year);section='Year'}
  else if(route==='area'){const m=/^(\d+)-(\d{4})$/.exec(arg);const n=m?+m[1]:0;body=n>=1&&n<=12?areaView(n,+m[2]):lifeView(year);section='Year'}
  else if(route==='zine'){body=window.ZlannerZine({h,field,page,put,after,allDocs,photoSrc,shrink,keepPhoto,dropPhoto,whenLoaded,year:/^\d{4}$/.test(arg)?Number(arg):2027});section='Zine'}
  else if(route==='projects'){body=projectsView(Number(arg)||1);section='Projects'}
  else {body=businessView();section='Business'}
  app.replaceChildren(h('div',{class:'wrap'},h('main',null,body)));
  window.ZlannerShell.mark(route,section);
  status();release();
}
let desktop=null;
async function offerInstall(){try{if(!desktop||!desktop.install)return;const el=document.getElementById('install');if(el&&await desktop.install.state()==='available')el.replaceChildren(h('button',{class:'add',onclick:()=>desktop.install.request()},'Install as a desktop app'))}catch(e){}}
addEventListener('hashchange',()=>{render();scrollTo(0,0)});

/* ---------- start ---------- */
function ready(m){mode=m;for(const k in store){const s=store[k];if(m!=='db'){s.data=Object.assign({},m==='pi'?piDocs[k]:local.get(k),s.dirty);s.loaded=true;if(Object.keys(s.dirty).length)schedule(k);refresh(k)}else watch(k,s)}status()}
render();
window.ZlannerRender=()=>render();
(async()=>{
  try{
    if(SITE){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}await loadPhotos();ready('local');render();return}
    if(!window.claude){ // not inside Claude: on the Pi, a small server holds the data
      try{const r=await fetch('api/docs');if(r.ok){piDocs=await r.json();ready('pi');if(location.hash.startsWith('#frame'))watchFrame();else{checkInbox();checkScans()}return}}catch(e){}
      return ready('local')}
    const [d,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    const id=user&&await user.id();
    if(!d||!id)return ready('local');
    db=d;base='data/users/'+id;ready('db');
  }catch(e){ready('local')}
  try{desktop=window.claude&&await claude.use('desktop');offerInstall()}catch(e){}
})();
})();
