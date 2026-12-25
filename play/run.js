import {PerspectiveCamera,Vector3} from '../vendor/three.core.min.js';
const paths=[['#a482ed','#baa2f3','#ffd15f'],['#49bad5','#77d5e8','#f8a4cb'],['#dc9757','#edb67d','#57d09b'],['#e980b2','#f9abcb','#ffd683'],['#8151cb','#a67fe8','#54dfcc']];
const rainbow=['#ff6c88','#ffa731','#ffe266','#72d8ac','#48b6ec','#a675ef'];
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function course(i){
 const rows=[],spacing=[5.4,5.1,4.8,4.6,4.35][i],length=92+i*22;
 for(let k=0;k*spacing<length-14;k++){
 const z=9+k*spacing,lane=[0,0,1,1,0,-1,-1,0,1,0,-1,0][k%12];
 rows.push({z,lane,type:'star'});
 if(k>=2&&(i>=2||k%2===0))rows.push({z,lane:lane===0?(k%4<2?-1:1):0,type:i===1?'ball':i===2?'box':i===3?'gift':'bar'});
 if(i>=3&&k%3===0&&k>0&&lane!==0)rows.push({z,lane:-lane,type:'box'});
 if(i===4&&k%8===4)rows.push({z:z+spacing/2,lane,type:'bar'});
 }
 return {rows,length};
}
export function mount({view,i,heading,guide,complete,signal,speak,read,store,motion}){
 view.innerHTML='<div class="run-track"><canvas tabindex="0" aria-label="Three-lane playground. Use left and right, space to jump, or tap obstacles to clear them."></canvas><div class="run-hud"><b><img alt="" src="world/tiger/peek.webp">★ <span>0</span></b><div class="progress"><i></i></div><button class="pause" aria-label="Pause run" hidden>Ⅱ</button></div><div class="run-intro"><button class="action start">Start run</button></div><div class="point" aria-hidden="true"></div></div><div class="tools">'+heading+guide('Grab stars! Jump or tap to clear toys.')+'<div class="run-best"></div><div class="run-pad"><button class="direction d1" aria-label="Move left"><i></i></button><button class="action jump">Jump</button><button class="direction d3" aria-label="Move right"><i></i></button></div><button class="soft retry">Restart</button></div>';
 const $=s=>view.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),intro=$('.run-intro'),start=$('.start'),pause=$('.pause');
 const camera=new PerspectiveCamera(54,1,.1,150),vec=new Vector3();const atlas=new Image(),logo=new Image();
 const hall=new Image(),gift=new Image();const [base,light,trim]=paths[i];
 let W,H,dpr,frame,rows,length,dist,lane,x,t,jumpAt,score,mode,last,hurt,tipTime,down,hitAreas=[],stars;
 const scoreEl=$('.run-hud span'),bar=$('.run-hud i');
 const speed=(4.65+i*.49)*(motion.matches?.8:1);
 function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return;
 dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 camera.aspect=W/H;camera.fov=W/H<1?Math.min(85,54*H/W):54;camera.updateProjectionMatrix();draw()
 }
 const curve=z=>motion.matches?0:(.8+i*.24)*Math.sin(z*.105)+.65*Math.sin(z*.18);
 function project(l,y,z){
  const offset=curve(z)-curve(dist);
  vec.set(l+offset,y,-(z-dist)).project(camera);
  return {x:(1+vec.x)*W/2,y:(1-vec.y)*H/2,u:H*camera.projectionMatrix.elements[5]/(2*(5+z-dist))};
 }
 function poly(p,c,edge){
  ctx.beginPath();for(const v of p)ctx.lineTo(v.x,v.y);ctx.closePath();ctx.fillStyle=c;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke()}
 }
 function oval(x,y,a,b,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,Math.abs(a),Math.abs(b),0,0,Math.PI*2);ctx.fill()}
 function rect(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function strip(a,b,l,r,c){poly([project(l,0,a),project(l,0,b),project(r,0,b),project(r,0,a)],c)}
 function ball(p,r,c){
 const a=p.u*r,g=ctx.createRadialGradient(p.x-a*.33,p.y-a*.35,0,p.x,p.y,a);
 g.addColorStop(0,'#fffeef');g.addColorStop(.38,c);g.addColorStop(.83,c);g.addColorStop(1,'#693889');oval(p.x,p.y,a,a,g)
 }
 function star(p,size){
 const r=p.u*size;ctx.save();ctx.translate(p.x,p.y);ctx.scale(.82+.18*Math.cos(t*5),1);
 const g=ctx.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#fffbc9');g.addColorStop(.44,'#ffe540');g.addColorStop(1,'#ff9400');
 const pts=Array.from({length:10},(_,k)=>{const a=k*Math.PI/5,q=r*(k%2?.55:1);return{x:Math.sin(a)*q,y:-Math.cos(a)*q}});
 ctx.shadowColor='#ffaf16';ctx.shadowBlur=Math.min(12,r*.5);poly(pts,g,'#fff7cc');ctx.shadowBlur=0;oval(-r*.18,-r*.21,r*.13,r*.11,'#fff');ctx.restore()
 }
 function arch(z,finish){
 const p=project(0,0,z),u=p.u;
 for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(p.x-(3.43-k*.11)*u,p.y);ctx.arc(p.x,p.y-u*1.65,u*(3.43-k*.11),Math.PI,Math.PI*2);ctx.lineTo(p.x+(3.43-k*.11)*u,p.y);ctx.lineWidth=u*.13;ctx.strokeStyle=rainbow[k];ctx.stroke()}
 if(finish||z===18||(i===4&&z%60===3)){
 rect(p.x-1.4*u,p.y-u*4.95,2.8*u,u, .23*u,'#fffaf1');
 if(logo.naturalWidth)ctx.drawImage(logo,p.x-1.29*u,p.y-u*4.9,2.58*u,.86*u)}
 }
 function scenery(z,k){
 const theme=i===4?k%4:i;
 for(const s of [-1,1]){
 const p=project(3.46*s,0,z),u=p.u,c=rainbow[(k+(s===1?2:0))%6];
 rect(p.x-u*.12,p.y-u*.85,u*.24,u*.86,u*.1,c);ball(project(3.46*s,.79,z),.15,'#ffec8d');
 const b=project(4.55*s,0,z);if(b.x<-u*2||b.x>W+u*2)continue;
 if(theme===1){for(let j=0;j<6;j++)ball(project(s*(3.95+j%3*.58),.33+Math.floor(j/3)*.51,z+.26*(j%2)),.38,rainbow[(k+j)%6])}
 else if(theme===2){
 rect(b.x-u,b.y-1.6*u,2*u,1.6*u,.12*u,'#ffd687');
 rect(b.x-.94*u,b.y-1.35*u,1.88*u,.81*u,.09*u,'#ffe8c9');
 for(let j=0;j<6;j++)rect(b.x-u+j*u/3,b.y-1.94*u,u/3,u*.61,u*.12,j%2?'#fff6de':'#ff727c');
 for(let j=0;j<4;j++)ball(project(s*4.55-.57+j*.38,.7,z),.19,rainbow[(j+k)%4])
 }else if(theme===3){
 for(let j=-1;j<=1;j++){const v=project(4.28*s+j*.36,1.9+(j===0?.59:0),z);
 ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(v.x,v.y);ctx.lineWidth=Math.max(1,.02*u);ctx.strokeStyle='white';ctx.stroke();ball(v,.39,rainbow[(k+j+6)%6])}
 }else{
 const dy=2.1+(k%3)*.67;rect(b.x-u*.55,b.y-u*dy,u*1.1,u*dy,.25*u,c);
 for(let m=1;m<=3;m++)rect(b.x-u*.55,b.y-u*dy*m/4,u*1.1,u*.08,.03*u,'#ffffff80');
 ball(project(s*4.55,dy,z),.55,trim)
 }
 }
 if(k%5===1&&z<length-5)arch(z,false)
 }
 function obstacle(o,p){
 const u=p.u,v=p.x,y=p.y;
 hitAreas.push({o,x:v,y:y-.43*u,r:Math.max(24,u*.76)});
 if(o.type==='ball'){ball(project(o.lane*1.83,.55+Math.abs(Math.sin(t*3))*.18,o.z),.56,'#ff7fbb');return}
 if(o.type==='box'&&gift.naturalWidth){ctx.drawImage(gift,v-.57*u,y-u*1.09,1.14*u,1.14*u);return}
 const h=o.type==='gift'?1.08:.76;
 const g=ctx.createLinearGradient(0,y-u*h,0,y);
 rect(v-.72*u,y-u*(h-.08),1.44*u,u*h,.12*u,'#90284e');g.addColorStop(0,'#ffb2c0');g.addColorStop(.22,'#ff6989');g.addColorStop(1,'#c73f6f');
 rect(v-.723*u,y-u*h,u*1.446,u*h,.115*u,g);
 if(o.type==='gift'){rect(v-u*.11,y-u*h,.22*u,h*u,0,'#ffef95');rect(v-u*.72,y-u*.81,1.44*u,.15*u,0,'#ffef95')}
 else for(let j=-1;j<=1;j++){const a=v+j*.41*u;poly([{x:a-.17*u,y:y-.11*u},{x:a+.08*u,y:y-.65*u},{x:a+.26*u,y:y-.65*u},{x:a+.015*u,y:y-.11*u}],'#fffadd')}
 }
 function draw(){
 if(!W||!H||!rows||signal.aborted)return;
 const ratio=W/H;
 const eye=ratio<1?6.1:5;
 camera.position.set(x*.26,ratio<1?4.35:3.64,eye);camera.lookAt(x*.22,0,ratio<1?-5.5:-6.5);camera.updateMatrixWorld();
 ctx.fillStyle='#d4e7fa';ctx.fillRect(0,0,W,H);
 if(hall.naturalWidth){const s=Math.max(W/hall.width,H/hall.height);ctx.drawImage(hall,(W-hall.width*s)/2,(H-hall.height*s)/2,hall.width*s,hall.height*s)}
 const fog=ctx.createLinearGradient(0,0,0,H);fog.addColorStop(0,'#e6d9ff12');fog.addColorStop(.37,'#fff6eab0');fog.addColorStop(.83,'#e6c9f6');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
 for(let z=Math.ceil(dist+36);z>dist-5;z--){
 strip(z-.01,z+1.01,-3.25,3.25,z%2?light:base);
 for(const s of [-1,1]){
 strip(z-.01,z+1.01,s*3.01,s*3.25,z%2?trim:'#fff5de');
 if(z%2===0)strip(z,z+.82,.91*s,1*s,'#fff8e8bf')
 }
 if(z===Math.floor(length))for(let k=0;k<12;k++)for(let j=0;j<2;j++)strip(z+.5*j,z+.5*j+.51,k*.5-3,k*.5-2.5,(k+j)%2?'white':'#693a9b')
 }
 hitAreas=[];
 const drawables=rows.filter(o=>!o.taken&&o.z>dist-1.6&&o.z<dist+34).map(o=>({z:o.z,o}));
 for(let k=Math.max(0,Math.ceil((dist-1.9)/3));k*3<dist+33;k++)drawables.push({z:k*3,k});
 if(length-dist<35&&length>=dist)drawables.push({z:length,finish:true});
 for(const item of drawables.sort((a,b)=>b.z-a.z)){
 if(item.finish){arch(length,true);continue}
 if(item.k!=null){scenery(item.z,item.k);continue}
 const o=item.o,p=project(o.lane*1.83,0,o.z);oval(p.x,p.y,p.u*.59,p.u*.145,'#4613663d');
 if(o.type==='star')star(project(o.lane*1.83,.82+Math.sin(t*4+o.z)*.11,o.z),.39);
 else obstacle(o,p)
 }
 const jump=jumpHeight(),p=project(x,0,dist),v=project(x,jump,dist),h=Math.min(H*.34,W*.38),w=h*.8;
 oval(p.x,p.y,w*.42,w*.108,'#3e1b7140');
 if(atlas.naturalWidth){
 const k=jump>0?24+clamp(Math.floor((t-jumpAt)*9),0,7):Math.floor(dist*5.8)%24;
 ctx.save();ctx.translate(v.x,v.y);ctx.rotate(clamp((lane*1.83-x)*.09,-.17,.17));if(t<hurt)ctx.globalAlpha=.7;ctx.drawImage(atlas,k%8*192,Math.floor(k/8)*240,192,240,-w/2,-h*.94,w,h);ctx.restore()
 }
 }
 function jumpHeight(){const u=(t-jumpAt)/.87;return u>=0&&u<1?1.62*4*u*(1-u):0}
 function points(amt,word){
 score+=amt;scoreEl.textContent=score;const p=$('.point');p.textContent=word+' +'+amt;
 if(!motion.matches)p.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-32px)'}],{duration:720});
 }
 function tick(now){
 if(mode!=='go'||signal.aborted)return;
 const dt=clamp((now-last)/1000,0,.14);last=now;t+=dt;dist+=speed*dt*(t<hurt?.43:1);
 x+=(lane*1.83-x)*Math.min(1,dt*12);
 for(const o of rows){
 if(o.taken||Math.abs(o.z-dist)>.39||Math.abs(x-o.lane*1.83)>.84)continue;
 o.taken=true;
 if(o.type==='star'){stars++;points(10,'★');if(stars%4===0)speak('Great star collecting!',true)}
 else if(jumpHeight()>.58){points(5,'Jump');speak('Nice jump!',true)}
 else {hurt=t+.66;speak('Jump or tap to clear toys.')}
 }
 bar.style.width=100*Math.min(1,dist/length)+'%';draw();
 if(dist>=length){
 mode='done';pause.hidden=true;store('run'+i,Math.max(score,read('run'+i,0)));complete('You collected '+stars+(stars===1?' star':' stars')+' and earned '+score+' points!');return}
 frame=requestAnimationFrame(tick)
 }
 function begin(){
 if(mode==='go'||mode==='done')return;mode='go';intro.hidden=true;pause.hidden=false;last=performance.now();canvas.focus({preventScroll:true});frame=requestAnimationFrame(tick)
 }
 function stop(){
 if(mode!=='go')return;cancelAnimationFrame(frame);mode='paused';intro.hidden=false;start.textContent='Resume';pause.hidden=true
 }
 function reset(){
 cancelAnimationFrame(frame);({rows,length}=course(i));score=lane=x=t=dist=hurt=stars=0;jumpAt=-5;mode='ready';intro.hidden=false;pause.hidden=true;start.textContent='Start run';scoreEl.textContent=0;bar.style.width='0%';$('.run-best').textContent='Best score · '+read('run'+i,0);speak('Grab stars! Jump or tap to clear toys.');draw()
 }
 function act(d){if(mode==='ready'||mode==='paused')begin();if(mode!=='go')return;if(d===0){if(!jumpHeight())jumpAt=t}else lane=clamp(lane+d,-1,1)}
 canvas.onpointerdown=e=>{down={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointercancel=()=>down=null;
 canvas.onpointerup=e=>{if(!down||mode!=='go')return;const dx=e.clientX-down.x,dy=e.clientY-down.y,r=canvas.getBoundingClientRect();down=null;
 if(Math.abs(dx)>23&&Math.abs(dx)>Math.abs(dy)){act(Math.sign(dx));return}
 const target=hitAreas.slice().reverse().find(h=>!h.o.taken&&Math.hypot(e.clientX-r.left-h.x,e.clientY-r.top-h.y)<h.r);
 if(target&&Math.abs(dy)<20){target.o.taken=true;points(5,'Clear');speak('Path cleared!',true)}else act(0)};
 start.onclick=begin;pause.onclick=stop;$('.retry').onclick=reset;$('.jump').onclick=()=>act(0);$('.d1').onclick=()=>act(-1);$('.d3').onclick=()=>act(1);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal});
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 for(const [image,url] of [[atlas,'play/zora-run.webp'],[hall,'world/compact/hall-'+[0,1,2,3,5][i]+'.webp'],[gift,'play/icon0.webp'],[logo,'assets/logo.webp']]){image.onload=draw;image.src=url}
 reset();resize();
 return {destroy(){observer.disconnect();cancelAnimationFrame(frame)},key(e){
 if(e.key===' '&&e.target.tagName==='BUTTON')return;
 const d={a:-1,arrowleft:-1,d:1,arrowright:1,' ':0,arrowup:0,w:0}[e.key.toLowerCase()];if(d!=null){e.preventDefault();act(d)}if(e.key.toLowerCase()==='p')mode==='go'?stop():begin()
 }}
}
