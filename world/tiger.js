import feet from './stance.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const step=(v,target,amt)=>v+Math.sign(target-v)*Math.min(amt,Math.abs(target-v));
const names=['wave-1','wave-2','rest-1','rest-2','salute','turn','stride-1','stride-2','turn-back','reverse-1','reverse-2','coast','pass','leap'];
const from=[0,16,32,48,56,72,88,104,120,136,152,168,184,200,216];
const runFrame=(base,t,n=16)=>base+Math.round(clamp(t)*(n-1));
const cycle=(base,t,n)=>base+Math.floor(((t%1+1)%1)*n);
const sceneCover='world/tiger/';
export const compactArt=innerWidth<740||navigator.connection?.saveData||navigator.deviceMemory<=3;
export class Tiger {
 constructor(canvas,invalidate) {
   this.canvas=canvas;this.ctx=canvas.getContext('2d');this.invalidate=invalidate;
   this.strips=new Map();this.pending=new Set();
   this.reset();this.cover=new Image();this.cover.fetchPriority='high';
   this.cover.onload=invalidate;this.cover.src=sceneCover+'welcome.webp'
 }
 reset(){
   this.direction=1;this.pivot=0;this.step=0;this.idle=0;this.greet=1;
   this.lastFrame=0
 }
 resize(w,h,dpr){
   this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
   this.w=w;this.h=h;this.ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
   this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality="medium";
 }
 load(i,priority='low'){
   if(this.strips.has(i)||this.pending.has(i))return;
   this.pending.add(i);
   const strip=new Image();strip.fetchPriority=priority;strip.decoding='async';
   const done=()=>{
     if(!strip.naturalWidth)return;
     this.strips.set(i,strip);this.pending.delete(i);
     // Release decoded sheets that are distant from the active sequence.
     const limit=compactArt?10:8;
     if(this.strips.size>limit)this.strips.delete(this.strips.keys().next().value);
     this.invalidate()
   };
   strip.onload=()=>strip.decode?strip.decode().then(done,done):done();
   strip.onerror=()=>{this.pending.delete(i);this.strips.set(i,null)};
   strip.src=(compactArt?'world/compact/':sceneCover)+names[i]+'.webp'
 }
 prepareMotion(){
   this.load(0,'high');this.load(1);this.load(4);this.load(2);this.load(3)
 }
 prepareTrip(target,dir){
   for(let i of (dir<0?[8,9,10]:[5,6,7]))this.load(i,'auto');
   if(target===1)this.load(11);
   if(target===2||target===4||target===3)this.load(12);
   this.load(13)
 }
 // A turn is a separate movement, so changing direction never mirrors the logo.
 sample({dt,chapter,still,move,dir,walkSpeed,sit,reach,jump}){
   if(still)return chapter===0||chapter===5?0:32;
   const moving=move>.14;
   if(!moving&&this.idle>6.7&&(chapter===0||chapter===5))this.prepareMotion();
   if(this.idle<.15&&!moving)this.load(2);
   if(this.idle>3&&!moving)this.load(3);
   if(!this.pivot)this.direction=dir;
   this.greet=step(this.greet,+(!moving&&(chapter===0||chapter===5)&&this.idle<2.35&&jump<.02),dt*(moving?7.8:2.45));
   const pivotTarget=moving&&dir===this.direction&&this.greet<.32?1:0;
   this.pivot=step(this.pivot,pivotTarget,dt*(pivotTarget?4.15:4.6));
   if(moving)this.idle=0;
   if(sit>.025&&this.direction>0)return runFrame(168,sit);
   if(this.pivot>.001){
     if(this.pivot<.995){
       this.step=0;
       return runFrame(this.direction>0?72:120,this.pivot)
     }
     this.step+=dt*Math.min(1.86,.88+walkSpeed*.054);
     return cycle(this.direction>0?88:136,this.step,32)
   }
   if(reach>.01)return runFrame(184,reach);
   if(jump>.01)return runFrame(200,jump);
   if(this.greet>.001&&this.greet<.999)return runFrame(56,this.greet);
   this.idle=(this.idle+dt)%7.7;
   if(this.greet>=.999)return cycle(0,this.idle/1.175,32);
   return cycle(32,(this.idle-2.35)/2.675,24)
 }
 draw(frame,x,y,height,worldUnit,hop,still){
   if(!this.cover.naturalWidth)return false;
   const ctx=this.ctx;let strip=null,off=0,iw=0,ih=0;
   const use=f=>{
     const i=from.findIndex(v=>v>f)-1;
     if(!still)this.load(i,'auto');
     const file=this.strips.get(i);
     if(!file)return false;
     strip=file;off=f-from[i];iw=strip.naturalWidth/4;ih=iw*1.25;
     if(this.lastFrame!==f){this.strips.delete(i);this.strips.set(i,file)}
     this.lastFrame=frame=f;return true
   };
   if((still&&frame===0)||(!use(frame)&&!use(this.lastFrame))){
     frame=0;strip=this.cover;iw=strip.naturalWidth;ih=iw*1.25;off=0
   }
   ctx.clearRect(0,0,this.w,this.h);
   const [fx,fy,gx,gy]=feet[frame],ground=y+hop*worldUnit;
   const shade=(cx,cy,rx,ry,a)=>{
      if(a<.001)return;
      ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'rgba(64,24,70,'+a+')');grad.addColorStop(1,'rgba(70,15,90,0)');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
   };
   shade(x,ground,height*.286,height*.057,.35-hop*.21);
   for(const [dx,dy] of [[fx,fy],[gx,gy]]){
     shade(x+dx*height/1000,ground-Math.min(6,dy)*height/1000,height*.096,height*.019,
       .49*clamp(1-dy*.021)*clamp(1-hop*1.55));
   }
   ctx.drawImage(strip,(off%4)*iw,Math.floor(off/4)*ih,iw,ih,x-height*.4,y-height*.935,height*.8,height);
   return true
 }
}
