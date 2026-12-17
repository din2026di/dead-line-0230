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
const wallColors=['#48736f','#344b64','#783828','#4e5960','#345566','#643f38','#304456']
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
 function surface(){
  const tex=texture(1024,1024,(c,W,H)=>{
   c.fillStyle='#283339';c.fillRect(0,0,W,H)
   for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    c.fillStyle=y<4?'#98a19b':wallColors[j]
    c.fillRect(x*128+1,y*128+1,126,126)
    c.fillStyle='rgba(0,0,0,'+rand()*.16+')';c.fillRect(x*128,y*128,128,128)
   }
   for(let n=0;n<26000;n++){
    c.fillStyle=rand()<.5?'#ffffff10':'#00000012';c.fillRect(rand()*W,rand()*H,rand()*5,rand()*16)
   }
   {
    c.fillStyle='#19282d';c.fillRect(0,483,W,28)
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0009');g.addColorStop(.33,'#0000');g.addColorStop(.8,'#0002');g.addColorStop(1,'#000c')
    c.fillStyle=g;c.fillRect(0,0,W,H)
   }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1);return mapped(tex)
 }
 // The original illustration supplies the deep field. Project from the entry
 // viewpoint across the far set and wet ground, keeping the foreground physical.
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
 const backdrop=use(new T.ShaderMaterial({
  uniforms:{photo:{value:photo},focus:{value:focus},grit:{value:grit}},
  vertexShader:`varying vec3 world;
   void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 world;uniform sampler2D photo,grit;uniform float focus;
   void main(){
    vec3 d=world-vec3(0.,1.62,2.86);
    vec2 uv=vec2(focus,.50)+vec2(.565*d.x,d.y)/max(.15,-d.z);
    float below=1.-smoothstep(.0,.31,uv.y);
    vec2 noise=texture2D(grit,world.xz*vec2(.36,1.6)).rg;
    float edge=smoothstep(.0,.10,min(uv.x,1.-uv.x))*smoothstep(.0,.12,1.-uv.y);
    vec3 color=texture2D(photo,clamp(uv,.001,.999)).rgb;
    float wet=texture2D(grit,world.xz*vec2(.14,.46)).r;
    vec2 refl=vec2(focus+world.x*.058,.27+.047*(world.z+5.));
    vec3 spill=texture2D(photo,refl+(noise-.65)*vec2(.03,.24)).rgb;
    vec3 ground=(vec3(.014,.019,.021)+spill*.47)*wet*wet*(noise.x+.18);
    color=mix(color*edge,ground,below);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }))
 const steel='#475254',iron='#162126',paper='#c7bfa9',rust='#7a271e',white=mat('#d9ffff',true),red=mat('#ff3d23',true)
 const wall=surface(false)
 scene.background=new T.Color('#030609');scene.fog=new T.FogExp2('#05090a',.089)
 scene.add(new T.HemisphereLight(0xb3cad7,0x614843,.36))
 function lamp(x,y,z,color,intensity,reach){
  const l=new T.PointLight(color,intensity,reach,1.8);l.position.set(x,y,z);scene.add(l)
 }
 lamp(.94,2.72,-.3,0xb6ecff,6,6)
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
 mesh(plane,0,0,-.52,21,10.6,1,backdrop).rotation.x=-Math.PI/2
 mesh(plane,0,3.3,-5.78,21,6.6,1,backdrop)
 for(const dir of [-1,1]){
  const r=-dir*Math.PI/2
  if(!open){
   box(dir*4.23,2.44,-4.08,.15,4.9,3.39,wall)
   for(let z of [-3.6,-4.86]){
    box(dir*4.02,1.95,z,.24,3.9,.26,iron)
    box(dir*3.86,2.16,z,.04,.3,.055,red)
    halo(dir*3.8,2.16,z,.91,0xf71409)
   }
   box(dir*4.23,2.44,1.2,.15,4.9,7.2,wall)
   box(dir*4.1,.11,1.2,.14,.22,7.2,iron)
   for(let i=0;i<4;i++)box(dir*4.07,2.12,i*1.89-1.6,.18,4.24,.14,iron)
   box(dir*4,2.15,-2.42,.25,4.3,.24,iron)
  }else{
   for(let i=0;i<8;i++)box(dir*4.01,.54,4.4-i*1.32,.052,1.08,.052,steel)
   for(const y of [.48,1.06])box(dir*4.01,y,-.4,.064,.067,10.5,iron)
  }
 }
 if(!open){
  box(0,4.65,1.2,8.5,.1,7.2,iron)
  for(const z of [.3,3.6]){
   box(0,4.27,z,8.26,.19,.16,iron)
   box(0,4.12,z,2.2,.12,.43,steel)
   for(let i=0;i<3;i++)box(0,4.04,z+i*.1-.1,2,.05,.05,white)
   halo(0,4,z,2.5,0xa7eeff)
  }
  for(const x of [-3.8,-3.56,3.76])box(x,3.88,1.2,.15,.15,7.2,x>0?rust:steel)
  box(0,2.31,4.74,8.5,4.65,.14,wall)
 }else{
  const rear=image(j===4?'roof':'quay')
  mesh(plane,0,2.5,7.9,18,10,1,mapped(rear,true),Math.PI)
  for(const dir of [-1,1])mesh(plane,dir*8.98,2.5,1.05,13.7,10,1,mapped(rear,true),-dir*Math.PI/2)
 }
 box(2.62,2.38,4.38,.26,.12,.14,red)
 halo(2.62,2.38,4.2,2.8,0xff1406)
 const contact=use(new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
 })}))
 function block(x,z,w,d){
  blocks.push([x,z,w/2+.24,d/2+.24])
  mesh(plane,x,.012,z,w*1.65,d*1.9,1,contact).rotation.x=-Math.PI/2
 }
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
 // An additional window looks out across the harbour.
 if(!open){
  const view=image(j===2?'quay':j===0?'depot':'city')
  mesh(plane,-3.97,1.99,.64,4.88,2.58,1,mapped(view,true),Math.PI/2)
  for(let k=0;k<6;k++)box(-3.91,2,.64+(k-2.5)*.98,.1,2.75,.065,iron)
  for(const y of [.72,2.62,3.29])box(-3.89,y,.64,.15,.076,5.04,iron)
 }
 if(!open)for(let i=0;i<5;i++){
  const z=i*1.09-2.15
  box(3.82,1.3,z,.63,2.6,1.04,iron)
  box(3.48,1.31,z,.06,2.48,.99,i===2?rust:steel)
  for(let k=0;k<4;k++)box(3.44,2.25-k*.075,z,.025,.036,.64,iron)
  box(3.41,1.2,z-.32,.09,.24,.055,paper)
  sign('К–0'+(i+1),3.439,1.75,z,.64,.19,-Math.PI/2)
 }
 if(!open)block(3.76,0,.8,5.5)
 if(!open)sign(info.location,0,2.36,4.59,1.52,.32,Math.PI)
 for(const x of [-2.4,2.4]){
  block(x,3.88,1.72,.94)
  for(let k=0;k<2;k++){
   box(x,.39+k*.77,3.88,1.69,.75,.93,k===1?steel:iron)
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
 box(0,.998,0,2.3,.018,1.08,'#9eabaa')
 const shadow=mesh(plane,-.25,1.016,0,1.12,.76,1,contact)
 shadow.rotation.x=-Math.PI/2
 const caseStart=scene.children.length
 box(0,1.235,-.05,.86,.46,.48,'#344342')
 box(0,1.47,-.05,.89,.06,.51,iron)
 box(0,1.614,-.05,.33,.04,.055,iron)
 for(const x of [-.145,.145]){
  box(x,1.55,-.05,.041,.12,.055,iron)
  for(const side of [-1,1])box(side*.32,1.464,x>0?.212:-.312,.077,.136,.024,steel)
 }
 sign(front,0,1.245,.194,.76,.2,0,'#dedbc6','#222520')
 sign(back,0,1.24,-.294,.74,.22,Math.PI,'#441d14','#ffdfb3')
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
 box(.77,1.02,0,.54,.02,.74,paper)
 sign(name,.77,1.034,.02,.51,.17,0,'#ede5c9','#272323',true)
 for(let i=0;i<5;i++)box(.77,1.036,.15+i*.035,.4-i*.023,.003,.008,steel)
 const ring=use(new T.TorusGeometry(.117,.023,10,40))
 mesh(ring,.75,1.056,-.19,1,1,1,j===5?'#0486da':rust).rotation.x=-Math.PI/2
 box(-.88,1.105,.22,.213,.184,.025,'#95732e')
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
 if(j===1||j===2){
  for(const x of [-2.4,2.11]){
   box(x,2.39,0,.052,.052,5.6,'#ce9e3f')
   for(let z=-2;z<3;z++){
    box(x,2.26,z,.045,.29,.035,iron)
    mesh(ring,x,2.01,z,1,1,1,'#edc235')
   }
  }
  sign('06   •   КОЛЬЦО',0,1.32,4.59,2,.34,Math.PI,'#100d05','#ffbb40')
 }
 if(j===4){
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
 return {scene,camera,update,clear:(x,z)=>Math.abs(x)<3.62&&Math.abs(z)<4&&!blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d),
  dispose(){for(const o of objects)o.dispose()}}
}
