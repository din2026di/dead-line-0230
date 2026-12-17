// Coordinates are metres on the same x/z plane as the walkable room.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=(x,z)=>({x,z})
const copy=p=>point(p.x,p.z)
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const patrol=[[-1.85,-3.3],[1.84,-2.16],[1.86,1.98],[0,3.54],[-1.82,2.1],[-1.76,-1.44]].map(v=>point(...v))

export function pursuit({pose,clear,j,hit=()=>{},cue=()=>{}}){
 const pack=pose.pack??=[0,1].map(i=>{
  const side=(j%2?-1:1)*(i?-1:1)
  return {...point(i?side*1.86:side*.54,i?-1.5:-2.89),yaw:i?side:-side*.22,
   mode:i?'flank':'wander',target:copy(patrol[i?4:1]),route:i?4:1,step:i*2,
   focus:0,rest:0,attack:0,voice:0,pace:0,alert:0}
 })
 let time=0
 function line(a,b,sight=false){
  const n=Math.ceil(distance(a,b)/.09)
  for(let i=1;i<=n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
   if(!clear(x,z)&&!(sight&&!pose.low&&Math.abs(x)<1.43&&Math.abs(z)<.82))return false
  }
  return true
 }
 // Visibility graph at the corners of the examination table and both aisles.
 const nodes=[]
 for(const x of [-3,-2.15,-1.75,-1.53,0,1.53,1.75,2.15,3])
  for(const z of [-3.61,-2.16,-.95,.95,1.87,2.84,3.55])
   if(clear(x,z))nodes.push(point(x,z))
 const graph=nodes.map(a=>nodes.flatMap((b,k)=>a!==b&&line(a,b)?[[k,distance(a,b)]]:[]))
 function steer(a,target){
  if(line(a,target))return target
  const cost=nodes.map(p=>line(a,p)?distance(a,p):Infinity),first=nodes.slice(),used=new Set()
  let best=Infinity,via=null
  for(let i=0;i<nodes.length;i++){
   let k=-1
   for(let m=0;m<cost.length;m++)if(!used.has(m)&&(k<0||cost[m]<cost[k]))k=m
   if(cost[k]>=best)break
   used.add(k)
   const total=cost[k]+distance(nodes[k],target)
   if(total<best&&line(nodes[k],target)){best=total;via=first[k]}
   for(const [m,d] of graph[k])if(cost[m]>cost[k]+d){cost[m]=cost[k]+d;first[m]=first[k]}
  }
  return via||a
 }
 function lock(a,mode,target,duration){
  a.mode=mode;a.target=copy(target);a.focus=duration;a.pathTime=0;a.attack=0
 }
 function noise(kind){
  const radius={step:3.1,soft:.82,shutter:6.7,door:5.8}[kind]||0
  for(const a of pack){
   if(a.rest>0||a.mode==='decoy'||a.mode==='hunt'||a.attack>0||distance(a,pose)>radius)continue
   lock(a,'listen',pose,kind==='step'?3:4.7)
   a.voice=0
  }
 }
 function lure(){
  if(pose.cooldown>0)return false
  const target=point(pose.x>0?-1.72:1.72,pose.z>0?-3.51:2.55)
  for(const a of pack){lock(a,'decoy',target,6);a.rest=0}
  pose.cooldown=18
  return true
 }
 function tick(dt){
  time+=dt;pose.cooldown=Math.max(0,(pose.cooldown||0)-dt)
  let danger=0
  for(const [i,a] of pack.entries()){
   const d=distance(a,pose),dx=a.x-pose.x,dz=a.z-pose.z
   const visible=d<8&&line(a,pose,true)
   const away=dx*Math.sin(pose.yaw)+dz*Math.cos(pose.yaw)
   const height=1.36-(pose.low?1.12:1.62)
   const lit=pose.light&&visible&&(-away*Math.cos(pose.pitch)+height*Math.sin(pose.pitch))>.92*Math.hypot(d,height)
   const facing=-(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))>d*.48
   a.rest=Math.max(0,a.rest-dt);a.focus-=dt;a.voice-=dt
   if(a.mode==='decoy'&&a.focus<=0)a.mode='wander'
   const creeping=a.mode==='flank'&&!pose.low
   const rearStrike=away>.51*d&&d<1.6
   if(a.rest<=0&&a.mode!=='decoy'){
    if(lit||visible&&(d<.72||(creeping?rearStrike:facing&&d<(pose.low?1.48:2.65)))){
     if(a.mode!=='hunt'){a.voice=0;lock(a,'hunt',pose,3.2)}
     a.focus=3.2;a.target=copy(pose)
    }else if(a.focus<=0){
     if(i===1&&!pose.low){
      // Head for the blind side. No spawning or teleporting behind the camera.
      const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw)
      const side=dx*cos-dz*sin<0?-1:1
      const relative=(x,z)=>point(pose.x+cos*x+sin*z,pose.z-sin*x+cos*z)
      const rear=relative(0,1.05)
      const flank=relative(side*1.17,.23)
      const candidates=away<.06?[flank,relative(side*1.64,.15),rear]:[rear,relative(side*.64,.91)]
      const goal=candidates.find(p=>clear(p.x,p.z))||patrol.reduce((p,b)=>distance(b,rear)<distance(p,rear)?b:p)
      lock(a,'flank',goal,.44)
     }else{
      if(distance(a,a.target)<.24||a.mode!=='wander')a.route=(a.route+1)%patrol.length
      lock(a,'wander',patrol[a.route],1.2)
     }
    }
   }
   if(a.mode==='hunt'&&a.rest<=0&&facing&&visible&&d<1.04&&line(a,pose)){
    a.attack+=dt
    danger=2
    if(a.attack>1.18){
     hit()
     for(const z of pack){
      lock(z,'retreat',patrol.reduce((p,b)=>distance(b,pose)>distance(p,pose)?b:p),3.7)
      z.rest=3.7
     }
    }
   }else a.attack=0
   if(a.mode==='hunt'&&a.rest<=0)danger=Math.max(danger,1)
   if(a.voice<=0&&d<4.6){
    const pan=(dx*Math.cos(pose.yaw)-dz*Math.sin(pose.yaw))/Math.max(.1,d)
    cue(clamp(pan,1),d,away>0,a.mode==='hunt')
    a.voice=a.mode==='hunt'?1.9:3.8+i
   }
   if(!a.via||time>=a.pathTime||distance(a,a.via)<.095){
    a.via=copy(steer(a,a.target));a.pathTime=time+.25
   }
   const wish=Math.atan2(a.via.x-a.x,a.via.z-a.z)
   const turn=angle(wish-a.yaw)
   const fast=a.mode==='hunt'||a.mode==='decoy'
   if(distance(a,a.via)>.03)a.yaw+=clamp(turn,dt*(fast?4.7:2.45))
   let pace={hunt:1.22,decoy:1.52,listen:.96,wander:.29,flank:.65,retreat:1.12}[a.mode]
   if(distance(a,a.target)<.11||Math.abs(turn)>1.3||a.attack>0)pace=0
   let x=a.x+Math.sin(wish)*pace*dt,z=a.z+Math.cos(wish)*pace*dt
   const other=pack[1-i],gap=Math.hypot(x-other.x,z-other.z)
   if(gap<.54){
    x+=(x-other.x)/Math.max(.01,gap)*dt*.64
    z+=(z-other.z)/Math.max(.01,gap)*dt*.64
   }
   if(d<1.04&&(a.mode==='decoy'||a.mode==='retreat')&&Math.hypot(x-pose.x,z-pose.z)<d){
    const dir=dx*Math.cos(wish)-dz*Math.sin(wish)>0?1:-1
    x+=dir*dz/d*dt*1.19
    z-=dir*dx/d*dt*1.19
    x+=dx/d*dt*.94
    z+=dz/d*dt*.94
   }
   const advance=clear(x,z)&&line(a,point(x,z))&&(Math.hypot(x-pose.x,z-pose.z)>.57||Math.hypot(x-pose.x,z-pose.z)>d)
   a.pace=advance?pace:0
   if(advance){a.x=x;a.z=z}
   a.step+=dt*a.pace*5.7
  }
  return danger
 }
 for(const a of pack){a.pathTime=0}
 return {pack,tick,noise,lure}
}
