// Hand-drawn closed regions share the same paths for touch input and PNG export.
const ink='#392449';
const colours=['#ff685e','#ff9d32','#ffd343','#abdf4a','#29bf8c','#38cedd','#5597ff','#9065df','#ef7dc5','#af6c47','#452e47','#fff4d2'];
const titles=['Coral','Orange','Yellow','Lime','Green','Aqua','Blue','Purple','Pink','Brown','Dark plum','Cream'];
export function picture(i){
 let num=0;
 function part(label,d){return '<path d="'+d+'" data-fill="'+num+++'" tabindex="0" role="button" aria-label="Colour '+label+'"/>'}
 function line(d,col='none'){return '<path d="'+d+'" fill="'+col+'" pointer-events="none"/>'}
 const group=(transform,content)=>'<g transform="'+transform+'">'+content+'</g>';
 const mirror=(fn,x=250)=>fn('left')+group('translate('+2*x+' 0) scale(-1 1)',fn('right'));
 const eye=(x,y)=>group('translate('+x+' '+y+')','<ellipse rx="24" ry="33" fill="white"/><ellipse cx="3" cy="5" rx="17" ry="24" fill="#613338"/><ellipse cx="5" cy="7" rx="13" ry="19" fill="'+ink+'"/><circle cx="-2" cy="-6" r="7" fill="white" stroke="none"/><circle cx="11" cy="12" r="3" fill="white" stroke="none"/>');
 function face(){
 return mirror(s=>part(s+' ear','M94 148C29 118 48 32 111 34Q146 33 166 65L130 129Z')+line('M105 112C70 97 77 58 108 60Q136 63 140 81Z','#f9b9ba'))+
 part('Zora’s face','M92 176Q78 92 162 57Q192 43 226 47L212 25Q234 28 248 37L255 13L270 41Q288 28 301 30L292 48Q404 66 409 175Q435 180 450 213L429 208L448 237L424 234Q408 297 304 306Q250 328 195 306Q93 297 76 234L53 237L72 208L49 213Q65 180 92 176Z')+
 mirror(()=>line('M105 117Q107 102 116 96L149 126Q127 116 105 117M93 155L137 167Q102 169 93 184Z',ink)+line('M148 117Q168 94 203 109Q169 104 148 117Z',ink)+line('M209 49Q201 72 220 80Q199 79 186 56Z',ink))+
 line('M231 48Q255 56 270 46L250 95Q249 66 231 48Z',ink)+
 mirror(s=>part(s+' fluffy cheek','M250 215Q212 178 168 207Q111 180 80 215L100 214L86 239Q104 286 197 302L250 305Z'))+
 eye(177,164)+eye(323,164)+line('M186 235Q251 256 314 235Q299 298 250 296Q203 298 186 235Z',ink)+line('M218 278Q251 254 282 278Q250 304 218 278Z','#ff829a')+
 line('M250 216C204 177 137 221 180 245Q205 258 250 234Q295 258 320 245C363 221 296 177 250 216Z','white')+
 line('M221 207Q250 194 279 207Q282 218 250 230Q218 218 221 207Z','#a85150')+
 mirror(()=>'<g fill="'+ink+'" stroke="none"><circle cx="198" cy="226" r="3"/><circle cx="213" cy="220" r="3"/><circle cx="213" cy="235" r="3"/></g>')
 }
 function outfit(){
 return mirror(s=>part(s+' paw','M152 350L90 368Q59 345 42 367Q22 372 35 394Q39 423 77 411L152 394Z')+line('M45 380L34 380M54 396L40 400')+part(s+' sleeve','M189 295L118 335L135 403L197 386Z')+line('M135 332L149 395'))+
 part('T-shirt','M165 301Q248 268 335 301L350 467Q250 486 150 467Z')+
 mirror(s=>part(s+' jacket panel','M151 306L200 293L184 462L136 477Z')+line('M170 331L153 453'))+
 (i===4?'':part('shorts','M157 466Q248 477 343 466L361 534L263 544L250 513L237 544L139 534Z')+
 line('M146 516L233 525M267 525L354 516'))+
 '<image href="assets/logo.webp" x="192" y="351" width="116" height="42" pointer-events="none"/>'
 }
 function tiger(){
 return part('curly tail','M170 478C78 592 -17 431 68 455C75 495 99 508 147 449Z')+line('M73 477L50 490L59 509L85 494ZM109 501L118 532L138 526L127 488Z',ink)+
 mirror(s=>part(s+' leg','M160 519L220 519L219 604L156 605Z')+line('M160 552L195 563L160 571Z',ink)+part(s+' foot','M221 589Q245 635 212 645L126 645Q83 631 122 599Q169 574 221 589Z')+line('M137 645Q127 626 139 616M162 645Q149 628 162 617'))+
 outfit()+face()
 }
 function balloon(x,y,angle){
 return group('translate('+x+' '+y+') rotate('+angle+')',line('M0 55Q-20 100 16 145T10 238')+part('balloon','M0 53C-74 29 -58 -62 0 -60C58 -62 74 29 0 53L8 65H-8Z')+line('M-29 -20Q-27 -32 -13 -38'))
 }
 function buddy(){return group('translate(422 234) scale(.83)',part('Kavi’s shorts','M-68 151H68L81 220H6L0 198L-6 220H-81Z')+mirror(()=>part('shoe','M-60 215H-20V263H-86Q-95 230 -60 230Z'),0)+part('Kavi’s shirt','M-45 55L-113 109L-84 139L-62 128L-68 171H68L62 128L84 139L113 109L45 55Z')+part('Kavi’s face','M-85 -23Q-107 88 0 88Q107 88 85 -23Z')+part('Kavi’s curls','M-78 17Q-135 -4 -102 -46Q-113 -91 -67 -86Q-51 -128 -14 -97Q20 -131 46 -94Q99 -111 95 -65Q137 -39 86 14L65 -22Q32 0 14 -22Q-31 6 -45 -24Z')+group('scale(.55)',eye(-65,39)+eye(65,39))+line('M-22 49Q0 57 22 49Q0 84 -22 49Z','#fc8586'))}
 let content='';
 if(i===0)content=group('translate(-32 80) scale(1.25)',face());
 if(i===1)content=group('translate(4 -3) scale(1.105)',outfit()+face());
 if(i===2)content=balloon(118,133,12)+balloon(433,140,-14)+balloon(279,90,0)+group('translate(134 178) scale(.65)',tiger());
 if(i===3)content=part('slide','M39 321Q219 340 238 98Q243 53 305 56H460V280H386V114H320Q311 433 53 400Z')+line('M386 160H460M386 222H460')+buddy()+group('translate(0 150) scale(.66)',tiger())+part('beach ball','M436 462a62 62 0 1 0 .01 0Z')+line('M437 462Q354 526 468 576M394 480Q488 466 494 543');
 if(i===4)content=balloon(72,144,-10)+balloon(485,157,10)+part('bunting','M30 30L530 30L471 89L418 34L365 99L310 34L255 99L200 34L145 90L83 34Z')+group('translate(80 90) scale(.77)',outfit()+face())+part('party table','M34 490H526L538 596H22Z')+part('cake','M144 425H416V535Q284 577 144 535Z')+group('translate(0 27)',part('icing','M144 401C132 375 409 366 416 401V433Q395 470 370 437Q350 469 325 435Q300 465 277 435Q250 470 227 435Q200 466 187 435Q156 467 144 434Z'))+[216,280,344].map(x=>group('translate('+x+' 417)',part('candle','M-10 0V-47H10V0Z')+line('M0 -48Q-23 -56 0 -84Q22 -55 0 -48Z','#ffca47'))).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 620" fill="white" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="5.5" aria-label="Zora colouring sheet">'+content+'</svg>'
}
export function mount({view,i,heading,guide,complete,speak,store,read,download}){
 view.innerHTML='<div class="palette" role="group" aria-label="Paint colours">'+colours.map((c,k)=>'<button style="--paint:'+c+'" aria-label="'+titles[k]+'" title="'+titles[k]+'"></button>').join('')+'</div><div class="paper">'+picture(i)+'</div><div class="tools">'+heading+guide('Pick a colour, then tap a white space.')+'<div class="colour-count"></div><div class="progress"><i></i></div><div class="play-btns"><button class="soft undo">Undo</button><button class="soft eraser">Eraser</button><button class="soft reset">Reset</button></div><button class="action finish-art">Finish picture</button><button class="soft save-art">Save picture</button></div>';
 const $=s=>view.querySelector(s),parts=[...view.querySelectorAll('[data-fill]')],swatches=[...view.querySelectorAll('.palette button')];
 let selected=1,history=[],data=read('art'+i,[]);data=parts.map((_,k)=>colours.includes(data[k])?data[k]:null);
 function select(k){selected=k;swatches.forEach((s,n)=>s.setAttribute('aria-pressed',n===k));$('.eraser').setAttribute('aria-pressed',k===-1)}
 function update(){
 const filled=data.filter(Boolean).length;parts.forEach((p,k)=>p.setAttribute('fill',data[k]||'white'));
 $('.undo').disabled=!history.length;$('.colour-count').textContent=filled+' of '+parts.length+' coloured';$('.progress i').style.width=100*filled/parts.length+'%';store('art'+i,data);
 if(filled===parts.length)speak('Beautiful! Tap Finish picture.',true);
 else speak('Pick a colour, then tap a white space.');
 }
 parts.forEach((p,k)=>{
 p.onclick=()=>{const c=colours[selected]||null;if(c===data[k])return;history.push(data.slice());data[k]=c;update();p.classList.remove('unfilled')};
 p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();p.onclick()}};
 });
 swatches.forEach((s,k)=>s.onclick=()=>select(k));
 $('.undo').onclick=()=>{if(history.length){data=history.pop();update()}};
 $('.eraser').onclick=()=>select(selected===-1?1:-1);
 $('.reset').onclick=()=>{history.push(data.slice());data.fill(null);select(1);update()};
 $('.finish-art').onclick=()=>{if(data.every(Boolean)){complete('Your picture is ready to save.');return}
 const p=parts[data.findIndex(c=>!c)];speak('Try the glowing area!');parts.forEach(a=>a.classList.remove('unfilled'));void p.getBoundingClientRect();p.classList.add('unfilled');p.focus({preventScroll:true})};
 async function save(){
 const svg=$('.paper svg').cloneNode(true);svg.setAttribute('width',1120);svg.setAttribute('height',1240);
 const img=new Image(),logo=new Image();logo.src='assets/logo.webp';await logo.decode();
 const emblem=svg.querySelector('image');
 if(emblem)emblem.remove()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
 await Promise.all([img.decode(),logo.decode()]);
 const c=document.createElement('canvas');c.width=1200;c.height=1460;const ctx=c.getContext('2d');ctx.fillStyle='#eee2ff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='white';ctx.fillRect(18,18,1164,1424);ctx.drawImage(img,40,36);ctx.drawImage(logo,415,1290,370,124);
 if(emblem){const [x,y,s]=[[0,0,1],[4,-3,1.105],[134,178,.65],[0,150,.66],[80,90,.77]][i];
 ctx.drawImage(logo,40+2*(x+192*s),36+2*(y+352*s),232*s,78*s)}
 download(c,'Colour-with-Zora-'+(i+1))
 }
 $('.save-art').onclick=save;select(1);update();return {save};
}
