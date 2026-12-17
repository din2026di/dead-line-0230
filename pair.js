import {bodycam} from './bodycam.js?v=17'
import {streetMap} from './district.js?v=15'
import {applyKit,health,remainingKits} from './aid.js?v=14'
import {mapView,liveBar,shoot,viewer,validPhoto,photoName} from './tracking.js?v=13'
import {blank,packet,navigation,operate,cameras,gate} from './city.js?v=14'
import {documentFor,guide} from './protocols.js?v=18'
import {desks,chapters,times,roles,kind,route,tally,finale} from './signal.js?v=14'
import {lead,masks,reward,special} from './leads.js?v=5'
import {mountTask} from './tasks.js?v=4'

const tasks=[['stairs','driver'],['escape','evidence'],['stairsUp','reserve']]
const danger=[
 ['Вагон начинает движение. За стёклами рты повторяют твои слова. Стрелка уйдёт через несколько секунд.','Окно рубки выгибается под тяжестью тел. Рычаг можно перевести только один раз.'],
 ['Вода под досками вздувается пузырями. Из щелей вырастают серые пальцы.','На мониторе толпа наваливается на ограждение. Привод затвора перегревается.'],
 ['Хор замирает. Человек с твоим лицом делает шаг из лифта.','К люку подходят четверо. Каждый уверяет, что это он. Ответь тому, кого узнал эксперт.']
]
const objective=['Сверьте маршрут и сохраните линию связи для передачи дела.','Сверьте причал и частоту, чтобы вызвать паром.','Отличите живые голоса от подделки и выведите хор.']
const damageText=['Вагон ушёл не на тот путь. Зацепило дверью.','За неверный сигнал пришлось расплатиться прыжком в ледяную воду.','На голос откликнулся заражённый. Ты вырываешься в последний момент.']
const finalQuiz=[
 ['Как отличить живого человека от голоса на ленте?',['Назвать его по имени','Попросить закончить новую фразу','Попросить повторить позывной']],
 ['Что выдало монтаж в первом прощании?',['Лишняя секунда тишины','Крик чайки на одном и том же слоге','Два разных тембра']]
]
const endOptions=['Вести хор на «Вегу»','Уйти с семьями на пароме','Продолжать передачу с крыши']
const two=m=>[3,5,6].includes(m)
const valid=(a,j)=>a&&(a.kits==null||Number.isInteger(a.kits)&&a.kits>=0&&a.kits<=5)&&(a.healed==null||Number.isInteger(a.healed)&&a.healed>=0&&a.healed<=164)&&[0,1].includes(a.system)&&Number.isInteger(a.cost)&&a.cost>=0&&a.cost<=24&&[0,1,...(j%2||j===6||two(a.m)?[2]:[])].includes(a.c)&&Number.isInteger(a.damage)&&a.damage>=0&&a.damage<=30&&(j===6?[0,1,2].includes(a.answer):j%2?[0,1,2,3].includes(a.answer):masks.includes(a.m)&&typeof a.ok==='boolean')
export function pairGame({r,link,main,sound,btn,tool,soundBtn,modal,close,notify,chat,assist}){
 const feed=bodycam(r,link)
 const other=1-r,code=link.code,key='duo5-'+code+'-'+r
 const load=()=>JSON.parse(localStorage.getItem(key)||'null')
 let {logs,d}=load()||{logs:[[],[]],d:{stage:0}}
 let view=0,lastMsg='',tick,cleanup,stopped=false,seen=false
 const history=()=>Array.from({length:Math.min(...logs.map(l=>l.length))},(_,j)=>[logs[0][j],logs[1][j]])
 const save=()=>localStorage.setItem(key,JSON.stringify({logs,d}))
 const photosKey=key+'-photos'
 const album=JSON.parse(sessionStorage.getItem(photosKey)||'[]').filter(validPhoto)
 const pending=new Map()
 const poses=[]
 let vitals=null,request=d.request||null,previousHP=null
 const liveHP=()=>health(tally(history(),code).hp[r],d)
 const stock=()=>remainingKits(history(),d.kits,d.peerKits)
 const selfStock=()=>remainingKits(history(),d.kits,Math.max(d.peerKits||0,request?.seq||0))
 function updateAid(){
  const ready=vitals?.j===d.stage&&link.connected
  const left=stock()
  for(const el of document.querySelectorAll('.kitCount'))el.textContent='Аптечки · '+left+' / 5'
  for(const el of document.querySelectorAll('.medkit')){
   const blocked=!left||!!request||!ready||!!finale(history(),code)
   el.querySelector('small').textContent=!left?'Аптечки закончились':request?'Ждём подтверждения':!ready?'Ждём связи': 'Общий запас на двоих'
   const self=el.querySelector('[data-a="duo-self"]'),send=el.querySelector('[data-a="duo-heal"]')
   const reason=finale(history(),code)?'Игра завершена':liveHP()>=100?'Здоровье полное':!left?'Аптечек нет':!selfStock()?'Последняя в пути':''
   self.disabled=!!reason
   self.lastChild.textContent=reason||'Лечить себя +50'
   send.disabled=blocked||vitals.locked||vitals.hp>=100
   self.firstElementChild.textContent='Маяк · '+liveHP()+' / 100 ♥'
   send.firstElementChild.textContent='Выживший · '+(ready?vitals.hp:'—')+' / 100 ♥'
  }
 }
 const aidPanel='<div class="medkit"><div><button class="feedBtn" data-a="duo-bodycam">Нагрудная камера</button><b class="kitCount"></b><small></small></div><button data-a="duo-self" disabled><b></b>Лечить себя +50</button><button data-a="duo-heal" disabled><b></b>Отправить выжившему +50</button></div>'
 function medicalNotice(text){
  sound.play('good')
  notify(text)
  const dlg=$('dialog[open]')
  if(dlg){
   dlg.querySelector('.kitNotice')?.remove()
   const note=document.createElement('div')
   note.className='kitNotice';note.textContent=text;dlg.append(note)
   setTimeout(()=>note.remove(),3200)
  }
 }
 function receiveAid(p,was){
  if(p.stage!==was||d.stage!==was||was>6||finale(history(),code))return
  const used=r?p.vitals?.kits:p.selfKits
  if(!Number.isSafeInteger(used)||used<0||used>5||used<(d.peerKits||0))return
  if(used!==(d.peerKits||0)){d.peerKits=used;save();updateAid()}
  if(r){
   const v=p.vitals
   if(!v||![v.hp,v.rev,v.kits,v.gain].every(Number.isSafeInteger)||v.hp<0||v.hp>100||v.kits<0||v.gain<0||v.gain>50)return
   if(vitals?.j===was&&v.rev<vitals.rev)return
   vitals={...v,j:was}
   if(request&&(v.kits>=request.seq||v.locked||v.hp===100)){
    if(v.kits>=request.seq)medicalNotice('Выживший получил +'+v.gain+' ♥ · теперь '+v.hp+' / 100')
    request=null;delete d.request;save()
   }
   updateAid()
  }else if(stock()&&p.kit&&logs[0].length===was){
   const gain=applyKit(tally(history(),code).hp[0],d,p.kit)
   if(gain){
    d.medRev=(d.medRev||0)+1;save()
    previousHP=liveHP()
    const label=main.querySelector('header .brand')
    if(label)label.firstChild.textContent=roles[0]+' · '+previousHP+' ♥'
    updateAid()
    medicalNotice('Аптечка от Маяка  +'+gain+' ♥ · теперь '+previousHP+' / 100')
    push()
   }
  }
 }
 function reportHealth(){
  if(d.stage>6)return
  if(r){
   main.querySelector('header .brand').textContent=roles[1]+' · '+liveHP()+' ♥'
   updateAid()
   return
  }
  const hp=liveHP()
  if(hp!==previousHP){
   previousHP=hp;d.medRev=(d.medRev||0)+1;save();push()
  }
 }
 let localPoint=null
 function floorMap(){
  const el=$('#floorMap')
  if(!el)return
  const p=localPoint
  if(!p||p.j!==d.stage||!link.connected||Date.now()-p.at>3200){el.innerHTML='';return}
  const marks=p.pack.map(a=>'<circle cx="'+a.x*10+'" cy="'+a.z*10+'" fill="#ff4840" r="3" stroke="'+(a.hunt?'#ffede3':'#3e1413')+'"/>').join('')
  el.innerHTML=(p.street?streetMap(p)+'<div>Эксперт на улице': '<svg viewBox="-45 -50 90 100" aria-label="Положение в комнате"><rect x="-42" y="-47" width="84" height="94" fill="#192b34" stroke="#6995a3"/><path d="M-35 -45h18m8 0h18m9 0h18" stroke="#e5aa54" stroke-width="3"/><rect x="-12" y="-6" width="24" height="12" fill="#647b7e"/><g transform="translate('+p.x*10+' '+p.z*10+') rotate('+p.dir+')"><path d="M0 0L-10 -19 L10 -19 Z" fill="#74e6ff55"/><circle r="3" fill="#87f3ff"/></g>'+marks+'</svg><div>Эксперт в 3D')+'<br><small>Красные точки — заражённые. Сирена отвлечёт их на 6 секунд.</small><button class="choice" data-a="duo-lure" '+(p.wait?'disabled':'')+'>'+(p.wait?'Сирена · '+p.wait+' с':'Отвлечь сиреной')+'</button></div>'
 }
 let frameArt='morgue',extra='',lastMap=''
 function refresh(){
  if(!r)return
  const j=Math.min(history().length,6),w=d.them||blank()
  const sig=[j,w.pos,w.done,link.connected,album.at(-1)?.id].join('/')
  if($('#cityMap')&&lastMap!==sig){$('#cityMap').innerHTML=mapView(j,w,link.connected,album);lastMap=sig}
  floorMap()
  updateAid()
  if($('#tracker')&&$('#tracker').dataset.state!==sig){$('#tracker').innerHTML=liveBar(j,w,link.connected,album);$('#tracker').dataset.state=sig}
 }
 function $(sel){return document.querySelector(sel)}
 function remember(p,mine){
  album.push(p);if(album.length>40)album.shift()
  try{sessionStorage.setItem(photosKey,JSON.stringify(album))}catch{}
  chat(mine,photoName(p),false,p);refresh()
 }
 function sendPhoto(p){
  if(!link.connected||!link.send({type:'shot',p})){
    $('#snap').textContent='Нет связи · повторить';return false
  }
  pending.set(p.id,{p,at:Date.now(),attempt:0})
  close();remember(p,true);notify('Снимок отправлен · ожидаем подтверждение');return true
 }
 function photoPacket(msg){
  if(r&&msg.type==='shot'&&validPhoto(msg.p)){
   link.send({type:'receipt',id:msg.p.id})
   if(!album.some(p=>p.id===msg.p.id))remember(msg.p,false)
  }else if(!r&&msg.type==='receipt'&&pending.delete(msg.id))notify('Маяк получил снимок')
 }
 const push=()=>link.send({type:'pair5',logs,selfKits:d.kits||0,kit:r&&request?.j===d.stage?request.seq:0,
  vitals:r?null:{hp:liveHP(),rev:d.medRev||0,kits:d.kits||0,gain:d.lastGain||0,locked:logs[0].length>d.stage},stage:d.stage,device:d.me,cover:d.cover?d.stage:-1})
 const poll=setInterval(()=>{refresh()
  if(!link.connected)return
  push()
  for(const [id,f] of pending){
   if(Date.now()-f.at<4000)continue
   if(++f.attempt>4){pending.delete(id);notify('Нет подтверждения доставки. Проверь связь.');continue}
   f.at=Date.now();link.send({type:'shot',p:f.p})
  }
 },2500)
 function receive(p){
  if(p?.type==='bodycam')return feed.receive(p)
  if(p?.type==='lure'&&!r&&p.j===d.stage){$('#roomView')?.onlure?.();return}
  if(p?.type==='walk'&&r&&p.j===d.stage){
   const street=p.street===true,limitX=street?17:4,limitZ=street?22:4.1
   const pack=Array.isArray(p.pack)?p.pack.slice(0,2).filter(a=>Number.isFinite(a?.x)&&Math.abs(a.x)<limitX&&Number.isFinite(a.z)&&Math.abs(a.z)<limitZ):[]
   const wait=Number.isInteger(p.wait)&&p.wait>0&&p.wait<=18?p.wait:0
   localPoint=[p.x,p.z,p.dir].every(Number.isFinite)&&Math.abs(p.x)<limitX&&Math.abs(p.z)<limitZ&&Math.abs(p.dir)<=360?{j:p.j,x:p.x,z:p.z,dir:p.dir,street,taken:Array.isArray(p.taken)?p.taken.slice(0,3):[],pack,wait,at:Date.now()}:null
   floorMap();return
  }
  if(p?.type==='shot'||p?.type==='receipt')return photoPacket(p)
  if(p?.type!=='pair5'||!Array.isArray(p.logs)||p.logs.length!==2||!p.logs.every(l=>Array.isArray(l)&&l.length<=7&&l.every(valid)))return
  const was=history().length
  receiveAid(p,was)
  const peer=packet(p.device)
  const changed=peer&&p.stage===was&&was===d.stage&&peer.rev>(d.them?.rev||0)
  if(changed){
   d.them=peer;save();refresh()
   const panel=document.querySelector('#wall')
   if(panel&&was<7)panel.innerHTML=cameras(was,view,d.me,d.them,code,true)
   if(!d.me.open&&!d.me.done&&logs[r].length===was&&!finale(history(),code)){
    sound.play(peer.open?'bolt':'radio');draw()
   }
  }
  if(p.cover===was&&was%2&&was<6&&!d.protected&&logs[r].length===was&&p.logs[other].length>was){
   d.protected=true
   if(d.until)d.until+=8000
   save();notify('Напарник отвлёк заражённых · +8 секунд');sound.play('radio')
  }
  // The operator owns self-treatment. A delayed packet must never undo a later kit.
  let revised=false
  if(!r)for(const [j,entry] of p.logs[1].entries()){
   const saved=logs[1][j]
   if(saved&&entry.kits>(saved.kits||0)&&entry.healed>(saved.healed||0)){
    Object.assign(saved,{kits:entry.kits,healed:entry.healed});revised=true
   }
  }
  for(const n of [other,r])if(p.logs[n].length>logs[n].length)logs[n].push(...p.logs[n].slice(logs[n].length))
  if(revised){save();updateAid();if(finale(history(),code))draw()}
  if(!seen){seen=true;push()}
  if(history().length!==was){save();draw();sound.play('sms');push()}
  else if(logs[other].length>was){save();const el=document.querySelector('#other');if(el)el.textContent=roles[other]+' · решение принято'}
 }
 function stop(){feed.stop();stopped=true;clearInterval(poll);clearInterval(tick);cleanup?.()}
 function finish(c){
  const j=history().length
  if(logs[r].length>j||j===7)return
  const a={c,kits:d.kits||0,healed:d.healed||0,system:(r?d.me:d.them).mode,cost:r?0:d.me.cost,ok:!!d.ok,m:d.m||0,answer:d.answer??-1,damage:d.damage||0}
  if(!valid(a,j))return
  logs[r].push(a);save();push();draw()
 }
 const action=(a,t,cls='choice')=>btn('duo-'+a,t,'',cls)
 const go=(a,t)=>action(a,t,'action primary')
 const tag=t=>'<div class="tag">'+t+'</div>'
 const note=t=>'<div class="note">'+t+'</div>'
 function table(q){return '<div class="pairTable">'+tag('Ключ для напарника')+q.table.map(([x,y],i)=>'<div><button class="sendKey" data-a="duo-key'+i+'"><span>'+x+'</span><b>'+y+'</b></button></div>').join('')+'<small>Нажми строку, чтобы отправить расшифровку.</small>'+'</div>'}
 function journal(h){
  const t=tally(h,code)
  return '<p>Для дела нужны пять верных расчётов из шести, три доказательства и оба верных сигнала в трамвае. Для парома — три обхода или быстрых выхода и оба сигнала на воде. Для хора — четыре свидетеля или спасения и оба пароля у крыши.</p>'+
   note('Точные расчёты · '+t.checks+' / 6')+['Дело','Паром','Хор'].map((x,n)=>note(x+' · '+[t.proof,t.paths+t.lights,t.witness+t.rescues][n]+' / '+[3,3,4][n]+'　Связь '+t.links[n]+'/2')).join('')+
   h.map((pair,j)=>'<h3>'+times[j]+' · '+chapters[j]+'</h3><small>'+gate(j,code).systems[pair[1].system][0]+' · '+gate(j,code).ways[gate(j,code).lane(pair[1].system)]+' · Потери на пути '+pair[0].cost+'</small>'+pair.map((a,k)=>{
    if(j===6)return '<p>'+roles[k]+' · '+endOptions[a.c]+'</p>'
    const n=j>>1
    if(j%2){const z=route(n,k,h[j-1],code);return '<p>'+roles[k]+' · '+z.title+'<br>'+z.answers[a.answer]+(z.correct===a.answer?' ✓':' ×')+' · '+[z.a,z.b,'Не успели'][a.c]+'</p>'}
    const [id,,,,names]=desks[n][k],l=lead(id,a.m)
    return '<p>'+roles[k]+' · '+names.filter((_,i)=>a.m&(1<<i)).join(' + ')+'<br>'+l[0]+' · '+(a.ok?'Расчёт верен':'Ошибка в хронологии')+'<br>'+(a.c===2?special(id,a.m)[0]:l[2+a.c])+'</p>'
   }).join('')).join('')
 }
 function incomingFact(n){
  const help=guide(n,r)
  if(d.factReceived)return '<b>'+help.peer+' · выписка получена</b><p>'+documentFor(n,other,code).msg+'</p>'
  return '<b>Нужна выписка · '+help.peer+'</b><p>У напарника в задании «'+documentFor(n,other,code).title+'» есть текстовая выписка. Попроси прислать её кнопкой «Переслать выписку» или узнай по рации, '+help.ask+'.</p>'+action('askFact','Запросить выписку')
 }
 function message(text){
  lastMsg=roles[other]+' · '+text
  const el=document.querySelector('#inbox')
  if(el)el.textContent=lastMsg
  const n=d.stage>>1
  if(d.stage%2||n>2||text!==documentFor(n,other,code).msg)return
  d.factReceived=true;save()
  const box=main.querySelector('#partnerFact')
  if(box)box.innerHTML=incomingFact(n)
 }
 function draw(){
  if(stopped)return
  clearInterval(tick)
  const h=history(),j=h.length,n=j>>1,end=finale(h,code),t=tally(h,code),waiting=logs[r].length>j
  if(j!==d.stage){if(document.querySelector('#wall,#roomView'))close();lastMsg='';request=null;vitals=null;previousHP=null;d={stage:j};save()}
  d.me??=blank();d.them??=blank()
  const gateOpen=r?d.me.open:d.me.done
  const onStreet=!end&&!gateOpen&&!waiting
  const system=(r?d.me:d.them).mode
  let art=r?'roof':'morgue',title='',text='',buttons='',aside='',q
  if(end){
   const endings=JSON.parse(localStorage['ml-pair-ends']||'[]')
   if(!endings.includes(end[0])){endings.push(end[0]);localStorage['ml-pair-ends']=JSON.stringify(endings)}
   title=end[0];text='<p>'+end[1]+'</p>'+note('Верных расчётов · '+t.checks+' / 6<br>Записано доказательств · '+t.proof+'　Верных сигналов · '+t.links.reduce((a,b)=>a+b,0)+' / 6')
   buttons=action('log','Разобрать ваши решения')+btn('menu','В главное меню')
   art='quay'
  }else if(onStreet){
   ;({title,text,buttons,aside,art}=navigation({j,r,d,code}))
  }else if(j===6){
   title='Тринадцатый голос';art='roof'
   text='<p>Вы встречаетесь под антенной. Впервые голос рядом с тобой совпадает с движением губ. Вера говорит по рации, что детей было двенадцать. Тринадцатый голос в записи принадлежит Карпову. Он зачитывал список погибших, пока родители покупали билеты второй раз.</p>'
   const [prompt,options]=finalQuiz[r]
   if(d.answer==null){text+=note('Капитан проверяет ваши показания по отдельности. '+prompt);buttons=options.map((a,i)=>action('answer'+i,a)).join('')}
   else{text+=note('Обсудите, куда уходить. Каждый подтверждает свой путь. Разные ответы разлучат вас.');buttons=endOptions.map((x,i)=>action('pick'+i,x)).join('')}
   aside=journal(h).split('<h3>')[0]
  }else if(j%2===0&&d.plan!=null){
   const f=documentFor(n,r,code),help=guide(n,r)
   art=desks[n][r][1];title=f.title
   text='<p>'+f.text+'</p>'+note(f.question)
   aside=tag('Твоя выписка для напарника')+'<p>'+f.msg+'</p>'+action('fact','Переслать выписку')
   text+='<div id="partnerFact" aria-live="polite">'+incomingFact(n)+'</div><details class="calcHint"><summary>Подсказка · как посчитать?</summary><p>'+help.hint+'</p><strong>'+help.formula+'</strong></details>'
   buttons='<form id="protocol"><input aria-label="Расчёт" maxlength="5" autocomplete="off" inputmode="numeric" placeholder="'+(n===2&&r?'Секунды':'ЧЧ:ММ')+'" required><button class="action primary">Заверить</button></form><small>'+help.format+' Одна попытка. Ошибка стоит 12 здоровья. Для полного дела нужно 5 из 6 точных расчётов на двоих.</small>'
  }else if(j%2===0){
   const [id,b,name,story,names]=desks[n][r];art=b;title=name
   if(!d.lock){
    text='<p>'+story+'</p>'+note('Выбери один след или свяжи два. Второй стоит 10 здоровья. Остальные будут утрачены.')
    buttons=names.map((x,i)=>action('mark'+i,((d.m&(1<<i))?'✓　':'＋　')+x,(d.m&(1<<i))?'choice advised':'choice')).join('')
    if(d.m)buttons+=go('lock',two(d.m)?'Сопоставить два следа · −10':'Идти по одному следу')
    aside='<img class="snapshot" alt="'+name+'" src="art/'+({foyer:'tracks',port:'roof',pier:'quay',mast:'station'}[id]||id)+'.webp">'
   }else{
    const l=lead(id,d.m);title=l[0];text='<p>'+l[1]+'</p>'+note('От твоего действия зависит, куда попадёт '+roles[other]+'.')
    buttons=[0,1].map(c=>action('pick'+c,l[c+2]+' · '+kind[reward(id,d.m,c)])).join('')
    if(two(d.m)){
     const [label,k]=special(id,d.m)
     buttons+=action('pick2',label+' · '+[...k].map(x=>kind[x]).join(' + '),'choice rare')
    }
    aside=tag('Взято в работу')+'<p>'+names.filter((_,i)=>d.m&(1<<i)).join(' + ')+'</p>'
   }
   if(j&&!d.lock){
    const a=h[j-1][r],ok=a.answer===route(n-1,r,h[j-2],code).correct
    text=note((ok?'Сигнал принят. ':damageText[n-1]+' −25. ')+(a.c===2?'Не успели. −45.':a.c===0?'Удалось помочь человеку. −10.':'Проход свободен.'))+text
   }
  }else{
   q=route(n,r,h[j-1],code);art=q.art;title=q.title
   const incoming=h[j-1][other],from=desks[n][other][0]
   const detail=incoming.c===2?special(from,incoming.m)[2]:lead(from,incoming.m)[2+incoming.c]
   text=note(h[j-1][r].ok?'Хронология подтверждена.':'Ошибка в расчёте. Пока ты сверял записи, мёртвые подошли вплотную. −12.')+note(roles[other]+' · '+detail)+'<p>'+q.text+'</p>'
   aside=note(q.signal+' Передай это напарнику и попроси расшифровку.')+action('share','Передать наблюдение')+table(q)
   if(!d.done)buttons=go('task',r?'Поймать частоту':'Пройти мимо заражённых')
   else if(d.answer==null){
    text+=note(q.question+' Ключ от твоего сигнала есть только у напарника. Сначала обменяйтесь расшифровками. После ответа начнётся погоня.')
    buttons=q.answers.map((x,i)=>action('answer'+i,x)).join('')
   }else{
    text=note('Передано · '+q.answers[d.answer])+'<p>'+danger[n][r]+'</p>'
    buttons=(assist?'':'<div class="urgent"><div class="tag">Промедление смертельно · <strong></strong></div><div class="bar"></div></div>')+action('pick0',q.a+' · −10')+action('pick1',q.b)
   }
  }
  if(waiting&&!end){
   if(q)aside=note(q.signal)+action('share','Передать наблюдение')+table(q)
   if(!q&&j<6){const f=documentFor(n,r,code);aside=tag('Для напарника')+'<p>'+f.msg+'</p>'+action('fact','Переслать выписку')}
   title='Решение передано'
   text=note('Твой выбор зафиксирован. '+(q?'Помоги напарнику расшифровать сигнал по таблице.':'Обсудите следующий шаг по телефону.'))
   buttons=btn('phone','Связаться с напарником','Smartphone','action primary')+action('log','Проверить дело')
   if(q)buttons=(d.cover?note('Сигнал передан. В режиме выживания у напарника 8 дополнительных секунд.'):go('cover','Отвлечь заражённых · +8 секунд напарнику'))+buttons
  }
  if(r&&!onStreet&&!end){
    art='roof'
    text='<small class="remoteLabel">Сеть города · Удалённый доступ с крыши</small>'+text
  }
  if(!end&&!onStreet&&!waiting&&system>=0&&!d.until)text='<small class="systemLog">'+gate(j,code).systems[system][0]+' · '+(system?(j===6?'ускоренный проход':'запас времени в погоне'):'прикрытие маршрута')+'</small>'+text
  if(onStreet&&j===5){
   text+='<p>'+(r?'Микрофон камеры ловит детский крик. На лестнице никого.':'Из шахты доносится детский крик. Через секунду его повторяет динамик.')+'</p>'
   if(!d.heardShaft&&sound.enabled){
    d.heardShaft=true;save();sound.play(r?'shaftRadio':'shaft')
   }
  }
  if(!end&&!waiting&&q&&d.answer!=null&&!d.heardChase){
   d.heardChase=true;save();sound.play(j===5?'mimic':'lunge')
  }
  if(!r&&!end&&!waiting&&d.answer==null){
   aside='<button class="startRoom" data-a="duo-explore"><b>Осмотреться в 3D</b><small>360°　·　Выйти на улицу　·　Снять фото</small></button>'+aside
  }
  frameArt=art
  extra=!r&&!onStreet&&!waiting&&!end&&j<6&&j%2===0&&d.plan==null?['body','film','tracks'][n]:''
  document.body.className='game coop'+(onStreet&&r?' dispatch':'')
  document.querySelector('#bg').style.backgroundImage='url(art/'+art+'.webp)'
  sound.scene(end?'ending':art,40)
  const hp=health(t.hp[r],d)
  main.innerHTML='<header><div class="brand">'+roles[r]+' · '+hp+' ♥</div><nav>'+(r?btn('duo-map','Карта','Map','tool fieldTool'):!end?btn('duo-shoot','Снять фото','Camera','tool fieldTool'):'')+(r&&!end?btn('duo-wall','Камеры','ScanLine','tool'):'')+btn('call','Позвонить','Phone','tool voiceAction')+btn('duo-log','Дело','FolderOpen','tool')+btn('phone','Телефон','Smartphone','tool')+soundBtn()+tool('duo-menu','Menu','Меню')+'</nav></header><div class="pairScreen"><section>'+tag(end?'Итог · Дело 018':times[j]+'　'+chapters[j])+'<h1>'+title+'</h1>'+text+'<div class="stack">'+buttons+'</div></section><aside>'+aside+'</aside></div><footer><span id="other">'+roles[other]+' · '+(logs[other].length>j?'решение принято':'на линии')+'</span><span id="status">'+(link.connected?'Связь установлена':'Восстанавливаем связь…')+'</span></footer>'
  if(!r&&!end)main.querySelector('header .brand').insertAdjacentHTML('beforeend','<small class="kitCount"></small>')
  if(r&& !end)main.querySelector('header').insertAdjacentHTML('afterend','<div id="tracker"></div>'+aidPanel)
  refresh();updateAid()
  if(!end){
   reportHealth()
   const box=document.createElement('button');box.id='inbox';box.dataset.a='phone'
   document.querySelector('.pairScreen section .stack').before(box)
   box.textContent=lastMsg
  }
  document.dispatchEvent(new Event('voice-ui'))
  const unlock=document.querySelector('#unlock')
  if(unlock)unlock.onsubmit=e=>{e.preventDefault();e.stopPropagation();act('city-unlock'+unlock.querySelector('input').value)}
  const form=document.querySelector('#protocol')
  if(form)form.onsubmit=e=>{
   e.preventDefault();e.stopPropagation()
   const raw=form.querySelector('input').value.trim().replace(':','')
   const seconds=n===2&&r
   if(!(seconds?/^\d{1,2}$/:/^\d{3,4}$/).test(raw))return notify(seconds?'Введи секунды':'Введи время, например 01:25')
   d.ok=raw.padStart(seconds?2:4,'0')===documentFor(n,r,code).correct
   finish(d.plan)
  }
  window.scrollTo(0,0)
  if(q&&!waiting&&d.answer!=null)document.querySelector('.urgent')?.scrollIntoView({block:'center'})
  if(q&&!waiting&&!end&&d.answer!=null&&!assist){
   if(system===1||h[j-1]?.[1].system===1)d.fast=true
   d.until??=Date.now()+18000+(d.protected?8000:0)+(d.fast?5000:0);save()
   let last=0
   function clock(){
    let left=Math.ceil((d.until-Date.now())/1000)
    if(left<=0){close();sound.play('bad');finish(2);return}
    document.querySelector('.urgent strong').textContent=left+' с'
    document.querySelector('.bar').style.width=left/(18+(d.protected?8:0)+(d.fast?5:0))*100+'%'
    if(last!==left)sound.play('heartbeat');last=left
   }
   tick=setInterval(clock,100);clock()
  }
 }
 function act(a){
  if(a==='bodycam'&&r)return feed.open()
  const h=history(),j=h.length,n=j>>1,i=+a.at(-1)
  if(r&&a==='self'){
   if(!selfStock()||finale(h,code))return
   const gain=applyKit(tally(h,code).hp[1],d,(d.kits||0)+1)
   if(!gain)return
   // An operator may already have submitted the decision while the runner is playing.
   if(logs[1][j])Object.assign(logs[1][j],{healed:d.healed,kits:d.kits})
   save();updateAid()
   main.querySelector('header .brand').textContent=roles[1]+' · '+liveHP()+' ♥'
   if(link.connected)push()
   medicalNotice('Лечение +'+gain+' ♥ · теперь '+liveHP()+' / 100')
   return
  }
  if(r&&a==='heal'){
   if(!stock())return
   if(!link.connected||!vitals||vitals.j!==j||vitals.hp>=100||vitals.locked||request||finale(h,code))return
   request=d.request={j,seq:vitals.kits+1};save()
   push();updateAid();return
  }
  if(r&&a==='map'){
   modal('Карта города',aidPanel+'<div id="cityMap"></div>','taskWindow')
   lastMap='';refresh()
   $('#cityMap').onkeydown=e=>{if(e.target.classList.contains('sitePin')&&['Enter',' '].includes(e.key)){e.preventDefault();act(e.target.dataset.a.slice(4))}}
   return
  }
  if(r&&a==='lure'&&localPoint&&!localPoint.wait){
   if(link.send({type:'lure',j}))sound.play('decoy')
   return
  }
  if(r&&a==='requestPhoto'){
   const text='Пришли фото обстановки. Отметь то, что вызывает сомнения.'
   if(link.send({type:'chat',text})){chat(true,text);$('#cityMap [data-a="duo-requestPhoto"]').textContent='Запрос отправлен'}
   else $('#cityMap [data-a="duo-requestPhoto"]').textContent='Нет связи · повторить'
   return
  }
  if(r&&a.startsWith('locate')){
   view=i
   return modal('Камеры города','<div id="wall">'+cameras(Math.min(j,6),view,d.me,d.them,code,true)+'</div>','taskWindow')
  }
  if(a.startsWith('pic-')){
   const p=album.find(x=>x.id===a.slice(4))
   if(p){
    modal('Снимок Эксперта',viewer(p,code,r,album),'taskWindow')
    if(p.jpeg){
     const frame=$('dialog>.photoFrame')
     frame.title='Нажми для увеличения'
     frame.onclick=()=>frame.classList.toggle('enlarged')
    }
    return
   }
   return notify('Снимок больше не хранится')
  }
  if(!r&&a==='explore'&&j<7&&!finale(h,code)){
   if(d.answer!=null&&j%2&&!assist)return notify('Сначала закончи погоню')
   modal('','<div id="roomView">Загрузка 3D…</div>','roomDialog')
   const root=$('#roomView'),walker={...d.me},operator={...d.them}
   const g=gate(j,code),pos=walker.pos
   const pin=pos>=0&&operator.mode>=0&&g.lane(operator.mode)===pos?{pos,value:g.pin(pos)}:null
   const zones=poses[j]??={street:false,gear:{taken:[]}}
   const pose=zones[zones.street?'outside':'inside']??={street:zones.street,x:0,z:zones.street?19.9:2.86,yaw:0,pitch:-.012,low:false}
   const switchZone=()=>{zones.street=!zones.street;act('explore')}
   function injure(){
    if(logs[r].length>j||d.stage!==j)return 0
    const old=d.damage||0
    d.damage=Math.min(30,old+8)
    save();draw()
    return d.damage-old
   }
   const position=v=>link.connected&&link.send(v?{type:'walk',j,street:v.street,taken:zones.gear.taken,x:v.x,z:v.z,dir:(-v.yaw*180/Math.PI)%360,wait:Math.ceil(v.cooldown||0),pack:v.pack.map(a=>({x:a.x,z:a.z,hunt:a.mode==='hunt'}))}:{type:'walk',j})
   const roomState=()=>{
    if(d.me.done||logs[r].length>j)return null
    const mode=d.them.mode,spacing=pose.street?9:2.58,idx=Math.round(pose.x/spacing),lane=idx+1
    const near=pose.z<(pose.street?-19:-2.62)&&lane>=0&&lane<=2&&Math.abs(pose.x-spacing*idx)<(pose.street?2:1.07)
    if(mode<0)return near?['ask','Спросить «Куда идти?»']:null
    if(d.me.pos===g.lane(mode)){
     if(!near||lane!==d.me.pos)return ['','Вернись к двери «'+g.ways[d.me.pos]+'»']
     return d.them.open?['pass','Открыто · пройти']:['pin','Передать код '+g.pin(lane)]
    }
    if(!near)return null
    if(lane===d.me.pos)return ['','Заражённые! Выбери другой проход']
    return ['move'+lane,'Проверить · '+g.ways[lane]+' (риск −8)']
   }
   function interact(){
    const a=roomState()?.[0]
    if(!a)return
    act('city-'+a)
    if(a==='pass')close()
    else if(a.startsWith('move')&&d.me.pos===g.lane(d.them.mode))act('explore')
   }
   const capture=shot=>shoot({j,walker,operator,art:g.art,code,modal,sound,send:sendPhoto,shot})
   import('./explore.js?v=17').then(({enterRoom})=>{
    if(root.isConnected)cleanup=enterRoom(root,{feed,j,code,pin,pose,switchZone,gear:zones.gear,sound,capture,position,roomState,interact,injure,incoming:()=>lastMsg})
   }).catch(err=>{
    console.error(err)
    if(root.isConnected)root.innerHTML='<div>Не удалось открыть 3D. Проверь WebGL и соединение.'+action('shoot','Открыть обычную камеру')+'</div>'
   })
   return
  }
  if(!r&&a==='shoot'&&j<7&&!finale(h,code))return shoot({j,walker:d.me,operator:d.them,art:frameArt,detail:extra,code,modal,sound,send:sendPhoto})
  if(r&&a==='wall'&&j<7){
   view=j
   return modal('Камеры города','<div id="wall">'+cameras(j,view,d.me,d.them,code,true)+'</div>','taskWindow')
  }
  if(r&&j<7&&a.startsWith('city-view')){
   view=i;document.querySelector('#wall').innerHTML=cameras(j,i,d.me,d.them,code,true);return
  }
  if(a.startsWith('city-')&&j<7&&!finale(h,code)){
   const send=text=>{if(link.send({type:'chat',text})){chat(true,text);sound.play('send');notify('Отправлено')}else notify('Связь прервана')}
   const cost=d.me.cost
   if(operate(a.slice(5),j,r,d,code,send,notify)){
    save();draw();push()
    if(a==='city-pass')main.querySelector('h1')?.scrollIntoView({block:'start'})
    sound.play(d.me.cost>cost?(j===5?'mimic':'lunge'):d.me.open?'bolt':'radio')
   }
   return
  }
  if(a==='cover'){
   if(!d.cover&&logs[r].length>j){d.cover=true;save();push();draw();sound.play('radio')}
   return
  }
  if(a==='log')return modal('Общее дело',journal(h))
  if(a==='menu')return modal('На связи','<div class="stack">'+btn('close','Продолжить')+(r?btn('copy','Скопировать приглашение'):'')+btn('menu','Выйти из комнаты')+'</div>')
  if(a==='askFact'&&j<6&&j%2===0){
   const text=guide(n,r).request
   if(link.send({type:'chat',text})){chat(true,text);notify('Запрос отправлен · '+guide(n,r).peer)}
   else notify('Связь прервана. Попробуй ещё раз.')
   return
  }
  if(a==='share'||a==='fact'||a.startsWith('key')){
   const msg=a.startsWith('key')?route(n,r,h[j-1],code).table[i].join(' → '):a==='fact'?documentFor(n,r,code).msg:route(n,r,h[j-1],code).signal
   if(link.send({type:'chat',text:msg})){chat(true,msg);notify('Наблюдение отправлено')}else notify('Связь прервана')
   return
  }
  if(logs[r].length>j||finale(h,code))return
  if(a.startsWith('mark')){
   const m=(d.m||0)^(1<<i)
   if(m===7)return notify('Третий след не успеть. Сними одну отметку.')
   d.m=m
  }else if(a==='lock'){d.lock=true;sound.play('evidence')}
  else if(a.startsWith('answer'))d.answer=i
  else if(a.startsWith('pick')&&j%2===0&&j<6)d.plan=i
  else if(a.startsWith('pick'))return finish(d.until&&Date.now()>=d.until?2:i)
  else if(a==='task'){
   modal('',(r?aidPanel:'')+'<div id="task"></div>','taskWindow')
   if(r)updateAid()
   cleanup=mountTask(document.querySelector('#task'),{id:tasks[n][r],task:{type:r?'signal':'rush',title:chapters[j],hint:objective[n]},assist,sound,onMiss:()=>{d.damage=Math.min(30,(d.damage||0)+4);save();reportHealth();return liveHP()},onWin:()=>{close();d.done=true;save();draw()}})
   return
  }
  save();draw()
 }
 draw();push()
 return {act,receive,stop,push,refresh,message,cancel:()=>{cleanup?.();cleanup=null}}
}
