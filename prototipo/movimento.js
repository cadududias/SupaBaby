// Movimento: animações e interações sobre o protótipo. Não muda dados nem regras.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastScreen = '';

// Chamado no fim de render(). A entrada só toca quando a tela muda de fato,
// para não repetir a cada atualização automática do relógio.
function afterRender() {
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

// Botão ocupado: pontinhos por pelo menos 900 ms antes de seguir.
function busy(button, then, ms = 900) {
  if (!button || calm()) return then();
  button.disabled = true;
  button.dataset.label = button.innerHTML;
  button.innerHTML = '<span class="dots" aria-label="Enviando"><i></i><i></i><i></i></span>';
  setTimeout(then, ms);
}
function checkLabel(text) {
  return `<span class="draw">${icon('check', 18)}</span>${esc(text)}`;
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
    button.innerHTML = checkLabel('Pronto!');
    hop(app.querySelector('.login-top .brand img'));
    setTimeout(signInNow, 560);
  });
}

// Envio raro (pedido de cadastro, criança cadastrada): pontinhos, visto e confete.
function celebrate(commit) {
  const button = modal.querySelector('form .btn.primary');
  busy(button, () => {
    if (!modal.open) return;
    if (button && !calm()) button.innerHTML = checkLabel('Enviado');
    setTimeout(() => { commit(); confetti(); }, calm() ? 0 : 380);
  });
}
function confetti() {
  if (calm()) return;
  const colors = ['#c03448', '#ffc04a', '#ffd8cb', '#28856e', '#8054ba', '#ff865d'];
  const x = innerWidth / 2, y = innerHeight - (innerWidth <= 980 ? 110 : 60);
  for (let n = 0; n < 26; n++) {
    const piece = document.createElement('i');
    piece.className = 'confete';
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, reach = 140 + Math.random() * 160;
    piece.style.left = x + 'px';
    piece.style.top = y + 'px';
    piece.style.background = colors[n % colors.length];
    piece.style.setProperty('--dx', Math.round(Math.cos(angle) * reach) + 'px');
    piece.style.setProperty('--dy', Math.round(Math.sin(angle) * reach) + 'px');
    piece.style.setProperty('--r', Math.round((Math.random() - 0.5) * 900) + 'deg');
    piece.style.animationDelay = Math.round(Math.random() * 120) + 'ms';
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
    document.body.append(piece);
  }
}

// Arrastar para confirmar o atendimento: 80% confirma, menos volta com mola;
// Enter ou espaço no botão confirmam pelo teclado.
function slideMarkup(label) {
  return `<div class="slide" data-slide><span class="slide-fill"></span><span class="slide-label">${esc(label)}</span>
    <button type="button" class="slide-knob" aria-label="${esc(label)}: arraste ou tecle Enter">${icon('right')}</button></div>`;
}
function slideConfirm() {
  const slide = modal.querySelector('[data-slide]');
  if (!slide) return;
  const form = slide.closest('form');
  const submit = form.querySelector('footer .btn.primary');
  submit.hidden = true;
  const knob = slide.querySelector('.slide-knob'), fill = slide.querySelector('.slide-fill'), label = slide.querySelector('.slide-label');
  let p = 0, x0 = 0, p0 = 0, dragging = false, done = false;
  const room = () => slide.clientWidth - knob.offsetWidth - 12;
  const paint = () => {
    knob.style.transform = `translateX(${(p * room()).toFixed(1)}px)`;
    fill.style.width = (knob.offsetWidth + 12 + p * room()).toFixed(1) + 'px';
    label.style.opacity = Math.max(0, 1 - p * 1.6).toFixed(2);
  };
  const finishSlide = () => {
    done = true; p = 1;
    slide.classList.remove('dragging');
    slide.classList.add('done');
    paint();
    knob.innerHTML = `<span class="draw">${icon('check')}</span>`;
    label.textContent = 'Atendida';
    label.style.opacity = 1;
    setTimeout(() => form.requestSubmit(), calm() ? 0 : 450);
  };
  knob.addEventListener('pointerdown', event => {
    if (done) return;
    dragging = true; x0 = event.clientX; p0 = p;
    slide.classList.add('dragging');
    try { knob.setPointerCapture(event.pointerId); } catch (_) { /* sem captura, o arraste segue pelo próprio botão */ }
  });
  knob.addEventListener('pointermove', event => {
    if (!dragging) return;
    p = Math.max(0, Math.min(1, p0 + (event.clientX - x0) / room()));
    paint();
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (p >= 0.8) return finishSlide();
    slide.classList.remove('dragging');
    p = 0; paint();
  };
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', event => {
    if (!done && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); finishSlide(); }
  });
  paint();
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
