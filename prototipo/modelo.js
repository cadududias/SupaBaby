// A sessão inteira existe só nesta aba. A demonstração começa durante o expediente.
const openedAt = Date.now();
const dayZero = new Intl.DateTimeFormat('sv-SE', { timeZone:'America/Sao_Paulo' }).format(openedAt);
const clockStart = Date.parse(dayZero+'T12:50Z');
const now = () => new Date(clockStart + Date.now() - openedAt).toISOString().slice(0,16);
const today = () => now().slice(0,10);
const time = () => now().slice(11);
const dateAt = day => new Date(day+'T12:00Z');
function offset(day, n) {
  const d = dateAt(day);
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
function dateLabel(day, month='short', year=false) {
  const opt = {day:'numeric',month,timeZone:'UTC'};
  if (year) opt.year = 'numeric';
  return dateAt(day).toLocaleDateString('pt-BR',opt).replaceAll('.','');
}
function stamp(value) {
  return dateLabel(value.slice(0,10))+' às '+value.slice(11);
}
function age(birth) {
  const d = dateAt(today()), b = dateAt(birth);
  const months = (d.getUTCFullYear()-b.getUTCFullYear())*12 + d.getUTCMonth()-b.getUTCMonth() - (d.getUTCDate()<b.getUTCDate());
  return months < 1 ? 'Menos de 1 mês' : months < 24 ? count(months,'mês','meses') : count(Math.floor(months/12),'ano') + (months%12?' e '+count(months%12,'mês','meses'):'');
}
function count(n,singular,plural=singular+'s') { return n+' '+(n===1?singular:plural); }
function minutes(hhmm) { return Number(hhmm.slice(0,2))*60 + Number(hhmm.slice(3)); }
function duration(total) {
  return (total>=60?Math.floor(total/60)+'h ':'')+(total%60 || !total ? total%60+'min':'');
}
function esc(value) {
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
const first = p => p.name.split(' ')[0];
let serial = 0;
const uid = () => 'item'+(++serial);
const roles = {parent:'Responsável',care:'Cuidador',coord:'Coordenador'};
const bands = ['Berçário I','Berçário II','Maternal I'];
const categories = {food:'Alimentação',milk:'Leite materno',medicine:'Medicação',diaper:'Higiene',sleep:'Sono',shirt:'Outros'};
const routines = {food:'Alimentação',sleep:'Sono',diaper:'Troca de fralda',mood:'Humor e atividades',alert:'Ocorrência'};
const healthFields = {allergy:'Alergias',diet:'Restrições alimentares',conditions:'Condições de saúde',blood:'Tipo sanguíneo',plan:'Plano de saúde',doctor:'Pediatra',phone:'Telefone do pediatra'};
const weekdays = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const labelStatus = {open:'Pendente',done:'Atendida',miss:'Não executada',paused:'Suspensa',active:'Ativa',hold:'Pausada',cancel:'Cancelada',pending:'Pendente',ok:'Aprovado',denied:'Recusado'};
const warningMinutes = 15;

function person(id,name,role,groups=[],status='ok') {
  return {id,name,role,groups,status,email:id+'@supababy.test'};
}
const people = [
  person('joana','Joana Lima','parent'), person('caio','Caio Lima','parent'),
  person('marcos','Marcos Oliveira','parent'), person('ana','Ana Souza','care',['b1']),
  person('bia','Beatriz Costa','care',['b2']), person('carla','Carla Mendes','care'),
  person('coordenacao','Helena Prado','coord'),
  person('rafael','Rafael Dias','parent',[],'pending'),person('bruno','Bruno Alves','parent',[],'denied'),
];
const groups = bands.map((band,i)=>({id:['b1','b2','m1'][i],band,name:band+' A'}));
const children = [
  {id:'alice',name:'Alice Lima',birth:offset(dayZero,-306),group:'b1',parents:['joana','caio'],
    health:{allergy:'Proteína do leite de vaca (APLV)',diet:'Sem leite de vaca e derivados',blood:'O+',plan:'Unimed Curitiba',doctor:'Dra. Paula Tanaka',phone:'(41) 3000-1000'}},
  {id:'theo',name:'Theo Oliveira',birth:offset(dayZero,-610),group:'b2',parents:['marcos'],
    health:{conditions:'Bronquite',blood:'A+',doctor:'Dr. Sérgio Ramos',phone:'(41) 3000-2000'}},
  {id:'lara',name:'Lara Oliveira',birth:offset(dayZero,-916),group:'',parents:['marcos'],
    health:{allergy:'Dipirona',blood:'A+',doctor:'Dr. Sérgio Ramos',phone:'(41) 3000-2000'}},
];
const requests = people.filter(p=>p.role==='parent').map(p=>({
  id:uid(),user:p.id,status:p.status,at:offset(dayZero,p.status==='pending'?0:-5)+'T08:30'
}));
const absences = [{id:uid(),child:'theo',reason:'Febre e otite',start:dayZero+'T00:00',end:offset(dayZero,2)+'T00:00',file:'atestado-exemplo.pdf',by:'marcos'}];

function example(kind,hour,fields) {
  return {id:uid(),child:'alice',by:'ana',day:dayZero,kind,hour,...fields};
}
const events = [
  example('diaper','08:00',{type:'Xixi'}),
  example('food','08:30',{offered:'Mamadeira de fórmula',ml:180,accepted:'Tudo'}),
  example('sleep','09:00',{end:'10:15',quality:'Boa'}),
  example('mood','10:20',{mood:'Feliz',activities:'Música com chocalhos e tapete sensorial'}),
  example('diaper','10:30',{type:'Cocô',note:'Consistência pastosa, normal'}),
  example('alert','10:40',{type:'Mordida',description:'Mordida leve no braço durante a brincadeira. A equipe fez uma compressa fria e acompanhou a criança.'}),
  example('food','11:00',{offered:'Papinha de mandioquinha com frango',accepted:'Metade'}),
  example('food','09:00',{offered:'Banana amassada',accepted:'Tudo',day:offset(dayZero,-1)}),
  example('mood','10:00',{mood:'Tranquilo',activities:'Roda de histórias',day:offset(dayZero,-1)}),
];
const rules = [
  {id:uid(),child:'alice',by:'joana',category:'food',description:'Mamadeira de fórmula, 180 ml',priority:'Normal',hours:['10:00'],days:[1,2,3,4,5],start:dayZero,end:'',status:'active'},
  {id:uid(),child:'theo',by:'marcos',category:'medicine',description:'Medicação com receita',medicine:'Medicamento de exemplo',dose:'Dose fictícia',file:'receita-exemplo.pdf',priority:'Alta',hours:['08:00','16:00'],days:[0,1,2,3,4,5,6],start:dayZero,end:offset(dayZero,6),status:'active'},
];
function initialNeed(category,description,hour,priority,result=null) {
  return {id:uid(),child:'alice',by:'joana',category,description,day:dayZero,hour,priority,result};
}
const needs = [
  initialNeed('milk','Leite materno, 150 ml','08:15','Alta',{status:'done',by:'ana',at:dayZero+'T08:20'}),
  initialNeed('diaper','Passar pomada na troca','07:45','Normal',{status:'miss',by:'ana',at:dayZero+'T08:05',reason:'A pomada não veio na mochila hoje.'}),
  initialNeed('shirt','Trocar a roupa após o almoço','13:00','Baixa'),
];
const read = new Set();
const byId = (items,id) => items.find(item=>item.id===id);
const userName = id => byId(people,id).name;
const className = id => byId(groups,id)?.name || 'Sem turma';
const user = () => byId(people,ui.user);
const is = role => user()?.role===role;
function visibleChildren() {
  if (user()?.status!=='ok') return [];
  if (is('coord')) return children;
  if (is('care')) return children.filter(c=>user().groups.includes(c.group));
  return children.filter(c=>c.parents.includes(ui.user));
}
function child() { return byId(visibleChildren(),ui.child); }
function isAbsent(id,moment) {
  return absences.some(a=>a.child===id && a.start<=moment && moment<a.end);
}
const planned = n => n.day+'T'+n.hour;
const statusOf = n => n.result?.status || (isAbsent(n.child,planned(n))?'paused':'open');
const compareTime = (a,b) => a.hour.localeCompare(b.hour);
function alertFor(n) {
  if (statusOf(n)!=='open' || n.day!==today() || isAbsent(n.child,now())) return '';
  const distance = minutes(n.hour)-minutes(time());
  return distance<0?'Em atraso':distance===0?'Agora':distance<=warningMinutes?'Em breve':'';
}
function matchesDay(rule,day) {
  return day>=rule.start && (!rule.end || day<=rule.end) && rule.days.includes(dateAt(day).getUTCDay());
}
function sameMedicine(a,b) {
  return a.child===b.child && a.category==='medicine' && b.category==='medicine' &&
    a.medicine.trim().toLowerCase()===b.medicine.trim().toLowerCase();
}
// Basta comparar uma semana a partir do primeiro dia em comum entre duas regras semanais.
function conflicts(data) {
  if (data.category!=='medicine') return false;
  const recurring = !!data.days;
  const hours = recurring?data.hours:[data.hour];
  const start = recurring?data.start:data.day;
  const end = recurring?data.end:data.day;
  return needs.some(n=>sameMedicine(n,data) && hours.includes(n.hour) && (!recurring || planned(n)>now()) &&
    (recurring?matchesDay(data,n.day):n.day===data.day) &&
    !(recurring && data.id && n.rule===data.id && !n.result && planned(n)>now())) ||
    rules.some(r=>{
      if (r.id===data.id || r.status!=='active' || !sameMedicine(r,data) || !r.hours.some(h=>hours.includes(h))) return false;
      const lower = [r.start,start,recurring?today():start].sort().at(-1);
      for (let i=0;i<=7;i++) {
        const d = offset(lower,i);
        if (end && d>end) break;
        if (matchesDay(r,d) && (!recurring || matchesDay(data,d)) &&
            r.hours.some(h=>hours.includes(h) && (!recurring || d+'T'+h>now()))) return true;
      }
      return false;
    });
}
// Materializa ocorrências sob demanda para o dia consultado. Resultados permanecem no histórico.
function generate(day,seed=false) {
  for (const r of rules) {
    if (r.status!=='active' || !matchesDay(r,day)) continue;
    for (const hour of r.hours) {
      if (!seed && day+'T'+hour<=r.after) continue;
      if (needs.some(n=>n.day===day && n.hour===hour && (n.rule===r.id || sameMedicine(n,r)))) continue;
      const {id,child,by,category,description,priority,medicine,dose,file} = r;
      needs.push({id:uid(),rule:id,child,by,day,hour,category,description,priority,medicine,dose,file});
    }
  }
}
function updateRule(r,fields) {
  for (let i=needs.length-1;i>=0;i--) {
    const n = needs[i];
    if (n.rule===r.id && !n.result && planned(n)>now()) needs.splice(i,1);
  }
  Object.assign(r,fields,{after:now()});
  generate(today());
}
generate(dayZero,true);
const forDay = (items,id,day=ui.day) => items.filter(item=>item.child===id && item.day===day);
const dayNeeds = id => forDay(needs,id).sort(compareTime);
const dayEvents = id => forDay(events,id).sort(compareTime).reverse();
const alerts = () => needs.filter(n=>visibleChildren().some(c=>c.id===n.child) && alertFor(n)).sort(compareTime);

function notices() {
  if (is('coord')) return [
    ...requests.filter(r=>r.status==='pending').map(r=>({key:r.id,icon:'group',title:userName(r.user),text:'Pediu acesso como responsável',action:'go',id:'requests'})),
    ...children.filter(c=>!c.group).map(c=>({key:c.id,icon:'baby',title:c.name,text:'Aguardando turma',action:'assign',id:c.id})),
  ].reverse();
  if (is('care')) return alerts().map(n=>({key:n.id+alertFor(n),icon:n.category,title:byId(children,n.child).name+' · '+alertFor(n),text:n.hour+' · '+n.description,action:'need',id:n.id}));
  return events.filter(e=>e.kind==='alert' && byId(visibleChildren(),e.child))
    .map(e=>({key:e.id,icon:'alert',title:byId(children,e.child).name+' · '+e.type,text:stamp(e.day+'T'+e.hour)+' · '+e.description,action:'event',id:e.id})).reverse();
}
function unread() { return notices().filter(n=>!read.has(ui.user+'-'+n.key)).length; }

const ui = {user:'joana',child:'alice',page:'home',day:today(),filter:'all',status:'',email:''};
