import {gate} from './city.js'
import {times} from './signal.js?v=5'

const points=[[79,311],[175,234],[174,108],[335,111],[400,234],[553,232],[592,97]]
const stops=points.map((_,j)=>gate(j,'ABCDEFGHIJKLMNOPQRSTUVWX').location)
const ink='#84e7ff'
const $=s=>document.querySelector(s)
const escape=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const posOf=(j,v)=>[points[j][0]+([-28,0,28][v.pos]||0),points[j][1]+(v.done?-18:v.pos<0?15:0)]
const here=(j,v)=>stops[j]+' · '+(v.done?'за шлюзом':v.pos<0?'вход':gate(j,'ABCDEFGHIJKLMNOPQRSTUVWX').ways[v.pos])
const svgbtn=(a,t)=>'<button data-a="duo-'+a+'" class="choice">'+t+'</button>'
function streets(){
 let out=''
 for(let i=0;i<14;i++)for(let k=0;k<9;k++){
  const x=i*56-50,y=k*48-40,n=(i*17+k*5)%4
  out+='<g transform="translate('+x+' '+y+')"><rect width="50" height="42" rx="3" fill="#192b34"/><path d="M5 5h39v'+(8+3*n)+'H12v15H5z M19 29h25v8H19z" fill="#233943"/></g>'
 }
 return out
}
const base='<rect width="680" height="385" fill="#0d1b23"/><g transform="rotate(-8 340 190)">'+streets()+'</g><g stroke="#36505c" fill="none" stroke-width="5"><path d="M-40 316L330 271 681 55M18 28L173 234 670 330M340 -20L370 139 300 400M86 383L62 159 635 80M-4 216L673 126"/><circle cx="175" cy="234" r="44"/><circle cx="335" cy="111" r="36"/></g><path d="M389 -20Q544 126 470 227T515 412" stroke="#396779" stroke-width="57" fill="none"/><path d="M389 -20Q544 126 470 227T515 412" stroke="#0a303f" stroke-width="51" fill="none"/><path d="M412 233h108M417 90h95M396 341h142" stroke="#526571" stroke-width="12"/><g fill="#73929b" font-size="12" letter-spacing="3"><text x="32" y="46">СЕВЕРНЫЙ</text><text x="227" y="323">ПРОМЗОНА</text><text x="531" y="324">ПОРТ</text><text transform="translate(472,174) rotate(-83)">РЕКА</text></g><path d="M30 92l8 -24 8 24 -8 -6z" fill="#9bb7ba"/><text x="32" y="63" fill="#cbdde1">С</text>'
export function mapView(j,v,online,album){
 const [x,y]=posOf(j,v),c=online?ink:'#f3b86a'
 const line=points.map(p=>p.join(',')).join(' ')
 return '<div class="cityHead"><b>'+here(j,v)+'</b><small>'+(online?'В сети · '+times[j]:'Связь потеряна · последняя позиция')+'</small></div><svg class="district" viewBox="0 0 680 385" aria-label="Маршрут эксперта">'+base+
 '<polyline points="'+line+'" stroke="#b3c9c7" fill="none" stroke-width="2" stroke-dasharray="6 6"/><polyline points="'+points.slice(0,j+1).join(' ')+'" fill="none" stroke="#5ac6d8" stroke-width="4"/>'+
 points.map(([a,b],k)=>'<g class="sitePin" role="button" tabindex="0" data-a="duo-locate'+k+'" aria-label="Камера '+stops[k]+'" transform="translate('+a+' '+b+')"><circle r="10" stroke="'+(k===6?'#ff544d':k<=j?ink:'#889ea5')+'" fill="#07181f" stroke-width="3"/><rect x="-60" y="30" width="120" height="29" rx="4" fill="#071216" stroke="'+(k===j?c:'#40545c')+'"/><text y="50" text-anchor="middle" fill="'+(k===j?c:'#dfefef')+'" font-size="16">'+stops[k]+'</text></g>').join('')+
 '<g pointer-events="none" transform="translate('+x+' '+y+')"><circle class="beacon" r="21" fill="'+c+'" opacity=".22"/><circle r="9" stroke="#fff" stroke-width="2" fill="'+c+'"/></g></svg><div id="floorMap"></div><small>Голубая точка — Эксперт. Красное кольцо — Маяк. Нажми на район, чтобы проверить камеру.</small><div class="mapActions">'+svgbtn('locate'+j,'Камера у Эксперта')+svgbtn('requestPhoto','Запросить фото')+'</div>'+strip(album)
}
export function liveBar(j,v,online,album){
 return '<button class="trackBar" data-a="duo-map"><span>'+(online?'● В сети':'Нет связи')+'</span><b>'+here(j,v)+'</b><i>'+points.map((_,k)=>'<u class="'+(k===j?'now':k<j?'past':'')+'"></u>').join('')+'</i></button>'+(album.length?svgbtn('pic-'+album.at(-1).id,'Фото · '+album.length):'')
}
const formats=['morgue','city','tram','depot','quay','station','roof','body','film','tracks']
const finite=(num,min,max)=>typeof num==='number'&&Number.isFinite(num)&&num>=min&&num<=max
export function validPhoto(p){
 return p&&(p.jpeg===undefined||(typeof p.jpeg==='string'&&p.jpeg.length<=51000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(p.jpeg)&&finite(p.ratio,.15,6)))&&typeof p.id==='string'&&/^[a-f0-9]{24}$/.test(p.id)&&formats.includes(p.art)&&Number.isInteger(p.j)&&finite(p.j,0,6)&&[-1,0,1,2].includes(p.pos)&&typeof p.done==='boolean'&&typeof p.unlocked==='boolean'&&[1,1.5,2,3].includes(p.z)&&finite(p.x,0,1)&&finite(p.y,0,1)&&typeof p.mark==='boolean'&&typeof p.caption==='string'&&p.caption.length<=140
}
const meta=p=>(p.jpeg?'3D · ':'')+times[p.j]+' · '+here(p.j,p)
export const photoName=p=>'Снимок · '+meta(p)+(p.caption?' — '+p.caption:'')
function frame(p,code){
 const g=gate(p.j,code)
 const left=Math.max(0,Math.min(p.z-1,p.x*p.z-.5)),top=Math.max(0,Math.min(p.z-1,p.y*p.z-.5))
 const box=!p.jpeg&&p.pos>=0&&!p.done?'<span class="plate">'+g.ways[p.pos]+(p.unlocked?' · '+g.pin(p.pos):'')+'</span>':''
 return '<div class="photoFrame" style="aspect-ratio:'+(p.jpeg?p.ratio:16/9)+'"><img draggable="false" alt="Фото · '+meta(p)+'" src="'+(p.jpeg||'art/'+p.art+'.webp')+'" style="height:'+(p.z*100)+'%;width:'+p.z*100+'%;left:'+(-left*100)+'%;top:'+(-top*100)+'%">'+box+(p.mark?'<i style="left:'+(p.x*p.z-left)*100+'%;top:'+(p.y*p.z-top)*100+'%"></i>':'')+'</div>'
}
export function thumb(p,code){
 return '<button type="button" data-a="duo-pic-'+p.id+'" class="photoThumb">'+frame(p,code)+'</button>'
}
function strip(album){
 return album.length?'<div class="prints">'+album.slice().reverse().map(p=>'<button data-a="duo-pic-'+p.id+'"><img alt="Открыть снимок" src="'+(p.jpeg||'art/'+p.art+'.webp')+'"><small>'+times[p.j]+' · '+stops[p.j]+'</small></button>').join('')+'</div>':''
}
export function viewer(p,code,r,album){
 return frame(p,code)+'<p>'+meta(p)+'</p><p class="shotCaption">'+escape(p.caption)+'</p><div class="mapActions">'+(r?svgbtn('map','Карта города'):svgbtn(p.jpeg?'explore':'shoot','Новый кадр'))+svgbtn('reply','Открыть чат')+'</div>'+strip(album)
}
// The art is identical on both clients. Send just the immutable framing, marker and scene state.
export function shoot({j,walker,operator,art,detail,code,modal,sound,send,shot}){
 const p={...shot,id:Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join(''),art,j,pos:walker.pos,done:walker.done,unlocked:walker.pos>=0&&operator.mode>=0&&gate(j,code).lane(operator.mode)===walker.pos,z:1,x:.5,y:.5,mark:false,caption:''}
 modal(shot?'Проверить кадр':'Камера Эксперта',(shot?'':'<button class="choice startRoom" data-a="duo-explore">Войти в 3D · осмотреться и снять</button>')+'<div id="finder"></div><p>'+meta(p)+'</p><div class="zoomBtns">'+[1,1.5,2,3].map(n=>'<button data-zoom="'+n+'">'+n+'×</button>').join('')+(detail&&detail!==art?'<button id="detail">Улика</button>':'')+'<button id="resetPic">Сброс</button></div><small>Коснись подозрительного места на снимке, чтобы отметить и приблизить его.</small><input id="caption" maxlength="140" placeholder="Например, видишь силуэт у двери?" aria-label="Вопрос оператору"><button class="action primary" id="snap">'+(shot?'Отправить диспетчеру':'Снять и отправить')+'</button>'+(shot?svgbtn('explore','Переснять'):'')+'','taskWindow')
 const finder=$('#finder')
 function show(){
  finder.innerHTML=frame(p,code)
  document.querySelectorAll('[data-zoom]').forEach(b=>b.classList.toggle('chosen',+b.dataset.zoom===p.z))
 }
 finder.onclick=e=>{
  const box=finder.firstElementChild.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return
  const coord=(axis,ratio)=>(Math.max(0,Math.min(p.z-1,axis*p.z-.5))+Math.min(1,Math.max(0,ratio)))/p.z
  p.x=coord(p.x,(e.clientX-box.left)/box.width);p.y=coord(p.y,(e.clientY-box.top)/box.height);p.mark=true;show()
 }
 document.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{p.z=+b.dataset.zoom;show()})
 $('#resetPic').onclick=()=>{p.z=1;p.x=p.y=.5;p.mark=false;show()}
 if($('#detail'))$('#detail').onclick=e=>{p.art=p.art===art?detail:art;e.target.textContent=p.art===detail?'Обстановка':'Улика';$('#resetPic').click()}
 $('#snap').onclick=()=>{p.caption=$('#caption').value.trim();if(!validPhoto(p))return $('#snap').textContent='Ошибка кадра · пересними';if(send(p))sound.play(shot?'send':'shutter')}
 show()
}
