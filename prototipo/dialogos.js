function input(name,label,value='',type='text',attrs='') {
  return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
}
function select(name,label,options,value='',attrs='') {
  const list=Array.isArray(options)?options.map(v=>[v,v]):Object.entries(options);
  return `<label>${label}<select name="${name}" ${attrs}>${list.map(([id,text])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
}
function area(name,label,value='',required=true) {
  return `<label>${label}<textarea rows="2" name="${name}" ${required?'required':''}>${esc(value)}</textarea></label>`;
}
function checks(name,options,checked) {
  return options.map(([id,label])=>`<label class="check"><input type="checkbox" name="${name}" value="${id}" ${checked.includes(id)?'checked':''}>${esc(label)}</label>`).join('');
}
let submitDialog;
function show(title,body,label='',submit=null) {
  submitDialog=submit;
  modal.innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2>${iconButton('close','Fechar','close')}</div>
    ${submit?`<form id="form">${body}<p class="danger" id="error" role="alert"></p>
      <footer>${btn('close','Cancelar','','plain')}<button class="btn primary">${label}</button></footer></form>`:`<div class="body">${body}</div>`}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop=0;
  if (matchMedia('(pointer: fine)').matches) {
    modal.querySelector('input:not([type=checkbox]),textarea,select')?.focus({preventScroll:true});
  }
}
function finish(message,page='',day=today(),filter='all') {
  modal.close();
  if (page) go(page,day,filter); else render();
  if (message) toast(message);
}
function profiles() {
  show('Trocar perfil',`<p>Contas fictícias. Os dados desta sessão são compartilhados entre os perfis até recarregar a página.</p>`+
    ['parent','care','coord'].map(role=>`<h3>${{parent:'Pais e responsáveis',care:'Cuidadores',coord:'Coordenação'}[role]}</h3>`+
      people.filter(p=>p.role===role).map(p=>{
        const details=p.role==='parent'?(p.status==='ok'?children.filter(c=>c.parents.includes(p.id)).map(first).join(', ')||'Sem crianças':labelStatus[p.status]):p.role==='care'?p.groups.map(className).join(', ')||'Sem turma':'Todas as turmas';
        return `<button class="list-row" ${act('signin',p.id)}>${avatar(p)}<span class="row-text"><strong>${esc(p.name)}</strong><small>${esc(details)}</small></span>${icon(p.id===ui.user?'check':'right',18)}</button>`;
      }).join('')).join('')+(user()?btn('logout','Sair e ver login','logout','secondary'):''));
}
function showChildren() {
  show('Selecionar criança',visibleChildren().map(c=>`<button class="list-row" ${act('child',c.id)}>${avatar(c)}<span class="row-text"><strong>${esc(c.name)}</strong><small>${esc(className(c.group))}</small></span>${icon(c.id===ui.child?'check':'right')}</button>`).join('')+(is('parent')?btn('newChild','Cadastrar criança','plus','primary'):''));
}
function showNotices() {
  const list=notices();
  show('Notificações',list.map(n=>`<button class="list-row" ${act(n.action,n.id)}>${tile(n.icon)}<span class="row-text"><strong>${esc(n.title)}</strong><small>${esc(n.text)}</small></span>${icon('right',18)}</button>`).join('')||empty('Nenhuma notificação'));
  list.forEach(n=>read.add(ui.user+'-'+n.key));
  app.querySelector('.bell')?.classList.remove('unread');
}


function registration(care=false) {
  const old = !care&&ui.status==='denied'?people.find(p=>p.email===ui.email):null;
  show(care?'Novo cuidador':'Pedir cadastro',`<p>Use dados fictícios. A senha de teste é <b>demo</b>.</p>`+
    input('name','Nome completo',old?.name,'text','required')+input('email','E-mail',old?.email,'email','required')+input('phone','Telefone (opcional)',old?.phone,'tel')+
    (care?groupChecks([]):'<p>A coordenação precisa aprovar o pedido antes do primeiro acesso.</p>'),care?'Cadastrar':'Enviar pedido',data=>{
      const email=data.email.toLowerCase();
      let p=people.find(x=>x.email===email);
      if (p && (care || p.status!=='denied')) return p.status==='pending'?'Este e-mail já tem um pedido pendente.':'Este e-mail já tem cadastro.';
      const commit=()=>{
        if (!p) {
          p=person(uid(),data.name,care?'care':'parent');
          people.push(p);
        }
        Object.assign(p,{email,name:data.name,phone:data.phone});
        if (care) {
          p.groups=data.groups;
          finish('Cuidador disponível em Trocar perfil.','carers');
        } else {
          p.status='pending';
          requests.push({id:uid(),user:p.id,status:'pending',at:now()});
          Object.assign(ui,{email,status:'pending'});
          finish('Pedido enviado à coordenação.');
        }
      };
      if (care) commit(); else celebrate(commit);
    });
}
function groupChecks(selected) {
  return `<fieldset><legend>Turmas atribuídas</legend>${checks('groups',groups.map(g=>[g.id,g.name]),selected)}
    <small>Sem turma, o cuidador pode entrar, mas não vê crianças.</small></fieldset>`;
}
function carer(p) {
  show('Turmas de '+p.name,groupChecks(p.groups),'Salvar turmas',data=>{
    p.groups=data.groups;
    finish('Turmas atualizadas.');
  });
}
function newGroup() {
  show('Nova turma',input('name','Nome da turma','','text','required placeholder="Ex.: Berçário I B"')+select('band','Faixa etária',bands),'Criar turma',data=>{
    if (groups.some(g=>g.name.toLowerCase()===data.name.toLowerCase())) return 'Já existe uma turma com esse nome.';
    groups.push({id:uid(),name:data.name,band:data.band});
    finish('Turma criada.','groups');
  });
}
function assignment(c) {
  const options=Object.fromEntries(groups.map(g=>[g.id,g.name]));
  const eligible=people.filter(p=>p.role==='parent'&&p.status==='ok'&&!c.parents.includes(p.id));
  show('Gerenciar '+c.name,`<p>${age(c.birth)} · ${esc(className(c.group))}</p>`+
    select('group','Turma',{'':'Escolha a turma',...options},c.group,'required')+
    `<p>Responsáveis atuais<br><b>${esc(c.parents.map(userName).join(', '))}</b></p>`+
    (eligible.length?select('parent','Vincular responsável (opcional)',{'':'Manter vínculos atuais',...Object.fromEntries(eligible.map(p=>[p.id,p.name]))}):''),
    c.group?'Salvar alterações':'Enturmar',data=>{
      c.group=data.group;
      if (data.parent) c.parents.push(data.parent);
      finish('Criança vinculada a '+className(c.group)+'.');
    });
}
function decision(value) {
  const [status,id]=value.split('-');
  const r=byId(requests,id),p=byId(people,r.user);
  if (r.status!=='pending') return;
  const approve=status==='ok';
  show(approve?'Aprovar cadastro?':'Recusar cadastro?',fieldList([['Responsável',p.name],['E-mail',p.email],['Telefone',p.phone]])+
    `<p>${approve?'O acesso será liberado nesta sessão.':'O responsável poderá fazer um novo pedido.'}</p>`,
    approve?'Aprovar cadastro':'Recusar cadastro',()=>{
      p.status=r.status=status;
      r.decidedAt=now();
      r.decidedBy=ui.user;
      finish(approve?'Cadastro aprovado.':'Cadastro recusado.');
    });
}
function childForm(c) {
  const health=c?.health||{};
  const fields=Object.entries(healthFields).map(([key,label])=>key==='blood'?
    select(key,label,['','A+','A-','B+','B-','AB+','AB-','O+','O-'],health[key]):input(key,label,health[key],key==='phone'?'tel':'text')).join('');
  show(c?'Editar ficha':'Cadastrar criança',
    input('name','Nome da criança',c?.name,'text','required')+
    input('birth','Data de nascimento',c?.birth,'date',`required max="${today()}"`)+
    '<h3>Ficha de saúde</h3><small>Campos opcionais. Use apenas informações fictícias.</small><div class="pair">'+fields+'</div>',
    c?'Salvar ficha':'Cadastrar criança',data=>{
      const values={name:data.name,birth:data.birth,health:Object.fromEntries(Object.keys(healthFields).map(k=>[k,data[k]]))};
      if (c) {
        Object.assign(c,values);
        finish('Ficha atualizada.');
      } else {
        celebrate(()=>{
          const id=uid();
          children.push({...values,id,group:'',parents:[ui.user]});
          ui.child=id;
          finish('Criança cadastrada. A coordenação recebeu um aviso.','home');
        });
      }
    });
}
function attachment(label,required=false,old='') {
  return `<label>${label}<input type="file" name="file" accept="image/*,application/pdf" ${required&&!old?'required':''}>
    <small>${old?'Atual: '+esc(old)+'. ':''}Use um arquivo de teste. Só o nome aparece na simulação.</small></label>`;
}
function absenceForm(c) {
  show('Avisar ausência',`<p>${esc(c.name)} · Ausência por doença</p>`+
    area('reason','Motivo')+input('start','Início',ui.day+'T00:00','datetime-local','required')+
    input('end','Fim',offset(ui.day,1)+'T00:00','datetime-local','required')+attachment('Atestado (opcional)')+
    warning('Os horários dentro desse período serão suspensos. O aviso fica no histórico e não pode ser editado.'),
    'Confirmar ausência',data=>{
      if (data.end<=data.start) return 'O fim precisa ser posterior ao início.';
      absences.push({id:uid(),child:c.id,by:ui.user,reason:data.reason,start:data.start,end:data.end,file:data.file});
      finish('Ausência informada.','away');
    });
}
function hourField(hour='',extra=false) {
  return `<div class="hour">${input('hour','Horário previsto',hour,'time','required')}${extra?iconButton('removeHour','Remover horário','close'):''}</div>`;
}
function toggleFieldset(id,visible) {
  const fs=modal.querySelector('#'+id);
  fs.hidden=fs.disabled=!visible;
}
function needForm(c,r=null) {
  if (!c?.group || !is('parent') || r?.status==='cancel') return;
  const days=[1,2,3,4,5,6,0].map(n=>[n,weekdays[n]]);
  const fields=`<p>${esc(c.name)} · ${esc(className(c.group))}</p>
    <div class="pair">${select('category','Categoria',categories,r?.category)}${select('priority','Prioridade',['Baixa','Normal','Alta'],r?.priority||'Normal')}</div>
    ${area('description','O que a creche precisa fazer?',r?.description)}
    <fieldset id="medical">
      <div class="pair">${input('medicine','Medicamento',r?.medicine,'text','required')}${input('dose','Dose',r?.dose,'text','required')}</div>
      ${attachment('Receita obrigatória',true,r?.file)}
    </fieldset>
    <div class="pair">${input('start','Data inicial',r?.start||ui.day,'date','required')}${hourField(r?.hours[0]||'')}</div>
    ${r?'':'<label class="check"><input type="checkbox" name="repeat">Repetir semanalmente</label>'}
    <fieldset id="recurrence">
      <div id="hours">${r?r.hours.slice(1).map(h=>hourField(h,true)).join(''):''}</div>
      ${btn('addHour','Adicionar horário','plus','secondary')}
      <div><strong>Dias da semana</strong><div class="days">${checks('days',days,r?.days||[1,2,3,4,5])}</div></div>
      ${input('end','Data final (opcional)',r?.end,'date')}
      <small>Somente os próximos horários serão gerados. Os registros anteriores serão mantidos.</small>
    </fieldset>`;
  show(r?'Editar recorrência':'Nova necessidade',fields,r?'Salvar alterações':'Enviar necessidade',(data,fd)=>{
    const med=data.category==='medicine';
    const base={child:c.id,by:r?.by||ui.user,category:data.category,priority:data.priority,description:data.description,
      medicine:med?data.medicine:'',dose:med?data.dose:'',file:med?(data.file||r?.file):''};
    if (med && (!base.medicine||!base.dose||!base.file)) return 'Informe o medicamento, a dose e a receita.';
    const recurring=r||data.repeat;
    const hours=fd.getAll('hour').sort();
    if (recurring) {
      if (!data.days.length) return 'Selecione pelo menos um dia da semana.';
      if (new Set(hours).size!==hours.length) return 'Escolha horários diferentes.';
      if (data.end && data.end<data.start) return 'A data final não pode ser anterior à inicial.';
      const rule={...base,id:r?.id||uid(),status:r?.status||'active',hours,days:data.days,start:data.start,end:data.end,after:now()};
      let firstDay=data.start>today()?data.start:today();
      let next='';
      for (let i=0;i<=7;i++) {
        const d=offset(firstDay,i);
        if (matchesDay(rule,d) && hours.some(h=>d+'T'+h>now())) { next=d;break; }
      }
      if (!next) return 'O período não contém horários futuros nos dias escolhidos.';
      if (conflicts(rule)) return 'Já existe uma medicação igual em um desses horários.';
      if (r) updateRule(r,rule); else rules.push(rule);
      generate(next);
      finish(r?'Recorrência atualizada.':'Recorrência criada a partir de '+dateLabel(next)+'.','needs',next,r?'rules':'all');
    } else {
      const n={...base,id:uid(),day:data.start,hour:hours[0]};
      if (conflicts(n)) return 'Esse medicamento já está previsto para o mesmo horário.';
      needs.push(n);
      finish(statusOf(n)==='paused'?'Horário suspenso por ausência.':'Necessidade enviada.','needs',n.day);
    }
  });
  toggleFieldset('recurrence',!!r);
  toggleFieldset('medical',r?.category==='medicine');
}
function showRule(r) {
  if (!is('parent')||r.child!==ui.child) return;
  const active=r.status==='active';
  show('Recorrência',statusTag(r.status)+fieldList([
    ['Descrição',r.description],['Categoria',categories[r.category]],['Prioridade',r.priority],
    ['Dias',r.days.map(i=>weekdays[i]).join(', ')],['Horários',r.hours.join(', ')],
    ['Início',dateLabel(r.start,'long',true)],['Fim',r.end?dateLabel(r.end,'long',true):'Sem data final'],
  ])+(r.status==='cancel'?'':actions(btn('editRule','Editar','edit','primary',r.id),btn('toggleRule',active?'Pausar':'Retomar','','secondary',r.id),btn('cancelRule','Cancelar recorrência','','plain danger',r.id))));
}
function ruleAction(action,r) {
  if (r.status==='cancel'||!is('parent')||r.child!==ui.child) return;
  const status=action==='cancelRule'?'cancel':r.status==='active'?'hold':'active';
  const label={cancel:'Cancelar recorrência',hold:'Pausar',active:'Retomar'}[status];
  show(label+'?',`<p>${esc(r.description)}</p><p>${status==='active'?'Serão gerados os próximos horários.':'Os próximos horários pendentes serão removidos. Os atendimentos anteriores serão mantidos.'}
    ${status==='cancel'?'Essa ação não pode ser desfeita.':''}</p>`,label,()=>{
      if (status==='active'&&conflicts(r)) return 'Já existe uma medicação igual em um desses horários.';
      updateRule(r,{status});
      finish('Recorrência '+labelStatus[status].toLowerCase()+'.','needs',ui.day,'rules');
    });
}
function needDetails(n) {
  const c=byId(visibleChildren(),n.child);
  if (!c) return;
  const status=statusOf(n);
  const pairs=[['Criança',c.name],['Prevista para',stamp(planned(n))],['Categoria',categories[n.category]],['Prioridade',n.priority],['Solicitante',userName(n.by)]];
  if (n.category==='medicine') pairs.push(['Medicamento',n.medicine],['Dose',n.dose],['Receita simulada',n.file]);
  if (n.result) {
    pairs.push([status==='done'?'Atendida por':'Registrada por',userName(n.result.by)],['Quando',stamp(n.result.at)]);
    if (n.result.reason) pairs.push(['Justificativa',n.result.reason]);
  }
  show('Necessidade',statusTag(status)+`<h3>${esc(n.description)}</h3>`+fieldList(pairs)+
    (status==='paused'?warning('Horário suspenso por ausência.'+(is('care')?' Registre o resultado apenas se a criança tiver retornado.':'')):'')+
    (n.rule&&is('parent')?btn('rule','Ver recorrência','repeat','secondary',n.rule):'')+
    (is('care')&&!n.result?actions(btn('done','Marcar como atendida','check','primary',n.id),btn('miss','Não executada','','secondary',n.id)):''));
}
function recordResult(n,status) {
  if (!is('care')||!byId(visibleChildren(),n.child)||n.result) return;
  const done=status==='done';
  show(done?'Confirmar atendimento':'Registrar não execução',
    `<h3>${esc(n.description)}</h3><p>${esc(byId(children,n.child).name)} · ${stamp(planned(n))}</p>`+
    (done?'':area('reason','Justificativa obrigatória'))+
    warning('O registro fica no histórico com seu nome e o horário simulado. Não será possível alterar o resultado.')+
    (done?slideMarkup('Arraste para confirmar'):''),
    done?'Confirmar atendimento':'Salvar justificativa',data=>{
      if (n.result) return 'Este horário já foi registrado.';
      n.result={status,by:ui.user,at:now(),reason:done?'':data.reason};
      finish('Resultado registrado na agenda da criança.');
    });
  if (done) slideConfirm(); else requireReason();
}
function eventDetails(e) {
  const c=byId(visibleChildren(),e.child);
  if (!c) return;
  show(routines[e.kind],`<h3>${esc(c.name)}</h3><p>${esc(eventText(e))}</p>`+fieldList([
    ['Horário',stamp(e.day+'T'+e.hour)],['Registro de',userName(e.by)]
  ])+(is('care')&&e.by===ui.user&&e.kind!=='alert'?btn('editEvent',e.kind==='sleep'&&!e.end?'Encerrar sono':'Editar registro','edit','secondary',e.id):''));
}
function routineFields(kind,e={}) {
  const hour=input('hour',kind==='sleep'?'Início':'Horário',e.hour||time(),'time','required');
  switch (kind) {
    case 'food':return hour+input('offered','O que foi oferecido?',e.offered,'text','required')+
      select('accepted','Quanto aceitou?',['Tudo','Metade','Recusou'],e.accepted)+input('ml','Mamadeira em ml (se houver)',e.ml,'number','min="1" step="1"');
    case 'sleep':return '<div class="pair">'+hour+input('end','Fim',e.end,'time')+'</div>'+
      select('quality','Qualidade do sono',['','Boa','Regular','Ruim'],e.quality)+'<small>Se ainda estiver dormindo, deixe o fim em branco. Abra o registro na agenda para encerrar o sono.</small>';
    case 'diaper':return hour+select('type','Tipo de troca',['Xixi','Cocô'],e.type)+area('note','Consistência (opcional)',e.note,false);
    case 'mood':return hour+select('mood','Humor',['','Feliz','Tranquilo','Choroso','Irritado','Sonolento'],e.mood)+area('activities','Atividades realizadas',e.activities,false);
    case 'alert':return hour+input('type','Tipo de ocorrência','','text','required placeholder="Ex.: queda"')+area('description','O que aconteceu e o que foi feito?')+warning('O aviso aparecerá imediatamente para os responsáveis nesta sessão.');
  }
}
function routineForm(id,kind='food',e=null) {
  if (!is('care') || (e&&e.by!==ui.user)) return;
  const options=Object.fromEntries(visibleChildren().map(c=>[c.id,c.name]));
  const picked=id||ui.child;
  const locked=e||kind==='alert';
  const initial=e?.day||(ui.day>today()?today():ui.day);
  show(e?'Editar registro':kind==='alert'?'Registrar ocorrência':'Registrar rotina',
    (e?`<h3>${esc(options[picked])} · ${routines[kind]}</h3>`:select('child','Criança',options,picked,'required'))+
    (locked?'':select('kind','Registro',routines,kind))+
    input('day','Data',initial,'date',`required max="${today()}"`)+`<fieldset id="routine">${routineFields(kind,e||{})}</fieldset>`,
    e?'Salvar alterações':'Registrar',data=>{
      const record={...data,child:data.child||picked,id:e?.id||uid(),kind:data.kind||kind,by:ui.user};
      if (!byId(visibleChildren(),record.child)) return 'Escolha uma criança da sua turma.';
      if (record.kind==='sleep'&&record.end) {
        if (record.end<=record.hour) return 'O fim do sono precisa ser posterior ao início.';
        if (!record.quality) return 'Informe a qualidade do sono.';
      }
      if (record.kind==='mood'&&!record.mood&&!record.activities) return 'Informe o humor ou descreva as atividades.';
      if (e) Object.assign(e,record); else events.push(record);
      ui.child=record.child;
      finish(record.kind==='alert'?'Ocorrência registrada. Responsáveis avisados.':'Registro salvo na agenda.','agenda',record.day);
    });
}
function pickDate() {
  show('Consultar data',input('day','Dia',ui.day,'date','required')+btn('today','Ir para hoje','calendar','secondary'),'Ver dia',data=>{
    ui.day=data.day;
    finish();
  });
}
function handle(action,id,target) {
  const c=child();
  switch (action) {
    case 'close':return modal.close();
    case 'menu':return show('Menu',menuContents());
    case 'profiles':return profiles();
    case 'signin':modal.close();return signIn(byId(people,id));
    case 'logout':Object.assign(ui,{user:'',email:'',status:''});return finish();
    case 'register':return registration();
    case 'notices':return showNotices();
    case 'go':modal.close();return go(id,['needs','agenda','home'].includes(id)&&!is('care')?ui.day:today());
    case 'filter':ui.filter=id;return render();
    case 'children':return showChildren();
    case 'child':ui.child=id;ui.filter='all';return finish();
    case 'newChild':return childForm();
    case 'editChild':return childForm(c);
    case 'viewHealth':return show('Ficha de '+c.name,healthContent(c));
    case 'pickDate':return pickDate();
    case 'today':ui.day=today();return finish();
    case 'day':ui.day=offset(ui.day,Number(id));return render();
    case 'stat':return show(routines[id]+' · '+dateLabel(ui.day),timeline(dayEvents(c.id).filter(e=>e.kind===id)));
    case 'newAbsence':return absenceForm(c);
    case 'newNeed':return needForm(c);
    case 'need':return needDetails(byId(needs,id));
    case 'done':case 'miss':return recordResult(byId(needs,id),action);
    case 'rule':return showRule(byId(rules,id));
    case 'editRule':return needForm(c,byId(rules,id));
    case 'toggleRule':case 'cancelRule':return ruleAction(action,byId(rules,id));
    case 'addHour':modal.querySelector('#hours').insertAdjacentHTML('beforeend',hourField('',true));return;
    case 'removeHour':return target.closest('.hour').remove();
    case 'event':return eventDetails(byId(events,id));
    case 'newEvent':return routineForm(id);
    case 'incident':return routineForm(ui.child,'alert');
    case 'editEvent':{
      const e=byId(events,id);
      return routineForm(e.child,e.kind,e);
    }
    case 'viewAgenda':ui.child=id;return finish('','agenda');
    case 'class':return finish('','kids',today(),id);
    case 'decide':return decision(id);
    case 'assign':return assignment(byId(children,id));
    case 'newGroup':return newGroup();
    case 'newCarer':return registration(true);
    case 'editCarer':return carer(byId(people,id));
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');
  if (button) handle(button.dataset.action,button.dataset.id,button);
  if (event.target===modal) {
    const r=modal.getBoundingClientRect();
    if (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) modal.close();
  }
});
modal.addEventListener('change',event=>{
  const field=event.target;
  if (field.name==='category') toggleFieldset('medical',field.value==='medicine');
  if (field.name==='repeat') toggleFieldset('recurrence',field.checked);
  if (field.name==='kind') modal.querySelector('#routine').innerHTML=routineFields(field.value);
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  const fd=new FormData(form);
  const data=Object.fromEntries([...fd].map(([key,v])=>[key,typeof v==='string'?v.trim():v.name]));
  if (form.id==='login') {
    ui.email=data.email.toLowerCase();
    const p=people.find(p=>p.email===ui.email&&data.password==='demo');
    loginMotion(form,p?.status==='ok',()=>signIn(p));
    return;
  }
  const error=modal.querySelector('#error');
  for (const el of form.querySelectorAll('[required]:enabled')) {
    if (!el.value.trim()) {
      el.focus();
      error.textContent='Preencha os campos obrigatórios.';
      return;
    }
  }
  if (form.querySelector('[name=days]')) data.days=fd.getAll('days').map(Number);
  if (form.querySelector('[name=groups]')) data.groups=fd.getAll('groups');
  const message=submitDialog(data,fd);
  if (message) {
    error.textContent=message;
    error.scrollIntoView({block:'nearest'});
  }
});
render();
let lastMinute=now();
setInterval(()=>{
  if (lastMinute===now()||!user()||modal.open) return;
  lastMinute=now();
  if (is('care')||is('coord')) render();
},5000);
