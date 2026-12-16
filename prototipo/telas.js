const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const pages = {
  home:['home','Início'], agenda:['calendar','Agenda diária'], needs:['needs','Necessidades'],
  away:['away','Ausências'], health:['health','Ficha de saúde'], kids:['baby','Crianças'],
  groups:['group','Turmas'], carers:['heart','Cuidadores'], requests:['needs','Cadastros'],
};
const navigation = {
  parent:['home','agenda','needs','away','health'],
  care:['home','kids','needs','agenda','health'],
  coord:['home','requests','kids','groups','carers','agenda'],
};
const act = (action,id='') => `data-action="${action}" data-id="${esc(id)}"`;
function btn(action,label,symbol='',style='secondary',id='') {
  return `<button type="button" class="btn ${style}" ${act(action,id)}>${symbol?icon(symbol,18):''}${esc(label)}</button>`;
}
function iconButton(action,label,symbol,id='',style='') {
  return `<button type="button" class="icon-btn ${style}" aria-label="${esc(label)}" title="${esc(label)}" ${act(action,id)}>${icon(symbol)}</button>`;
}
const more = (label,page) => `<button type="button" class="link" ${act('go',page)}>${label}${icon('right',15)}</button>`;
const statusTag = s => `<span class="tag ${s}">${labelStatus[s]}</span>`;
const tile = key => `<span class="tile ${key}">${icon(key)}</span>`;
function brand() {
  const logo=`<img src="assets/infantil.svg" alt=""><span>Supa<b>Baby</b></span>`;
  return user()?`<button class="brand" ${act('go','home')} aria-label="SupaBaby, início">${logo}</button>`:`<div class="brand">${logo}</div>`;
}
function childSwitch() {
  const c=child();
  if (!c) return is('parent')?btn('newChild','Cadastrar criança','plus'):'';
  return `<button class="child-switch person" ${act('children')} aria-label="Selecionar criança · ${esc(c.name)}">
    ${avatar(c)}<span><strong>${esc(c.name)}</strong><small>${esc(className(c.group))}</small></span>${icon('down',17)}</button>`;
}
function profile() {
  return `<button class="person profile" ${act('profiles')} title="Trocar perfil" aria-label="Trocar perfil de ${esc(user().name)}">
    ${avatar(user())}<span><strong>${esc(user().name)}</strong><small>${roles[user().role]}</small></span>${icon('down',16)}</button>`;
}
function nav(mobile=false) {
  const list = navigation[user().role];
  const badge = {
    needs:needs.filter(n=>n.day===today() && statusOf(n)==='open' &&
      (is('care')?visibleChildren().some(c=>c.id===n.child):n.child===ui.child)).length,
    requests:requests.filter(r=>r.status==='pending').length
  };
  return `<nav class="${mobile?'bottom-nav':'nav'}" aria-label="Menu ${mobile?'móvel':'principal'}">
    ${(mobile?list.slice(0,3):list).map(p=>`<button ${act('go',p)} ${ui.page===p?'aria-current="page"':''}>
      ${icon(pages[p][0])}<span>${mobile&&p==='agenda'?'Agenda':pages[p][1]}</span>${badge[p]?`<b>${badge[p]}</b>`:''}</button>`).join('')}
    ${mobile?`<button ${act('menu')} ${!list.slice(0,3).includes(ui.page)?'aria-current="page"':''}>${icon('more')}<span>Mais</span></button>`:''}
  </nav>`;
}
function menuContents() {
  return `${is('coord')?'':childSwitch()}${nav()}
    <div class="nav tools">
      ${is('parent') && child()?btn('newChild','Cadastrar criança','plus','plain'):''}
      ${btn('profiles','Trocar perfil','change','plain')}
      ${btn('logout','Sair','logout','plain')}
    </div>`;
}
function header() {
  const title = ui.page==='home'?`Olá, ${esc(first(user()))}! ${drawing('wave')}`:pages[ui.page][1];
  return `<header class="top">
    ${brand()}
    <div class="heading"><h1>${title}</h1></div>
    <div class="account">${iconButton('notices','Notificações','bell','','bell '+(unread()?'unread':''))}${profile()}</div>
  </header>`;
}
function datePager() {
  const label = (ui.day===today()?'Hoje, ':'')+dateLabel(ui.day,'short',ui.day.slice(0,4)!==today().slice(0,4));
  return `<div class="pager">
    ${iconButton('day','Dia anterior','left','-1')}
    <button type="button" ${act('pickDate')}>${icon('calendar',17)}${label}</button>
    ${iconButton('day','Próximo dia','right','1')}
  </div>`;
}
function bar(title,actions='',sub='') {
  return `<div class="bar"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${actions}</div>`;
}
function panel(title,body,actions='',cls='') {
  return `<section class="panel ${cls}">${bar(title,actions)}${body}</section>`;
}
function empty(title,sub='',button='') {
  return `<div class="empty"><strong>${title}</strong>${sub?`<p>${sub}</p>`:''}${button}</div>`;
}
function warning(text) { return `<p class="notice">${icon('info',19)}<span>${text}</span></p>`; }
function fieldList(pairs) {
  return `<dl>${pairs.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v||'Não informado')}</dd></div>`).join('')}</dl>`;
}
function actions(...buttons) { return `<div class="actions">${buttons.join('')}</div>`; }
function newNeed() { return child()?.group&&is('parent')?btn('newNeed','Nova necessidade','plus','primary'):''; }
function newAbsence() { return is('parent')?btn('newAbsence','Avisar ausência','away'):''; }
function newEvent() { return is('care')&&child()?btn('newEvent','Registrar rotina','plus','primary'):''; }
function blocked(c) {
  return !c.group?warning('Aguardando a coordenação definir uma turma. O envio de necessidades será liberado após a enturmação.'):'';
}
function hero(c) {
  const buttons = actions(newNeed(),newAbsence());
  return `<section class="hero">
    <div><h2>O dia ${c.id==='theo'?'do':c.id==='alice'||c.id==='lara'?'da':'de'} ${esc(first(c))} ${drawing('love')}</h2>
    <p>${age(c.birth)} <i></i> ${esc(className(c.group))}</p>${buttons}</div>
  </section>`;
}
function stats(c) {
  const items = dayEvents(c.id);
  const of = key => items.filter(e=>e.kind===key);
  const sleep = of('sleep');
  const durationSum = sleep.reduce((sum,s)=>sum+(s.end?minutes(s.end)-minutes(s.hour):0),0);
  const values = [
    ['food','Alimentação',count(of('food').length,'refeição','refeições')],
    ['sleep','Sono',sleep.some(e=>!e.end)?'Dormindo':sleep.length?duration(durationSum):'—'],
    ['diaper','Fraldas',count(of('diaper').length,'troca')],
    ['mood','Humor',of('mood').find(e=>e.mood)?.mood || '—'],
  ];
  return `<div class="stats">${values.map(([key,label,value])=>`<button class="stat ${key}" ${act('stat',key)}>
    <span class="stat-icon">${drawing(key)}</span><span><span>${label}</span><strong>${value}</strong></span>
  </button>`).join('')}</div>`;
}
function eventText(e) {
  switch (e.kind) {
    case 'food':return [e.offered,e.ml?e.ml+' ml':'','Aceitação: '+e.accepted.toLowerCase()].filter(Boolean).join(' · ');
    case 'diaper':return [e.type,e.note].filter(Boolean).join(' · ');
    case 'mood':return [e.mood,e.activities].filter(Boolean).join(' · ');
    case 'sleep':return e.end?`${e.hour} – ${e.end} · ${duration(minutes(e.end)-minutes(e.hour))} · Qualidade ${e.quality.toLowerCase()}`:'Dormindo desde '+e.hour;
    case 'alert':return e.type+' · '+e.description;
  }
}
function timelineRow(e) {
  const n = !!e.category;
  const title = n?categories[e.category]:routines[e.kind];
  return `<button class="timeline-row" ${act(n?'need':'event',e.id)}>
    <time>${e.hour}</time>${tile(e.category||e.kind)}
    <span class="row-text"><strong>${title}${n?' · Necessidade':''}</strong><small>${esc(n?e.description:eventText(e))}</small></span>
    ${n?statusTag(statusOf(e)):''}${icon('right',17)}
  </button>`;
}
function timeline(items) {
  return items.length?`<div class="timeline">${items.map(timelineRow).join('')}</div>`:empty('Nenhum registro','Os registros deste dia aparecerão aqui.');
}
function needRow(n,showChild=false,compact=false) {
  const alert = is('care') && alertFor(n);
  const status = statusOf(n);
  return `<button class="list-row need-row${alert==='Em atraso'?' late':''}" ${act('need',n.id)}>
    ${tile(n.category)}
    <span class="row-text"><strong>${showChild?esc(byId(children,n.child).name)+' · ':''}${esc(n.description)}</strong>
    <small>${icon('clock',14)} ${n.hour} ${n.rule?icon('repeat',14):''}
      ${compact?'':' · '+categories[n.category]+' · Prioridade '+n.priority.toLowerCase()}</small>
    ${n.result&&!compact?`<small>${esc(userName(n.result.by))} · ${stamp(n.result.at)}${n.result.reason?' · '+esc(n.result.reason):''}</small>`:''}</span>
    <span class="statuses">${alert?`<span class="tag ${alert==='Em atraso'?'miss':'open'}">${alert}</span>`:statusTag(status)}</span>
  </button>`;
}
function needList(items,showChild=false,compact=false) {
  return items.map(n=>needRow(n,showChild,compact)).join('')||empty('Tudo em dia','Nenhuma necessidade nesta lista.');
}
function parentHome(c) {
  const all = dayNeeds(c.id);
  const pending = all.filter(n=>statusOf(n)==='open');
  const recent = dayEvents(c.id).slice(0,4);
  const overview = bar('Resumo do dia',datePager())+stats(c);
  const left = panel('Linha do tempo',timeline(recent),more('Ver agenda','agenda'),'recent');
  const right = panel('Necessidades',needList(pending,false,true),more('Ver todas','needs'),'pending');
  return hero(c)+blocked(c)+overview+`<div class="columns">${left}${right}</div>`;
}
function tabs(items) {
  return `<div class="tabs">${items.map(([value,label])=>`<button class="${ui.filter===value?'selected':''}" aria-pressed="${ui.filter===value}" ${act('filter',value)}>${label}</button>`).join('')}</div>`;
}
function agendaContent(c) {
  const filter = tabs([['all','Todos'],['routine','Rotina'],['needs','Necessidades'],['alert','Ocorrências']]);
  const entries = [...dayEvents(c.id),...dayNeeds(c.id)].sort(compareTime).reverse().filter(e=>{
    if (ui.filter==='routine') return e.kind && e.kind!=='alert';
    if (ui.filter==='needs') return e.category;
    if (ui.filter==='alert') return e.kind==='alert';
    return true;
  });
  return panel('Linha do tempo',timeline(entries),filter,'agenda');
}
function agenda(c) {
  return bar(esc(c.name),actions(is('coord')?btn('viewHealth','Ficha de saúde','health'):'',newEvent(),newNeed()))+
    bar('Resumo do dia',datePager())+stats(c)+agendaContent(c);
}
function needsPage(c) {
  const care = is('care');
  const list = care ? visibleChildren().flatMap(x=>dayNeeds(x.id)).sort(compareTime) : dayNeeds(c.id);
  const labels = [['all','Todas'],['open','Pendentes'],['closed','Finalizadas'],['paused','Suspensas']];
  if (!care) labels.push(['rules','Recorrências']);
  const filtered=list.filter(n=>ui.filter==='all' || statusOf(n)===ui.filter || ui.filter==='closed'&&n.result);
  const ruleList=()=>rules.filter(r=>r.child===c.id).map(r=>`<button class="list-row" ${act('rule',r.id)}>
    ${tile(r.category)}<span class="row-text"><strong>${esc(r.description)}</strong><small>${r.days.map(i=>weekdays[i]).join(', ')} · ${r.hours.join(' e ')}</small></span>${statusTag(r.status)}</button>`).join('')||empty('Nenhuma recorrência','Escolha “Repetir” ao criar uma necessidade.');
  return bar(care?'Minhas turmas':esc(c.name),newNeed(),care?'Horário simulado · '+time():'')+(care?'':blocked(c))+
    `<section class="panel">${bar(ui.filter==='rules'?'Recorrências':'Necessidades',ui.filter==='rules'?'':datePager())}
    ${tabs(labels)}${ui.filter==='rules'?ruleList():needList(filtered,care)}</section>`;
}
function awayPage(c) {
  const items = absences.filter(a=>a.child===c.id);
  return bar(esc(c.name),newAbsence())+panel('Ausências por doença',items.sort((a,b)=>b.start.localeCompare(a.start)).map(a=>
    `<div class="list-row">${tile('away')}<span class="row-text"><strong>${esc(a.reason)}</strong>
      <small>${stamp(a.start)} até ${stamp(a.end)}</small><small>${esc(userName(a.by))}${a.file?' · '+esc(a.file):''}</small>
    </span><span class="tag">${a.start>now()?'Agendada':a.end<=now()?'Encerrada':'Em andamento'}</span></div>`
  ).join('')||empty('Nenhuma ausência informada','Avise a creche em caso de doença para suspender as necessidades do período.'));
}
function healthContent(c) {
  return fieldList([['Nascimento',dateLabel(c.birth,'long',true)],['Turma',className(c.group)],...Object.entries(healthFields).map(([key,label])=>[label,c.health[key]])]);
}
function healthPage(c) {
  return bar(esc(c.name),is('parent')?btn('editChild','Editar ficha','edit','primary'):'')+panel('Ficha de saúde',healthContent(c));
}


function childRow(c) {
  return `<div class="list-row child-row">${avatar(c)}
    <span class="row-text"><strong>${esc(c.name)}</strong><small>${age(c.birth)} · ${esc(className(c.group))}${isAbsent(c.id,now())?' · Ausente':''}</small>
    ${is('care')&&c.health.allergy?`<small class="danger">Alergia: ${esc(c.health.allergy)}</small>`:''}</span>
    ${actions(is('coord')?btn('assign',c.group?'Gerenciar':'Enturmar','','secondary',c.id):btn('newEvent','Registrar','plus','primary',c.id),btn('viewAgenda','Agenda','calendar','plain',c.id))}
  </div>`;
}
function kidsList(items) {
  return items.map(childRow).join('') || empty('Nenhuma criança nesta lista');
}
function kidsPage() {
  const allowed=is('care')?groups.filter(g=>user().groups.includes(g.id)):groups;
  const options=[['all','Todas'],...(is('coord')?[['unassigned','Sem turma']]:[]),...allowed.map(g=>[g.id,esc(g.name)])];
  return panel('Crianças',tabs(options)+kidsList(visibleChildren().filter(c=>ui.filter==='all'||(c.group||'unassigned')===ui.filter)));
}
function careHome() {
  const items = visibleChildren();
  const open = items.flatMap(c=>dayNeeds(c.id)).filter(n=>statusOf(n)==='open').sort(compareTime);
  return bar('Rotina das turmas',actions(btn('incident','Ocorrência','alert'),newEvent()),'Hoje, '+dateLabel(today())+' · '+time()+' (horário simulado)')+
    panel('Necessidades pendentes',needList(open,true),more('Ver todas','needs'))+
    panel('Minhas crianças',kidsList(items),more('Ver turmas','kids'));
}
function requestList(pendingOnly=false) {
  return requests.filter(r=>!pendingOnly||r.status==='pending').sort((a,b)=>b.at.localeCompare(a.at)).map(r=>{
    const p=byId(people,r.user);
    return `<div class="list-row person-row">${avatar(p)}<span class="row-text"><strong>${esc(p.name)}</strong>
      <small>${esc(p.email)} · ${dateLabel(r.at.slice(0,10))}</small></span>
      ${r.status==='pending'?actions(btn('decide','Recusar','','plain danger','denied-'+r.id),btn('decide','Aprovar','check','primary','ok-'+r.id)):statusTag(r.status)}</div>`;
  }).join('') || empty('Não há pedidos pendentes');
}
function coordinatorHome() {
  return bar('Gestão da creche',actions(btn('newGroup','Nova turma','plus'),btn('newCarer','Novo cuidador','plus','primary')))+
    panel('Pedidos de cadastro',requestList(true),more('Ver todos','requests'))+
    panel('Crianças sem turma',kidsList(children.filter(c=>!c.group)),more('Ver todas','kids'))+groupsPage(false);
}
function groupsPage(full=true) {
  return panel('Turmas',groups.map(g=>{
    const names = people.filter(p=>p.groups.includes(g.id)).map(p=>esc(p.name));
    return `<button class="list-row" ${act('class',g.id)}>${tile('group')}<span class="row-text"><strong>${esc(g.name)}</strong>
      <small>${g.band} · ${names.join(', ')||'Sem cuidador'}</small></span><span>${count(children.filter(c=>c.group===g.id).length,'criança')}</span>${icon('right',18)}</button>`;
  }).join(''),full?btn('newGroup','Nova turma','plus','primary'):'');
}
function carersPage() {
  return panel('Cuidadores',people.filter(p=>p.role==='care').map(p=>`<div class="list-row">${avatar(p)}<span class="row-text"><strong>${esc(p.name)}</strong>
    <small>${esc(p.groups.map(className).join(', ')||'Sem turma')}</small></span>${btn('editCarer','Atribuir turmas','','secondary',p.id)}</div>`).join(''),
    btn('newCarer','Novo cuidador','plus','primary'));
}
function pageContent() {
  const c=child();
  if (is('coord')) {
    switch (ui.page) {
      case 'home':return coordinatorHome();
      case 'requests':return panel('Pedidos de cadastro',requestList());
      case 'groups':return groupsPage();
      case 'carers':return carersPage();
    }
  }
  if (ui.page==='kids') return kidsPage();
  if (!c) return `<section class="panel">${is('parent')?
    empty('Cadastre sua primeira criança','Preencha os dados para que a coordenação possa definir a turma.',btn('newChild','Cadastrar criança','plus','primary')):
    empty(is('care')&&!user().groups.length?'Você ainda não tem turma':'Nenhuma criança disponível','A coordenação pode atualizar as turmas e os vínculos.')}</section>`;
  switch (ui.page) {
    case 'home':return is('parent')?parentHome(c):careHome();
    case 'agenda':return agenda(c);
    case 'needs':return needsPage(c);
    case 'health':return healthPage(c);
    case 'away':return awayPage(c);
  }
}
function loginPage() {
  const denied=ui.status==='denied';
  return `<main class="login"><div class="login-top">${brand()}</div>
    <section class="panel">
      <h1>Entrar no SupaBaby</h1><p>Use um e-mail fictício e a senha de teste <b>demo</b>.</p>
      <form id="login">
        ${input('email','E-mail',ui.email||'joana@supababy.test','email','required autocomplete="off"')}
        ${input('password','Senha de teste','','password','required autocomplete="off"')}
        ${ui.status?warning(denied?'Cadastro recusado. Você pode enviar um novo pedido.':ui.status==='pending'?'Seu pedido aguarda aprovação da coordenação.':'E-mail ou senha inválidos. Use a senha de teste demo.'):''}
        <button class="btn primary">Entrar</button>
        ${btn('register',denied?'Pedir cadastro de novo':'Cadastrar-se como responsável','','secondary')}
        ${btn('profiles','Explorar perfis de teste','change','plain')}
      </form>
    </section></main>`;
}
function render() {
  beforeRender();
  document.title='SupaBaby · '+(user()?pages[ui.page][1]:'Entrar');
  if (!user()) {app.innerHTML=loginPage();afterRender();return;}
  generate(today());
  generate(ui.day);
  if (!child()) ui.child=visibleChildren()[0]?.id||'';
  const selector=is('coord') && ui.page==='agenda';
  app.innerHTML=`<div class="shell">
    <aside>${brand()}${menuContents()}</aside>
    <div class="workspace">${header()}
      <main id="content" tabindex="-1">
        ${!is('coord')&&child()?`<div class="mobile-head">${childSwitch()}</div>`:''}
        ${selector?childSwitch():''}${pageContent()}
      </main>
    </div>${nav(true)}
  </div>`;
  afterRender();
}
function go(page,day=today(),filter='all') {
  if (!user()||!navigation[user().role].includes(page)) return;
  Object.assign(ui,{page,day,filter});
  render();
  window.scrollTo(0,0);
}
function signIn(p) {
  document.querySelector('#toast').textContent='';
  if (!p || p.status!=='ok') {
    Object.assign(ui,{user:'',status:p?.status||'invalid',email:p?.email||ui.email});
    render();
    return;
  }
  Object.assign(ui,{user:p.id,child:'',status:'',email:''});
  go('home');
}
function toast(message) {
  const box=document.querySelector('#toast');
  box.textContent=message;
  clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>hideToast(box),3200);
}
