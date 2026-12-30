/* The 12 areas of life (her wheel). Shared by the planner pages and the zine. */
window.LIFE=[['Health',['Hygiene','Nutrition','Fitness','Sleep','Mental Health']],['Appearance',['Body Image','Skincare','Hair','Fashion','Aesthetic Care']],
['Love',['Self-Love','Romance','Partnership','Dating Life','Intimacy']],['My people',['Bonding Time','Support System','Responsibilities','Stability','Traditions']],
['Friends',['Social Circle','Social Support','Shared Experiences','Social Events','Cultural Exchange']],['Career',['Formal Education','Skill Development','Learning','Networking','Work-Life Balance']],
['Money',['Income','Financial Independence','Investing','Financial Planning','Savings']],['Self-Growth',['Purpose','Goal Setting','Habits and Routines','Passions','Self-Reflection']],
['Spirituality',['Inner Peace','Mindfulness','Compassion','Personal Beliefs','Connection with Nature']],['Recreation',['For fun','Entertainment','Pleasure','Sport','Travel']],
['Environment',['Aesthetics','Maintenance','Comfort','Organization','Cleanliness']],['Community',['Connections','Social Responsibility','Helping Others','Local Events','Volunteering']]];
window.LIFE_CHECKS=['Jan','Apr','Jul','Oct','Dec']; // the five times in the year she scores the wheel
// wedge i runs clockwise from 9 o'clock, like the printed wheel: Health is just above the left, Love and Family meet at the top
window.lifeAngle=(i,edge)=>(270+(i+(edge==null?.5:edge))*30)*Math.PI/180;
/* The year-end zine: gathers her own entries, lets her choose, draws pages on canvas, saves PDF. */
window.ZlannerZine=(api)=>{
const {h,field,page,put,after,allDocs,photoSrc,year,shrink,keepPhoto,dropPhoto,whenLoaded}=api;
const W=825,H=1275,M=66,INK='#2a1418',RUST='#8e2a17',CREAM='#efe2c6';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const KINDS=[['zine','Written for the zine',true],['photo','Photos',true],['grat','Gratitude',true],['affirm','Affirmations',true],['reflect','Weekly and monthly reflections',true],['area','Life areas',true],['who','Who I am',true],['wheel','The 12-areas wheel',true],
  ['pub','Published pieces',true],['bucket','Bucket list, done',true],['long','Vision, dream life and manifesting',true],['pri','Priorities',false],['dump','Brain dumps',false]];
const conf=page('zine-'+year);page('me');
const on=k=>{const v=conf.data['k-'+k];return v==null?KINDS.find(x=>x[0]===k)[2]:v};
const dayLabel=d=>d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});

function gather(docs){
  const out=[];
  const add=(id,kind,month,sort,label,text)=>{text=String(text==null?'':text).trim();if(text)out.push({id,kind,month,sort,label,text})};
  const pics=(key,month,sort,label,d)=>(d.photos||[]).forEach(p=>out.push({id:key+':ph:'+p.id,kind:'photo',month,sort,label,text:p.cap||'',src:photoSrc(p.id),w:p.w||4,h:p.h||3}));
  const list=(d,p,n)=>Array.from({length:n},(_,i)=>(d[p+i]||'').trim()).filter(Boolean).join('\n');
  for(const key in docs){const d=docs[key];let m;
    if((m=/^day-(\d{4})-(\d\d)-(\d\d)$/.exec(key))&&+m[1]===year){const dt=new Date(year,m[2]-1,+m[3]),mo=m[2]-1,l=dayLabel(dt),s=+m[3];
      add(key+':zine','zine',mo,s,l,d.zine);pics(key,mo,s,l,d);add(key+':grat','grat',mo,s,l+' · grateful for',list(d,'grat',5));add(key+':affirm','affirm',mo,s,l+' · affirmation',d.affirm);
      add(key+':pri','pri',mo,s,l+' · priorities',list(d,'pri',5));add(key+':dump','dump',mo,s,l+' · brain dump',d.dump)}
    else if((m=/^week-(\d{4})-(\d\d)-(\d\d)$/.exec(key))){const start=new Date(+m[1],m[2]-1,+m[3]);
      const at=i=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);
      const home=at(3); // a week belongs to the month that holds its Thursday
      if(home.getFullYear()===year){const mo=home.getMonth(),l='Week of '+start.toLocaleDateString('en-US',{month:'short',day:'numeric'}),s=home.getDate()+.5;
        add(key+':zine','zine',mo,s,l,d.zine);pics(key,mo,s,l,d);
        [['worked','what worked'],['didnt',"what didn't"],['change','what changes']].forEach(([f,t])=>add(key+':'+f,'reflect',mo,s,l+' · '+t,d[f]))}
      for(let i=0;i<7;i++){const x=at(i);if(x.getFullYear()===year&&d[`cc-${i}-2`]==='Published')add(key+':cc'+i,'pub',x.getMonth(),x.getDate(),dayLabel(x)+' · published',d[`cc-${i}-0`])}}
    else if((m=/^month-(\d{4})-(\d\d)$/.exec(key))&&+m[1]===year){const mo=m[2]-1;[['proud','proud of'],['hard','hard part'],['carry','carry forward']].forEach(([f,t])=>add(key+':'+f,'reflect',mo,40,MONTHS[mo]+' · '+t,d[f]))}
    else if((m=/^content-(\d{4})-(\d\d)$/.exec(key))&&+m[1]===year){for(let i=0;i<(Math.max(8,d['cp-n']||0));i++)if(d[`cp-${i}-3`]==='Published')add(key+':cp'+i,'pub',m[2]-1,39,[d[`cp-${i}-0`],'published',d[`cp-${i}-2`]].filter(Boolean).join(' · '),d[`cp-${i}-1`])}
    else if((m=/^area-(\d+)-(\d{4})$/.exec(key))&&+m[2]===year&&LIFE[m[1]-1]){const n=+m[1],nm=LIFE[n-1][0];add(key+':zine','area',12,10+n,nm,d.zine);pics(key,12,10+n,nm,d)}
    else if(key==='who-'+year){const L=[['My name','name'],['Nicknames','nick'],['Where I began','born'],['Birthday','bday'],['For fun','hob'],['My people','fam'],['Places lived','lived'],['Look up to','look'],['Pets','pets'],['Never yet','never'],['Free time','free']].map(([t,f])=>d[f]?t+': '+String(d[f]).trim():'').filter(Boolean);
      const fav=['Food','Book or magazine','Film','Colour','Song or album','Show','Place','A line I love'].map((t,i)=>d['fav'+i]?t+': '+d['fav'+i]:'').filter(Boolean);
      add(key+':sum','who',12,0.1,'Who I am',L.concat(fav.length?['Favourites: '+fav.join(' · ')]:[]).join('\n'));
      [['proud','Something I am proud of'],['recent','A recent moment I keep'],['child','A childhood memory I return to'],['teacher','What I value in people who guide me']].forEach(([f,t],i)=>add(key+':'+f,'who',12,0.2+i/100,t,d[f]));
      pics(key,12,0.05,'Self-portrait',d)}
    else if(key==='vision-'+year){
      pics(key,12,3.5,'Vision board',d);
      for(let i=0;i<10;i++)if(d['bucketc'+i])add(key+':b'+i,'bucket',12,1,'Done this year',d['bucket'+i]);
      ['Where I live','What I make','Who is with me','An ordinary day'].forEach((t,i)=>add(key+':dr'+i,'long',12,2,t,d['dream'+i]));
      ['A picture','A word','A place','A person','A piece of work','A feeling'].forEach((t,i)=>add(key+':v'+i,'long',12,3,t,d['vis'+i]));
      add(key+':man','long',12,4,'Manifestation journal',d.manifest)}
  }
  return out.sort((a,b)=>a.month-b.month||a.sort-b.sort);
}

/* ---------- drawing ---------- */
let art=null;
async function assets(){
  if(art)return art;
  const faces=[['ZC','62%'],['ZT','100%'],['ZW','125%']].map(([n,s])=>new FontFace(n,'url(archivo.woff2)',{weight:'100 900',stretch:s}));
  faces.push(new FontFace('ZS','url(serif-display.woff2)',{weight:'400 900'}),new FontFace('ZR','url(serif-text.woff2)',{weight:'200 900'}));
  const img=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
  const [cover,...plates]=await Promise.all([img('cover.jpg'),...[0,1,2,3,4,5,6].map(i=>img(`p${i}.jpg`))]);
  await Promise.all(faces.map(f=>f.load().then(x=>document.fonts.add(x)).catch(()=>{})));
  return art={cover,plates};
}
const F=(fam,size,wt=400)=>`${wt} ${size}px ${fam}, sans-serif`;
const paint=(c,color,x,y,w,hh)=>{c.fillStyle=color;c.fillRect(x,y,w,hh)};
function text(c,s,x,y,font,color=INK,align='left',max){c.font=font;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';if(max)c.fillText(s,x,y,max);else c.fillText(s,x,y)}
function cropImg(c,img,x,y,w,hh){if(!img)return paint(c,CREAM,x,y,w,hh);const r=Math.max(w/img.width,hh/img.height),sw=w/r,sh=hh/r;c.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,hh)}
function wrap(c,str,font,width){
  c.font=font;const lines=[];
  for(const para of str.split(/\n/)){let line='';
    for(let word of para.split(/\s+/)){
      const t=line?line+' '+word:word;
      if(c.measureText(t).width<=width){line=t;continue}
      if(line)lines.push(line);
      while(c.measureText(word).width>width){let n=word.length-1;while(n>1&&c.measureText(word.slice(0,n)).width>width)n--;lines.push(word.slice(0,n));word=word.slice(n)}
      line=word}
    lines.push(line)}
  return lines;
}
const rules=(c,y)=>{paint(c,INK,M,y,W-2*M,6);paint(c,INK,M,y+12,W-2*M,1.5)};

/* ---------- page layouts ----------
   cover: stacked headline beside a picture · contents: stripes over a picture
   letter: a giant initial · month opener: giant overlapping letters
   columns: newspaper flow with drop caps · orbit: text set inside a circle */
const CW=(W-2*M-30)/2, TOP=M+30, BOT=H-92;
const src_=(c,im,x,y,w,hh)=>{ // picture cropped to fill a box; black and white if chosen
  cropImg(c,im,x,y,w,hh);
  };
const pic=(c,src,x,y,w,hh)=>src_(c,cache.get(src),x,y,w,hh);
const fit=(c,s,fam,wt,width,max)=>{c.font=F(fam,100,wt);return Math.min(max,Math.floor(100*width/c.measureText(s).width))};
function justify(c,line,x,y,width,font,last){
  c.font=font;c.fillStyle=INK;c.textAlign='left';c.textBaseline='alphabetic';
  const words=line.split(' '),gap=words.length>1?(width-words.reduce((n,w)=>n+c.measureText(w).width,0))/(words.length-1):0;
  if(last||words.length<3||gap>22)return c.fillText(line,x,y);
  for(const w of words){c.fillText(w,x,y);x+=c.measureText(w).width+gap}
}
const paraLines=(m,str,font,width)=>str.split(/\n+/).flatMap(p=>{const l=wrap(m,p,font,width);return l.map((t,i)=>({t,last:i===l.length-1}))});

const ed=(k,dflt)=>conf.data[k]==null?dflt:conf.data[k];
function compose(entries){
  const own=(conf.data.own||[]).map(o=>({id:o.id,kind:'own',month:o.mo,sort:99,label:'A new piece',text:''}));
  const all=entries.filter(e=>on(e.kind)).concat(own).filter(e=>!conf.data['x-'+e.id]).map(e=>{
    const [first,...rest]=e.label.split(' · '),headline=ed('h-'+e.id,first);
    return {...e,headline,label:[headline,...rest].join(' · '),text:ed('t-'+e.id,e.text),layout:ed('l-'+e.id,'auto')}})
    .sort((a,b)=>a.month-b.month||a.sort-b.sort);
  return [...Array(13).keys()].flatMap(mo=>{const items=all.filter(e=>e.month===mo),order=conf.data['ord-'+mo]||[];
    const moved=items.filter(e=>order.includes(e.id)).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));let i=0;
    return items.map(e=>order.includes(e.id)?moved[i++]:e)});
}
/* the wheel: her scores at the five check-ins, and how many days she tagged to each area */
function lifeData(){
  const w=(docs&&docs['wheel-'+year])||{},map=(docs&&docs.lifemap)||{};
  const scores=LIFE.map((_,i)=>{let last=null;for(let j=0;j<5;j++){const v=w[`lw-${i}-${j}`];if(v!==''&&v!=null&&!isNaN(v))last=+v}
    const s=w[`lw-${i}-0`];return {start:s===''||s==null||isNaN(s)?null:+s,now:last}});
  const days=LIFE.map(()=>0);
  for(const d in map)if(d.startsWith(year+'-'))String(map[d]).split(',').forEach(n=>{if(days[n-1]!=null)days[n-1]++});
  return scores.some(s=>s.now!=null)||days.some(Boolean)?{scores,days}:null;
}
function build(entries,{title,name,letter}){
  const meas=document.createElement('canvas').getContext('2d');
  const chosen=compose(entries);
  const body=[];
  const sheet=(edit,folio=true)=>{const ops=[],p={ops,edit,ids:[],imgs:[],draw:(c,n)=>{ops.forEach(f=>f(c));if(folio){text(c,'SC',M,H-42,F('ZW',22,850),RUST);text(c,String(n),W-M,H-42,F('ZT',22,700),RUST,'right')}}};body.push(p);return p};

  /* column flow */
  let cur=null,col=0,y=TOP,colTop=TOP;
  const newPage=()=>{cur=sheet('entries');col=0;y=colTop=TOP;const p=cur;p.ops.push(c=>rules(c,M-20))};
  const nextCol=()=>{if(col===0&&cur){col=1;y=colTop;const p=cur,t=colTop;p.ops.push(c=>paint(c,'#dcc9a0',W/2,t,1.5,BOT-t))}else newPage()};
  const space=n=>{if(!cur||y+n>BOT)nextCol()};
  const cx=()=>M+col*(CW+30);
  const head=(label)=>{const [a,...rest]=label.split(' · '),sub=rest.join(' · ');
    space(150);const x=cx(),yy=y,p=cur,size=fit(meas,a.toUpperCase(),'ZC',850,CW,58);
    p.ops.push(c=>{paint(c,INK,x,yy-14,CW,4);text(c,a.toUpperCase(),x,yy+size*.9,F('ZC',size,850));if(sub)text(c,sub.toUpperCase(),x,yy+size*.9+30,F('ZT',17,750),RUST,'left',CW)});
    y+=size+(sub?62:36)};
  const column=e=>{
    head(e.label);cur.ids.push(e.id);
    if(e.kind==='photo'){
      const hh=Math.round(Math.min(CW*e.h/e.w,520)),caps=e.text?wrap(meas,e.text,F('ZR',21),CW):[];
      space(hh+caps.length*28);const x=cx(),yy=y-10,p=cur;p.imgs.push(e.src);if(!p.ids.includes(e.id))p.ids.push(e.id);
      p.ops.push(c=>{pic(c,e.src,x,yy,CW,hh);caps.forEach((l,i)=>text(c,l,x,yy+hh+28*(i+1),F('ZR',21),RUST))});
      y+=hh+caps.length*28+46;return}
    const font=F('ZR',25),lh=36;let str=e.text;
    if(e.kind==='zine'&&str.length>80&&/^\p{L}/u.test(str)){ // drop cap
      const first=str[0];str=str.slice(1);space(lh*3);const x=cx(),yy=y,p=cur;
      meas.font=F('ZS',118,900);const dw=meas.measureText(first).width+10;
      p.ops.push(c=>text(c,first,x,yy+80,F('ZS',118,900)));
      const flat=str.replace(/\s+/g,' '),beside=wrap(meas,flat,font,CW-dw).slice(0,3);
      beside.forEach((t,i)=>{const ly=y+i*lh;p.ops.push(c=>justify(c,t,x+dw,ly,CW-dw,font,false))});
      str=flat.slice(beside.join(' ').length).trim();y+=lh*3}
    for(const l of str?paraLines(meas,str,font,CW):[]){if(y>BOT)nextCol();const x=cx(),ly=y,p=cur;if(!p.ids.includes(e.id))p.ids.push(e.id);p.ops.push(c=>justify(c,l.t,x,ly,CW,font,l.last));y+=lh}
    y+=44};

  /* text set inside a circle, for one longer piece */
  const orbit=e=>{
    const R=(W-2*M)/2,cy=M+250+R;
    let size=31,lines;
    for(;size>=19;size--){ // largest type that fits the whole piece in the circle
      const lh=Math.round(size*1.38),words=e.text.replace(/\s+/g,' ').split(' ');meas.font=F('ZR',size);lines=[];
      for(let yy=cy-R+lh;yy<cy+R-lh*.3&&words.length;yy+=lh){const dy=yy-size*.35-cy,half=Math.sqrt(Math.max(0,(R-26)**2-dy*dy));let t='';
        while(words.length&&meas.measureText(t?t+' '+words[0]:words[0]).width<=half*2)t=t?t+' '+words.shift():words.shift();
        if(t)lines.push({t,y:yy,half})}
      if(!words.length)break}
    if(size<19||!e.text.trim())return false;
    const p=sheet('entries');p.ids.push(e.id);
    p.ops.push(c=>{rules(c,M);const s=fit(c,e.label.toUpperCase(),'ZC',850,W-2*M,96);text(c,e.label.toUpperCase(),W/2,M+130,F('ZC',s,850),INK,'center');
      c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(W/2,cy,R,0,7);c.stroke();
      for(let i=0;i<12;i++){const a=i*Math.PI/6+.26;c.fillStyle='#c9a24a';c.beginPath();c.arc(W/2+R*Math.sin(a),cy-R*Math.cos(a),7,0,7);c.fill()}
      lines.forEach((l,i)=>justify(c,l.t,W/2-l.half,l.y,l.half*2,F('ZR',size),i===lines.length-1))});
    cur=null;return true};

  const fullPage=e=>{const p=sheet('entries'),ph=H-M-370,hh=Math.min(ph,Math.round((W-2*M)*e.h/e.w*1.25));p.imgs.push(e.src);p.ids.push(e.id);
    p.ops.push(c=>{pic(c,e.src,M,M,W-2*M,hh);const a=e.headline.toUpperCase(),s=fit(c,a||' ','ZC',850,W-2*M,150);
      text(c,a,M,M+hh+s*.92,F('ZC',s,850));
      if(e.text)wrap(c,e.text,F('ZR',27),W-2*M).slice(0,2).forEach((l,i)=>text(c,l,M,M+hh+s+46+i*36,F('ZR',27),RUST))})};

  /* month opener: the month's name in giant overlapping letters, its dates beside */
  const opener=(monthName,items,mo)=>{
    const p=sheet('opener'),letters=(monthName==='The long view'?'LONGVIEW':monthName).replace(/\s+/g,'').toUpperCase(),rows=[];p.mo=mo;
    for(let i=0;i<letters.length;i+=letters.length>6?3:2)rows.push(letters.slice(i,i+(letters.length>6?3:2)));
    const dates=[...new Set(items.map(e=>e.label.split(' · ')[0]))].slice(0,14),step=Math.min(330,(H-M-230)/rows.length);
    const tx=(ed('tex',[])).find(t=>t.id===ed('tx-'+mo,''));if(tx)p.imgs.push(photoSrc(tx.id));
    p.ops.push(c=>{
      if(tx){pic(c,photoSrc(tx.id),0,0,W,H);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(0,0,W,H)}
      rows.forEach((r,i)=>{const s=Math.min(step*1.42,fit(c,r,'ZS',900,(W-2*M)*(i%2?.8:.94),999));
        text(c,r,i%2?W-M:M,M+step*(i+1)-10,F('ZS',s,900),i%3===1?RUST:INK,i%2?'right':'left')});
      const bh=54+dates.length*30,bx=W-M-250,by=H-M-40-bh;
      paint(c,'#fff',bx-18,by-10,268,bh+20);paint(c,INK,bx,by,250,4);
      text(c,monthName.toUpperCase(),bx,by+40,F('ZC',34,850),INK,'left',250);
      dates.forEach((d,i)=>text(c,d,bx,by+74+i*30,F('ZR',21),INK,'left',250))});
  };

  /* a letter, under a giant initial */
  if(letter.trim()){
    const initial=(letter.trim().match(/\p{L}/u)||['A'])[0].toUpperCase();
    let p=sheet('letter'),ly=M+250;
    p.ops.push(c=>{text(c,ed('lethead','Letter').toUpperCase(),M,M+40,F('ZS',52,500),INK,'left',W-2*M);paint(c,INK,M,M+62,W-2*M,1.5);
      c.save();c.globalAlpha=.16;text(c,initial,M-10,H*.66,F('ZS',700,700),RUST);c.restore()});
    for(const l of paraLines(meas,letter.trim(),F('ZR',28),W-2*M-170)){
      if(ly>BOT-90){p=sheet('letter');ly=TOP+20}const at=ly,q=p;q.ops.push(c=>text(c,l.t,W/2+40,at,F('ZR',28),INK,'center'));ly+=43}
    if(name){const at=ly+40,q=p;q.ops.push(c=>{paint(c,INK,W/2-80,at-20,240,1.5);text(c,name,W/2+40,at+20,F('ZS',36,700),INK,'center')})}
  }

  const contents=chosen.length?sheet('contents',false):null,toc=[];
  for(let mo=0;mo<=12;mo++){
    const items=chosen.filter(e=>e.month===mo);if(!items.length)continue;
    const monthName=ed('mh-'+mo,'').trim()||(mo===12?'The long view':MONTHS[mo]);
    toc.push([monthName,body.length+2]); // the cover is page 1
    opener(monthName,items,mo);cur=null;
    const big=items.filter(e=>e.kind==='zine'&&e.layout==='auto'&&e.text.length>=350).sort((a,b)=>b.text.length-a.text.length)[0];
    const firstPhoto=items.find(e=>e.kind==='photo'),used=new Set();
    for(const e of items){ // whole-page pieces come first, in her order; the rest flow in columns
      if(e.kind==='photo'){if(e.layout==='full'||(e===firstPhoto&&e.layout==='auto')){fullPage(e);used.add(e)}}
      else if(e.layout==='circle'||(e===big&&e.layout==='auto')){if(orbit(e))used.add(e)}}
    for(const e of items)if(!used.has(e))column(e);
    cur=null;
  }
  if(chosen.length)for(const t of ed('tex',[]))if(ed('tp-'+t.id,false)){ // a scan on a page of its own
    const p=sheet('texture'),src=photoSrc(t.id);p.imgs.push(src);p.ids.push(t.id);
    p.ops.push(c=>{pic(c,src,0,0,W,H);if(t.cap){paint(c,'#fff',M,H-M-86,W-2*M,56);text(c,t.cap.toUpperCase(),M+16,H-M-46,F('ZC',30,800),INK,'left',W-2*M-32)}})}
  const wd=on('wheel')?lifeData():null;
  if(wd){ // the 12 areas, as a wheel: the filled wedges are her latest scores, the ticks are where she began in January
    const p=sheet('wheel'),R=232,cx=W/2,cy=M+215+R,note=ed('wheelnote','').trim(),nl=note?wrap(meas,note,F('ZR',25),W-2*M).slice(0,3):[];
    p.ops.push(c=>{
      rules(c,M);const hd=ed('wheelhead','The 12 areas').toUpperCase();text(c,hd,M,M+125,F('ZC',fit(c,hd,'ZC',850,W-2*M,120),850),INK,'left',W-2*M);
      c.strokeStyle='#dcc9a0';c.lineWidth=1.5;for(let r=2;r<=10;r+=2){c.beginPath();c.arc(cx,cy,R*r/10,0,7);c.stroke()}
      const pt=(a,r)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];
      wd.scores.forEach((s,i)=>{const a0=lifeAngle(i,0),a1=lifeAngle(i,1);
        if(s.now!=null){const r=R*s.now/10;c.fillStyle='rgba(142,42,23,.82)';c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,Math.max(r,2),a0-Math.PI/2,a1-Math.PI/2);c.closePath();c.fill()}
        if(s.start!=null&&s.now!=null&&s.start!==s.now){c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(cx,cy,R*s.start/10,a0-Math.PI/2+.05,a1-Math.PI/2-.05);c.stroke()}});
      c.strokeStyle=INK;c.lineWidth=1.5;for(let i=0;i<12;i++){const [x,y]=pt(lifeAngle(i,0),R);c.beginPath();c.moveTo(cx,cy);c.lineTo(x,y);c.stroke()}
      c.beginPath();c.arc(cx,cy,R,0,7);c.lineWidth=2.5;c.stroke();
      LIFE.forEach(([n],i)=>{const a=lifeAngle(i),[x,y]=pt(a,R+16),sn=Math.sin(a),al=sn>.04?'left':sn<-.04?'right':'center',s=wd.scores[i].now;
        text(c,n.toUpperCase()+(s!=null?'  '+s:''),x,y+(Math.cos(a)>.6?-4:Math.cos(a)<-.6?22:8),F('ZC',25,850),INK,al)});
      let y=cy+R+86;
      nl.forEach(l=>{text(c,l,M,y,F('ZR',25),INK,'left',W-2*M);y+=34});if(nl.length)y+=18;
      const most=Math.max(1,...wd.days);
      if(wd.days.some(Boolean)){text(c,'WHERE THE DAYS WENT',M,y,F('ZC',30,850),INK);y+=14;
        const step=Math.min(25,(BOT-y)/12);
        LIFE.forEach(([n],i)=>{const yy=y+step*(i+1);text(c,n.toUpperCase(),M,yy-6,F('ZC',20,800),INK,'left',170);
          paint(c,RUST,M+180,yy-step+8,Math.max(2,(W-2*M-250)*wd.days[i]/most),step-12);text(c,String(wd.days[i]),W-M,yy-6,F('ZT',20,750),RUST,'right')})}
      else if(wd.scores.some(s=>s.start!=null&&s.now!=null&&s.start!==s.now))text(c,'Filled wedges: latest score. Black ticks: where the year began.',M,y,F('ZR',22),RUST,'left',W-2*M)});
  }
  if(contents){
    const lead=chosen.find(e=>e.kind==='photo');if(lead)contents.imgs.push(lead.src);
    contents.ops.push(c=>{
      paint(c,INK,M-24,M,2.5,H-2*M);text(c,ed('tochead','Table of contents').toUpperCase(),M,M+80,F('ZC',76,850),INK,'left',W-2*M);
      const x=M+70,w=W-M-x,top=M+130,hh=H-M-top;
      if(lead)pic(c,lead.src,x,top,w,hh);else src_(c,art.cover,x,top,w,hh);
      const step=Math.min(96,(hh-60)/toc.length);
      toc.forEach(([n,pg],i)=>{const yy=top+40+i*step;paint(c,'rgba(255,255,255,.93)',M,yy,W-2*M,44);
        text(c,String(pg).padStart(2,'0'),M+8,yy+31,F('ZT',22,750),RUST);text(c,n.toUpperCase(),x+10,yy+33,F('ZC',34,800))})});
    const days=new Set(entries.filter(e=>e.id.startsWith('day-')&&e.kind!=='photo').map(e=>e.id.split(':')[0])).size;
    const flow=Object.keys(docs).filter(k=>/^day-/.test(k)&&k.slice(4,8)==String(year)&&/^(In flow|At my peak)$/.test(docs[k].ze||'')).length;
    const nums=[[days,'days written in'],[flow,'days in flow or at peak'],[chosen.filter(e=>e.kind!=='photo').length,'entries'],[chosen.filter(e=>e.kind==='photo').length,'photos'],[chosen.filter(e=>e.kind==='pub').length,'published'],[chosen.filter(e=>e.kind==='bucket').length,'bucket list, done']].filter(x=>x[0]);
    const p=sheet('numbers');p.ops.push(c=>{rules(c,M);text(c,ed('numhead','The numbers').toUpperCase(),M,M+125,F('ZC',120,850),INK,'left',W-2*M);
      const step=(H-M-330)/nums.length;nums.forEach(([n,l],i)=>{const yy=M+170+step*i,s=Math.min(220,step*.95);
        paint(c,INK,M,yy,W-2*M,1.5);text(c,String(n),M,yy+s*.88,F('ZS',s,900),RUST);text(c,l.toUpperCase(),W-M,yy+s*.88,F('ZC',40,850),INK,'right')})});
  }

  const photos=chosen.filter(e=>e.kind==='photo'),pick=ed('cover','');
  const tcov=pick.startsWith('tex:')?ed('tex',[]).find(t=>t.id===pick.slice(4)):null; // a scanned texture as the cover picture
  const first=tcov?{src:photoSrc(tcov.id)}:pick==='art'?null:photos.find(e=>e.id===pick)||photos[0];
  const front={edit:'cover',imgs:first?[first.src]:[],draw:c=>{
    rules(c,M-20);const t=title.toUpperCase(),s=fit(c,t,'ZC',850,W-2*M,330);text(c,t,W/2,M+s*.8,F('ZC',s,850),INK,'center');
    const top=M+s*.8+34,hh=H-M-60-top,iw=(W-2*M)*.66;
    if(first)pic(c,first.src,M,top,iw,hh);else src_(c,art.cover,M,top,iw,hh);
    if(tcov){ // soften a scan toward the words: clear on the left, mostly white where the big letters sit
      const g=c.createLinearGradient(M,0,M+iw,0);g.addColorStop(0,'rgba(255,255,255,.1)');g.addColorStop(.55,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,.9)');
      c.fillStyle=g;c.fillRect(M,top,iw,hh)}
    const words=ed('words',['THE','YEAR','IN A','ZINE',year].join('\n')).toUpperCase().split('\n').filter(w=>w.trim()).slice(0,7),colX=M+iw-70,cw=W-M-colX,step=hh/words.length;
    words.forEach((w,i)=>{const fs=Math.min(step*1.12,fit(c,w,'ZC',900,cw,400)),yy=top+step*(i+1)-10;
      c.font=F('ZC',fs,900);c.textAlign='left';c.lineWidth=10;c.strokeStyle='#fff';c.lineJoin='round';c.strokeText(w,colX,yy);text(c,w,colX,yy,F('ZC',fs,900),i===words.length-1?RUST:INK)});
    if(name)text(c,name.toUpperCase(),M,H-M+6,F('ZW',28,850),INK,'left',W-2*M)}};
  const back={edit:'back',draw:c=>{src_(c,art.plates[5],0,0,W,H);paint(c,INK,0,H-150,W,150);text(c,ed('backline','Zlanner '+year).toUpperCase(),M,H-62,F('ZC',56,850),CREAM,'left',W-2*M-90);text(c,'SC',W-M,H-62,F('ZW',34,850),CREAM,'right')}};
  return {pages:[front,...body,back],count:chosen.length};
}
const cache=new Map();
const load=src=>new Promise(res=>{if(cache.has(src))return res();const i=new Image();i.onload=()=>{cache.set(src,i);if(cache.size>12)cache.delete(cache.keys().next().value);res()};i.onerror=()=>res();i.src=src});
const eink=()=>ed('edition','eink')==='eink';
function tone(c,cv){ // the e-ink look: 16 greys, with the darks and lights pushed apart
  const im=c.getImageData(0,0,cv.width,cv.height),d=im.data,map=new Uint8Array(256);
  for(let i=0;i<256;i++){const x=Math.max(0,Math.min(1,(i-28)/200));map[i]=Math.round(Math.pow(x,.9)*15)*17}
  for(let i=0;i<d.length;i+=4){const g=map[(d[i]*54+d[i+1]*183+d[i+2]*19)>>8];d[i]=d[i+1]=d[i+2]=g}
  c.putImageData(im,0,0);
}
// on screen only (never the print files): soft white paper, charcoal ink, a faint grain, like a paper-white e-reader.
// ?panel turns it off, for a real e-ink screen that brings its own paper.
const PAGE_TONE=[232,231,226],INK_TONE=[42,42,40],ownScreen=new URLSearchParams(location.search).has('panel');
function paper(cv){
  if(!eink()||ownScreen)return cv;
  const c=cv.getContext('2d'),im=c.getImageData(0,0,cv.width,cv.height),d=im.data;let s=7;
  for(let i=0;i<d.length;i+=4){s=(s*48271)%2147483647;const t=d[i]/255,g=(s%7)-3;for(let j=0;j<3;j++)d[i+j]=INK_TONE[j]+(PAGE_TONE[j]-INK_TONE[j])*t+g}
  c.putImageData(im,0,0);return cv;
}
const dress=el=>el.classList.toggle('paper',eink()&&!ownScreen);
async function canvasFor(p,n,k=1){for(const src of (p&&p.imgs)||[])await load(src);const cv=document.createElement('canvas');cv.width=W*k;cv.height=H*k;const c=cv.getContext('2d');c.scale(k,k);paint(c,'#fff',0,0,W,H);if(p){p.draw(c,n);if(eink())tone(c,cv)}return cv}

/* ---------- PDF ---------- */
let lib=null;
const jspdf=()=>lib||(lib=new Promise((res,rej)=>{if(window.jspdf)return res(window.jspdf.jsPDF);const s=document.createElement('script');s.src='jspdf.js';s.onload=()=>res(window.jspdf.jsPDF);s.onerror=()=>{lib=null;rej(new Error('pdf'))};document.head.append(s)}));
async function makePdf(pages,booklet){
  const PDF=await jspdf();
  const put_=async(doc,i,x)=>doc.addImage((await canvasFor(pages[i],i+1)).toDataURL('image/jpeg',.86),'JPEG',x,0,396,612,undefined,'FAST');
  if(!booklet){const doc=new PDF({unit:'pt',format:[396,612],compress:true});for(let i=0;i<pages.length;i++){if(i)doc.addPage([396,612]);await put_(doc,i,0);await new Promise(r=>setTimeout(r))}return doc.output('blob')}
  const list=pages.slice(0,-1);while((list.length+1)%4)list.push(null);list.push(pages[pages.length-1]);
  const n=list.length,doc=new PDF({unit:'pt',format:[792,612],orientation:'landscape',compress:true});
  const half=async(i,x)=>{if(list[i])doc.addImage((await canvasFor(list[i],i+1)).toDataURL('image/jpeg',.86),'JPEG',x,0,396,612,undefined,'FAST')};
  for(let s=0;s<n/4;s++){if(s)doc.addPage([792,612],'landscape');await half(n-1-2*s,0);await half(2*s,396);doc.addPage([792,612],'landscape');await half(2*s+1,0);await half(n-2-2*s,396);await new Promise(r=>setTimeout(r))}
  return doc.output('blob');
}

/* ---------- the screen ---------- */
let editing=null; // {type, ids, mo}
const panel=h('div',{class:'editor'}),edits=h('div',{class:'sub center'});
let docs=null,entries=[],zine=null,at=0,timer=null,sig='';
const stage=h('div',{class:'spread','aria-live':'polite'}),count=h('span',null,'Gathering your year…'),choose=h('div'),msg=h('p',{role:'status'});
let turnNo=0;
const sheetF=h('div',{class:'sheet'}),frameScreen=h('div',{class:'reader frame','aria-label':'Zine display'},sheetF);
let page_=0,drawn=0;try{page_=Number(sessionStorage.getItem('zlanner-frame'))||0}catch(e){}
async function drawFrame(d=0){
  if(!zine)return;const n=zine.pages.length;page_=((page_+d)%n+n)%n;try{sessionStorage.setItem('zlanner-frame',page_)}catch(e){}
  const t=++drawn,cv=await canvasFor(zine.pages[page_],page_+1,1.5);if(t!==drawn)return;
  cv.setAttribute('role','img');cv.setAttribute('aria-label','Zine page '+(page_+1));sheetF.replaceChildren(paper(cv));dress(frameScreen);
}
if(api.frame){
  sheetF.onclick=e=>{const r=sheetF.getBoundingClientRect();drawFrame(e.clientX-r.left<r.width/3?-1:1)};
  onkeydown=e=>{if(e.key.toLowerCase()==='f'&&!e.metaKey&&!e.ctrlKey){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}
    else if(e.key==='ArrowRight')drawFrame(1);else if(e.key==='ArrowLeft')drawFrame(-1)};
  setInterval(()=>drawFrame(1),5*60000); // turns itself every five minutes
}
async function show(){
  if(!zine)return;const n=zine.pages.length;at=Math.max(0,Math.min(at,n-1));
  if(at>0&&at%2===0)at--;
  const ids=at===0?[0]:[at,at+1].filter(i=>i<n);
  const mine=++turnNo,cvs=[];for(const i of ids){const cv=await canvasFor(zine.pages[i],i+1);cv.setAttribute('role','img');cv.setAttribute('aria-label','Zine page '+(i+1));cvs.push(cv)}
  if(mine!==turnNo)return;stage.replaceChildren(...cvs);
  cvs.forEach((cv,k)=>{cv.onclick=()=>openEditor(ids[k])});
  edits.replaceChildren(...ids.map(i=>h('button',{class:'btn',onclick:()=>openEditor(i)},'Edit page '+(i+1))));
  count.textContent=(ids.length>1?`Pages ${ids[0]+1}–${ids[1]+1}`:`Page ${ids[0]+1}`)+' of '+n;
}
const settings=()=>({title:(conf.data.title||'').trim()||'Zlanner',name:(page('me').data.name||'').trim(),letter:conf.data.letter||''});
function rebuild(force){
  if(!docs||!art)return;const s=JSON.stringify([settings(),conf.data]);if(!force&&s===sig)return;sig=s;
  zine=build(entries,settings());
  if(editing&&editing.ids.length){const i=zine.pages.findIndex(p=>p&&(p.ids||[]).includes(editing.ids[0]));if(i>=0)at=i}
  show();
  if(api.frame)drawFrame();
  msg.textContent=zine.count?'':'Nothing to print yet. Write in your daily, weekly or monthly pages and it gathers here. The "For the zine" box on any day goes in first.';
}
const later=()=>{clearTimeout(timer);timer=setTimeout(()=>rebuild(false),350)};
const set=(f,v)=>{put('zine-'+year,f,v);later()};
function input(label,key,dflt,rows,apply){
  const el=rows?h('textarea',{rows,'aria-label':label}):h('input',{type:'text','aria-label':label});el.value=ed(key,dflt);
  el.oninput=()=>apply?apply(el.value):set(key,el.value);
  return h('label',{class:'edit'},h('b',null,label),el);
}
const button=(label,fn,off)=>{const b=h('button',{class:'btn',type:'button',onclick:fn},label);b.disabled=!!off;return b};
function choice(label,value,options,apply){
  const el=h('select',{'aria-label':label},options.map(([v,l])=>h('option',{value:v},l)));el.value=value;el.onchange=()=>apply(el.value);
  return h('label',{class:'edit'},h('b',null,label),el);
}
function move(e,d){
  const ids=compose(entries).filter(x=>x.month===e.month).map(x=>x.id),i=ids.indexOf(e.id),j=i+d;
  if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];set('ord-'+e.month,ids);drawEditor();
}
function addOwn(mo){
  const list=conf.data.own||[],id='own:'+Date.now().toString(36);
  put('zine-'+year,'own',list.concat({id,mo}));editing={type:'entries',ids:[id]};rebuild(true);drawEditor();panel.scrollIntoView({block:'nearest'});
}
function entryEditor(id){
  const e=compose(entries).find(x=>x.id===id);if(!e)return null;
  const month=compose(entries).filter(x=>x.month===e.month),i=month.findIndex(x=>x.id===id),photo=e.kind==='photo';
  const source=e.kind==='own'?null:entries.find(x=>x.id===id);
  return h('div',{class:'piece'},
    input('Headline',"h-"+id,source?source.label.split(' · ')[0]:'A new piece'),
    input(photo?'Caption':'Words',"t-"+id,source?source.text:'',photo?2:7),
    choice('Page style',e.layout,photo?[['auto','Automatic'],['full','A whole page'],['column','In a column']]:[['auto','Automatic'],['column','In a column'],['circle','In a circle, its own page']],v=>set('l-'+id,v)),
    e.layout==='circle'?h('p',null,'If it is too long for the circle, it goes into columns.'):null,
    h('div',{class:'sub'},button('Move earlier',()=>move(e,-1),i<=0),button('Move later',()=>move(e,1),i>=month.length-1),
      source?button('Use my original words',()=>{set('h-'+id,null);set('t-'+id,null);drawEditor()}):null,
      button(source?'Leave out of the zine':'Delete this piece',()=>{put('zine-'+year,'x-'+id,true);editing=null;drawEditor();rebuild(true);drawChooser()})));
}
function drawEditor(){
  if(!editing){panel.replaceChildren();return}
  const t=editing.type,parts=[];
  if(t==='cover'){
    parts.push(input('Zine title','title',''),input('Big words down the side, one per line','words',['THE','YEAR','IN A','ZINE',year].join('\n'),5));
    const by=h('input',{type:'text','aria-label':'Your name'});by.value=page('me').data.name||'';by.oninput=()=>{put('me','name',by.value);later()};
    parts.push(h('label',{class:'edit'},h('b',null,'By'),by),
      choice('Cover picture',ed('cover',''),[['','First photo of the year'],['art','The constellation art'],...compose(entries).filter(e=>e.kind==='photo').map(e=>[e.id,e.label+(e.text?': '+e.text.slice(0,30):'')]),...ed('tex',[]).map((t,i)=>['tex:'+t.id,'Texture: '+(t.cap||'Texture '+(i+1))])],v=>set('cover',v)));
  }
  if(t==='letter')parts.push(input('Heading','lethead','Letter'),input('Your letter','letter','',10));
  if(t==='contents')parts.push(input('Heading','tochead','Table of contents'),h('p',null,'The list follows your month headings. Edit a month’s opening page to rename it.'));
  if(t==='opener')parts.push(input('Month heading','mh-'+editing.mo,editing.mo===12?'The long view':MONTHS[editing.mo]),texOptions(editing.mo),h('div',{class:'sub'},button('Add my own piece to this month',()=>addOwn(editing.mo))));
  if(t==='texture')parts.push(...editing.ids.map(id=>{const tx=ed('tex',[]).find(x=>x.id===id);if(!tx)return null;
    return h('div',{class:'piece'},input('Caption','tc-'+id,tx.cap||'',0,v=>setTex(id,{cap:v})),h('div',{class:'sub'},button('Take this page out of the zine',()=>{set('tp-'+id,false);editing=null;drawEditor();rebuild(true);drawShelf()})))}).filter(Boolean));
  if(t==='wheel')parts.push(input('Heading','wheelhead','The 12 areas'),input('A few words about the year','wheelnote','',4),h('p',null,'Filled wedges are your latest scores from the wheel page. Black ticks mark where you started in January. The bars count the days you tagged to each area. Turn this page off under “What goes in”.'));
  if(t==='numbers')parts.push(input('Heading','numhead','The numbers'),h('p',null,'The numbers are counted from what is in the zine.'));
  if(t==='back')parts.push(input('Words on the back cover','backline','Zlanner '+year));
  if(t==='entries')parts.push(...editing.ids.map(entryEditor).filter(Boolean));
  panel.replaceChildren(h('h3',{class:'cond'},'Editing this page'),h('p',null,'Changes stay in the zine. Your planner pages keep what you wrote.'),...parts,button('Done',()=>{editing=null;drawEditor()}));
}
function openEditor(i){
  const p=zine&&zine.pages[i];if(!p)return;
  editing={type:p.edit,ids:(p.ids||[]).slice(),mo:p.mo};drawEditor();panel.scrollIntoView({block:'nearest',behavior:'smooth'});
}
/* ---------- textures: scans of cloth, paper, leaves, anything ---------- */
const texList=()=>ed('tex',[]);
function setTex(id,change){set('tex',texList().map(t=>t.id===id?Object.assign({},t,change):t))}
function texOptions(mo){
  if(!texList().length)return h('p',null,'Scan something and add it to the Textures shelf to put it behind this page.');
  return choice('Texture behind this page',ed('tx-'+mo,''),[['','None'],...texList().map((t,i)=>[t.id,t.cap||('Texture '+(i+1))])],v=>{set('tx-'+mo,v);rebuild(true)});
}
const shelf=h('div',{class:'photos'}),shelfMsg=h('p',{role:'status'});
function drawShelf(){
  shelf.replaceChildren(...texList().map(t=>{
    const cap=h('input',{type:'text','aria-label':'Name this texture',placeholder:'Name it'});cap.value=t.cap||'';cap.oninput=()=>setTex(t.id,{cap:cap.value});
    const own=h('label',{class:'check'},(()=>{const b=h('input',{type:'checkbox'});b.checked=!!ed('tp-'+t.id,false);b.onchange=()=>{set('tp-'+t.id,b.checked);rebuild(true)};return b})(),' Give it a page');
    let sure=false;const del=h('button',{class:'add',type:'button',onclick:async()=>{
      if(!sure){sure=true;del.textContent='Tap again to remove';setTimeout(()=>{sure=false;del.textContent='Remove'},4000);return}
      set('tex',texList().filter(x=>x.id!==t.id));set('tp-'+t.id,false);drawShelf();rebuild(true);try{await dropPhoto(t.id)}catch(e){}}},'Remove');
    return h('figure',null,h('img',{src:photoSrc(t.id),alt:t.cap||'A scanned texture'}),cap,own,del)}));
}
const texInput=h('input',{type:'file',accept:'image/*',multiple:true,class:'hide','aria-label':'Add scans'});
texInput.onchange=async()=>{
  const files=[...texInput.files];texInput.value='';let failed=0;
  for(let i=0;i<files.length;i++){
    shelfMsg.textContent=`Adding scan ${i+1} of ${files.length}…`;
    try{const p=await shrink(files[i]),id=await keepPhoto(p);set('tex',[...texList(),{id,w:p.w,h:p.h,cap:''}]);drawShelf()}catch(e){failed++}
  }
  shelfMsg.textContent=failed?`${failed} scan${failed>1?'s':''} could not be added. A JPEG or PNG works best.`:'';
};
const textures=h('section',null,h('h2',{class:'cond'},'Textures'),
  h('p',null,'Scans of cloth, paper, leaves, tickets, anything. On the Pi, scans from your wand scanner’s card arrive here by themselves. Put one behind a month’s opening page, or give it a page of its own.'),
  shelf,h('label',{class:'btn'},'+ Add scans',texInput),shelfMsg);
drawShelf();after.push(()=>{const s=JSON.stringify(texList());if(s!==texSig){texSig=s;drawShelf()}});let texSig=JSON.stringify(texList());
const addMonth=h('select',{'aria-label':'Month for a new piece'},[...MONTHS,'The long view'].map((m,i)=>h('option',{value:i},m)));
const adder=h('div',{class:'sub'},addMonth,button('Add my own piece',()=>addOwn(+addMonth.value)));
function drawChooser(){
  const toggles=h('div',{class:'pills'},KINDS.map(([k,l])=>{const box=h('input',{type:'checkbox'});box.checked=on(k);box.onchange=()=>{put('zine-'+year,'k-'+k,box.checked);rebuild(true);drawChooser()};return h('label',null,box,l)}));
  const open=new Set([...choose.querySelectorAll('details[open]')].map(d=>d.dataset.m));
  const groups=[...Array(13).keys()].map(mo=>{const items=entries.filter(e=>e.month===mo&&on(e.kind));if(!items.length)return null;
    const d=h('details',{'data-m':mo},h('summary',{class:'cond'},`${mo===12?'The long view':MONTHS[mo]} (${items.length})`),items.map(e=>{const box=h('input',{type:'checkbox'});box.checked=!conf.data['x-'+e.id];box.onchange=()=>{put('zine-'+year,'x-'+e.id,!box.checked);rebuild(true)};return h('label',{class:'pick'},box,h('span',null,h('b',null,e.label),h('br'),e.src?h('img',{src:e.src,alt:e.text||'Your photo',loading:'lazy',class:'thumb'}):null,e.text))}));
    if(open.has(String(mo)))d.open=true;return d}).filter(Boolean);
  const look=choice('Look',ed('edition','eink'),[['eink','E-ink: black, white and grey'],['color','Color']],v=>{put('zine-'+year,'edition',v);rebuild(true);drawChooser()});
  choose.replaceChildren(look,toggles,...groups);
}
let chooserSig='';
after.push(()=>{if(!docs)return;later();const c=JSON.stringify(Object.keys(conf.data).filter(k=>k[0]==='k'||k[0]==='x'||k==='edition').map(k=>[k,conf.data[k]]));if(c!==chooserSig){chooserSig=c;drawChooser()}});
(async()=>{
  try{const [d]=await Promise.all([allDocs(),assets()]);docs=d;entries=gather(docs);rebuild(true);drawChooser()}
  catch(e){count.textContent='';msg.textContent='Could not gather your entries. Check your connection and open this page again.'}
})();
async function save(booklet,btn){
  if(!zine)return;btn.disabled=true;msg.textContent='Making your PDF…';
  try{const blob=await makePdf(zine.pages,booklet),filename=`Zlanner ${year} zine${booklet?' booklet':''}.pdf`;
    const d=window.claude&&await claude.use('downloads');
    if(d){await d.save({filename,data:blob});msg.textContent='Saved '+filename+'.'}
    else if(!window.claude){const a=h('a',{href:URL.createObjectURL(blob),download:filename});a.click();msg.textContent='Saved '+filename+'.'}
    else msg.textContent='Downloads are not available in this view. Open the app in Claude to save the PDF.';
  }catch(e){msg.textContent='The PDF was not saved. You can try again.'}
  btn.disabled=false;
}
function read(){
  if(!zine)return;let i=Math.min(at,zine.pages.length-1),mine=0;
  const screen=h('div',{class:'reader',role:'dialog','aria-modal':'true','aria-label':'Zine reader'}),sheet=h('div',{class:'sheet'}),where=h('span');
  const go=async d=>{i=Math.max(0,Math.min(zine.pages.length-1,i+d));const t=++mine,cv=await canvasFor(zine.pages[i],i+1,1.5);if(t!==mine)return;
    cv.setAttribute('role','img');cv.setAttribute('aria-label','Zine page '+(i+1));sheet.replaceChildren(paper(cv));dress(screen);where.textContent=(i+1)+' / '+zine.pages.length};
  const shut=()=>{screen.remove();removeEventListener('keydown',keys);removeEventListener('hashchange',shut)};
  const keys=e=>{if(e.key==='Escape')shut();else if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();go(1)}else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();go(-1)}};
  sheet.onclick=e=>{const r=sheet.getBoundingClientRect();go(e.clientX-r.left<r.width/3?-1:1)};
  screen.append(sheet,h('div',{class:'turn'},button('←',()=>go(-1)),where,button('→',()=>go(1)),button('Close',shut)));
  addEventListener('keydown',keys);addEventListener('hashchange',shut);document.body.append(screen);screen.querySelector('button').focus();go(0);
}
const pdfBtn=(label,booklet,cls)=>h('button',{class:'btn'+cls,onclick:e=>save(booklet,e.currentTarget)},label);
const turn=d=>{editing=null;drawEditor();at=d>0?(at===0?1:at+2):(at<=1?0:at-2);if(zine&&at>=zine.pages.length)at=zine.pages.length-1;show()};
const lead=h('section',{class:'lead'},h('h2',{class:'cond'},'Your '+year+' zine'),stage,
  h('div',{class:'turn'},h('button',{class:'btn',onclick:()=>turn(-1),'aria-label':'Previous pages'},'←'),count,h('button',{class:'btn',onclick:()=>turn(1),'aria-label':'Next pages'},'→')),
  edits,panel,adder,
  h('div',{class:'sub'},h('button',{class:'btn fill',type:'button',onclick:read},'Read it'),pdfBtn('Download the PDF',false,''),pdfBtn('Download print-and-fold booklet',true,'')),
  h('p',null,'Booklet: print on letter paper, both sides, flip on the short edge, then fold the stack in half and staple the spine.'),msg);
const own=h('section',null,h('h2',{class:'cond'},'In your words'),
  h('div',{class:'line'},h('label',{style:'min-width:90px'},'Zine title'),field('zine-'+year,'title','text','Zine title')),
  h('div',{class:'line'},h('label',{style:'min-width:90px'},'By'),field('me','name','text','Your name')),
  h('b',null,'Opening note'),field('zine-'+year,'letter','area','Opening note',5));
const pick=h('section',null,h('h2',{class:'cond'},'What goes in'),h('p',null,'Money, clients, business and mood pages are never gathered.'),choose);
if(api.frame)return [frameScreen];
return [lead,own,pick,textures];
};
