import {clamp,mix,ramp,stride} from './acting.js';

const arc=u=>4*clamp(u)*(1-clamp(u));
// Compose in units of floor space and attach the props to the scenic art.
export function stage({w,h,x,progress:p,compact,move,look,lead,forward,fly,leap,action,chapter,kick}){
 const unit=Math.max(h/10,Math.min(h/8,w/(compact?8.5:9.27)));
 const W=w/unit,H=h/unit;
 const start=1-ramp(p,.03,.42),end=ramp(p,4.66,4.98),door=start+end;
 const slide=forward?ramp(p,.46,.605)*(1-ramp(p,.92,1)):0;
 const care=ramp(p,3.68,3.96)*(1-ramp(p,4.08,4.48));
 const px=W*(compact?.493:.567)+door*W*(compact?-.106:-.10)+care*W*.03-lead-.2*look;
 const base=H*(compact?.829:.837);
 const depth=Math.min(1,W/8.15);
 const zoom=1+.025*move+.009*look;
 const pitch=Math.max(H*1.034,8.73,W*.647)*zoom*1.5;
 const size=Math.min(pitch/1.5,H*1.238);
 const top=Math.min(0,H*.5-size*.495+.074*look);
 const cx=px+.99*door+.23*(1-door)-.28*slide+.135*look;
 const rooms=Array.from({length:6},(_,i)=>({cx:cx+(i-p)*pitch,top,w:pitch,h:size}));
 const slideX=.5+(px-rooms[1].cx)/pitch;
 const lift=forward?ramp(slideX,-.03,.063)*(1-ramp(slideX,.49,.543))*(1-ramp(p,.975,.9999)):0;
 const coast=lift*ramp(slideX,.173,.224)*(1-ramp(slideX,.448,.524));
 let step=0;
 for(let i=0;i<6;i++)step+=ramp(slideX,.029+i*.028,.053+i*.028)/6;
 const bank=ramp(slideX,.207,.455);
 const surface=.602-step*.267+.194*bank;
 const up=lift*Math.max(0,base-top-size*surface);
 const seatHeight=1-.391*lift+.087*coast;
 const standing=Math.min(H*(compact?.808:.846),6.923)*(.788+.212*door-.036*care-.062*move);
 const kH=Math.min(standing*seatHeight,(base-up-.061*H)/(.858-.182*coast));
 const kHop=(chapter===0||chapter===1||chapter===5)?arc((leap-.188)/.59)*.76:0;
 const reach=(chapter>=2&&chapter<=4)?ramp(action,.025,.302)-ramp(action,.67,.95):0;
 const cubCross=ramp(p,.018,.306)*(1-ramp(p,4.73,4.996));
 const d=mix(2.519,-2.017,cubCross)+.324*care;
 const kavi={x:px,y:base-up-kHop,h:kH,hop:kHop,sit:coast,reach,up};
 const zH=standing*(.56+.014*door-.065*care-.024*move);
 const cubHop=.679*arc((fly-.07)/.71)+kick*.433;
 const zora={x:px+d*depth,y:base+.147-.287*move-.273*Math.sin(cubCross*Math.PI)+.11*care-cubHop,h:zH,hop:cubHop};
 const cakeX=x+(rooms[3].cx+pitch*.156-px);
 const cakeY=base-(top+.479*size);
 const bunch=Math.min(3.966,(W-px)-1.042);
 return {unit,ox:(px-x)*unit,base,rooms,kavi,zora,cakeX:cakeX-stride*3,cakeY,bunch,door,depth,slide,spot:chapter}
}
export function scenery(ctx,stage,tiles,unit,w,h){
 const {rooms,spot}=stage;
 ctx.save();ctx.scale(unit,unit);
 const W=w/unit,H=h/unit;
 ctx.fillStyle='#edcfea';ctx.fillRect(0,0,W,H);
 for(let i=0;i<rooms.length;i++){
    const r=rooms[i],left=r.cx-r.w*.5;
    if(left>=W+.32||left+r.w<-.32)continue;
    let src=tiles[i]?.naturalWidth?tiles[i]:tiles[spot]?.naturalWidth?tiles[spot]:tiles[0];
    if(!src?.naturalWidth)continue;
    const start=i?left:Math.min(0,left),width=i===5?Math.max(W-start,r.w):r.w+(left-start);
    ctx.drawImage(src,start,r.top,width+.02,r.h)
 }
 for(let i=1;i<rooms.length;i++){
   const r=rooms[i],x=r.cx-r.w*.5;
   if(x<-.41||x>W+.41)continue;
   const grad=ctx.createLinearGradient(x-.39,0,x+.39,0);
   for(const [p,c] of [[0,'#9567bb'],[.18,'#d6abef'],[.31,'#e8c3ff'],[.53,'#d3a3ec'],[.9,'#ab76cc'],[1,'#9665bc']])grad.addColorStop(p,c);
   ctx.fillStyle=grad;ctx.fillRect(x-.39,0,.78,H);
   for(let j=.5;j<H;j+=1.05){
    ctx.fillStyle='#7647aa42';ctx.fillRect(x-.39,j,.78,.027);
    ctx.fillStyle='#fff6ff57';ctx.fillRect(x-.39,j+.029,.78,.023)
   }
 }
 ctx.restore()
}
