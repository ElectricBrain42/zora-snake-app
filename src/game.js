const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d'),N=17,BODY=document.body;
const load=k=>{try{return localStorage.getItem(k)}catch{}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const pickOf=a=>a[Math.random()*a.length|0];
const PIC={};for(const k in IMAGES){PIC[k]=new Image();PIC[k].src=IMAGES[k]}

// ---------- settings and progress
// pace: time per step compared with medium
const PACES={leicht:{name:'Leicht',pace:1.4,key:'-leicht'},mittel:{name:'Mittel',pace:1,key:''},schwer:{name:'Schwer',pace:.7,key:'-schwer'}};
let pace=PACES[load('zora-stufe')]?load('zora-stufe'):'mittel';
let world=WORLDS[load('zora-karte')]?load('zora-karte'):'wiese';
let sound=load('zora-ton')!='aus',musicOn=load('zora-musik')!='aus';
let paws=[];try{paws=JSON.parse(load('zora-pfoten'))||[]}catch{}
const unlocked=i=>i==0||paws[i-1]>0;
// every map and pace keeps its own record; meadow on medium uses the original key
const recordKey=()=>WORLDS[world].key+PACES[pace].key;

// ---------- game state
let size=600,C,dpr=1,ground=null;
let level=-1; // index into LEVELS, or -1 in endless mode
let state='menu',screen='home',snake,oldTail,dir,queue,things,shorePhase=0;
let score,done,best,clock,acc,food,bonus,ball,squirrel,zoom,lick,chew,pops,flip,wet;
const L=()=>LEVELS[level];
const shore=u=>4.1+.8*Math.sin(u*.7+shorePhase)+.3*Math.sin(u*1.7+shorePhase*2);
const isSea=(x,y)=>!!WORLDS[world].sea&&y+.5<shore(x+.5);
const thingAt=(x,y)=>things.some(t=>t.x==x&&t.y==y);
const onSnake=(x,y)=>snake.some(s=>s.x==x&&s.y==y);
const inside=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
const same=(a,b)=>!!a&&!!b&&a.x==b.x&&a.y==b.y;
const near=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);

function setup(i,w){
  level=i;world=w;BODY.dataset.world=w;
  snake=[{x:6,y:8},{x:5,y:8},{x:4,y:8},{x:3,y:8}];oldTail={x:2,y:8};
  dir={x:1,y:0};queue=[];score=done=clock=acc=zoom=lick=chew=0;pops=[];flip=true;wet=false;
  shorePhase=Math.random()*6.28;food=bonus=ball=squirrel=null;
  plant(i<0?WORLDS[w].endless:L().things);
  best=+load(recordKey())||0;
  placeFood();
  if(i>=0){
    bonus={at:L().goal=='fav'?600:9000};
    ball=L().goal=='ball'||L().ball?{at:L().goal=='ball'?600:7000}:null;
    if(L().squirrel)squirrel={mode:'gone',at:4000};
  }
  hud();
}
// Obstacles never touch each other, not even diagonally, and stay off the border.
// So every free cell keeps at least two exits and nothing gets walled in.
function plant(count){
  things=[];ground=null;
  for(let n=0;n<800&&things.length<count;n++){
    const x=1+Math.random()*(N-2)|0,y=1+Math.random()*(N-2)|0;
    if(y==8&&x<13||isSea(x,y)||isSea(x,y-1))continue; // free run at the start, open water
    if(things.some(t=>Math.abs(t.x-x)<2&&Math.abs(t.y-y)<2))continue;
    things.push({x,y,kind:pickOf(WORLDS[world].things),s:.94+Math.random()*.14});
  }
  things.sort((a,b)=>a.y-b.y);
}
function freeCell(ok=()=>true){
  const free=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const p={x,y};
    if(!thingAt(x,y)&&!onSnake(x,y)&&!same(p,food)&&!same(p,bonus)&&!same(p,ball)&&ok(p))free.push(p);
  }
  return free.length?pickOf(free):null;
}
const FAVS=['cheese','quark','cottage'];
function placeFood(){
  food=null;
  const p=freeCell();
  food=p&&{...p,kind:pickOf(['bone','bone','sausage',...(level<0?FAVS:[])])};
}
const zooming=()=>clock<zoom;
const delay=()=>{
  const n=level<0?score:snake.length-4;
  return Math.max(75,165-n*2.5)*PACES[pace].pace*(zooming()?.72:1)*(wet?1.12:1);
};

// ---------- rules
function step(){
  if(queue.length)dir=queue.shift();
  if(dir.x)flip=dir.x>0;
  const h={x:snake[0].x+dir.x,y:snake[0].y+dir.y},grow=same(h,food)||same(h,bonus);
  if(!inside(h.x,h.y))return finish(false,'Da war der Rand.');
  if((grow?snake:snake.slice(0,-1)).some(s=>same(s,h)))return finish(false,'Zora ist in sich selbst gelaufen.');
  if(thingAt(h.x,h.y))return finish(false,{fir:'Da stand ein Baum.',oak:'Da stand ein Baum.',lupine:'Mitten in die Lupinen!',rock:'Da lag ein Felsen.',umbrella:'Da stand ein Sonnenschirm.'}[things.find(t=>same(t,h)).kind]);
  oldTail=snake[snake.length-1];
  snake.unshift(h);
  if(!grow)snake.pop();
  const sea=isSea(h.x,h.y);
  if(sea&&!wet){splash();pop(h,'Platsch!')}
  wet=sea;
  if(sea)count('swim',1);
  if(same(h,food)){
    chew=1;crunch();pop(h,zooming()&&L()?.goal=='eat'?'Doppelt!':pickOf(['Knusper!','Mjam!','Lecker!']));
    score++;placeFood();count('eat',zooming()?2:1);
    if(level<0&&!food)return finish(true);
  }else if(same(h,bonus)){
    chew=1;lick=clock+1500;crunch();pop(h,{cheese:'Käse!',quark:'Quark!',cottage:'Frischkäse!'}[bonus.kind]);
    bonus={at:clock+(L().goal=='fav'?900:12000)};count('eat',3);count('fav',1);
  }else if(same(h,ball)){
    zoom=clock+4500;pop(h,'Flitz!');plop();
    ball={at:clock+(L().goal=='ball'?1200:13000)};count('ball',1);
  }
  hud();
}
function count(goal,n){
  if(level<0||state!='play'||L().goal!=goal)return;
  done=Math.min(L().n,done+n);
  if(done>=L().n)finish(true);
}
// Things that live on their own clock: treats that come and go, the ball, the squirrel.
function live(){
  const far=p=>near(p,snake[0])>3;
  if(bonus&&bonus.at<=clock){
    if(bonus.kind)bonus={at:clock+(L().goal=='fav'?700:9000)};
    else{const p=freeCell(far);bonus=p?{...p,kind:pickOf(FAVS),born:clock,at:clock+9000*PACES[pace].pace}:{at:clock+1000}}
  }
  if(ball&&ball.at<=clock&&ball.x==null){const p=freeCell(far);ball=p?{...p,at:Infinity}:{at:clock+1000}}
  if(squirrel)squirrelMove();
}
function squirrelMove(){
  const q=squirrel;
  if(q.mode=='hunt'&&near(q,snake[0])<2){pop(q,'Verjagt!');plop();squirrel={mode:'gone',at:clock+9000};return}
  if(clock<q.at)return;
  if(q.mode=='gone'){
    const p=freeCell(c=>(c.x==0||c.y==0||c.x==N-1||c.y==N-1)&&near(c,snake[0])>6&&(!food||near(c,food)>6));
    squirrel=p?{...p,ox:p.x,oy:p.y,mode:'hunt',from:clock,at:clock+420,right:p.x<8}:{mode:'gone',at:clock+1000};
    return;
  }
  const n=food&&pathStep(q,food);
  q.ox=q.x;q.oy=q.y;q.from=clock;q.at=clock+400*PACES[pace].pace;
  if(!n)return;
  if(n.x!=q.x)q.right=n.x>q.x;
  q.x=n.x;q.y=n.y;
  if(same(q,food)){pop(q,'Geklaut!');placeFood();squirrel={mode:'gone',at:clock+7000}}
}
// first cell of a shortest way from a to b that avoids obstacles, water and Zora
function pathStep(a,b){
  const seen=new Set([b.x+b.y*N]),q=[b];
  for(let i=0;i<q.length;i++)for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
    const x=q[i].x+dx,y=q[i].y+dy;
    if(x==a.x&&y==a.y)return q[i];
    if(!inside(x,y)||seen.has(x+y*N)||thingAt(x,y)||onSnake(x,y)||isSea(x,y))continue;
    seen.add(x+y*N);q.push({x,y});
  }
  return null;
}
function update(dt){
  acc+=dt;clock+=dt;
  if(level>=0)live();
  while(state=='play'&&acc>=delay()){acc-=delay();step()}
  if(level>=0&&state=='play')$('best').textContent=Math.floor(clock/1000)+' s';
}
const limits=l=>l.time.map(t=>Math.round(t*PACES[pace].pace));
function finish(won,why=''){
  state='over';acc=0;oldTail=snake[snake.length-1];$('pse').disabled=true;hud();
  if(level<0){
    const rec=score>best;
    if(rec){best=score;save(recordKey(),best);hud()}
    if(!won)thud();
    return show('endlessOver',{title:won?'Alles aufgefressen!':rec?'Neuer Rekord!':'Autsch!',why,won:rec||won});
  }
  if(!won){thud();return show('lost',{why})}
  const s=clock/1000,[a,b]=limits(L()),p=s<=a?3:s<=b?2:1;
  const more=p>(paws[level]||0);
  if(more){paws[level]=p;save('zora-pfoten',JSON.stringify(Array.from(LEVELS,(_,i)=>paws[i]||0)))}
  jingle();show('won',{p,s:Math.round(s)});
}

// ---------- screens
const btn=(act,text,cls='alt')=>`<button class="${cls}" data-act="${act}">${text}</button>`;
const pick=(name,label,all,now)=>`<div class="pick" role="group" aria-label="${label}">${Object.keys(all).map(k=>`<button data-act="${name}:${k}" aria-pressed="${k==now}">${all[k].name}</button>`).join('')}</div>`;
const pawRow=n=>[1,2,3].map(i=>`<svg class="paw${i<=n?' on':''}"><use href="#paw"/></svg>`).join('');
const face=(k,alt)=>`<img class="face ${k}" alt="${alt}" src="${IMAGES['face-'+k]}">`;
const levelName=i=>`${WORLDS[LEVELS[i].world].name} ${i%4+1}`;
const musicBtn=()=>btn('music',musicOn?'Musik an':'Musik aus');
const SCREENS={
  home:()=>face('tilt','Zora')+`<h2>Zora hat Hunger!</h2>`+pick('pace','Schwierigkeit',PACES,pace)
    +`<div class="row">${btn('levels','Spaziergang','go')}${btn('endless','Endlos')}${musicBtn()}</div>`,
  levels:()=>`<h2>Zoras großer Spaziergang</h2><div id="worlds">${Object.keys(WORLDS).map(w=>`<b>${WORLDS[w].name}</b>`+LEVELS.map((l,i)=>l.world!=w?'':
    `<button class="${w}" data-act="level:${i}" ${unlocked(i)?'':'disabled'} aria-label="${levelName(i)}, ${unlocked(i)?(paws[i]||0)+' von 3 Pfoten':'noch gesperrt'}">${i%4+1}<span>${pawRow(paws[i]||0)}</span></button>`).join('')).join('')}</div>${btn('home','Zurück')}`,
  intro:()=>{const[a,b]=limits(L());return `<h2>${levelName(level)}</h2><p>${goalText(L())}</p><p>${L().tip}</p>
    <div class="goals"><span>${pawRow(3)}<br>bis ${a} s</span><span>${pawRow(2)}<br>bis ${b} s</span></div><div class="row">${btn('go','Los geht’s','go')}${btn('levels','Zurück')}</div>`},
  endless:()=>`<h2>Endlos</h2><p>${BODY.dataset.keys?'Steuere mit den Pfeiltasten oder wische übers Feld.':'Steuere mit den Pfeiltasten oder WASD. Leertaste macht Pause.'}</p>`
    +pick('world','Karte',WORLDS,world)+pick('pace','Schwierigkeit',PACES,pace)+`<div class="row">${btn('go','Los geht’s','go')}${btn('home','Zurück')}</div>`,
  pause:()=>`<h2>Sitz, Zora!</h2><p>Kurze Pause.</p><div class="row">${btn('go','Weiter','go')}${btn(level<0?'home':'levels','Aufhören')}${musicBtn()}</div>`,
  lost:o=>face('teeth','Zora zeigt die Zähne')+`<h2>Autsch!</h2><p>${o.why}</p><div class="row">${btn('again','Nochmal','go')}${btn('levels','Levels')}</div>`,
  won:o=>face('flower','Zora mit Löwenzahn')+`<h2>${level==LEVELS.length-1?'Spaziergang geschafft!':'Brav, Zora!'}</h2><div class="paws" role="img" aria-label="${o.p} von 3 Pfoten">${pawRow(o.p)}</div>
    <p>Geschafft in ${o.s} Sekunden.</p><div class="row">${level<LEVELS.length-1?btn('next','Weiter','go'):btn('levels','Levels','go')}${btn('again','Nochmal')}</div>`,
  endlessOver:o=>face(o.won?'flower':'teeth','Zora')+`<h2>${o.title}</h2><p>${o.why?o.why+' ':''}${score==1?'1 Leckerli':score+' Leckerlis'} gefressen.</p><div class="row">${btn('again','Nochmal','go')}${btn('endless','Karte')}${btn('home','Menü')}</div>`,
};
function show(name,o){
  screen=name;$('panel').innerHTML=SCREENS[name](o);$('panel').hidden=false;
  $('panel').querySelector('.go')?.focus({preventScroll:true});
}
function hud(){
  const adv=level>=0;
  $('lab1').textContent=adv?goalLabel[L().goal]:'Leckerlis';$('score').textContent=adv?done+'/'+L().n:score;
  $('lab2').textContent=adv?'':'Rekord';$('best').textContent=adv?Math.floor(clock/1000)+' s':best;
}
function play(){
  audio();state='play';$('panel').hidden=true;$('pse').disabled=false;document.activeElement?.blur?.();
}
function pause(){if(state=='play'){state='pause';$('pse').disabled=true;show('pause')}}
function act(a){
  audio();
  const[name,arg]=a.split(':');
  const menu=(s)=>{state='menu';show(s)};
  ({
    home(){setup(-1,world);menu('home')},
    levels(){state='menu';show('levels')},
    endless(){setup(-1,world);menu('endless')},
    level(){if(unlocked(+arg)){setup(+arg,LEVELS[arg].world);menu('intro')}},
    next(){setup(level+1,LEVELS[level+1].world);menu('intro')},
    again(){setup(level,world);play()},
    go(){play()},
    pace(){pace=arg;save('zora-stufe',arg);if(level<0)setup(-1,world);show(screen)},
    world(){save('zora-karte',arg);setup(-1,arg);show(screen)},
    music(){musicOn=!musicOn;save('zora-musik',musicOn?'an':'aus');show(screen)},
  })[name]();
  syncMusic();
}

// ---------- sound
let ac,music,bites=null,chewing=null;
function audio(){
  if(!sound)return;
  try{ac??=new (window.AudioContext||webkitAudioContext)();if(ac.state!='running')ac.resume()}catch{}
}
function syncMusic(){
  if(!ac)return;
  music??=createMusic(ac,ac.destination);
  music.setWorld(world);
  sound&&musicOn&&!document.hidden?music.start():music.stop();
}
function tone(a,b,d,v,at=0){
  if(!sound||!ac)return;
  const t=ac.currentTime+at,o=ac.createOscillator(),n=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
  n.gain.setValueAtTime(.001,t);n.gain.exponentialRampToValueAtTime(v,t+.015);n.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(n).connect(ac.destination);o.start(t);o.stop(t+d);
}
const thud=()=>tone(210,70,.35,.13),plop=()=>tone(260,520,.09,.07);
const jingle=()=>[392,494,587,784].forEach((f,i)=>tone(f,f*1.002,.32,.06,i*.13));
function playSamples(d,rate){
  const b=ac.createBuffer(1,d.length,rate),s=ac.createBufferSource();
  b.getChannelData(0).set(d);s.buffer=b;s.connect(ac.destination);s.start();return s;
}
function splash(){
  if(!sound||!ac)return;
  const r=ac.sampleRate,d=new Float32Array(r*.35|0);let lp=0;
  for(let i=0;i<d.length;i++){const u=i/d.length;lp+=(Math.random()*2-1-lp)*(.35-.28*u);d[i]=lp*.16*Math.min(1,u*20)*(1-u)**2}
  playSamples(d,r);
}
// Chewing: a few irregular bites, each a cluster of tiny crackles over a soft, dull jaw sound.
function chewSamples(rate){
  const d=new Float32Array(rate*.8|0);let at=.01;
  for(let b=0;b<4;b++){
    const force=(1-b*.15)*(.85+Math.random()*.3);
    for(let k=0,n=9+Math.random()*5|0;k<n;k++){
      const i0=(at+Math.pow(Math.random(),1.4)*.085)*rate|0,tau=rate*(.0015+Math.random()*.004),amp=force*(.25+Math.random()*.75);
      const smooth=.25+Math.random()*.35;let lp=0;
      for(let i=0,m=tau*6|0;i<m&&i0+i<d.length;i++){lp+=(Math.random()*2-1-lp)*smooth;d[i0+i]+=lp*amp*Math.exp(-i/tau)}
    }
    let lp=0;const i0=at*rate|0,m=rate*.09|0;
    for(let i=0;i<m&&i0+i<d.length;i++){lp+=(Math.random()*2-1-lp)*.05;d[i0+i]+=lp*force*.4*Math.sin(Math.PI*i/m)}
    at+=.15+Math.random()*.045;
  }
  let max=0;for(const v of d)max=Math.max(max,Math.abs(v));
  return d.map(v=>v/max*.09);
}
function crunch(){
  if(!sound||!ac)return;
  bites??=[0,1,2,3].map(()=>chewSamples(ac.sampleRate));
  try{chewing?.stop()}catch{}
  chewing=playSamples(pickOf(bites),ac.sampleRate);
}

// ---------- input
const KEYS={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
function turn(x,y){
  if(state!='play')return;
  const l=queue[queue.length-1]||dir;
  if(queue.length<3&&(l.x?y:x))queue.push({x,y});
}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(KEYS[e.code]&&state=='play'){e.preventDefault();turn(...KEYS[e.code])}
  else if(e.code=='Space'&&state=='play'){e.preventDefault();if(!e.repeat)pause()}
  else if((e.code=='Space'||e.code=='Enter')&&state!='play'&&!e.target.closest?.('button')){
    e.preventDefault();if(!e.repeat)$('panel').querySelector('.go')?.click();
  }
});
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act)});
$('pse').onclick=pause;
const markSound=()=>{$('snd').textContent=sound?'Ton an':'Ton aus';$('snd').setAttribute('aria-pressed',sound)};
$('snd').onclick=()=>{sound=!sound;save('zora-ton',sound?'an':'aus');audio();syncMusic();markSound();$('snd').blur()};
// Keypad: reacts on touch down, and the thumb may slide from key to key without lifting.
// A touch anywhere on the case counts for the nearest key, so the thumb need not hit exactly.
const held=new Map();
function nearest(x,y){
  let best,min=1/0;
  for(const k of document.querySelectorAll('.key')){
    const r=k.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
    if(d<min){min=d;best=k}
  }
  return best;
}
function press(id,key){
  if(held.get(id)==key)return;
  held.get(id)?.classList.remove('on');held.set(id,key);
  if(key){key.classList.add('on');turn(...KEYS[key.dataset.key])}
}
const release=e=>{held.get(e.pointerId)?.classList.remove('on');held.delete(e.pointerId)};
$('keys').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();press(e.pointerId,nearest(e.clientX,e.clientY))});
addEventListener('pointermove',e=>{
  if(!held.has(e.pointerId))return;
  const k=document.elementFromPoint(e.clientX,e.clientY)?.closest('.key');if(k)press(e.pointerId,k);
});
for(const n of['pointerup','pointercancel'])addEventListener(n,release);
$('keys').addEventListener('click',e=>{const k=e.detail==0&&e.target.closest('.key');if(k)turn(...KEYS[k.dataset.key])}); // assistive tech
let p0=null;
addEventListener('pointerdown',e=>{p0={x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{
  if(!p0)return;const x=e.clientX-p0.x,y=e.clientY-p0.y;
  if(Math.max(Math.abs(x),Math.abs(y))<24)return;
  Math.abs(x)>Math.abs(y)?turn(Math.sign(x),0):turn(0,Math.sign(y));p0={x:e.clientX,y:e.clientY};
});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>p0=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(ac)audio();syncMusic()});

const pad=(...k)=>{const c=getComputedStyle(BODY);return k.reduce((n,p)=>n+parseFloat(c['padding'+p]),0)};
function resize(){
  const d=document.documentElement;
  const W=d.clientWidth-pad('Left','Right'),H=d.clientHeight-pad('Top','Bottom')-document.querySelector('header').offsetHeight-12;
  // keypad: below the board in portrait, beside it on a phone held sideways, none with a real keyboard
  const side=d.clientWidth>d.clientHeight,keys=matchMedia('(pointer:coarse)').matches||!side&&d.clientWidth<=680;
  if(keys)BODY.dataset.keys=side?'side':'below';else delete BODY.dataset.keys;
  size=Math.floor(Math.min(keys?side?W-320:W+16:W,keys&&!side?H-162:H,760)); // portrait: the board may use most of the side margin
  BODY.style.setProperty('--pad',Math.min(side?size:H-size-12,side?260:250)+'px');
  BODY.style.setProperty('--padw',Math.min(230,(W-size)/2-12)+'px');
  dpr=Math.min(devicePixelRatio||1,3);BODY.style.setProperty('--w',size+'px');cv.width=cv.height=size*dpr;C=size/N;
}
addEventListener('resize',resize);

// ---------- drawing
const at=p=>[(p.x+.5)*C,(p.y+.5)*C],mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
// longest side k cells, centred on x,y
function sprite(c,name,x,y,k,mirror){
  const i=PIC[name],f=k*C/Math.max(i.naturalWidth,i.naturalHeight),w=i.naturalWidth*f,h=i.naturalHeight*f;
  c.save();c.translate(x,y);if(mirror)c.scale(-1,1);c.drawImage(i,-w/2,-h/2,w,h);c.restore();return h;
}
function shorePath(c,shift=0){
  c.beginPath();c.moveTo(-C,-C);c.lineTo(-C,(shore(-1)+shift)*C);
  for(let u=-1;u<=N+1;u+=.25)c.lineTo(u*C,(shore(u)+shift)*C);
  c.lineTo(size+C,-C);c.closePath();
}
// the board only changes with a new game or size, so it is painted once
function paintGround(){
  ground=document.createElement('canvas');ground.width=ground.height=cv.width;
  const c=ground.getContext('2d');c.scale(dpr,dpr);
  c.drawImage(PIC['ground-'+world],0,0,size,size);
  if(WORLDS[world].sea){
    c.fillStyle='rgba(150,112,60,.28)';shorePath(c,.42);c.fill();
    const w=c.createLinearGradient(0,0,0,5*C);w.addColorStop(0,'#2f8fb0');w.addColorStop(1,'#7fcfd2');
    c.fillStyle=w;shorePath(c);c.fill();
    c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=C*.12;shorePath(c);c.stroke();
  }
  c.fillStyle='rgba(255,255,255,.075)';
  for(let y=0;y<N;y++)for(let x=y%2;x<N;x+=2)c.fillRect(x*C,y*C,C,C);
  for(const t of things){
    const[x,y]=at(t);
    c.fillStyle='rgba(20,30,16,.26)';c.beginPath();c.ellipse(x+C*.06,y+C*.4,C*.5,C*.17,0,0,7);c.fill();
    sprite(c,t.kind,x,y-C*.12,1.28*t.s);
  }
}
function drawItem(p,now,k){
  const[x,y]=at(p),bob=Math.sin(now/260+p.x)*C*.05;
  g.fillStyle=isSea(p.x,p.y)?'rgba(255,255,255,.4)':'rgba(20,30,16,.2)';
  g.beginPath();g.ellipse(x,y+C*.42,C*.38,C*.1,0,0,7);g.fill();
  sprite(g,p.kind||'ball',x,y+bob,k);
}
function drawBonus(now){
  const[x,y]=at(bonus),left=Math.max(0,(bonus.at-clock)/(bonus.at-bonus.born));
  g.fillStyle='rgba(255,246,205,.55)';g.beginPath();g.arc(x,y,C*.86,0,7);g.fill();
  g.strokeStyle='#d6452f';g.lineWidth=C*.1;g.lineCap='round';g.beginPath();g.arc(x,y,C*.86,-Math.PI/2,-Math.PI/2+left*Math.PI*2);g.stroke();
  drawItem(bonus,now,1.25);
}
function drawSquirrel(){
  const q=squirrel,u=Math.min(1,(clock-q.from)/220),[x,y]=at(mix({x:q.ox,y:q.oy},q,u));
  g.fillStyle='rgba(20,30,16,.22)';g.beginPath();g.ellipse(x,y+C*.42,C*.4,C*.11,0,0,7);g.fill();
  sprite(g,'squirrel',x,y-C*.1-Math.sin(u*Math.PI)*C*.25,1.35,!q.right);
}
// dir: which way the nose points in the photo
const FACES={norm:{w:2.5,dir:-1},lick:{w:2.35,dir:1},teeth:{w:2.2,dir:1}};
function drawSnake(t,now){
  const pts=[mix(snake[1],snake[0],t),...snake.slice(1),mix(oldTail,snake[snake.length-1],t)];
  const P=pts.map(at),n=P.length,S=[];
  // sample the path densely, so fur and tail taper follow every curve
  for(let i=0;i<n-1;i++){const[a,b]=P[i],[c,d]=P[i+1],l=Math.hypot(c-a,d-b),k=Math.max(1,Math.ceil(l/(C*.12)));
    for(let j=0;j<k;j++)S.push([a+(c-a)*j/k,b+(d-b)*j/k])}
  S.push(P[n-1]);
  // round the corners
  for(let k=0;k<5;k++){const o=S.map(p=>p.slice());
    for(let i=2;i<S.length-2;i++)for(const d of[0,1])S[i][d]=(o[i-2][d]+o[i-1][d]+o[i][d]+o[i+1][d]+o[i+2][d])/5}
  const m=S.length,tail=Math.min(m-1,Math.round(1.9/.12));
  const R=i=>{const q=m-1-i;if(q>=tail)return C*.36;const u=q/tail;return C*(.1+.26*Math.pow(u,.55)+.1*Math.sin(u*Math.PI))};
  const layer=(col,k,dy)=>{g.fillStyle=col;for(let i=m-1;i>=0;i--){g.beginPath();g.arc(S[i][0],S[i][1]+dy,Math.max(1,R(i)*k),0,7);g.fill()}};
  layer('rgba(20,30,16,.05)',1,C*.12);
  // shaggy edge
  g.strokeStyle='#17171a';g.lineWidth=Math.max(1,C*.09);g.lineCap='round';g.beginPath();
  for(let i=2;i<m;i++){const[ax,ay]=S[i-1],[bx,by]=S[i],a=Math.atan2(by-ay,bx-ax),f=m-1-i,r=R(i),len=C*(f<tail?.2:.07);
    for(const s of[-1,1]){const q=a+s*(.38+.22*Math.sin((m-i)*2.3)),x=bx+Math.cos(a+s*1.57)*r*.8,y=by+Math.sin(a+s*1.57)*r*.8;
      g.moveTo(x,y);g.lineTo(x+Math.cos(q)*(len+r*.2),y+Math.sin(q)*(len+r*.2))}}
  g.stroke();
  layer('#17171a',1,0);layer('#26262b',.66,-C*.03);layer('#3a3a42',.24,-C*.1);
  const[hx,hy]=P[0];
  if(WORLDS[world].sea){
    // swimming: water washes over the body, rings spread around the head
    g.save();shorePath(g);g.clip();g.fillStyle='rgba(96,186,200,.62)';
    for(const[x,y]of S){g.beginPath();g.arc(x,y+C*.1,C*.3,0,7);g.fill()}
    if(wet)for(const k of[0,.5]){const u=(now/1100+k)%1;g.globalAlpha=(1-u)*.7;g.strokeStyle='#fff';g.lineWidth=C*.07;g.beginPath();g.ellipse(hx,hy+C*.45,C*(.8+u*.9),C*(.35+u*.45),0,0,7);g.stroke()}
    g.restore();
  }
  // head: always upright, mirrored to look where it runs
  const kind=state=='over'&&screen!='won'&&!$('panel').hidden&&screen!='endlessOver'?'teeth':clock<lick?'lick':'norm';
  const f=FACES[kind],i=PIC['face-'+kind],w=C*f.w*(1+chew*.16),h=w*i.naturalHeight/i.naturalWidth;
  const mirror=flip!=(f.dir>0),tilt=dir.y*.12*(flip?1:-1)+(state=='play'?Math.sin(now/130)*.035:0);
  g.save();g.translate(hx,hy);g.scale(mirror?-1:1,1);g.rotate(mirror?-tilt:tilt);
  g.shadowColor='rgba(251,246,230,.75)';g.shadowBlur=C*.16*dpr;g.drawImage(i,-w/2,-h*.52,w,h);g.restore();
}
function pop(p,s){pops.push({x:p.x,y:p.y,t:0,s})}
function draw(now,dt){
  g.setTransform(dpr,0,0,dpr,0,0);
  if(!ground||ground.width!=cv.width)paintGround();
  g.drawImage(ground,0,0,size,size);
  if(WORLDS[world].sea){
    g.save();shorePath(g);g.clip();g.strokeStyle='rgba(255,255,255,.38)';g.lineWidth=C*.07;
    for(const k of[0,.5]){const u=(now/5200+k)%1;g.globalAlpha=Math.sin(u*Math.PI);shorePath(g,-2.4+u*2.4);g.stroke()}
    g.restore();
  }
  if(food)drawItem(food,now,1.08);
  if(bonus?.kind)drawBonus(now);
  if(ball?.x!=null)drawItem(ball,now,.85);
  if(squirrel?.mode=='hunt')drawSquirrel();
  const t=state=='over'?1:Math.min(1,acc/delay());
  if(zooming()&&state=='play'){ // speed lines
    const[x,y]=at(mix(snake[1],snake[0],t));g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=C*.08;g.lineCap='round';g.beginPath();
    for(const o of[-.7,-.2,.35]){const l=1.5+.4*Math.sin(now/60+o*9);g.moveTo(x-dir.x*C*1.5+dir.y*o*C,y-dir.y*C*1.5+dir.x*o*C);g.lineTo(x-dir.x*C*(1.5+l)+dir.y*o*C,y-dir.y*C*(1.5+l)+dir.x*o*C)}
    g.stroke();
  }
  drawSnake(t,now);
  g.textAlign='center';g.font=`800 ${C*.75}px ui-rounded,"SF Pro Rounded",system-ui,sans-serif`;g.lineJoin='round';
  pops=pops.filter(p=>(p.t+=dt/900)<1);
  for(const p of pops){
    const x=Math.min(size-C*2.4,Math.max(C*2.4,(p.x+.5)*C)),y=Math.max(C,(p.y-.8-p.t)*C);
    g.globalAlpha=1-p.t*p.t;g.lineWidth=C*.2;g.strokeStyle='#fbf6e6';g.strokeText(p.s,x,y);g.fillStyle='#d6452f';g.fillText(p.s,x,y);
  }
  g.globalAlpha=1;
}
let last=0;
function frame(now){
  const dt=Math.min(100,now-last);last=now;chew=Math.max(0,chew-dt/220);
  if(state=='play')update(dt);
  draw(now,dt);requestAnimationFrame(frame);
}
markSound();setup(-1,world);resize();show('home');
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
Promise.all(Object.values(PIC).map(i=>i.decode().catch(()=>{}))).then(()=>requestAnimationFrame(t=>{last=t;frame(t)}));
