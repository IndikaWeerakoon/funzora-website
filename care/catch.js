// The hand positions are measured in the illustration's coordinate system.
const palms=[
 [[22.2,59.5],[29,51.7],[38,44.5]],
 [[77,60],[70.6,52],[63.5,45]]
];
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function hand(child,t){
 const [lap,reach,out]=palms[child];
 const a=t<.5?lap:reach,b=t<.5?reach:out;
 const u=t<.5?t*2:(t-.5)*2;
 return [mix(a[0],b[0],u),mix(a[1],b[1],u)];
}
export function catchGame(art,allowMotion){
 const kids=[art.querySelector('.care-boy'),art.querySelector('.care-girl')];
 const ball=art.querySelector('.pass-ball');
 const frames=[...art.querySelectorAll('.care-person img'),ball.firstElementChild];
 let active=false,holder=0,frame=0,timer=0,ready=false;
 function pose(i,k){
  const next=String(Math.round(k*2));
  if(kids[i].dataset.pose!==next)kids[i].dataset.pose=next;
 }
 function place([x,y],angle=0){
  ball.style.left=x+'%';ball.style.top=y+'%';ball.style.rotate=angle+'deg';
 }
 function rest(){
  pose(0,0);pose(1,0);place(palms[holder][0]);
 }
 function plan(delay){
  clearTimeout(timer);
  if(active&&ready&&allowMotion())timer=setTimeout(pass,delay);
 }
 function pass(){
  if(frame||!ready)return;
  clearTimeout(timer);
  const to=1-holder;
  if(!allowMotion()){holder=to;rest();return}
  const start=performance.now();
  function tick(time){
   const ms=Math.max(0,time-start);
   if(ms>=1470){
    holder=to;rest();frame=0;plan(1620);return;
   }
   const reach=ease(Math.min(1,ms/330));
   const recover=ease(Math.min(1,Math.max(0,(ms-425)/420)));
   const prepare=ease(Math.min(1,Math.max(0,(ms-640)/400)));
   const receive=ease(Math.min(1,Math.max(0,(ms-1070)/400)));
   pose(holder,reach-recover);pose(to,prepare-receive);
   if(ms<330)place(hand(holder,reach));
   else if(ms<1070){
    const t=(ms-330)/740,a=palms[holder][2],b=palms[to][2];
    place([mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*13],(holder?-1:1)*360*t);
   }else place(hand(to,1-receive));
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 ball.onclick=pass;
 rest();
 return running=>{
  active=running;
  if(!running){
   clearTimeout(timer);cancelAnimationFrame(frame);frame=0;rest();return;
  }
  if(!ready){
   frames.forEach(img=>img.loading='eager');
   Promise.all(frames.map(img=>img.decode())).then(()=>{ready=true;plan(500)}).catch(()=>{});
  }else if(!frame)plan(500);
 };
}
