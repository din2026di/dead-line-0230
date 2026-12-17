import * as T from './vendor/three.module.min.js'
import {blocks,cars,fences,roadClear} from './district.js'
import {gate} from './city.js?v=14'
export function street(renderer,j,code){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.045,88)
 scene.background=new T.Color(0x243a48);scene.fog=new T.FogExp2(0x243847,.044)
 scene.add(new T.HemisphereLight(0xc5ddff,0x897566,1.04))
 const moon=new T.DirectionalLight(0xbde2ff,1.45);moon.position.set(-5,12,4);scene.add(moon)
 const groups=[[],[]],cube=new T.BoxGeometry(),resources=new Set([cube]),dummy=new T.Object3D()
 const box=(x,y,z,w,h,d,color,lit=0)=>groups[lit].push([x,y,z,w,h,d,color])
 function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;resources.add(t);return t
 }
 function mesh(geo,mat,x,y,z){
  resources.add(geo);resources.add(mat)
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);scene.add(o);return o
 }
 function sign(x,y,z,label,w,angle=0,color='#ffe1a0'){
  const map=surface(512,96,c=>{
   c.fillStyle='#10202a';c.fillRect(0,0,512,96);c.strokeStyle=color;c.lineWidth=5;c.strokeRect(4,4,504,88)
   c.font='bold 56px Arial';c.fillStyle=color;c.textAlign='center';c.fillText(label,256,68,470)
  })
  mesh(new T.PlaneGeometry(w,w*.19),new T.MeshBasicMaterial({map}),x,y,z).rotation.y=angle
 }
 const halo=surface(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.09,.55],[.35,.17],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 function glow(x,y,z,color,w,h,opacity,floor=false){
  const opts={map:halo,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}
  if(floor){
   mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial(opts),x,y,z).rotation.x=-Math.PI/2
  }else{
   const m=new T.SpriteMaterial(opts);resources.add(m)
   const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o)
  }
 }
 const asphalt=surface(512,512,c=>{
  c.fillStyle='#485057';c.fillRect(0,0,512,512)
  for(let i=0;i<47000;i++){c.fillStyle=i%2?'#0000004a':'#d7eaff21';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*4,1.7)}
  for(let i=0;i<95;i++){c.fillStyle='#10161b0f';c.beginPath();c.ellipse(Math.random()*512,Math.random()*512,Math.random()*104,Math.random()*18,0,0,7);c.fill()}
 })
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(10,12)
 mesh(new T.PlaneGeometry(46,56),new T.MeshPhongMaterial({map:asphalt,bumpMap:asphalt,bumpScale:.035,specular:0x778490,shininess:27}),0,0,0).rotation.x=-Math.PI/2
 const facade=surface(512,512,c=>{
  c.fillStyle='#59636a';c.fillRect(0,0,512,512)
  for(let k=0;k<20000;k++){c.fillStyle='#12161614';c.fillRect(Math.random()*512,Math.random()*512,2,Math.random()*16)}
  for(let i=0;i<4;i++)for(let r=0;r<4;r++){
   const x=i*128+22,y=r*128+18
   c.fillStyle='#23282c';c.fillRect(x-4,y-4,90,90)
   c.fillStyle=Math.random()<.14?'#fbc97b':'#16232b';c.fillRect(x,y,82,82)
   c.fillStyle='#4b5051';c.fillRect(x+37,y,6,82);c.fillRect(x,y+24,82,5)
   c.fillStyle='#929896';c.fillRect(x-9,y+82,102,5)
  }
 })
 const wall=new T.MeshLambertMaterial({map:facade})
 function building(x,z,w,d,h){
  mesh(cube,wall,x,h/2,z).scale.set(w,h,d)
  box(x,h,z,w+.25,.32,d+.25,0x2d383d)
  box(x,h+1,z,w*.5,2,d*.4,0x384149)
  box(x,1.6,z,w+.04,3.2,d+.04,0x333e44)
 }
 for(let i=-2;i<=2;i++){
  for(const s of [-1,1]){
   building(s*22,i*10,10,10,14+Math.abs(i*4+s*3))
   building(i*9,s*27,9,10,18+Math.abs(i*5+s*2))
  }
 }
 blocks.forEach(([x,z,w,d],i)=>{
  building(x,z,w,d,13+i*2)
  box(x,.07,z,w+1.6,.14,d+1.6,0x626768)
  const side=Math.sign(x),front=x-side*4.06
  for(let k=-4;k<=4;k+=2){
   box(front,1.4,z+k,.08,2.4,1.84,0x10232b)
   box(front-side*.06,2.65,z+k,.14,.045,1.95,i%2?0xa9dce1:0xef925c,1)
  }
  box(front,3.22,z,1.1,.19,11,0x252f35)
  glow(front-side*.26,3.86,z,i%2?0xff4b2a:0x22ffd7,6,3,.44)
  sign(front-side*.12,3.85,z,['АПТЕКА  24','ВОКЗАЛ','ПОЧТА','ОТЕЛЬ'][i],4.6,-side*Math.PI/2,i%2?'#ff9576':'#91f7ed')
  for(let f=0;f<4;f++)box(x-3+f*2,1.42,z-Math.sign(z)*6.06,1.76,2.42,.09,0x12242b)
 })
 for(let z=-20;z<21;z+=4)box(0,.012,z,.1,.015,2,0xa5aaa0)
 for(const z of [-3,3])for(let x=-3;x<=3;x++)box(x,.015,z,.52,.014,1.65,0xafb3a5)
 for(const [x,z] of fences){
  box(x,.22,z,3.22,.44,.17,0x292d30)
  for(let k=-1.4;k<1.6;k+=.44)box(x+k,.24,z,.22,.33,.2,0xe29d3f)
 }
 const alloy=new T.MeshLambertMaterial({color:0x626664})
 const tire=new T.CylinderGeometry(.325,.325,.24,16),rubber=new T.MeshLambertMaterial({color:0x101419})
 cars.forEach(([x,z],i)=>{
  const paint=[0x752d24,0x858b85,0x43433e,0x264456,0x526266][i]
  glow(x,.027,z+2.9,0xff2914,2.4,4,.65,true)
  glow(x,.027,z-3,0xffcc88,3.8,6,.47,true)
  for(const a of [-1,1]){
   glow(x+a*.65,.72,z+2.26,0xff3018,1.9,1.05,.95)
   glow(x+a*.65,.72,z-2.26,0xffd787,2.5,1.5,.87)
   box(x+a*.94,.47,z,.08,.07,2.34,0x15191a)
   box(x+a*.94,.89,z,.08,.06,2.34,0x212324)
   box(x+a*.95,1,z-.96,.31,.14,.18,paint)
   for(const k of [-1,1]){
    box(x+a*.943,.61,z+k*.48,.03,.53,.018,0x202426)
    const hub=mesh(tire,alloy,x+a*.988,.34,z+k*1.38);hub.scale.set(.56,.3,.56);hub.rotation.z=Math.PI/2
   }
  }
  box(x,.02,z,2,.021,4.6,0x171c20);box(x,.57,z,1.88,.65,4.31,paint)
  box(x,1.07,z+.13,1.69,.55,2.43,0x101b23);box(x,1.37,z+.13,1.77,.1,2.5,paint)
  box(x,1.08,z,.07,.61,2.51,paint)
  for(const s of [-1,1]){
   box(x+s*.84,1.09,z,.09,.58,.14,paint)
   for(const a of [-1,1])mesh(tire,rubber,x+s*.89,.34,z+a*1.38).rotation.z=Math.PI/2
   box(x+s*.65,.72,z+2.17,.44,.18,.065,0xfc3623,1)
   box(x+s*.65,.72,z-2.17,.49,.18,.065,0xffdb9c,1)
  }
  box(x,.43,z+2.17,1.84,.12,.1,0x212528)
  box(x,.67,z+2.18,.54,.15,.06,0xaaa79a)
 })
 const lights=[]
 for(const [x,z] of [[-4,15],[4,3],[-4,-13],[4,-18]]){
  box(x,2.9,z,.1,5.8,.1,0x526069);box(x*.79,5.8,z,1.86,.09,.12,0x526069)
  box(x*.6,5.7,z,.81,.1,.34,0xffdc91,1)
  const tint=x>0?0xffae6c:0x9fe5ff
  glow(x*.6,5.55,z,tint,5.7,5.7,.95)
  glow(x*.6,.021,z,tint,3.3,10,.37,true)
  const l=new T.PointLight(x>0?0xffab68:0x9fdfff,54,13,1.9);l.position.set(x*.6,5.4,z);scene.add(l);lights.push(l)
 }
 const g=gate(j,code)
 ;[-9,0,9].forEach((x,i)=>{
  box(x,1.58,-21.89,3.5,3.16,.22,0x0d1519)
  for(const s of [-1,1])box(x+s*1.7,1.6,-21.71,.075,3.2,.09,0xffb360,1)
  sign(x,3.5,-21.65,(i+1)+'   '+g.ways[i],4.6)
 })
 for(const [lit,items] of groups.entries()){
  const m=lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial()
  const batch=new T.InstancedMesh(cube,m,items.length);resources.add(m);resources.add(batch)
  items.forEach(([x,y,z,w,h,d,c],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(c))})
  scene.add(batch)
 }
 let last=0
 const rain=new Float32Array(1500*3)
 for(let i=0;i<rain.length;i+=3){rain[i]=Math.random()*34-17;rain[i+1]=Math.random()*12;rain[i+2]=Math.random()*44-22}
 const drops=new T.BufferGeometry();drops.setAttribute('position',new T.BufferAttribute(rain,3))
 const mist=new T.PointsMaterial({color:0xbce0ff,size:.027,transparent:true,opacity:.43});resources.add(drops);resources.add(mist);scene.add(new T.Points(drops,mist))
 return {scene,camera,clear:roadClear,reflect(){},update(t){
  for(let i=1;i<rain.length;i+=3)rain[i]=(rain[i]+12-(t-last)*.008%12)%12
  last=t;drops.attributes.position.needsUpdate=true;lights[1].intensity=48+9*Math.sin(t*.022)
 },dispose(){for(const o of resources)o.dispose()}}

}
