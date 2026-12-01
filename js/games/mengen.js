// Recheninsel: Mengen auf einen Blick erkennen (Würfel- und Fünferbilder) und Zahlen vergleichen (<, =, >).
import { INK, rnd, shuffle, wait } from '../engine/util.js';
import { P, NUMWORDS } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { frameSvg } from './rechnen.js';

/* ---------- Bilder ---------- */

// Augen auf dem Würfel (Raster 0–2 in beide Richtungen)
const PIPS = {
  1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};
function dieSvg(n) {
  const pips = PIPS[n].map(([x, y]) => `<circle cx="${25 + x * 25}" cy="${25 + y * 25}" r="9" fill="${INK}"/>`).join('');
  return `<svg class="die-svg" viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="${INK}" stroke-width="5"/>${pips}</svg>`;
}
/** Zehnerfeld: oben fünf, unten fünf – die Kraft der Fünf hilft beim schnellen Sehen. */
function feldSvg(n) {
  let s = '';
  for (let k = 0; k < 10; k++) {
    const x = 8 + (k % 5) * 46, y = 8 + Math.floor(k / 5) * 46;
    s += `<rect x="${x}" y="${y}" width="42" height="42" rx="8" fill="#f6e6c4" stroke="${INK}" stroke-width="3"/>`;
    if (k < n) s += `<circle cx="${x + 21}" cy="${y + 21}" r="14" fill="#ea4630" stroke="${INK}" stroke-width="3"/>`;
  }
  return `<svg class="feld-svg" viewBox="0 0 242 100" aria-hidden="true">${s}</svg>`;
}

/* ---------- Aufgaben ---------- */

/** Blitzblick: zuerst ein Würfel, dann das Zehnerfeld, am Schluss zwei Würfel zusammen. */
function makeBlitz(n = 8) {
  const out = [], seen = new Set();
  for (let guard = 0; out.length < n && guard < 300; guard++) {
    const i = out.length;
    let t;
    if (i < 3) t = { mode: 'wuerfel', dice: [rnd(2, 6)] };
    else if (i < 6) t = { mode: 'feld', n: rnd(4, 10) };
    else { const a = rnd(2, 6); t = { mode: 'zwei', dice: [a, rnd(2, Math.min(6, 10 - a))] }; }
    t.answer = t.dice ? t.dice.reduce((x, y) => x + y, 0) : t.n;
    const key = t.mode + t.answer;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...t, kind: 'blitz-' + t.mode });
  }
  return out;
}

/** Vergleichen: zuerst bis 10 mit Punkten, dann bis 20; zweimal sind beide gleich. */
function makeVergleich(n = 8) {
  const out = [], seen = new Set();
  for (let guard = 0; out.length < n && guard < 300; guard++) {
    const i = out.length, max = i < 3 ? 10 : 20;
    const a = rnd(i < 3 ? 1 : 5, max);
    const b = i === 2 || i === 6 ? a : rnd(i < 3 ? 1 : 5, max);
    if (a === b && i !== 2 && i !== 6) continue;
    // Später auch knapp daneben (12 und 13), da muss man genau hinschauen.
    if (i >= 4 && i !== 6 && Math.abs(a - b) > 4) continue;
    const key = a + ':' + b;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'vergleich', a, b, dots: i < 3, answer: a < b ? '<' : a > b ? '>' : '=' });
  }
  return out;
}

/* ---------- Ansichten ---------- */

const numKeys = max => `<div class="num-row">${Array.from({ length: max }, (_, k) => `<button class="key" data-k="${k + 1}">${k + 1}</button>`).join('')}</div>`;

function mountBlitz(root, t, api) {
  const pic = t.mode === 'feld' ? feldSvg(t.n) : t.dice.map(dieSvg).join('');
  root.innerHTML = `<div class="blitz">
    <div class="blitz-board panel ${t.mode}"><div class="blitz-pic">${pic}</div><div class="blitz-cover"></div></div>
    ${numKeys(10)}
  </div>`;
  const board = root.querySelector('.blitz-board');
  const keys = [...root.querySelectorAll('.num-row .key')];
  // Bis das Tuch zum ersten Mal aufgeht, sind die Tasten sichtbar gesperrt (nicht stumm ignoriert).
  keys.forEach(k => { k.disabled = true; });
  let tries = 0, locked = false, flashId = 0;
  // Kurz zeigen, dann zudecken. Beim zweiten Mal etwas länger. Antworten darf man schon, solange er offen ist.
  async function flash(ms) {
    const id = ++flashId;
    board.classList.add('open');
    keys.forEach(k => { if (!k.classList.contains('no')) k.disabled = false; });
    await wait(ms);
    if (!api.alive() || locked || id !== flashId) return;
    board.classList.remove('open');
  }
  api.ready.then(() => { if (api.alive()) flash(t.mode === 'zwei' ? 1700 : t.mode === 'feld' ? 1400 : 1200); });

  root.querySelector('.num-row').addEventListener('click', async e => {
    const key = e.target.closest('.key');
    if (!key || locked || key.disabled) return;
    if (Number(key.dataset.k) === t.answer) {
      locked = true;
      key.classList.add('ok');
      board.classList.add('open');
      await api.correct({ target: key, say: NUMWORDS[t.answer] });
      api.done(tries === 0);
      return;
    }
    tries++;
    key.classList.add('no');
    key.disabled = true;
    if (tries < 2) {
      api.wrong({ target: key, say: P('blitz_hint') });
      board.classList.remove('open');
      flashId++;
      await wait(900);
      if (api.alive() && !locked) flash(2400);
      return;
    }
    locked = true;
    sfx('wrong');
    board.classList.add('open');
    root.querySelector(`.key[data-k="${t.answer}"]`).classList.add('ok');
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

function mountVergleich(root, t, api) {
  const side = v => `<div class="vg-side"><div class="vg-num panel">${v}</div><div class="vg-dots${t.dots ? '' : ' is-hidden'}">${t.dots ? feldSvg(v) : frameSvg({ a: v, b: 0, op: '+', hide: 'c' })}</div></div>`;
  root.innerHTML = `<div class="vergleich">
    <div class="vg-row">${side(t.a)}<span class="slot vg-slot"></span>${side(t.b)}</div>
    <div class="vg-keys">${['<', '=', '>'].map(c => `<button class="key vg-key" data-k="${c}">${c}</button>`).join('')}</div>
  </div>`;
  const slot = root.querySelector('.vg-slot');
  let tries = 0, locked = false;
  root.querySelector('.vg-keys').addEventListener('click', async e => {
    const key = e.target.closest('.vg-key');
    if (!key || locked) return;
    if (key.dataset.k === t.answer) {
      locked = true;
      slot.textContent = t.answer;
      slot.classList.add('filled', 'ok');
      await api.correct({ target: slot });
      api.done(tries === 0);
      return;
    }
    tries++;
    // Als Hilfe die Mengen zeigen (bis 20 im Rechenschiffchen)
    root.querySelectorAll('.vg-dots').forEach(d => d.classList.remove('is-hidden'));
    if (tries < 2) {
      key.classList.add('no');
      api.wrong({ target: key, say: P('vergleich_hint') });
      return;
    }
    locked = true;
    sfx('wrong');
    slot.textContent = t.answer;
    slot.classList.add('filled', 'shown');
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

/* ---------- Schnittstelle für die Runde ---------- */

const INTRO = { 'blitz-wuerfel': 'blitz_intro', 'blitz-feld': 'blitz_feld', 'blitz-zwei': 'blitz_zwei', vergleich: 'vergleich_intro' };

export const mengen = {
  intro: (opts, t) => P(INTRO[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label: t => (t.kind === 'vergleich' ? `${t.a} ${t.answer} ${t.b}`
    : `${t.answer} Punkte (${t.mode === 'feld' ? 'Zehnerfeld' : t.mode === 'zwei' ? 'zwei Würfel' : 'Würfel'})`),
  makeTasks({ kind, n }) {
    return kind === 'vergleich' ? makeVergleich(n) : makeBlitz(n);
  },
  mount(root, t, api) {
    return t.kind === 'vergleich' ? mountVergleich(root, t, api) : mountBlitz(root, t, api);
  },
};
