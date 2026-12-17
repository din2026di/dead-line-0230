import * as T from './vendor/three.module.min.js'
import {gate} from './city.js'

const files=[
 ['СЕКЦИОННАЯ','ИЛЬЯ ТИХОНОВ','БРАСЛЕТ • АНЯ','•••  ━━━'],
 ['ОСТАНОВКА','МАРШРУТ 06','ДЕТСКИЙ ХОР','12 МЕСТ'],
 ['САЛОН 06','БИЛЕТ № 08','ВЕГА','КОНТРОЛЬ'],
 ['РЕМОНТНЫЙ БОКС','КАМЕРА 02','АВТОБУС','02:06'],
 ['БИЛЕТНАЯ КАССА','ВЕГА','ВЕДОМОСТЬ','12 МЕСТ'],
 ['ГАРДЕРОБ','ХОР','СТАРЫЙ ЗАЛ','АНЯ'],
 ['АНТЕННЫЙ ПОСТ','МАЯК','ЭФИР','13 ГОЛОСОВ']
]
export function build(renderer,j,code,pin){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.045,40),objects=new Set(),blocks=[]
 const info=gate(j,code),[title,name,front,back]=files[j],open=[1,4,6].includes(j)
 const use=o=>{objects.add(o);return o}
 const cube=use(new T.BoxGeometry()),plane=use(new T.PlaneGeometry()),materials=new Map()
 function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=use(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function mat(color,lit=false){
  if(color.isMaterial)return color
  const key=color+':'+lit
  if(!materials.has(key)){
   const m=lit?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,map:grit,bumpMap:grit,bumpScale:.018,specular:0x626666,shininess:26})
   materials.set(key,use(m))
  }
  return materials.get(key)
 }
 const mapped=(map,lit=false)=>use(new (lit?T.MeshBasicMaterial:T.MeshLambertMaterial)({map}))
 function mesh(geo,x,y,z,w,h,d,m,rot=0){
  const a=new T.Mesh(geo,mat(m));a.scale.set(w,h,d);a.position.set(x,y,z);a.rotation.y=rot;scene.add(a);return a
 }
 const box=(...args)=>mesh(cube,...args)
 function sign(text,x,y,z,w,h,rot=0,bg='#102024',fg='#ccf6ee',flat=false){
  const tex=texture(512,128,(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(7,7,W-14,H-14)
   c.fillStyle=fg;c.textAlign='center';c.font='bold 74px monospace';c.fillText(text,256,89,468)
   for(let k=0;k<1800;k++){
    c.fillStyle=k%2?'#00000042':'#ffffff12';c.fillRect(rand()*W,rand()*H,rand()*6,rand()*3)
   }
  })
  const label=mapped(tex,true);label.color.setScalar(flat?.39:.60)
  const a=mesh(plane,x,y,z,w,h,1,label,rot)
  if(flat)a.rotation.x=-Math.PI/2
 }
 let seed=903+j
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const loader=new T.TextureLoader()
 function image(id){
  const t=use(loader.load('art/'+id+'.webp'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 const photo=image(info.art)
 const focus=[.527,.681,.763,.667,.657,.636,.743][j]
 const grit=texture(512,512,(c,w,h)=>{
  const data=c.createImageData(w,h)
  for(let i=0;i<data.data.length;i+=4){
   const x=i/4%w,y=Math.floor(i/4/w)
   const f=125+rand()*99+Math.sin(x*.11+Math.sin(y*.08)*3)*12+Math.sin(y*.27+x*.014)*8
   data.data.set([f,f,f,255],i)
  }
  c.putImageData(data,0,0)
  for(let i=0;i<1350;i++){
   c.fillStyle=i%4?'#02060455':'#f9ffff6a'
   c.fillRect(rand()*w,rand()*h,rand()*19,rand()*1.4)
  }
 })
 grit.wrapS=grit.wrapT=T.RepeatWrapping
 // Geometry carries atlas UVs, so one GPU texture serves every object of a material family.
 const atlas={metal:image('surface'),fittings:image('facade'),evidence:image('case')}
 const regions=new Map()
 function finish(m,family,q,gloss=.23,tint='#ededeb'){
  const key=[family,q,gloss,tint].join(':')
  if(!regions.has(key)){
   const g=use(m.geometry.clone()),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++){
    uv.setXY(i,.007+(q%2)*.5+uv.getX(i)*.486,.007+(q<2?.5:0)+uv.getY(i)*.486)
   }
   const map=atlas[family]
   const material=use(new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.013,color:tint,specular:new T.Color(gloss,gloss,gloss),shininess:33}))
   regions.set(key,{g,material})
  }
  const {g,material}=regions.get(key)
  m.geometry=g;m.material=material
  return m
 }
 const port=image('port')
 const sky=use(new T.SphereGeometry(32,60,32))
 sky.scale(-1,1,1)
 const skyline=mapped(port,true);skyline.fog=false
 const horizon=mesh(sky,0,1.3,0,1,1,1,skyline)
 horizon.rotation.y=j*.92
 // Far buildings and the exit stand behind a second row of gates. The three
 // distances vary independently, avoiding perspective baked into the walking surface.
 const farMap=use(new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{art:{value:photo},focus:{value:focus}},
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D art;uniform float focus;
   void main(){
    vec2 uv=vec2(focus+(v.x-.5)*1.12,.50+(v.y-.5));
    float edge=smoothstep(.0,.11,min(uv.x,1.-uv.x))*smoothstep(.0,.1,min(uv.y,1.-uv.y));
    gl_FragColor=vec4(texture2D(art,uv).rgb,edge);
    #include <colorspace_fragment>
   }`
 }))
 const depth=open?18:12.3
 const far=mesh(plane,0,1.62,2.86-depth,depth*1.98,depth,1,farMap)
 far.renderOrder=-5
 function wallSection(x,z,width,angle){
  const n=Math.max(1,Math.round(width/3.6))
  for(let i=0;i<n;i++){
   const off=width*((i+.5)/n-.5)
   finish(box(x+Math.cos(angle)*off,2.38,z-Math.sin(angle)*off,width/n,4.76,.14,iron,angle),'metal',j===3||j===2?3:2,.051)
  }
 }
 // Wet stone reflects the scene through a low-resolution mirrored camera.
 const mirror=use(new T.WebGLRenderTarget(384,384)),eye=new T.PerspectiveCamera()
 const floorMat=use(new T.ShaderMaterial({
  uniforms:{stone:{value:atlas.metal},reflection:{value:mirror.texture},projection:{value:new T.Matrix4()},outdoor:{value:open?1:0}},
  vertexShader:`uniform mat4 projection;varying vec3 world;varying vec4 projected;
   void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;projected=projection*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform sampler2D stone,reflection;uniform float outdoor;varying vec3 world;varying vec4 projected;
   void main(){
    vec2 cell=world.xz*.413;
    vec2 uv=.503+.494*fract(cell);
    vec3 surface=texture2D(stone,uv).rgb;
    float rough=texture2D(stone,.004+.492*fract(world.xz*.37)).r;
    float fresnel=pow(1.-abs(normalize(world-cameraPosition).y),2.);
    vec2 st=projected.xy/max(.001,projected.w)*.5+.5;
    vec2 offset=(surface.rg-.13)*vec2(.021,.085)+vec2(.004,.035)*(rough-.09);
    vec3 image=texture2D(reflection,clamp(st+offset,.001,.999)).rgb;
    float level=.13+.33*fresnel+.13*outdoor;
    float ao=.4+.6*smoothstep(.2,1.8,length(world.xz*vec2(.68,1.3)));
    float lamp=1.-smoothstep(.1,2.5,distance(world.xz,vec2(.7,0.)));
    vec3 color=surface*vec3(.21,.26,.31)*(.4+lamp)+image*level*clamp(.97-rough*3.,.24,1.);
    color+=surface*vec3(.53,.012,.002)*max(0.,1.-distance(world.xz,vec2(2.7,3.8))*.4);
    gl_FragColor=vec4(color*ao,1.);
    #include <colorspace_fragment>
   }`
 }))
 const ground=mesh(plane,0,0,-1.7,open?9:10,13,1,floorMat)
 ground.rotation.x=-Math.PI/2
 let lastReflection=-1e6
 const look=new T.Vector3(),up=new T.Vector3()
 function reflect(now,force=false){
  if(!force&&now-lastReflection<94)return
  lastReflection=now
  camera.updateMatrixWorld()
  eye.position.copy(camera.position);eye.position.y*=-1
  camera.getWorldDirection(look);look.y*=-1
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;eye.up.copy(up)
  eye.lookAt(look.add(eye.position));eye.projectionMatrix.copy(camera.projectionMatrix)
  eye.updateMatrixWorld()
  floorMat.uniforms.projection.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  const target=renderer.getRenderTarget()
  ground.visible=false
  try{renderer.setRenderTarget(mirror);renderer.render(scene,eye)}
  finally{renderer.setRenderTarget(target);ground.visible=true}
 }
 const steel='#475254',iron='#162126',paper='#c7bfa9',rust='#7a271e',white=mat('#d9ffff',true),red=mat('#ff3d23',true)

 scene.background=new T.Color('#030609');scene.fog=new T.FogExp2('#05090a',.089)
 scene.add(new T.HemisphereLight(0xb3cad7,0x614843,.36))
 function lamp(x,y,z,color,intensity,reach){
  const l=new T.PointLight(color,intensity,reach,1.8);l.position.set(x,y,z);scene.add(l)
 }
 lamp(.94,2.72,-.3,0xb6ecff,3.5,6)
 lamp(-2.6,1.8,-2.8,0xff1210,8,6)
 lamp(2.9,1.85,3.8,0xff1910,7,5)
 const haze=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff');g.addColorStop(.14,'#ffffff60');g.addColorStop(.5,'#ffffff13');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 function halo(x,y,z,size,color){
  const a=new T.Sprite(use(new T.SpriteMaterial({map:haze,color,blending:T.AdditiveBlending,opacity:.66,depthWrite:false})))
  a.position.set(x,y,z);a.scale.set(size,size,1);scene.add(a)
 }
 const contact=use(new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
 })}))
 function block(x,z,w,d){
  blocks.push([x,z,w/2+.24,d/2+.24])
  mesh(plane,x,.012,z,w*1.65,d*1.9,1,contact).rotation.x=-Math.PI/2
 }
 // Frame openings with weathered ribs, glazing and raised handles.
 const tube=use(new T.CylinderGeometry(1,1,1,12))
 const pipe=(x,y,z,r,h,m)=>mesh(tube,x,y,z,r,h,r,m)
 const screwGeo=use(new T.SphereGeometry(1,8,6))
 const bolt=(x,y,z,r=.018)=>mesh(screwGeo,x,y,z,r,r,r,steel)
 const glass=use(new T.MeshPhongMaterial({color:'#899995',specular:0xeeeeff,shininess:76,transparent:true,opacity:.115,bumpMap:grit,bumpScale:.018,depthWrite:false,side:T.DoubleSide}))
 if(!open){
  wallSection(-4.23,-4.08,3.4,Math.PI/2)
  wallSection(-4.23,3.93,1.72,Math.PI/2)
  wallSection(4.23,-.52,10.6,Math.PI/2)
  wallSection(0,4.74,8.5,Math.PI)
  for(const z of [-3.9,-1.2,1.5,4.2])finish(box(0,4.65,z,8.5,.1,2.7,iron),'metal',0,.12)
  for(const dir of [-1,1]){
   wallSection(dir*4.23,-7.7,4,Math.PI/2)
   for(const z of [-4.6,-2.46,3.14,4.52]){
    finish(box(dir*4.02,2.3,z,.24,4.6,.24,iron),'metal',0)
    box(dir*3.86,2.16,z,.04,.3,.055,red)
    halo(dir*3.8,2.16,z,.91,0xf71409)
   }
   for(const y of [.13,3.75,4.13]){
    const p=pipe(dir*3.96,y,-.55,.064,10.5,y>4?rust:steel)
    p.rotation.x=Math.PI/2
   }
  }
  for(const z of [-4.1,.3,3.6]){
   finish(box(0,4.27,z,8.26,.19,.16,iron),'metal',0)
   box(0,4.12,z,2.2,.12,.43,steel)
   for(let i=0;i<3;i++)box(0,4.04,z+i*.1-.1,2,.05,.05,white)
   halo(0,4,z,2.5,0xa7eeff)
  }
  // Glazed opening. The port is tens of metres beyond the actual window.
  for(const [y,h] of [[.33,.75],[4.02,1.48]])finish(box(-4.15,y,.35,.17,h,5.63,iron),'metal',2,.07)
  mesh(plane,-3.985,2,.35,5.66,2.62,1,glass,Math.PI/2)
  for(let k=0;k<7;k++)box(-3.96,2,.35+(k-3)*.934,.1,2.75,.065,iron)
  for(const y of [.72,2.62,3.29])box(-3.91,y,.35,.21,.076,5.68,iron)
  for(let k=0;k<5;k++){
   const z=k*1.09-2.15
   box(3.82,1.35,z,.63,2.7,1.04,iron)
   if(j===0){
    for(let n=0;n<3;n++){
     const y=.48+n*.865
     finish(box(3.47,y,z,.146,.835,1,steel),'fittings',0,.39)
     box(3.374,y-.05,z,.056,.073,.245,steel)
     box(3.335,y-.05,z,.041,.039,.159,iron)
    }
   }else{
    finish(box(3.48,1.36,z,.09,2.52,1,steel),'fittings',1,.18)
    pipe(3.395,1.29,z-.32,.031,.25,steel)
    sign('К–0'+(k+1),3.431,1.78,z,.4,.10,-Math.PI/2)
   }
  }
  block(3.74,0,1.04,5.5)
  sign(info.location,0,2.79,4.59,1.52,.32,Math.PI)
  for(let n=-1;n<=1;n++){
   finish(box(n*.88,1.26,4.56,.86,2.52,.16,iron),'metal',3)
   box(n*.88,1.76,4.45,.64,.59,.08,steel)
   const pane=mesh(use(new T.PlaneGeometry()),n*.88,1.76,4.395,.57,.52,1,skyline,Math.PI)
   const uv=pane.geometry.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,.46-.054*n+.039*uv.getX(i),.47+.075*uv.getY(i))
   pipe(n*.88+.32,1,4.38,.026,.29,steel)
  }
 }else{
  for(const dir of [-1,1]){
   for(let i=0;i<9;i++)pipe(dir*4.01,.54,4.4-i*1.23,.04,1.08,steel)
   for(const y of [.48,1.06])pipe(dir*4.01,y,-.4,.046,10.5,iron).rotation.x=Math.PI/2
   for(const z of [-3.78,2.91]){
    pipe(dir*3.95,1.82,z,.087,3.64,steel)
    pipe(dir*3.95,.36,z,.155,.72,iron)
    box(dir*3.95,3.71,z,.5,.13,.5,steel)
    pipe(dir*3.95,3.53,z,.126,.22,dir===1?red:white)
    halo(dir*3.95,3.53,z,2.4,dir===1?0xff190a:0xbbdeff)
   }
  }
  for(const y of [.45,1.06])pipe(0,y,4.56,.038,8.1,iron).rotation.z=Math.PI/2
  for(let x=-4;x<=4;x++)pipe(x,.54,4.56,.04,1.08,steel)
 }
 for(const x of [-3.86,-1.29,1.29,3.86]){
  const h=open?1.43:3.64
  finish(box(x,h/2,-4.92,.109,h,.126,iron),'metal',0)
  box(x,h-.16,-4.84,.067,.095,.044,red)
  halo(x,h-.16,-4.8,.89,0xff2605)
  if(!open)for(const y of [.21,1.1,2.3,3.22])bolt(x,y,-4.846)
 }
 if(!open){
  finish(box(0,3.58,-4.92,8.06,.144,.16,steel),'metal',0)
  for(const x of [-2.58,0,2.58]){
   mesh(plane,x,1.78,-4.93,2.48,3.54,1,glass)
   box(x,.34,-4.87,2.48,.055,.095,steel)
  }
 }
 // Distribution panel, switchgear, hanging insulated leads.
 const panelX=open?3.7:3.82
 if(open)pipe(3.79,.94,3.28,.062,1.88,steel)
 finish(box(panelX,1.43,3.28,.24,1.04,.71,steel),'fittings',3,.11)
 for(let n=0;n<3;n++){
  box(panelX-.131,1.45,3.095+n*.18,.05,.058,.071,iron)
  box(panelX-.157,1.45,3.095+n*.18,.04,.031,.047,n===1?rust:steel)
  const path=new T.CatmullRomCurve3([new T.Vector3(panelX,1,3.43+n*.07),new T.Vector3(panelX-.075,.41,3.43+n*.08),new T.Vector3(panelX-.14,.13,3.12+n*.12),new T.Vector3(panelX,.073,1.5)])
  mesh(use(new T.TubeGeometry(path,15,.018,6,false)),0,0,0,1,1,1,n===1?rust:iron)
 }
 block(panelX,3.28,.3,.71)
 lamp(2.6,2.12,1.43,0xc0e2fc,5,4.6)
 lamp(-2.2,2.47,2.65,0xaccfe8,5.4,4.5)
 if(open)pipe(2.62,1.18,4.42,.055,2.36,iron)
 box(2.62,2.38,4.38,.26,.12,.14,red)
 halo(2.62,2.38,4.2,2.8,0xff1406)
 // Slim reader posts leave the view into each location open.
 for(let i=0;i<3;i++){
  const x=(i-1)*2.58+.46
  box(x,.49,-4.47,.075,.98,.095,steel)
  box(x,1.077,-4.46,.38,.43,.14,iron)
  box(x,1.09,-4.38,.35,.4,.024,steel)
  const active=pin?.pos===i
  box(x,1.263,-4.36,.27,.013,.012,active?white:red)
  halo(x,1.26,-4.34,.4,active?0xb7ecff:0xff160b)
  sign(info.ways[i],x,1.18,-4.359,.33,.083,0,'#11191a','#b7bcb0')
  sign(active?pin.value:'0'+(i+1),x,1.03,-4.359,.285,.119,0,'#100e0b',active?'#ffe9b5':'#c89163')
 }
 for(const x of [-2.4,2.4]){
  block(x,3.88,1.72,.94)
  for(let k=0;k<2;k++){
   finish(box(x,.39+k*.77,3.88,1.69,.75,.93,iron),'fittings',2,.072)
   for(const dx of [-.76,.76])for(const dy of [-.25,.25])bolt(x+dx,.39+k*.77+dy,3.403,.02)
   for(const dx of [-.58,.58])box(x+dx,.39+k*.77,3.88,.059,.76,.95,'#89734a')
  }
  sign('К–4',x,1.18,3.4,.64,.24,Math.PI,'#9b3720','#fff3d4')
 }
 // Island with inspectable evidence. Front, reverse and side stamps are separate meshes.
 const deskStart=scene.children.length
 block(0,0,2.36,1.14)
 for(const x of [-1.04,1.04])for(const z of [-.43,.43]){
  box(x,.5,z,.08,1,.08,iron);box(x,.105,z,.18,.19,.15,steel)
 }
 box(0,.27,0,2.23,.06,1.05,steel);box(0,.94,0,2.36,.1,1.14,j===5?'#87523a':steel)
 finish(box(0,.998,0,2.3,.018,1.08,steel),'evidence',1,.42)
 const shadow=mesh(plane,-.25,1.016,0,1.12,.76,1,contact)
 shadow.rotation.x=-Math.PI/2
 const caseStart=scene.children.length
 finish(box(0,1.235,-.05,.86,.46,.48,iron),'evidence',0,.19)
 finish(box(0,1.47,-.05,.89,.06,.51,iron),'metal',0,.17)
 for(const dir of [-1,1]){
  for(const x of [-.37,.37])for(const y of [1.052,1.398])bolt(x,y,-.05+dir*.25,.014)
  for(const x of [-.27,.27]){
   box(x,1.44,-.05+dir*.26,.087,.119,.024,iron)
   box(x,1.44,-.05+dir*.275,.063,.071,.011,steel)
  }
  for(const z of [-.24,.14])box(dir*.428,1.23,z,.024,.44,.03,steel)
 }
 for(let k=0;k<8;k++)box(-.32+k*.091,1.501,-.05,.03,.008,.38,iron)
 box(0,1.614,-.05,.33,.04,.055,iron)
 for(const x of [-.145,.145]){
  box(x,1.55,-.05,.041,.12,.055,iron)
  for(const side of [-1,1])box(side*.32,1.464,x>0?.212:-.312,.077,.136,.024,steel)
 }
 sign(front,0,1.245,.202,.64,.15,0,'#dedbc6','#222520')
 sign(back,0,1.24,-.302,.64,.16,Math.PI,'#441d14','#ffdfb3')
 for(const d of [-1,1])sign('№ 08',d*.434,1.23,-.05,.4,.15,d*Math.PI/2)
 for(const x of [-.4,.4])box(x,1.227,.195,.026,.434,.02,steel)
 for(const y of [1.035,1.417])box(0,y,.195,.835,.023,.02,steel)
 const caseGroup=new T.Group()
 for(const a of scene.children.slice(caseStart))caseGroup.add(a)
 caseGroup.position.set(-.245,.50,.02)
 caseGroup.scale.set(.70,.52,.78)
 caseGroup.rotation.y=.17
 scene.add(caseGroup)
 const evidence=image(['body','tracks','film','film','body','tracks','city'][j])
 const print=mesh(plane,.297,1.029,.146,.445,.255,1,mapped(evidence,true))
 print.rotation.x=-Math.PI/2;print.rotation.z=.14
 const folder=finish(box(.79,1.018,0,.60,.021,.83,paper),'evidence',3,.015)
 folder.rotation.y=.041
 const report=finish(box(.77,1.034,.018,.5,.006,.72,paper),'evidence',2,.012)
 report.rotation.y=-.088
 sign(name,.77,1.04,.28,.441,.093,0,'#ede5c9','#272323',true)
 finish(box(.22,1.02,-.26,.405,.019,.34,paper),'evidence',3,.018).rotation.y=-.16
 const pen=pipe(.48,1.05,-.15,.011,.42,iron)
 pen.rotation.x=Math.PI/2;pen.rotation.z=-.21
 pipe(.515,1.05,.019,.012,.075,steel).rotation.copy(pen.rotation)
 for(const [x,z,r] of [[-.73,-.22,.05],[-.86,-.18,.023],[-.7,-.31,.016],[-.98,.034,.028]]){
  mesh(screwGeo,x,1.013,z,r,.007,r*.84,rust)
 }
 const ring=use(new T.TorusGeometry(.117,.023,10,40))
 mesh(ring,.75,1.056,-.19,1,1,1,j===5?'#0486da':rust).rotation.x=-Math.PI/2
 box(-.88,1.105,.22,.213,.184,.025,'#95732e')
 box(-.88,1.105,.157,.213,.184,.023,'#987133').rotation.x=.33
 sign('01',-.88,1.105,.235,.175,.151,0,'#efbc37','#140f07')
 const desk=new T.Group()
 for(const a of scene.children.slice(deskStart))desk.add(a)
 desk.scale.y=.90
 scene.add(desk)
 if(j===0||j===5){
  const drop=use(new T.CircleGeometry(1,12))
  for(let i=0;i<36;i++)mesh(drop,-1.7+rand()*.49,.016,2-i*.15,.03+rand()*.08,.05+rand()*.1,1,'#571710').rotation.x=-Math.PI/2
 }
 if(j===2){
  for(const x of [-3.25,3.04]){
   block(x,0,.75,4.86)
   for(let i=-2;i<=2;i++){
    box(x,.51,i,.73,.19,.8,'#994632');box(x,1,i-.36,.73,.98,.12,'#713126')
   }
   box(x,1.65,2.32,.06,3.3,.06,'#e7b848')
  }
 }
 if(j===6||j===3){
  block(-2.87,-2.72,.89,.89)
  for(let i=0;i<3;i++)box(-3.13+i*.26,2,-2.72,.12,4,.12,steel)
  for(let i=0;i<11;i++)box(-2.87,.32*i,-2.72,.74,.06,.16,rust)
  box(-2.87,4,-2.72,.16,.2,.16,red)
 }
 // Scene-specific silhouettes break up the repeating municipal floor plan.
 if(j===0){
  block(-2.87,.16,.9,2.4)
  box(-2.87,.87,.16,.93,.12,2.35,steel)
  box(-2.87,.97,.16,.86,.12,2.29,'#7c8680')
  for(const x of [-3.22,-2.52])for(const z of [-.84,1.15]){
   box(x,.49,z,.06,.8,.06,steel)
   mesh(ring,x,.14,z,1,1,1,iron).rotation.y=Math.PI/2
  }
  for(const x of [-3.32,-2.42]){
   for(const z of [-.58,.78])pipe(x,1.02,z,.022,.34,steel)
   pipe(x,1.19,.1,.022,1.45,steel).rotation.x=Math.PI/2
  }
  const cloth=use(new T.PlaneGeometry(1.34,2.3,36,60))
  const v=cloth.attributes.position
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),z=v.getY(i)
   const crown=.25*Math.exp(-32*(z-.82)**2)+.32*Math.exp(-4*(z-.22)**2)+.16*Math.exp(-3*(z+.6)**2)
   v.setZ(i,crown*Math.exp(-8*x*x)-Math.max(0,Math.abs(x)-.41)*1.6+.023*Math.sin(29*x+6*z)+.011*Math.sin(39*z-11*x))
  }
  cloth.computeVertexNormals()
  const drape=use(new T.MeshPhongMaterial({color:'#8d9996',map:grit,bumpMap:grit,bumpScale:.012,side:T.DoubleSide}))
  mesh(cloth,-2.87,1.072,.16,1,1,1,drape).rotation.x=-Math.PI/2
  sign('БИРКА 08',-2.87,.87,1.346,.53,.17)
 }
 if(j===2){
  for(const x of [-2.4,2.11]){
   box(x,2.39,0,.052,.052,5.6,'#ce9e3f')
   for(let z=-2;z<3;z++){
    box(x,2.26,z,.045,.29,.035,iron)
    mesh(ring,x,2.01,z,1,1,1,'#edc235')
   }
  }
  sign('06   •   КОЛЬЦО',0,1.32,4.59,2,.34,Math.PI,'#100d05','#ffbb40')
 }
 if(j===4||j===1){
  for(const x of [-.84,.84])pipe(x,.87,4.648,.038,1.74,steel)
  if(j===1)sign('06  •  ПЛОЩАДЬ МИРА',0,1.49,4.57,2.21,.39,Math.PI,'#141311','#ffbd5e')
 }
 if(j===4){
  for(const x of [-2.36,2.36]){
   pipe(x,1.42,4.59,.05,2.84,steel)
   box(x,2.73,4.45,.07,.07,.29,iron)
  }
  const buoy=use(new T.TorusGeometry(.45,.095,14,48))
  for(const x of [-2.36,2.36]){
   mesh(buoy,x,2.34,4.43,1,1,1,'#e84e1a')
   for(const side of [-1,1])box(x+.45*side,2.34,4.43,.21,.23,.21,paper)
  }
  sign('РЕЙС  •  ВЕГА',0,1.44,4.59,2.25,.42,Math.PI)
 }
 if(j===5){
  const cable=use(new T.CylinderGeometry(.03,.03,1,8))
  for(let k=0;k<8;k++){
   const x=(k-4)*.33
   mesh(cable,x,1.3,4.34,1,2.6,1,steel)
   box(x,1.73,4.24,.23,.07,.29,steel)
   if(k%3)box(x,1.29,4.07,.27,.87,.17,k===4?'#174b8d':'#3e2d26')
  }
 }
 // Sparse airborne dust indoors and wind-driven rain outdoors.
 const count=open?820:115
 const points=use(new T.BufferGeometry()),v=new Float32Array(count*3)
 for(let i=0;i<v.length;i+=3){v[i]=rand()*8-4;v[i+1]=rand()*5;v[i+2]=rand()*9-4.5}
 points.setAttribute('position',new T.BufferAttribute(v,3))
 const motes=new T.Points(points,use(new T.PointsMaterial({color:0xb8ced2,size:open?.023:.033,transparent:true,map:haze,depthWrite:false,opacity:open?.55:.27,blending:T.AdditiveBlending})))
 scene.add(motes)
 function update(now){
  const t=now*.001
  for(let i=0;i<count;i++){
   const k=i*3
   v[k+1]=5-((i*.371+t*(open?4.7:.062)*(1+i%3*.14))%5)
   v[k]=((i*1.791+t*(open?.84:.021))%8)-4
  }
  points.attributes.position.needsUpdate=true
 }
 // Keep the static world inexpensive on phone GPUs. Group identical solids in
 // world coordinates, including those nested inside the equipment case.
 scene.updateMatrixWorld(true)
 const batches=new Map()
 scene.traverse(m=>{
  if(!m.isMesh||m.material.transparent||m===ground||m===horizon)return
  m.castShadow=m.geometry!==plane
  m.receiveShadow=true
  const key=m.geometry.id+'/'+m.material.id
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(m)
 })
 if(renderer.capabilities.isWebGL2||renderer.extensions.has('ANGLE_instanced_arrays')){
  for(const list of batches.values()){
   if(list.length<3)continue
   const first=list[0],group=use(new T.InstancedMesh(first.geometry,first.material,list.length))
   group.castShadow=first.castShadow;group.receiveShadow=true
   list.forEach((m,k)=>{group.setMatrixAt(k,m.matrixWorld);m.removeFromParent()})
   group.computeBoundingSphere()
   scene.add(group)
  }
 }
 // Fixed overhead light, baked on the first frame; the phone only moves the camera.
 const keyLight=new T.SpotLight(0xd3ebfc,9,7,.99,.58,2)
 keyLight.position.set(.9,3.8,1.3);keyLight.target.position.set(0,.8,0)
 keyLight.castShadow=true
 keyLight.shadow.mapSize.set(1024,1024)
 keyLight.shadow.bias=-.0003;keyLight.shadow.normalBias=.009
 keyLight.shadow.autoUpdate=false;keyLight.shadow.needsUpdate=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 scene.add(keyLight,keyLight.target)
 use(keyLight.shadow)
 return {scene,camera,update,reflect,clear:(x,z)=>Math.abs(x)<3.62&&Math.abs(z)<4&&!blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d),
  dispose(){for(const o of objects)o.dispose()}}
}
