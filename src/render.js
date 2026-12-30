import { ui, stops, skills, links } from './content.js';
import { titles } from './demos.js';
import { stamp, postmark } from './stamps.js';
import { clock } from './trip.js';
const ul = (a) => a.length ? `<ul class="points">${a.map((p) => `<li>${p}</li>`).join('')}</ul>` : '';
const downloads = import.meta.env?.VITE_PREVIEW !== '1'; // the one-file preview has no CV beside it, and its host blocks downloads
const cv = (lang) => downloads ? `<a class="btn" href="./Jaafar-Rezk-CV-${lang}.pdf" download>${ui[lang].cv}</a>` : '';

export function contact(lang) {
  const t = ui[lang];
  return `<div class="contact"><a class="mail" dir="ltr" href="mailto:${links.email}">${links.email}</a>
  <div class="row"><button class="btn" data-copy>${t.copy}</button><a class="btn" href="${links.linkedin}">LinkedIn</a><a class="btn" href="${links.github}">GitHub</a>${cv(lang)}</div></div>`;
}

// ---------- the pieces of a project; the panel stacks them, the page arranges them in columns
const head = (s, lang) => `<p class="org">${s[lang].org}<br>${s[lang].when}</p><h2>${s[lang].title}</h2>`;
const facts = (c) => c.facts ? `<dl class="facts">${c.facts.map(([n, l]) => `<div><dt dir="ltr">${n}</dt><dd>${l}</dd></div>`).join('')}</dl>` : '';
const bars = (c) => c.bars ? `<div class="bars">${c.bars.map(([l, a, b, u]) => { const m = Math.max(a, b); return `<div class="bar"><b>${l}</b><span class="was" style="--k:${a / m}"><i></i><bdi>${a} ${u}</bdi></span><span style="--k:${b / m}"><i></i><bdi>${b} ${u}</bdi></span></div>`; }).join('')}</div>` : '';
const demo = (s, lang) => titles[s.id] ? `<section class="demo" data-demo="${s.id}"><h3>${titles[s.id]}</h3><div></div><small>${ui[lang].tryNote}</small></section>` : '';
const repos = (c) => c.repos ? `<ul class="list repos">${c.repos.map(([n, d, u]) => `<li><a href="${u}">${n}</a><span>${d}</span></li>`).join('')}</ul>` : '';
const jobs = (c) => c.jobs ? `<ol class="list jobs">${c.jobs.map(([w, n, d]) => `<li><small>${w}</small><b>${n}</b><span>${d}</span></li>`).join('')}</ol>` : '';
const stack = (s, lang) => s.stack ? `<p class="stack"><b>${ui[lang].stack}</b> ${s.stack}</p>` : '';

export const stopPanel = (s, lang) => { const c = s[lang]; return `<header>${stamp(s.id)}<div>${head(s, lang)}</div></header><div class="in"><p class="lead">${c.lead}</p>${facts(c)}${bars(c)}${ul(c.points)}${demo(s, lang)}${repos(c)}${jobs(c)}${s.contact ? contact(lang) : ''}${stack(s, lang)}</div>`; };

// The end of a run, shown the way a tracing tool shows a request: one bar per leg of the journey.
export function donePanel(trip, lang) {
  const t = ui[lang], time = clock(trip.time), sign = (id) => stops.find((s) => s.id === id)[lang].sign;
  const note = trip.assisted ? t.assisted : trip.isRecord ? t.record : trip.previous ? t.slower(clock(trip.previous)) : '';
  return `<header><div><h2>${t.allDone}</h2><p class="lead">${t.allDoneText}</p></div></header><div class="in"><canvas id="card" role="img" aria-label="${t.postcardAlt(time)}"></canvas>
  <div class="row">${downloads ? `<button class="btn hot" data-save>${t.savePostcard}</button>` : ''}<button class="btn" data-again>${trip.isRecord || trip.previous ? t.race : t.again}</button></div>
  <section class="trace"><h3>${t.traceTitle(time)}</h3><ol>${trip.spans.map((s) => `<li><span>${sign(s.id)}</span><i style="--a:${s.from / trip.time};--b:${s.to / trip.time}"></i><bdi>${(s.to - s.from).toFixed(1)} s</bdi></li>`).join('')}</ol><p>${note} ${t.traceNote}</p></section>
  <a class="btn hot" href="mailto:${links.email}?subject=${encodeURIComponent(t.mailSubject(time))}&body=${encodeURIComponent(t.mailBody)}">${t.sendReply}</a>${contact(lang)}</div>`;
}

export const envelope = (lang) => { const t = ui[lang]; return `<div class="post">${stamp('post')}${postmark(t.city, '', true)}</div><h2>${t.introTitle}</h2><dl><div><dt>${t.from}</dt><dd>${t.fromWho}</dd></div><div><dt>${t.to}</dt><dd>${t.toWho}</dd></div></dl><p>${t.intro}</p><div class="go"><button class="btn hot" id="start">${t.start}</button><p class="keys"></p></div>`; };
export const tray = (done, fresh, lang) => stops.map((s) => { const d = done.get(s.id); return `<button data-go="${s.id}" class="${d ? 'done' : ''}${fresh === s.id ? ' fresh' : ''}"${d ? ` aria-label="${s[lang].sign}, ${ui[lang].delivered}"` : ''}><span>${stamp(s.id, { words: false })}${d ? postmark(ui[lang].city, d) : ''}</span><b>${s[lang].sign}</b></button>`; }).join('');

// ---------- the reading page
export const pageLinks = (lang) => stops.map((s) => `<a href="#read-${s.id}">${s[lang].sign}</a>`).join('');
export function page(lang) {
  const t = ui[lang], by = Object.fromEntries(stops.map((s) => [s.id, s]));
  const project = (s, extra) => { const c = s[lang]; return `<section id="read-${s.id}" class="c-${s.id} project"><div class="top">${stamp(s.id)}<div>${head(s, lang)}<p class="lead">${c.lead}</p>${facts(c)}</div></div>${extra}</section>`; };
  const system = (s) => project(s, `<div class="cols"><div>${bars(s[lang])}${ul(s[lang].points)}${stack(s, lang)}</div>${demo(s, lang)}</div>`);
  return `<header><div><p class="nogl" hidden>${t.noGl}</p><h1>${t.name.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h1><p class="role">${t.role}</p><p class="sum">${t.summary}</p><div class="row"><a class="btn hot" href="mailto:${links.email}">${t.mailMe}</a>${cv(lang)}<a class="btn" href="${links.github}">GitHub</a></div></div>
  <nav class="sheet" aria-label="Projects">${stops.map((s) => `<a href="#read-${s.id}" aria-label="${s[lang].sign}">${stamp(s.id)}</a>`).join('')}${postmark(t.city, '', true)}</nav></header>
  ${['hospital', 'cache', 'queue', 'ember', 'gym', 'law', 'lms'].map((id) => system(by[id])).join('')}
  ${project(by.souq, repos(by.souq[lang]) + stack(by.souq, lang))}
  ${project(by.road, jobs(by.road[lang]))}
  <section class="about"><div><h2>${t.skillsTitle}</h2><dl class="skills">${skills.map(([k, v]) => `<div><dt>${k[lang]}</dt><dd dir="ltr">${v}</dd></div>`).join('')}</dl></div><div><h2>${t.eduTitle}</h2>${ul(t.edu)}</div></section>
  <section class="invite"><div><h2>${t.postcardTitle}</h2><p>${t.postcardText}</p><button class="btn hot" data-mode="drive">${t.drive}</button></div></section>
  <footer id="read-post"><div class="letter"><div class="post">${stamp('post')}${postmark(t.city, '', true)}</div>${head(by.post, lang)}<p class="lead">${by.post[lang].lead}</p>${contact(lang)}</div></footer>`;
}
