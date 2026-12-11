/* rafael vidal — interações
   1. letreiro: cada linha [data-fit] é justificada pelo eixo de largura da anybody
   2. página como processo: a barra inferior é um fluxo bpmn e o token amarelo é a leitura
   3. momentos: entrada do nome, frase lida por scroll, diagrama que se desenha, verbos em trilho horizontal */

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const motion = hasGsap && !reduce.matches && !new URLSearchParams(location.search).has('sem-movimento');
if (motion) root.classList.add('motion');

if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, CustomEase);
  if (window.ScrollSmoother) gsap.registerPlugin(ScrollSmoother);
  CustomEase.create('letter', 'M0,0 C0.12,0.9 0.2,1 1,1');
}

/* ---------- 1. letreiro: justificar pelo eixo de largura ---------- */

const MIN_W = 50;
const MAX_W = 150;

function contentWidth(el) {
  const s = getComputedStyle(el);
  return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
}

function measure(line) {
  const prev = line.style.width;
  line.style.width = 'max-content';
  const w = line.getBoundingClientRect().width;
  line.style.width = prev;
  return w;
}

function justify(line, target, size) {
  line.querySelectorAll('.char').forEach((c) => { c.style.fontStretch = ''; c.style.fontWeight = ''; });
  line.style.fontSize = `${size}px`;
  line.style.letterSpacing = '';
  line.style.fontStretch = `${MIN_W}%`;
  const narrow = measure(line);
  if (narrow > target) {
    line.style.fontSize = `${(size * target) / narrow}px`;
    line.dataset.stretch = MIN_W;
    return;
  }
  line.style.fontStretch = `${MAX_W}%`;
  const wide = measure(line);
  if (wide <= target) {
    line.dataset.stretch = MAX_W;
    return;
  }
  let lo = MIN_W;
  let hi = MAX_W;
  for (let i = 0; i < 14; i += 1) {
    const mid = (lo + hi) / 2;
    line.style.fontStretch = `${mid}%`;
    if (measure(line) > target) hi = mid; else lo = mid;
  }
  line.style.fontStretch = `${lo}%`;
  line.dataset.stretch = lo.toFixed(2);
}

function fitAll() {
  const vh = window.innerHeight;

  // nome: duas linhas no mesmo corpo, altura limitada pelo que sobra do hero
  const hero = document.querySelector('.hero');
  const heroLines = [...hero.querySelectorAll('[data-fit]')];
  const heroW = contentWidth(hero);
  const hs = getComputedStyle(hero);
  const foot = hero.querySelector('.hero-foot');
  const budget = hero.clientHeight - parseFloat(hs.paddingTop) - parseFloat(hs.paddingBottom) - foot.offsetHeight - parseFloat(getComputedStyle(foot).marginTop);
  const heroSize = Math.min(heroW * 0.62, budget / 1.66);
  heroLines.forEach((line) => justify(line, heroW, heroSize));

}

/* ---------- utilidades ---------- */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let smoother = null;

function scrollToTarget(target) {
  if (!target) return;
  if (smoother) smoother.scrollTo(target, true, 'top top');
  else target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const target = document.querySelector(link.getAttribute('href'));
  if (!target) return;
  event.preventDefault();
  closeMenu(() => scrollToTarget(target));
  history.replaceState(null, '', link.getAttribute('href'));
});

/* ---------- menu ---------- */

const menu = $('#menu');
const menuButton = $('.bar-menu');

function openMenu() {
  menu.showModal();
  menuButton.setAttribute('aria-expanded', 'true');
  smoother?.paused(true);
  if (motion) {
    gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'expo.out' });
    gsap.fromTo($$('.menu-list a'), { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, stagger: .04, ease: 'expo.out', delay: .1, clearProps: 'transform,opacity' });
  }
  $('.menu-list a').focus({ preventScroll: true });
}
function closeMenu(after) {
  if (!menu.open) { after?.(); return; }
  const done = () => { menu.close(); window.gsap?.set(menu, { clearProps: 'clipPath' }); smoother?.paused(false); after?.(); };
  if (!motion) { done(); return; }
  gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: .45, ease: 'expo.in', onComplete: done });
}
menu.addEventListener('close', () => {
  menuButton.setAttribute('aria-expanded', 'false');
  smoother?.paused(false);
  menuButton.focus();
});
menuButton.addEventListener('click', openMenu);
$('.menu-close').addEventListener('click', () => closeMenu());

/* ---------- cases: abrir e fechar ---------- */

$$('.case-toggle').forEach((toggle) => {
  const body = document.getElementById(toggle.getAttribute('aria-controls'));
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    if (!motion) { body.hidden = open; window.ScrollTrigger?.refresh(); return; }
    if (open) {
      gsap.to(body, { height: 0, duration: .5, ease: 'expo.inOut', onComplete: () => { body.hidden = true; gsap.set(body, { clearProps: 'height' }); ScrollTrigger.refresh(); } });
    } else {
      body.hidden = false;
      gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: .6, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() });
      gsap.fromTo($$('.case-tags li', body), { opacity: 0, x: -12 }, { opacity: 1, x: 0, stagger: .06, duration: .5, ease: 'expo.out', delay: .15 });
    }
  });
});

/* ---------- laboratório ---------- */

const sim = {
  steps: $$('.sim-step'),
  token: $('.sim-token'),
  phase: $('#sim-phase'),
  text: $('#sim-text'),
  next: $('#sim-next'),
  back: $('#sim-return'),
  reset: $('#sim-reset'),
  state: 0,
  states: [
    { text: 'inicie uma solicitação simulada para acompanhar o caminho dela.', action: 'iniciar solicitação' },
    { text: 'a solicitação foi registrada e está pronta para análise.', action: 'enviar para análise' },
    { text: 'o responsável confere os dados e define se a solicitação atende às regras.', action: 'avaliar solicitação' },
    { text: 'decisão: aprovar, ou devolver para ajustes.', action: 'aprovar' },
    { text: 'solicitação aprovada. o fluxo terminou.', action: 'simular de novo' },
  ],
};

function moveSimToken(instant) {
  const shape = $('.sim-shape', sim.steps[sim.state]);
  const flow = shape.closest('.sim-flow').getBoundingClientRect();
  const box = shape.getBoundingClientRect();
  const x = box.left + box.width / 2 - flow.left;
  const y = box.top + box.height / 2 - flow.top;
  if (motion && !instant) gsap.to(sim.token, { x, y, duration: .8, ease: 'expo.inOut' });
  else if (hasGsap) gsap.set(sim.token, { x, y });
  else sim.token.style.transform = `translate(${x}px, ${y}px)`;
}
window.addEventListener('resize', () => moveSimToken(true));

function renderSim(returned = false) {
  const st = sim.states[sim.state];
  sim.steps.forEach((step, i) => {
    step.classList.toggle('is-active', i === sim.state);
    step.classList.toggle('is-done', i < sim.state);
  });
  sim.phase.textContent = `etapa ${sim.state + 1} de ${sim.states.length}`;
  sim.text.textContent = returned ? 'solicitação devolvida. o solicitante ajusta os dados e envia de novo para análise.' : st.text;
  sim.next.textContent = st.action;
  sim.back.hidden = sim.state !== 3;
  moveSimToken();
  if (motion) gsap.fromTo($('.sim-shape', sim.steps[sim.state]), { scale: .82 }, { scale: 1, duration: .6, ease: 'elastic.out(1, .5)', clearProps: 'scale' });
}
sim.next.addEventListener('click', () => { sim.state = sim.state === sim.states.length - 1 ? 0 : sim.state + 1; renderSim(); });
sim.back.addEventListener('click', () => { sim.state = 1; renderSim(true); sim.next.focus(); });
sim.reset.addEventListener('click', () => { sim.state = 0; renderSim(); sim.next.focus(); });

/* ---------- barra de fluxo e cor da interface ---------- */

const sections = $$('main > section');
const flowbar = $('.flowbar');
const flowToken = $('.flowbar-token');
const nowLabel = $('#now-label');
let currentLabel = 'início';

if (flowbar) sections.slice(1).forEach((section) => {
  const gate = document.createElement('button');
  gate.type = 'button';
  gate.className = 'flowbar-gate';
  gate.innerHTML = `<span>${section.dataset.label}</span>`;
  gate.setAttribute('aria-label', `ir para ${section.dataset.label}`);
  gate.addEventListener('click', () => scrollToTarget(section));
  gate._section = section;
  flowbar.appendChild(gate);
});
const gates = $$('.flowbar-gate');

function placeGates() {
  const max = hasGsap ? ScrollTrigger.maxScroll(window) : document.documentElement.scrollHeight - window.innerHeight;
  gates.forEach((gate) => {
    if (hasGsap && !gate._st) gate._st = ScrollTrigger.create({ trigger: gate._section, start: 'top top' });
    const y = gate._st ? gate._st.start : gate._section.offsetTop;
    gate.style.left = `${Math.min(100, (y / max) * 100)}%`;
    gate._at = y / max;
  });
}

function setLabel(label) {
  if (label === currentLabel) return;
  currentLabel = label;
  if (motion) gsap.to(nowLabel, { duration: .6, scrambleText: { text: label, chars: 'lowerCase', speed: .6 } });
  else nowLabel.textContent = label;
}

function updateChrome(progress) {
  if (flowbar) flowToken.style.transform = `translateX(${progress * flowbar.clientWidth}px)`;
  gates.forEach((g) => g.classList.toggle('is-passed', progress >= g._at - .001));
  const probe = Math.max(40, ($('.bar')?.offsetHeight || 0) + 8);
  let active = sections[0];
  for (const s of sections) { if (s.getBoundingClientRect().top <= probe) active = s; }
  let inverse = active.classList.contains('inverse');
  if (active.id === 'metodo') {
    const mid = window.innerWidth / 2;
    const verb = $$('.verb', active).find((v) => { const r = v.getBoundingClientRect(); return r.top <= probe && r.bottom > probe && r.left <= mid && r.right > mid; });
    if (verb) inverse = $$('.verb', active).indexOf(verb) % 2 === 1;
  }
  document.body.classList.toggle('over-inverse', inverse);
  setLabel(active.dataset.label);
}

let methodIndex = null;

/* ---------- movimento ---------- */

function buildMotion() {
  if (!motion) return;

  if (window.ScrollSmoother && !ScrollTrigger.isTouch) {
    smoother = ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 1.05, effects: false, normalizeScroll: false });
    root.classList.add('has-smoother');
  }

  // letras individuais nos letreiros que se mexem
  const heroSplits = $$('.hero [data-fit]').map((line) => new SplitText(line, { type: 'chars', charsClass: 'char', aria: 'none' }));
  fitAll();

  // entrada do nome: as letras nascem finas e estreitas e incham até o peso da linha
  const heroChars = heroSplits.flatMap((s) => s.chars);
  const intro = gsap.timeline({ defaults: { ease: 'letter' } });
  heroSplits.forEach((split, i) => {
    const line = split.elements[0];
    const target = parseFloat(line.dataset.stretch);
    const weight = i === 0 ? 100 : 300;
    intro.fromTo(split.chars,
      { yPercent: 105, opacity: 0, fontStretch: '50%', fontWeight: 100 },
      { yPercent: 0, opacity: 1, fontStretch: `${target}%`, fontWeight: weight, duration: 1.5, stagger: { each: .055, from: i === 0 ? 'start' : 'end' } },
      i * .18);
  });
  intro.from('.hero-foot > *', { y: 24, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out' }, .7);
  intro.from('.bar', { opacity: 0, duration: .8 }, .9);

  // o cursor afina o que é grosso e engrossa o que é fino
  const hero = $('.hero');
  const charData = heroChars.map((char) => {
    const first = !!char.closest('.hero-first');
    return { char, base: first ? 100 : 300, far: first ? 100 : 300, near: first ? 420 : 100, to: gsap.quickTo(char, 'fontWeight', { duration: .6, ease: 'power3.out' }) };
  });
  let heroReady = false;
  intro.eventCallback('onComplete', () => { gsap.set(heroChars, { clearProps: 'fontStretch' }); heroReady = true; });
  hero.addEventListener('pointermove', (e) => {
    if (!heroReady || e.pointerType === 'touch') return;
    charData.forEach((d) => {
      const r = d.char.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const t = Math.max(0, 1 - Math.hypot(dx, dy * 1.4) / 320);
      d.to(d.far + (d.near - d.far) * t * t);
    });
  });
  hero.addEventListener('pointerleave', () => { if (heroReady) charData.forEach((d) => d.to(d.base)); });

  // frase lida pelo scroll, palavra por palavra
  $$('.statement-part').forEach((part) => {
    const split = new SplitText(part, { type: 'words', wordsClass: 'word' });
    gsap.to(split.words, {
      opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: part, start: 'top 82%', end: 'bottom 58%', scrub: true },
    });
  });

  const mm = gsap.matchMedia();

  mm.add('(min-width: 701px)', () => {
    // método: trilho horizontal
    const track = $('.method-track');
    const verbs = $$('.verb');
    const distance = () => track.scrollWidth - window.innerWidth;
    const rail = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: '.method', start: 'top top', end: () => `+=${distance()}`, pin: '.method-pin', scrub: .9, invalidateOnRefresh: true,
        snap: { snapTo: 1 / (verbs.length - 1), duration: { min: .3, max: .8 }, delay: .08, ease: 'power3.inOut' },
        onUpdate: ({ progress }) => { methodIndex = Math.round(progress * (verbs.length - 1)); },
        onLeave: () => { methodIndex = null; }, onLeaveBack: () => { methodIndex = null; },
      },
    });
    return () => { methodIndex = null; };
  });

}

/* ---------- início ---------- */

function start() {
  if (motion) buildMotion(); else fitAll();
  renderSim();
  moveSimToken(true);

  const refresh = () => {
    placeGates();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    updateChrome(max > 0 ? window.scrollY / max : 0);
  };

  if (hasGsap) {
    gates.forEach((g) => { g._st = ScrollTrigger.create({ trigger: g._section, start: 'top top' }); });
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: ({ progress }) => updateChrome(progress) });
    ScrollTrigger.addEventListener('refresh', refresh);
    ScrollTrigger.refresh();
  } else {
    window.addEventListener('scroll', refresh, { passive: true });
  }
  refresh();

  let width = window.innerWidth;
  let timer;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (window.ScrollTrigger?.isTouch && window.innerWidth === width) return; // barra do navegador no celular
      width = window.innerWidth;
      fitAll();
      moveSimToken(true);
      if (hasGsap) ScrollTrigger.refresh(); else refresh();
    }, 180);
  });
}

(document.fonts?.ready ?? Promise.resolve()).then(start);
