// Original layouts. A hint solver searches pushes and the reachable paths between them.
export const boards=[
['#####','#   #','#@$.#','#   #','#####'],
['######','# . .#','# $ $#','#  @ #','#    #','######'],
['#######','#   . #','#  #  #','# $ $ #','#     #','# . @ #','#######'],
['#######','#  .  #','# # $ #','#. $  #','# $ # #','#  @ .#','#######'],
['########','# .  . #','#  #   #','# $ $  #','#    $ #','#   #  #','# . @  #','########']
];
export function level(index){
 const lines=boards[index],n=lines.length,s=lines.join(''),find=c=>Array.from(s,(t,i)=>c.includes(t)?i:-1).filter(i=>i>=0);
 return {n,wall:new Set(find('#')),targets:find('.*'),boxes:find('$*'),hero:s.indexOf('@')};
}
export function move(s,d){
 const to=s.hero+d,i=s.boxes.indexOf(to),boxes=s.boxes.slice();
 if(s.wall.has(to))return;
 if(i>=0){if(s.wall.has(to+d)||boxes.includes(to+d))return;boxes[i]=to+d}
 return {...s,boxes,hero:to}
}
export function solved(s){return s.boxes.every(b=>s.targets.includes(b))}
export function solve(s){
 const dirs=[-1,1,-s.n,s.n],q=[[s,[]]],seen=new Set();
 // Reverse reachability prunes dead lanes and corners.
 const viable=new Set(s.targets);
 for(const p of viable)for(const d of dirs)if(!s.wall.has(p-d)&&!s.wall.has(p-d*2))viable.add(p-d);
 for(let k=0;k<q.length&&k<18000;k++){
 const [a,path]=q[k];if(solved(a))return path;
 const cells=new Map([[a.hero,[]]]);
 for(const [p,steps] of cells)for(const d of dirs)if(!cells.has(p+d)&&!a.wall.has(p+d)&&!a.boxes.includes(p+d))cells.set(p+d,steps.concat(d));
 const key=a.boxes.slice().sort().join(',')+':'+Math.min(...cells.keys());if(seen.has(key))continue;seen.add(key);
 for(const p of a.boxes)for(const d of dirs){
 if(!cells.has(p-d)||!viable.has(p+d)||a.boxes.includes(p+d))continue;
 const next=move({...a,hero:p-d},d);
 if(next)q.push([next,path.concat(cells.get(p-d),d)]);
 }
 }
 return null;
}
