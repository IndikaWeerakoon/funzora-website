import {Group,BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial} from '../vendor/three.core.min.js';
export function group(parent,x=0,y=0,z=0){
 const g=new Group(); g.position.set(x,y,z);parent.add(g);return g
}
// Local coordinate systems for the characters' heads, legs, arms and eyes.
export function skeleton(parent,i,bind=false){
 const root=group(parent),adult=i>=2,side=[-1,1],limbs=[],eyes=[],bones=[];
 const joint=(parent,x,y,z)=>{const j=group(parent,x,y,z);bones.push(j);return j};
 if(i===1){
  bones.push(root);
  for(const s of side) eyes.push(joint(root,.337*s,.043,.315));
  for(const s of side){
   const arm=joint(root,.642*s,-.252,.015),leg=joint(root,.236*s,-.52,0);
   if(bind)arm.rotation.z=s<0?-2.3:.6;
   limbs.push({s,arm,leg})
  }
  if(bind){root.rotation.y=-.28;root.position.y=2.3;root.scale.setScalar(1.67)}
  return {root,eyes,limbs,bones}
 }
 const hip=joint(root,0,adult?1.543:1.34,0),body=joint(hip),head=joint(body,0,adult?2.1:1.77,.035);
 if(adult){head.scale.setScalar(.838);body.scale.y=1.12}
 if(bind){root.rotation.y=adult?-.53:.48;head.rotation.y=-.12}
 for(const s of side) eyes.push(adult?joint(head,.363*s,-.024,.736):joint(head,.257*s,-.093,.596));
 for(const s of side){
  const arm=joint(body,(adult?.436:.361)*s,adult?.846:.879,0),elbow=joint(arm,0,adult?-.42:-.466,0),hand=joint(elbow,0,adult?-.372:-.402,0);
  const thigh=joint(hip,(adult?.236:.204)*s,.029,0),knee=joint(thigh,0,adult?-.47:-.566,0),ankle=joint(knee,0,adult?-.46:-.586,0);
  if(adult){arm.scale.y=1.23;thigh.scale.y=1.42}
  if(bind){arm.rotation.z=.37*s;elbow.rotation.x=s<0?-.65:-.5;thigh.rotation.x=s<0?-.41:.32}
  limbs.push({s,arm,elbow,hand,thigh,knee,ankle})
 }
 if(!adult)eyes.forEach((eye,j)=>eye.rotation.y=(j?1:-1)*.344);
 const hair=adult?null:joint(head);
 return {root,hip,body,head,eyes,limbs,bones,hair}
}
export async function actorData(id){
 const r=await fetch(new URL('actor-'+id+'.bin',import.meta.url));
 if(!r.ok)throw new Error('Actor unavailable');
 return r.arrayBuffer()
}
// Each file contains one indexed colour mesh per joint. Both renderers use
// the same compact vertex data, including self-shadowing from the original pose.
export function assemble(parent,id,buffer){
 const actor=skeleton(parent,id);
 let at=0;
 const data=new DataView(buffer);
 for(const bone of actor.bones){
  const count=data.getUint16(at,true),n=data.getUint16(at+2,true);at+=4;
  const p=new Float32Array(count*3),norm=p.slice(),rgb=p.slice(),gloss=new Float32Array(count);
  for(let i=0;i<count;i++,at+=14){
   for(let k=0;k<3;k++){
    p[3*i+k]=data.getInt16(at+k*2,true)/8000;
    norm[3*i+k]=data.getInt8(at+6+k)/127;
    rgb[3*i+k]=data.getUint8(at+9+k)/255;
   }
   gloss[i]=data.getInt8(at+12)/100;
   if(id===3&&rgb[3*i+2]>.46&&rgb[3*i]<.87&&rgb[3*i+2]>rgb[3*i+1]*1.12){
    rgb[3*i]=.99;rgb[3*i+1]=.52;rgb[3*i+2]=.53;
   }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(p,3));
  geo.setAttribute('normal',new BufferAttribute(norm,3));
  geo.setAttribute('ink',new BufferAttribute(rgb,3));
  geo.setAttribute('gloss',new BufferAttribute(gloss,1));
  geo.setIndex(new BufferAttribute(new Uint16Array(buffer,at,n),1));at+=n*2;
  bone.add(new Mesh(geo,new MeshBasicMaterial()))
 }
 if(id>=2){actor.head.position.y=1.974;for(const {arm} of actor.limbs)arm.scale.y=1.35}
 if(id===1)for(const {s,arm} of actor.limbs)arm.position.set(.612*s,-.23,.184);
 return actor
}
