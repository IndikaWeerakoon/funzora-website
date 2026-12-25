import views from './toys.js';
const turn=Math.PI*2;
const wrap=(value,n)=>((value%n)+n)%n;
function pose(o,type,n){
  const y=o.rotation.y;
  switch(type){
    case 'spin': return wrap(Math.round((y+.331)*n/turn),n);
    case 'cake': return +(o.children.at(-1).scale.y<.5);
    case 'host': return Math.round((o.children[0].children[0].rotation.x-.179)*60);
    default: return 0
  }
}
// Keep the playroom responsive without WebGL. Geometry is rendered in advance,
// while the camera, depth, trajectories and touch reactions remain live.
export async function layers2d(canvas,root,camera,layers){
 const atlas=new Image();
 await new Promise((resolve,reject)=>{
  atlas.onload=resolve;atlas.onerror=reject;atlas.src='world/toys.webp'
 });
 const ctx=canvas.getContext('2d');
 canvas.dataset.mode='layers';
 let w=0,h=0;
 function resize(a,b){w=canvas.width=a;h=canvas.height=b}
 function draw(){
    ctx.clearRect(0,0,w,h);
    root.updateMatrixWorld();
    const unit=w/(camera.right-camera.left);
    const sn=Math.sin(camera.rotation.x),cs=Math.cos(camera.rotation.x);
    for(const {o,key,frameType:type,angles} of layers){
      if(!o.visible||o.scale.x<.0011||!o.parent.visible||(o.parent.parent&&!o.parent.parent.visible))continue;
      const ar=o.matrixWorld.elements;
      const cx=(ar[12]-camera.left)*unit,cy=(camera.top-cs*ar[13]-sn*ar[14])*unit;
      if(cx< -unit*3.6||cx>w+unit*3.6)continue;
      const idx=Math.max(0,Math.min(angles-1,pose(o,type,angles)));
      const [x,y,sw,sh,dx,dy,scale]=views[key][idx];
      const k=unit*o.scale.x/scale;
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(-o.rotation.z-(type==='ribbon'?o.parent.rotation.z:0));
      ctx.drawImage(atlas,x,y,sw,sh,dx*k,dy*k,sw*k,sh*k);
      ctx.restore()
    }
 }
 return {gpu:false,cached:true,resize,draw}
}
