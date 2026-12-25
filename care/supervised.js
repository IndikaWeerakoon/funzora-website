import {catchGame} from "./catch.js";
import {paperPlane} from "./plane.js";
import {phone} from "./games.js";
const section=document.querySelector('#supervised');
const art=section.querySelector('.care-art'),blocks=section.querySelector('.care-blocks');
const pause=document.querySelector('.motion-btn'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const animate=()=>!reduced.matches&&!pause?.classList.contains('paused');
const playCatch=catchGame(art,animate);
let visible=false;
function sync(){
 const running=visible&&animate()&&!document.hidden;
 art.classList.toggle('playing',running);
 playCatch(running);plane.schedule();
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(art);
if(pause)new MutationObserver(sync).observe(pause,{attributes:true,attributeFilter:['class']});
reduced.addEventListener('change',sync);
document.addEventListener('visibilitychange',sync);
blocks.classList.add('scattered');
blocks.onclick=()=>{
 const apart=blocks.classList.toggle('scattered');
 build.hidden=!apart;
 blocks.setAttribute('aria-label',apart?'Stack the alphabet blocks':'Spread out the alphabet blocks');
 if(!animate())return;
 art.querySelectorAll('.care-person').forEach((el,i)=>{
  el.animate([{translate:'0'},{translate:'0 -5%',offset:.37},{translate:'0'}],{duration:530,delay:120+i*82,easing:'ease-in-out'})
 });
 if(!apart)window.confetti?.(blocks,12,78);
};

const get=s=>document.querySelector(s);
const letter=get('.party-letter');
const storeKey='funzora.phoneStars';
const awards=new Set();
try{
 for(const id of JSON.parse(sessionStorage.getItem(storeKey)||'[]'))if([0,1,2].includes(id))awards.add(id);
}catch{}
function center(el){
 const r=el.getBoundingClientRect();
 return {x:r.left+r.width/2,y:r.top+r.height/2};
}
function sparkle(source,rainbow=false){
 if(!animate())return;
 const {x,y}=center(source);
 const colours=rainbow?['#fe618e','#ffd950','#73e3ca','#a777ff','#5ebeff','#ff985b']:['#fff5ab','#ffb818','#ff76b2'];
 const count=rainbow?30:14;
 for(let i=0;i<count;i++){
  const el=document.createElement('i');
  el.className='care-glint';el.setAttribute('aria-hidden','true');
  const a=2*Math.PI*i/count,r=(rainbow?Math.min(210,innerWidth*.38):82)*(.54+Math.random()*.5);
  Object.assign(el.style,{left:x+'px',top:y+'px',background:colours[i%colours.length],width:(9+Math.random()*15)+'px'});
  document.body.append(el);
  const dx=r*Math.cos(a),dy=r*Math.sin(a);
  el.animate([{transform:'scale(.1)'},{transform:'translate('+dx*.72+'px,'+(dy*.72-20)+'px) rotate(75deg)',offset:.52},{transform:'translate('+dx+'px,'+(dy+14)+'px) rotate(160deg) scale(.1)',opacity:0}],{duration:650+Math.random()*400,easing:'ease-out'}).onfinish=()=>el.remove();
 }
}
function decorate(){
 const group=get('.cake-stars');group.replaceChildren();
 for(const id of awards){
  const img=new Image();img.alt='';img.src='care/star.webp';group.append(img);
 }
 letter.querySelector('span').textContent=awards.size?(awards.size===1?'See your star!':'See your stars!'):"You're invited!";
 letter.href=awards.size?'#birthday-wish':'#parties';
}
decorate();
phone(section,animate,(star)=>{
 try{sessionStorage.setItem(storeKey,JSON.stringify([...awards]))}catch{}
 decorate();sparkle(star,true);
},awards);
new MutationObserver(()=>{
 if(awards.size===3&&get('.wish-scene').classList.contains('wished'))sparkle(get('.candles'),true);
}).observe(get('.wish-scene'),{attributes:true,attributeFilter:['class']});
function cheer(){
 if(animate())for(const el of art.querySelectorAll('.care-person')){
  el.animate([{translate:'0 0'},{translate:'0 -4%'},{translate:'0 0'}],{duration:430,easing:'ease-out'});
 }
}
get('.shine-spot').onclick=e=>{if(!animate())e.currentTarget.classList.toggle('lit');sparkle(e.currentTarget);cheer()};
const plane=paperPlane(art,animate);
const build=get('.build-spot');
let delivery;
function deliver(){
 art.classList.remove('delivering');
 if(!blocks.classList.contains('scattered')){blocks.classList.add('scattered');blocks.getBoundingClientRect()}
 blocks.click();sparkle(blocks);
}
function startBlock(){
 art.classList.add('delivering');
 const {x,y}=center(build);
 const img=new Image();img.alt='';img.src='assets/toybox/block-1.webp';img.className='blue-delivery';
 Object.assign(img.style,{left:x+'px',top:y+'px',width:art.clientWidth*.108+'px'});
 document.body.append(img);return img;
}
build.onpointerdown=e=>{
 if(delivery||e.button!==0)return;
 build.setPointerCapture(e.pointerId);delivery={id:e.pointerId,img:startBlock()};
};
build.onpointermove=e=>{
 if(delivery?.id!==e.pointerId)return;
 const r=art.getBoundingClientRect();
 delivery.img.style.left=Math.max(r.left,Math.min(r.right,e.clientX))+'px';
 delivery.img.style.top=Math.max(r.top,Math.min(r.bottom,e.clientY))+'px';
};
function finishBlock(img){
 if(!animate()){img.remove();deliver();return}
 const from=center(img),to=center(blocks);
 img.animate([{transform:'none'},{transform:'translate('+(to.x-from.x)*.55+'px,'+((to.y-from.y)*.5-38)+'px) rotate(14deg)'},{transform:'translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px)'}],{duration:330,easing:'ease-in'}).onfinish=()=>{img.remove();deliver()};
}
build.onpointerup=e=>{if(delivery?.id===e.pointerId){finishBlock(delivery.img);delivery=null}};
build.onlostpointercapture=build.onpointercancel=e=>{if(delivery?.id===e.pointerId){delivery.img.remove();art.classList.remove('delivering');delivery=null}};
build.onclick=e=>{if(e.detail===0&&!art.classList.contains('delivering'))finishBlock(startBlock())};

function refreshMotion(){get('.play-desk').dispatchEvent(new Event('gamevisible'))}
reduced.addEventListener('change',refreshMotion);
if(pause)new MutationObserver(refreshMotion).observe(pause,{attributes:true,attributeFilter:['class']});
