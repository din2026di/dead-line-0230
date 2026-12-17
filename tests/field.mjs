import assert from 'node:assert/strict'
import {pursuit} from '../pursuit.js'
import {roadClear,supplies} from '../district.js'
for(const [x,z] of supplies)assert(roadClear(x,z))
assert(!roadClear(-1,12))
assert(roadClear(-1,12,.5))
assert(!roadClear(-2.8,7,.6))
assert(!roadClear(-9,9,1))
for(const x of [-9,0,9])assert(roadClear(x,-20))
const pose={street:true,x:0,z:0,pitch:0,yaw:0}
const h=pursuit({pose,j:0,clear:roadClear})
const [target,behind]=h.pack
Object.assign(target,{x:0,z:-2})
Object.assign(behind,{x:0,z:.9})
assert(!h.strike())
assert(h.strike(true))
assert(!behind.stun)
h.tick(.05)
assert(target.z< -2&&target.stun>2)
Object.assign(target,{x:0,z:-1})
assert(h.strike())
assert(target.stun>1)
console.log('Street collisions, jump clearance, attack cone, reach and stun OK')
