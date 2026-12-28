const section=document.getElementById('parties');
const $=s=>section.querySelector(s);
const sky=$('.party-sky'), dust=$('.party-dust'), food=$('#party-food'), chef=$('.chef-zora');
const wish=$('.wish-scene'), cake=$('.wish-cake'), tap=$('.wish-tap');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pause=document.querySelector('.motion-btn');
let waiting=false,active=false,still=false;
const clamp=x=>Math.max(0,Math.min(1,x));

// Reuse the existing selection, including changes made inside the enquiry dialog.
const choices=Array.from(section.querySelectorAll('input[name="theme"]'));
function updateTheme(){
 const which=choices.findIndex(c=>c.checked);
 section.dataset.palette=which<0?1:which;
}
new MutationObserver(updateTheme).observe($('#theme-image'),{attributes:true,attributeFilter:['src']});
choices.forEach(input=>input.addEventListener('change',updateTheme));
updateTheme();
addEventListener('pageshow',updateTheme);

function garland(){
 const width=section.clientWidth,spans=Math.max(2,Math.round(width/410)),step=width/spans;
 const count=Math.max(5,Math.round(step/39));
 const palette=['--accent','--trim','--foil','--accent','--light','--trim','--foil'];
 let flags='';
 for(let j=0;j<spans;j++){
  flags+='<path d="M'+j*step+' 0q'+step/2+' 80 '+step+' 0" fill="none" stroke="#c88732" stroke-width="1.6"/>';
  for(let k=0;k<count;k++){
   let u=(k+.5)/count,x=step*(j+u),y=160*u*(1-u),angle=Math.atan(160*(1-2*u)/step)*180/Math.PI;
   let w=step/count*.37;
   if(k%4===2){
    flags+='<g transform="translate('+x+' '+y+')"><path d="M0 0V18" stroke="#bc831e"/><path fill="url(#party-gold)" d="M0 13L4 22L14 23L7 30L9 40L0 35L-9 40L-7 30L-14 23L-4 22Z"/></g>';
   }else{
    const d='M-'+w+' 0H'+w+'L1 35Q0 38 -1 35Z';
    flags+='<g transform="translate('+x+' '+y+') rotate('+angle+')"><path d="'+d+'" fill="var('+palette[(k+j*count)%7]+')"/><path d="'+d+'" fill="url(#party-fold)"/></g>';
   }
  }
 }
 sky.querySelector('.party-garland')?.remove();
 sky.insertAdjacentHTML('beforeend','<svg class="party-garland" viewBox="0 0 '+width+' 86" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="party-fold"><stop stop-color="#fff" stop-opacity=".52"/><stop offset=".52" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#591143" stop-opacity=".17"/></linearGradient><linearGradient id="party-gold" x2=".65" y2="1"><stop stop-color="#fff7a3"/><stop offset=".52" stop-color="#ffce45"/><stop offset="1" stop-color="#ef8c15"/></linearGradient></defs>'+flags+'</svg>');
}
function dress(){
 garland();
 for(let j=0;j<102;j++){
  const star=document.createElement('i'),mode=j%5;
  const size=mode===0?13+j%18:mode===1?6+j%14:4+j%5;
  const side=j%2?'right':'left',x=(j*67%99)*.97,y=(j*43%137)*.63;
  star.className=mode===0?'twinkle':mode===1?'glimmer':'';
  star.style.cssText=side+':calc(var(--gutter) * '+x/100+');top:'+y+'%;width:'+size+'px;height:'+size*(mode>1?1.96:1)+'px;--c:var('+['--foil','--light','--accent','--trim','--foil'][mode]+');opacity:'+(mode===0?.94:.57)+';rotate:'+(j*127%150-75)+'deg;animation-delay:-'+j/19+'s';
  dust.append(star)
 }
 for(const parent of section.querySelectorAll('.party-bunch,.party-wing')){
  for(let i=0;i<3;i++){
   const b=document.createElement('button');
   b.type='button';b.className='party-orb';b.setAttribute('aria-label','Pop a party balloon');b.style.setProperty('--lag',(-i*1.18-(parent===section.querySelector('.west')?1:0))+'s');
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 50 120" preserveAspectRatio="none"><path d="M25 0C58 52 -4 57 25 85Q37 99 19 117" fill="none" stroke="#ad7f71" stroke-width="1.35" vector-effect="non-scaling-stroke" opacity=".67"/></svg><span class="orb-skin"></span>';
   b.onclick=()=>{
    if(b.classList.contains('popping'))return;
    window.fzTrack?.('party_balloon_pop',{section_name:'parties'});
    b.classList.add('popping');
    if(!still)window.confetti?.(b,14,74);
    const pop=b.animate(still?[{opacity:.3},{opacity:1}]:[{scale:1},{scale:1.12,offset:.09},{scale:.25,opacity:0,offset:.14},{scale:.3,opacity:0,transform:'translateY(80px)',offset:.49},{scale:1.05,opacity:1,offset:.88},{scale:1}],{duration:still?260:1100});
    pop.onfinish=pop.oncancel=()=>b.classList.remove('popping');
   };
   parent.append(b)
  }
 }
}
let treatTimer;
chef.onclick=()=>{
 window.fzTrack?.('party_chef_click',{section_name:'parties'});
 clearTimeout(treatTimer);
 $('.chef-note').textContent='A cupcake for you!';
 const treat=$('.chef-treat');
 treat.getAnimations().forEach(a=>a.cancel());
 treat.animate(still?[{opacity:1},{opacity:1}]:[{translate:'0 70%',opacity:0,scale:.4},{translate:'-5% -30%',rotate:'12deg',opacity:1,scale:1.14,offset:.23},{translate:'0 -20%',opacity:1,offset:.82},{translate:'0 0',opacity:0}],{duration:2250,easing:'ease-out'});
 if(!still)window.confetti?.(treat,10,60);
 treatTimer=setTimeout(()=>$('.chef-note').textContent='',2250)
};
function makeWish(){
 const done=wish.classList.toggle('wished');
 window.fzTrack?.('party_cake_click',{section_name:'parties',state:done?'wished':'relit'});
 cake.setAttribute('aria-label',done?'Light the birthday candles again':'Blow out the birthday candles');
 $('.wish-copy h3').textContent=done?'Your magical birthday awaits!':'Make a wish!';
 $('.wish-tap span').textContent=done?'Light them again':'Tap the candles';
 if(done&&!still){
  window.confetti?.($('.candles'),52,Math.min(245,innerWidth*.44));
  $('.wish-gift').animate([{translate:'0 0'},{translate:'0 -17%',rotate:'6deg',offset:.31},{translate:'0 0',offset:.59},{translate:'0 -7%',rotate:'-3deg',offset:.79},{translate:'0 0'}],{duration:880,easing:'ease-out'});
 }
}
cake.onclick=tap.onclick=makeWish;
function paint(){
 waiting=false;if(!active)return;
 const box=section.getBoundingClientRect(),ft=food.getBoundingClientRect().top,bt=wish.getBoundingClientRect().top;
 const height=innerHeight;
 const progress=clamp((height*.94-ft)/(.66*height)),rise=clamp((height*1.04-bt)/(.4*height));
 section.style.setProperty('--wash',progress);
 section.style.setProperty('--drift',(still?0:Math.max(-51,Math.min(28,box.top*.065)))+'px');
 chef.style.translate=still?'none':(1-progress)*(innerWidth>1580?-112:62)+'% 0';
 chef.style.opacity=still?1:Math.min(1,progress*3);
 for(const el of [cake,$('.wish-host')]){
  el.style.translate=still?'none':'0 '+(1-rise)*(el===cake?62:34)+'px';
  el.style.opacity=still?1:Math.min(1,rise*2.7);
 }
}
function requestPaint(){if(active&&!waiting){waiting=true;requestAnimationFrame(paint)}}
function preference(){
 still=reduced.matches||pause?.classList.contains('paused');
 section.classList.toggle('still',still);requestPaint()
}
function drift(e){
 if(still||!active||e.pointerType!=='mouse')return;
 section.style.setProperty('--mx',(e.clientX/innerWidth-.5)*17+'px');
 section.style.setProperty('--my',(e.clientY/innerHeight-.5)*13+'px')
}
preference();reduced.addEventListener('change',preference);
if(pause)new MutationObserver(preference).observe(pause,{attributes:true,attributeFilter:['class']});
let prepared=false,lastWidth;
new IntersectionObserver(([entry])=>{
 active=entry.isIntersecting;
 if(active&&!prepared){dress();prepared=true;lastWidth=section.clientWidth;section.classList.add('near-party')}
 section.classList.toggle('in-party',active);requestPaint();
},{rootMargin:'380px 0px'}).observe(section);
section.addEventListener('pointermove',drift,{passive:true});
addEventListener('scroll',requestPaint,{passive:true});
addEventListener('resize',()=>{if(prepared&&lastWidth!==section.clientWidth){lastWidth=section.clientWidth;garland()}requestPaint()});
new ResizeObserver(requestPaint).observe(section);
