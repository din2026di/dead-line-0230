import * as T from './vendor/three.module.min.js'

// Profiles are [height, half width, depth, forward offset]. +Z is the face.
export function infected(scene,pack){
 const resources=new Set()
 const keep=o=>{resources.add(o);return o}
 const skin=keep(new T.TextureLoader().load('art/infected.webp'))
 skin.colorSpace=T.SRGBColorSpace;skin.anisotropy=4
 const fabric=(color)=>keep(new T.MeshPhongMaterial({map:skin,bumpMap:skin,bumpScale:.006,shininess:12,specular:0x151515,color,side:T.DoubleSide}))
 const flesh=fabric(0xc9d2cf),pants=fabric(0x9ca5ae),boot=fabric(0x484644)
 const coats=[fabric(0xb3c3cf),fabric(0xb36a52)]
 const group=(parent,x=0,y=0,z=0)=>{
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function shape(parent,profile,tile,mat,segments=12,start=-Math.PI,end=Math.PI,face=false){
  const pos=[],uv=[],indices=[],n=segments+1
  for(const [k,[y,w,d,z=0]] of profile.entries()){
   const t=(y-profile[0][0])/(profile.at(-1)[0]-profile[0][0])
   for(let i=0;i<n;i++){
    const u=i/segments,a=start+(end-start)*u
    const x=Math.sin(a)*w
    let f=z+Math.cos(a)*d
    if(face){
     const peak=(px,py,rx,ry)=>Math.exp(-(((u-px)/rx)**2+((t-py)/ry)**2))
     f+=.035*peak(.51,.53,.095,.105)+.014*peak(.5,.71,.06,.18)
     for(const side of [.25,.76])f+=.011*peak(side,.87,.19,.05)-.01*peak(side,.775,.128,.058)+.009*peak(side,.61,.14,.08)
     f-=.021*peak(.51,.241,.15,.105)
    }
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
  const root=group(scene),hip=group(root),body=group(hip),head=group(body,0,.686,.043)
  const coat=coats[index]
  shape(hip,[[-.09,.11,.08],[0,.18,.124],[.14,.152,.108]],3,pants)
  const torso=[[-.025,.196,.137],[.025,.207,.142],[.12,.166,.11],[.21,.161,.125],[.32,.19,.119],[.425,.222,.145],[.512,.211,.116],[.562,.126,.087],[.58,.075,.061]]
  shape(body,torso,2,coat,20,-1.62,1.62)
  shape(body,torso,3,coat,16,1.62,Math.PI*2-1.62)
  shape(body,[[.508,.081,.064],[.61,.062,.063,.029],[.69,.048,.045,.04]],1,flesh)
  shape(body,[[.503,.136,.121],[.59,.117,.099],[.625,.128,.112]],3,coat,14,1.06,5.22)
  // Brow, eye sockets, nose, cheeks and open jaw are sculpted into the face mesh.
  const face=Array.from({length:37},(_,k)=>{
   const t=k/36
   return [-.126+t*.215,.049+.046*Math.sin(t*2.15)**.6,.083+.021*Math.sin(t*2.8),.017]
  })
  shape(head,face,0,flesh,38,-1.29,1.29,true)
  shape(head,face,1,flesh,20,1.29,2*Math.PI-1.29)
  shape(head,[[.089,.091,.09,.017],[.117,.076,.082,.009],[.136,.055,.061],[.146,.001,.001]],1,index?flesh:boot,26)
  shape(head,[[-.143,.002,.001,.025],face[0]],1,flesh)
  const limbs=[]
  for(const side of [-1,1]){
   const ear=group(head,side*.091,.016,.009)
   shape(ear,[[-.035,.007,.006],[0,.016,.021],[.034,.009,.014],[.039,.002,.001]],1,flesh)
   const thigh=group(hip,side*.099),leg=group(thigh,0,-.418),foot=group(leg,0,-.412)
   shape(thigh,[[-.46,.068,.07],[-.387,.074,.09],[-.332,.079,.081],[-.28,.074,.081],[-.13,.098,.116],[.04,.087,.112]],3,pants)
   shape(leg,[[-.385,.062,.071],[-.31,.068,.071],[-.28,.061,.081],[-.17,.073,.092,-.018],[-.05,.072,.077],[.042,.059,.069]],3,pants)
   shape(foot,[[-.081,.075,.147,.068],[-.058,.078,.152,.066],[-.006,.073,.141,.064],[.032,.066,.081],[.12,.068,.073]],3,boot)
   const arm=group(body,side*.199,.478),elbow=group(arm,0,-.307),hand=group(elbow,0,-.272)
   shape(arm,[[-.348,.064,.07],[-.27,.063,.076],[-.23,.074,.082],[-.121,.079,.088],[0,.085,.098],[.065,.058,.068],[.081,.004,.004]],3,coat)
   shape(elbow,[[-.27,.043,.041],[-.204,.049,.048],[-.12,.061,.068],[.01,.066,.063],[.032,.041,.045]],1,flesh)
   shape(elbow,[[-.125,.067,.067],[-.09,.068,.082],[-.07,.062,.078],[.017,.067,.072]],3,coat)
   shape(hand,[[-.106,.037,.021],[-.077,.046,.026],[-.02,.036,.024],[.021,.034,.028]],1,flesh)
   for(let f=0;f<5;f++){
    const digit=group(hand,side*(f-1.5)*.021,f===4?-.036:-.091,0)
    digit.rotation.z=side*(f===4?.63:(f-1.5)*.132)
    const l=[.061,.082,.091,.074,.061][f]
    shape(digit,[[-l,.004,.006,-.025],[-l*.86,.008,.009,-.022],[-l*.47,.009,.011,-.004],[0,.011,.013]],1,flesh,6)
   }
   limbs.push({side,thigh,leg,foot,arm,elbow,hand})
  }
  const shadow=keep(new T.MeshBasicMaterial({color:0x000000,opacity:.46,transparent:true,depthWrite:false}))
  const patch=new T.Mesh(keep(new T.CircleGeometry(.33,16)),shadow)
  patch.rotation.x=-Math.PI/2;patch.position.y=.016;root.add(patch)
  root.scale.setScalar(index?.963:1.04)
  return (a,t)=>{
   const moving=Math.min(1,a.pace*2.7),gait=a.step,breath=Math.sin(t*2.7+index)
   const attack=Math.min(1,a.attack*1.25),hunt=a.mode==='hunt'?1:0
   root.position.set(a.x,0,a.z);root.rotation.y=a.yaw
   hip.position.y=.89-.028*moving*Math.cos(gait*2)-.048*attack
   hip.rotation.y=.095*Math.sin(gait)*moving
   body.rotation.set(.16+.065*breath+.12*hunt+.18*attack,-hip.rotation.y*1.9,.053*Math.cos(gait)+.075*(index?1:-1))
   head.rotation.set(-body.rotation.x+.05*Math.sin(t*5),.18*Math.sin(t*1.33+index)*(1-hunt),.125*Math.sin(t*1.8)+.065*Math.sin(t*8.6))
   for(const {side,thigh,leg,foot,arm,elbow,hand} of limbs){
    const cycle=gait+(side<0?Math.PI:0),swing=Math.sin(cycle)*moving
    const lift=Math.max(0,Math.cos(cycle))*moving
    const z=.236*swing,y=hip.position.y-.081-.096*lift
    const knee=Math.acos(Math.max(-1,Math.min(1,(y*y+z*z-.418**2-.412**2)/(2*.418*.412))))
    thigh.rotation.x=-Math.atan2(z,y)-knee*.496
    leg.rotation.x=knee;foot.rotation.x=-thigh.rotation.x-knee+.18*lift
    arm.rotation.z=side*(.14+.09*hunt+.045*breath)
    arm.rotation.x=-.31+.36*swing-.77*hunt-.42*attack+(side===1?.105:-.13)
    elbow.rotation.x=-.32-.18*Math.sin(t*3+side)
    hand.rotation.x=.37+.12*Math.sin(t*5)
   }
  }
 }
 const figures=pack.map((_,i)=>actor(i))
 return {update:t=>figures.forEach((animate,i)=>animate(pack[i],t)),dispose(){for(const o of resources)o.dispose()}}
}
