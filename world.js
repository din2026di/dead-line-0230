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
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.045,40),objects=new Set(),blocks=[]
 const info=gate(j,code),[title,name,front,back]=files[j],open=j===6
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
  if(!materials.has(key))materials.set(key,use(new (lit?T.MeshBasicMaterial:T.MeshLambertMaterial)({color})))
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
   c.fillStyle=fg;c.textAlign='center';c.font='bold 73px sans-serif';c.fillText(text,256,89,468)
  })
  const a=mesh(plane,x,y,z,w,h,1,mapped(tex,true),rot)
  if(flat)a.rotation.x=-Math.PI/2
 }
 let seed=903+j
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function surface(floor){
  const tex=texture(1024,1024,(c,W,H)=>{
   c.fillStyle=floor?'#1a2429':'#283339';c.fillRect(0,0,W,H)
   for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    c.fillStyle=floor?'#4b5659':y<4?'#98a19b':wallColors[j]
    c.fillRect(x*128+1,y*128+1,126,126)
    c.fillStyle='rgba(0,0,0,'+rand()*.16+')';c.fillRect(x*128,y*128,128,128)
   }
   for(let n=0;n<26000;n++){
    c.fillStyle=rand()<.5?'#ffffff10':'#00000012';c.fillRect(rand()*W,rand()*H,rand()*5,rand()*(floor?4:16))
   }
   if(!floor){
    c.fillStyle='#19282d';c.fillRect(0,483,W,28)
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0009');g.addColorStop(.33,'#0000');g.addColorStop(.8,'#0002');g.addColorStop(1,'#000c')
    c.fillStyle=g;c.fillRect(0,0,W,H)
   }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,floor?2:1);return mapped(tex)
 }
 const steel='#374448',iron='#162126',paper='#e9dfbf',rust='#992c20',white=mat('#d9ffff',true),red=mat('#ff3d23',true)
 const floor=surface(true),wall=surface(false)
 scene.background=new T.Color('#09121d');scene.fog=new T.FogExp2('#0a1922',.065)
 scene.add(new T.HemisphereLight(0xc8eaff,0x645443,1.05))
 function lamp(x,y,z,color,intensity,reach){
  const l=new T.PointLight(color,intensity,reach,1.65);l.position.set(x,y,z);scene.add(l)
 }
 lamp(-.25,2.85,1,0xc0faff,10,7);lamp(2.9,2.35,-3,0xff361b,10,5);lamp(-3,2,-2.5,0x67bfff,5,5)
 box(0,-.07,0,8.5,.14,9.5,floor)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,w=i%2?9.4:8.4,r=i%2?4.2:4.7
  box(-Math.sin(a)*r,open?.49:1.9,-Math.cos(a)*r,w,open?.98:3.8,.14,wall,a)
  box(-Math.sin(a)*(r-.09),open?1:.14,-Math.cos(a)*(r-.09),w,.16,.12,iron,a)
 }
 if(!open){
  box(0,3.83,0,8.5,.1,9.5,steel)
  for(const z of [-3,0,3]){
   box(0,3.61,z,8.26,.19,.16,iron)
   box(0,3.46,z,2.2,.12,.43,steel);box(0,3.38,z,2,.05,.33,white)
  }
  for(const x of [-3.8,-3.56,3.76])box(x,3.28,0,.15,.15,9.25,x>0?rust:steel)
 }else{
  for(let n=0;n<52;n++){
   const a=n*2.4,r=10+rand()*9,h=2+rand()*8
   box(Math.sin(a)*r,h/2-4,Math.cos(a)*r,2,h,2,steel)
   box(Math.sin(a)*r,h-4,Math.cos(a)*r,.12,.1,.12,red)
  }
 }
 const contact=use(new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
 })}))
 function block(x,z,w,d){
  blocks.push([x,z,w/2+.24,d/2+.24])
  mesh(plane,x,.012,z,w*1.65,d*1.9,1,contact).rotation.x=-Math.PI/2
 }
 for(let i=0;i<3;i++){
  const x=(i-1)*2.58
  box(x,1.39,-4.53,2.03,2.79,.16,iron)
  box(x,1.31,-4.43,1.82,2.61,.07,steel)
  box(x,1.77,-4.38,1.22,.55,.06,iron)
  box(x,1.77,-4.34,1.13,.46,.02,i===2?mat('#661c13',true):mat('#163345',true))
  box(x+.65,1.07,-4.32,.29,.06,.12,paper)
  box(x,2.74,-4.4,.51,.055,.1,pin?.pos===i?white:red)
  sign(info.ways[i],x,2.32,-4.38,1.51,.34)
  sign(pin?.pos===i?pin.value:'0'+(i+1),x-.43,1.1,-4.38,.54,.2,0,'#191a17','#f9b555')
  for(const dx of [-.96,.96])box(x+dx,.015,-3.53,.042,.015,1.52,'#d7a940')
 }
 sign(title,0,3.11,-4.34,2.44,.41)
 // Lit photographic panel inset into the side wall.
 const loader=new T.TextureLoader()
 const photo=use(loader.load('art/'+info.art+'.webp'));photo.colorSpace=T.SRGBColorSpace
 box(-4,1.94,0,.16,2.2,3.9,iron)
 mesh(plane,-3.9,1.94,0,3.66,2.05,1,mapped(photo,true),Math.PI/2)
 for(let i=0;i<5;i++){
  const z=i*1.09-2.15
  box(3.82,1.3,z,.63,2.6,1.04,iron)
  box(3.48,1.31,z,.06,2.48,.99,i===2?rust:steel)
  for(let k=0;k<4;k++)box(3.44,2.25-k*.075,z,.025,.036,.64,iron)
  box(3.41,1.2,z-.32,.09,.24,.055,paper)
  sign('К–0'+(i+1),3.439,1.75,z,.64,.19,-Math.PI/2)
 }
 block(3.76,0,.8,5.5)
 sign(info.location,0,2.36,4.59,2.85,.64,Math.PI)
 for(const x of [-2.4,2.4]){
  block(x,3.88,1.72,.94)
  for(let k=0;k<2;k++){
   box(x,.39+k*.77,3.88,1.69,.75,.93,k===1?steel:iron)
   for(const dx of [-.58,.58])box(x+dx,.39+k*.77,3.88,.059,.76,.95,'#89734a')
  }
  sign('К–4',x,1.18,3.4,.64,.24,Math.PI,'#9b3720','#fff3d4')
 }
 // Island with inspectable evidence. Front, reverse and side stamps are separate meshes.
 block(0,0,2.36,1.14)
 for(const x of [-1.04,1.04])for(const z of [-.43,.43]){
  box(x,.5,z,.08,1,.08,iron);box(x,.105,z,.18,.19,.15,steel)
 }
 box(0,.27,0,2.23,.06,1.05,steel);box(0,.94,0,2.36,.1,1.14,j===5?'#87523a':steel)
 box(0,.998,0,2.3,.018,1.08,'#9eabaa')
 box(0,1.235,-.05,.86,.46,.48,j===0?'#d7d6c6':j===5?'#185472':iron)
 box(0,1.47,-.05,.89,.06,.51,j===0?rust:steel)
 box(0,1.614,-.05,.33,.04,.055,iron)
 for(const x of [-.145,.145]){
  box(x,1.55,-.05,.041,.12,.055,iron)
  for(const side of [-1,1])box(side*.32,1.464,x>0?.212:-.312,.077,.136,.024,steel)
 }
 sign(front,0,1.245,.194,.76,.2,0,'#dedbc6','#222520')
 sign(back,0,1.24,-.294,.74,.22,Math.PI,'#441d14','#ffdfb3')
 for(const d of [-1,1])sign('№ 08',d*.434,1.23,-.05,.4,.15,d*Math.PI/2)
 box(.77,1.02,0,.54,.02,.74,paper)
 sign(name,.77,1.034,.02,.51,.17,0,'#ede5c9','#272323',true)
 for(let i=0;i<5;i++)box(.77,1.036,.15+i*.035,.4-i*.023,.003,.008,steel)
 const ring=use(new T.TorusGeometry(.117,.023,10,40))
 mesh(ring,.75,1.056,-.19,1,1,1,j===5?'#0486da':rust).rotation.x=-Math.PI/2
 box(-.8,1.15,.22,.33,.29,.08,'#c7982c')
 sign('01',-.8,1.15,.265,.27,.21,0,'#efbc37','#140f07')
 if(j===0||j===5){
  const drop=use(new T.CircleGeometry(1,12))
  for(let i=0;i<36;i++)mesh(drop,-1.7+rand()*.49,.016,2-i*.15,.03+rand()*.08,.05+rand()*.1,1,'#571710').rotation.x=-Math.PI/2
 }
 if(j===2||j===1){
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
  const drape=use(new T.MeshLambertMaterial({color:'#b2c2bf',side:T.DoubleSide}))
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
 return {scene,camera,clear:(x,z)=>Math.abs(x)<3.62&&Math.abs(z)<4&&!blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d),
  dispose(){for(const o of objects)o.dispose()}}
}
