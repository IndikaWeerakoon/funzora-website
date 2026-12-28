import {Runner,Tiger,compactArt} from './world/players.js';
import {stage,scenery} from './world/stage.js';
import {soles} from './world/kavi-track.js';
import {Scene,OrthographicCamera} from './vendor/three.core.min.js';
import {cast,clamp,mix,ramp,marks,stride} from './world/acting.js';
import {painter} from './world/draw.js';

const find=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const journey=find('.journey'),lock=find('.journey-lock'),area=find('.theatre');
const plate=find('#hall'),ctx=plate.getContext('2d'),canvas=find('#friends');
const tiger=new Tiger(find('#cub'),invalidate),boy=new Runner(find('#runner'),invalidate);
const runner=find('#kavi'),guide=find('#guide'),toy=find('#object'),thought=find('.thought'),voice=find('#voice');
const chapters=all('.chapter'),stops=all('.stops button'),bar=find('.trail div'),pause=find('.motion-btn');
const navLinks=all('#navigation a'),details=navLinks.map(l=>find(l.hash));
const mq=matchMedia('(prefers-reduced-motion: reduce)');
const world=new Scene(),camera=new OrthographicCamera(-6,6,7,-1,.01,120);
const sine=Math.sin(.215),cosine=Math.cos(.215);
camera.rotation.x=-.215;
const names=['Pop the balloons','Bounce the balls','Pick an apple and stack the blocks','Blow out the birthday candles','Cheer for the play team','Pop the goodbye balloons'];
const tips=[
 'Tap Kavi to see him jump!',
 'Tap the balls to see them bounce!',
 'Tap the blocks to help Kavi stack them.',
 'Tap the cake and make a wish!',
 'Tap Kavi to cheer for the team!',
 'Come back and play with us soon!'
];
const labels=['Welcome','Indoor Play','Learn and Grow','Birthday parties','Supervised Play','Visit us'];
const roomNames=['the rainbow entrance','the slide and ball pit','the miniature market','the party room','the play team','the rainbow exit'];
const triggers=[[3.88,3.38,1.96,2.25],[.83,.51,3.51,1.23],[1.4,1.45,2.26,3.08],[1.73,2.46,2.31,2.4],[.97,2.39,2.32,2.6],[3.76,3.35,2.13,2.33]];
const tiles=[],renderable=[];
let lastPlateX=Infinity,lastPlateY=Infinity,lastScale=0;
let paused=mq.matches,chapter=-1,arrived=0,stepHeight=1,progress=0,goal=0,direction=1;
let cycle=0,last=0,show=true,forced=false,now=.9,move=0,atRest=0;
let tAction=-99,tJump=-99,tFly=-99,speakTimer;
let w=0,h=0,dpr=1,unit=0,ox=0,baseline=0,compact=false;
let rig,renderer,hoverX=0,look=0,loaded=false;
let guided=null,freeze=false,walking=false,walkSpeed=0,lastRoom=0,lastDraw=-1;
let cameraLead=0,autoTime=Infinity,slideEntry=true;
const smoothTurn=u=>(1-Math.cos(Math.PI*clamp(u)))/2;
function prepareMotion(){boy.prepareMotion();tiger.prepareMotion()}
function prepareTrip(target,dir){
 boy.prepareTrip(target,dir);tiger.prepareTrip(target,dir);
 if(target===1)loadRoom(2);
}
const isDialog=()=>!!find('dialog[open]');
function invalidate(){
 forced=true;
 if(!cycle&&show&&!document.hidden&&!isDialog())cycle=requestAnimationFrame(tick)
}
function quiet(){
 pause.classList.toggle('paused',paused);
 lock.classList.toggle('paused-scene',paused);
 pause.title=paused?'Play animation':'Pause animation';
 pause.setAttribute('aria-label',pause.title);
 invalidate()
}
pause.addEventListener('click',()=>{
 paused=!paused;freeze=paused;
 window.fzTrack?.('adventure_pause_toggle',{paused});
 if(!paused){prepareMotion();onScroll()}
 quiet()
});
mq.addEventListener('change',()=>{freeze=false;paused=mq.matches;if(!paused)prepareMotion();else releaseNavigation();onScroll();quiet()});
function updateChapter(index){
 if(index===chapter)return;
 const refocus=find('.chapter-list').contains(document.activeElement);
 chapter=index;
 chapters.forEach((item,i)=>item.hidden=i!==index);
 stops.forEach((item,i)=>{
  if(i===index)item.setAttribute('aria-current','step');
  else item.removeAttribute('aria-current')
 });
 if(refocus)chapters[index].querySelector('.journey-actions>*').focus({preventScroll:true});
 area.classList.toggle('intro',index===0);
 area.setAttribute('aria-label','Kavi and Zora the tiger cub at '+roomNames[index]);
 runner.setAttribute('aria-label',index===2?'Help Kavi pick an apple':index===3?'Help Kavi blow out the candles':index===4?'Cheer for the play team':'Make Kavi jump');
 guide.setAttribute('aria-label','Ask Zora the tiger cub for a hint about '+labels[index]);
 toy.setAttribute('aria-label',names[index]);toy.title=names[index];
 find('#scroll-caption').textContent=walking?(index===5?'More below':'Scroll to run'):'Scroll to browse';
 journey.classList.toggle('away',index>0);
 window.fzTrack?.('adventure_chapter_view',{chapter_index:index+1,chapter_name:labels[index]});
 if(index===5)window.fzTrack?.('adventure_complete',{chapter_name:labels[index]});
 tAction=tJump=tFly=-99;autoTime=Infinity;dismiss();
 if(walking&&!paused&&!guided)prepareTrip(index,direction);
}
function dismiss(){
 clearTimeout(speakTimer);guide.classList.remove('talking');
 thought.textContent=chapter===0?'Hi, I’m Zora!':'Tap for a hint';
 voice.textContent=''
}
function speak(message){
 dismiss();thought.textContent=message;voice.textContent=message;
 guide.classList.add('talking');speakTimer=setTimeout(dismiss,3400)
}
function shower(el,count=20){
 if(!paused&&show&&typeof window.confetti==='function')window.confetti(el,count,Math.min(unit*1.73,135))
}
function activate(manual=true){
 if(paused){
  if(manual)speak(['Pop!','Bounce!','Three blocks stacked!','Happy birthday!','Fist bump!','See you soon!'][chapter]);
  return;
 }
 tAction=now;autoTime=Infinity;
 if(chapter===2||chapter===4||chapter===1||chapter===3)tJump=now;
 if(chapter===3||(manual&&chapter!==2))shower(toy,chapter===3?38:18);
 invalidate()
}
guide.addEventListener('click',()=>{window.fzTrack?.('adventure_hint',{chapter_name:labels[chapter]});if(!paused){tiger.load(13,'high');tFly=now;shower(guide,9)}speak(tips[chapter]);invalidate()});
toy.addEventListener('click',()=>{window.fzTrack?.('adventure_action',{action:'toy',chapter_name:labels[chapter],interaction:names[chapter]});activate()});
runner.addEventListener('click',()=>{
 window.fzTrack?.('adventure_action',{action:'kavi',chapter_name:labels[chapter],interaction:names[chapter]});
 if(paused){speak('Hi, I’m Kavi!');return}
 boy.load(9,'high');boy.load(10,'high');tJump=now;if(chapter===2||chapter===4||chapter===3)activate();else shower(runner,12);invalidate()
});
area.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||paused)return;
 const r=area.getBoundingClientRect();
 hoverX=clamp((e.clientX-r.left)/w)-.5;invalidate()
});
area.addEventListener('pointerleave',()=>{hoverX=0;invalidate()});

// Native vertical scrolling stays in charge of the story. A soft plateau
// near each station leaves the scene still long enough for reading.
function onScroll(){
 freeze=false;
 const y=walking?scrollY:0,position=Math.max(0,Math.min(5,y/stepHeight));
 const i=Math.floor(position),t=position-i;
 goal=Math.min(5,i+clamp((t-.082)/.836));
 if(paused)goal=Math.round(position);
 const head=find('.header').offsetHeight+40;
 let section=0,nearest=-Infinity;
 for(let k=1;k<details.length;k++){
  const here=details[k].getBoundingClientRect().top;
  if(here<head&&here>nearest){section=k;nearest=here}
 }
 if(find('#gallery').getBoundingClientRect().top<head&&find('#experiences').getBoundingClientRect().top>=head)section=1;
 for(let k=0;k<navLinks.length;k++){
  const a=navLinks[k];
  if(k===section){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','page')}
  else a.removeAttribute('aria-current')
 }
 invalidate()
}
// The landing page has normal document flow until a visitor opts into the walk.
function setWalking(value){
 walking=value;
 journey.classList.toggle('locked',value);
 find('#scroll-caption').textContent=value?'Scroll to run':'Scroll to browse';
 if(!value){
  if(!paused)prepareMotion();
  boy.reset();tiger.reset();autoTime=Infinity;cameraLead=0;walkSpeed=0;releaseNavigation();progress=goal=arrived=move=0;direction=1;
  tAction=tJump=tFly=-99;updateChapter(0);dismiss();
  bar.style.width='0%';
 }
}
function walkTo(i){
 const next=Math.max(0,Math.min(5,i));
 if(next!==0)preloadRooms(next);
 if(!walking&&next>0){
  setWalking(true);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 }
 const distance=Math.abs(progress-next);
 if(!paused){
  prepareTrip(next,Math.sign(next-progress));
  autoTime=Infinity;
  guided={start:progress,next,elapsed:0,duration:next===1&&progress<.03?3.55:Math.min(3.62,2.11*Math.sqrt(distance))};
 }
 window.scrollTo({top:stepHeight*next,behavior:'instant'});
 onScroll();
 if(paused||distance<.002){
  progress=goal=next;updateChapter(next);
  releaseNavigation();invalidate()
 }
}
all('[data-walk]').forEach(b=>b.addEventListener('click',()=>{
 const next=+b.dataset.walk;
 window.fzTrack?.('adventure_cta_click',{from_chapter:chapter+1,target_chapter:next+1,target_name:labels[next],journey_started:walking});
 walkTo(next)
}));
function releaseNavigation(){guided=null}
for(const event of ['wheel','touchstart','pointerdown'])window.addEventListener(event,releaseNavigation,{passive:true});
const startButton=find('.begin');
function preloadJourney(){
 if(!paused){prepareTrip(1,1);loadRoom(2)}
}
startButton.addEventListener('pointerenter',preloadJourney,{once:true});
startButton.addEventListener('focus',preloadJourney,{once:true});
journey.addEventListener('keydown',e=>{
 if(!walking&&!stops.includes(e.target))return;
 if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
 e.preventDefault();
 const next={ArrowRight:chapter+1,ArrowLeft:chapter-1,Home:0,End:5}[e.key];
 const i=Math.max(0,Math.min(5,next));
 walkTo(i);
 if(stops.includes(e.target))stops[i].focus({preventScroll:true})
});
function skipTo(section){
 setWalking(false);
 const target=find(section);
 const top=target.getBoundingClientRect().top+scrollY-find('.header').offsetHeight;
 window.scrollTo({top,behavior:'instant'});
 target.tabIndex=-1;target.focus({preventScroll:true});
 onScroll()
}
all('.phone-exit, .leave-tour, .journey-actions a, #navigation a, .brand, .footer a[href="#home"]').forEach(a=>{
 a.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  if(a.hash==='#home'){
   event.preventDefault();
   setWalking(false);
   window.scrollTo({top:0,behavior:'instant'});onScroll();
   history.replaceState(null,'',location.pathname+location.search);
  }else if(a.hash&&find(a.hash)){
   event.preventDefault();skipTo(a.hash);
   history.replaceState(null,'',a.hash)
  }
 })
});
function resize(){
 const oldStep=stepHeight,old=scrollY/oldStep;
 w=area.clientWidth;h=area.clientHeight;
 if(!w||!h)return;
 compact=getComputedStyle(area).position==='relative';
 stepHeight=Math.round(Math.max(350,lock.clientHeight*(compact?.779:.826)));
 journey.style.setProperty('--track',stepHeight*5+'px');
 if(walking&&oldStep>1&&old>0&&old<=5.001&&oldStep!==stepHeight)window.scrollTo({top:old*stepHeight,behavior:'instant'});
 dpr=Math.min(2,window.devicePixelRatio||1.2,2048/w,1536/h);
 if(dpr===1)dpr=1.24;
 lastScale=0;
 plate.width=Math.round(w*dpr);plate.height=Math.round(h*dpr);
 ctx.setTransform(plate.width/w,0,0,plate.height/h,0,0);
 ctx.imageSmoothingEnabled=true;
 tiger.resize(w,h,Math.min(dpr,1.5));
 boy.resize(w,h,Math.min(dpr,1.82));
 if(renderer){
  const px=(renderer.gpu||renderer.cached)?dpr:Math.min(dpr,1260/w,1040/h);
  renderer.resize(Math.round(w*px),Math.round(h*px))
 }
 onScroll();
}
function projectX(x){return ox+x*unit}
function projectY(y,z=0){return baseline-(cosine*y-sine*z)*unit}
function shadow(x,y,z,rx,ry,opacity){
 ctx.save();ctx.translate(projectX(x),projectY(y,z));ctx.scale(unit*rx*1.43,unit*ry*1.51);
 const grad=ctx.createRadialGradient(0,0,0,0,0,1);
 grad.addColorStop(0,'rgba(68,24,90,'+opacity+')');grad.addColorStop(1,'rgba(86,23,110,0)');
 ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function hotspot(el,x,y,width,height){
 el.style.left=projectX(x)+'px';el.style.top=(baseline-y*unit)+'px';
 el.style.width=unit*width+'px';el.style.height=unit*height+'px'
}
function paint(x,dt,{action,leap,fly}){
 cameraLead=mix(cameraLead,paused?0:direction*move*.245,1-Math.exp(-dt*6));
 if(progress<.446)slideEntry=true;else if(progress>.995)slideEntry=false;
 const approach=slideEntry;
 const kick=chapter===1||chapter===4?Math.sin(Math.PI*clamp((action-.28)/.48)):0;
 const shot=stage({w,h,x,progress,compact,move,look,lead:cameraLead,forward:approach,fly,leap,action,chapter,kick});
 const {kavi:k,zora:z}=shot;
 unit=shot.unit;ox=shot.ox;baseline=shot.base*unit;
 const timing={dt,move,chapter,still:paused,dir:direction,walkSpeed};
 const boyFrame=boy.frame({...timing,sit:k.sit,reach:k.reach,leap:(chapter>=2&&chapter<=4)?1:leap});
 const tigerFrame=tiger.frame({...timing,jump:clamp((z.hop+.036)*1.46-.053)});
 const palm=soles[boyFrame];
 const hand={x:x+k.h*palm[4]/1000,y:(shot.base-k.y+k.h*palm[5]/1000)/cosine,z:0};
 const state=rig.update({x,t:paused?.92:now,chapter,action,shot,hand});
 if(Math.abs(lastPlateX-ox)>.09||Math.abs(lastPlateY-baseline)>.09||lastScale!==unit||forced||move>.001||action<1||now-tAction<1.85||Math.abs(look-hoverX)>.001){
   lastPlateX=ox;lastPlateY=baseline;lastScale=unit;
   scenery(ctx,shot,tiles,unit,w,h);
   for(const a of state.shadowList)shadow(...a);
 }
 camera.left=-ox/unit;camera.right=(w-ox)/unit;camera.top=baseline/unit;camera.bottom=(baseline-h)/unit;
 camera.position.set(0,sine*32,cosine*32);camera.updateProjectionMatrix();
 const propsActive=chapter===0||chapter===5||chapter===3||chapter===4||action<1||now-tAction<1.79;
 if(forced||paused||move>.001||lastRoom!==chapter||Math.abs(hoverX-look)>.001||propsActive&&now-lastDraw>1/32){
   renderer.draw();lastDraw=now;lastRoom=chapter
 }
 const cubDrawn=tiger.draw(tigerFrame,z.x*unit,z.y*unit,z.h*unit,unit,z.hop,paused);
 const drawn=boy.draw(boyFrame,k.x*unit,k.y*unit,k.h*unit,unit,k.hop,paused,k.sit);
 area.classList.toggle('in-play',progress>.824&&progress<3.58);
 const place=(el,pose,width)=>{
   el.style.left=pose.x*unit+'px';
   el.style.top=(pose.y-pose.h*.435)*unit+'px';
   el.style.width=pose.h*width*unit+'px';el.style.height=pose.h*.884*unit+'px'
 };
 place(runner,k,.435);place(guide,z,.578);
 const bubbleX=z.x*unit;
 const pad=guide.classList.contains('talking')?(compact?78:Math.min(124,innerWidth*.075+10)):65;
 const cx=clamp(bubbleX/w)*w;
 thought.style.left='calc(50% + '+(Math.max(pad,Math.min(w-pad,cx))-bubbleX)+'px)';
 const [u,v,a,b]=triggers[chapter];
 const balloons=chapter===0||chapter===5;
 hotspot(toy,stride*chapter+(balloons?shot.bunch:chapter===3?shot.cakeX:u),balloons?(chapter===0?4.76:4.6):chapter===3?shot.cakeY+.89:v,a,b);
 const inRoom=Math.abs(progress-chapter)<.206;
 toy.hidden=!inRoom;
 area.classList.toggle('moving',!inRoom||move>.07);
 if(drawn&&cubDrawn)area.classList.add('ready')
}
function tick(stamp){
 cycle=0;
 if(!show||document.hidden||isDialog()){last=0;return}
 if(paused&&freeze&&loaded&&lastScale)return;
 const idle=!guided&&Math.abs(goal-progress)<.001&&now-Math.max(tAction,tJump,tFly)>1.8&&Math.abs(look-hoverX)<.005;
 if(!forced&&!paused&&stamp-last<(idle?(renderer?.gpu?26:32):12)){cycle=requestAnimationFrame(tick);return}
 const lag=last?Math.min(.28,Math.max(.001,(stamp-last)/1000)):.016;
 const dt=Math.min(.15,lag);
 last=stamp;
 if(!paused)now+=lag;
 const diff=goal-progress,remaining=Math.abs(diff);
 const old=progress;
 if(paused){
   progress=Math.round(goal);releaseNavigation()
 }else if(guided){
   guided.elapsed+=lag;
   const u=clamp(guided.elapsed/Math.max(.12,guided.duration));
   // The ascent takes shorter strides. Accelerate into the curved chute.
   const throughSlide=guided.start<.03&&guided.next===1;
   const v=throughSlide?(u<.45?.51*smoothTurn(u/.58)/smoothTurn(.45/.58):
    u<.736?.51+.22*((u-.45)/.286):
    .73+.27*smoothTurn((u-.736)/.264)):smoothTurn(u);
   progress=mix(guided.start,guided.next,v);
   if(u===1)releaseNavigation()
 }else if(remaining<.001)progress=goal;
 else{
   const velocity=Math.max(.992,remaining*2.65);
   progress+=Math.sign(diff)*Math.min(velocity*dt,remaining*(1-Math.exp(-14*dt)))
 }
 walkSpeed=Math.abs(progress-old)*stride/dt;
 const segment=Math.min(4,Math.floor(progress)),x=mix(marks[segment],marks[segment+1],progress-segment);
 if(Math.abs(progress-old)>.00016){direction=progress<old?-1:1;atRest=0}else atRest+=dt;
 if(paused||atRest>.335)direction=1;
 move=paused?0:mix(move,clamp(Math.abs(progress-old)/dt*3.1),1-Math.exp(-16*dt));
 look=paused?0:mix(look,hoverX,1-Math.exp(-dt*5));

 const index=Math.round(progress);
 updateChapter(index);
 bar.style.width=progress*20+'%';
 if(Math.abs(progress-index)<.019&&arrived!==index){
  arrived=index;
  if(loaded&&!paused&&index>0&&index!==5&&Math.abs(goal-index)<.48){autoTime=now+.246}
 }
 if(now>=autoTime&&!paused&&move<.081)activate(false);
 if(rig&&renderer&&renderable[0]){
  paint(x,dt,{
    action:paused?1:clamp((now-tAction)/1.69),leap:paused?1:clamp((now-tJump)/.935),
    fly:paused?1:clamp((now-tFly)/1.08)
  });
  loaded=true
 }
 forced=false;
 if(!paused)cycle=requestAnimationFrame(tick)
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',resize,{passive:true});
const observe=new IntersectionObserver(entries=>{
 show=entries[0].isIntersecting;
 if(show)invalidate();else{cancelAnimationFrame(cycle);cycle=0;last=0}
});
observe.observe(lock);
document.addEventListener('visibilitychange',invalidate);
const dialogs=new MutationObserver(invalidate);
all('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
resize();progress=paused?Math.round(goal):goal;arrived=Math.round(progress);
updateChapter(arrived);quiet();
function warmInteractions(){
 if(!paused){boy.load(9);boy.load(10);tiger.load(13)}
}
for(const event of ['pointerenter','focus'])runner.addEventListener(event,warmInteractions,{once:true});
function loadRoom(i,priority='low'){
 if(i<0||i>5||tiles[i])return;
 const img=new Image();tiles[i]=img;img.decoding='async';img.fetchPriority=priority;
 img.onload=()=>{renderable[i]=true;lastScale=0;invalidate()};
 img.src=(compactArt?'world/compact/':'world/')+'hall-'+i+'.webp'
}
function preloadRooms(i){
 loadRoom(i,'high');
 for(let a=1;a<=5;a++)loadRoom(a)
}
async function loadWorld(){
 const models=cast(world);
 if(!paused)prepareMotion();
 loadRoom(0,'high');
 loadRoom(1);
 if(!navigator.connection?.saveData)setTimeout(()=>{if(show&&!paused){boy.load(9);boy.load(10);tiger.load(13)}},2000);
 rig=await models;renderer=await painter(canvas,world,camera,rig.layers);
 resize();invalidate()
}
loadWorld().catch(()=>{
 journey.classList.add('basic');
 voice.textContent='Use the stop buttons to explore Funzora.';
 pause.hidden=true
});

