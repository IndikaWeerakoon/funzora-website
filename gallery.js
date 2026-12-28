import {Scene, PerspectiveCamera, MathUtils, Vector3} from './vendor/three.core.min.js';
import {CSS3DRenderer, CSS3DObject} from './vendor/CSS3DRenderer.js';
import {createPlaything} from './playthings.js';

const root = document.querySelector('.hero-visual');
const area = root.querySelector('.gallery-window');
const faces = Array.from(area.querySelectorAll('.gallery-face'));
const selectors = Array.from(root.querySelectorAll('.selections button'));
const caption = root.querySelector('.slide-link');
const announce = root.querySelector('.gallery-status');
const toggle = root.querySelector('.autoplay');
const balloons = root.querySelector('.balloons');
const launch = root.querySelector('.toy-launch');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const count = faces.length;
const wrap = n => MathUtils.euclideanModulo(n,count);
const shortest = n => wrap(n + count/2) - count/2;
const activeDialog = () => !!document.querySelector('dialog[open]');
const shot = createSprinkles(root.querySelector('#sprinkles'));
const toy = createPlaything(launch,reduced);
const toyLabels = ['Bounce the balls','Open the birthday gift','Tumble the alphabet blocks','Make the heart beat'];
let position = 0, selected = 0, turnFrame = 0, autoTimer;
let inView = true, auto = !reduced.matches, hoverHold = false, gesture = null;
let lastSize = 0, distance = 0;
const scene = new Scene();
const camera = new PerspectiveCamera(36,1,.1,10000);
const renderer = new CSS3DRenderer();
area.appendChild(renderer.domElement);
const slides = faces.map(el => {
  const face = new CSS3DObject(el);
  scene.add(face);
  return face;
});

// Adjacent photo panels share an edge on a shallow cylinder. The camera
// stays fixed while a swipe turns that cylinder by a fraction of a panel.
const step = Math.PI / 4;
function drawCarousel() {
  for (let i = 0; i < count; i++) {
    const face = slides[i];
    const offset = shortest(i - position);
    face.visible = Math.abs(offset) < .99999;
    if (!face.visible) continue;
    const angle = offset * step;
    face.rotation.y = angle;
    face.position.set(distance * Math.sin(angle), 0, distance * (Math.cos(angle) - 1));
    const shade = Math.min(1,Math.abs(offset));
    face.element.style.backgroundColor = '#28183d';
    face.element.firstElementChild.style.opacity = 1 - .24 * shade;
    // Overscan at the receding edge prevents seams, even when dragged slowly.
    face.element.style.height = (100 + Math.min(24,shade * 51)) + '%';
  }
  renderer.render(scene,camera);
}
function measure(){
  const w=area.clientWidth, h=area.clientHeight;
  if(!w || !h) return;
  lastSize=w;
  camera.aspect=w/h;
  camera.position.z=h/(2*Math.tan(MathUtils.degToRad(camera.fov)/2));
  camera.updateProjectionMatrix();
  distance=(w/2)/Math.tan(step/2);
  renderer.setSize(w,h);
  slides.forEach(face => { face.element.style.width=(w+2)+'px'; });
  drawCarousel();
  shot.resize();
}
measure();
area.classList.add('ready');
new ResizeObserver(measure).observe(area);
function schedule() {
  clearTimeout(autoTimer);
  if(!inView || document.hidden || !auto || hoverHold || gesture || activeDialog()) return;
  autoTimer=setTimeout(()=>changeTo(selected+1,false),8000);
}
function setAuto(value){
  auto = value;
  toggle.classList.toggle('stopped',!auto);
  toggle.setAttribute('aria-label', auto ? 'Pause slideshow' : 'Play slideshow');
  toggle.title=toggle.getAttribute('aria-label');
  schedule();
}
function setTitle(i,manual){
  const current=faces[i].dataset;
  caption.textContent=current.name;
  caption.href='#'+current.section;
  caption.setAttribute('aria-label','Explore '+current.name);
  root.dataset.scene=i;
  launch.setAttribute('aria-label',toyLabels[i]);
  launch.title=toyLabels[i];
  selectors.forEach((button,index)=>{
    if(i===index)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
    faces[index].setAttribute('aria-hidden',String(i!==index));
  });
  if (manual) announce.textContent=current.name+', '+(i+1)+' of '+count;
}
function changeTo(index, manual=true, direction=0) {
  if(manual) setAuto(false);
  cancelAnimationFrame(turnFrame);
  const previous=selected;
  selected=wrap(index);
  const start=position;
  let delta = shortest(selected - start);
  if (Math.abs(Math.abs(delta)-2)<.0001) delta=direction===-1 ? -2 : 2;
  const goal=start+delta;
  setTitle(selected,manual);
  if(previous!==selected) {
    toy.select(selected);
    if(manual) {
      window.fzTrack?.('gallery_slide',{
        slide_index:selected+1,
        slide_name:faces[selected].dataset.name,
        direction:delta>0?'next':'previous'
      });
    }
    if(!reduced.matches && manual) {
      shot.fire(delta > 0 ? .89 : .11,.76,selected,12);
    }
  }
  function finish(){
    position=selected;
    drawCarousel();
    turnFrame=0;
    schedule();
  }
  if(reduced.matches||Math.abs(delta)<.002||document.hidden||!inView) return finish();
  const began=performance.now(), duration=320+Math.min(Math.abs(delta),2)*310;
  const move=now=>{
    const t=MathUtils.clamp((now-began)/duration,0,1);
    if(t>=1) return finish();
    const amount = t < .5 ? 4*t*t*t : 1-(-2*t+2)**3/2;
    position=MathUtils.lerp(start,goal,amount);
    drawCarousel();
    turnFrame=requestAnimationFrame(move);
  };
  turnFrame=requestAnimationFrame(move);
}
setAuto(auto);
setTitle(0,false);
root.querySelector('.before').addEventListener('click',()=>changeTo(selected-1,true,-1));
root.querySelector('.after').addEventListener('click',()=>changeTo(selected+1,true,1));
selectors.forEach((button,index)=>button.addEventListener('click',()=>changeTo(index)));
toggle.addEventListener('click',()=>{
  hoverHold=false;
  const next=!auto;
  setAuto(next);
  window.fzTrack?.('gallery_autoplay_toggle',{playing:next});
});
root.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next={ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:count-1}[event.key];
  changeTo(next,true,event.key==='ArrowLeft'?-1:1);
  if(selectors.includes(event.target))selectors[selected].focus({preventScroll:true});
});
root.addEventListener('focusin',event=>{
  if(event.target.matches(':focus-visible') && event.target!==toggle)setAuto(false);
});
area.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||gesture)return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,started:performance.now(),dragging:false};
  area.setPointerCapture(event.pointerId);
  clearTimeout(autoTimer);
});
area.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(!gesture.dragging) {
    if(Math.abs(dx)<7||Math.abs(dy)>Math.abs(dx))return;
    cancelAnimationFrame(turnFrame);
    gesture.dragging=true;
    gesture.start=position;
    gesture.from=Math.round(position);
    area.classList.add('is-dragging');
    setAuto(false);
  }
  if(reduced.matches)return;
  position=gesture.start-MathUtils.clamp(dx/lastSize,-1,1);
  drawCarousel();
});
function endSwipe(event){
  if(!gesture||event.pointerId!==gesture.id)return;
  const down=gesture;
  gesture=null;
  area.classList.remove('is-dragging');
  if(area.hasPointerCapture(event.pointerId))area.releasePointerCapture(event.pointerId);
  const dx=event.clientX-down.x;
  if(down.dragging){
    const fast = Math.abs(dx)>22 && Math.abs(dx)/Math.max(1,performance.now()-down.started)>.35;
    const commit=event.type==='pointerup' && (Math.abs(dx)>lastSize*.16||fast);
    const direction=commit ? -Math.sign(dx) : 0;
    changeTo(down.from+direction,true,direction);
  } else {
    if(event.type==='pointerup' && Math.hypot(dx,event.clientY-down.y)<8){
      setAuto(false);
      window.fzTrack?.('gallery_scene_tap',{slide_name:faces[selected].dataset.name});
      const bounds=root.getBoundingClientRect();
      shot.fire((event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height,selected,20);
      toy.play();
    }
    schedule();
  }
}
['pointerup','pointercancel','lostpointercapture'].forEach(type=>area.addEventListener(type,endSwipe));

root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hoverHold=true;schedule();}});
root.addEventListener('pointerleave',()=>{
  hoverHold=false;
  toy.tilt(0,0);
  schedule();
});
root.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||gesture||reduced.matches)return;
  const box=root.getBoundingClientRect();
  toy.tilt((e.clientX-box.left)/box.width-.5,(e.clientY-box.top)/box.height-.5);
});
let balloonTimer;
balloons.addEventListener('click',()=>{
  window.fzTrack?.('gallery_balloon_click',{slide_name:faces[selected].dataset.name});
  setAuto(false);
  clearTimeout(balloonTimer);
  balloons.classList.remove('jiggle');
  void balloons.offsetWidth;
  balloons.classList.add('jiggle');
  balloonTimer=setTimeout(()=>balloons.classList.remove('jiggle'),1000);
  shot.fire(.92,.12,selected,25);
});
launch.addEventListener('pointerdown',()=>setAuto(false));
launch.addEventListener('click',()=>{
  setAuto(false);
  window.fzTrack?.('gallery_toy_click',{slide_name:faces[selected].dataset.name,action:toyLabels[selected]});
  toy.play();
  shot.fire(.88,.86,selected,24);
});
root.querySelector('.zora').addEventListener('click',()=>{
  setAuto(false);
  window.fzTrack?.('gallery_scene_toy_click',{slide_name:faces[selected].dataset.name});
  toy.play();
});
function visibility(){
  toy.wake(inView&&!document.hidden&&!activeDialog());
  if(!inView||document.hidden||activeDialog())shot.stop();
  schedule();
}
new IntersectionObserver(entries=>{
  inView=entries[0].isIntersecting;
  visibility();
},{threshold:.1}).observe(root);
const dialogs=new MutationObserver(visibility);
document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
document.addEventListener('visibilitychange',visibility);
reduced.addEventListener('change',()=>{
  setAuto(false);
  shot.stop();
  changeTo(selected,false);
});

// Small, short-lived bursts with depth, drag and gravity. Use a transparent
// 2D layer for these silhouettes so the photos never need a GPU readback.
function createSprinkles(canvas){
  const ctx=canvas.getContext('2d');
  const lens=new PerspectiveCamera(44,1,.01,20);
  const shades=['#ffca23','#ff83b6','#66def0','#a884fc','#fffdf0','#61dcb7'];
  let w=0,h=0,particles=[],frame=0,worldHeight=2;
  lens.position.z=3;
  lens.updateMatrixWorld();
  const projected=new Vector3();
  const star=new Path2D();
  for(let i=0;i<10;i++){
    const r=i % 2 ? .5 : 1, a=Math.PI*i/5-Math.PI/2;
    star.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  star.closePath();
  function resize(){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    worldHeight=6*Math.tan(22*Math.PI/180);
    lens.aspect=w/h;lens.updateProjectionMatrix();
  }
  function draw(time){
    ctx.clearRect(0,0,w,h);
    particles=particles.filter(p=>{
      const t=Math.max(0,(time-p.born)/1000),u=t/p.life;
      if(u>=1)return false;
      const friction=(1-Math.exp(-2*t))/2;
      projected.copy(p.start).addScaledVector(p.speed,friction);
      projected.y-=1.64*t*t;
      const size=p.size*(3/(3-projected.z))*(1-u**3);
      projected.project(lens);
      ctx.save();ctx.translate((1+projected.x)*w/2,(1-projected.y)*h/2);
      ctx.rotate(p.turn*t);ctx.scale(size*(.36+.64*Math.abs(Math.cos(7*t+p.turn))),size);
      ctx.fillStyle=p.tint;ctx.globalAlpha=Math.min(1,(1-u)*3);
      if(p.kind===0)ctx.fill(star);
      else if(p.kind===1){ctx.beginPath();ctx.arc(0,0,.63,0,Math.PI*2);ctx.fill();}
      else ctx.fillRect(-.34,-.9,.68,1.8);
      ctx.restore();
      return true;
    });
    frame=particles.length?requestAnimationFrame(draw):0;
  }
  function fire(x,y,theme,total){
    if(reduced.matches||!w||!inView||activeDialog())return;
    const start=new Vector3((x-.5)*worldHeight*lens.aspect/1.22,(.5-y)*worldHeight/1.26,0);
    const born=performance.now();
    for(let i=0;i<total;i++){
      const a=Math.random()*Math.PI*2;
      particles.push({start,born,life:.55+Math.random()*.47,kind:(i+theme)%3,
        speed:new Vector3(Math.cos(a)*(1+Math.random())+(.5-x)*1.4,1+Math.sin(a)*1.42,Math.random()*2.2-.8),
        size:Math.min(w/54,12)*(.5+Math.random()*.65),turn:Math.random()*15-7.5,tint:shades[(i+theme)%shades.length]});
    }
    if(particles.length>70)particles.splice(0,particles.length-70);
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function stop(){cancelAnimationFrame(frame);frame=0;particles=[];ctx.clearRect(0,0,w,h);}
  return {fire,resize,stop};
}
