// Only the invitation contains the secret. Brokers see opaque, short-lived frames.
export async function connectRelay(room) {
 const enc=new TextEncoder(), dec=new TextDecoder()
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s+room.code)))
 const topic='ml3/'+Array.from(await hash('topic'),b=>b.toString(16).padStart(2,'0')).join('')
 const key=await crypto.subtle.importKey('raw',await hash('frames'), 'AES-GCM',false,['encrypt','decrypt'])
 if(room.closed)return
 const clients=[],seen=new Set()
 let outgoing=Promise.resolve(),incoming=Promise.resolve()
 const active=()=>clients.filter(c=>c.ready&&c.isConnected())
 const channel=room.relay={
  get open(){return active().length>0},
  send(raw){
   outgoing=outgoing.then(async()=>{
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify([Date.now(),raw]))))
    const packet=new Uint8Array(data.length+12);packet.set(iv);packet.set(data,12)
    for(const c of active())try{c.send(topic,packet.buffer,1,false)}catch{}
   }).catch(()=>{})
  },
  close(){for(const c of clients){clearTimeout(c.retry);try{c.disconnect()}catch{}}}
 }
 for(const url of ['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt']){
  const c=new window.Paho.Client(url,'ml'+room.id)
  clients.push(c)
  c.onMessageArrived=m=>{
   if(m.retained||m.payloadBytes.length>65536)return
   const bytes=new Uint8Array(m.payloadBytes)
   incoming=incoming.then(async()=>{
    const iv=bytes.slice(0,12),id=iv.join('.')
    if(seen.has(id))return
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes.slice(12))
    const [ts,raw]=JSON.parse(dec.decode(plain))
    if(Math.abs(Date.now()-ts)>180000||room.relay!==channel)return
    seen.add(id);if(seen.size>1024)seen.delete(seen.values().next().value)
    room.receive(channel,raw)
   }).catch(()=>{})
  }
  function retry(){
   c.ready=false
   if(room.closed||room.relay!==channel)return
   if(!channel.open&&!room.other)room.status('reconnecting','Восстанавливаем связь. Проверь интернет или смени сеть.')
   clearTimeout(c.retry);c.retry=setTimeout(start,3500)
  }
  function start(){
   if(room.closed||room.relay!==channel)return
   c.connect({useSSL:true,timeout:8,keepAliveInterval:15,onFailure:retry,onSuccess:()=>{
    if(room.closed||room.relay!==channel)return c.disconnect()
    c.subscribe(topic,{qos:1,onSuccess:()=>{
     c.ready=true
     if(!room.other){
      room.status('waiting',room.host?'Маяк в эфире. Ждём второго игрока…':'Ищем Маяк. Проверь код и убедись, что комната открыта.')
      room.check()
     }
    }})
   }})
  }
  c.onConnectionLost=retry;start()
 }
}
