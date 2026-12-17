// Shared metre coordinates for collisions, the operator terminal and the field map.
export const blocks=[[-9,-10,8,12],[9,-10,8,12],[-9,10,8,12],[9,10,8,12]]
export const cars=[[-2.8,7],[3,-11],[-14.6,-7],[14.5,13],[2.8,18]]
export const fences=[[-1,12],[1,-6]]
export const supplies=[[-2,18,'pipe'],[6,1,'drink'],[-7,-1,'flare']]
export const patrolRoute=[[0,3],[-3,-18],[14,0],[0,17],[-14,0],[0,-9]].map(([x,z])=>({x,z}))
export const obstacles=[...blocks,...cars.map(([x,z])=>[x,z,1.9,4.4])]
export function roadClear(x,z,y=0){
 return Math.abs(x)<16.6&&Math.abs(z)<21.5&&!obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.31&&Math.abs(z-b)<d/2+.31)&&
 (y>.44||!fences.some(([a,b])=>Math.abs(x-a)<1.9&&Math.abs(z-b)<.35))
}
export function streetMap(p){
 const rect=([x,z,w,d],color)=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+color+'"/>'
 return '<svg viewBox="-18 -25 36 49" aria-label="Схема квартала"><rect x="-17" y="-22" width="34" height="44" fill="#192a32"/><path d="M0 -21V22M-17 0H17" stroke="#52666e" stroke-width=".28" stroke-dasharray="1 1"/>'+
 obstacles.map((o,i)=>rect(o,i<4?'#485a60':'#90a0a4')).join('')+fences.map(([x,z])=>rect([x,z,3.3,.5],'#eda853')).join('')+
 [-9,0,9].map((x,i)=>'<text x="'+x+'" y="-21" fill="#ffd385" font-size="3.1" text-anchor="middle">'+(i+1)+'</text>').join('')+
 supplies.map(([x,z],i)=>p.taken?.[i]?'':'<circle cx="'+x+'" cy="'+z+'" r=".72" fill="#faf2bc"/>').join('')+
 p.pack.map(a=>'<circle cx="'+a.x+'" cy="'+a.z+'" r=".94" fill="#ff5449"/>').join('')+
 '<g transform="translate('+p.x+' '+p.z+') rotate('+p.dir+')"><path d="M0 0L-3 -5H3Z" fill="#6de6f855"/><path d="M0 -2L1.3 1L0 .5L-1.3 1Z" fill="#85fff1"/></g></svg>'
}
