import * as T from './vendor/three.module.min.js'
import {supplies} from './district.js?v=15'
export function equipment(scene,pose,gear){
 const layer=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.01,4),resources=new Set()
 layer.add(new T.HemisphereLight(0xd0e9ff,0x684b3e,1.3))
 const rim=new T.DirectionalLight(0xffe6c6,2.1);rim.position.set(-2,3,-4);layer.add(rim)
 const sphere=new T.SphereGeometry(1,16,10),barrel=new T.CylinderGeometry(1,1,1,20)
 resources.add(sphere);resources.add(barrel)
 function part(parent,shape,color,x,y,z,w,h,d){
  const m=new T.MeshPhongMaterial({color,specular:0x56595a,shininess:26})
  resources.add(m)
  const o=new T.Mesh(shape,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o
 }
 function rod(group,color,r,h,x,y,z,angle=0){
  const o=part(group,barrel,color,x,y,z,r,h,r);o.rotation.x=angle;return o
 }
 const left=new T.Group(),right=new T.Group();layer.add(left,right)
 for(const [i,g] of [left,right].entries()){
  const sleeve=rod(g,0x3c4743,.056,.34,0,-.077,.163,1.08)
  sleeve.scale.z=.062
  rod(g,0x181d1e,.053,.054,0,-.021,.067,1.08)
  part(g,sphere,0x242829,0,0,.009,.05,.058,.068)
  for(let k=0;k<4;k++){
   const y=i?(k-1.5)*.021:-.016
   const z=i?-.043:(k-1.5)*.021
   const f=part(g,sphere,0x303636,0,y,z,.052,i?.014:.036,i?.029:.014)
   f.rotation.z=i?.09:-.27
  }
  part(g,sphere,0x343b3c,i?-.039:.04,.023,-.019,.021,.022,.05).rotation.x=.47
 }
 const metal=0x474f54
 for(const [z,r,h,c] of [[-.015,.029,.27,0x1d2123],[-.139,.043,.075,metal],[-.18,.047,.016,0x151819],[.113,.033,.02,metal],[-.095,.035,.01,0xd18c35]])rod(left,c,r,h,0,.035,z,Math.PI/2)
 for(let i=0;i<6;i++)rod(left,0x111618,.044,.004,0,.035,-.112-i*.01,Math.PI/2)
 const indicator=part(left,sphere,0x59daba,0,.065,-.063,.006,.003,.008)
 const pipe=new T.Group();right.add(pipe)
 rod(pipe,0x7f6251,.018,.69,0,.19,-.038)
 for(const y of [.42,.465,.52])rod(pipe,metal,.024,.022,0,y,-.038)
 for(let i=0;i<8;i++)rod(pipe,0x22292c,.021,.018,0,.11-i*.023,-.038)
 pipe.rotation.x=-.58;pipe.rotation.z=.07
 const loot=pose.street?supplies.map(([x,z],i)=>{
  const o=new T.Group();scene.add(o);o.position.set(x,.26,z)
  const r=i===0?.04:.09
  rod(o,[0xb17446,0x2ba6c5,0xc63322][i],r,i===0?.93:.32,0,0,0)
  for(const s of [-1,1])rod(o,0xc0c7ca,r+.01,.033,0,s*(i===0?.4:.145),0)
  const marker=part(o,new T.OctahedronGeometry(.095),0xffd48a,0,.74,0,1,1.5,1)
  resources.add(marker.geometry);marker.material.emissive.setHex(0xf8af4e)
  return o
 }):[]
 return {update(t){loot.forEach((o,i)=>{o.visible=!gear.taken[i];o.position.y=.52+Math.sin(t*.003)*.05;o.rotation.y=t*.002})},
 draw(renderer,aspect,bob,swing,light){
  eye.aspect=aspect;eye.updateProjectionMatrix()
  const scale=Math.min(1,aspect*1.35)
  left.scale.setScalar(scale);right.scale.setScalar(scale)
  left.position.set(-.158*aspect,-.17+bob,-.416);left.rotation.set(.16,-.28*aspect,.1)
  right.position.set((.171-.149*swing)*aspect,-.175-bob+swing*.115,-.43-swing*.18)
  right.rotation.set(-swing*.85,.27*aspect,.3+swing*.48)
  indicator.material.emissive.setHex(light?0x5effcf:0);pipe.visible=!!gear.pipe
  renderer.autoClear=false;renderer.clearDepth();renderer.render(layer,eye);renderer.autoClear=true
 },dispose(){for(const o of resources)o.dispose()}}
}
