import {finale,tally,desks,route} from '../signal.js'
import {lead,reward,special,masks} from '../leads.js'
import {documentFor} from '../protocols.js'
import assert from 'node:assert/strict'
const code='ABCDEFGHIJKLMNPQRSTUVWXY'
for(const [n,p] of desks.entries())for(let r of [0,1])for(let m of masks){
const id=p[r][0];assert(lead(id,m).length===4)
for(let c of [0,1,...(masks.indexOf(m)>2?[2]:[])]){
const k=reward(id,m,c);assert('prw'.includes(k))
const h=[{m,c},{m,c}]
const a=route(n,r,h,code),b=route(n,1-r,h,code)
assert.equal(b.table.find(([x])=>a.signal.includes('«'+x+'»'))[1],a.answers[a.correct])
}}
let endings=new Set(),seed=1543
for(let i=0;i<20000;i++){
const h=[],rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
for(let n=0;n<3;n++){
const a=[0,1].map(r=>{const m=masks[rand(6)];return {m,c:rand(masks.indexOf(m)>2?3:2),ok:rand(4)!==0}})
h.push(a,[0,1].map(r=>({answer:route(n,r,a,code).correct,c:rand(2)})))
}
h.push([0,1].map(()=>({answer:1,c:rand(3)})))
endings.add(finale(h,code)[0])
for(let a of h[0])a.ok=false
assert.notEqual(finale(h,code)[0],'Никто не пропал')
}
console.log(endings)
assert.equal(endings.size,9)
for(let n=0;n<3;n++)for(const r of [0,1]){
 const doc=documentFor(n,r,code)
 assert.match(doc.correct,n===2&&r?/^\d{2}$/:/^\d{4}$/)
}
const moves=[{m:1,c:0,ok:true},{m:2,c:1,ok:false}]
const timed=[{c:2,answer:0},{c:0,answer:1}]
assert.equal(finale([moves,timed],code)[0],'На полуслове')
assert.equal(finale([moves,timed,moves,timed,moves,timed],code)[0],'Мёртвая линия')
