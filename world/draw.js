import {Matrix3,Matrix4,ShaderMaterial,BufferAttribute} from '../vendor/three.core.min.js';

// The WebGL and software paths share the Three.js graph and vertex attributes.
export function paint(o){
 const g=o.geometry;
 if(g.attributes.ink)return;
 const n=g.attributes.position.count;
 const c=o.material.color.clone().convertLinearToSRGB();
 const rgb=new Float32Array(n*3);
 for(let i=0;i<n;i++)c.toArray(rgb,i*3);
 g.setAttribute('ink',new BufferAttribute(rgb,3));
 g.setAttribute('gloss',new BufferAttribute(new Float32Array(n).fill(o.material.userData.gloss??.38),1));
}
export async function painter(canvas,root,camera,layers){
 root.traverse(o=>{if(o.isMesh)paint(o)});
 let gl;
 try{gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})}catch{}
 if(gl){
  try{
   const {WebGLRenderer}=await import('../vendor/three.module.min.js');
   const r=new WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
   const m=new ShaderMaterial({
    vertexShader:`
     attribute vec3 ink;
     attribute float gloss;
     varying vec3 rgb;
     void main(){
      vec3 n=normalize(normalMatrix*normal);
      float up=n.y*.977+n.z*.213;
      float d=max(0.,dot(n,vec3(-.41,.615,.675)));
      float spec=pow(max(0.,dot(n,vec3(-.225,.335,.915))),26.);
      float rim=pow(max(0.,1.-max(0.,n.z)),3.);
      float edge=max(0.,dot(n,vec3(.84,.52,-.16)));
      rgb=ink*(.827+.076*up+.23*d+.054*edge);
      rgb+=vec3(1.,.94,.98)*(.013+.019*max(0.,up)+.10*rim+.16*edge*edge*edge+gloss*.59*spec);
      if(gloss<0.)rgb=ink;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader:'varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}'
   });
   root.traverse(o=>{if(o.isMesh)o.material=m});
   r.setClearColor(0,0);canvas.dataset.mode='webgl';
   return {gpu:true,resize:(w,h)=>r.setSize(w,h,false),draw:()=>r.render(root,camera)}
  }catch{
   const copy=canvas.cloneNode(false);canvas.replaceWith(copy);canvas=copy;
  }
 }
 if(layers){try{const {layers2d}=await import("./layers.js");return await layers2d(canvas,root,camera,layers)}catch{}}
 return software(canvas,root,camera)
}

// Orthographic triangle rasterizer for browsers without WebGL2.
export function software(canvas,root,camera){
 const ctx=canvas.getContext('2d',{alpha:true});
 canvas.dataset.mode='cpu';
 const mv=new Matrix4(),normal=new Matrix3();
 let w,h,image,rgba,depth,buf=new Float32Array(65536),sx,sy,dx,dy;
 function resize(width,height){
  w=canvas.width=width;h=canvas.height=height;
  image=ctx.createImageData(w,h);rgba=image.data;depth=new Float32Array(w*h)
 }
 function draw(){
  root.updateMatrixWorld();camera.updateMatrixWorld();
  sx=w/(camera.right-camera.left);sy=h/(camera.top-camera.bottom);
  dx=-camera.left*sx;dy=camera.top*sy;
  rgba.fill(0);depth.fill(-1e6);
  root.traverseVisible(object);
  ctx.putImageData(image,0,0)
 }
 function object(o){
  if(!o.isMesh)return;
  const geo=o.geometry,att=geo.attributes;
  const pos=att.position.array,nor=att.normal.array,rgb=att.ink.array,material=att.gloss.array;
  mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);normal.getNormalMatrix(mv);
  const m=mv.elements,n=normal.elements;
  if(pos.length*2>buf.length)buf=new Float32Array(pos.length*2);
  const b=buf;
  for(let i=0;i<pos.length;i+=3){
   const j=2*i,x=pos[i],y=pos[i+1],z=pos[i+2];
   b[j]=dx+sx*(m[0]*x+m[4]*y+m[8]*z+m[12]);
   b[j+1]=dy-sy*(m[1]*x+m[5]*y+m[9]*z+m[13]);
   b[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   let X=n[0]*nor[i]+n[3]*nor[i+1]+n[6]*nor[i+2],
       Y=n[1]*nor[i]+n[4]*nor[i+1]+n[7]*nor[i+2],
       Z=n[2]*nor[i]+n[5]*nor[i+1]+n[8]*nor[i+2];
   const inv=1/Math.sqrt(X*X+Y*Y+Z*Z+1e-12);
   X*=inv;Y*=inv;Z*=inv;
   const up=Y*.977+Z*.213,gloss=material[i/3];
   const d=Math.max(0,-.41*X+.615*Y+.675*Z),edge=Math.max(0,.84*X+.52*Y-.16*Z);
   const rim=1-Math.max(0,Z),s=Math.max(0,-.225*X+.335*Y+.915*Z),s2=s*s,s4=s2*s2,s8=s4*s4;
   const v=gloss<0?1:.827+.076*up+.23*d+.054*edge;
   const l=gloss<0?0:.013+.019*Math.max(0,up)+.10*rim*rim*rim+.16*edge*edge*edge+gloss*.59*s8*s8*s8*s2;
   b[j+3]=(rgb[i]*v+l)*255;
   b[j+4]=(rgb[i+1]*v+l*.94)*255;
   b[j+5]=(rgb[i+2]*v+l*.98)*255
  }
  const ix=geo.index?.array;
  if(ix)for(let k=0;k<ix.length;k+=3)tri(6*ix[k],6*ix[k+1],6*ix[k+2]);
  else for(let k=0;k<pos.length*2;k+=18)tri(k,k+6,k+12)
 }
 function tri(a,b,c){
  const f=buf,ax=f[a],ay=f[a+1],bx=f[b],by=f[b+1],cx=f[c],cy=f[c+1];
  const ar=(cx-ax)*(by-ay)-(cy-ay)*(bx-ax);
  if(ar<=.00001)return;
  const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),
        top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
  if(left>right||top>bottom)return;
  const U=(ay-cy)/ar,V=(by-ay)/ar;
  for(let y=top;y<=bottom;y++){
   let u=(left+.5-ax)*U+(y+.5-ay)*(cx-ax)/ar,v=(left+.5-ax)*V-(y+.5-ay)*(bx-ax)/ar;
   for(let x=left;x<=right;x++,u+=U,v+=V){
    const l=1-u-v;
    if(l<-.00001||u<-.00001||v<-.00001)continue;
    let p=y*w+x,z=l*f[a+2]+u*f[b+2]+v*f[c+2];
    if(z<=depth[p])continue;
    depth[p]=z;p*=4;
    rgba[p]=l*f[a+3]+u*f[b+3]+v*f[c+3];rgba[p+1]=l*f[a+4]+u*f[b+4]+v*f[c+4];
    rgba[p+2]=l*f[a+5]+u*f[b+5]+v*f[c+5];rgba[p+3]=255
   }
  }
 }
 return {gpu:false,resize,draw}
}
