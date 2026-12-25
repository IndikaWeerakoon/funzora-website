import {WebGLRenderer,Scene,OrthographicCamera,Mesh,CanvasTexture,MeshStandardMaterial,AmbientLight,DirectionalLight,SRGBColorSpace} from '../vendor/three.module.min.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';

export function createBlocks(desk,toys){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)return;
 const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
 const scene=new Scene(),camera=new OrthographicCamera(-100,100,50,-50,1,500);
 camera.position.z=240;
 const sun=new DirectionalLight(0xfff4eb,2.1);
 sun.position.set(-2,4,5);
 scene.add(sun,new AmbientLight(0xf5f3ff,1.85));
 const shape=new RoundedBoxGeometry(24.45,24.45,24.45,4,3.2);
 const meshes=toys.map(({i,img})=>{
  const surface=document.createElement('canvas');surface.width=surface.height=256;
  const ctx=surface.getContext('2d');
  ctx.fillStyle=['#ff5276','#11c1be','#9560e7'][i];ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#fff';ctx.font='500 174px Fredoka, sans-serif';ctx.textAlign='center';
  ctx.shadowColor='#48277a88';ctx.shadowOffsetY=6;ctx.shadowBlur=5;
  ctx.fillText('ABC'[i],128,182);
  const texture=new CanvasTexture(surface);texture.colorSpace=SRGBColorSpace;
  const mesh=new Mesh(shape,new MeshStandardMaterial({map:texture,roughness:.46}));
  scene.add(mesh);img.style.opacity='0';return mesh;
 });
 desk.append(canvas);
 function draw(){
  toys.forEach(({pos,turn,lift,el},i)=>{
   const mesh=meshes[i];
   mesh.position.set((pos.x-50)*camera.right/50,50-pos.y,lift*42);
   mesh.rotation.set(el.disabled?.025:.125,(el.disabled?.04:[.22,-.13,-.25][i])+turn*1.7,-turn);
   mesh.scale.setScalar(1+lift*.07);
  });
  renderer.render(scene,camera);
 }
 function resize(){
  if(!desk.clientHeight)return;
  camera.right=desk.clientWidth*50/desk.clientHeight;camera.left=-camera.right;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(desk.clientWidth,desk.clientHeight,false);draw();
 }
 const observer=new ResizeObserver(resize);observer.observe(desk);resize();
 canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;toys.forEach(t=>t.img.style.opacity='1')});
 function dispose(){
  observer.disconnect();shape.dispose();
  for(const mesh of meshes){mesh.material.map.dispose();mesh.material.dispose()}
  renderer.dispose();renderer.forceContextLoss();canvas.remove();
 }
 return {draw,dispose};
}
