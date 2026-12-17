import {thumb} from './tracking.js?v=13'
import {pairGame} from './pair.js?v=18'
import {lead,reward,special, masks} from './leads.js?v=5'
let pair
function startPair(){
 if(pair)return pair.push()
 close();playing=true
 pair=pairGame({r:role==='host'?1:0,link,main,sound,btn,tool,soundBtn,modal,close,notify,chat,assist})
}
import {review,verdict} from './verdict.js'
import * as original from './story.js?v=4'
import * as night from './watch.js?v=3'
const params=new URLSearchParams(location.search), watch=params.has('watch')&&!params.has('room')&&!location.hash.includes('room=')
const {scenes,clues}=watch?night:original,total=watch?5:10
if(watch)document.title='Ночная вахта · Мёртвая линия'
import {icon as i} from './icons.js?v=13'
import {Soundscape} from './audio.js?v=13'
import {createLink} from './online.js?v=3'
import {mountTask} from './tasks.js?v=4'
const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),sound=new Soundscape()
const read=(k,d)=>JSON.parse(localStorage.getItem((watch?'ml-watch-':'ml-')+k)||'null')??d,store=(k,v)=>localStorage.setItem((watch?'ml-watch-':'ml-')+k,JSON.stringify(v))
let g,role='',status='',voice='off',timer,cleanup,nt,playing=false,assist=read('assist',false),audio=read('sound',true),messages=[],remote='',ends=read('ends',[]),deadline=0
const link=createLink({onStatus(s,d){status=d;update();if(s==='connected')startPair()},onMessage(p){
 if(p?.type==='chat'&&typeof p.text==='string')chat(false,p.text.slice(0,350))
 if(['bodycam','lure','walk','pair5','shot','receipt'].includes(p?.type))pair?.receive(p)
},onVoice(s,d){voice=s;update();if(s==='requested'){sound.play('sms');if(!dlg.open)phone()}if(s==='error')alert(d)}})
const btn=(a,t,k='',cls='action')=>'<button class="'+cls+'" data-a="'+a+'" title="'+t+'">'+(k?i(k):'')+'<span>'+t+'</span></button>'
const tool=(a,k,t)=>'<button class="tool" data-a="'+a+'" title="'+t+'" aria-label="'+t+'">'+i(k)+'</button>'
const soundBtn=()=>tool('audio',audio?'Volume2':'VolumeX',audio?'Выключить звук':'Включить звук')
function notify(t){$('#notice').textContent=t;clearTimeout(nt);nt=setTimeout(()=>$('#notice').textContent='',3500)}
function close(){pair?.cancel();cleanup?.();cleanup=null;dlg.close();dlg.innerHTML='';dlg.className=''}
function modal(t,html,cls=''){close();dlg.className=cls;dlg.innerHTML='<div class="close">'+tool('close','X','Закрыть')+'</div>'+(t?'<h2>'+t+'</h2>':'')+html;dlg.showModal()}
dlg.oncancel=e=>{e.preventDefault();act('close')}
function menu(){pair?.stop();pair=null;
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
function enter(){g.done=false;g.boost=false;g.mask=0;g.draft=0;g.inquiry=false;let s=scenes[g.id];const cue={foyer:'sobs',store:'mimic',wrong:'mimic'}[g.id]
 if(cue)sound.play(cue)
 if(s.sms)chat(false,s.sms,true);if(s.ending){ends=[...new Set([...ends,g.id])];store('ends',ends);sound.play('ending')}save();render()}
const time=s=>s.minute>=30?'03:00':'02:'+String(30+s.minute)
const has=f=>g.flags.includes(f)
function noteLead(){return '<div class="note">'+scenes[g.id].task.targets.filter((_,i)=>g.mask&(1<<i)).join(' + ')+(masks.indexOf(g.mask)>2?' · −10 здоровья':'')+'</div>'}
function trace(c){
 if(!g.mask)return true
 const j=scenes[g.id].choices.indexOf(c)
 if(g.id==='body'&&!watch)return g.mask&[1,4,2][j]
 if(g.id==='foyer')return watch?g.mask&[2,1,4][j]:j===3||g.mask&(1<<j)
 if(g.id==='film')return j!==1||g.mask&4
 return true
}
const allowed=c=>trace(c)&&(c.need||[]).every(has)&&!(c.exclude||[]).some(has)
const threats={breach:'Мертвец успевает протиснуться в проём.',choir:'Створки заклинило. В проходе тебя настигает заражённый.',roofcall:'Дверь срывается с петель. Последнее, что ты слышишь, — собственный крик.',locker:'Стекло разлетается. Врач успевает схватить тебя за горло.',boarding:'Двери захлопываются. На платформе тебя окружают мёртвые.',escape:'Между вагонами тебя прижимают к стене.',crossing:'Мокрые руки утаскивают тебя под сходню.',beacon:'Настил ломается под ногами. Связь обрывается.',lift:'Створки расходятся, и на тебя падает целая толпа.'}
function render(){
 clearInterval(timer);timer=null;sync();let s=scenes[g.id],e=s.ending,pending=s.task&&!g.done,urgent=!assist&&threats[g.id]&&!pending&&!g.dead
 document.body.className='game';$('#bg').style.backgroundImage='url(art/'+s.art+'.webp)';sound.scene(urgent?'chase':e?'ending':s.art,g.danger)
 let options=e?'<p>'+e.summary+'</p><div class="note">Улики · '+g.found.length+' / '+Object.keys(clues).length+'<br>'+(g.reviewed?'Проверка капитана · '+review(g,watch).filter((x,n)=>x.valid.includes(g.answers[n])).length+' / 3 · '+(g.stamp===(watch?'0212':'0206')?'время верно':'время не подтверждено'):'Проверка капитана не пройдена')+(!watch?'<br>Посадка хора заранее · '+(has('boarded')?'да':'нет')+'<br>Паром вызван · '+(has('all')?'да':'нет'):'')+'</div>'+btn('archive','Финалы • '+ends.length+' / '+total,'FolderOpen')+btn('menu','В главное меню'):pending?btn('task',s.task.title,s.task.type==='search'?'ScanLine':s.task.type==='rush'?'Activity':'Radio','action primary'):s.choices.map((c,j)=>allowed(c)?'<button data-a="pick'+j+'" class="choice"><b>0'+(j+1)+'</b><span>'+c.label+(c.hint?'<small>'+c.hint+'</small>':'')+'</span></button>':'').join('')
 const q=question()
 if(q?.stamp)options='<form id="stamp"><input name="time" aria-label="Время" required maxlength="5" inputmode="numeric" placeholder="ЧЧ:ММ" pattern="[0-2]?[0-9]:?[0-5][0-9]"><button type="submit" class="action primary">Передать</button></form>'+btn('unknown','Не знаю времени')
 else if(q)options=q.options.map((k,j)=>btn('proof'+j,k==='none'?'Нет подтверждения':clues[k].title,'','choice')).join('')
 const l=g.mask&&lead(g.id,g.mask)
 if(l&&!g.inquiry)options=[0,1].map(n=>btn('lead'+n,l[2+n],'','choice')).join('')
 if(l&&!g.inquiry&&masks.indexOf(g.mask)>2)options+=btn('lead2',special(g.id,g.mask)[0],'','choice rare')
 if(g.dead)options=btn('retry','Повторить с последнего решения','Play','action primary')
 const info=l&&!g.inquiry?'<p>'+l[1]+'</p>'+noteLead():q?'<div class="note">Проверка улик · '+((g.answers?.length||0)+1)+' / 4</div><p>'+q.question+'</p><small>Проверь папку «Улики». Капитан примет только один ответ. Ошибку исправить нельзя.</small>':g.dead?'<p>'+(threats[g.id]||'Ты теряешь сознание. Наступает тишина.')+'</p>':(g.result?'<div class="note">'+g.result+'</div>':'')+'<p>'+s.text+'</p>'+(s.sms?'<button class="sms" data-a="phone"><strong>'+(watch?'Эксперт':'Маяк')+' · '+time(s)+'</strong><br>'+s.sms+'</button>':'')+(s.task?.details&&g.done?'<details><summary>Протокол осмотра</summary>'+s.task.details.filter((_,i)=>!g.mask||(g.mask&(1<<i))).map(t=>'<p>'+t+'</p>').join('')+'</details>':'')
 main.innerHTML='<header><div class="row hp">'+i('HeartPulse')+g.hp+'　'+time(s)+'</div><nav>'+btn('case','Улики · '+g.found.length,'FolderOpen','tool')+btn('phone','Телефон','Smartphone','tool')+soundBtn()+tool('pause','Menu','Пауза')+'</nav></header><section class="story"><div class="tag">'+(e?'Финал '+e.id+' / '+total:'Глава 0'+s.chapter+' · '+s.location)+'</div><h1>'+(g.dead?'Сигнал потерян':q?'Запрос капитана':l&&!g.inquiry?l[0]:s.title)+'</h1>'+info+'<div class="stack '+(urgent?'urgent':'')+'">'+(urgent?'<div><div class="row tag">Решай сейчас <strong></strong></div><div class="bar"></div></div>':'')+options+'</div></section><footer>'+(s.objective||'Дело № 017')+'</footer>'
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
 g.result=c.result||'';if(c.clue&&!g.found.includes(c.clue)){g.found.push(c.clue);sound.play(c.label.startsWith('Сфотографировать')?'shutter':'evidence');g.result+='　＋ '+clues[c.clue].title}
 if(c.reply){chat(true,c.reply,true);link.send({type:'chat',text:c.reply})}
 g.id=c.to;enter()
}
function chat(mine,text,script=false,photo=null){
 messages.push({mine,text,photo});messages=messages.slice(-80);if(playing&&!role){g.messages=messages;save()}
 if(!mine){pair?.message(text);sound.play('sms');if(!script&&!$('.log'))notify('Новое сообщение • '+text.slice(0,48))}
 update()
}
function callUI(){
 const label=({active:'Завершить разговор',waiting:'Отменить вызов',requested:'Принять звонок'})[voice]||'Позвонить'
 for(const el of document.querySelectorAll('.voiceAction')){
  el.title=label;el.setAttribute('aria-label',label);el.dataset.voice=voice
  el.querySelector('span').textContent=label
 }
 const decline=$('[data-a=decline]');if(decline)decline.hidden=voice!=='requested'
 if($('#voice'))$('#voice').textContent=label
}
document.addEventListener('voice-ui',callUI)
function update(){
 pair?.refresh();callUI()
 document.querySelectorAll('#status').forEach(el=>el.textContent=status)
 if($('#voice'))$('#voice').textContent=({active:'Завершить разговор',waiting:'Отменить вызов',requested:'Принять звонок'})[voice]||'Позвонить'
 if($('#remote')&&remote){let s=scenes[remote];$('#remote').textContent=time(s)+' · '+s.location+' · '+s.title+' — '+(s.objective||s.ending?.summary||'')}
 let box=$('.log');if(!box)return;box.innerHTML='';for(let m of messages){let b=document.createElement('div');b.className='bubble'+(m.mine?' mine':'');b.textContent=m.text;if(m.photo&&role)b.insertAdjacentHTML('beforeend',thumb(m.photo,link.code));box.append(b)}box.scrollTop=box.scrollHeight
}
const prompts={guest:['Куда идти?','Видишь меня на камере?','Открой дверь, я на месте.','За мной идут. Отвлеки их!'],host:['Стой, впереди заражённые.','Назови код с панели.','Вижу тебя. Проход чист.','Беги, я их отвлеку!']}
function phone(){
 modal(role==='host'?'Эксперт':watch?'Эксперт':'Маяк',(role?'<small id="status"></small><button class="row" data-a="call">'+i('Phone',17)+'<span id="voice"></span></button><button data-a="decline" hidden>Отклонить</button>':'<small>Одиночная игра · сюжетные сообщения</small>')+'<div class="log"></div>'+(role?'<div class="prompts">'+(role==='guest'?btn('duo-shoot','Снять фото','Camera','choice'):btn('duo-map','Открыть карту','Map','choice'))+prompts[role].map((x,i)=>btn('prompt'+i,x,'','choice')).join('')+'</div>':'')+(role?'<form><input required maxlength="350" autocomplete="off" placeholder="Сообщение…">'+tool('send','Send','Отправить')+'</form>':'<small>Ответы отправляются при выборе реплик в истории.</small>'))
 update()
}
function duo(code=''){
 modal('Игра вдвоём','<p>«Тринадцатый голос» · Дело 018. Ты — Маяк, инженер городской сети на крыше вокзала. Пригласи выжившего Эксперта. Находи его по камерам, управляй транспортом и открывай двери по коду с его панели. Кнопка с трубкой работает во время игры. Для связи используются зашифрованные сообщения через публичные серверы HiveMQ и EMQX. Ссылку и код передавай только напарнику.</p><div class="stack">'+btn('host','Создать комнату','Radio','action primary')+'<p>Если тебя пригласили, введи код и отправляйся к Маяку.</p><input id="code" maxlength="200" placeholder="Код комнаты">'+btn('join','Войти за Эксперта')+'<small id="status"></small></div>');$('#code').value=code
}
function host(saved){
 role='host';let code=link.host(saved);sessionStorage.mlHost=code;$('#bg').style.backgroundImage='url(art/roof.webp)';document.body.className='game'
 main.innerHTML='<header><div class="brand">'+i('Radio')+' Маяк</div>'+btn('menu','Выйти')+'</header><section class="story"><div class="tag">Код комнаты</div><h1 class="roomCode">'+code+'</h1><p id="status"></p><div class="stack">'+btn('copy','Скопировать приглашение')+'<p>Тринадцатый голос · Дело 018</p><p>Твой пост на крыше. Камеры, транспорт и замки под твоим управлением. Без тебя Эксперт не выйдет из бюро. Как только он откроет приглашение, начнутся обе истории.</p></div></section><footer>Речной вокзал · Крыша</footer>';update()
}

async function act(a){
 if(a==='audio'){audio=!audio;store('sound',audio);if(!audio)sound.disable();$('[data-a=audio]').outerHTML=soundBtn()}
 if(audio&&!sound.enabled&&navigator.userActivation?.hasBeenActive!==false)sound.enable()
 sound.play('tap')
 if(role&&a.startsWith('prompt')){
 const text=prompts[role][Number(a.slice(6))]
 if(!link.send({type:'chat',text}))return alert('Связь потеряна. Повтори сообщение после подключения.')
 chat(true,text);sound.play('send');return
 }
 if(a==='duo-reply')return phone()
 if(a.startsWith('duo-'))return pair?.act(a.slice(4))
 if(a.startsWith('lead')){
 const c=Number(a.slice(-1)),l=lead(g.id,g.mask),k=reward(g.id,g.mask,c)
 g.inquiry=true;g.result=(c===2?special(g.id,g.mask)[2]:l[c+2])+' · '
 if(c===2){
 const perk=special(g.id,g.mask)[1][1]
 if(perk==='p')g.flags.push('backup')
 if(perk==='w')g.flags.push(g.id==='film'?'witness':'kind')
 if(perk==='r'){g.danger=Math.max(0,g.danger-10);g.flags.push('inside')}
 }
 if(k==='r'){g.danger=Math.max(0,g.danger-20);g.flags.push('inside');g.result+='Обход открыт, опасность снизилась.'}
 if(k==='w'){g.hp=Math.min(100,g.hp+8);g.flags.push(g.id==='film'?'witness':g.id==='body'&&g.mask===3?'teacher':'kind');g.result+='Свидетель помогает тебе. +8 здоровья.'}
 if(k==='p'){const extra=g.id==='body'?(g.mask&2?'badge':g.mask&1?'band':'stub'):g.id==='film'&&g.mask&4?'photo':null
 if(extra&&!g.found.includes(extra)){g.found.push(extra);g.flags.push(extra);g.result+=clues[extra].title}else{g.flags.push('backup');g.result+='Копия сохранена на крыше.'}}
 save();render();return
 }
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
 case 'original':location.href='?v=18';break
 case 'help':if(watch){modal('Ночная вахта','<p>Ты — Маяк. Помоги эксперту добраться до крыши, найди детей и раскрой подлог. Сверяй показания с уликами, настраивай рацию и отвечай на сообщения выбором реплик.</p><p>Красная шкала означает, что промедление грозит гибелью. В настройках можно отключить таймер. У этой истории отдельное сохранение.</p>');break}modal('Как играть','<p>Ты судмедэксперт. Найди подлог в списке погибших и доберись до близкого человека на крыше вокзала к 03:00.</p><p>Осматривай снимки, проверяй показания и собирай улики. Капитан попросит выбрать три доказательства из папки и назвать точное время. Для спасения всех подтверди подлог, заранее посади хор на катер и вызови паром для взрослых. Часы идут по сюжету.</p><p>Красная шкала означает смертельную опасность. Выбери действие до конца отсчёта. Телефон и меню не останавливают таймер. Промахи в погонях отнимают здоровье.</p><p>В одиночку отвечай репликами из сюжета. Вдвоём вы расследуете отдельное дело. Каждый выбирает следы, меняет маршрут напарника и расшифровывает его сигнал. Для связи открой телефон. Для разговора оба игрока должны разрешить микрофон.</p>');break
 case 'archive':modal('Финалы · '+ends.length+' / '+total,(watch?'':'<h3>Дело 018 · Вдвоём</h3>'+(JSON.parse(localStorage['ml-pair-ends']||'[]').map(t=>'<p>'+t.replace(/[<>]/g,'')+'</p>').join('')||'<small>Совместных финалов пока нет.</small>')+'<h3>Дело 017 · Соло</h3>')+Object.entries(scenes).filter(([,s])=>s.ending).map(([k,s])=>'<p>'+s.ending.id+'　'+(ends.includes(k)?s.title+'<small>'+s.ending.summary+'</small>':'Не открыт')+'</p>').join(''));break
 case 'case':modal('Улики · '+g.found.length+' / '+Object.keys(clues).length,g.found.map(k=>'<details open><summary>'+clues[k].title+'</summary><p>'+clues[k].text+'</p></details>').join('')||'Папка пока пуста. Осмотри место происшествия.');break
 case 'task':modal('','<div id="task"></div>','taskWindow');cleanup=mountTask($('#task'),{id:g.id,task:scenes[g.id].task,selected:g.draft||0,onSelect:m=>{g.draft=m;save()},sound,assist,boost:g.boost,onMiss:()=>{g.hp=Math.max(1,g.hp-4);save();return g.hp},onWin:mask=>{close();g.mask=mask||0;if(masks.indexOf(g.mask)>2)g.hp=Math.max(1,g.hp-10);g.done=true;save();render()}});break
 case 'duo':duo();break
 case 'host':close();host();break
 case 'join':role='guest';if(!link.join($('#code').value.split('room=').pop().split('&')[0]))$('#status').textContent='Вставь код из 24 символов или ссылку приглашения';break
 case 'copy':{const url=location.origin+location.pathname+'?v=18#room='+link.code;try{await navigator.clipboard.writeText(url);notify('Ссылка скопирована')}catch{prompt('Приглашение',url)}break}
 case 'phone':phone();break
 case 'call':{const enable=!['active','waiting'].includes(voice);link.voice(enable);if(enable&&dlg.open&&$('#voice'))close();break}
 case 'decline':link.voice(false);break
 }
}
document.onclick=e=>{let b=e.target.closest('[data-a]');if(b)act(b.dataset.a)}
function finishCheck(value){if(!question()?.stamp)return;g.stamp=value.replace(':','').padStart(4,'0');verdict(g,watch);save();render()}
document.onsubmit=e=>{e.preventDefault();if(e.target.id==='stamp')return finishCheck(e.target.elements.time.value);let input=e.target.querySelector('input'),t=input.value.trim();if(!t)return;if(!link.send({type:'chat',text:t}))return alert('Связь прервана. Попробуй ещё раз.');chat(true,t);input.value='';sound.play('send')}
menu()
const invited=new URLSearchParams(location.hash.slice(1)).get('room')||params.get('room')
if(invited){
 modal('Связь с Маяком','<p>Ты — выживший Эксперт. Звони Маяку, спрашивай дорогу и сообщай коды дверей. Оставь эту вкладку активной, пока устанавливается связь.</p><input type="hidden" id="code"><div class="stack"><p id="status"></p>'+btn('join','Повторить подключение')+'</div>')
 $('#code').value=invited;act('join')
}
else if(!watch&&sessionStorage.mlHost&&performance.getEntriesByType('navigation')[0]?.type==='reload')host(sessionStorage.mlHost)
