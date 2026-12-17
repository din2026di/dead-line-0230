import {skull} from './skull.js?v=12'
import * as T from './vendor/three.module.min.js'

// Profiles are [height, half width, depth, forward offset]. +Z is the face.
export function infected(scene,pack){
 const resources=new Set()
 const keep=o=>{resources.add(o);return o}
 const loader=new T.TextureLoader()
 function load(name){
  const map=keep(loader.load('art/'+name+'.webp'))
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 const skin=load('suit'),faces=[load('victor'),load('roman')]
 const fabric=(color,spec=0x101010)=>keep(new T.MeshPhongMaterial({map:skin,bumpMap:skin,bumpScale:.004,shininess:16,specular:spec,color,side:T.DoubleSide}))
 const flesh=fabric(0xc9d2cf,0x1e1a18),pants=fabric(0x9ca5ae),boot=fabric(0x484644)
 const coats=[fabric(0xcfdad9),fabric(0xdac6b6)],sleeves=[fabric(0xa1ad96),fabric(0x98675d)]
 const group=(parent,x=0,y=0,z=0)=>{
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function shape(parent,profile,tile,mat,segments=12,start=-Math.PI,end=Math.PI,folds=false){
  const pos=[],uv=[],indices=[],n=segments+1
  for(const [k,[y,w,d,z=0]] of profile.entries()){
   const t=(y-profile[0][0])/(profile.at(-1)[0]-profile[0][0])
   for(let i=0;i<n;i++){
    const u=i/segments,a=start+(end-start)*u
    const ridge=folds?1+.043*Math.sin(16*a+t*8)*Math.sin(t*9)+.033*Math.sin(t*39+Math.cos(5*a)*2):1
    const x=Math.sin(a)*w*ridge
    const f=z+Math.cos(a)*d*ridge
    pos.push(x,y,f);uv.push((tile%2)*.5+.006+u*.488,(tile<2?.5:0)+.006+t*.488)
    if(i<segments&&k<profile.length-1){
     const p=k*n+i;indices.push(p,p+1,p+n,p+1,p+n+1,p+n)
    }
   }
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat);parent.add(mesh)
  return mesh
 }
 function actor(index){
  const root=group(scene),hip=group(root),body=group(hip),head=group(body,0,.696,.059)
  const coat=coats[index]
  shape(hip,[[-.09,.11,.08],[0,.18,.124],[.14,.152,.108]],2,pants)
  const torso=Array.from({length:28},(_,k)=>{
   const u=k/27
   const pinch=Math.exp(-((u-.35)**2)/.024)
   const neck=Math.max(0,(u-.84)/.16)**1.5
   return [-.042+.636*u,.196-.034*pinch+.025*u-.14*neck,.131-.024*pinch-.053*neck,-.012+.027*u]
  })
  shape(body,torso,index,coat,36,-1.62,1.62,true)
  shape(body,torso,2,sleeves[index],24,1.62,Math.PI*2-1.62,true)
  shape(body,[[.51,.092,.084],[.61,.069,.076,.029],[.69,.062,.065,.037]],3,flesh)
  shape(body,[[.503,.136,.121],[.59,.117,.099],[.625,.128,.112]],2,sleeves[index],24,.87,5.41,true)
  const jaw=skull(head,index===1,keep,faces[index],skin)
  const limbs=[]
  for(const side of [-1,1]){
   const thigh=group(hip,side*.099),leg=group(thigh,0,-.418),foot=group(leg,0,-.412)
   shape(thigh,[[-.46,.068,.07],[-.387,.074,.09],[-.332,.079,.081],[-.28,.074,.081],[-.13,.098,.116],[.04,.087,.112]],2,pants,18,-Math.PI,Math.PI,true)
   shape(leg,[[-.385,.062,.071],[-.31,.068,.071],[-.28,.061,.081],[-.17,.073,.092,-.018],[-.05,.072,.077],[.042,.059,.069]],2,pants,18,-Math.PI,Math.PI,true)
   shape(foot,[[-.081,.075,.147,.068],[-.058,.078,.152,.066],[-.006,.073,.141,.064],[.032,.066,.081],[.12,.068,.073]],2,boot)
   const arm=group(body,side*.186,.454),elbow=group(arm,0,-.307),hand=group(elbow,0,-.272)
   const sleeve=sleeves[index]
   const armRows=[[-.345,.062,.071],[-.31,.068,.075],[-.292,.063,.07],[-.254,.075,.078],[-.218,.069,.082],[-.13,.076,.091],[-.044,.086,.096],[0,.089,.104],[.044,.083,.093],[.074,.062,.068],[.095,.015,.019]]
   shape(arm,armRows,2,sleeve,22,-Math.PI,Math.PI,true)
   shape(elbow,[[-.284,.035,.032],[-.248,.037,.036],[-.207,.042,.042],[-.144,.051,.056],[-.096,.058,.064],[.01,.066,.063],[.032,.041,.045]],3,flesh,18)
   const hem=shape(elbow,[[-.147,.064,.067],[-.129,.065,.069],[-.12,.071,.074],[-.085,.073,.078],[-.064,.063,.074],[.017,.067,.072]],2,sleeve,36,-Math.PI,Math.PI,true)
   const edge=hem.geometry.attributes.position
   for(let i=0;i<37;i++)edge.setY(i,edge.getY(i)-.012-.038*Math.sin(i*1.57)**8-.012*Math.cos(i*.87266))
   hem.geometry.computeVertexNormals()
   shape(hand,[[-.109,.032,.016,-.009],[-.088,.044,.022,-.005],[-.056,.042,.027],[-.02,.035,.026],[.014,.033,.031],[.025,.028,.025]],3,flesh,18)
   const fingers=[]
   for(let f=0;f<5;f++){
    const digit=group(hand,side*(f===4?-.033:(f-1.5)*.02),f===4?-.039:-.09,0)
    digit.rotation.z=side*(f===4?-.74:(f-1.5)*.126)
    digit.rotation.x=f===4?.52:.087*(f-1)
    fingers.push(digit)
    const l=[.065,.083,.088,.071,.055][f]
    shape(digit,[[-l,.004,.005,-.033],[-l*.9,.008,.008,-.03],[-l*.73,.008,.008,-.023],[-l*.6,.009,.009,-.016],[-l*.46,.009,.01,-.009],[0,.011,.013,-.006]],3,flesh,6)
   }
   limbs.push({side,thigh,leg,foot,arm,elbow,hand,fingers})
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#000c');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  const shadow=keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(canvas)),transparent:true,depthWrite:false}))
  const patch=new T.Mesh(keep(new T.CircleGeometry(.48,24)),shadow)
  patch.rotation.x=-Math.PI/2;patch.position.y=.016;root.add(patch)
  root.scale.setScalar(index?.963:1.04)
  let previous,heading=0,hunt=0,moving=0,attack=0
  return (a,t)=>{
   const first=previous===undefined,dt=first?0:Math.min(.15,t-previous)
   previous=t
   const mix=(v,target,speed)=>first?target:T.MathUtils.damp(v,target,speed,dt)
   const gait=a.step,breath=Math.sin(t*2.7+index)
   moving=mix(moving,Math.min(1,a.pace*2.7),10)
   hunt=mix(hunt,a.mode==='hunt'?1:0,6.8)
   attack=mix(attack,Math.min(1,a.attack*1.25),11)
   const delta=Math.atan2(Math.sin(a.yaw-heading),Math.cos(a.yaw-heading))
   heading=mix(heading,heading+delta,12)
   const turn=first?0:T.MathUtils.clamp(delta,-.52,.52)
   jaw(.12+.14*(1+Math.sin(4.7*t+index))+attack*(.47+.12*Math.sin(11*t)))
   root.position.set(a.x,0,a.z);root.rotation.y=heading
   hip.position.y=.89-.018*moving*Math.cos(gait*2)-.041*attack
   hip.rotation.y=.095*Math.sin(gait)*moving
   body.rotation.set(.18+.031*breath+.105*hunt+.118*attack,-hip.rotation.y*1.9+.38*turn,.053*Math.cos(gait)+.075*(index?1:-1))
   head.rotation.set(-body.rotation.x-.07*hunt+.035*Math.sin(t*4.2)+.18*(1-hunt)-(index?.37:.16)*attack,turn+.26*Math.sin(t*1.33+index)*(1-hunt)-body.rotation.y,.09*Math.sin(t*1.8)+.047*Math.sin(t*8.6))
   for(const {side,thigh,leg,foot,arm,elbow,hand,fingers} of limbs){
    const cycle=gait+(side<0?Math.PI:0),swing=Math.sin(cycle)*moving
    const lift=Math.max(0,Math.cos(cycle))*moving*(side===(index?1:-1)?.52:1)
    const z=.236*swing,y=hip.position.y-.081-.096*lift
    const knee=Math.acos(Math.max(-1,Math.min(1,(y*y+z*z-.418**2-.412**2)/(2*.418*.412))))
    thigh.rotation.x=-Math.atan2(z,y)-knee*.496
    leg.rotation.x=knee;foot.rotation.x=-thigh.rotation.x-knee+.18*lift
    arm.rotation.z=side*(.145+.063*hunt+.05*breath+.043*Math.sin(3*t+side))
    arm.rotation.x=-.25+.41*swing-(side===1?.44:.97)*hunt-(side===1?.83:.41)*attack+.09*Math.sin(t*3+side)
    elbow.rotation.x=-.32-.18*Math.sin(t*3+side)
    fingers.forEach((finger,i)=>{
     finger.rotation.x=(i===4?.52:.087*(i-1))+.125*Math.sin(t*3.1+i+side)+.49*attack
    })
    hand.rotation.set(.44+.14*Math.sin(t*4.7+side)-.38*attack,side*.36,side*.16*Math.cos(t*2.7))
   }
  }
 }
 const figures=pack.map((_,i)=>actor(i))
 return {update:t=>figures.forEach((animate,i)=>animate(pack[i],t)),dispose(){for(const o of resources)o.dispose()}}
}
