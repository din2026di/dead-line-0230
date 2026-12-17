import assert from 'node:assert/strict'
import {pursuit} from '../pursuit.js'
const clear=(x,z)=>Math.abs(x)<3.62&&Math.abs(z)<4&&(Math.abs(x)>1.42||Math.abs(z)>.81)&&!(z>3.17&&Math.abs(x)>1.3)
function room(j=0){
 const pose={x:0,z:2.86,yaw:0,pitch:0},hits=[]
 const hunt=pursuit({pose,j,clear,hit:()=>hits.push(hunt.pack.map(a=>a.z))})
 return {pose,hits,...hunt}
}
for(const fps of [12,30,60,90,120])for(let j=0;j<7;j++){
 const h=room(j)
 let behind=false
 for(let k=0;k<12*fps;k++){
  const before=h.pack.map(a=>[a.x,a.z])
  h.tick(1/fps)
  h.pack.forEach((a,i)=>{
   assert.ok(clear(a.x,a.z))
   assert.ok(Math.hypot(a.x-before[i][0],a.z-before[i][1])<1.53/fps)
   if(a.attack>0&&a.z>h.pose.z+.35)behind=true
  })
  if(h.hits.length)break
 }
 assert.ok(behind,'attacker must walk into blind spot in room '+j)
 assert.equal(h.hits.length,1)
}
const h=room()
h.pose.light=true
h.tick(.03)
assert.equal(h.pack[0].mode,'hunt')
h.pose.light=false
assert.equal(h.lure(),true)
assert.equal(h.lure(),false)
for(let n=0;n<150;n++)h.tick(1/30)
assert.ok(h.pack.every(a=>a.mode==='decoy'))
assert.equal(h.hits.length,0)
const s=room()
s.noise('soft')
assert.ok(!s.pack.some(a=>a.mode==='listen'))
s.noise('shutter')
assert.ok(s.pack.every(a=>a.mode==='listen'))
const saved=s.pose.pack
s.pose.x=1
const back=pursuit({pose:s.pose,j:0,clear})
assert.equal(back.pack,saved)
assert.equal(back.pack[0].target.x,0)
console.log('Ambush, collisions, sound, beam, attack and diversion verified')
