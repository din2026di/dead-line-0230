export const missingHP=(base,state)=>100-base+(state.me?.cost||0)+(state.damage||0)+(state.lock&&[3,5,6].includes(state.m)?10:0)-(state.healed||0)
export const health=(base,state)=>Math.min(100,Math.max(0,100-missingHP(base,state)))

// The survivor owns the health ledger. Repeated relay packets acknowledge
// the same stage and sequence instead of consuming a second kit.
export function applyKit(base,state,request){
 if(!Number.isSafeInteger(request)||request!==(state.kits||0)+1)return 0
 const missing=missingHP(base,state)
 if(missing<=0)return 0
 const amount=Math.min(50,missing)
 state.healed=(state.healed||0)+amount+Math.max(0,missing-100)
 state.kits=request
 state.lastGain=amount
 return amount
}

export function remainingKits(history,own,peer){
 const spent=history.flat().reduce((sum,a)=>sum+(a.kits||0),0)
 return Math.max(0,5-spent-(own||0)-(peer||0))
}
