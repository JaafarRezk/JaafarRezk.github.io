import { ui, stops, skills, links } from './content.js';
import { titles } from './demos.js';
const ul = (a) => a.length ? `<ul>${a.map((p) => `<li>${p}</li>`).join('')}</ul>` : '';
const showCv = import.meta.env?.VITE_PREVIEW !== '1';

export function contact(lang) {
  const t = ui[lang];
  return `<div class="contact"><a class="mail" dir="ltr" href="mailto:${links.email}">${links.email}</a>
  <div class="row"><button class="btn" data-copy>${t.copy}</button><a class="btn" href="${links.linkedin}">LinkedIn</a><a class="btn" href="${links.github}">GitHub</a>${showCv ? `<a class="btn" href="./Jaafar-Rezk-CV-${lang}.pdf" download>${t.cv}</a>` : ''}</div></div>`;
}
export function stopBody(s, lang) {
  const c = s[lang];
  const bars = c.bars?.map(([l, a, b, u]) => {
    const m = Math.max(a, b);
    return `<div class="bar"><b>${l}</b><span class="was" style="--k:${a / m}"><i></i><bdi>${a} ${u}</bdi></span><span style="--k:${b / m}"><i></i><bdi>${b} ${u}</bdi></span></div>`;
  }).join('') ?? '';
  return `<p class="lead">${c.lead}</p>
  ${c.facts ? `<dl class="facts">${c.facts.map(([n, l]) => `<div><dt dir="ltr">${n}</dt><dd>${l}</dd></div>`).join('')}</dl>` : ''}
  ${bars ? `<div class="bars">${bars}</div>` : ''}${ul(c.points)}
  ${titles[s.id] ? `<section class="demo" data-demo="${s.id}"><h3>${titles[s.id]}</h3><div></div><small>${ui[lang].tryNote}</small></section>` : ''}
  ${c.repos ? `<ul class="list">${c.repos.map(([n, d, u]) => `<li><a href="${u}">${n}</a><span>${d}</span></li>`).join('')}</ul>` : ''}
  ${c.jobs ? `<ol class="list">${c.jobs.map(([w, n, d]) => `<li><b>${n}</b><small>${w}</small><span>${d}</span></li>`).join('')}</ol>` : ''}
  ${s.contact ? contact(lang) : ''}
  ${s.stack ? `<p class="stack"><b>${ui[lang].stack}</b> ${s.stack}</p>` : ''}`;
}
export const stopHead = (s, lang, h = 'h2') => `<p class="org">${s[lang].org}<br>${s[lang].when}</p><${h}>${s[lang].title}</${h}>`;

export function page(lang) {
  const t = ui[lang];
  return `<header><div><p class="nogl" hidden>${t.noGl}</p><h1>${t.name}</h1><p class="role">${t.role}</p><p class="sum">${t.summary}</p><div class="row"><a class="btn hot" href="mailto:${links.email}">${t.mailMe}</a>${showCv ? `<a class="btn" href="./Jaafar-Rezk-CV-${lang}.pdf" download>${t.cv}</a>` : ''}<a class="btn" href="${links.github}">GitHub</a></div></div><div class="shot" role="img" aria-label="The city at night: a red delivery van drives past the name Jaafar Rezk in large letters"></div></header>
  <nav aria-label="Projects">${stops.map((s) => `<a href="#read-${s.id}">${s[lang].sign}</a>`).join('')}</nav>
  ${stops.filter((s) => !s.contact).map((s) => `<section id="read-${s.id}"><div>${stopHead(s, lang)}</div><div>${stopBody(s, lang)}</div></section>`).join('')}
  <section><div><h2>${t.skillsTitle}</h2></div><dl class="skills">${skills.map(([k, v]) => `<div><dt>${k[lang]}</dt><dd dir="ltr">${v}</dd></div>`).join('')}</dl></section>
  <section><div><h2>${t.eduTitle}</h2></div><div>${ul(t.edu)}</div></section>
  <footer id="read-post">${stops.filter((s) => s.contact).map((s) => `<div>${stopHead(s, lang)}</div><div>${stopBody(s, lang)}</div>`).join('')}</footer>`;
}
