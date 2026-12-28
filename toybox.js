const dialog=document.querySelector('#toy-drawer'),pole=document.querySelector('#toy-pole'),$=s=>dialog.querySelector(s);
const zone=$('.zone'),world=$('.playworld'),view=$('.gameview'),reward=$('.zone-reward'),levels=$('.zone-levels'),exit=$('.zone-close');
const tabs=[...dialog.querySelectorAll('[data-game]')],toggle=pole.querySelector('.toy-pole-toggle'),toys=pole.querySelector('.toy-pole-toys');
const names=[['Rainbow Garden','Candy Playground','Sunny Beach','Cloud Kingdom','Funzora Castle'],['Zora’s smile','Zora’s outfit','Balloon day','Slide buddies','Birthday bash'],['Rainbow Entrance','Ball Pit Dash','Little Market','Birthday Wonderland','Ultimate Adventure']];
const awards=['Puzzle Master','Little Artist','Super Runner'];
const gameKeys=['box','art','run'];
const gameLabels=['Box Adventure','Colour with Zora','Funzora Run'];
const track=(name,params={})=>window.fzTrack?.(name,params);
let levelStart=Date.now();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const store=(k,v)=>{try{localStorage.setItem('fz-play-'+k,JSON.stringify(v))}catch{}};
function read(k,fallback){try{return JSON.parse(localStorage.getItem('fz-play-'+k))??fallback}catch{return fallback}}
const progress=read('levels',[0,0,0]),last=[0,1,2].map(i=>Math.min(4,progress[i]));
let game=0,index=0,opener,closing=false,session,activity,unlockTimer;
const modules=[()=>import('./play/boxes.js'),()=>import('./play/art.js'),()=>import('./play/run.js')];
function dock(hide){toys.hidden=hide;pole.classList.toggle('is-collapsed',hide);toggle.setAttribute('aria-expanded',String(!hide))}
toggle.onclick=()=>dock(!toys.hidden);
const phone=matchMedia('(max-width:700px)');let previous=scrollY;
addEventListener('scroll',()=>{if(!phone.matches||dialog.open)return;if(Math.abs(scrollY-previous)>52){previous=scrollY;dock(true)}},{passive:true});
phone.addEventListener('change',()=>dock(false));
for(const b of pole.querySelectorAll('[data-toy-open]'))b.onclick=()=>{
 if(dialog.open)return;
 opener=b;closing=false;dialog.showModal();exit.focus({preventScroll:true});
 const g=+b.dataset.toyOpen;
 track('play_zone_open',{game_key:gameKeys[g],game_label:gameLabels[g],entry:'play_pole'});
 choose(g);
};
tabs.forEach((b,i)=>b.onclick=()=>{
 if(i===game&&reward.hidden)return;
 track('play_zone_game_select',{game_key:gameKeys[i],game_label:gameLabels[i]});
 if(i!==game||!reward.hidden)choose(i);
});
function stop(){session?.abort();activity?.destroy?.();activity=null;clearTimeout(unlockTimer)}
function close(){
 if(closing)return;closing=true;
 track('play_zone_close',{game_key:gameKeys[game],game_label:gameLabels[game],level_index:index+1});
 stop();dialog.classList.add('is-closing');
 setTimeout(()=>{dialog.close();dialog.classList.remove('is-closing');view.replaceChildren();opener?.focus({preventScroll:true});closing=false},motion.matches?0:680)
}
exit.onclick=close;dialog.oncancel=e=>{e.preventDefault();close()};
dialog.onclick=e=>{if(e.target===dialog)close()};
function rail(){
 levels.innerHTML=names[game].map((name,i)=>'<button aria-label="Level '+(i+1)+' '+name+(i<progress[game]?', completed':i>progress[game]?', locked':'')+'" title="'+name+'" data-level="'+i+'" aria-current="'+(i===index?'step':'false')+'" '+(i>progress[game]?'disabled':'')+'>'+(i+1)+(i<progress[game]?'<i>★</i>':i>progress[game]?'<i class="padlock"></i>':'')+'</button>').join('');
 levels.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(game,i));
 if(progress.every(x=>x>=5)){
  const award=document.createElement('button');award.title='Get certificate';award.setAttribute('aria-label',award.title);award.textContent='★';award.className='award';
  award.onclick=()=>{stop();view.inert=levels.inert=true;reward.hidden=false;reward.innerHTML='<section class="win"></section>';track('play_zone_certificate_open',{});certificate()};
  levels.append(award)
 }
}
function guide(line){
 return '<div class="coach"><div class="buddy" aria-hidden="true"><img src="world/'+(game===2?'kavi/welcome':'tiger/hello')+'.webp" alt=""><div></div></div><p class="bubble" role="status">'+line+'</p></div>'
}
function speak(line,cheer=false){
 const el=$('.bubble');if(!el)return;el.textContent=line;
 const actor=$('.buddy');clearTimeout(unlockTimer);if(cheer)unlockTimer=setTimeout(()=>actor.classList.remove('happy'),1350);actor.classList.toggle('happy',cheer);if(cheer&&!motion.matches)actor.animate([{translate:'0'},{translate:'0 -12%',offset:.48},{translate:'0'}],{duration:470});
}
async function choose(g,i=last[g]){
 if(closing)return;stop();session=new AbortController();const {signal}=session;
 levelStart=Date.now();
 track('play_zone_level_start',{
  game_key:gameKeys[g],game_label:gameLabels[g],
  level_index:i+1,level_name:names[g][i],first_time:i>=progress[g]
 });
 game=g;index=i;last[g]=i;reward.hidden=true;view.inert=levels.inert=false;reward.replaceChildren();zone.dataset.kind=g;
 tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===g)));rail();
 world.style.setProperty('--scene','url("'+(g===2?'world/compact/hall-'+[0,1,2,3,5][i]:'play/bg'+(g===1?5:i))+'.webp")');
 view.innerHTML='<div class="loading">Getting ready…</div>';
 try{
 const mod=await modules[g]();if(signal.aborted)return;
 const heading='<div class="level-name"><small>Level '+(i+1)+' of 5</small><h2>'+names[g][i]+'</h2></div>';
 activity=mod.mount({view,i,signal,heading,guide,speak,complete,read,store,motion,download});
 dialog.scrollTop=world.scrollTop=0;
 if(!motion.matches)view.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:270});
 }catch(e){console.error(e);view.innerHTML='<button class="action">Try loading again</button>';view.querySelector('button').onclick=()=>choose(g,i)}
}
function complete(summary){
 if(!reward.hidden||closing)return;
 progress[game]=Math.max(progress[game],index+1);store('levels',progress);rail();
 const all=progress.every(x=>x>=5),end=index===4;
 track('play_zone_level_complete',{
  game_key:gameKeys[game],game_label:gameLabels[game],
  level_index:index+1,level_name:names[game][index],
  time_seconds:Math.max(1,Math.round((Date.now()-levelStart)/1000)),
  is_final_level:end,all_levels_complete:all
 });
 reward.hidden=false;reward.scrollTop=0;view.inert=levels.inert=true;
 reward.innerHTML='<section class="win"><img class="victor" alt="" src="world/tiger/jump.webp"><div class="win-stars">★ ★ ★</div><h2>'+(end?awards[game]:'Level '+(index+1)+' complete!')+'</h2><p>'+summary+'</p><div class="win-actions"><button class="action" data-next>'+(end?(all?'Get certificate':'Play another game'):'Next level')+'</button><button class="soft" data-replay>'+(game===1?'Keep colouring':'Play again')+'</button></div>'+(game===1?'<button class="saved-art">Save picture</button>':'')+'<img class="logo-mark" src="assets/logo.webp" alt="Funzora"></section>';
 reward.querySelector('[data-next]').onclick=()=>{if(end&&all)return certificate();if(!end)return choose(game,index+1);choose([1,2,3].map(d=>(game+d)%3).find(g=>progress[g]<5)??0)};
 reward.querySelector('[data-replay]').onclick=()=>{if(game===1){reward.hidden=true;view.inert=levels.inert=false;view.querySelector('.finish-art')?.focus()}else choose(game,index)};
 if(game===1)reward.querySelector('.saved-art').onclick=()=>{track('play_zone_download',{game_key:'art',download:'colouring'});activity.save()};
 reward.querySelector('[data-next]').focus({preventScroll:true});
 const confetti=document.createElement('div');confetti.className='confetti';reward.append(confetti);if(!motion.matches)for(let k=0;k<32;k++){const c=document.createElement('i');c.style.cssText='left:'+Math.random()*100+'%;background:'+['#ffc52e','#fd84ae','#87e7ff','#b397f4'][k%4];confetti.append(c);c.animate([{transform:'translateY(-40px)'},{transform:'translateY(105vh) rotate(640deg)'}],{duration:1400+Math.random()*1100,delay:Math.random()*350,fill:'both'}).onfinish=()=>c.remove()}
}
function download(canvas,filename){canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)})}
function certificate(){
 const section=reward.querySelector('.win');
 section.innerHTML='<img class="logo-mark" alt="Funzora" src="assets/logo.webp"><h2>Super Explorer</h2><p>You finished all 15 levels!</p><label>First name (optional)<input autocomplete="off" maxlength="24" placeholder="Super Explorer"></label><button class="action">Save certificate</button><button class="soft">Back to games</button>';
 section.querySelector('.soft').onclick=()=>choose(game,index);section.querySelector('.action').focus({preventScroll:true});
 section.querySelector('.action').onclick=async()=>{
 track('play_zone_download',{game_key:'certificate',download:'certificate'});
 const name=section.querySelector('input').value.trim()||'A Funzora explorer';
 const c=document.createElement('canvas');c.width=1500;c.height=1050;const p=c.getContext('2d');
 const z=new Image();z.src='world/tiger/jump.webp';const logo=section.querySelector('img');await Promise.all([z.decode(),logo.decode(),document.fonts.ready]);
 p.fillStyle='#fff9ec';p.fillRect(0,0,1500,1050);
 for(const [r,col] of [[20,'#854fc0'],[38,'#ffd166']]){p.strokeStyle=col;p.lineWidth=12;p.strokeRect(r,r,1500-2*r,1050-2*r)}
 p.drawImage(logo,530,90,440,148);p.drawImage(z,1070,508,350,438);
 p.textAlign='center';
 for(const [txt,y,size,col] of [['Funzora Super Explorer',365,95,'#6732a8'],['Awarded to',468,45,'#856297'],[name,603,86,'#eb577d'],['For completing all 15 Play Zone levels',731,47,'#46236f'],['More than just play',883,44,'#6732a8']]){p.fillStyle=col;p.font='500 '+size+'px Fredoka, sans-serif';p.fillText(txt,y>500?610:750,y,y>500?945:1260)}
 download(c,'Funzora-Super-Explorer')
 };
}
dialog.addEventListener('keydown',e=>{if(reward.hidden&&!closing)activity?.key?.(e)});
