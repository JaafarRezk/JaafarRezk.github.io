import { ui, stops, links } from './content.js';
import { page, pageLinks, stopPanel, donePanel, envelope, tray } from './render.js';
import { mountDemos } from './demos.js';
import { sound } from './audio.js';
import { clock } from './trip.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, lang = 'en', t = ui[lang];
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const damascus = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format();
const hour = parseInt(damascus(), 10);

// S is shared with the city. light: 0 day, 1 sunset, 2 night, and it starts as it is in Damascus right now.
const S = { light: hour >= 7 && hour < 16 ? 0 : hour >= 5 && hour < 19 ? 1 : 2, started: false, near: null, current: null, done: new Map() };
let game = null, booting = null, noGl = false;

// ---------- interface
function fillText() {
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t[e.dataset.t]; });
  $('#intro').innerHTML = envelope(lang); $('.keys').textContent = touch ? t.touch : t.keys;
  $('#page').innerHTML = page(lang); $('#links').innerHTML = pageLinks(lang); mountDemos($('#page')); $('.nogl').hidden = !noGl;
  $('#stops').ariaLabel = t.stops; drawLight(); drawStops(); drawPrompt(); tellTime(); setInterval(tellTime, 15000);
}
function tellTime() { const now = damascus(); document.querySelectorAll('[data-clock]').forEach((e) => { e.textContent = now; }); }
function drawLight() { const b = $('#light'); b.textContent = t.lights[S.light]; b.ariaLabel = `${t.lights[S.light]}. ${t.lightHint}`; }
function nextLight() { S.light = (S.light + 1) % 3; drawLight(); }
function drawStops(fresh) { if (fresh) S.done.set(fresh, damascus()); $('#stops').innerHTML = tray(S.done, fresh, lang); }
function drawPrompt() {
  const busy = !!S.current || !S.started, p = $('#prompt'); $('#pad').hidden = !touch || busy; p.hidden = !S.near || busy;
  if (S.near) p.innerHTML = `${t.open}: ${S.near[lang].sign}${touch ? '' : '<small>Enter</small>'}`;
}
function openPanel(s) {
  S.current = s; const p = $('#panel'), end = s === 'done';
  p.className = end ? 'c-done' : `c-${s.id}`; p.innerHTML = `<div class="x"><button class="btn" data-close>${t.close}</button></div>${end ? donePanel(game.trip, lang) : stopPanel(s, lang)}`; mountDemos(p);
  if (end) import('./postcard.js').then((m) => $('#card') && m.drawPostcard($('#card'), game.trip, { cat: game.trip.cat }));
  p.hidden = false; root.classList.add('paneled'); p.scrollTop = 0; p.focus(); drawPrompt();
}
function closePanel() { S.current = null; $('#panel').hidden = true; root.classList.remove('paneled'); drawPrompt(); if ($('#panel').contains(document.activeElement)) document.activeElement.blur(); }
let toastTimer; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2200); }
function begin() { if (S.started) return; S.started = true; root.classList.add('driving'); $('#intro').hidden = true; drawPrompt(); }
function race(r) { const e = $('#race'); e.hidden = !r; if (r) e.textContent = t.raceClock(clock(r.now), clock(r.time)); }
function savePostcard() { $('#card').toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'postcard-from-jaafar-rezk.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }

const hooks = { begin, open: openPanel, close: closePanel, prompt: drawPrompt, stops: drawStops, light: nextLight, toast, race };
async function mode() {
  const read = location.hash.startsWith('#read') || noGl; root.classList.toggle('reading', read);
  if (read) { if (location.hash.length > 5) document.getElementById(location.hash.slice(1))?.scrollIntoView(); return; }
  try { game ??= await (booting ??= import('./game.js').then((m) => m.boot(S, hooks, { touch, calm, lang }))); } catch (e) { console.warn('3D view unavailable:', e); noGl = true; root.classList.add('reading'); $('.nogl').hidden = false; document.querySelectorAll('[data-mode=drive]').forEach((b) => { b.hidden = true; }); }
}
addEventListener('hashchange', mode);
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.mode) { location.hash = d.mode === 'read' ? 'read' : ''; scrollTo(0, 0); }
  else if ('close' in d) closePanel();
  else if ('copy' in d) { try { await navigator.clipboard.writeText(links.email); b.textContent = t.copied; } catch { getSelection().selectAllChildren(b.closest('.contact').querySelector('.mail')); } }
  else if ('save' in d) savePostcard();
  else if ('again' in d) { closePanel(); game.restart(); }
  else if (d.go) { begin(); game?.go(stops.find((s) => s.id === d.go)); }
  else if (b.id === 'start') { begin(); b.blur(); }
  else if (b.id === 'prompt') openPanel(S.near);
  else if (b.id === 'light') { nextLight(); b.blur(); }
  else if (b.id === 'sound') { const on = sound.toggle(); b.ariaPressed = on; b.textContent = t[on ? 'soundOn' : 'soundOff']; b.blur(); }
});
if (touch) $('#pad').prepend($('#sound')); // the top bar has no room for it on phones
fillText(); mode();
