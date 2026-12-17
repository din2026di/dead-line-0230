import assert from 'node:assert/strict'
import {applyKit,health} from '../aid.js'
import {tally} from '../signal.js'
const d={me:{cost:8},damage:12}
assert.equal(health(55,d),35)
assert.equal(applyKit(55,d,1),50)
assert.equal(health(55,d),85)
assert.equal(applyKit(55,d,1),0)
assert.equal(applyKit(55,d,2),15)
assert.equal(health(55,d),100)
assert.equal(applyKit(55,d,3),0)
const g={cost:24,damage:30,system:1,ok:true,c:0,m:1,healed:50}
const partner={...g,healed:0,cost:0,damage:0}
assert.equal(tally([ [g,partner] ],'ABCDEFGHIJKLMNOPQRSTUVWX').hp[0],96)
console.log('Healing, 100 HP limit, duplicates, stage history verified')
const critical={damage:20}
assert.equal(health(10,critical),0)
assert.equal(applyKit(10,critical,1),50)
assert.equal(health(10,critical),50)
import {remainingKits} from '../aid.js'
const medic={...partner,m:3,healed:10,kits:1}
const log=[[{...g,kits:1},medic]]
assert.equal(tally(log,'ABCDEFGHIJKLMNOPQRSTUVWX').hp[1],100)
assert.equal(remainingKits([],0,0),5)
assert.equal(remainingKits(log,0,0),3)
assert.equal(remainingKits(log,1,2),0)
assert.equal(remainingKits(log,2,1),0)
assert.equal(remainingKits(log,3,1),0)
