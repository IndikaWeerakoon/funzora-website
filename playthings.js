import {
  Scene, Group, OrthographicCamera, HemisphereLight, DirectionalLight, Mesh,
  SphereGeometry, PlaneGeometry, CanvasTexture, MeshBasicMaterial, MeshPhongMaterial,
  TubeGeometry, CatmullRomCurve3, Vector3, Shape, ExtrudeGeometry, SRGBColorSpace, MathUtils
} from './vendor/three.core.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';

const pink='#ff548b',yellow='#ffbd24',aqua='#22c9e6',purple='#9862f6';
const colors=[purple,yellow,aqua];
const balls=[[-.66,-.1,-.1,.77],[.58,.26,-.25,.87],[.14,-.49,.96,.71]];
const blocks=[[0,.6,-.08,-.1],[-.62,-.57,.03,.04],[.62,-.57,.06,-.035]];
const clamp=t=>MathUtils.clamp(t,0,1);
const arc=t=>4*clamp(t)*(1-clamp(t));
const bounce=t=>t<.6?arc(t/.6):t<.87?.28*arc((t-.6)/.27):.07*arc((t-.87)/.13);
const beat=t=>Math.sin(Math.PI*t)**2*(.54+.46*Math.cos((t-.4)*5*Math.PI));
const leap=(t,i)=>bounce((t-i*.08)/.84);
const turn=t=>Math.PI*2*t*t*(3-2*t);

export function createPlaything(button, reduced){
  let canvas=button.querySelector('canvas');
  let render, active=0, awake=true, frame=0, action=-Infinity, entry=-Infinity;
  let firstDraw=true;
  let x=0,y=0,targetX=0,targetY=0,spin=0,drag=null,highlight;
  function tick(time){
    frame=0;
    if(!awake||!render)return;
    const quiet=reduced.matches;
    if(firstDraw){
      firstDraw=false;
      if(!quiet&&action===-Infinity)entry=time;
    }
    const t=quiet?1:clamp((time-action)/1350);
    const u=quiet?1:clamp((time-entry)/520);
    x=quiet?0:MathUtils.lerp(x,targetX,.16);
    y=quiet?0:MathUtils.lerp(y,targetY,.16);
    if(!drag)spin*=.88;
    // A small elastic greeting as the new toy comes into view.
    const scale=1+Math.sin(2*Math.PI*u)*.12*(1-u);
    render(active,t,scale,x*.76+(quiet?0:spin),y*.5);
    button.classList.add('rendered');
    if(!quiet&&(t<1||u<1||Math.abs(x-targetX)+Math.abs(y-targetY)>.003||(!drag&&Math.abs(spin)>.002)))request();
  }
  function request(){
    if(awake&&render&&!frame)frame=requestAnimationFrame(tick);
  }
  function fallback(){
    // The 2D renderer shares the same choreography if WebGL is unavailable.
    const fresh=canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas=fresh;
    render=paintToys(canvas);
    canvas.dataset.renderer='canvas';
    request();
  }
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) fallback();
  else {
    canvas.addEventListener('webglcontextlost',fallback,{once:true});
    const original=canvas;
    import('./vendor/three.module.min.js').then(({WebGLRenderer})=>{
      if(canvas!==original)return;
      render=makeToys(new WebGLRenderer({canvas,context,alpha:true,antialias:true}));
      canvas.dataset.renderer='webgl';
      request();
    }).catch(fallback);
  }
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||reduced.matches)return;
    drag={id:e.pointerId,x:e.clientX};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    spin=MathUtils.clamp((e.clientX-drag.x)*5/button.clientWidth,-6,6);
    request();
  });
  function release(e){
    if(drag?.id===e.pointerId){drag=null;request();}
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release);
  reduced.addEventListener('change',()=>{
    action=entry=-Infinity;targetX=targetY=spin=0;request();
  });
  return {
    select(i){active=i;entry=performance.now();action=-Infinity;request();},
    play(){
      action=performance.now();entry=-Infinity;
      clearTimeout(highlight);
      button.classList.add('pop');
      highlight=setTimeout(()=>button.classList.remove('pop'),650);
      request();
    },
    tilt(a,b){targetX=a;targetY=b;request();},
    wake(show){awake=show;if(show)request();else{cancelAnimationFrame(frame);frame=0;}}
  };
}

function makeToys(renderer){
  renderer.setSize(420,420,false);
  renderer.setClearColor(0x000000,0);
  const world=new Scene(),lens=new OrthographicCamera(-2.4,2.4,2.4,-2.4,.1,40);
  lens.position.z=9;
  const sky=new HemisphereLight(0xfffaff,0xb09bda,1.54);
  const key=new DirectionalLight(0xfff9e7,2.35);
  key.position.set(-3,5,4);
  const rim=new DirectionalLight(0xffedff,2);
  rim.position.set(3,3,-4);
  const stage=new Group();
  world.add(sky,key,rim,stage);
  const toys=Array.from({length:4},()=>new Group());
  stage.add(...toys);
  function piece(parent,geometry,color,x=0,y=0,z=0){
    const material=new MeshPhongMaterial({color,shininess:42,specular:0x78707a});
    const item=new Mesh(geometry,material);
    item.position.set(x,y,z);
    parent.add(item);
    return item;
  }
  function box(parent,w,h,d,r,color,x,y,z){
    return piece(parent,new RoundedBoxGeometry(w,h,d,3,r),color,x,y,z);
  }
  const orbs=balls.map(([x,y,z,r],i)=>piece(toys[0],new SphereGeometry(r,36,24),colors[i],x,y,z));
  const gift=toys[1],lid=new Group();
  gift.add(lid);
  function wrap(parent,w,h,cy,color){
    box(parent,w,h,w,.115,color,0,cy,0);
    box(parent,.37,h+.034,w+.048,.046,yellow,0,cy,0);
    box(parent,w+.048,h+.034,.37,.046,yellow,0,cy,0);
  }
  wrap(gift,1.77,1.35,-.38,'#fa4685');
  wrap(lid,1.92,.44,0,'#ff74aa');
  for(const side of [-1,1]){
    const curve=new CatmullRomCurve3([[0,.32,0],[.44,.78,0],[.75,.68,0],[.64,.42,0],[.11,.33,0]]
      .map(([x,y,z])=>new Vector3(x*side,y,z)));
    piece(lid,new TubeGeometry(curve,32,.105,10),yellow);
  }
  piece(lid,new SphereGeometry(.23,16,14),yellow,0,.38,.06);
  const cubes=blocks.map(([x,y,z],i)=>{
    const cube=box(toys[2],1.18,1.18,1.18,.16,[pink,purple,aqua][i],x,y,z);
    const label=document.createElement('canvas');
    label.width=label.height=128;
    const ctx=label.getContext('2d');
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 106px Arial, sans-serif';
    ctx.fillStyle='white';ctx.fillText('ABC'[i],64,70);
    const texture=new CanvasTexture(label);texture.colorSpace=SRGBColorSpace;
    const letter=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({map:texture,transparent:true}));
    letter.position.z=.595;cube.add(letter);
    return cube;
  });
  const outline=new Shape();
  outline.moveTo(0,-1.02);
  outline.bezierCurveTo(.33,-.72,1.08,-.12,1.08,.43);
  outline.bezierCurveTo(1.08,1.05,.42,1.26,0,.65);
  outline.bezierCurveTo(-.42,1.26,-1.08,1.05,-1.08,.43);
  outline.bezierCurveTo(-1.08,-.12,-.33,-.72,0,-1.02);
  const heartGeometry=new ExtrudeGeometry(outline,{depth:.25,bevelEnabled:true,bevelSize:.2,bevelThickness:.36,bevelSegments:10,curveSegments:22});
  heartGeometry.center();
  const heart=piece(toys[3],heartGeometry,pink);
  heart.rotation.z=-.16;
  return (i,t,size,yaw,pitch)=>{
    for(const [j,group] of toys.entries())group.visible=j===i;
    stage.rotation.set((i===0?0:i===3 ? .04 : .25)+pitch,(i===0?0:-.32)+yaw,0);
    stage.position.y=-.66;
    stage.scale.setScalar(size);
    if(i===0){
      orbs.forEach((orb,j)=>{
        const h=leap(t,j);
        orb.position.y=balls[j][1]+h*(j===1?1.53:1.35);
        orb.position.x=balls[j][0]+(j-1)*h*.22;
      });
    }else if(i===1){
      const pop=bounce(t);
      lid.position.set(.32*pop,.46+1.06*pop,0);
      lid.rotation.z=-.37*pop;
      gift.rotation.z=.06+Math.sin(t*Math.PI*5)*.065*pop;
    }else if(i===2){
      cubes.forEach((cube,j)=>{
        const h=leap(t,j),u=clamp((t-j*.08)/.84);
        cube.position.set(blocks[j][0]*(1+.44*h),blocks[j][1]+h*(j===0?1.25:.85),blocks[j][2]);
        cube.rotation.set(0,turn(u)*(j===1?-1:1),blocks[j][3]+h*.42);
      });
    }else{
      const pulse=beat(t);
      heart.scale.setScalar(1+.215*pulse);
      heart.position.y=.35*pulse;
      heart.rotation.y=Math.sin(t*Math.PI*4)*.42*arc(t);
    }
    renderer.render(world,lens);
  };
}

function paintToys(canvas){
  canvas.width=canvas.height=420;
  const ctx=canvas.getContext('2d');
  function gloss(x,y,r,color,shade){
    const gradient=ctx.createRadialGradient(x-r*.38,y-r*.51,r*.045,x-r*.23,y-r*.29,r*1.31);
    gradient.addColorStop(0,'#fffcfa');
    gradient.addColorStop(.24,color);
    gradient.addColorStop(.52,color);
    gradient.addColorStop(1,shade);
    return gradient;
  }
  function box(x,y,w,h,color,shade){
    ctx.beginPath();ctx.roundRect(x,y+.09,w,h,.115);ctx.fillStyle=shade;ctx.fill();
    const g=ctx.createLinearGradient(x,y,x+.18*w,y+h);
    g.addColorStop(0,'#ffefec');g.addColorStop(.18,color);g.addColorStop(.85,color);g.addColorStop(1,shade);
    ctx.beginPath();ctx.roundRect(x,y,w,h,.115);ctx.fillStyle=g;ctx.fill();
  }
  return (i,t,size,yaw,pitch)=>{
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,420,420);
    ctx.translate(210,268);ctx.scale(87.5*size,87.5*size);ctx.rotate(.14*Math.sin(yaw));
    ctx.transform(.68+.32*Math.cos(yaw),0,.14*Math.sin(yaw),1,Math.sin(yaw)*.2,pitch*.24);
    if(i===0){
      balls.forEach(([x,y,z,r],j)=>{
        const cy=-y-leap(t,j)*1.46,cx=x+Math.sin(yaw)*z*.3;
        ctx.fillStyle=gloss(cx,cy,r,['#c197ff','#ffdf42','#4de5f4'][j],['#7833d8','#f58c0c','#0695c5'][j]);
        ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
      });
    }else if(i===1){
      const pop=bounce(t);
      ctx.rotate(-.12);
      box(-.94,-.47,1.88,1.58,'#ff679a','#c3256b');
      box(-.19,-.47,.38,1.58,'#ffdb39','#f29400');
      ctx.translate(.32*pop,-.46-1.15*pop);ctx.rotate(.38*pop);
      ctx.lineWidth=.2;ctx.strokeStyle='#ffb11b';ctx.beginPath();
      for(const j of [-1,1]){
        ctx.moveTo(0,-.32);
        ctx.bezierCurveTo(j*.91,-1.64,j*1.12,-.22,0,-.32);
      }
      ctx.stroke();box(-1.05,-.25,2.1,.49,'#ff90b4','#ec4278');
      box(-.2,-.35,.4,.59,'#ffdf49','#f5a614');
    }else if(i===2){
      blocks.forEach(([x,y,z,a],j)=>{
        const h=leap(t,j);
        ctx.save();ctx.translate(x*(1+.48*h),-y-h*(j===0?1.26:.88));
        ctx.rotate(-a+.21*h+turn(clamp((t-j*.08)/.84))*(j===1?-1:1));
        box(-.58,-.58,1.16,1.16,[pink,purple,aqua][j],['#ca2260','#6732c6','#078bb6'][j]);
        ctx.font='bold .84px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('ABC'[j],0,.29);ctx.restore();
      });
    }else{
      const pulse=beat(t);
      ctx.translate(0,-pulse*.32);ctx.rotate(.14);ctx.scale(1+.25*pulse,1+.25*pulse);
      ctx.fillStyle=gloss(-.15,0,1.25,'#ff79a0','#d6155c');
      ctx.beginPath();ctx.moveTo(0,1.18);
      ctx.bezierCurveTo(2.65,-.56,.74,-1.89,0,-.8);
      ctx.bezierCurveTo(-.74,-1.89,-2.65,-.56,0,1.18);
      ctx.fill();
    }
  };
}
