/* Zlanner for the web: the menu, the front page with the year dial, and Back up and move.
   Loaded before app.js. app.js calls ZlannerShell.mark(), ZlannerFront() and ZlannerBackup(). */
(()=>{
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>{const t=new Date();return t.getFullYear()<2027?new Date(2027,0,1):t};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const COLORS=['#8e2a17','#c9a24a','#1c2233','#cf8a63','#4b3f72','#7d5a1f','#dba592','#5c1f24','#6b7aa6','#b59b52','#2a1418','#b8642f'];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- the menu ---------------- */
const TITLES={front:'Front page',year:'Year at a glance',goals:'Goals',wheel:'The 12 areas',area:'An area of life',vision:'Vision wall',who:'Who I am this year',before:'Before 2027',
  day:'Today',week:'This week',home:'This week',work:'This week',month:'This month',content:'Content desk',money:'Money',habits:'Habits and mood',
  projects:'Projects',business:'Business',zine:'The zine',cover:'Cover',backup:'Back up and move'};
const KEY={area:'wheel',home:'week',work:'week',content:'month',frame:'zine'};
function buildRail(){
  const t=today(),d=iso(t),ym=d.slice(0,7),y=t.getFullYear();
  const groups=[
    ['Plan the year',[['front','front','Front page'],['year','year-'+y,'Year at a glance'],['goals','goals-'+y,'Goals'],['wheel','wheel-'+y,'The 12 areas'],['vision','vision-'+y,'Vision wall'],['who','who-'+y,'Who I am'],['before','before-'+y,'Before '+y]]],
    ['Write',[['day','day-'+d,'Today'],['week','week-'+d,'This week'],['month','month-'+ym,'This month'],['habits','habits-'+ym,'Habits and mood'],['money','money-'+ym,'Money']]],
    ['Make',[['projects','projects-1','Projects'],['business','business','Business'],['zine','zine-'+y,'The zine'],['cover','cover','Cover']]],
    ['Tools',[['backup','backup','Back up and move']]]];
  $('railnav').innerHTML=groups.map(([g,items])=>`<p class="zgrp">${g}</p>`+items.map(([k,href,l])=>`<a href="#${href}" data-k="${k}">${l}</a>`).join('')).join('');
}
function yearRing(){
  let n=0;try{const ix=JSON.parse(localStorage.getItem('zlanner:index')||'{}');n=Object.keys(ix).filter(k=>k.startsWith(today().getFullYear()+'-')).length}catch(e){}
  const tot=new Date(today().getFullYear(),1,29).getDate()===29?366:365,c=2*Math.PI*15,fr=Math.min(1,n/tot);
  $('zyr').innerHTML=`<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="tr"/><circle cx="18" cy="18" r="15" class="pv" style="stroke-dasharray:${(fr*c).toFixed(1)} ${c.toFixed(1)}"/></svg><span><b>${n}</b> day${n===1?'':'s'} written<small>of ${tot} this year</small></span>`;
}
const shell={
  mark(route,section){
    const k=KEY[route]||route;
    document.querySelectorAll('#railnav a').forEach(a=>{if(a.dataset.k===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    $('ctxTitle').textContent=TITLES[route]||section||'Zlanner';
    $('zshell').classList.toggle('on-front',route==='front');
    document.title=(route==='front'?'':(TITLES[route]||section)+' · ')+'Zlanner';
    drawer(false);yearRing();
  }
};
function drawer(open){const sh=$('zshell');if(!sh)return;sh.classList.toggle('open',open);$('menuBtn').setAttribute('aria-expanded',open);if(open)$('railnav').querySelector('a')?.focus()}
buildRail();yearRing();
$('menuBtn').addEventListener('click',()=>drawer(!$('zshell').classList.contains('open')));
$('scrim').addEventListener('click',()=>{drawer(false);$('menuBtn').focus()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('zshell').classList.contains('open')){drawer(false);$('menuBtn').focus()}});
window.ZlannerShell=shell;

/* ---------------- the front page ---------------- */
let fm=null,playing=null;
window.ZlannerFront=function(Z){
  const {h,field,page,after,allDocs,LIFE,MONTHS,lifeScores,tagged}=Z;
  const t=today(),Y=t.getFullYear();
  if(fm==null)fm=t.getFullYear()===Y?t.getMonth():0;
  const daysIn=m=>new Date(Y,m+1,0).getDate();
  // counts[area][month] = days that month tagged with that area
  const counts=()=>{const out=LIFE.map(()=>Array(12).fill(0)),map=page('lifemap').data;
    for(const ds in map){if(!ds.startsWith(Y+'-'))continue;const m=+ds.slice(5,7)-1;tagged(ds).forEach(n=>{if(out[n-1])out[n-1][m]++})}return out};
  const written=m=>{const ix=page('index').data;return Object.keys(ix).filter(k=>k.startsWith(`${Y}-${pad(m+1)}`)).length};
  const monthKey=m=>`month-${Y}-${pad(m+1)}`;
  const aom=m=>{const v=page(monthKey(m)).data.am;const i=LIFE.findIndex(x=>x[0]===v);return i};

  /* masthead */
  const doy=Math.floor((t-new Date(t.getFullYear(),0,0))/864e5);
  const mast=h('div',{class:'zmast'});
  mast.innerHTML=`<div class="zdate"><span>Vol. ${Y} · No. ${doy}</span><span>${t.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</span><span>Studio Constellation</span></div>
    <h1><img src="zicon.png" alt="" class="zmk">Zlan<span>ner</span></h1>
    <div class="zsub">A planner that ends the year as a zine</div>`;
  const rule=h('div',{class:'zrule','aria-hidden':'true'});
  const lede=h('p',{class:'zlede'},'Plan the year around the twelve areas of life, write a little most days, and in December it all comes back as a zine you can read and print. Turn the dial to any month to see where your days went, then open that month to plan it.');

  /* stats */
  const stats=h('div',{class:'zstats'});
  const statDefs=[['Days written','days',()=>Object.keys(page('index').data).filter(k=>k.startsWith(Y+'-')).length],['Pieces for the zine','zine',null],['Photos kept','photos',()=>window.ZlannerPhotos?window.ZlannerPhotos.count():0],['Areas scored','scored',()=>lifeScores(Y).filter(s=>s.now!=null).length]];
  stats.innerHTML=statDefs.map(([l,k])=>`<div class="zstat"><b data-k="${k}">0</b><span>${l}</span></div>`).join('');
  const countUp=(el,n)=>{if(reduce){el.textContent=n;return}const t0=performance.now(),from=+el.textContent||0;const step=now=>{const f=Math.min(1,(now-t0)/700),e=1-Math.pow(1-f,3);el.textContent=Math.round(from+(n-from)*e);if(f<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
  const fillStats=()=>{statDefs.forEach(([,k,fn])=>{if(fn)countUp(stats.querySelector(`[data-k=${k}]`),fn())})};
  allDocs().then(docs=>{let n=0;for(const k in docs){const d=docs[k];if(!d)continue;for(const f in d)if((f==='zine'||/:zine$/.test(f))&&String(d[f]||'').trim())n++}countUp(stats.querySelector('[data-k=zine]'),n)}).catch(()=>{});

  /* the dial */
  const CX=340,R0=104,STEP=15,RO=R0+11*STEP,NS='http://www.w3.org/2000/svg';
  const ang=m=>m/12*2*Math.PI-Math.PI/2;
  const pol=(r,a)=>[CX+r*Math.cos(a),CX+r*Math.sin(a)];
  const arcD=(r,a0,a1)=>{const [x0,y0]=pol(r,a0),[x1,y1]=pol(r,a1);return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`};
  const wedgeD=(m,ri,ro)=>{const a0=ang(m),a1=ang(m+1),[a,b]=pol(ro,a0),[c,d]=pol(ro,a1),[e,f]=pol(ri,a1),[g,k]=pol(ri,a0);return `M${a} ${b}A${ro} ${ro} 0 0 1 ${c} ${d}L${e} ${f}A${ri} ${ri} 0 0 0 ${g} ${k}Z`};
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 680 680');svg.setAttribute('class','zdial');svg.setAttribute('role','group');
  svg.setAttribute('aria-label',`The ${Y} year dial: twelve months, one ring for each area of life. Use the arrow keys to change month, or drag to turn it.`);
  function drawDial(){
    const C=counts();let s=`<circle class="plate" cx="${CX}" cy="${CX}" r="${RO+30}"/>`;
    LIFE.forEach((_,i)=>{s+=`<circle class="orbit" cx="${CX}" cy="${CX}" r="${R0+i*STEP}"/>`});
    for(let m=0;m<12;m++){const [x1,y1]=pol(R0-10,ang(m)),[x2,y2]=pol(RO+10,ang(m));s+=`<line class="spoke" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`}
    for(let m=0;m<12;m++){const w=written(m);s+=`<path class="wedge${m===fm?' on':''}" d="${wedgeD(m,R0-10,RO+10)}" data-fm="${m}" tabindex="${m===fm?0:-1}" role="button" aria-pressed="${m===fm}" aria-label="${MONTHS[m]}: ${w} day${w===1?'':'s'} written"/>`}
    LIFE.forEach(([n],i)=>{const r=R0+i*STEP;for(let m=0;m<12;m++){const a0=ang(m)+.035,a1=ang(m+1)-.035,v=C[i][m],len=(r*(a1-a0)).toFixed(1);
      if(v>0){const op=Math.min(1,.38+.62*v/Math.max(8,daysIn(m)*.5));s+=`<path class="arc" style="stroke:${COLORS[i]};stroke-opacity:${op.toFixed(2)};--len:${len};--d:${(m*2+i)*22}ms" d="${arcD(r,a0,a1)}" data-fm="${m}"><title>${esc(n)}, ${MONTHS[m]}: ${v} day${v===1?'':'s'}</title></path>`}
      else s+=`<path class="track" d="${arcD(r,a0,a1)}" data-fm="${m}"/>`}});
    for(let m=0;m<12;m++){const i=aom(m);if(i<0)continue;const [x,y]=pol(R0+i*STEP,ang(m+.5));s+=`<g class="star" data-fm="${m}"><circle cx="${x}" cy="${y}" r="7"/><path d="M${x} ${y-5}L${x+1.5} ${y-1.5}L${x+5} ${y}L${x+1.5} ${y+1.5}L${x} ${y+5}L${x-1.5} ${y+1.5}L${x-5} ${y}L${x-1.5} ${y-1.5}Z"/><title>${esc(LIFE[i][0])} is the area of ${MONTHS[m]}</title></g>`}
    if(t.getFullYear()===Y){const a=ang(t.getMonth()+(t.getDate()-.5)/daysIn(t.getMonth())),[x1,y1]=pol(RO+12,a),[x2,y2]=pol(RO+24,a);s+=`<line class="todayln" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><title>Today</title></line>`}
    for(let m=0;m<12;m++){const [x,y]=pol(RO+44,ang(m+.5));s+=`<text class="mlab${m===fm?' on':''}" x="${x}" y="${y}" data-ml="${m}">${MON[m]}</text>`}
    s+=`<g class="hand" style="transform:rotate(${(fm+.5)*30}deg)" data-r="${(fm+.5)*30}"><path d="M${CX} ${CX-RO-28} l-8 -13 h16 z"/></g>`;
    s+=`<circle class="core" cx="${CX}" cy="${CX}" r="${R0-22}"/><text class="cs2" x="${CX}" y="${CX-34}"></text><text class="cm" x="${CX}" y="${CX+8}"></text><text class="cs" x="${CX}" y="${CX+36}"></text>`;
    svg.innerHTML=s;setCenter();
  }
  function setCenter(){
    const C=counts(),touched=C.filter(r=>r[fm]>0).length,w=written(fm);
    svg.querySelector('.cm').textContent=MON[fm].toUpperCase();
    svg.querySelector('.cs').textContent=`${w} day${w===1?'':'s'} written`;
    svg.querySelector('.cs2').textContent=`${touched} of 12 areas`;
  }
  function setFm(m,focusIt){
    fm=(m+12)%12;
    svg.querySelectorAll('.wedge').forEach(w=>{const on=+w.dataset.fm===fm;w.classList.toggle('on',on);w.setAttribute('aria-pressed',on);w.tabIndex=on?0:-1;if(on&&focusIt)w.focus()});
    svg.querySelectorAll('.mlab').forEach(x=>x.classList.toggle('on',+x.dataset.ml===fm));
    const hd=svg.querySelector('.hand');if(hd){const cur=+hd.dataset.r||0;let tgt=(fm+.5)*30;while(tgt-cur>180)tgt-=360;while(cur-tgt>180)tgt+=360;hd.dataset.r=tgt;hd.style.transform=`rotate(${tgt}deg)`}
    setCenter();drawFocus();drawStrips();
  }
  svg.addEventListener('click',e=>{const w=e.target.closest('[data-fm]');if(w&&!dragged)setFm(+w.dataset.fm)});
  svg.addEventListener('keydown',e=>{if(!e.target.dataset||e.target.dataset.fm==null)return;const k=e.key;
    if(k==='ArrowRight'||k==='ArrowDown'){e.preventDefault();setFm(fm+1,true)}else if(k==='ArrowLeft'||k==='ArrowUp'){e.preventDefault();setFm(fm-1,true)}
    else if(k==='Home'){e.preventDefault();setFm(0,true)}else if(k==='End'){e.preventDefault();setFm(11,true)}
    else if(k==='Enter'||k===' '){e.preventDefault();focus.querySelector('select,input,a')?.focus()}});
  // drag to turn the dial
  let dragging=false,dragged=false;
  const monthAt=e=>{const b=svg.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*680-CX,y=(e.clientY-b.top)/b.height*680-CX;if(Math.hypot(x,y)<R0-22)return null;let a=Math.atan2(y,x)+Math.PI/2;if(a<0)a+=2*Math.PI;return Math.floor(a/(2*Math.PI)*12)%12};
  svg.addEventListener('pointerdown',e=>{if(monthAt(e)==null)return;dragging=true;dragged=false;stopPlay()});
  svg.addEventListener('pointermove',e=>{if(!dragging)return;const m=monthAt(e);if(m!=null&&m!==fm){dragged=true;if(!svg.hasPointerCapture(e.pointerId))try{svg.setPointerCapture(e.pointerId)}catch(_){}setFm(m)}});
  const end=()=>{dragging=false;setTimeout(()=>dragged=false,0)};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);

  /* play the year */
  const playBtn=h('button',{class:'zbtn mag',type:'button'},'Play the year');
  function stopPlay(){if(playing){clearInterval(playing);playing=null;playBtn.textContent='Play the year';playBtn.setAttribute('aria-pressed','false')}}
  playBtn.onclick=()=>{if(playing)return stopPlay();playBtn.textContent='Pause';playBtn.setAttribute('aria-pressed','true');let n=0;setFm(0);playing=setInterval(()=>{n++;if(n>11||!svg.isConnected){stopPlay();return}setFm(n)},reduce?1400:950)};

  /* the month in focus */
  const focus=h('div',{class:'zfocus','aria-live':'polite'});
  function drawFocus(){
    const m=fm,k=monthKey(m),C=counts(),d=page(k).data;
    const goals=Array.from({length:8},(_,i)=>i).filter(i=>String(d['goal'+i]||'').trim());
    const ticked=goals.filter(i=>d['goalc'+i]).length;
    const arrow=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>`;
    const head=h('header',null);head.innerHTML=`<div><span class="zmono">${Y}</span><h2>${MONTHS[m]}</h2></div><div class="mnav"><button type="button" data-step="-1" aria-label="Previous month">${arrow('M15 5l-7 7 7 7')}</button><button type="button" data-step="1" aria-label="Next month">${arrow('M9 5l7 7-7 7')}</button></div>`;
    head.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{stopPlay();setFm(fm+ +b.dataset.step)});
    const nums=h('div',{class:'znums'});
    nums.innerHTML=`<div><b>${written(m)}</b><span>days written</span></div><div><b>${C.filter(r=>r[m]>0).length}</b><span>areas touched</span></div><div><b>${goals.length?ticked+'/'+goals.length:'0'}</b><span>goals ticked</span></div>`;
    // area of the month: a real choice that saves to the month page
    const aomBox=h('div',{class:'zaom'},h('span',{class:'zmono'},'Area of the month'),h('div',{class:'line'},field(k,'am','select','Area of the month',LIFE.map(x=>x[0]))),h('div',{class:'line'},field(k,'amt','text','The one thing I will do for it')));
    aomBox.querySelector('input').placeholder='The one thing I will do for it';
    const order=LIFE.map((x,i)=>[i,C[i][m]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
    const chips=h('div',{class:'zchips'});
    chips.innerHTML=order.length?order.map(([i,v])=>`<a href="#area-${i+1}-${Y}" style="--c:${COLORS[i]}"><i></i>${esc(LIFE[i][0])}<b>${v}</b></a>`).join(''):`<p class="zempty">Nothing ticked yet for ${MONTHS[m]}. On a daily page, tick the areas of life the day belonged to and they light up here.</p>`;
    const goalList=h('div',{class:'zgoals'},goals.length?goals.map(i=>h('label',{class:'line'},field(k,'goalc'+i,'checkbox','Done'),h('span',null,d['goal'+i]))):h('p',{class:'zempty'},'No goals written for this month yet.'));
    const acts=h('div',{class:'zacts'},h('a',{class:'zbtn fill',href:'#'+k},'Open '+MONTHS[m]),h('a',{class:'zbtn',href:'#day-'+iso(t)},'Write today'),h('a',{class:'zbtn ghost',href:`#money-${Y}-${pad(m+1)}`},'Money'));
    focus.replaceChildren(head,nums,aomBox,h('p',{class:'zmono zlab'},'Where your days went'),chips,h('p',{class:'zmono zlab'},'Monthly goals'),goalList,acts);
  }

  /* the twelve areas index */
  const index=h('div',{class:'zindex'});
  function drawStrips(){
    const C=counts(),S=lifeScores(Y);
    index.innerHTML=LIFE.map(([n,subs],i)=>{const tot=C[i].reduce((a,b)=>a+b,0),sc=S[i].now,c=2*Math.PI*14,fr=sc==null?0:sc/10;
      return `<a class="zrow" href="#area-${i+1}-${Y}" style="--c:${COLORS[i]};--d:${i*40}ms"><span class="znum">${pad(i+1)}</span><span class="zname"><b>${esc(n)}</b><small>${esc(subs.join(' · '))}</small></span>
      <span class="zstrip" aria-hidden="true">${MON.map((_,m)=>`<i class="${C[i][m]?'a':''}${m===fm?' f':''}" style="${C[i][m]?`opacity:${Math.min(1,.4+.6*C[i][m]/10).toFixed(2)}`:''}"></i>`).join('')}</span>
      <span class="zdays">${tot}<small>days</small></span>
      <svg class="zring" viewBox="0 0 36 36" role="img" aria-label="${sc==null?'Not scored yet':'Score '+sc+' of 10'}"><circle cx="18" cy="18" r="14" class="tr"/><circle cx="18" cy="18" r="14" class="pv" style="stroke-dasharray:${(fr*c).toFixed(1)} ${c.toFixed(1)}"/><text x="18" y="18">${sc==null?'–':sc}</text></svg></a>`}).join('');
  }

  /* zine teaser */
  const zine=h('div',{class:'zzine'});
  zine.innerHTML=`<img src="zcover.jpg" alt="The gold Z cover"><div><span class="zmono">December</span><h2>The year, as a zine</h2><p>Every "For the zine" box, photo and area page you fill becomes a page. Read it as you go, change the cover texture, and download it as a PDF at the end of the year.</p><a class="zbtn fill" href="#zine-${Y}">Open the zine</a> <a class="zbtn" href="#cover">See the cover</a></div>`;

  drawDial();drawFocus();drawStrips();fillStats();setTimeout(()=>svg.classList.add('drawn'),reduce?0:1800);
  after.push(()=>{if(!svg.isConnected)return;drawDial();drawStrips()});

  const legend=h('p',{class:'zkey'});legend.innerHTML=`<span><i class="k1"></i>Days you ticked that area</span><span><i class="k2"></i>Area of the month</span><span><i class="k3"></i>Today</span>`;
  return [mast,rule,lede,stats,
    h('div',{class:'zhero'},h('div',{class:'zdialwrap'},h('p',{class:'zcap'},'Each ring is an area of life. Each slice is a month.'),svg,legend,h('div',{class:'zplay'},playBtn)),focus),
    h('div',{class:'zh2row'},h('h2',null,'The twelve areas'),h('p',null,'The strip shows the months you touched each area. The ring is your latest score out of 10, from the wheel page.')),
    index,zine];
};

/* ---------------- back up and move ---------------- */
window.ZlannerBackup=function({h,allDocs,store,save}){
  const msg=h('p',{class:'zmsg',role:'status'});
  const counts=h('div',{class:'znums wide'});
  const fill=async()=>{const docs=await allDocs();const n=Object.keys(docs).filter(k=>Object.keys(docs[k]||{}).length).length;let used='';
    try{const e=await navigator.storage.estimate();used=(e.usage/1048576).toFixed(1)+' MB'}catch(_){}
    counts.innerHTML=`<div><b>${n}</b><span>pages with writing</span></div><div><b>${window.ZlannerPhotos.count()}</b><span>photos</span></div><div><b>${used||'–'}</b><span>space used in this browser</span></div>`};
  fill();
  const blobToData=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
  const dl=h('button',{class:'zbtn fill',type:'button',onclick:async()=>{
    msg.textContent='Packing your planner…';
    try{for(const k in store)await save(k)}catch(_){}
    const docs=await allDocs(),raw=await window.ZlannerPhotos.all(),photos={};for(const id in raw)photos[id]=await blobToData(raw[id]);
    const out=JSON.stringify({app:'zlanner',version:1,exported:new Date().toISOString(),docs,photos});
    const a=h('a',{href:URL.createObjectURL(new Blob([out],{type:'application/json'})),download:`zlanner-backup-${iso(new Date())}.json`});document.body.append(a);a.click();a.remove();
    msg.textContent=`Downloaded zlanner-backup-${iso(new Date())}.json (${(out.length/1048576).toFixed(1)} MB). Keep it somewhere safe, like your Drive or iCloud.`}},'Download everything');
  const file=h('input',{type:'file',accept:'.json,application/json',class:'hide',id:'zload'});
  file.onchange=async()=>{const f=file.files[0];if(!f)return;
    let data;try{data=JSON.parse(await f.text())}catch(_){msg.textContent='That file isn’t a Zlanner backup.';return}
    if(!data||data.app!=='zlanner'||!data.docs){msg.textContent='That file isn’t a Zlanner backup.';return}
    if(!confirm('Load this backup? It replaces everything Zlanner has saved in this browser with what is in the file.'))return;
    msg.textContent='Loading your backup…';
    try{const keys=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('zlanner:'))keys.push(k)}keys.forEach(k=>localStorage.removeItem(k));
      for(const k in data.docs)localStorage.setItem('zlanner:'+k,JSON.stringify(data.docs[k]));
      await window.ZlannerPhotos.clear();for(const id in data.photos||{}){const b=await (await fetch(data.photos[id])).blob();await window.ZlannerPhotos.put(id,b)}
      msg.textContent='Loaded. Opening your planner…';setTimeout(()=>{location.hash='#front';location.reload()},600)}
    catch(e){msg.textContent='Something went wrong while loading. Nothing else was changed in the file; try again, or try a smaller backup.'}};
  return [h('h1',{class:'cond'},'Back up and move'),
    h('div',{class:'zcard'},h('h2',{class:'cond'},'Where your planner lives'),
      h('p',null,'Everything you type, tick and upload is saved in this browser on this device, not on the website. Nothing is sent anywhere. That means your entries won’t show up on your phone if you started on your laptop, and clearing your browser data would erase them.'),
      h('p',null,'Download a backup now and then. To move to another device or browser, download it here and load it there.'),counts),
    h('div',{class:'zcard'},h('h2',{class:'cond'},'Back up'),h('p',null,'One file with every page and every photo.'),h('p',null,dl),
      h('h2',{class:'cond',style:'margin-top:18px'},'Load a backup'),h('p',null,'Replaces what is saved in this browser with the file.'),h('p',null,h('label',{class:'zbtn',for:'zload'},'Choose a backup file',file)),msg),
    h('div',{class:'zcard'},h('h2',{class:'cond'},'About this site'),
      h('p',null,'On a free GitHub account the site’s address is public, so anyone with the link can open the empty planner. They can’t see what you wrote, because your entries stay in your own browser.'),
      h('p',null,'For the finished zine as a file, open ',h('a',{href:'#zine-'+today().getFullYear()},'The zine'),' and use its PDF download.'))];
};
})();
