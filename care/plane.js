// Local coordinates use the illustration width as 1000 units. Positive z points toward the viewer.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const turn=2*Math.PI;
const smooth=t=>t*t*(3-2*t);
const gravity=1040;

export function createFlight(power=0.5,loft=0){
 const radius=256+66*power;
 let angle=0,speed=555+360*power,drop=0,down=-65+loft*104,bank=.44;
 function course(){
  const s=Math.sin(angle),c=Math.cos(angle);
  const dx=radius*s+150*c,dz=-165*c;
  return {s,c,dx,dz,length:Math.hypot(dx,dz)};
 }
 function step(dt){
  const {length}=course();
  // Quadratic drag and bank-dependent lift, with a damped vertical response.
  const lift=gravity*(speed/615)**2*Math.cos(bank);
  down+=(gravity-lift-6.4*down-24*drop)*dt;
  drop+=down*dt;
  speed+=(-.00032*speed*speed+gravity*down/speed)*dt;
  const curvature=165*radius/(length**3);
  const roll=Math.min(1.02,Math.atan(speed*speed*curvature/gravity));
  bank+=(roll-bank)*(1-Math.exp(-5*dt));
  // Ease the final approach over the last few centimetres.
  angle=Math.min(turn,angle+dt*speed/length*Math.sqrt(Math.min(1,(turn-angle)/.42)));
 }
 function pose(){
  const {s,c,dx,dz,length}=course(),z=-165*s;
  const blend=smooth(clamp((turn-angle)/1.55,0,1));
  const x=185+radius*(1-c)+150*s;
  // An updraft over the middle of the group keeps the ride above the children.
  const arch=Math.PI*clamp((x-185)/620,0,1);
  const y=24+12*(1-c)+.105*z+.48*drop*blend-95*Math.sin(arch)**2;
  const slope=(12*s+.105*dz-.481*Math.sin(2*arch)*dx)/length+.48*down/speed*blend;
  const pitch=clamp(slope-.082,-.45,.39);
  return {x,y,z,progress:angle/turn,cos:dx/length,sin:dz/length,
   pitch:-.39+(pitch+.39)*Math.min(blend,smooth(Math.min(1,angle/.58))),
   roll:.44+(bank-.44)*blend,done:angle>=turn};
 }
 return {step,pose};
}

// Folded wings and the centre keel rotate together. Depth sorting lets the
// near wing hide the far one as the plane banks through the turn.
function model(svg){
 const faces=[
  [0,1,2,'#be9afa'],[0,2,3,'#60329d'],[0,3,4,'#7941c3'],[0,4,5,'#995ded']
 ].map(([a,b,c,colour])=>{
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('fill',colour);path.setAttribute('stroke',colour);
  svg.append(path);
  return {path,a,b,c};
 });
 const vertices=[[98,0,0],[-71,-62,-7],[-53,-6,0],[-64,0,35],[-53,6,0],[-71,62,-7]];
 return ({x,y,z,cos,sin,pitch,roll})=>{
  const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const points=vertices.map(([length,span,fold])=>{
   const side=span*cr-fold*sr,height=span*sr+fold*cr;
   const forward=length*cp-height*sp,depth=forward*sin+side*cos;
   const k=1.32*(1+(z+depth)/1320);
   return {xy:(x+k*(forward*cos-side*sin)).toFixed(2)+' '+(y+k*(length*sp+height*cp+.13*depth)).toFixed(2),depth};
  });
  for(const f of faces){
   const [a,b,c]=[points[f.a],points[f.b],points[f.c]];
   f.path.setAttribute('d','M'+a.xy+'L'+b.xy+'L'+c.xy+'Z');
   f.depth=b.depth+c.depth;
  }
  faces.sort((a,b)=>a.depth-b.depth);
  faces.forEach(({path},i)=>{if(svg.children[i]!==path)svg.insertBefore(path,svg.children[i])});
 };
}

// Each expression keeps the seat fixed to the centre fold.
function rider(art){
 const group=art.querySelector('.plane-rider');
 const poses=group.querySelectorAll('image');
 let last=1;
 return (pose,elapsed)=>{
  const {x,y,z,roll,pitch,cos,progress:p}=pose;
  const lift=Math.sin(Math.PI*p);
  const lean=cos*(pitch*19-(roll-.44)*11)+lift*3*Math.sin(elapsed/148);
  const scale=1+z/1320;
  const seatX=x-8*scale*cos,seatY=y-6*pitch;
  group.setAttribute('transform','translate('+seatX+' '+seatY+') rotate('+lean+') scale('+scale+')');
  const next=p<.055||p>.9?1:p<.28||p>.68?0:p>.43&&p<.52?3:2;
  if(last!==next){
   poses[last].setAttribute('visibility','hidden');
   poses[next].setAttribute('visibility','visible');
   last=next;
  }
 };
}

function glimmers(art){
 const layer=art.querySelector('.sky-sparks');
 const sparks=['#ffd148','#f883ae','#9866ea','#ffb72a','#ffffff'].map(fill=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');
  el.setAttribute('fill',fill);
  el.setAttribute('d','M0 -17Q2 -2 14 0Q2 2 0 17Q-2 2 -14 0Q-2 -2 0 -17');
  layer.append(el);
  return {el,born:-1000,x:0,y:0,size:0};
 });
 return (pose,time)=>{
  layer.setAttribute('visibility',pose?'visible':'hidden');
  sparks.forEach((spark,i)=>{
   if(!pose){spark.born=-1000;return}
   if(time-spark.born>600&&time>i*110&&pose.progress<.84){
    spark.born=time;spark.x=pose.x;spark.y=pose.y;spark.size=clamp(pose.width/200,.24,.69);
   }
   const age=clamp((time-spark.born)/600,0,1);
   spark.el.setAttribute('transform','translate('+spark.x+' '+(spark.y+age*(i%2?35:-24)*spark.size)+') rotate('+(age*70)+') scale('+(spark.size*Math.sin(age*Math.PI))+')');
   spark.el.setAttribute('visibility',age===1?'hidden':'visible');
  });
 };
}

const mix=(a,b,t)=>a+(b-a)*t;

// The paper plane follows the section, including the space around the phone.
// All path coordinates are section-relative, never fixed to the browser window.
function route(section){
 const root=section.getBoundingClientRect();
 const box=selector=>{
  const r=section.querySelector(selector).getBoundingClientRect();
  return {x:r.left-root.left,y:r.top-root.top,w:r.width,h:r.height};
 };
 const a=box('.care-art'),panel=box('.parent-view'),letter=box('.party-letter');
 const w=root.width,h=innerHeight-document.querySelector('.header').offsetHeight;
 const mobile=matchMedia('(max-width:920px)').matches;
 const left=panel.x,side=clamp(left*.53,18,112);
 const size=clamp(.22*a.w,61,126),edge=clamp(left*1.17,33,size*.88);
 const homeX=a.x+a.w*.185,homeY=a.y+a.w*.024;
 const over=a.y-.066*a.w;
 const first=mobile?Math.max(-h*.15,a.y-h*.46):0;
 const turnY=panel.y-23;
 const topEdge=mobile?clamp(box('.care-lead').x+16,33,edge):edge;
 const points=[];
 // Knots give the scroll offset, position and wingspan at each bend.
 function at(scroll,x,y,width){
  points.push([Math.max(scroll,(points.at(-1)?.[0]??-Infinity)+12),x,y,width]);
 }
 if(mobile){
  at(-h*.82,w*.8,66,size*.8);
  at(-h*.58,w*.44,60,size*.81);
  at(-h*.36,side,85,topEdge);
  at(Math.min(first-70,-50),side,homeY-45,topEdge);
  at(first,homeX,homeY,size);
 }else{
  at(-h*.85,Math.max(76,left),90,size*.6);
  at(-h*.65,w*.23,73,size*.72);
  at(-h*.45,w*.39,88,size*.83);
  at(-h*.29,homeX,homeY,size);
 }
 const sweep=mobile?first+Math.max(42,h*.10):-h*.14;
 at(sweep,a.x+a.w*.48,over,size*.87);
 at(mobile?first+h*.2:0,a.x+a.w*.81,homeY,size);
 const around=mobile?first+h*.27:Math.min(96,a.y*.6);
 const rim=clamp((w-a.x-a.w)*1.04,34,size*.85);
 at(around,w-rim*.62,a.y+.16*a.h,rim);
 at(mix(around,turnY-h*.3,.6),w-rim*.61,a.y+.72*a.h,rim);
 at(turnY-h*.39,a.x+a.w*.85,turnY-26,size*.68);
 at(turnY-h*.29,w*.49,turnY,size*.52);
 at(turnY-h*.19,left+.13*panel.w,turnY+7,size*.66);
 at(panel.y-h*.12,side,panel.y+60,edge);
 const end=panel.y+panel.h;
 const exitTime=Math.max(panel.y-h*.12+110,end-h*.36);
 at(mix(points.at(-1)[0],exitTime,.44),side*.92,panel.y+panel.h*.43,edge*.93);
 at(exitTime,side,end-48,edge);
 at(exitTime+Math.min(120,h*.14),Math.max(42,left+32),end+30,size*.59);
 if(mobile){
  at(exitTime+h*.25,w*.33,end+38,size*.72);
  at(exitTime+h*.32,w*.72,end+38,size*.78);
 }else{
  at(exitTime+h*.29,letter.x-108,letter.y+letter.h*.58,size*.81);
 }
 return {points,w,homeX,homeY,unit:a.w/1000};
}

// Smooth interpolation with horizontal tangents at extrema prevents overshooting
// into the card when the viewport is narrow.
function sample(points,scroll){
 let i=0;
 while(i<points.length-2&&points[i+1][0]<scroll)i++;
 const from=points[i],to=points[i+1];
 const t=clamp((scroll-from[0])/(to[0]-from[0]),0,1);
 function field(k){
  const prev=points[Math.max(i-1,0)][k],next=points[Math.min(i+2,points.length-1)][k];
  const a=from[k],b=to[k];
  const tangent=(l,r)=>l*r<=0?0:2*l*r/(l+r);
  return mix(a,b,smooth(t))+t*(1-t)*((1-t)*tangent(a-prev,b-a)-t*tangent(b-a,next-b));
 }
 return {x:field(1),y:field(2),width:field(3),progress:(i+t)/(points.length-1)};
}
export function paperPlane(art,allowMotion){
 const section=art.closest('#supervised'),layer=section.querySelector('.care-flight');
 const button=layer.querySelector('.fly-spot'),trail=layer.querySelector('.glide-trail');
 const vehicle=layer.querySelector('.aircraft'),header=document.querySelector('.header');
 const render=model(layer.querySelector('.folds')),seat=rider(layer),sparkles=glimmers(layer);
 const rest=createFlight().pose();
 const trace=[];
 let path,previous=0,scroll=null,yaw=-.42,frame=0,pointer=null,manual=null;
 let pitch=-.22,roll=.44,lastMove=0,inside=false,current;
 function schedule(){
  if(!frame&&inside&&!document.hidden)frame=requestAnimationFrame(paint);
 }
 function layout(){path=null;trace.length=0;schedule()}
 function draw(pos,pose,time){
  const scale=pos.width/220;
  vehicle.setAttribute('transform','translate('+pos.x+' '+pos.y+') scale('+scale+')');
  const local={...pose,x:0,y:0};
  render(local);seat(local,time);
  button.style.width=pos.width+'px';
  button.style.transform='translate('+pos.x+'px,'+(pos.y-pos.width*.16)+'px)';
  layer.classList.toggle('compact',pos.width<53);
  current=pos;
 }
 function trailOfStars(pos,time,moving){
  if(moving)trace.push({...pos,time});
  // Limit the trail to about two wingspans even on a fast flick.
  while(trace.length&&(trace[0].time<time-290||
   Math.hypot(pos.x-trace[0].x,pos.y-trace[0].y)>pos.width*2.1))trace.shift();
  if(trace.length>1)trail.setAttribute('d','M'+trace.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L'));
  else trail.removeAttribute('d');
  sparkles(moving?{...pos,progress:.5}:null,time);
 }
 function paint(time){
  frame=0;
  if(!inside||document.hidden)return;
  const dt=clamp(time-previous,1,50);
  previous=time;
  if(!path)path=route(section);
  const points=path.points;
  const target=clamp(header.offsetHeight-section.getBoundingClientRect().top,points[0][0],points.at(-1)[0]);
  if(!allowMotion()){
   manual=null;scroll=null;trace.length=0;
   layer.classList.remove('airborne','moving');
   draw({x:path.homeX,y:path.homeY,width:path.unit*220},rest,time);trailOfStars(current,time,false);return;
  }
  if(scroll===null||Math.abs(target-scroll)>innerHeight*1.5){scroll=target;trace.length=0}
  const delta=target-scroll;
  const moving=Math.abs(delta)>.25;
  if(moving){
   lastMove=time;
   scroll+=delta*(1-Math.exp(-dt/91));
   if(manual&&Math.abs(target-manual.origin)>24)manual=null;
  }else scroll=target;
  const pos=sample(points,scroll);
  const ahead=sample(points,scroll+3),behind=sample(points,scroll-3);
  const dx=ahead.x-behind.x,dy=ahead.y-behind.y;
  const dir=delta<0?-1:1;
  if(moving&&Math.hypot(dx,dy)>.001){
   const desired=clamp(Math.atan2(.38*Math.abs(dy)+.18,dx*dir),.24,Math.PI-.24);
   yaw+=(desired-yaw)*(1-Math.exp(-dt/89));
  }
  const bank=clamp(Math.abs(delta)/150,0,1);
  const nose=moving?clamp(dir*dy/(Math.abs(dx)+Math.abs(dy)+.1)*.46,-.38,.45):-.27;
  pitch+=(nose-pitch)*(1-Math.exp(-dt/117));
  roll+=(.46+bank*.46-roll)*(1-Math.exp(-dt/150));
  const landing=Math.exp(-Math.max(0,time-lastMove-50)/165);
  const facing=yaw>Math.PI/2?Math.PI-.53:.53;
  const angle=mix(facing,yaw,landing);
  let pose={...rest,cos:Math.cos(angle),sin:Math.sin(angle),pitch,roll,
    progress:landing<.12?0:pos.progress};
  if(manual){
   const ride=manual;
   ride.lag+=dt/1000;
   while(ride.lag>=1/120){ride.flight.step(1/120);ride.lag-=1/120}
   const turnPose=ride.flight.pose();
   if(turnPose.done){manual=null}
   else{
    const {progress:p}=turnPose;
    const blend=smooth(clamp(Math.min(p,1-p)*8,0,1));
    const span=ride.span;
    pos.x+=ride.direction*(turnPose.x-rest.x)*span;
    pos.y+=(turnPose.y-rest.y)*span;
    const heading=Math.atan2(turnPose.sin,turnPose.cos*ride.direction);
    const diff=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
    pose={...turnPose,cos:Math.cos(angle+blend*diff),sin:Math.sin(angle+blend*diff),
     pitch:mix(pitch,turnPose.pitch,blend),roll:mix(roll,turnPose.roll,blend)};
   }
  }
  layer.classList.toggle('airborne',!!manual);
  layer.classList.toggle('moving',moving);
  draw(pos,pose,time);
  trailOfStars(pos,time,moving||!!manual);
  if(manual||moving||time-lastMove<850||trace.length)schedule();
 }
 function launch(power,loft){
  if(manual||!current||!path)return;
  if(!allowMotion()){button.classList.toggle('lit');return}
  const direction=current.x>path.w*.68?-1:1;
  const space=direction===1?path.w-current.x:current.x;
  const proximity=Math.abs(current.y-path.homeY)<path.unit*140;
  const span=Math.min(proximity?path.unit:current.width/380,(space-current.width*.6)/680,(current.y-current.width*.55)/110);
  manual={flight:createFlight(power,loft),lag:0,direction,span:Math.max(.02,span),origin:scroll};
  schedule();
 }
 button.onpointerdown=e=>{
  if(manual||pointer||e.button!==0)return;
  button.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,time:e.timeStamp,x:e.clientX,y:e.clientY};
 };
 button.onpointercancel=button.onlostpointercapture=()=>{pointer=null};
 button.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return;
  const {x,y,time}=pointer;pointer=null;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.hypot(dx,dy)<9)return launch();
  const speed=Math.hypot(dx,dy)*1000/(Math.max(60,e.timeStamp-time)*art.clientWidth);
  launch(clamp(speed/2.5,0,1),clamp(dy/Math.max(32,Math.abs(dx)),-1,1));
 };
 button.onclick=e=>{if(e.detail===0)launch()};
 new IntersectionObserver(([entry])=>{
  inside=entry.isIntersecting;
  if(inside)layout();
  else{scroll=null;manual=null;trace.length=0;pointer=null}
 },{rootMargin:'100px 0px'}).observe(section);
 const resize=new ResizeObserver(layout);
 resize.observe(section);resize.observe(art);
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',layout);
 return {schedule};
}
