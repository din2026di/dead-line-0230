// The captain checks the actual exhibits, independently of dialogue flags.
export function review(g,watch) {

 const questions=watch?[
  ['Что указывает на нужную дверь?',['route']],
  ['Где зафиксировано время ложного приказа?',['log']],
  ['Что связывает с кабиной Карпова или доказывает повтор записи?',['seal','loop']]
 ]:[
  ['Какой документ объявил хор погибшим до прибытия автобуса в депо?',['report']],
  ['На чём видно детей в автобусе уже после объявления об их гибели?',['photo']],
  ['Что связывает Карпова с продажей мест, изъятием браслетов или приказом запереть детей?',['order','book','sale','tape']]
 ]
 return questions.map(([question,valid],n)=>({question,valid,options:[...new Set(g.found)].sort().concat('none')}))
}
export function verdict(g,watch){
 const has=x=>g.flags.includes(x),got=x=>g.found.includes(x)
 const correct=review(g,watch).map(({valid},n)=>got(g.answers[n])&&valid.includes(g.answers[n]))
 const pass=correct.every(Boolean)&&g.stamp===(watch?'0212':'0206')
 const add=x=>{if(!has(x))g.flags.push(x)}
 if(watch){
  if(correct[0])add('located')
  if(pass)add('verified')
 }else{
  if(!pass)g.flags=g.flags.filter(x=>x!=='case')
  if((!has('sold')||has('returned'))&&has('kids')&&(has('boarded')||has('trust'))&&got('log')&&correct[0]&&correct[1])add('cleared')
  if(has('boarded')&&has('all')&&has('case')&&has('cleared'))add('complete')
 }
 const result=correct.every(Boolean)&&!pass?'Улики верны, но время не совпадает. Капитан не принимает дело.':pass?'Капитан принял все три доказательства.':'Капитан отклонил часть материалов. Подтверждено '+correct.filter(Boolean).length+' из 3. '+(watch?'Проверить приказ уже не успеют.':'Без полной цепочки улик капитан не может задержать Карпова.')
 g.result=result
 g.reviewed=true
}
