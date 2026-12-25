import {Vector3,Mesh,MeshBasicMaterial,SphereGeometry,CylinderGeometry,Shape,ExtrudeGeometry,CatmullRomCurve3,TubeGeometry,TorusGeometry} from '../vendor/three.core.min.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';
import {group,actorData,assemble} from './rig.js';

export const stride=15.5,marks=[0,16.24,30.42,45.92,61.62,77.5];
export const clamp=t=>Math.max(0,Math.min(1,t)),mix=(x,y,t)=>x+(y-x)*t,smooth=t=>clamp(t)**2*(3-2*clamp(t)),ramp=(t,x,y)=>smooth((t-x)/(y-x));
const {sin,cos,PI}=Math,T=2*PI,jump=u=>4*clamp(u)*(1-clamp(u));
const gold=0xffc32a,pink=0xff699c,sky=0x65cffa,berry=0x8751da,grape=0xaa7bf4,mint=0x51dbbc,red=0xff455d,cream=0xffedb2,white=0xfffaf6,teal=0x22afa9,candy=[pink,gold,mint,sky,grape,white];
function prop(g,c,geom,x,y,z,gloss=.42){
 const m=new MeshBasicMaterial({color:c});m.userData.gloss=gloss;
 const o=new Mesh(geom,m);g.add(o);o.position.set(x,y,z);return o
}
export function ball(g,c,x,y,z,r,h=r,d=r,n=15){
 const o=prop(g,c,new SphereGeometry(1,n,Math.ceil(n*.68)),x,y,z,.76);o.scale.set(r,h,d);return o
}
export function box(g,c,x,y,z,w,h,d,b=.05){return prop(g,c,new RoundedBoxGeometry(w,h,d,2,b),x,y,z)}
export function rod(g,c,x,y,z,r,h,n=24){return prop(g,c,new CylinderGeometry(r,r,h,n),x,y,z)}
export function motif(g,c,x,y,z,r,love=false){
 const s=new Shape();
 if(love){
  s.moveTo(0,-.82);s.bezierCurveTo(2.07,.61,.7,1.33,0,.52);s.bezierCurveTo(-.7,1.33,-2.07,.61,0,-.82)
 }else{
  for(let i=0;i<10;i++){
   let a=PI/2+i*PI/5,k=i%2?.508:.885;
   if(!i)s.moveTo(k*cos(a),k*sin(a));else s.lineTo(k*cos(a),k*sin(a))
  }
 }
 s.closePath();
 const o=prop(g,c,new ExtrudeGeometry(s,{depth:.16,bevelSize:.12,bevelThickness:.13,bevelSegments:3,curveSegments:8}),x,y,z);
 o.scale.setScalar(r);return o
}
export function balloons(p,x,y,z){
 const g=group(p,x,y,z);
 for(const [u,v,k,c] of [[-.48,-.04,-.06,sky],[.49,.17,-.17,gold],[.031,.74,-.28,grape],[.024,-.173,.16,pink]]){
  const b=group(g,u,v,k);
  ball(b,c,0,0,0,.441,.554,.427,20).rotation.z=-.21*u;
  rod(b,c,0,-.548,0,.064,.111,8);
  const path=new CatmullRomCurve3([[0,-.559,0],[-u*.23,-1.21,-k*.5],[-u,-2.24-v,-k],[-u-.083,-2.54-v,-k]].map(a=>new Vector3(...a)));
  prop(b,white,new TubeGeometry(path,10,.015,6),0,0,0)
 }
 return g
}
export function makeCake(p){
 const g=group(p,1.73,1.59,-.46),candles=[];
 for(let j=0;j<2;j++){
  const r=j===0?.791:.548,h=.582*j;
  rod(g,j?0xff8ab5:0xc5a5ff,0,h+.287,0,r,.575,38);
  prop(g,white,new TorusGeometry(r,.049,7,36),0,h+.069,0).rotation.x=PI/2;
  rod(g,cream,0,h+.594,0,r+.039,.102,38);
  for(let k=0;k<13;k++){
   const a=T*k/13;
   ball(g,cream,r*cos(a),h+.529,r*sin(a),.109,.116+.071*cos(3*a),.102,10);
   ball(g,candy[k%6],r*cos(a+.16),h+.245,r*sin(a+.16),.043,.043,.043,8);
  }
 }
 for(let i=-1;i<=1;i++){
  const x=i*.297,z=i===0?.156:0;
  rod(g,[pink,sky,gold][i+1],x,1.435,z,.059,.469);
  const flame=group(g,x,1.679,z);
  ball(flame,0xff8a14,0,.089,0,.099,.147,.096);
  ball(flame,0xffec5b,0,.043,.061,.06,.092,.043);
  candles.push(flame)
 }
 return {g,candles}
}
function phone(g){
 const handset=group(g);
 box(handset,0x352454,0,0,0,.515,.881,.105,.05);
 box(handset,0x92e4ff,0,0,.057,.449,.789,.025,.012);
 box(handset,0x352454,0,.354,.075,.155,.037,.016,.007);
 motif(handset,gold,0,.06,.094,.139);
 motif(handset,white,0,-.231,.086,.058,true);
 return handset;
}
function blink(g,t,index){
 const phase=(t+.43*index)%(3.37+index*.14);
 for(const eye of g.eyes)eye.scale.y=Math.max(.051,clamp(Math.abs(phase-1.96)*10))
}
export async function cast(world){
 const data=await actorData(2);
 const [staff,mum]=[2,3].map(i=>assemble(world,i,data));
 const rooms=marks.map((_,i)=>group(world,i*stride,0,0));
 const bunches=[[0,balloons(rooms[0],3.876,3.35,-.214)],[5,balloons(rooms[5],3.76,3.25,-.69)]];
 const goodies=Array.from({length:18},(_,i)=>{
  const r=.153+(.5+.5*sin(15.83*i))*.074;
  return {o:ball(rooms[1],candy[i%6],0,r,0,r,r,r,12),r}
 });
 const shop=rooms[2],apple=group(shop);
 ball(apple,red,0,0,0,.224,.235,.229);
 ball(apple,teal,.071,.224,0,.129,.053,.064).rotation.z=.58;
 const stack=[0x4397ec,0xff8752,teal].map((c,i)=>{
  const g=group(shop);box(g,c,0,0,0,.92,.864,.92,.1);
  if(i<2)motif(g,cream,0,0,.457,.27,i===1);
  else prop(g,white,new TorusGeometry(.17,.035,7,20),0,0,.469);
  return g
 });
 const {g:cake,candles}=makeCake(rooms[3]);
 const screen=phone(rooms[4]),love=motif(rooms[4],pink,.841,2.96,.271,.271,true);
 // A low upholstered seat leaves the host at the child's eye level.
 const pouf=group(rooms[4],2.41,-.034,-.794);
 rod(pouf,0x9b71d8,0,.414,0,.651,.758,44);
 rod(pouf,0xf2bf56,0,.163,0,.661,.06,44);
 rod(pouf,0xcda1f9,0,.864,0,.679,.191,44);
 prop(pouf,0xe1c0fc,new TorusGeometry(.61,.079,9,48),0,.9,0).rotation.x=PI/2;
 const cheers=Array.from({length:5},(_,i)=>motif(rooms[4],i%2?white:gold,0,0,.11,.01));
 const shadowList=[];
 function grownups(t,action){
  const x=4*stride;
  const five=ramp(action,.06,.39)-ramp(action,.51,.84);
  staff.root.position.set(x+2.156,0,-.532+.085*five);
  staff.root.rotation.y=-.985;staff.hip.position.y=1.147;
  staff.body.rotation.x=.179+.033*five;staff.head.rotation.y=.025+sin(t)*.127;
  staff.head.rotation.x=.129;staff.head.rotation.z=.079;
  for(const {thigh,knee,ankle,s,arm,elbow} of staff.limbs){
   thigh.rotation.x=-1.056;thigh.rotation.z=s*.145;knee.rotation.x=1.094;ankle.rotation.x=-.038;
   arm.rotation.x=s===-1?-1.57:-.63;arm.rotation.z=s===-1?-.292+.045*five:.069;
   elbow.rotation.x=s===-1?-1.12-.14*sin(t*4)*(1-five)+.13*five:-.516;
  }
  mum.root.position.set(x-3.224,.105,-1.43);mum.root.rotation.y=.86;mum.root.scale.setScalar(1.018);
  mum.head.rotation.x=.415+.028*sin(t);mum.head.rotation.y=-.24;
  for(const {arm,elbow,s} of mum.limbs){
   arm.rotation.x=-.861;arm.rotation.z=-s*.05;elbow.rotation.x=-1.981;elbow.rotation.z=-s*.269;
  }
  screen.position.set(-2.901,2.781,-.803);screen.rotation.set(-.15,-.69,-.105);
  love.position.y=3.699+.098*sin(t*3.5);love.scale.setScalar(.267+jump(action)*.123);love.rotation.z=.153*sin(t*2.29);
  const pop=clamp((action-.33)/.39);
  cheers.forEach((star,i)=>{
   const angle=(i+.23)*T/5;
   star.visible=pop>0&&pop<1;
   star.position.set(.937+cos(angle)*(.209+.622*pop),2.439+sin(angle)*(.203+.68*pop),.172);
   star.scale.setScalar(.102*jump(pop));star.rotation.z=pop*1.96+i
  });
  blink(staff,t,2);blink(mum,t,1.44);
  shadowList.push([x-3.024,0,-1.05,.714,.193,.455],[x+1.39,0,.024,.533,.191,.46],[x+2.41,0,-.79,.805,.247,.45]);
 }
 function update({x,t,chapter,action,shot,hand}){
  shadowList.length=0;rooms.forEach((g,i)=>g.visible=Math.abs(i*stride-x)<11);
  const surprise=i=>i===chapter?action:1;
  cake.position.set(shot.cakeX,(shot.cakeY-.099)/.9769,-.46);
  const nearCake=1-ramp(Math.abs(x-marks[3]),1.2,5.7);
  cake.scale.setScalar(Math.max(.001,nearCake));
  const offset=shot.bunch;
  for(const [k,b] of bunches){
   const u=surprise(k);
   b.position.x=offset;
   b.rotation.z=.063*sin(t*1.623)+.22*sin(5*PI*u)*sin(PI*u);
   b.position.y=(k===0?4.52:4.36)+.129*sin(t*1.063)+.19*sin(PI*u);
   b.children.forEach((o,i)=>{
    const v=clamp((u-i*.09)/.36);
    const size=v<.4?1+.32*v:v<.51?(1.0-(v-.4)*9.09)*1.12:0;
    o.scale.setScalar(Math.max(.001,size+smooth((u-.68-i*.041)/.18)))
   })
  }
  if(rooms[1].visible)goodies.forEach(({o,r},i)=>{
   const f=((i*5)%18)/17,age=clamp((surprise(1)-i*.006)/.889),v=age<.64?jump(age/.64):.28*jump((age-.64)/.36);
   o.position.set(-.717+3.1*f+(f-.5)*v*2.72,r+.042*cos(i*43)**2+v*(1.14+sin(i*13)**2*2.21),.52+sin(i*34)*.437);
   o.scale.setScalar(r*(1+.209*v));
   shadowList.push([stride+o.position.x,0,o.position.z,r*1.31,r*.38,.36-.22*v]);
  });
  if(rooms[2].visible){
   const a=surprise(2);
   stack.forEach((item,i)=>{
    const u=clamp((a-.312-.119*i)/.403),f=ramp(a,0,.165)-ramp(u,.12,.95);
    item.position.set(1.45+(i-.21)*.82*f,.435+.87*i*(1-f)+jump(u)*1.318,.41);
    item.rotation.set(0,-.331+T*smooth(u),sin(t*.985)*.023+jump(u)*.375)
   });
   const hold=ramp(a,0,.29)-ramp(a,.671,1);
   const palm=hand;
   apple.position.set(mix(1.45,palm.x-2*stride+.083,hold),
     mix(2.846,palm.y+.224,hold)+.754*sin(PI*clamp(a/.29))+.656*sin(PI*clamp((a-.671)/.329)),
     mix(.41,palm.z+.17,hold));
   apple.rotation.z=sin(PI*a)*.404;
   stack.forEach(({position:p})=>shadowList.push([2*stride+p.x,0,.41,.631,.185,.324/(1+3*(p.y-.434))]));
  }
  if(rooms[3].visible){
   shadowList.push([3*stride+shot.cakeX,shot.cakeY/.977,0,.923,.147,.41*nearCake]);
   const u=surprise(3);
   candles.forEach((o,i)=>{
    const v=1-ramp(u,.252+.061*i,.311+.061*i)+ramp(u,.819+.037*i,.911+.037*i);
    o.scale.set(v,v*(1+.135*sin(t*9+i)),v);o.rotation.z=.144*sin(t*6+i*1.37)
   });
   cake.rotation.y=.19*sin(t*1.3)+.421*jump(u)
  }
  staff.root.visible=mum.root.visible=rooms[4].visible;
  if(staff.root.visible)grownups(t,surprise(4));
  return {shadowList};
 }
 // Groups that share baked views on browsers without hardware 3D support.
 const layers=[];
 function channel(o,key,angles=1,frameType='still'){
   layers.push({o,key,angles,frameType})
 }
 channel(mum.root,'parent');
 channel(screen,'phone');
 channel(pouf,'seat');
 channel(staff.root,'host',3,'host');
 channel(love,'love');
 for(let i=0;i<cheers.length;i++)channel(cheers[i],i%2?'white':'gold');
 for(const [k,b] of bunches)b.children.forEach((o,i)=>channel(o,'balloon'+i,1,'ribbon'));
 for(let i=0;i<goodies.length;i++)channel(goodies[i].o,'ball'+i%6);
 stack.forEach((o,i)=>channel(o,'block'+i,10,'spin'));
 channel(apple,'apple');
 channel(cake,'cake',2,'cake');
 return {update,layers}

}
