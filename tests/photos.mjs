import assert from 'node:assert/strict'
import {validPhoto,viewer} from '../tracking.js'

const code='ABCDEFGHIJKLMNOPQRSTUVWX'
const frame={id:'a'.repeat(24),j:0,pos:-1,done:false,unlocked:false,art:'morgue',z:1,x:.4,y:.3,mark:true,caption:'<проверка>'}
assert.ok(validPhoto(frame))
const shot={...frame,jpeg:'data:image/jpeg;base64,/9j/2Q==',ratio:390/844}
assert.ok(validPhoto(shot))
const html=viewer(shot,code,true,[shot])
assert.ok(html.includes(shot.jpeg))
assert.ok(html.includes('&lt;проверка&gt;'))
for(const override of [{ratio:Infinity},{ratio:0},{jpeg:'https://example.com'},{jpeg:shot.jpeg+'" onerror="x'},{jpeg:shot.jpeg+'a'.repeat(51000)},{x:-1}]){
 assert.ok(!validPhoto({...shot,...override}))
}
console.log('Photo packet checks passed')
