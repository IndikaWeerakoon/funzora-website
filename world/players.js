import feet from './stance.js';
import {soles,clips} from './kavi-track.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const step=(v,target,amt)=>v+Math.sign(target-v)*Math.min(amt,Math.abs(target-v));
const at=(base,t,n=16)=>base+Math.round(clamp(t)*(n-1));
const loop=(base,t,n)=>base+Math.floor((t-Math.floor(t))*n);
export const compactArt=innerWidth<740||!!navigator.connection?.saveData||navigator.deviceMemory<=3;
const cubSheets=['wave-1','wave-2','rest-1','rest-2','salute','turn','stride-1','stride-2','turn-back','reverse-1','reverse-2','coast','pass','leap'];
const cubFrames=[0,16,32,48,56,72,88,104,120,136,152,168,184,200,216];
const boySheets=['hello-a','hello-b','rest-a','rest-b','salute','turn','run-a','run-b','slide','jump-a','jump-b','apple','five','wish','walk-a','walk-b'];

// Separate clips for each player let the cub react while Kavi keeps his footing.
class Player {
 constructor(canvas,invalidate,cub=false) {
   this.cub=cub;
   this.canvas=canvas;this.ctx=canvas.getContext('2d');this.invalidate=invalidate;
   this.strips=new Map();this.pending=new Set();
   this.reset();this.cover=new Image();this.cover.fetchPriority='high';
   this.cover.onload=invalidate;
   this.cover.src=cub?'world/tiger/welcome.webp':'world/kavi/welcome.webp';
 }
 reset(){
   this.direction=1;this.pivot=0;this.step=0;this.idle=0;this.greet=1;
   this.lastFrame=0;this.striding=false;this.lastPaint=null;
 }
 resize(w,h,dpr){
   this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
   this.w=w;this.h=h;this.lastPaint=null;this.lastRect=null;this.ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
   this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality="medium";
 }
 load(i,priority='low'){
   if(this.strips.has(i)||this.pending.has(i))return;
   this.pending.add(i);
   const strip=new Image();strip.fetchPriority=priority;strip.decoding='async';
   const done=()=>{
     this.pending.delete(i);if(!strip.naturalWidth)return;
     this.strips.set(i,strip);
     const limit=this.cub?9:7;
     if(this.strips.size>limit)this.strips.delete(this.strips.keys().next().value);
     this.invalidate()
   };
   strip.onload=()=>strip.decode?strip.decode().then(done,done):done();
   strip.onerror=()=>{this.pending.delete(i);this.strips.set(i,null)};
   strip.src=this.cub?(compactArt||i>4?'world/compact/':'world/tiger/')+cubSheets[i]+'.webp':
    (compactArt?'world/kavi/small/':'world/kavi/')+boySheets[i]+'.webp'
 }
 prepareMotion(){
   this.load(0,'high');this.load(1);this.load(4);this.load(2);this.load(3)
 }
 prepareTrip(target,dir){
   if(this.cub){
     for(const i of dir<0?[8,9,10]:[5,6,7])this.load(i,'auto');
     this.load(13)
   }else{
     for(const i of [5,6,7])this.load(i,'high');
     if(target===1){this.load(8);this.load(9);this.load(10)}
     if(target>=2&&target<=4)this.load([0,0,11,13,12][target]);
   }
 }
 frame({dt,chapter,still,move,dir,walkSpeed,sit=0,reach=0,jump=0,leap=1}){
   const cub=this.cub,door=chapter===0||chapter===5;
   if(still)return door?0:32;
   const moving=move>.14,acting=reach>.01||jump>.01||leap<1;
   if(moving||acting)this.idle=0;
   if(!this.pivot)this.direction=dir;
   if(!moving&&this.idle>6.66&&door)this.prepareMotion();
   if(this.idle<.15&&!moving)this.load(2);
   if(this.idle>2.45&&!moving)this.load(3);
   const greeting=!moving&&door&&!acting&&this.idle<(cub?2.59:2.23);
   this.greet=step(this.greet,+greeting,dt*(moving?10:3.1));
   const target=moving&&dir===this.direction&&this.greet<.45?1:0;
   this.pivot=step(this.pivot,target,dt*(target?5.86:6.8));
   if(!cub&&sit>.001&&dir>0)return at(clips.slide[0],sit);
   if(this.pivot>.001){
     if(this.pivot<.997){
       this.step=0;return at(cub?(this.direction>0?72:120):clips.turn[0],this.pivot)
     }
     if(cub){
       this.step+=dt*Math.min(2.4,.67+walkSpeed*.122);
       return loop(this.direction>0?88:136,this.step,32)
     }
     if(walkSpeed>5.5)this.striding=true;
     else if(walkSpeed<3.65)this.striding=false;
     this.step+=dt*Math.min(2.28,Math.max(.43,walkSpeed/(this.striding?5.26:3.42)));
     return loop(this.striding?clips.run[0]:clips.walk[0],this.step,32)
   }
   if(cub&&jump>.001)return at(200,jump);
   if(!cub&&reach>.001)return at(chapter===3?clips.wish[0]:chapter===4?clips.five[0]:clips.apple[0],reach);
   if(!cub&&leap<1)return at(clips.jump[0],leap,32);
   if(this.greet>.001&&this.greet<.999)return at(cub?56:clips.salute[0],this.greet);
   this.idle=(this.idle+dt)%(cub?8.5:7.85);
   if(this.greet>.99)return loop(0,this.idle/(cub?1.294:2.23),32);
   return loop(32,this.idle/(cub?2.82:2.64),cub?24:32)
 }
 draw(frame,x,y,height,unit,hop,still,seat=0){
   if(!this.cover.naturalWidth)return false;
   const ctx=this.ctx,cub=this.cub;
   let strip=null,off=0,iw=0,ih=0;
   const use=f=>{
     const i=cub?cubFrames.findIndex(v=>v>f)-1:Math.floor(f/16);
     if(!still)this.load(i,'auto');
     const file=this.strips.get(i);
     if(!file)return false;
     strip=file;off=cub?f-cubFrames[i]:f%16;iw=strip.naturalWidth/4;ih=iw*1.25;
     if(this.lastFrame!==f){this.strips.delete(i);this.strips.set(i,file)}
     this.lastFrame=frame=f;return true
   };
   if((still&&frame===0)||(!use(frame)&&!use(this.lastFrame))){
     frame=0;strip=this.cover;iw=strip.naturalWidth;ih=iw*1.25;off=0
   }
   const key=[frame,strip.src,Math.round(x*10),Math.round(y*10),Math.round(height*10),this.direction,Math.round(hop*100)].join('/');
   if(this.lastPaint===key)return true;
   this.lastPaint=key;
   if(this.lastRect)ctx.clearRect(...this.lastRect);
   this.lastRect=[Math.floor(x-height*.716)-2,Math.floor(y-height)-3,Math.ceil(height*1.44)+6,Math.ceil(height*1.7)+6];
   const [fx,fy,gx,gy]=(cub?feet:soles)[frame],ground=y+hop*unit;
   const facing=(!cub&&this.direction<0&&((frame>=80&&frame<=127)||frame>=224))?-1:1;
   const shade=(cx,cy,rx,ry,a)=>{
      if(a<.001)return;
      ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'rgba(55,18,76,'+a+')');grad.addColorStop(1,'rgba(73,28,94,0)');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
   };
   // Track the soft shadow under each foot independently as it lands.
   const toe=height*.001,arc=clamp(1-hop*.99);
   shade(x+.172*height,ground-.017*height,height*.466,height*.061,.22*arc);
   shade(x,ground,height*.27,height*.047,.445-.265*hop);
   for(const [dx,dy] of [[fx,fy],[gx,gy]]){
     shade(x+facing*dx*toe,ground-Math.min(11,dy)*toe,height*.104,height*.022,
       .61*clamp(1-dy*.018)*arc*(1-seat));
   }
   const sx=(off%4)*iw,sy=Math.floor(off/4)*ih,origin=cub?.935:4.6/4.97;
   ctx.save();ctx.translate(x,y);ctx.scale(facing,1);
   if(seat<.04&&hop<.36){
     ctx.save();ctx.globalAlpha=.127*arc;
     ctx.translate(0,hop*unit*1.24);ctx.scale(1,-.28);
     ctx.drawImage(strip,sx,sy,iw,ih,-height*.4,-origin*height,height*.8,height);
     ctx.restore()
   }
   ctx.drawImage(strip,sx,sy,iw,ih,-height*.4,-origin*height,height*.8,height);
   ctx.restore();return true
 }
}
export class Runner extends Player {constructor(canvas,ready){super(canvas,ready)}}
export class Tiger extends Player {constructor(canvas,ready){super(canvas,ready,true)}}
