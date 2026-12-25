import {level,move,solved,solve} from './puzzles.js';
export function mount({view,i,heading,guide,speak,complete,signal,motion}){
 let state=level(i),history=[],completed=false,cache=null;
 const n=state.n,dirs=[-n,-1,n,1],labels=['Up','Left','Down','Right'];
 const prompt='Push each box onto a pink diamond.';
 view.innerHTML='<div class="board" role="group" aria-label="Puzzle board. Move Kavi with the arrows, WASD or swipes." style="--n:'+n+'"></div><div class="tools">'+heading+guide(prompt)+'<div class="stats"><span class="targets"></span><span class="moves"></span></div><div class="dpad">'+labels.map((s,k)=>'<button class="direction d'+k+'" aria-label="Move '+s.toLowerCase()+'"><i></i></button>').join('')+'</div><div class="play-btns"><button class="soft undo">Undo</button><button class="action hint">Hint</button><button class="soft restart">Reset</button></div></div>';
 const $=q=>view.querySelector(q),board=$('.board');
 for(let j=0;j<n*n;j++){
 const b=document.createElement('div');b.className='tile '+(state.wall.has(j)?'wall':state.targets.includes(j)?'diamond':'');board.append(b);
 }
 const pieces=[...state.boxes,0].map((_,a)=>{
 const e=document.createElement('div');e.className='piece '+(a===state.boxes.length?'kid':'crate');board.append(e);return e
 });
 const boy=pieces.at(-1);let stepTimer;
 if(!motion.matches){const walk=new Image();walk.src='world/kavi/small/walk-a.webp';walk.onload=()=>boy.classList.add('ready')}
 const pad=[...view.querySelectorAll('.direction')];
 function draw(d){
 const positions=[...state.boxes,state.hero];
 pieces.forEach((e,k)=>{const p=positions[k];e.style.transform='translate('+(p%n*100)+'%,'+Math.floor(p/n)*100+'%)';e.classList.toggle('placed',e!==boy&&state.targets.includes(p))});
 $('.targets').textContent='Boxes '+state.boxes.filter(p=>state.targets.includes(p)).length+' / '+state.boxes.length;
 $('.moves').textContent='Moves '+history.length;$('.undo').disabled=!history.length;
 pad.forEach(e=>e.classList.remove('advice'));if(d)boy.classList.toggle('backwards',d<0);
 if(d&&!motion.matches){clearTimeout(stepTimer);boy.classList.add('walking');stepTimer=setTimeout(()=>boy.classList.remove('walking'),265)}
 }
 function go(d){
 if(completed)return;const next=move(state,d);
 if(!next){speak('Oops! Try another way.');return}
 const gain=next.boxes.some((b,k)=>b!==state.boxes[k]&&state.targets.includes(b));
 history.push(state);state=next;cache=null;draw(d);
 if(solved(state)){completed=true;speak('All the boxes are home!',true);setTimeout(()=>{if(!signal.aborted)complete('You placed every box in '+history.length+' '+(history.length===1?'move':'moves')+'!')},440)}
 else speak(gain?'Great! Find the next diamond.':prompt,gain);
 }
 pad.forEach((b,k)=>b.onclick=()=>go(dirs[k]));
 $('.undo').onclick=()=>{if(!completed&&history.length){state=history.pop();cache=null;draw();speak(prompt)}};
 $('.restart').onclick=()=>{if(!completed){state=level(i);history=[];cache=null;draw();speak(prompt)}};
 $('.hint').onclick=()=>{if(completed)return;
 const path=cache??(cache=solve(state));if(!path){speak('This box is stuck. Tap Undo or Reset.');return}
 const k=dirs.indexOf(path[0]);pad[k].classList.add('advice');speak('Move '+labels[k].toLowerCase()+' one step.');};
 let down;
 board.onpointerdown=e=>{down=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)};
 board.onpointercancel=()=>down=null;
 board.onpointerup=e=>{if(!down)return;let dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
 if(Math.hypot(dx,dy)<10){const r=boy.getBoundingClientRect();dx=e.clientX-r.left-r.width/2;dy=e.clientY-r.top-r.height/2;if(Math.hypot(dx,dy)<10)return}
 go(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*n)};
 draw();
 return {key(e){const d={arrowup:-n,w:-n,arrowdown:n,s:n,arrowleft:-1,a:-1,arrowright:1,d:1}[e.key.toLowerCase()];if(d){e.preventDefault();go(d)}}};
}
