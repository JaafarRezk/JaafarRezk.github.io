// Small working models of the real systems. The logic is separate from the drawing so it can be tested: npm test
export class LRU {
  constructor(size) { this.size = size; this.map = new Map(); }
  get(k) { if (!this.map.has(k)) return; const v = this.map.get(k); this.map.delete(k); this.map.set(k, v); return v; }
  set(k, v) { this.map.delete(k); this.map.set(k, v); if (this.map.size > this.size) this.map.delete(this.map.keys().next().value); }
}
export class Search { // memory, then Redis, then the AI service
  constructor() { this.memory = new LRU(3); this.redis = new Map(); this.total = 0; this.ai = 0; this.down = false; }
  find(q) {
    this.total++;
    if (this.memory.get(q)) return 0;
    if (!this.down && this.redis.has(q)) { this.memory.set(q, true); return 1; }
    this.ai++; if (!this.down) this.redis.set(q, true); this.memory.set(q, true); return 2;
  }
  restart() { this.memory = new LRU(3); }
}
export const RULES = { // business event -> logical accounts, the way the posting engine is configured
  'Invoice a patient': ['Patient receivables', 'Service revenue', 120000],
  'Take a cash payment': ['Cash', 'Patient receivables', 80000],
  'Receive medicine': ['Inventory', 'Suppliers payable', 45000],
  'Run payroll': ['Salaries expense', 'Salaries payable', 60000],
};
export class Ledger {
  constructor() { this.entries = []; }
  add(e) { const x = Object.freeze({ no: `JV-${String(this.entries.length + 1).padStart(4, '0')}`, ...e }); this.entries.push(x); return x; }
  post(event) { const [debit, credit, amount] = RULES[event]; return this.add({ event, debit, credit, amount }); }
  reversed(no) { return this.entries.some((e) => e.reverses === no); }
  reverse(no) { const e = this.entries.find((x) => x.no === no); if (!e || e.reverses || this.reversed(no)) return null; return this.add({ event: `Reversal of ${no}`, debit: e.credit, credit: e.debit, amount: e.amount, reverses: no }); }
  balances() { const b = {}; for (const e of this.entries) { b[e.debit] = (b[e.debit] ?? 0) + e.amount; b[e.credit] = (b[e.credit] ?? 0) - e.amount; } return b; }
}
export const split = (cents, n) => Array.from({ length: n }, (_, i) => Math.floor(cents / n) + (i < cents % n ? 1 : 0));

const money = (c) => (c / 100).toFixed(2), num = (n) => n.toLocaleString('en-US');
const btn = (act, label, off) => `<button class="btn" data-act="${act}"${off ? ' disabled' : ''}>${label}</button>`;
const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

const demos = {
  cache(el) {
    const s = new Search(), terms = ['Cardiologist', 'Dentist', 'Neurologist', 'Paediatrician', 'Surgeon']; let last = null, note = 'Search for a doctor, then search for the same one again.';
    const draw = () => {
      const rows = [['Memory (LRU)', [...s.memory.map.keys()].reverse().join(', '), 'holds the last 3'], ['Redis', s.down ? 'unplugged' : [...s.redis.keys()].join(', '), s.down ? '' : 'survives a restart'], ['AI service', `${s.ai} ${s.ai === 1 ? 'call' : 'calls'} so far`, '']];
      el.innerHTML = `<div class="row">${terms.map((t) => btn(t, t)).join('')}</div>
      <ol class="hops">${rows.map(([n, v, h], i) => `<li class="${last === null ? '' : i < last ? 'miss' : i === last ? 'hit' : ''}"><b>${n}</b><em>${last === null ? '' : i === 1 && s.down && last === 2 ? 'offline' : i < last ? 'miss' : i === last ? 'answered here' : 'not asked'}</em><span>${v || 'empty'}${h ? ` <small>(${h})</small>` : ''}</span></li>`).join('')}</ol>
      <p role="status">${note}</p><div class="row">${btn('restart', 'Restart the server')}${btn('redis', s.down ? 'Plug Redis back in' : 'Unplug Redis')}</div>`;
    };
    draw(); emit('redis', false); return (a) => {
      if (a === 'restart') { s.restart(); last = null; note = s.down ? 'Memory is empty and Redis is unplugged, so every search is new again.' : 'Memory is empty, but Redis still remembers. Search again to see it.'; } else if (a === 'redis') { s.down = !s.down; last = null; emit('redis', s.down); note = s.down ? 'Redis is gone. Searches still work, but whatever memory has forgotten now costs an AI call.' : 'Redis is back, with everything it knew before.'; } else { last = s.find(a); note = `${s.total - s.ai} of ${s.total} answered without calling the AI.`; emit('trace', last); } draw();
    };
  },
  hospital(el) {
    const l = new Ledger(); l.post('Invoice a patient'); l.post('Take a cash payment'); let note = 'Post an event, then try to change it afterwards.';
    const draw = () => {
      const b = Object.entries(l.balances()).filter(([, v]) => v), dr = b.reduce((t, [, v]) => t + Math.max(v, 0), 0), cr = b.reduce((t, [, v]) => t + Math.max(-v, 0), 0);
      el.innerHTML = `<div class="row">${Object.keys(RULES).map((k) => btn(k, k)).join('')}</div>
      <ol class="journal">${l.entries.slice(-3).reverse().map((e) => `<li><p><b>${e.no}</b> ${e.event}</p><p class="line"><span>${e.debit}</span><span>${num(e.amount)}</span><i></i></p><p class="line"><span class="cr">${e.credit}</span><i></i><span>${num(e.amount)}</span></p><div class="row">${btn(`edit:${e.no}`, 'Edit')}${e.reverses ? '' : btn(`rev:${e.no}`, l.reversed(e.no) ? 'Reversed' : 'Reverse', l.reversed(e.no))}</div></li>`).join('')}</ol>
      <p role="status">${note}</p><p class="total">Debits ${num(dr)} = Credits ${num(cr)}</p>`;
    };
    draw(); return (a) => {
      const [k, no] = a.split(':');
      if (k === 'edit') note = `Refused. ${no} is posted, so it can never be edited. Reverse it instead.`; else if (k === 'rev') { const e = l.reverse(no); if (e) note = `${e.no} cancels ${no}. Both stay in the journal.`; } else { const e = l.post(k); note = `${e.no} posted. Debit and credit came from the account rules, not from the event.`; }
      draw();
    };
  },
  queue(el) {
    const N = 60, JOB = 500; let workers = 3, timer, jobs = [], runs = [];
    el.innerHTML = `<label>Workers: <output>3</output><input type="range" min="1" max="10" value="3"></label>${btn('go', 'Send 60 jobs')}<div class="jobs" aria-hidden="true">${'<i></i>'.repeat(N)}</div><p role="status">Each job takes half a second. Add workers and send the same burst again.</p><div class="runs"></div>`;
    const cells = el.querySelectorAll('.jobs i'), say = el.querySelector('[role=status]'), range = el.querySelector('input'), go = el.querySelector('button');
    range.oninput = () => { workers = +range.value; el.querySelector('output').textContent = workers; };
    return () => {
      const start = performance.now(), w = workers; jobs = Array(N).fill(0); let next = 0; const busy = []; go.disabled = range.disabled = true; emit('burst', w);
      const step = () => {
        if (!el.isConnected) return clearInterval(timer); const now = performance.now();
        for (let i = busy.length - 1; i >= 0; i--) if (now >= busy[i].end) { const j = busy[i]; jobs[j.id] = 2; if (next < N) { busy[i] = { id: next, end: j.end + JOB }; jobs[next++] = 1; } else busy.splice(i, 1); }
        while (busy.length < w && next < N) { jobs[next] = 1; busy.push({ id: next++, end: now + JOB }); }
        cells.forEach((c, i) => { c.className = ['', 'work', 'done'][jobs[i]]; });
        if (!busy.length) { clearInterval(timer); emit('burst', 0); const t = (now - start) / 1000; runs = [...runs.filter((r) => r[0] !== w), [w, t]].sort((a, b) => a[0] - b[0]); const m = Math.max(...runs.map((r) => r[1])); say.textContent = `Queue empty after ${t.toFixed(1)} seconds with ${w} ${w === 1 ? 'worker' : 'workers'}.`; el.querySelector('.runs').innerHTML = runs.map(([k, v]) => `<div class="bar"><span style="--k:${v / m}"><i></i><bdi>${v.toFixed(1)} s</bdi></span>${k} ${k === 1 ? 'worker' : 'workers'}</div>`).join(''); go.disabled = range.disabled = false; } else say.textContent = `${jobs.filter((x) => !x).length} waiting, ${busy.length} running`;
      }; clearInterval(timer); timer = setInterval(step, 50); step();
    };
  },
  ember(el) {
    const menu = { Coffee: 325, Kunafa: 510, 'Mixed grill': 1465 }; let bill = { Coffee: 1, Kunafa: 0, 'Mixed grill': 1 }, n = 3;
    const draw = () => {
      const total = Object.entries(bill).reduce((t, [k, q]) => t + q * menu[k], 0), s = split(total, n), naive = Math.round(total / n) * n, off = naive - total;
      el.innerHTML = `<div class="row">${Object.entries(menu).map(([k, p]) => btn(k, `Add ${k} ${money(p)}`)).join('')}</div>
      <p class="total">Bill ${money(total)} <small>${Object.entries(bill).filter(([, q]) => q).map(([k, q]) => `${q} × ${k}`).join(', ')}</small></p>
      <div class="row people">${btn('-', 'Fewer people', n < 3)}<b>${n} people</b>${btn('+', 'More people', n > 6)}</div>
      <ol class="shares">${s.map((c) => `<li>${money(c)}</li>`).join('')}</ol>
      <p role="status">${off ? `Rounding each share would ${off > 0 ? 'overcharge' : 'lose'} ${money(Math.abs(off))}. ` : 'This one divides evenly. '}Counting in whole cents, the shares add up to exactly ${money(s.reduce((a, b) => a + b, 0))}.</p>`;
    };
    draw(); return (a) => { if (a === '+') n = Math.min(7, n + 1); else if (a === '-') n = Math.max(2, n - 1); else bill[a]++; draw(); };
  },
};
export const titles = { cache: 'Trace a search', hospital: 'Post to the ledger', queue: 'Drain the queue', ember: 'Split the bill' };
export function mountDemos(root) {
  root.querySelectorAll('[data-demo]').forEach((d) => { const body = d.querySelector('div'), act = demos[d.dataset.demo](body); d.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const key = b.dataset.act; act(key); if (!b.isConnected) (body.querySelector(`[data-act="${CSS.escape(key)}"]:not(:disabled)`) ?? body.querySelector('button'))?.focus({ preventScroll: true }); }); });
}
