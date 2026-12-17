import {review,verdict} from './verdict.js'
import * as original from './story.js?v=3'
import * as night from './watch.js?v=3'
const params=new URLSearchParams(location.search), watch=params.has('watch')&&!params.has('room')&&!location.hash.includes('room=')
const {scenes,clues}=watch?night:original,total=watch?5:10
if(watch)document.title='Ночная вахта · Мёртвая линия'
import {icon as i} from './icons.js'
import {Soundscape} from './audio.js'
import {createLink} from './online.js?v=3'
import {mountTask} from './tasks.js'
const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),sound=new Soundscape()
const read=(k,d)=>JSON.parse(localStorage.getItem((watch?'ml-watch-':'ml-')+k)||'null')??d,store=(k,v)=>localStorage.setItem((watch?'ml-watch-':'ml-')+k,JSON.stringify(v))
let g,role='',status='',voice='off',timer,cleanup,nt,playing=false,assist=read('assist',false),audio=read('sound',true),messages=[],remote='',ends=read('ends',[]),deadline=0
const link=createLink({onStatus(s,d){status=d;update();if(s==='connected'){if(role==='host')notify('Выживший на связи');if(role==='guest'&&!playing){close();begin(read('room'+link.code,null))}sync()}},onMessage(p){
 if(p?.type==='chat'&&typeof p.text==='string')chat(false,p.text.slice(0,350))
 if(p?.type==='state'&&role==='host'&&Object.hasOwn(scenes,p.id)){remote=p.id;update();const panel=$('#advice'),s=scenes[remote]
 if(panel){
 panel.replaceChildren()
 const desc=document.createElement('p');desc.textContent=p.dead?'Сигнал потерян. Ждём повторной попытки.':p.question||s.text;panel.append(desc)
 const evidence=document.createElement('small');evidence.textContent='Улики напарника · '+(Array.isArray(p.found)?p.found.filter(k=>Object.hasOwn(clues,k)).map(k=>clues[k].title).join(', '):'');panel.append(evidence)
 if(p.wait){const hint=document.createElement('p');hint.textContent='Выживший выполняет задание. Можешь помочь по телефону.';panel.append(hint)}
 else if(Array.isArray(p.options))for(const j of p.options){
 if(!Number.isInteger(j)||!s.choices?.[j])continue
 const b=document.createElement('button');b.className='choice';b.textContent='Совет · '+s.choices[j].label;b.onclick=()=>{if(link.send({type:'suggest',id:remote,j}))notify('Совет отправлен')};panel.append(b)
 }
 }}
 if(p?.type==='suggest'&&role==='guest'&&playing&&g.id===p.id&&Number.isInteger(p.j)){
 const b=$('[data-a=pick'+p.j+']');if(b){document.querySelectorAll('.advised').forEach(x=>x.classList.remove('advised'));b.classList.add('advised');sound.play('sms');notify('Маяк советует • '+scenes[g.id].choices[p.j].label)}
 }
 if(p?.type==='boost'&&role==='guest'&&playing&&g.id===p.id&&!g.boost){g.boost=true;g.hp=Math.min(100,g.hp+5);if(timer)deadline+=5000;notify('Маяк помог • +5 здоровья'+(timer?' и 5 секунд':''));save();if(!timer&&!dlg.open)render()}
},onVoice(s,d){voice=s;update();if(s==='requested'&&!dlg.open)phone();if(s==='error')alert(d)}})
const btn=(a,t,k='',cls='action')=>'<button class="'+cls+'" data-a="'+a+'" title="'+t+'">'+(k?i(k):'')+'<span>'+t+'</span></button>'
const tool=(a,k,t)=>'<button class="tool" data-a="'+a+'" title="'+t+'" aria-label="'+t+'">'+i(k)+'</button>'
const soundBtn=()=>tool('audio',audio?'Volume2':'VolumeX',audio?'Выключить звук':'Включить звук')
function notify(t){$('#notice').textContent=t;clearTimeout(nt);nt=setTimeout(()=>$('#notice').textContent='',3500)}
function close(){cleanup?.();cleanup=null;dlg.close();dlg.innerHTML='';dlg.className=''}
function modal(t,html,cls=''){close();dlg.className=cls;dlg.innerHTML='<div class="close">'+tool('close','X','Закрыть')+'</div>'+(t?'<h2>'+t+'</h2>':'')+html;dlg.showModal()}
dlg.oncancel=e=>{e.preventDefault();act('close')}
function menu(){
 clearInterval(timer);timer=null;playing=false;role='';link.close();close();messages=[];remote='';document.body.className='';$('#bg').style.backgroundImage='';sound.scene('menu',0)
 let saved=read('solo',null)
 if(watch){document.body.className='game';$('#bg').style.backgroundImage='url(art/roof.webp)'}
 main.innerHTML='<header><div class="brand">'+i('Fingerprint',42)+' '+(watch?'Ночная вахта':'Дело № 017')+'</div><nav>'+soundBtn()+tool('settings','Settings','Настройки')+tool('full','Maximize','На весь экран')+'</nav></header><section class="menu"><img class="logo" src="art/title.webp" alt="Мёртвая линия"><div class="meta"><span>'+i('Clock3',18)+''+(watch?'10–15':'30')+' минут</span><span>'+i('GitFork',18)+''+total+' концовок</span><span>'+i('Users',18)+''+(watch?'1 игрок':'1–2 игрока')+'</span></div><div class="stack">'+btn(saved?'resume':'start',saved?'Продолжить':'Начать игру','Play','action primary')+(watch?btn('original','Основная игра','Fingerprint'):btn('duo','Играть вдвоём','Users')+btn('watch','Ночная вахта · соло','Radio'))+(saved?btn('start','Начать заново','','plain'):'')+'</div></section><footer><nav>'+btn('help','Как играть','CircleHelp','plain')+btn('archive','Архив дела','FolderOpen','plain')+'</nav><div class="quote"><div class="row"><span class="tag row">'+i('Radio')+' '+(watch?'Эксперт':'Маяк')+'</span><small>02:30</small></div>'+(watch?'Если услышишь мой голос,<br>задай мне вопрос.':'Я на крыше речного вокзала.<br>Пожалуйста, дойди до меня.')+'</div></footer>'
 window.scrollTo(0,0)
}
function save(){if(playing)store(role?'room'+link.code:'solo',g)}
function question(){return !g.reviewed&&(watch?g.id==='last':['manifest','lastCall','names'].includes(g.id))?(review(g,watch)[g.answers?.length||0]||{stamp:true,question:watch?'В какое время телетайп принял приказ К-4?':'Во сколько автобус прошёл через депо по сверенным часам?' }):null}
function sync(){if(!playing||role!=='guest')return
 const s=scenes[g.id],q=question(),wait=!!(s.task&&!g.done)
 link.send({type:'state',id:g.id,dead:g.dead,found:g.found,question:q?.question,wait,options:g.dead||wait||q?[]:s.choices?.flatMap((c,j)=>allowed(c)?[j]:[])})
}
function begin(saved){playing=true;g=saved||{id:'start',flags:[],hp:100,danger:15,found:[],steps:0};if(!role)messages=g.messages||[];sound.play('start');if(!saved)enter();else render()}
function enter(){g.done=false;g.boost=false;let s=scenes[g.id];if(s.sms)chat(false,s.sms,true);if(s.ending){ends=[...new Set([...ends,g.id])];store('ends',ends);sound.play('ending')}save();render()}
const time=s=>s.minute>=30?'03:00':'02:'+String(30+s.minute)
const has=f=>g.flags.includes(f)
const allowed=c=>(c.need||[]).every(has)&&!(c.exclude||[]).some(has)
const threats={breach:'Мертвец успевает протиснуться в проём.',choir:'Створки заклинило. В проходе тебя настигает заражённый.',roofcall:'Дверь срывается с петель. Последнее, что ты слышишь, — собственный крик.',locker:'Стекло разлетается. Врач успевает схватить тебя за горло.',boarding:'Двери захлопываются. На платформе тебя окружают мёртвые.',escape:'Между вагонами тебя прижимают к стене.',crossing:'Мокрые руки утаскивают тебя под сходню.',beacon:'Настил ломается под ногами. Связь обрывается.',lift:'Створки расходятся, и на тебя падает целая толпа.'}
function render(){
 clearInterval(timer);timer=null;sync();let s=scenes[g.id],e=s.ending,pending=s.task&&!g.done,urgent=!assist&&threats[g.id]&&!pending&&!g.dead
 document.body.className='game';$('#bg').style.backgroundImage='url(art/'+s.art+'.webp)';sound.scene(urgent?'chase':e?'ending':s.art,g.danger)
 let options=e?'<p>'+e.summary+'</p><div class="note">Улики · '+g.found.length+' / '+Object.keys(clues).length+'<br>'+(g.reviewed?'Проверка капитана · '+review(g,watch).filter((x,n)=>x.valid.includes(g.answers[n])).length+' / 3 · '+(g.stamp===(watch?'0212':'0206')?'время верно':'время не подтверждено'):'Проверка капитана не пройдена')+(!watch?'<br>Посадка хора заранее · '+(has('boarded')?'да':'нет')+'<br>Паром вызван · '+(has('all')?'да':'нет'):'')+'</div>'+btn('archive','Финалы • '+ends.length+' / '+total,'FolderOpen')+btn('menu','В главное меню'):pending?btn('task',s.task.title,s.task.type==='search'?'ScanLine':s.task.type==='rush'?'Activity':'Radio','action primary'):s.choices.map((c,j)=>allowed(c)?'<button data-a="pick'+j+'" class="choice"><b>0'+(j+1)+'</b><span>'+c.label+(c.hint?'<small>'+c.hint+'</small>':'')+'</span></button>':'').join('')
 const q=question()
 if(q?.stamp)options='<form id="stamp"><input name="time" aria-label="Время" required maxlength="5" inputmode="numeric" placeholder="ЧЧ:ММ" pattern="[0-2]?[0-9]:?[0-5][0-9]"><button type="submit" class="action primary">Передать</button></form>'+btn('unknown','Не знаю времени')
 else if(q)options=q.options.map((k,j)=>btn('proof'+j,k==='none'?'Нет подтверждения':clues[k].title,'','choice')).join('')
 if(g.dead)options=btn('retry','Повторить с последнего решения','Play','action primary')
 const info=q?'<div class="note">Проверка улик · '+((g.answers?.length||0)+1)+' / 4</div><p>'+q.question+'</p><small>Проверь папку «Улики». Капитан примет только один ответ. Ошибку исправить нельзя.</small>':g.dead?'<p>'+(threats[g.id]||'Ты теряешь сознание. Наступает тишина.')+'</p>':(g.result?'<div class="note">'+g.result+'</div>':'')+'<p>'+s.text+'</p>'+(s.sms?'<button class="sms" data-a="phone"><strong>'+(watch?'Эксперт':'Маяк')+' · '+time(s)+'</strong><br>'+s.sms+'</button>':'')+(s.task?.details&&g.done?'<details><summary>Протокол осмотра</summary>'+s.task.details.map(t=>'<p>'+t+'</p>').join('')+'</details>':'')
 main.innerHTML='<header><div class="row hp">'+i('HeartPulse')+g.hp+'　'+time(s)+'</div><nav>'+btn('case','Улики · '+g.found.length,'FolderOpen','tool')+btn('phone','Телефон','Smartphone','tool')+soundBtn()+tool('pause','Menu','Пауза')+'</nav></header><section class="story"><div class="tag">'+(e?'Финал '+e.id+' / '+total:'Глава 0'+s.chapter+' · '+s.location)+'</div><h1>'+(g.dead?'Сигнал потерян':q?'Запрос капитана':s.title)+'</h1>'+info+'<div class="stack '+(urgent?'urgent':'')+'">'+(urgent?'<div><div class="row tag">Решай сейчас <strong></strong></div><div class="bar"></div></div>':'')+options+'</div></section><footer>'+(s.objective||'Дело № 017')+'</footer>'
 window.scrollTo(0,0)
 if(urgent){
 let seconds=20-Math.floor(g.danger/15),last=0;deadline=Date.now()+seconds*1000
 function tick(){let left=(deadline-Date.now())/1000;if(left<=0){close();g.dead=true;sound.play('bad');save();render();return}
 $('.urgent strong').textContent=Math.ceil(left)+' с';$('.bar').style.width=Math.min(100,left*100/seconds)+'%'
 if(Math.ceil(left)!==last){last=Math.ceil(left);sound.play('heartbeat')}}
 timer=setInterval(tick,80);tick();$('.urgent').scrollIntoView({block:'nearest'})
 }
}
function pick(j){
 let s=scenes[g.id],c=s.choices?.[j];if(question()||!c||!allowed(c)||g.dead||s.task&&!g.done||timer&&Date.now()>=deadline)return
 if(g.hp+(c.hp||0)<=0){g.dead=true;save();render();return}
 g.steps++;g.flags.push(...c.add||[]);g.hp=Math.min(100,g.hp+(c.hp||0));g.danger=Math.max(0,Math.min(100,g.danger+(c.danger||0)))
 g.result=c.result||'';if(c.clue&&!g.found.includes(c.clue)){g.found.push(c.clue);sound.play('evidence');g.result+='　＋ '+clues[c.clue].title}
 if(c.reply){chat(true,c.reply,true);link.send({type:'chat',text:c.reply})}
 g.id=c.to;enter()
}
function chat(mine,text,script=false){
 messages.push({mine,text});messages=messages.slice(-80);if(playing&&!role){g.messages=messages;save()}
 if(!mine){sound.play('sms');if(!script&&!$('.log'))notify('Новое сообщение • '+text.slice(0,48))}
 update()
}
function update(){
 document.querySelectorAll('#status').forEach(el=>el.textContent=status)
 if($('#voice'))$('#voice').textContent=({active:'Завершить разговор',waiting:'Отменить вызов',requested:'Принять звонок'})[voice]||'Позвонить'
 if($('#remote')&&remote){let s=scenes[remote];$('#remote').textContent=time(s)+' · '+s.location+' · '+s.title+' — '+(s.objective||s.ending?.summary||'')}
 let box=$('.log');if(!box)return;box.innerHTML='';for(let m of messages){let b=document.createElement('div');b.className='bubble'+(m.mine?' mine':'');b.textContent=m.text;box.append(b)}box.scrollTop=box.scrollHeight
}
function phone(){
 modal(role==='host'?'Выживший':watch?'Эксперт':'Маяк',(role?'<small id="status"></small><button class="row" data-a="call">'+i('Phone',17)+'<span id="voice"></span></button>':'<small>Одиночная игра · сюжетные сообщения</small>')+'<div class="log"></div>'+(role?'<form><input required maxlength="350" autocomplete="off" placeholder="Сообщение…">'+tool('send','Send','Отправить')+'</form>':'<small>Ответы отправляются при выборе реплик в истории.</small>'))
 update()
}
function duo(code=''){
 modal('Игра вдвоём','<p>Ты — Маяк на крыше. Создай комнату и отправь ссылку выжившему. Следи за его выбором и подсказывай по телефону. Для связи используются зашифрованные сообщения через публичные серверы HiveMQ и EMQX. Ссылку и код передавай только напарнику.</p><div class="stack">'+btn('host','Создать комнату','Radio','action primary')+'<p>Если тебя пригласили, введи код и отправляйся к Маяку.</p><input id="code" maxlength="200" placeholder="Код комнаты">'+btn('join','Войти за выжившего')+'<small id="status"></small></div>');$('#code').value=code
}
function host(saved){
 role='host';let code=link.host(saved);sessionStorage.mlHost=code;$('#bg').style.backgroundImage='url(art/roof.webp)';document.body.className='game'
 main.innerHTML='<header><div class="brand">'+i('Radio')+' Маяк</div>'+btn('menu','Выйти')+'</header><section class="story"><div class="tag">Код комнаты</div><h1 class="roomCode">'+code+'</h1><p id="status"></p><div class="stack">'+btn('copy','Скопировать приглашение')+'<p id="remote">Жди выжившего на крыше речного вокзала. Держи связь, пока он пробирается по городу.</p>'+btn('phone','Открыть телефон','Smartphone','action primary')+btn('boost','Отвлечь заражённых • +5 здоровья','Radio')+'<small>Один раз за сцену. При срочном выборе даёт ещё 5 секунд. Держи вкладку открытой. Нажми на совет, чтобы подсветить вариант у напарника.</small><section class="stack" id="advice"></section></div></section><footer>Речной вокзал · Крыша</footer>';update()
}
let boosted=''
async function act(a){
 if(a==='audio'){audio=!audio;store('sound',audio);if(!audio)sound.disable();$('[data-a=audio]').outerHTML=soundBtn()}
 if(audio&&!sound.enabled&&navigator.userActivation?.hasBeenActive!==false)sound.enable()
 sound.play('tap')
 if(a.startsWith('proof')){
 const q=question();if(!q)return
 ;(g.answers??=[]).push(q.options[Number(a.slice(5))])

 save();render();return
 }
 if(a.startsWith('pick'))return pick(+a.slice(4))
 switch(a){
 case 'unknown':finishCheck('');break
 case 'close':if(role==='guest'&&!playing){role='';link.close();history.replaceState(null,'',location.pathname)}close();break
 case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Полный экран недоступен в этом браузере')}break
 case 'menu':delete sessionStorage.mlHost;history.replaceState(null,'',watch?'?watch=1':location.pathname);menu();break
 case 'start':if(!read('solo',null)||confirm('Заменить текущее прохождение? Открытые финалы сохранятся.'))begin();break
 case 'resume':begin(read('solo',null));break
 case 'retry':g.dead=false;g.hp=Math.max(30,g.hp);save();render();break
 case 'pause':modal(timer?'Отсчёт идёт':'Игра сохранена','<div class="stack">'+btn('close','Продолжить')+btn('settings','Настройки')+btn('menu','В главное меню')+'</div>');break
 case 'settings':modal('Настройки','<p>В режиме выживания у тебя от 14 до 20 секунд на срочное решение. В сюжетном режиме таймер отключён и задания можно пропускать.</p>'+btn('mode',assist?'Включить режим выживания':'Включить сюжетный режим'));break
 case 'mode':assist=!assist;store('assist',assist);close();if(playing)render();notify(assist?'Сюжетный режим':'Режим выживания');break
 case 'watch':location.href='?watch=1';break
 case 'original':location.href='?v=3';break
 case 'help':if(watch){modal('Ночная вахта','<p>Ты — Маяк. Помоги эксперту добраться до крыши, найди детей и раскрой подлог. Сверяй показания с уликами, настраивай рацию и отвечай на сообщения выбором реплик.</p><p>Красная шкала означает, что промедление грозит гибелью. В настройках можно отключить таймер. У этой истории отдельное сохранение.</p>');break}modal('Как играть','<p>Ты судмедэксперт. Найди подлог в списке погибших и доберись до близкого человека на крыше вокзала к 03:00.</p><p>Осматривай снимки, проверяй показания и собирай улики. Капитан попросит выбрать три доказательства из папки и назвать точное время. Для спасения всех подтверди подлог, заранее посади хор на катер и вызови паром для взрослых. Часы идут по сюжету.</p><p>Красная шкала означает смертельную опасность. Выбери действие до конца отсчёта. Телефон и меню не останавливают таймер. Промахи в погонях отнимают здоровье.</p><p>В одиночку отвечай репликами из сюжета. Вдвоём можно переписываться и звонить через телефон. Для разговора оба игрока должны разрешить микрофон.</p>');break
 case 'archive':modal('Финалы · '+ends.length+' / '+total,Object.entries(scenes).filter(([,s])=>s.ending).map(([k,s])=>'<p>'+s.ending.id+'　'+(ends.includes(k)?s.title+'<small>'+s.ending.summary+'</small>':'Не открыт')+'</p>').join(''));break
 case 'case':modal('Улики · '+g.found.length+' / '+Object.keys(clues).length,g.found.map(k=>'<details open><summary>'+clues[k].title+'</summary><p>'+clues[k].text+'</p></details>').join('')||'Папка пока пуста. Осмотри место происшествия.');break
 case 'task':modal('','<div id="task"></div>','taskWindow');cleanup=mountTask($('#task'),{id:g.id,task:scenes[g.id].task,sound,assist,boost:g.boost,onMiss:()=>{g.hp=Math.max(1,g.hp-4);save();return g.hp},onWin:()=>{close();g.done=true;save();render()}});break
 case 'duo':duo();break
 case 'host':close();boosted='';host();break
 case 'join':role='guest';if(!link.join($('#code').value.split('room=').pop().split('&')[0]))$('#status').textContent='Вставь код из 24 символов или ссылку приглашения';break
 case 'copy':{const url=location.origin+location.pathname+'?v=3#room='+link.code;try{await navigator.clipboard.writeText(url);notify('Ссылка скопирована')}catch{prompt('Приглашение',url)}break}
 case 'phone':phone();break
 case 'call':link.voice(!['active','waiting'].includes(voice));break
 case 'boost':if(!remote||!link.connected)return notify('Дождись подключения');if(boosted===remote)return notify('Уже помогли в этой сцене');boosted=remote;link.send({type:'boost',id:remote});notify('Сигнал отправлен');break
 }
}
document.onclick=e=>{let b=e.target.closest('[data-a]');if(b)act(b.dataset.a)}
function finishCheck(value){if(!question()?.stamp)return;g.stamp=value.replace(':','').padStart(4,'0');verdict(g,watch);save();render()}
document.onsubmit=e=>{e.preventDefault();if(e.target.id==='stamp')return finishCheck(e.target.elements.time.value);let input=e.target.querySelector('input'),t=input.value.trim();if(!t)return;if(!link.send({type:'chat',text:t}))return alert('Связь прервана. Попробуй ещё раз.');chat(true,t);input.value='';sound.play('send')}
menu()
const invited=new URLSearchParams(location.hash.slice(1)).get('room')||params.get('room')
if(invited){
 modal('Связь с Маяком','<p>Ты играешь за выжившего. Приглашение открыто. Оставь эту вкладку активной, пока устанавливается связь.</p><input type="hidden" id="code"><div class="stack"><p id="status"></p>'+btn('join','Повторить подключение')+'</div>')
 $('#code').value=invited;act('join')
}
else if(!watch&&sessionStorage.mlHost&&performance.getEntriesByType('navigation')[0]?.type==='reload')host(sessionStorage.mlHost)
