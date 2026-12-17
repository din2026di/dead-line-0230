import * as T from './vendor/three.module.min.js'

// Sculpt in metres around the jaw hinge. The front follows the two portraits'
// eye, nose and mouth landmarks. Continue each section around the occiput.
export function skull(head,older,keep,texture,skin){
 const gauss=(v,w)=>Math.exp(-v*v/(w*w))
 const clamp=v=>Math.min(1,Math.max(0,v))
 const smooth=v=>clamp(v)**2*(3-2*clamp(v))
 const rows=[
  // portrait Y, half width, front depth, rear depth
  [-.231,.001,-.017,.018],[-.21,.037,.025,.055],[-.14,.064,.055,.086],
  [-.045,.079,.077,.102],[.08,.087,.088,.109],[.21,.088,.094,.109],
  [.32,.086,.093,.104],[.39,.085,.084,.101],[.48,.085,.093,.095],
  [.55,.081,.093,.087],[.64,.075,.096,.073],[.75,.071,.099,.056],
  [.84,.065,.096,.031],[.91,.052,.092,-.008],[.974,.035,.086,-.043],[1.028,.002,.071,-.069]
 ]
 function profile(t){
  const k=Math.max(0,rows.findLastIndex(r=>r[0]<=t))
  const a=rows[k],b=rows[k+1]||a
  return a.map((v,i)=>T.MathUtils.lerp(v,b[i],(t-a[0])/(b[0]-a[0]||1)))
 }
 const depth=(u,v)=>{
  const peak=(px,py,rx,ry)=>gauss(u-px,rx)*gauss(v-py,ry)
  let d=.016*peak(.51,.428,.07,.19)+.024*peak(.514,.543,.085,.068)
  d+=.009*peak(.51,.283,.10,.079)
  for(const x of [.339,.675]){
   d+=.009*peak(x,.298,.128,.062)-.009*peak(x,.365,.096,.054)
   d+=.008*peak(x,.363,.041,.027)
   d+=.013*peak(x+(x<.5?-.064:.064),.487,.105,.072)
   d-=.012*peak(x+(x<.5?-.108:.108),.643,.077,.098)
   d+=.013*peak(x<.5?.437:.585,.551,.04,.034)
   d-=.008*peak(x<.5?.448:.581,.568,.021,.015)
  }
  const m=older?.723:.762
  d+=.008*peak(.51,m-.064,.126,.041)+.008*peak(.51,m+.072,.105,.05)
  d-=.012*peak(.51,m,.125,.057)
  return d+.009*peak(.504,.932,.135,.053)
 }
 const positions=[],indices=[],uv=[],colors=[],weights=[],secondary=[]
 const detail=92, rings=96
 function vertex(a,v){
  const [,w,f,b]=profile(v),c=Math.cos(a),x=w*Math.sin(a)
  const u=.503+x*4.44
  const y=.087-v*.217
  const z=(f-b)*.5+(f+b)*.5*(c>0?c**.655:c)+depth(u,v)*smooth(c*2.5)-.009*smooth((v-.6)*2.6)
  return [x,y,z,u]
 }
 for(let k=0;k<=rings;k++){
  const v=1.028-1.259*k/rings
  for(let i=0;i<=detail;i++){
   const a=(i/detail-.5)*Math.PI*2,c=Math.cos(a)
   const [x,y,z,u]=vertex(a,v)
   positions.push(x,y,z)
   const back=smooth((.53-c)*2.65)
   const cover=smooth(-v*5)
   const skinV=Math.abs(v)*.982+.008
   uv.push(u,1-Math.min(.982,skinV))
   secondary.push(.51+.48*i/detail,.51-.44*v,back)
   const shade=(1-.38*back)*(1-(older?.08:.84)*cover)*(1-.26*smooth((v-.85)*5))
   colors.push(shade,shade,shade)
   weights.push(smooth((v-.746)*11)*smooth(c*2))
   if(i<detail&&k<rings){
    const p=k*(detail+1)+i
    indices.push(p,p+1,p+detail+1,p+1,p+detail+2,p+detail+1)
   }
  }
 }
 const geo=keep(new T.BufferGeometry())
 geo.setIndex(indices)
 function attribute(name,values,size){geo.setAttribute(name,new T.Float32BufferAttribute(values,size))}
 attribute('position',positions,3);attribute('uv',uv,2);attribute('color',colors,3);attribute('sideUV',secondary,3)
 geo.computeVertexNormals()
 const jaw=positions.map((v,i)=>v-weights[Math.floor(i/3)]*[0,.010,.005][i%3])
 geo.morphAttributes.position=[new T.Float32BufferAttribute(jaw,3)]
 const material=keep(new T.MeshPhongMaterial({map:texture,bumpMap:texture,bumpScale:.0018,shininess:27,specular:0x151719,vertexColors:true,color:0xdfeced,emissive:0x181a1d,emissiveMap:texture}))
 // Blend into cylindrical skin coordinates across the temples. A planar portrait
 // alone would stretch at grazing angles and reproduce facial features at the back.
 material.onBeforeCompile=shader=>{
  shader.uniforms.neckMap={value:skin}
  shader.vertexShader='attribute vec3 sideUV; varying vec3 vSide;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSide=sideUV;')
  shader.fragmentShader='uniform sampler2D neckMap; varying vec3 vSide;\n'+shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=mix(texture2D(map,vMapUv),texture2D(neckMap,vSide.xy)*vec4(.71,.81,.82,1.),vSide.z);')
 }
 const face=new T.Mesh(geo,material)
 head.add(face)
 for(const dir of [-1,1]){
  const ear=keep(new T.SphereGeometry(1,18,16))
  const tex=ear.attributes.uv,v=ear.attributes.position
  for(let i=0;i<v.count;i++)tex.setXY(i,.5+dir*.397+.033*v.getX(i),.54+.104*v.getY(i))
  const m=new T.Mesh(ear,keep(new T.MeshPhongMaterial({map:texture,bumpMap:texture,bumpScale:.002})))
  m.scale.set(.016,.033,.015);m.position.set(.081*dir,-.011,.012);m.rotation.z=-dir*.23;head.add(m)
 }
 // Tapered locks and whiskers are single-batch strips, rooted on the scalp.
 let seed=older?452:591
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const strands=[],tones=[],faces=[]
 function hair(x,y,z,dx,dy,dz,width,luma,curve){
  const begin=strands.length/3,twist=rand()*6.28
  for(let n=0;n<7;n++){
   const t=n/6,g=Math.sin(t*Math.PI),r=width*(1-.98*t)
   const px=x+t*dx+curve*g*Math.sin(t*5+twist),py=y+t*dy+curve*g*.8,pz=z+dz*t+g*curve*.84
   for(const s of [-1,1]){
    strands.push(px+s*r,py,pz+s*r*Math.sin(twist))
    const col=luma*(.77+.29*g)
    tones.push(col,col*.849,col*.71)
   }
   if(n<6){const p=begin+n*2;faces.push(p,p+1,p+2,p+2,p+1,p+3)}
  }
 }
 for(let n=0;n<(older?690:2300);n++){
  const a=rand()*Math.PI*2-Math.PI,front=Math.cos(a)
  if(older&&front>.49)continue
  const v=rand()*(front>.4?.145:.54)-.205
  const [x,y,z]=vertex(a,v)
  const len=(.035+rand()**2*.106)*(front>.5?.82:1)
  const q=(older?.132:.014)*(.36+rand()**3*3)
  hair(x*1.012,y+.002,z*1.012,Math.sin(a)*(.011+rand()*.022)+(rand()-.5)*.032,-len,front*.024,.0005+rand()*(older?.001:.0027),q,.006+rand()*.012)
 }
 for(let n=0;n<(older?1200:500);n++){
  const a=(rand()-.5)*2.65,v=.64+rand()*.346
  const [x,y,z,u]=vertex(a,v)
  if(Math.abs(u-.51)<.15&&v<.87)continue
  hair(x,y,z,x*rand()*.14,-(.003+rand()**2*(older?.037:.011)),.003+rand()*.006,.00032+rand()*.00058,(older?.16:.024)*rand(),.0022)
 }
 const hairs=keep(new T.BufferGeometry())
 hairs.setAttribute('position',new T.Float32BufferAttribute(strands,3))
 hairs.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 hairs.setIndex(faces);hairs.computeVertexNormals()
 head.add(new T.Mesh(hairs,keep(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x0b0908,shininess:32}))))
 return strength=>{face.morphTargetInfluences[0]=strength}
}
