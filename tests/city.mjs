import {gate,blank,operate,packet} from '../city.js'
import assert from 'node:assert/strict'
for(const code of ['ABCDEFGHJKLMNPQRSTUVWXYZ','234567892345678923456789']){
 for(let j=0;j<7;j++)for(let m of [0,1]){
  const runner={me:blank(),them:blank()},op={me:blank(),them:blank()},g=gate(j,code)
  const act=(r,a)=>{
   const d=r?op:runner
   operate(a,j,r,d,code,()=>{},()=>{})
   const dest=r?runner:op
   dest.them=packet(d.me)||blank()
  }
  act(0,'pass');assert.equal(runner.me.done,false)
  act(1,'cam'+((j+1)%7));act(1,'set'+m);assert.equal(op.me.mode,-1)
  act(1,'cam'+j);act(1,'set'+m)
  const i=g.lane(m)
  assert.notEqual(i,g.lane(1-m))
  act(0,'move'+((i+1)%3));assert.equal(runner.me.cost,8)
  act(1,'unlock'+g.pin(i));assert(!op.me.open)
  act(0,'move'+i);act(1,'unlock000');act(0,'pass');assert(!runner.me.done)
  act(1,'unlock'+g.pin(i));assert(op.me.open)
  const restored={me:blank(),them:packet(op.me)}
  assert(operate('pass',j,0,restored,code))
  assert.equal(restored.me.pos,i)
  assert(restored.me.done)
  assert.equal(operate('pass',j,0,restored,code),undefined)
  act(0,'pass');assert(runner.me.done)
 }
}
console.log('28 routes verified')
