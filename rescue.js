import * as T from './vendor/three.module.min.js'
import {makeHead} from './rescue-head.js?v=13'
const {sin,cos,PI,abs}=Math
const TAU=2*PI
const clip=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clip(t)**2*(3-2*clip(t))
const swing=(a,b,t)=>a+(b-a)*t

// Every surface is built in the same bind space. Each vertex can straddle joints.
// Collect the many small hardware details in the same draw as the larger pieces.
function tailor(rig,keep){
 const bones=[],surfaces=new Map()
 function joint(parent,x,y,z){
  const bone=new T.Bone()
  bone.position.set(x,y,z);parent.add(bone)
  bone.bindPos=bone.position.clone()
  if(parent.bindPos)bone.bindPos.add(parent.bindPos)
  bone.slot=bones.push(bone)-1
  return bone
 }
 function part(bone,geo,cloth,tile,transform,blend){
  if(!surfaces.has(cloth))surfaces.set(cloth,{xyz:[],uv:[],idx:[],ids:[],weights:[],rgb:[]})
  const {xyz,uv,idx,ids,weights,rgb}=surfaces.get(cloth)
  const base=xyz.length/3,attr=geo.attributes
  const p=new T.Vector3(),st=new T.Vector2()
  for(let i=0;i<attr.position.count;i++){
   p.fromBufferAttribute(attr.position,i);st.fromBufferAttribute(attr.uv,i)
   const light=transform?.(p,st,i)??1
   const [other,w]=blend?.(p)||[bone,0]
   p.add(bone.bindPos)
   xyz.push(p.x,p.y,p.z)
   ids.push(bone.slot,other.slot,0,0);weights.push(1-w,w,0,0)
   rgb.push(light,light,light)
   uv.push(.007+tile%2*.5+clip(st.x)*.486,.007+(tile<2?.5:0)+clip(st.y)*.486)
  }
  if(geo.index){for(const i of geo.index.array)idx.push(i+base)}
  else for(let i=0;i<attr.position.count;i++)idx.push(i+base)
  geo.dispose()
 }
 function stitch(){
  rig.updateMatrixWorld(true)
  const skeleton=keep(new T.Skeleton(bones))
  for(const [material,s] of surfaces){
   const g=keep(new T.BufferGeometry())
   g.setIndex(s.idx)
   for(const [name,arr,size] of [['position',s.xyz,3],['uv',s.uv,2],['color',s.rgb,3],['skinWeight',s.weights,4]])
    g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(s.ids,4));g.computeVertexNormals()
   const mesh=new T.SkinnedMesh(g,material)
   mesh.frustumCulled=false;rig.add(mesh);mesh.bind(skeleton)
  }
  surfaces.clear()
 }
 // Cross-sections from hem to collar, using interpolated girth and centreline.
 function shell(bone,rows,mat,tile,{start=-PI,arc=TAU,around=30,steps=34,wrinkle=0,blend,finish}={}){
  const geo=new T.PlaneGeometry(1,1,around,steps)
  part(bone,geo,mat,tile,(p,uv)=>{
   const u=uv.x,t=uv.y,a=start+u*arc
   const y=swing(rows[0][0],rows.at(-1)[0],t)
   let k=1
   while(k<rows.length-1&&rows[k][0]<y)k++
   const A=rows[k-1],B=rows[k],r=(y-A[0])/(B[0]-A[0])
   const val=i=>swing(A[i]||0,B[i]||0,r)
   const fold=wrinkle*(.53*sin(13*a+t*7)+.62*cos(t*43+4*sin(3*a))+.29*sin(t*79+9*a))*(.52+.48*sin(PI*t))
   p.set(val(4)+sin(a)*(val(1)+fold),y,val(3)+cos(a)*(val(2)+fold))
   return finish?.(p,uv,a,t)??1
  },blend)
 }
 return {joint,part,shell,stitch}
}

export function infected(scene,pack){
 const resources=new Set()
 const keep=o=>{resources.add(o);return o}
 function load(name){
  const tex=keep(new T.TextureLoader().load('art/'+name+'.webp'))
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const jacket=load('rescue'),kit=load('harness'),faces=[load('sick'),load('medic')]
 function cloth(tex,tint,spec){
  return keep(new T.MeshPhongMaterial({map:tex,color:tint,bumpMap:tex,bumpScale:.0026,
   vertexColors:true,side:T.DoubleSide,specular:spec,shininess:22}))
 }
 const leather=cloth(kit,0x9d9a95,0x1d1b19),metal=cloth(kit,0xe3e6e5,0x474749)
 const pants=cloth(jacket,0xa0a5ac,0x101112)
 function make(index){
  const rig=new T.Group();scene.add(rig)
  const {joint,part,shell,stitch}=tailor(rig,keep)
  const oilskin=cloth(jacket,index?0x41819e:0xab957d,0x222423)
  const hip=joint(rig,0,.922,0),spine=joint(hip,0,.13,0),chest=joint(spine,0,.252,0)
  const neck=joint(chest,0,.204,.014),head=joint(neck,0,.144,.048)
  const limbs=[]
  function box(b,x,y,z,w,h,d,m=leather,tile=2,rz=0){
   const g=new T.BoxGeometry(w,h,d);g.rotateZ(rz);g.translate(x,y,z);part(b,g,m,tile)
  }
  function line(b,path,radius,m=leather,tile=2){
   const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)))
   part(b,new T.TubeGeometry(curve,path.length*4,radius,7,false),m,tile)
  }
  function disc(b,x,y,z,r,d,tile=3){
   const g=new T.CylinderGeometry(r,r,d,36)
   g.rotateX(PI/2);g.translate(x,y,z);part(b,g,metal,tile)
  }
  function ring(b,x,y,z,r,t){
   const g=new T.TorusGeometry(r,t,9,36);g.translate(x,y,z);part(b,g,metal,3)
  }
  const waist=p=>p.y<.14?[hip,1-smooth((p.y+.01)/.15)]:[chest,smooth((p.y-.14)/.19)]
  const pattern=[[-.152,.222,.168,-.008],[-.144,.221,.162,-.012],[-.10,.217,.151,-.012],[-.012,.179,.119],[.052,.181,.137],[.156,.171,.128],[.241,.199,.142],[.313,.22,.153],[.398,.209,.131],[.448,.135,.11],[.472,.085,.081]]
  for(const back of [0,1]){
   shell(spine,pattern,oilskin,back,{start:back?PI/2:-PI/2,arc:PI,steps:58,around:40,blend:waist,wrinkle:.007,
    finish(p,uv,a,t){
     p.y-=(1-smooth(t*13))*(.019+.013*sin(9*a)+.007*cos(a*14))
     const stains=.75+.21*sin(PI*t)-.32*(1-smooth(t*4))-.12*sin(13*a+t*7)*cos(t*21)
     return stains
    }})
  }
  shell(neck,[[-.115,.133,.119],[-.035,.119,.10],[.04,.105,.099,.009],[.117,.076,.061,.034]],leather,2,{wrinkle:.006,blend:p=>[chest,1-smooth((p.y+.075)/.14)]})
  shell(spine,[[-.046,.206,.148],[-.038,.209,.152],[.026,.206,.147],[.031,.197,.138]],leather,2,{steps:6,blend:waist})
  box(spine,0,-.007,.152,.096,.066,.021,metal,3)
  box(spine,0,-.007,.166,.064,.038,.009)
  for(const side of [-1,1]){
   box(spine,side*.138,-.008,.111,.094,.125,.082,leather,1)
   // Heavy straps follow the shoulders to the air supply.
   line(chest,[[side*.142,-.154,.115],[side*.143,.025,.121],[side*.135,.163,.085],[side*.126,.204,-.025],[side*.135,.142,-.113],[side*.139,-.143,-.116]],.019)
   box(chest,side*.143,.063,.135,.05,.058,.022,metal,3)
   box(chest,side*.143,.063,.151,.033,.036,.012)
   box(chest,side*.086,-.073,.161,.108,.122,.056,leather,1)
   line(chest,[[side*.106,.18,.086],[side*.11,.12,.17],[side*.06,.047,.209]],.008)
  }
  box(chest,0,.003,-.159,.27,.374,.121,leather,1)
  shell(chest,[[-.244,.031,.034,-.248],[-.215,.096,.082,-.248],[.107,.096,.082,-.248],[.151,.06,.055,-.248],[.164,.036,.03,-.248]],metal,3,{steps:28})
  for(const y of [-.137,.067])shell(chest,[[y,.099,.087,-.248],[y+.033,.099,.087,-.248]],leather,2,{steps:2})
  const mask=joint(chest,0,.053,.202)
  shell(mask,[[-.068,.028,.034],[-.046,.086,.04],[.013,.09,.049],[.067,.044,.032],[.074,.021,.015]],leather,2,{steps:17})
  disc(mask,0,.045,.009,.031,.029,2)
  for(const s of [-1,1]){
   disc(mask,s*.07,.008,.02,.025,.048)
   ring(mask,s*.07,.008,.045,.02,.004)
  }
  disc(mask,0,-.013,.054,.062,.047)
  disc(mask,0,-.013,.081,.055,.006,0)
  ring(mask,0,-.013,.084,.057,.006)
  line(chest,[[.073,.042,.216],[.14,-.024,.234],[.216,-.096,.154],[.24,-.11,-.063],[.174,.054,-.138],[.046,.14,-.24]],.014)
  const face=makeHead(head,index,keep,faces[index],jacket,kit)
  for(const side of [-1,1]){
   const thigh=joint(hip,side*.104,0,0),knee=joint(thigh,0,-.425,0),ankle=joint(knee,0,-.408,0)
   shell(thigh,[[-.79,.084,.084],[-.75,.071,.074],[-.63,.081,.094,-.01],[-.515,.076,.087],[-.446,.078,.099,.012],[-.395,.094,.102],[-.27,.104,.11],[-.14,.1,.115],[.01,.095,.113],[.098,.082,.08]],pants,3,
    {steps:58,wrinkle:.009,blend:p=>p.y<-.29?[knee,1-smooth((p.y+.508)/.162)]:[hip,smooth((p.y+.094)/.162)]})
   box(knee,0,-.005,.098,.125,.155,.032,leather,1)
   shell(ankle,[[-.084,.08,.157,.065],[-.05,.081,.16,.065],[-.006,.078,.151,.06],[.035,.073,.112,.031],[.102,.074,.081],[.18,.081,.086]],leather,2,{wrinkle:.003})
   shell(ankle,[[-.09,.075,.15,.067],[-.082,.083,.162,.067],[-.055,.084,.16,.067]],metal,3,{steps:4})
   for(let k=0;k<4;k++)box(ankle,0,.04+k*.022,.136-k*.016,.083,.009,.012)
   const arm=joint(chest,side*.202,.091,0),elbow=joint(arm,0,-.313,0),wrist=joint(elbow,0,-.267,0)
   const sleeve=p=>p.y<-.17?[elbow,1-smooth((p.y+.396)/.167)]:[chest,.75*smooth((p.y+.075)/.17)*smooth((.05-side*p.x)/.13)]
   shell(arm,[[-.536,.075,.088],[-.505,.079,.086],[-.456,.073,.076],[-.364,.086,.09],[-.318,.086,.083],[-.276,.082,.084],[-.188,.085,.097],[-.092,.092,.098],[-.021,.096,.105],[.037,.091,.088],[.072,.066,.059],[.089,.018,.02]],oilskin,2,
    {steps:54,wrinkle:.008,blend:sleeve})
   for(const y of [-.476,-.206]){
    const radius=y<-.3?.084:.098
    shell(arm,[[y,radius,radius+.007],[y+.034,radius,radius+.007]],metal,3,{steps:4,wrinkle:.002,blend:sleeve})
   }
   shell(wrist,[[-.111,.037,.021,-.013],[-.091,.05,.032,-.009],[-.052,.048,.035],[-.018,.044,.033],[.022,.051,.041],[.043,.057,.055],[.095,.057,.059]],leather,2,{blend:p=>[elbow,smooth((p.y+.032)/.089)]})
   const fingers=[]
   for(let i=0;i<5;i++){
    const thumb=i===4,l=[.069,.082,.093,.081,.059][i]
    const base=joint(wrist,side*(thumb?-.036:(i-1.5)*.021),thumb?-.035:-.086,-.005)
    const tip=joint(base,0,-l*.5,0)
    shell(base,[[-l,.002,.003],[-l*.94,.009,.01],[-l*.64,.01,.012],[-l*.45,.012,.013],[.003,.014,.017]],leather,2,
     {around:10,steps:10,blend:p=>[tip,1-smooth((p.y/l+.73)/.43)]})
    fingers.push({base,tip})
   }
   limbs.push({side,thigh,knee,ankle,arm,elbow,wrist,fingers})
  }
  stitch()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  const patch=new T.Mesh(keep(new T.PlaneGeometry(1.05,.86)),keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(canvas)),transparent:true,depthWrite:false})))
  patch.rotation.x=-PI/2;patch.position.y=.016;rig.add(patch)
  rig.scale.set(index?.92:1,index?.97:1.04,index?.94:1)
  let last,turn=0,running=0,strike=0,walk=0
  return (a,t)=>{
   const dt=last===undefined?1:Math.min(.15,t-last);last=t
   const damp=(u,v,r)=>T.MathUtils.damp(u,v,r,dt)
   const yaw=Math.atan2(sin(a.yaw-turn),cos(a.yaw-turn))
   turn=damp(turn,turn+yaw,13)
   running=damp(running,a.mode==='hunt'?1:0,7)
   strike=damp(strike,smooth(a.attack/.92),12)
   walk=damp(walk,Math.min(1,a.pace*2.7),10)
   const step=a.step,breath=sin(t*3+index),lean=index?-.07:.08
   rig.position.set(a.x,0,a.z);rig.rotation.y=turn
   hip.position.y=.907-.023*walk*cos(2*step)-strike*.043
   hip.rotation.y=.102*sin(step)*walk
   spine.rotation.set((a.stun>0?-.44:0)+.122+.128*running+.173*strike,-hip.rotation.y*.86,.039*cos(step)*walk+lean)
   chest.rotation.set(.099+.027*breath,-hip.rotation.y*.81+Math.min(.22,Math.max(-.22,yaw*.37)),.03*breath)
   neck.rotation.set(-.12-.12*running,0,lean*.57)
   head.rotation.set(.037*sin(t*4.4)-.13*running-.22*strike,Math.max(-.44,Math.min(.44,yaw))+.24*sin(t*1.4+index)*(1-running),.043*sin(6*t)-lean*.45)
   face(.135+.08*breath+.69*strike)
   mask.rotation.set(.066*breath,.078*walk*cos(step),-.16+.13*sin(step)*walk)
   for(const {side,thigh,knee,ankle,arm,elbow,wrist,fingers} of limbs){
    const cycle=step+(side<0?PI:0),s=sin(cycle)*walk
    const lift=Math.max(0,cos(cycle))*walk*(side===(index?1:-1)?.6:1)
    const z=.236*s,y=hip.position.y-.088-.101*lift
    const bend=Math.acos(Math.max(-1,Math.min(1,(y*y+z*z-.425**2-.408**2)/(2*.425*.408))))
    thigh.rotation.x=-Math.atan2(z,y)-bend*.491
    knee.rotation.x=bend;ankle.rotation.x=-thigh.rotation.x-bend+.19*lift
    const lead=side===(index?1:-1)
    arm.rotation.set(-.35+.37*s-(lead?.93:.47)*running-(lead?.32:.77)*strike+.08*sin(2.9*t+side),-.12*side,side*(.21+.047*breath+.06*running))
    elbow.rotation.x=-.26-.18*sin(2.45*t+side)-.11*running
    wrist.rotation.set(.39+.08*sin(t*4+side)-.33*strike,side*.39,side*.14*cos(t*2.54))
    fingers.forEach(({base,tip},i)=>{
     base.rotation.z=side*(i===4?-.85:(i-1.5)*.177)
     base.rotation.x=(i===4?.39:.076*i)+.09*sin(3*t+i+side)+.38*strike
     tip.rotation.x=.39+.18*sin(2.3*t+i)+.49*strike
    })
   }
  }
 }
 const actors=pack.map((a,i)=>make(i))
 return {update:t=>actors.forEach((animate,i)=>animate(pack[i],t)),dispose(){for(const o of resources)o.dispose()}}
}
