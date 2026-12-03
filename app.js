(() => {
'use strict';

/* ---------------- i18n ---------------- */
const STR = {
  ar: {
    title: 'عجلة الحظ',
    setupTitle: 'جهّز عجلتك',
    countLabel: 'عدد الاختيارات',
    start: 'دوّر العجلة 🎡',
    hint: 'اكتب الاختيارات واضغط Enter للتدوير',
    spin: 'دوّر',
    spinning: 'بتدور…',
    winnerIs: '🎉 الفائز 🎉',
    again: 'دوّر تاني',
    edit: 'عدّل الاختيارات',
    opt: i => 'اختيار ' + i,
    offline: 'يشتغل أوفلاين بعد أول فتحة',
    langBtn: 'EN',
    docTitle: 'عجلة الحظ | Spin the Wheel'
  },
  en: {
    title: 'Spin the Wheel',
    setupTitle: 'Set up your wheel',
    countLabel: 'Number of options',
    start: 'Spin the wheel 🎡',
    hint: 'Type the options and press Enter to spin',
    spin: 'Spin',
    spinning: 'Spinning…',
    winnerIs: '🎉 Winner 🎉',
    again: 'Spin again',
    edit: 'Edit options',
    opt: i => 'Option ' + i,
    offline: 'Works offline after the first load',
    langBtn: 'عربي',
    docTitle: 'Spin the Wheel | عجلة الحظ'
  }
};

const COLORS = ['#ef4444','#f97316','#f59e0b','#84cc16','#22c55e','#14b8a6',
                '#06b6d4','#3b82f6','#8b5cf6','#d946ef','#ec4899','#f43f5e'];
const MIN_SEG = 2, MAX_SEG = 12;

/* ---------------- state ---------------- */
let lang = localStorage.getItem('sw-lang') || 'ar';
let count = parseInt(localStorage.getItem('sw-count') || '6', 10);
if (isNaN(count) || count < MIN_SEG || count > MAX_SEG) count = 6;
let values = [];
try { values = JSON.parse(localStorage.getItem('sw-values') || '[]'); } catch (e) { values = []; }
if (!Array.isArray(values)) values = [];
let segments = [];
let rotation = 0;
let spinning = false;
let muted = localStorage.getItem('sw-muted') === '1';

/* ---------------- dom ---------------- */
const $ = id => document.getElementById(id);
const setupScreen = $('setup-screen'), wheelScreen = $('wheel-screen');
const inputsBox = $('inputs'), countValue = $('count-value');
const wheelWrap = $('wheel-wrap'), canvas = $('wheel');
const spinBtn = $('spin-btn'), startBtn = $('start-btn');
const overlay = $('winner-overlay'), winnerName = $('winner-name');
const ctx = canvas.getContext('2d');
const t = k => STR[lang][k];

/* ---------------- audio ---------------- */
const audio = (() => {
  let ac = null;
  function ensure() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    }
    if (ac && ac.state === 'suspended') ac.resume();
  }
  function tick() {
    if (muted || !ac) return;
    const now = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1700, now);
    o.frequency.exponentialRampToValueAtTime(900, now + 0.03);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    o.connect(g); g.connect(ac.destination);
    o.start(now); o.stop(now + 0.06);
  }
  function win() {
    if (muted || !ac) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const now = ac.currentTime + i * 0.11;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.6);
    });
  }
  return { ensure, tick, win };
})();

/* ---------------- confetti ---------------- */
const confetti = (() => {
  const cv = $('confetti'), c = cv.getContext('2d');
  let parts = [], running = false, spawnUntil = 0, raf = 0;
  function resize() {
    cv.width = window.innerWidth * (window.devicePixelRatio || 1);
    cv.height = window.innerHeight * (window.devicePixelRatio || 1);
    c.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
  }
  window.addEventListener('resize', () => { if (running) resize(); });
  function make(y0) {
    const w = window.innerWidth;
    return {
      x: Math.random() * w, y: y0 !== undefined ? y0 : -20 - Math.random() * 40,
      w: 6 + Math.random() * 7, h: 8 + Math.random() * 10,
      vy: 2.2 + Math.random() * 3.2, vx: -1 + Math.random() * 2,
      rot: Math.random() * Math.PI * 2, vr: -0.15 + Math.random() * 0.3,
      sway: Math.random() * Math.PI * 2, swaySpd: 0.03 + Math.random() * 0.05,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      circle: Math.random() < 0.3
    };
  }
  function loop(now) {
    if (now < spawnUntil) for (let i = 0; i < 5; i++) parts.push(make());
    c.clearRect(0, 0, window.innerWidth, window.innerHeight);
    parts = parts.filter(p => p.y < window.innerHeight + 30);
    for (const p of parts) {
      p.sway += p.swaySpd;
      p.x += p.vx + Math.sin(p.sway) * 1.1;
      p.y += p.vy;
      p.rot += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.color;
      if (p.circle) { c.beginPath(); c.arc(0, 0, p.w / 2, 0, Math.PI * 2); c.fill(); }
      else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.4 + Math.abs(Math.sin(p.sway)) * 0.6));
      c.restore();
    }
    if (parts.length) raf = requestAnimationFrame(loop);
    else { running = false; c.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }
  function start() {
    resize();
    spawnUntil = performance.now() + 2600;
    for (let i = 0; i < 170; i++) parts.push(make(-Math.random() * window.innerHeight * 0.4));
    if (!running) { running = true; raf = requestAnimationFrame(loop); }
  }
  function stop() { parts = []; spawnUntil = 0; }
  return { start, stop };
})();

/* ---------------- language ---------------- */
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('docTitle');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('lang-btn').textContent = t('langBtn');
  buildInputs();
  localStorage.setItem('sw-lang', lang);
}
$('lang-btn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); });

/* ---------------- sound toggle ---------------- */
function paintSound() { $('sound-btn').textContent = muted ? '🔇' : '🔊'; }
$('sound-btn').addEventListener('click', () => {
  muted = !muted;
  localStorage.setItem('sw-muted', muted ? '1' : '0');
  paintSound();
});

/* ---------------- setup screen ---------------- */
function buildInputs() {
  const cur = readInputs();
  inputsBox.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.maxLength = 40;
    inp.placeholder = t('opt')(i + 1);
    inp.value = cur[i] !== undefined ? cur[i] : (values[i] || '');
    inp.enterKeyHint = i === count - 1 ? 'go' : 'next';
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const list = inputsBox.querySelectorAll('input');
        if (i < list.length - 1) list[i + 1].focus();
        else startFromSetup();
      }
    });
    inputsBox.appendChild(inp);
  }
  countValue.textContent = count;
}
function readInputs() {
  return Array.from(inputsBox.querySelectorAll('input')).map(i => i.value);
}
function setCount(n) {
  values = readInputs();
  count = Math.min(MAX_SEG, Math.max(MIN_SEG, n));
  localStorage.setItem('sw-count', count);
  buildInputs();
}
$('count-minus').addEventListener('click', () => setCount(count - 1));
$('count-plus').addEventListener('click', () => setCount(count + 1));

function collectSegments() {
  const raw = readInputs();
  const out = [];
  for (let i = 0; i < count; i++) {
    const v = (raw[i] || '').trim();
    out.push(v || t('opt')(i + 1));
  }
  values = raw;
  localStorage.setItem('sw-values', JSON.stringify(raw));
  return out;
}

function startFromSetup() {
  segments = collectSegments();
  showWheel();
  setTimeout(spin, 450);
}
startBtn.addEventListener('click', startFromSetup);

/* ---------------- wheel ---------------- */
function sizeCanvas() {
  const box = wheelWrap.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(box.width * dpr);
  canvas.height = Math.round(box.width * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', () => { if (!wheelScreen.classList.contains('hidden')) { sizeCanvas(); drawWheel(rotation); } });

function drawWheel(rot) {
  const size = canvas.width / (window.devicePixelRatio || 1);
  const R = size / 2;
  const n = segments.length;
  const seg = (Math.PI * 2) / n;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(R, R);
  for (let i = 0; i < n; i++) {
    const a0 = i * seg - Math.PI / 2 + rot;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R - 2, a0, a0 + seg);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.rotate(a0 + seg / 2);
    // keep text upright: flip labels that point into the left half
    const flip = Math.cos(a0 + seg / 2) < 0;
    if (flip) ctx.rotate(Math.PI);
    ctx.textAlign = flip ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,.4)';
    ctx.shadowBlur = 3;
    let fs = Math.max(11, Math.min(21, 150 / n + 6));
    const maxW = R * 0.58;
    const label = segments[i];
    ctx.font = '700 ' + fs + 'px system-ui, Tahoma, Arial, sans-serif';
    while (fs > 9 && ctx.measureText(label).width > maxW) {
      fs -= 1;
      ctx.font = '700 ' + fs + 'px system-ui, Tahoma, Arial, sans-serif';
    }
    ctx.fillText(label, flip ? -R * 0.9 : R * 0.9, 0);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();
  ctx.restore();
}

function pointerIndex(rot) {
  const n = segments.length;
  const segDeg = 360 / n;
  const deg = (((-rot * 180 / Math.PI) % 360) + 360) % 360;
  return Math.floor(deg / segDeg) % n;
}

function spin() {
  if (spinning || segments.length < 2) return;
  spinning = true;
  audio.ensure();
  hideWinner();
  spinBtn.disabled = true;
  spinBtn.textContent = t('spinning');
  const startRot = rotation;
  const target = startRot + (5 + Math.random() * 3) * Math.PI * 2 + Math.random() * Math.PI * 2;
  const dur = 5000 + Math.random() * 1000;
  const t0 = performance.now();
  let lastIdx = pointerIndex(startRot);
  function frame(now) {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    rotation = startRot + (target - startRot) * e;
    drawWheel(rotation);
    const idx = pointerIndex(rotation);
    if (idx !== lastIdx) { lastIdx = idx; audio.tick(); }
    if (p < 1) requestAnimationFrame(frame);
    else finishSpin();
  }
  requestAnimationFrame(frame);
}

function finishSpin() {
  spinning = false;
  spinBtn.disabled = false;
  spinBtn.textContent = t('spin');
  const idx = pointerIndex(rotation);
  const n = segments.length;
  const seg = (Math.PI * 2) / n;
  const a = (idx + 0.5) * seg - Math.PI / 2 + rotation;
  const size = canvas.width / (window.devicePixelRatio || 1);
  const R = size / 2;
  const px = R + 0.62 * R * Math.cos(a);
  const py = R + 0.62 * R * Math.sin(a);
  wheelWrap.style.transformOrigin = px + 'px ' + py + 'px';
  wheelWrap.classList.add('zoomed');
  winnerName.textContent = segments[idx];
  audio.win();
  setTimeout(() => {
    overlay.classList.remove('hidden');
    requestAnimationFrame(() => overlay.classList.add('show'));
    confetti.start();
  }, 750);
}

function hideWinner() {
  overlay.classList.remove('show');
  overlay.classList.add('hidden');
  wheelWrap.classList.remove('zoomed');
  confetti.stop();
}

function showWheel() {
  setupScreen.classList.add('hidden');
  wheelScreen.classList.remove('hidden');
  overlay.classList.add('hidden');
  requestAnimationFrame(() => { sizeCanvas(); drawWheel(rotation); });
}
function showSetup() {
  hideWinner();
  wheelScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
  buildInputs();
}

spinBtn.addEventListener('click', spin);
$('edit-btn').addEventListener('click', showSetup);
$('overlay-edit-btn').addEventListener('click', showSetup);
$('again-btn').addEventListener('click', () => { hideWinner(); setTimeout(spin, 500); });

/* ---------------- boot ---------------- */
paintSound();
applyLang();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
