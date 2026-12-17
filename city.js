// Fictional municipal network. All controls operate only on the current match.
const zones=[
 ['morgue','Бюро СМЭ','Шлюз секционной','В коридоре гаснет свет. За матовым стеклом кто-то повторяет твои шаги. Ключ-карта не работает. На стене три указателя.',['Прачечная','Холодильник','Архив'],[
 ['Больничная связь','Включить вызов в дальнем крыле','Дежурный тон уводит заражённых к посту.','Пройти через санитарный шлюз'],
 ['Электрозамки','Изолировать соседнее крыло','Стальные перегородки отрезают преследователей.','Нырнуть под перегородку']]],
 ['city','Площадь Мира','Посадка в трамвай','Трамвай без водителя стоит посреди площади. На рельсах десятки силуэтов. В голове вагона горит табло «В парк».',['Аптека','Фонтан','Киоск'],[
 ['Билборд','Запустить ролик со звуком','Яркий экран оживает. Стая разворачивается на музыку.','Сесть в вагон у рекламного щита'],
 ['Трамвай № 6','Подать вагон к платформе','Вагон накрывает проход своим бортом.','Вскочить в переднюю дверь']]],
 ['tram','Кольцо','Ворота депо','Вагон встал на стрелке. По крыше кто-то ползёт. Ручки дверей утоплены, окна закрыты решёткой.',['Первый путь','Мойка','Ремонтный бокс'],[
 ['Диспетчерская','Перевести стрелку и дать ход','Колёса визжат. Вагон вкатывается под крышу депо.','Выйти прямо в депо'],
 ['Дрон Д-2','Увести стаю за прожектором','Квадрокоптер ведёт за собой тени. Линия к служебной калитке свободна.','Сойти у калитки']]],
 ['depot','Автопарк','До набережной','За депо целый квартал встал в пробке. Через несколько минут выход отрежут. Ты видишь мигающие огни проката.',['Рампа','Переулок','Сквер'],[
 ['Электрокар','Подать машину к шлагбауму','Машина выезжает с парковки. В багажнике есть аптечка.','Сесть за руль и взять аптечку'],
 ['Самокат','Снять блокировку проката','На стойке мигает зелёный огонь. По велодорожке можно срезать путь.','Уехать дворами']]],
 ['quay','Причал 3','Турникет вокзала','У воды просят о помощи сразу шесть человек. Все шестеро говорят одним голосом. До вокзала тянутся три дорожки.',['Пандус','Кассы','Галерея'],[
 ['Автомобиль','Включить сигнал на стоянке','Из-за касс сбегаются заражённые. На секунду становится видно чистый проход.','Пробежать вдоль машин'],
 ['Билборд','Вывести световую полосу','Реклама гаснет. Холодная полоса света отделяет толпу от прохода.','Идти по световой полосе']]],
 ['station','Старый зал','Пожарная лестница','Из шахты лифта зовут по имени. Ещё один голос с лестницы просит бежать наверх. На каком этаже настоящие люди?',['Сцена','Гардероб','Балкон'],[
 ['Лифт','Отправить пустую кабину вниз','Голоса уезжают вместе с кабиной. Осталось добраться до лестницы.','Подняться через служебный пролёт'],
 ['Дрон Д-2','Просветить лестницу тепловизором','На дисплее отделяются холодные фигуры. Дрон подсвечивает свободный пролёт.','Подняться за дроном']]],
 ['roof','Крыша','Последняя дверь','До антенны несколько шагов. Дождь бьёт в лицо. Кто-то подражает твоему дыханию с другой стороны люка.',['Мачта','Вентиляция','Радиорубка'],[
 ['Прожектор','Ослепить двойника','В белом свете видны два силуэта. Один закрывает глаза ладонью. Второй смотрит прямо в луч.','Пересечь настил'],
 ['Аварийные ставни','Отгородить шахту','Металлическая штора опускается за спиной. Ты слышишь настоящее дыхание в трубке.','Войти к Маяку']]]
]
const mint='#89f3cf'
const no=i=>String(i+1).padStart(2,'0')
const button=(id,label,cls='choice')=>'<button type="button" class="'+cls+'" data-a="duo-city-'+id+'">'+label+'</button>'
export const ask='Я на месте. Видишь меня? Куда идти?'
export function gate(j,code){
 const [art,location,title,desc,ways,systems]=zones[j]
 const at=k=>code.charCodeAt((j*3+k)%code.length)
 const lane=k=>(at(0)+j+k*(1+at(2)%2))%3
 const pin=i=>String(100+(at(1)*37+at(2)*13+i*173+j*227)%900)
 return {art,location,title,desc,ways,systems,lane,pin}
}
export function packet(a){
 if(!a||!Number.isSafeInteger(a.rev)||a.rev<1||![-1,0,1,2].includes(a.pos)||![-1,0,1].includes(a.mode)||![true,false].includes(a.open)||![true,false].includes(a.done)||!Number.isInteger(a.cost)||a.cost<0||a.cost>24)return null
 return {rev:a.rev,pos:a.pos,mode:a.mode,open:a.open,done:a.done,cost:a.cost}
}
export const blank=()=>({rev:0,pos:-1,mode:-1,open:false,done:false,cost:0})
function map(j,g,op,walker){
 const dest=op.mode<0?-1:g.lane(op.mode)
 return '<svg class="paths" viewBox="0 0 480 166" role="img" aria-label="Схема перемещения эксперта">'+g.ways.map((w,i)=>{
 const x=80+i*160,on=i===dest,now=walker.pos===i
 return '<path d="M240 142V108H'+x+'V47" stroke="'+(on?mint:'#718189')+'" stroke-width="'+(on?4:2)+'" fill="none"/><rect x="'+(x-66)+'" y="6" width="132" height="38" rx="3" fill="'+(on?'#154435':'#202b30')+'" stroke="'+(on?mint:'#66757b')+'"/><text x="'+x+'" y="30">'+w+'</text>'+
 (on?'<text x="'+x+'" y="66" style="fill:'+mint+'">'+(op.open?'ОТКРЫТО':'ЧИСТО')+'</text>':'<g class="hostile" transform="translate('+x+' 58)"><circle r="5"/><circle cx="12" cy="12" r="4"/><circle cx="-8" cy="18" r="3"/></g>')+
 (now?marker(x,90):'')
 }).join('')+(walker.pos===-1?marker(240,142):'')+'</svg>'
}
function marker(x,y){return '<g transform="translate('+x+' '+y+')"><circle r="13" fill="#58d2fc55"/><circle r="6" fill="#95ecff"/><text x="54" y="5">Эксперт</text></g>'}
export function cameras(j,cam,op,walker,code,read=false){
 const [art,name]=zones[cam],active=j===cam,g=gate(j,code)
 return '<div class="monitor"><div class="feed"><img alt="'+name+'" src="art/'+art+'.webp"><div class="rec">● CAM '+no(cam)+'　'+name+'</div>'+(active?person(walker):'')+'<div class="feedInfo">'+(active?(walker.done?'ЭКСПЕРТ · ПРОШЁЛ':walker.pos<0?'ЭКСПЕРТ · У ВХОДА':'ЭКСПЕРТ · '+g.ways[walker.pos]):'НЕТ МЕТКИ')+'</div></div><div class="cameraList">'+zones.map((z,i)=>button((read?'view':'cam')+i,no(i)+' '+z[1],'cam '+(cam===i?'focus ':'')+(j===i?'tracked':''))).join('')+'</div>'+(active?map(j,g,op,walker)+'<small>Голубая метка — Эксперт. Красные точки — заражённые.</small>':'<small>Эксперта нет в кадре. Выбери камеру с голубой меткой.</small>')+'</div>'
}
export function navigation({j,r,d,code}){
 const g=gate(j,code),op=r?d.me:d.them,walker=r?d.them:d.me
 const cam=d.cam??0,mode=op.mode,active=mode>=0,i=walker.pos,correct=active&&g.lane(mode)===i
 let text='',buttons='',aside='',title=g.title
 const tip=t=>'<div class="note">'+t+'</div>'
 if(r){
  title='Пульт Маяка'
  aside=cameras(j,cam,op,walker,code)
  text='<p>На крыше работает резервный сервер. Ты — инженер городской сети. Проведи Эксперта через узел «'+g.title+'».</p>'
  if(cam!==j)text+=tip('Найди напарника на городских камерах. Его метка голубая.')
  else if(!active){
   text+=tip('Выбери систему. Первая помогает сохранить здоровье, вторая даёт больше времени в погоне. После запуска сменить маршрут нельзя.')
   buttons=g.systems.map(([name,cmd],m)=>button('set'+m,'<span>'+name+'<small>'+cmd+'</small></span>')).join('')
  }else{
   const dest=g.lane(mode)
   text+=tip(g.systems[mode][2])+'<p>Свободно · <b>'+g.ways[dest]+'</b>. '+(correct?'Напарник у замка. Спроси три цифры на панели.':'Скажи напарнику, куда идти. Следи за голубой меткой.')+'</p>'
   buttons=button('guide','Передать направление')
   if(correct)buttons+='<form id="unlock"><input required inputmode="numeric" pattern="[0-9]{3}" maxlength="3" placeholder="Код двери" aria-label="Код двери"><button class="action primary">Открыть</button></form>'
  }
 }else{
  aside='<img class="snapshot" src="art/'+g.art+'.webp" alt="'+g.location+'">'
  text='<p>'+g.desc+'</p>'
  if(active)text+=tip(g.systems[mode][2])
  if(op.open){
   text+=tip('Щёлкнул замок. Маяк открыл проход.') 
   buttons=button('pass',g.systems[mode][3],'action primary')
  }else if(i>=0&&correct){
   text+=tip('Панель · '+g.ways[i]+'　<b>'+g.pin(i)+'</b><br>Назови код Маяку. Открыть дверь можно только с крыши.')
   buttons=button('pin','Отправить код замка','action primary')
  }else{
   text+=tip(!active?'Пути перекрыты. Попроси Маяка проверить камеры.':i>=0?'Заражённые! Ты отступаешь. Потеряно здоровья за переход · '+walker.cost:'Видимость плохая. Сверь путь с Маяком. Ошибка стоит 8 здоровья.')
   buttons=button('ask','Спросить «Куда идти?»','action primary')+(active?g.ways.map((x,k)=>button('move'+k,x)).join(''):'')
  }
 }
 return {title,art:r?'roof':g.art,aside,text,buttons}
}
export function operate(a,j,r,d,code,send,notify){
 const g=gate(j,code),me=d.me,peer=d.them,idx=Number(a.slice(-1))
 if(me.done)return
 if(r){
  if(/^cam[0-6]$/.test(a)){d.cam=idx;return true}
  if((d.cam??0)!==j)return
  if(/^set[01]$/.test(a)&&me.mode<0)me.mode=idx
  else if(me.mode>=0&&a==='guide')return send('Вижу тебя. Иди к указателю «'+g.ways[g.lane(me.mode)]+'». Там чисто.')
  else if(me.mode>=0&&a.startsWith('unlock')&&peer.pos===g.lane(me.mode)){
   if(a.slice(6)!==g.pin(peer.pos))return notify('Номер не совпал. Уточни код у Эксперта.')
   me.open=true
  }else return
 }else{
  if(a==='ask')return send(ask)
  if(peer.mode<0)return
  const dest=g.lane(peer.mode)
  if(/^move[0-2]$/.test(a)&&me.pos!==dest){
   me.pos=idx;if(idx!==dest)me.cost=Math.min(24,me.cost+8)
  }else if(me.pos===dest&&a==='pin')return send('Стою у двери «'+g.ways[dest]+'». На панели '+g.pin(dest)+'. Открой!')
  else if(peer.open&&a==='pass'){
   // Unlock already verified the lane and PIN. A restored local position may be stale.
   me.pos=dest
   me.done=true
  }
  else return
 }
 me.rev++;return true
}

// Surveillance overlay. The track is driven by actual remote movement events.
function person(walker){

 const x=[20,51,78,38][walker.pos<0?3:walker.pos]
 return '<div class="subject" style="left:'+x+'%;height:'+(walker.done?31:walker.pos<0?60:43)+'%"><svg viewBox="0 0 64 135" aria-label="Эксперт в кадре"><ellipse cx="32" cy="130" rx="31" ry="4" fill="#0009"/><g stroke="#737e80" stroke-width=".9" fill="#0c1213"><path d="M22 28L21 23Q17 20 19 14Q16 3 26 2Q43 -2 43 12L41 21 38 26 48 30 55 42 57 59 62 73 58 82 53 79 48 61 46 50 44 68 48 80 46 99 50 122 56 127 55 131 42 131 38 122 34 100 30 83 26 101 20 121 20 128 5 129 7 125 11 119 14 95 14 80 17 64 14 48 11 69 7 81 2 80 1 71 4 54 6 36 11 31Z"/><path d="M10 31L21 23 38 22 48 29 38 41 22 43Z" fill="#1e2526"/><path d="M13 44Q14 34 27 33L37 34 43 41 43 65 38 70 15 69Z" fill="#202729"/><path d="M16 50L39 49M18 57L39 56M24 33V43M38 40L42 15" fill="none"/></g><path d="M15 47L39 46" stroke="#bccbc8" stroke-width="2"/></svg></div>'
}
