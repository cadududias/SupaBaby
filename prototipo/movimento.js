// Movimento: animações e interações sobre o protótipo. Não muda dados nem regras.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const springEase = 'cubic-bezier(.34,1.56,.64,1)';
let lastScreen = '';
let flipFrom = null;

// Mola simples (massa 1): segue de "from" até "to" herdando a velocidade inicial, em px/s.
function spring(from, to, velocity, onFrame, onDone, stiffness = 260, damping = 22) {
  let x = from, v = velocity, last = performance.now(), id = 0;
  const step = now => {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    v += (-stiffness * (x - to) - damping * v) * dt;
    x += v * dt;
    if (Math.abs(x - to) < 0.4 && Math.abs(v) < 8) { onFrame(to); if (onDone) onDone(); return; }
    onFrame(x);
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

// Chamado no começo de render(): guarda onde estava o destaque das abas e do menu.
function beforeRender() {
  flipFrom = {
    user: ui.user, page: ui.page,
    items: [...app.querySelectorAll('.tabs .selected, aside .nav [aria-current], .bottom-nav [aria-current]')].map(el => ({
      group: el.closest('.tabs') ? 'tabs' : el.closest('.bottom-nav') ? 'bottom' : 'side',
      key: el.dataset.action + ':' + el.dataset.id,
      rect: el.getBoundingClientRect(),
    })),
  };
}

// O destaque desliza do item antigo para o novo (FLIP com uma peça de fundo temporária).
function slidePills() {
  const from = flipFrom;
  flipFrom = null;
  if (!from || from.user !== ui.user || calm()) return;
  const selectors = { tabs: '.tabs .selected', bottom: '.bottom-nav [aria-current]', side: 'aside .nav [aria-current]' };
  for (const old of from.items) {
    if (old.group === 'tabs' && from.page !== ui.page) continue;
    const el = app.querySelector(selectors[old.group]);
    if (!el || el.dataset.action + ':' + el.dataset.id === old.key) continue;
    const box = el.parentElement, to = el.getBoundingClientRect(), c = box.getBoundingClientRect();
    if (!old.rect.width || !to.width) continue;
    const look = getComputedStyle(el);
    const ghost = document.createElement('span');
    ghost.className = 'flip-pill';
    ghost.style.background = look.backgroundColor;
    ghost.style.borderRadius = look.borderRadius;
    box.prepend(ghost);
    el.classList.add('flip-hide');
    const at = r => ({ left: r.left - c.left - box.clientLeft + 'px', top: r.top - c.top - box.clientTop + 'px', width: r.width + 'px', height: r.height + 'px' });
    ghost.animate([at(old.rect), at(to)], { duration: 440, easing: 'cubic-bezier(.34,1.3,.64,1)', fill: 'both' }).finished
      .then(() => { el.classList.remove('flip-hide'); ghost.remove(); });
  }
}

// Chamado no fim de render(). A entrada só toca quando a tela muda de fato,
// para não repetir a cada atualização automática do relógio.
function afterRender() {
  slidePills();
  const root = app.querySelector('.shell, .login');
  if (!root) return;
  const key = [ui.user, ui.page, ui.day, ui.filter, ui.child].join('|');
  if (key === lastScreen) return;
  lastScreen = key;
  let i = 0;
  root.querySelectorAll('.stat, .timeline-row, .list-row').forEach(el => el.style.setProperty('--i', Math.min(i++, 12)));
  root.classList.add('enter');
  setTimeout(() => root.classList.remove('enter'), 1600);
}

function hop(el) {
  if (!el || calm()) return;
  el.classList.remove('hop');
  void el.getBoundingClientRect();
  el.classList.add('hop');
  el.addEventListener('animationend', () => el.classList.remove('hop'), { once: true });
}
function shake(el) {
  if (!el || calm()) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' },
    { transform: 'translateX(3px)' }, { transform: 'translateX(-1px)' }, { transform: 'translateX(0)' }], { duration: 440, easing: 'ease-out' });
}

// Hero: o jardim segue o mouse com mola; o desenho do título pula no clique.
document.addEventListener('pointermove', event => {
  const hero = event.target.closest?.('.hero');
  if (!hero || calm() || event.pointerType !== 'mouse') return;
  const r = hero.getBoundingClientRect();
  hero.style.setProperty('--mx', ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
  hero.style.setProperty('--my', ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
});
document.addEventListener('pointerout', event => {
  const hero = event.target.closest?.('.hero');
  if (hero && !hero.contains(event.relatedTarget)) { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); }
});
document.addEventListener('click', event => {
  const art = event.target.closest?.('.hero h2 .art, .top h1 .art');
  if (art) hop(art);
});

// Botões que trocam de conteúdo: a largura acompanha numa mola.
function morph(button, html, duration = 440) {
  const before = button.getBoundingClientRect().width;
  button.innerHTML = html;
  if (calm()) return;
  const after = button.getBoundingClientRect().width;
  if (Math.abs(after - before) > 1) button.animate([{ width: before + 'px' }, { width: after + 'px' }], { duration, easing: springEase });
}
const dotsHtml = '<span class="dots" aria-label="Enviando"><i></i><i></i><i></i></span>';
function checkLabel(text) {
  return `<span class="in-up"><span class="draw">${icon('check', 18)}</span>${esc(text)}</span>`;
}

// Botão ocupado: o rótulo sai, a pílula encolhe até os pontinhos e espera pelo menos 900 ms.
function busy(button, then, ms = 900) {
  if (!button || calm()) return then();
  button.disabled = true;
  const fade = button.animate([{ color: getComputedStyle(button).color }, { color: 'transparent' }], { duration: 150, fill: 'forwards' });
  fade.finished.then(() => {
    morph(button, dotsHtml);
    fade.cancel();
    setTimeout(then, ms - 150);
  });
}

// Login: pontinhos, depois "Pronto!" com o símbolo pulando, ou o painel treme.
function loginMotion(form, ok, signInNow) {
  const button = form.querySelector('.btn.primary');
  if (calm()) return signInNow();
  busy(button, () => {
    if (!ok) {
      signInNow();
      app.querySelector('.login .panel')?.classList.add('shake');
      return;
    }
    morph(button, checkLabel('Pronto!'));
    hop(app.querySelector('.login-top .brand img'));
    setTimeout(signInNow, 560);
  });
}

// Envio raro (pedido de cadastro, criança cadastrada): pontinhos, visto e confete saindo do botão.
function celebrate(commit) {
  const button = modal.querySelector('form .btn.primary');
  busy(button, () => {
    if (!modal.open) return;
    if (!button || calm()) { commit(); return; }
    morph(button, checkLabel('Enviado'));
    const origin = button.getBoundingClientRect();
    setTimeout(() => { commit(); confetti(origin); }, 380);
  });
}

// Confete com física: sobe em leque, perde força, gira, vira e cai com gravidade.
function confetti(origin) {
  if (calm()) return;
  const r = origin || { left: innerWidth / 2 - 40, top: innerHeight - 120, width: 80, height: 44 };
  const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
  const colors = ['#c03448', '#ffc04a', '#ffd8cb', '#28856e', '#8054ba', '#ff865d'];
  const drag = 1.3, gravity = 900, seconds = 2.4, steps = 18;
  for (let n = 0; n < 60; n++) {
    const piece = document.createElement('i');
    piece.className = 'confete' + (n % 3 === 0 ? ' round' : '');
    piece.style.left = ox + 'px';
    piece.style.top = oy + 'px';
    piece.style.background = colors[n % colors.length];
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2, speed = 700 + Math.random() * 420;
    const vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
    const spin = (Math.random() - 0.5) * 1440, turn = 6 + Math.random() * 8, phase = Math.random() * 6.28, sway = 6 + Math.random() * 10;
    const frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = seconds * i / steps, e = 1 - Math.exp(-drag * t);
      const x = vx / drag * e + Math.sin(t * 5 + phase) * sway * Math.min(1, t * 2);
      const y = gravity / drag * t + (vy - gravity / drag) / drag * e;
      frames.push({
        transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(spin * t).toFixed(0)}deg) scaleX(${Math.cos(t * turn).toFixed(2)})`,
        opacity: t > seconds * 0.7 ? Math.max(0, 1 - (t - seconds * 0.7) / (seconds * 0.3)) : 1,
      });
    }
    document.body.append(piece);
    piece.animate(frames, { duration: seconds * 1000, delay: Math.random() * 90, fill: 'both' }).finished.then(() => piece.remove());
  }
}

// Arrastar para confirmar o atendimento.
function slideMarkup(label) {
  return `<div class="slide" data-slide><span class="slide-fill"></span><span class="slide-label">${esc(label)}</span>
    <button type="button" class="slide-knob" aria-label="${esc(label)}: arraste, use as setas ou tecle Enter">${icon('right')}</button>
    <span class="slide-live" aria-live="polite"></span></div>`;
}
function slideConfirm() {
  const slide = modal.querySelector('[data-slide]');
  if (!slide) return;
  const form = slide.closest('form');
  form.querySelector('footer .btn.primary').hidden = true;
  const knob = slide.querySelector('.slide-knob'), fill = slide.querySelector('.slide-fill');
  const label = slide.querySelector('.slide-label'), live = slide.querySelector('.slide-live');
  let x = 0, start = 0, x0 = 0, vel = 0, lastX = 0, lastT = 0;
  let dragging = false, moved = false, done = false, armed = false, stop = null;
  const room = () => slide.clientWidth - knob.offsetWidth - 12;
  const rubber = v => { const r = room(); return v < 0 ? v * 0.25 : v > r ? r + (v - r) * 0.25 : v; };
  const snap = () => {
    if (calm()) return;
    knob.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 260, easing: springEase });
    try { navigator.vibrate?.(8); } catch (_) { /* sem vibração */ }
  };
  const paint = v => {
    const shown = rubber(v), r = room();
    knob.style.transform = `translateX(${shown.toFixed(1)}px)`;
    fill.style.width = (knob.offsetWidth + 12 + Math.max(0, shown)).toFixed(1) + 'px';
    slide.style.setProperty('--cut', (Math.max(0, shown) + knob.offsetWidth + 6).toFixed(1) + 'px');
    if (done || !r) return;
    if (shown / r >= 0.8 && !armed) { armed = true; snap(); } else if (shown / r < 0.8) armed = false;
  };
  const moveTo = (target, velocity = 0, after) => {
    if (stop) stop();
    if (calm()) { x = target; paint(x); if (after) after(); return; }
    stop = spring(x, target, velocity, v => { x = v; paint(v); }, after);
  };
  const complete = () => {
    if (done) return;
    done = true;
    dragging = false;
    slide.classList.remove('dragging');
    slide.classList.add('done');
    live.textContent = 'Confirmando…';
    moveTo(room(), Math.max(vel, 0), () => {
      knob.innerHTML = '<svg class="spin" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="30 60"/></svg>';
      label.textContent = 'Confirmando…';
      setTimeout(() => {
        knob.innerHTML = `<span class="draw">${icon('check')}</span>`;
        label.textContent = 'Atendida';
        live.textContent = 'Atendida';
        setTimeout(() => form.requestSubmit(), calm() ? 0 : 420);
      }, calm() ? 0 : 500);
    });
  };
  const cancel = () => {
    dragging = false;
    slide.classList.remove('dragging');
    moveTo(0, Math.min(vel, 0));
  };
  knob.addEventListener('pointerdown', event => {
    if (done) return;
    if (stop) stop();
    dragging = true; moved = false; vel = 0;
    x0 = lastX = event.clientX; lastT = event.timeStamp; start = x;
    slide.classList.add('dragging');
    try { knob.setPointerCapture(event.pointerId); } catch (_) { /* sem captura, o arraste segue pelo próprio botão */ }
  });
  knob.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = event.clientX - x0, dt = Math.max(1, event.timeStamp - lastT);
    if (Math.abs(dx) > 3) moved = true;
    vel = 0.6 * vel + 0.4 * ((event.clientX - lastX) / dt * 1000);
    lastX = event.clientX; lastT = event.timeStamp;
    x = start + dx;
    paint(x);
  });
  const release = event => {
    if (!dragging) return;
    dragging = false;
    slide.classList.remove('dragging');
    if (event.timeStamp - lastT > 90) vel = 0;
    if (!moved) { moveTo(room() * 0.18, 0, () => moveTo(0)); return; }
    if (rubber(x) / room() >= 0.8 || vel >= 700) return complete();
    moveTo(0, vel);
  };
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', event => {
    if (done) return;
    const r = room(), stepSize = r * 0.2;
    const keys = {
      Enter: complete, ' ': complete, End: complete,
      Home: () => moveTo(0),
      ArrowRight: () => (x + stepSize >= r - 1 ? complete() : moveTo(x + stepSize)),
      ArrowUp: () => (x + stepSize >= r - 1 ? complete() : moveTo(x + stepSize)),
      ArrowLeft: () => moveTo(Math.max(0, x - stepSize)),
      ArrowDown: () => moveTo(Math.max(0, x - stepSize)),
      Escape: () => cancel(),
    };
    if (event.key === 'Escape' && x < 1 && !dragging) return;
    if (!keys[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    keys[event.key]();
  });
  paint(0);
}

// Não execução: o botão só libera com a justificativa preenchida.
function requireReason() {
  const field = modal.querySelector('form textarea[name=reason]');
  const submit = modal.querySelector('form footer .btn.primary');
  if (!field || !submit) return;
  const sync = () => { submit.disabled = !field.value.trim(); };
  field.addEventListener('input', sync);
  sync();
}

// Erro em formulário: o botão treme; no pedido de cadastro, pede para tentar de novo.
function formError() {
  const button = modal.querySelector('form footer .btn.primary');
  if (!button || button.disabled || calm()) return;
  shake(button);
  if (button.textContent.trim() !== 'Enviar pedido') return;
  morph(button, 'Tente de novo');
  clearTimeout(formError.timer);
  formError.timer = setTimeout(() => { if (button.isConnected && !button.disabled) morph(button, 'Enviar pedido'); }, 2600);
}

// Diálogo: fecha descendo e esmaecendo. Se outro conteúdo abrir no meio, a saída é cancelada.
const nativeClose = HTMLDialogElement.prototype.close;
let closing = null;
function cancelClosing() {
  if (!closing) return;
  clearTimeout(closing.timer);
  closing.animations.forEach(a => a.cancel());
  closing = null;
}
modal.close = function (value) {
  if (!this.open) return;
  if (calm()) return nativeClose.call(this, value);
  if (closing) return;
  const animations = [this.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(14px) scale(.97)' }],
    { duration: 190, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })];
  try { animations.push(this.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'forwards', pseudoElement: '::backdrop' })); } catch (_) { /* sem animação do fundo */ }
  closing = { animations, timer: setTimeout(() => { const pending = closing; closing = null; nativeClose.call(this, value); pending.animations.forEach(a => a.cancel()); }, 190) };
};
modal.addEventListener('cancel', event => {
  if (calm()) return;
  event.preventDefault();
  modal.close();
});
new MutationObserver(list => {
  for (const m of list) {
    if (m.target === modal && m.type === 'childList') {
      cancelClosing();
      let i = 0;
      modal.querySelectorAll('.nav button, .body > .child-switch').forEach(el => el.style.setProperty('--i', i++));
    }
    if (m.target.id === 'error' && m.target.textContent) formError();
  }
}).observe(modal, { childList: true, subtree: true });

// Aviso: sai descendo antes de sumir.
function hideToast(box) {
  const text = box.textContent;
  if (!text) return;
  if (calm()) { box.textContent = ''; return; }
  const out = box.animate([{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: 'translate(-50%,12px)' }],
    { duration: 240, easing: 'ease-in', fill: 'forwards' });
  out.finished.then(() => { if (box.textContent === text) box.textContent = ''; out.cancel(); });
}
