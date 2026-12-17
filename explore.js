import {street} from './street.js?v=15'
import {equipment} from './hands.js?v=15'
import {supplies,streetMap} from './district.js?v=15'
import {pursuit} from './pursuit.js?v=15'
import {infected} from './rescue.js?v=15'
import * as T from './vendor/three.module.min.js'
import {build} from './world.js?v=13'
import {gate} from './city.js'

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
let renderer
function snapshot(canvas){
 const small=document.createElement('canvas'),ctx=small.getContext('2d')
 for(let size=1152;size>=288;size=Math.floor(size*.76)){
  const scale=Math.min(1,size/Math.max(canvas.width,canvas.height))
  small.width=Math.round(canvas.width*scale);small.height=Math.round(canvas.height*scale)
  ctx.drawImage(canvas,0,0,small.width,small.height)
  for(const quality of [.84,.65,.48]){
   const jpeg=small.toDataURL('image/jpeg',quality)
   if(jpeg.length<=51000&&jpeg.startsWith('data:image/jpeg;base64,'))return {jpeg,ratio:small.width/small.height}
  }
 }
}
export function enterRoom(root,{feed,j,code,pose,pin,switchZone,gear={taken:[]},sound,capture,position,roomState,interact,incoming,injure=()=>0}){
 const $=s=>root.querySelector(s)
 if(!renderer||renderer.getContext().isContextLost())renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'})
 const {camera,scene,update,reflect,clear,dispose}= (pose.street?street:build)(renderer,j,code,pin)
 root.innerHTML='<div class="lens"></div><div class="roomTop"><div><small>КАМЕРА　/　0'+(j+1)+'</small><b></b></div><button id="tilt">Поворот телефона</button></div><div id="roomMsg"></div><button id="roomDoor" hidden></button><div id="proximity"></div><div class="cross"></div><div id="roomHint">Шум и свет привлекают заражённых. Присядь, чтобы идти тише.</div><div class="roomPad"><i></i></div><div class="roomZoom"><button id="low">Присесть</button><button id="lamp" aria-pressed="false">Фонарь</button><button id="focal">1×</button></div><button id="take" aria-label="Снять кадр"></button>'
 const g=gate(j,code)
 $('.roomTop b').textContent=pose.street?'Квартал 0'+(j+1):g.location
 root.insertAdjacentHTML('beforeend','<div class="fieldTools"><button id="outside">'+(pose.street?'Внутрь':'На улицу')+'</button><button id="radar" hidden aria-label="Развернуть карту"></button><div id="routes" hidden></div></div><div class="fight"><button id="run">Бег</button><button id="jump">Прыжок</button><button id="strike">Удар</button></div><button hidden id="grab"></button><meter id="energy" max="100" value="100" aria-label="Выносливость"></meter>')
 const hands=equipment(scene,pose,gear)
 const radar=$('#radar'),routes=$('#routes'),grab=$('#grab'),run=$('#run')
 radar.hidden=!pose.street
 routes.textContent=g.ways.map((w,i)=>(i+1)+' · '+w).join('   /   ')
 let heightY=0,velocity=0,running=false,swing=0,bob=0,stride=0,near=-1,radarTime=0
 gear.energy??=100
 function jump(){
  if((heightY&&heightY!==.45)||velocity||gear.energy<12)return
  pose.low=false;$('#low').textContent='Присесть';velocity=4.4;gear.energy-=12
 }
 function strike(){
  if(swing>0||gear.energy<9)return
  gear.energy-=9;swing=.57
  const hit=hunt.strike(gear.pipe)
  sound.play(hit?'bolt':'step')
  if(hit)message(gear.pipe?'Удар трубой · оглушён':'Оттолкнул заражённого',850)
 }
 function pickup(){
  if(near>=0&&!gear.taken[near]){
   gear.taken[near]=true
   if(near===0){gear.pipe=true;message('Труба · удар дальше и сильнее')}
   if(near===1){gear.energy=100;message('Энергетик · силы восстановлены')}
   if(near===2){gear.flare=true;message('Фальшфейер · нажми ещё раз, чтобы отвлечь заражённых')}
   sound.play('tap')
  }else if(gear.flare){gear.flare=false;hunt.lure(true);sound.play('decoy');message('Заражённые бегут на отвлекающий сигнал')}
 }
 const canvas=renderer.domElement,tilt=$('#tilt'),hint=$('#roomHint'),pad=$('.roomPad'),stick=$('.roomPad i')
 $('.lens').append(canvas)
 const controller=new AbortController(),on=(el,name,fn)=>el.addEventListener(name,fn,{signal:controller.signal})
 let width,height,raf,msgTimer,sensorTimer,dead=false,zoom=1,aim,walk,mx=0,mz=0,gyro=false,base=null
 const keys=new Set()
 const threat=$('#proximity')
 let injuredUntil=0
 const hunt=pursuit({pose,j,clear,cue:(...args)=>sound.infected?.(...args),hit(){
  const damage=injure()
  injuredUntil=performance.now()+1650
  threat.textContent=damage?'Укус  −'+damage+' ♥':'Отступай!'
  sound.play('lunge')
 }})
 const models=infected(scene,hunt.pack)
 root.onlure=()=>{
  if(!hunt.lure())return
  sound.play('decoy');message('Маяк включил сирену. Уходи в другую сторону!',2800)
  position(pose)
 }
 const lamp=$('#lamp'),beam=new T.SpotLight(0xfff0d7,0,8,.405,.82,1.05)
 const axis=new T.Vector3(),hand=new T.Vector3()
 scene.add(beam,beam.target)
 function light(){
  beam.intensity=pose.light?2.45:0
  lamp.setAttribute('aria-pressed',String(!!pose.light))
 }
 light()
 on(lamp,'click',()=>{pose.light=!pose.light;light();sound.play('tap')})
 function message(s,duration=4200){
  clearTimeout(msgTimer);hint.textContent=s;msgTimer=setTimeout(()=>hint.textContent='',duration)
 }
 on($('#outside'),'click',switchZone)
 on(radar,'click',()=>{radar.classList.toggle('expanded');routes.hidden=!routes.hidden})
 on(grab,'click',pickup)
 on(run,'click',()=>{running=!running;if(running){pose.low=false;$('#low').textContent='Присесть'}})
 on($('#jump'),'click',jump);on($('#strike'),'click',strike)
 message(pose.street?'Проходы на севере. Нажми на карту. Светлые точки — предметы.':navigator.maxTouchPoints?'Веди пальцем для обзора. Бег привлекает заражённых.':'Shift — бег · пробел — прыжок · F — удар · E — взять',4100)
 function sensorOff(){
  window.removeEventListener('deviceorientation',orient);clearTimeout(sensorTimer);gyro=false;base=null;tilt.textContent='Поворот телефона';tilt.classList.remove('lit')
 }
 const rad=Math.PI/180
 const sample=new T.Quaternion(),offset=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
 const euler=new T.Euler(0,0,0,'YXZ')
 function orient(e){
  if(!gyro||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return
  sample.setFromEuler(euler.set(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ')).multiply(offset)
  euler.setFromQuaternion(sample,'YXZ')
  if(base){
   const delta=euler.y-base.y
   pose.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))
   pose.pitch=clamp(pose.pitch+euler.x-base.x,-1.47,1.42)
  }else{
   clearTimeout(sensorTimer);tilt.classList.add('lit');tilt.textContent='Датчик вкл.'
   message('Поворачивай телефон. Подстрой направление пальцем.')
  }
  base={x:euler.x,y:euler.y}
 }

 on(tilt,'click',async()=>{
  if(gyro){sensorOff();return message('Обзор пальцем')}
  try{
   const sensor=window.DeviceOrientationEvent
   if(!sensor||!window.isSecureContext)throw Error()
   if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error()
   if(dead)return
   gyro=true;on(window,'deviceorientation',orient);tilt.textContent='Повернись…'
   sensorTimer=setTimeout(()=>{sensorOff();message('Датчик не отвечает. Веди пальцем по экрану.')},3600)
  }catch{message('Нет доступа к датчику. Обзор пальцем остаётся доступен.')}
 })
 on(canvas,'pointerdown',e=>{
  if(aim)return
  canvas.setPointerCapture(e.pointerId);aim={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 on(canvas,'pointermove',e=>{
  if(aim?.id!==e.pointerId)return
  pose.yaw-=(e.clientX-aim.x)*.006/zoom
  pose.pitch=clamp(pose.pitch-(e.clientY-aim.y)*.005/zoom,-1.47,1.42)
  aim.x=e.clientX;aim.y=e.clientY
 })
 on(canvas,'lostpointercapture',()=>aim=null)
 function joystick(e){
  if(walk!==e.pointerId)return
  const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
  const range=Math.max(36,Math.hypot(x,z));mx=x/range;mz=z/range
  stick.style.transform='translate('+mx*33+'px,'+mz*33+'px)'
 }
 on(pad,'pointerdown',e=>{pad.setPointerCapture(e.pointerId);walk=e.pointerId;joystick(e)})
 on(pad,'pointermove',joystick)
 function reset(){walk=null;mx=mz=0;stick.style.transform='';keys.clear();aim=null;base=null}
 on(pad,'lostpointercapture',reset);on(window,'blur',reset);on(document,'visibilitychange',reset)
 on(window,'keydown',e=>{
  if(/^(Key[WASD]|ShiftLeft|ShiftRight|Arrow.+)$/.test(e.code)){keys.add(e.code);e.preventDefault()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
  if(!e.repeat&&e.code==='KeyF')strike()
  if(!e.repeat&&e.code==='KeyE')pickup()
  if(!e.repeat&&e.code==='KeyL')lamp.click()
 })
 on(window,'keyup',e=>keys.delete(e.code))
 on($('#low'),'click',e=>{running=false;pose.low=!pose.low;e.target.textContent=pose.low?'Встать':'Присесть'})
 $('#low').textContent=pose.low?'Встать':'Присесть'
 on($('#focal'),'click',e=>{zoom=zoom%3+1;e.target.textContent=zoom+'×'})
 function render(force=false){
  if(width!==root.clientWidth||height!==root.clientHeight){
   width=root.clientWidth;height=root.clientHeight
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,1440/Math.max(width,height)))
   renderer.setSize(width,height,false)
   camera.aspect=width/height
  }
  camera.zoom=zoom;camera.updateProjectionMatrix()
  camera.position.set(pose.x,(pose.low?1.12:1.62)+heightY+bob,pose.z)
  camera.rotation.set(pose.pitch,pose.yaw,0,'YXZ')
  camera.getWorldDirection(axis)
  hand.set(.14,-.095,-.04).applyQuaternion(camera.quaternion)
  beam.position.copy(camera.position).add(hand)
  beam.target.position.copy(camera.position).addScaledVector(axis,1.45)
  reflect(performance.now(),force)
  hands.update(performance.now())
  renderer.render(scene,camera)
  if(!force&&zoom===1)hands.draw(renderer,camera.aspect,bob,Math.sin(Math.PI*swing/.57),pose.light)
 }
 on($('#take'),'click',()=>{
  render(true)
  const shot=snapshot(canvas)
  if(!shot)return message('Кадр не сохранился. Попробуй ещё раз.')
  sound.play('shutter');hunt.noise('shutter');capture(shot)
 })
 const door=$('#roomDoor'),sms=$('#roomMsg')
 on(door,'click',()=>{hunt.noise('door');interact();if(!dead)message('Действие передано',1400)})
 let last=performance.now(),step=0,report=0
 function loop(now){
  if(dead)return
  const dt=Math.min(.09,(now-last)/1000);last=now
  const key=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  pose.yaw+=key('ArrowLeft','ArrowRight')*dt*1.9
  pose.pitch=clamp(pose.pitch+key('ArrowUp','ArrowDown')*dt*1.5,-1.47,1.42)
  const dx=mx+key('KeyD','KeyA'),dz=mz+key('KeyS','KeyW'),input=Math.hypot(dx,dz)
  if(gear.energy>=25)gear.tired=false
  const sprint=!gear.tired&&!pose.low&&(running||keys.has('ShiftLeft')||keys.has('ShiftRight'))&&gear.energy>1
  const speed=dt*(pose.low?1.13:sprint?5.8:2)/Math.max(1,input)
  swing=Math.max(0,swing-dt)
  gear.energy=clamp(gear.energy+dt*(sprint&&input?-12:swing||heightY?0:10),0,100)
  if(gear.energy<=1){running=false;gear.tired=true}
  run.classList.toggle('lit',sprint);$('#energy').value=gear.energy
  if(velocity||heightY){
   velocity-=11*dt;const y=heightY+velocity*dt
   if(velocity<=0&&y<=.44&&!clear(pose.x,pose.z)&&pose.street){heightY=.45;velocity=0}
   else if(y<=0){velocity=heightY=0;hunt.noise('run');sound.play('step')}
   else heightY=y
  }
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),x=pose.x+(c*dx+s*dz)*speed,z=pose.z+(c*dz-s*dx)*speed
  const ox=pose.x,oz=pose.z
  const free=(x,z)=>clear(x,z,heightY)&&hunt.pack.every(a=>Math.hypot(a.x-x,a.z-z)>.55)
  if(free(x,pose.z))pose.x=x
  if(free(pose.x,z))pose.z=z
  const moved=Math.hypot(pose.x-ox,pose.z-oz)
  stride+=moved*4;bob=moved&&!heightY?Math.sin(stride)*(sprint?.022:.009):0
  if(!heightY)step+=moved
  if(step>.82){sound.play('step');hunt.noise(pose.low?'soft':sprint?'run':'step');step=0}
  const danger=document.hidden?0:hunt.tick(dt)
  models.update(now*.001)
  if(now>=injuredUntil){
   const behind=hunt.pack.some(a=>a.mode==='hunt'&&(a.x-pose.x)*s+(a.z-pose.z)*c>0)
   const warning=danger===2?(behind?'За спиной! Отскочи!':'Отскочи!'):danger?(behind?'За спиной!':'Тебя заметили'):''
   if(threat.textContent!==warning)threat.textContent=warning
  }
  root.classList.toggle('bitten',danger===2||now<injuredUntil)
  if(pose.street&&now>radarTime){
   radarTime=now+120
   radar.innerHTML=streetMap({...pose,taken:gear.taken,dir:-pose.yaw*180/Math.PI})
   near=supplies.findIndex(([x,z],i)=>!gear.taken[i]&&Math.hypot(x-pose.x,z-pose.z)<1.9)
  }
  grab.hidden=near<0&&!gear.flare
  const label=near>=0?['Взять трубу','Выпить энергетик','Взять фальшфейер'][near]:'Отвлечь огнём'
  if(grab.textContent!==label)grab.textContent=label
  const option=roomState()
  if(door.hidden===!!option)door.hidden=!option
  if(option&&door.textContent!==option[1]){door.textContent=option[1];door.disabled=!option[0]}
  if(sms.textContent!==incoming())sms.textContent=incoming()
  if(now>report){position(pose);report=now+430}
  update(now);render();feed?.frame(canvas);raf=requestAnimationFrame(loop)
 }
 render()
 feed?.start(canvas)
 raf=requestAnimationFrame(loop)
 return ()=>{feed?.start(null);dead=true;controller.abort();clearTimeout(msgTimer);clearTimeout(sensorTimer);cancelAnimationFrame(raf);position(null);hands.dispose();models.dispose();dispose();canvas.remove();renderer.renderLists.dispose()}
}
