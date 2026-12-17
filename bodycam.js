// The only media source is the rendered game canvas. Voice uses a separate peer.
export function bodycam(host,link){
 let pc,canvas,stream,id='',queue=[],last=0,next=0,retry=0,live=false,remote=null,photo='',hidden=false,win,stopped=false
 const send=data=>link.connected&&link.send({type:'bodycam',id,...data})
 const panel=document.createElement('section')
 const dialog=document.querySelector('dialog')
 let player,observer
 function reset(){
  const old=pc;pc=null;old?.close()
  stream?.getTracks().forEach(t=>t.stop())
  stream=remote=null;queue=[];photo='';live=false
 }
 function paint(){
  if(!host||stopped)return
  const age=Date.now()-last
  const state=!link.connected?'Связь потеряна':!id||age>7500?'Ожидание входа в 3D':live?'В эфире':photo?'Покадрово':'Подключение…'
  const show=!!id&&age<=7500&&link.connected
  panel.hidden=hidden||!!win
  for(const root of [panel,player]){
   if(!root)continue
   const label=root.querySelector('output'),video=root.querySelector('video'),img=root.querySelector('img')
   if(label.textContent!==state)label.textContent=state
   root.dataset.active=show&&(live||photo)?'yes':'no'
   video.hidden=!show||!live
   img.hidden=!show||live||!photo
   if(photo&&img.getAttribute('src')!==photo)img.src=photo
   if(video.srcObject!==remote){
    video.srcObject=remote
    if(remote){video.muted=true;video.play().catch(()=>{})}
   }
  }
 }
 function watch(){
  if(hidden)return
  if(!win&&panel.parentNode!==(dialog.open?dialog:document.body)){
   ;(dialog.open?dialog:document.body).append(panel)
   const video=panel.querySelector('video')
   if(video.srcObject)video.play().catch(()=>{})
  }
  paint()
 }
 function open(){
  if(!host)return
  hidden=false;watch()
  if(win&&!win.closed)win.focus()
 }
 function detach(){
  const w=window.open('','_blank','popup,width=460,height=680,resizable=yes')
  if(!w)return panel.querySelector('output').textContent='Разреши всплывающие окна'
  win=w
  const doc=w.document
  doc.title='Маяк · Нагрудная камера'
  const css=doc.createElement('style')
  css.textContent='body{margin:0;background:#03090c;color:#b9e8ef;font:14px system-ui}header{display:flex;justify-content:space-between;padding:12px}video,img{width:100%;height:calc(100dvh - 74px);object-fit:contain}output{display:block;padding:5px 12px}button{display:none}'
  doc.head.append(css)
  player=doc.createElement('section');player.innerHTML=panel.innerHTML;doc.body.append(player)
  w.addEventListener('pagehide',()=>{win=player=null;if(!stopped)watch()},{once:true})
  paint()
 }
 if(host){
  hidden=true;panel.className='bodycam';panel.hidden=true
  panel.innerHTML='<header><strong>● НАГРУДНАЯ</strong><button title="Увеличить" aria-label="Увеличить">＋</button><button title="В отдельное окно" aria-label="В отдельное окно">↗</button><button title="Скрыть" aria-label="Скрыть">×</button></header><video playsinline muted autoplay hidden></video><img hidden alt="Обзор выжившего"><output></output>'
  const [big,pop,hide]=panel.querySelectorAll('button')
  big.onclick=()=>{big.textContent=panel.classList.toggle('large')?'−':'＋';place()}
  pop.onclick=detach
  hide.onclick=()=>{hidden=true;paint()}
  let drag
  const bar=panel.querySelector('header')
  function place(x=panel.getBoundingClientRect().left,y=panel.getBoundingClientRect().top){
   panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,x))+'px'
   panel.style.top=Math.max(0,Math.min(innerHeight-panel.offsetHeight,y))+'px'
   panel.style.right=panel.style.bottom='auto'
  }
  bar.onpointerdown=e=>{
   if(e.target.closest('button'))return
   const b=panel.getBoundingClientRect();drag=[e.clientX-b.left,e.clientY-b.top]
   bar.setPointerCapture(e.pointerId)
  }
  bar.onpointermove=e=>{if(drag)place(e.clientX-drag[0],e.clientY-drag[1])}
  bar.onlostpointercapture=()=>drag=null
  observer=new MutationObserver(()=>{if(!stopped&&!hidden)watch()})
  observer.observe(dialog,{attributes:true,attributeFilter:['open'],childList:true})
 }
 function peer(){
  const conn=pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  conn.onicecandidate=e=>{if(pc===conn&&e.candidate)send({ice:e.candidate.toJSON()})}
  conn.ontrack=e=>{
   if(!host||pc!==conn||e.track.kind!=='video')return
   remote=new MediaStream([e.track]);paint()
   const video=panel.querySelector('video')
   if(player)player.querySelector('video').onplaying=()=>{if(pc===conn){live=true;paint()}}
   video.onplaying=()=>{if(pc===conn){live=true;paint()}}
   e.track.onmute=()=>{if(pc===conn){live=false;paint()}}
   e.track.onunmute=()=>{if(pc===conn&&video.readyState>=2){live=true;paint()}}
  }
  return conn
 }
 async function start(source){
  if(host||stopped)return
  if(id)send({off:true})
  reset();canvas=source;id='';next=0
  if(!source)return
  id=crypto.getRandomValues(new Uint32Array(2)).join('-')
  retry=Date.now()+18000
  send({start:true})
  try{
   stream=canvas.captureStream(20)
   const conn=peer(),track=stream.getVideoTracks()[0]
   const sender=conn.addTrack(track,stream)
   const opts=sender.getParameters()
   if(opts.encodings?.length){opts.encodings[0].maxBitrate=1200000;opts.encodings[0].scaleResolutionDownBy=Math.max(1,Math.max(source.width,source.height)/960);sender.setParameters(opts).catch(()=>{})}
   await conn.setLocalDescription(await conn.createOffer())
   if(pc===conn)send({offer:conn.localDescription.toJSON()})
  }catch{ /* Low-bandwidth frames continue when WebRTC is unavailable. */ }
 }
 const small=document.createElement('canvas')
 function frame(source){
  if(host||source!==canvas||!link.connected||Date.now()<next)return
  const connected=pc?.connectionState==='connected'&&Date.now()-last<5000
  next=Date.now()+(connected?2200:950)
  if(connected){send({pulse:true});return}
  const scale=Math.min(1,384/Math.max(source.width,source.height))
  small.width=Math.max(1,Math.round(source.width*scale));small.height=Math.max(1,Math.round(source.height*scale))
  small.getContext('2d').drawImage(source,0,0,small.width,small.height)
  const jpeg=small.toDataURL('image/jpeg',.53)
  if(jpeg.length<48000)send({jpeg})
 }
 async function receive(p){
  if(stopped||typeof p.id!=='string'||!/^\d{1,10}-\d{1,10}$/.test(p.id))return
  if(host){
   if(p.off){if(p.id===id){id='';reset();paint()}return}
   if(id!==p.id){
    if(!p.start&&!p.offer&&!p.jpeg)return
    reset();id=p.id
   }
   last=Date.now()
   if(typeof p.jpeg==='string'&&p.jpeg.length<48000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.jpeg))photo=p.jpeg
   if(live&&(p.pulse||p.jpeg))send({viewing:true})
   watch()
  }else if(!canvas||id!==p.id)return
  else if(p.viewing){last=Date.now();return}
  try{
   if(p.ice){
    if(pc?.remoteDescription)await pc.addIceCandidate(p.ice)
    else if(queue.length<32)queue.push(p.ice)
    return
   }
   if(host&&p.offer?.type==='offer'&&!pc){
    const conn=peer()
    await conn.setRemoteDescription(p.offer)
    await conn.setLocalDescription(await conn.createAnswer())
    if(pc!==conn)return
    send({answer:conn.localDescription.toJSON()})
   }else if(!host&&p.answer?.type==='answer'&&pc?.signalingState==='have-local-offer')await pc.setRemoteDescription(p.answer)
   else return
   const conn=pc
   for(const ice of queue.splice(0))await conn.addIceCandidate(ice)
  }catch{ /* Keep the fallback running across ICE failures. */ }
 }
 let auto=true
 const timer=setInterval(()=>{
  if(host){
   if(auto&&id){auto=false;open()}
   if(win?.closed){win=player=null;watch()}
   if(live&&pc?.connectionState!=='connected')live=false
   paint()
  }else if(canvas&&link.connected&&Date.now()>retry&&pc&&pc.connectionState!=='connected')start(canvas)
 },1000)
 return {open,receive,start,frame,stop(){
  if(!host&&id)send({off:true})
  stopped=true;clearInterval(timer);observer?.disconnect();reset();panel.remove();win?.close();canvas=null
 }}
}
