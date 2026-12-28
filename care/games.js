import {MathUtils,Vector2} from '../vendor/three.core.min.js';

const clamp=MathUtils.clamp;
const items=[['A','B','C'],['apple','orange','pear'],['ball']];
const names=['Blocks','Mini market','Ball pit'];
const instructions=['Tap a block or drag it to the dotted square. Stack all three!','Tap each fruit or drag it into the basket.','Flick the ball into the bucket, or tap to throw. Land three!'];
const image=name=>'care/'+name+'.webp';
const button=(parent,cls,tag='div')=>{
 const el=document.createElement(tag);
 el.className=cls;parent.append(el);return el;
};
function sprite(el,url){
 const img=new Image();img.alt='';img.draggable=false;img.src=url;el.append(img);return img;
}
function place(el,point){
 el.style.left=point.x+'%';el.style.top=point.y+'%';
}
function point(x,y){return new Vector2(x,y)}
function tween(duration,move,signal){
 return new Promise(resolve=>{
  const start=performance.now();
  function run(time){
   if(signal.aborted)return resolve(false);
   const t=duration?clamp((time-start)/duration,0,1):1;
   move(t);
   if(t<1)requestAnimationFrame(run);else resolve(true);
  }
  run(start);
 });
}

export function phone(section,motion,celebrate,awards){
 const desk=section.querySelector('.play-desk'),demo=section.querySelector('.care-demo');
 const photo=section.querySelector('.care-photo'),photos=[...photo.querySelectorAll('img')];
 const modes=[...section.querySelectorAll('.view-switch button')];
 const games=[...section.querySelectorAll('.care-options button')];
 const note=section.querySelector('.activity-note'),complete=section.querySelector('.play-complete');
 const next=complete.querySelector('.next-toys'),replay=complete.querySelector('.replay-toys');
 const captions=[
  'Our team helps children match colours and take turns building a tower.',
  'Children take turns as shopkeeper and customer, naming fruit and counting items together.',
  'With a team member beside the ball pit, children practise catching and passing a ball.'
 ];
 let kids=false,room=0,abort,shown=false,finished=false;
 const progress=[[],[],[]];
 function syncLabels(){
  games.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===room));
   b.setAttribute('aria-controls',kids?'care-games':'activity-view');
   b.classList.toggle('earned',kids&&awards.has(i));
   b.setAttribute('aria-label',names[i]+(kids&&awards.has(i)?', star earned':''));
  });
 }
 function select(forKids,index){
  abort?.abort();abort=new AbortController();
  kids=forKids;room=index;
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(kids))));
  photo.hidden=kids;desk.hidden=!kids;complete.hidden=true;
  desk.replaceChildren();finished=false;
  photos.forEach((img,k)=>img.hidden=k!==room);
  games[0].parentNode.setAttribute('aria-label',kids?'Choose a game':'Explore example activities');
  syncLabels();
  if(!kids){
   note.textContent=captions[room];
   if(motion())photos[room].animate([{opacity:.45},{opacity:1}],{duration:240});
   return;
  }
  desk.dataset.room=room;
  window.fzTrack?.('care_activity_start',{
   section_name:'supervised',
   activity:names[room],
   activity_index:room+1,
   already_completed:awards.has(room)
  });
  note.textContent=instructions[room];
  start(abort.signal);
 }
 function end(won){
  finished=true;
  awards.add(room);syncLabels();
  if(won){
   window.fzTrack?.('care_activity_complete',{
    section_name:'supervised',
    activity:names[room],
    activity_index:room+1,
    total_stars:awards.size
   });
  }
  const win=button(desk,'toy-win');
  const star=sprite(win,image('star'));
  complete.hidden=false;
  next.textContent=awards.size===3?'See the cake':'Next game';
  note.textContent=['Tower built!','Basket full!','Three baskets!'][room]+' '+(awards.size===3?'All three stars are on the birthday cake!':'You earned a star for the birthday cake!');
  if(won){
   if(motion())star.animate([{transform:'scale(.1) rotate(-40deg)'},{transform:'scale(1.16) rotate(9deg)',offset:.67},{transform:'none'}],{duration:540});
   celebrate(star,true);
   if(desk.contains(document.activeElement)||document.activeElement===document.body)replay.focus({preventScroll:true});
  }
 }
 function start(signal){
  const count=button(desk,'toy-count');
  const done=progress[room],pending=[];
  const goal=button(desk,'toy-goal'),target=point(76,76);
  const ratio=()=>desk.clientHeight/desk.clientWidth;
  let rim,shadow,busy=false,drag=null,scene,clock=0,frame=0,previous=0;
  if(room===0){goal.textContent='+';goal.setAttribute('aria-hidden','true')}
  else {
   rim=button(desk,'basket-rim');
   for(const node of [goal,rim])sprite(node,image(room===1?'basket':'tub'));
   if(room===2){
    shadow=button(desk,'ball-shadow');place(shadow,point(50,93));
    target.set(56,39);
   }else target.set(78,76);
  }
  function setTarget(){
   if(room===0)target.y=76-25*done.length;
   place(goal,target);if(rim)place(rim,target);
   if(!room)goal.hidden=done.length===3;
   count.textContent=done.length+' / 3';
  }
  setTarget();
  function drift(t){
   frame=0;
   if(signal.aborted||!shown||finished||!motion()||document.hidden){previous=0;return}
   if(!busy){
    if(previous)clock+=Math.min(45,t-previous);
    target.x=53+24*Math.sin(clock/1280);
    place(goal,target);place(rim,target);
   }
   previous=t;frame=requestAnimationFrame(drift);
  }
  function wake(){if(!frame&&room===2&&!signal.aborted)frame=requestAnimationFrame(drift)}
  desk.addEventListener('gamevisible',wake,{signal});
  document.addEventListener('visibilitychange',wake,{signal});
  wake();
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);scene?.dispose()});
  function landing(k){
   if(room===0)return point(76,76-k*25);
   if(room===1)return point(78+[-9,9,0][k]*ratio(),[64,63,55][k]);
   return target.clone().add(point(0,-5));
  }
  const toys=items[room].map((name,i)=>{
   const home=room===2?point(50,78):point([14,33,52][i],76);
   const el=button(desk,'desk-toy','button');
   el.type='button';
   el.setAttribute('aria-label',room===0?'Stack block '+name:room===1?'Add '+name+' to basket':'Throw ball');
   const img=sprite(el,room?image(name):'assets/toybox/block-'+i+'.webp');
   const toy={el,img,home,pos:home.clone(),i,turn:0,lift:0};
   const k=done.indexOf(i);
   if(room!==2&&k!==-1){toy.pos=landing(k);el.disabled=true}
   if(room===2&&done.length===3){el.hidden=true;shadow.hidden=true}
   function enqueue(){
    if(finished||el.disabled||pending.includes(toy)||toy.animating||room===2)return;
    pending.push(toy);el.classList.add('waiting');
   }
   place(el,toy.pos);
   function move(e){
    if(!drag||drag.id!==e.pointerId||drag.toy!==toy)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    toy.pos.set(clamp(home.x+100*dx/desk.clientWidth,6,94),clamp(home.y+100*dy/desk.clientHeight,10,88));
    toy.turn=clamp(dx/180,-.35,.35);toy.lift=1;draw(toy);
   }
   el.onpointerdown=e=>{
    if(drag||finished||e.button!==0)return;
    if(busy){enqueue();return}
    el.setPointerCapture(e.pointerId);
    drag={toy,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    el.classList.add('picked');
   };
   el.onpointermove=move;
   el.onpointerup=e=>{
    if(drag?.id!==e.pointerId||drag.toy!==toy)return;
    move(e);
    const tap=!drag.moved;drag=null;
    const near=Math.abs(toy.pos.x-target.x)<(room?23:19);
    const success=tap||(room===2?toy.pos.y<68&&(near||Math.abs(toy.pos.x-50)<13):near);
    throwToy(toy,success);
   };
   el.onlostpointercapture=el.onpointercancel=e=>{
    if(drag?.id!==e.pointerId||drag.toy!==toy)return;
    drag=null;throwToy(toy,false);
   };
   el.onclick=e=>{
    if(e.detail!==0||drag||finished)return;
    if(busy)enqueue();else throwToy(toy,true);
   };
   return toy;
  });
  function draw(toy){
   place(toy.el,toy.pos);
   toy.img.style.transform='rotate('+toy.turn+'rad) scale('+(1+toy.lift*.08)+')';
   scene?.draw();
  }
  if(!room){
   import('./cubes.js').then(({createBlocks})=>{
    if(!signal.aborted)scene=createBlocks(desk,toys);
   }).catch(()=>{}); // Image buttons also work without WebGL.
  }
  if(done.length===3)end(false);
  async function throwToy(toy,success){
   busy=true;toy.animating=true;toy.el.classList.remove('waiting');
   const {el,home,pos,i}=toy;
   const from=pos.clone(),to=success?landing(done.length):home;
   const peak=Math.min(room===2?32:24,Math.min(from.y,to.y)-9);
   const turn=toy.turn;
   el.classList.add('picked');
   const landed=await tween(motion()?(success?460:285):0,t=>{
    pos.lerpVectors(from,to,t);
    pos.y-=Math.max(0,peak)*4*t*(1-t);
    toy.turn=turn*(1-t)+(room===2?Math.PI*2*t:.48*Math.sin(t*Math.PI*2)*(1-t));
    toy.lift=Math.sin(t*Math.PI);
    draw(toy);
   },signal);
   if(!landed)return;
   el.classList.remove('picked');
   if(success){
    done.push(i);
    if(room!==2)el.disabled=true;
    if(room!==0&&motion())for(const layer of [goal,rim])layer.animate([{scale:1},{scale:'1.07 .91'},{scale:1}],{duration:240});
    if(room===2){
     el.style.opacity='0';
     if(!await tween(motion()?95:0,()=>{},signal))return;
     el.style.opacity='1';shadow.hidden=done.length===3;
     pos.copy(home);toy.turn=0;draw(toy);el.hidden=done.length===3;
    }else if(motion()){
     if(!await tween(160,t=>{pos.y=to.y-3*Math.sin(t*Math.PI);draw(toy)},signal))return;
    }
    setTarget();
    if(done.length===3){end(true);return}
    note.textContent=instructions[room];
   }else note.textContent='Try again, or just tap '+['a block!','a fruit!','the ball!'][room];
   busy=false;toy.animating=false;
   if(pending.length)throwToy(pending.shift(),true);
  }
 }
 new IntersectionObserver(([e])=>{shown=e.isIntersecting;desk.dispatchEvent(new Event('gamevisible'))}).observe(desk);
 modes.forEach((b,i)=>b.onclick=()=>{if(kids!==Boolean(i))select(Boolean(i),room)});
 games.forEach((b,i)=>b.onclick=()=>{if(i!==room)select(kids,i)});
 replay.onclick=()=>{progress[room]=[];select(true,room);desk.querySelector('button').focus({preventScroll:true})};
 next.onclick=()=>{
  if(awards.size===3){document.querySelector('.wish-cake').focus({preventScroll:true});document.querySelector('.wish-scene').scrollIntoView({block:'center',behavior:motion()?'smooth':'instant'});return}
  const i=[1,2].map(n=>(n+room)%3).find(n=>!awards.has(n));
  select(true,i);games[i].focus({preventScroll:true});
 };
 function open(k){
  select(k,room);
  demo.scrollIntoView({block:'center',behavior:motion()?'smooth':'instant'});
  modes[Number(k)].focus({preventScroll:true});
 }
 section.querySelector('.phone-link').onclick=()=>open(true);
 section.querySelector('.care-actions a').onclick=e=>{e.preventDefault();open(false)};
}
