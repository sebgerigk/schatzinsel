// Recheninsel, zweiter Teil: Zahlenhaus, Nachbarzahlen, Zahlenseil, Zahlenmauer,
// Rechengeschichten und Geld (Franken und Rappen). Eingabe meist über die Zahlentasten;
// mehrere Lücken werden nacheinander gefüllt (die aktive leuchtet, antippen wählt eine andere).
import { INK, rnd, pick, shuffle, wait, burst } from '../engine/util.js';
import { P, content, NUMWORDS } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { picture } from '../art/pictures.js';
import { frameSvg } from './rechnen.js';

const INTRO = {
  haus: 'haus_intro', nachbarn: 'nachbarn_intro', strahl: 'strahl_intro', mauer: 'mauer_intro',
  geschichte: 'geschichte_intro', franken: 'franken_intro', bezahlen: 'bezahlen_intro', rappen: 'rappen_intro',
};
const HINT = {
  haus: 'haus_hint', nachbarn: 'nachbarn_hint', strahl: 'strahl_hint', mauer: 'mauer_hint',
  geschichte: 'calc_hint', franken: 'franken_hint', rappen: 'rappen_hint',
};

/* ---------- Aufgaben erzeugen ---------- */

/** n verschiedene Aufgaben aus einem Erzeuger (i = Nummer der Aufgabe, für steigende Schwierigkeit). */
function distinct(n, make) {
  const out = [], seen = new Set();
  for (let guard = 0; out.length < n && guard < 500; guard++) {
    const t = make(out.length);
    const key = JSON.stringify(t);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/** Zahlenhaus: Dachzahl und drei Stockwerke mit je zwei Zahlen, die zusammen die Dachzahl ergeben. */
function makeHaus(i) {
  const roof = i < 2 ? rnd(4, 7) : rnd(6, 10);
  const parts = shuffle(Array.from({ length: roof - 1 }, (_, k) => k + 1)).slice(0, Math.min(3, roof - 1));
  return { roof, floors: parts.map(a => ({ a, b: roof - a, hide: i < 2 || Math.random() < 0.6 ? 'b' : 'a' })) };
}

/** Nachbarzahlen: _ 13 _ (später auch 12 _ 14). */
function makeNachbarn(i) {
  const m = rnd(1, 19);
  const hide = i < 4 ? ['l', 'r'] : pick([['l', 'r'], ['m'], ['l'], ['r']]);
  return { m, hide };
}

/** Zahlenseil: abwechselnd „Wo ist die 13?" (antippen) und „Welche Zahl zeigt die Möwe?" (eintippen). */
function makeStrahl(i) {
  const easy = [0, 5, 10, 15, 20, 1, 9, 11, 19];
  const n = i < 2 ? pick(easy) : rnd(1, 19);
  return { n, mode: i % 2 ? 'read' : 'tap' };
}

/**
 * Zahlenmauer: unten drei Steine, darüber zwei, oben einer. Jeder Stein ist die Summe der beiden darunter.
 * Anfangs fehlen nur die oberen Steine, später auch ein Stein weiter unten.
 */
function makeMauer(i) {
  const bottom = [rnd(1, 6), rnd(1, 6), rnd(1, 6)];
  const mid = [bottom[0] + bottom[1], bottom[1] + bottom[2]];
  const top = mid[0] + mid[1];
  const pattern = i < 3 ? 'oben' : pick(['unten', 'rechts']);
  // Was fehlt: [Reihe, Platz]; Reihe 0 = unten
  const hide = {
    oben: [[1, 0], [1, 1], [2, 0]],
    unten: [[0, 1], [2, 0]],          // mittlerer Stein unten: aus dem Stein darüber ablesbar
    rechts: [[1, 1], [0, 2]],         // rechter Stein in der Mitte (oben minus links), dann unten rechts
  }[pattern];
  return { rows: [bottom, mid, [top]], hide };
}

/** Franken: ein paar Münzen und Scheine, zusammen höchstens 20 Franken. */
function makeFranken(i) {
  const values = i < 3 ? [1, 2, 5] : [1, 2, 5, 10, 20];
  for (;;) {
    const k = rnd(2, i < 3 ? 4 : 5);
    const money = Array.from({ length: k }, () => pick(values)).sort((a, b) => b - a);
    const sum = money.reduce((a, b) => a + b, 0);
    if (sum <= (i < 3 ? 12 : 20) && sum >= 3) return { money, sum };
  }
}

/** Rappen: 10-, 20- und 50-Rappen-Stücke, zusammen höchstens 90 Rappen. */
function makeRappen() {
  for (;;) {
    const money = Array.from({ length: rnd(2, 5) }, () => pick([10, 10, 20, 20, 50])).sort((a, b) => b - a);
    const sum = money.reduce((a, b) => a + b, 0);
    if (sum <= 90) return { money, sum };
  }
}

/** Bezahlen: Ein Ding aus dem Hafenladen kostet 3 bis 20 Franken. */
const SHOP = ['apfel', 'ball', 'hut', 'eis', 'banane', 'brot', 'kuchen', 'buch', 'schal', 'schirm', 'tasche', 'lampe', 'kerze', 'brille', 'becher', 'koffer', 'puppe', 'schuh', 'eimer', 'kaese'];
function makeBezahlen(i) {
  const word = pick(content.words.filter(w => SHOP.includes(w.pic)));
  return { pic: word.pic, name: word.w, price: i < 2 ? rnd(3, 9) : rnd(6, 20) };
}

/* ---------- Grafik: Franken und Rappen ---------- */

const COIN_SIZE = { 1: 0.8, 2: 0.92, 5: 1.08, r10: 0.72, r20: 0.78, r50: 0.66 };

/** Eine Schweizer Münze (vereinfacht): silbern, mit Wert und Einheit. */
export function coin(value, unit = 'Fr.') {
  const s = COIN_SIZE[unit === 'Fr.' ? value : 'r' + value] || 0.8;
  const label = String(value);
  return `<svg class="money coin" viewBox="0 0 100 100" style="--s:${s}" aria-label="${value} ${unit === 'Fr.' ? 'Franken' : 'Rappen'}">
    <circle cx="50" cy="50" r="46" fill="#d7dce3" stroke="${INK}" stroke-width="4"/>
    <circle cx="50" cy="50" r="37" fill="#eef1f5" stroke="#9aa3ae" stroke-width="3" stroke-dasharray="2 5"/>
    <path d="M28 30 Q38 20 52 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <text x="50" y="${unit === 'Fr.' ? 58 : 56}" text-anchor="middle" font-size="${label.length > 1 ? 34 : 42}" font-weight="900" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${label}</text>
    <text x="50" y="78" text-anchor="middle" font-size="15" font-weight="800" fill="#59616b" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${unit}</text>
  </svg>`;
}

/** Ein Schein (10 Franken gelb, 20 Franken rot, wie die echten). */
export function note(value) {
  const color = value === 10 ? '#f4cf47' : '#e8634f';
  return `<svg class="money note" viewBox="0 0 170 92" aria-label="${value} Franken">
    <rect x="3" y="3" width="164" height="86" rx="10" fill="${color}" stroke="${INK}" stroke-width="4"/>
    <rect x="12" y="12" width="146" height="68" rx="6" fill="none" stroke="${INK}" stroke-width="2" opacity=".35"/>
    <circle cx="128" cy="46" r="22" fill="#fff" opacity=".35"/>
    <text x="52" y="60" text-anchor="middle" font-size="40" font-weight="900" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${value}</text>
    <text x="128" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">Fr.</text>
  </svg>`;
}

const money = (v, unit = 'Fr.') => (unit === 'Fr.' && v >= 10 ? note(v) : coin(v, unit));

/* ---------- Zahlentasten mit mehreren Lücken ---------- */

const numpad = () => `<div class="numpad">
  ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-k="${n}">${n}</button>`).join('')}
  <button class="key key-del" data-k="del" aria-label="Löschen">${ICON.del}</button>
  <button class="key" data-k="0">0</button>
  <button class="key key-ok" data-k="ok" aria-label="Fertig" disabled>${ICON.check}</button>
</div>`;

const slot = i => `<span class="slot" data-s="${i}"></span>`;

/**
 * Lücken (Elemente mit .slot[data-s]) über die Zahlentasten füllen.
 * Jede Lücke wird beim Haken für sich geprüft; nach zwei Fehlern zeigt Koko die Zahl.
 * Die Aufgabe ist fertig, wenn alle Lücken stimmen.
 */
function fillSlots(root, answers, api, { hint, onWrong = () => {} } = {}) {
  const els = answers.map((_, i) => root.querySelector(`.slot[data-s="${i}"]`));
  const done = answers.map(() => false);
  const tries = answers.map(() => 0);
  const ok = root.querySelector('.key-ok');
  let active = 0, entry = '', wrongs = 0, locked = false;

  function render() {
    els.forEach((el, i) => el.classList.toggle('active', i === active && !done[i] && els.length > 1));
    if (!done[active]) {
      els[active].textContent = entry;
      els[active].classList.toggle('filled', entry !== '');
    }
    ok.disabled = entry === '';
  }
  function select(i) {
    if (done[i] || locked) return;
    if (!done[active]) { els[active].textContent = ''; els[active].classList.remove('filled'); }
    active = i;
    entry = '';
    render();
  }
  async function settle(i, shown) {
    done[i] = true;
    els[i].classList.remove('active', 'filled');
    els[i].classList.add(shown ? 'shown' : 'ok');
    els[i].textContent = answers[i];
    const next = done.findIndex(d => !d);
    if (next >= 0) {
      if (!shown) { sfx('correct'); burst(els[i], { n: 8, spread: 60 }); }
      active = next;
      entry = '';
      render();
      return;
    }
    locked = true;
    ok.disabled = true;
    if (shown) {
      await Promise.all([api.koko.say(P('solution')), wait(2000)]);
      api.done(false);
    } else {
      await api.correct({ target: els[i] });
      api.done(wrongs === 0);
    }
  }
  function submit() {
    if (entry === '' || locked) return;
    const i = active;
    if (Number(entry) === answers[i]) return settle(i, false);
    wrongs++;
    tries[i]++;
    onWrong(i);
    if (tries[i] < 2) {
      api.wrong({ target: els[i], say: hint ? P(hint) : undefined });
      entry = '';
      render();
    } else {
      sfx('wrong');
      settle(i, true);
    }
  }

  root.querySelector('.numpad').addEventListener('click', e => {
    const key = e.target.closest('.key');
    if (!key || locked || key.disabled) return;
    const k = key.dataset.k;
    if (k === 'ok') return submit();
    sfx('tap');
    if (k === 'del') entry = entry.slice(0, -1);
    else if (entry.length < 2) entry = entry === '0' ? k : entry + k;
    render();
  });
  els.forEach((el, i) => el.addEventListener('click', () => { sfx('tap'); select(i); }));
  render();
}

/* ---------- Die einzelnen Aufgaben ---------- */

function mountHaus(root, t, api) {
  const answers = [];
  const floors = t.floors.map(f => {
    const cell = side => {
      if (f.hide !== side) return `<span class="haus-cell">${f[side]}</span>`;
      answers.push(f[side]);
      return `<span class="haus-cell">${slot(answers.length - 1)}</span>`;
    };
    return `<div class="haus-floor">${cell('a')}${cell('b')}</div>`;
  }).join('');
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="haus"><div class="haus-roof"><svg viewBox="0 0 200 92" aria-hidden="true"><path d="M8 88 L100 6 L192 88Z" fill="#f0553f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg><span>${t.roof}</span></div><div class="haus-body">${floors}</div></div>
    </div>${numpad()}</div>`;
  fillSlots(root, answers, api, { hint: HINT.haus });
}

function mountNachbarn(root, t, api) {
  const values = { l: t.m - 1, m: t.m, r: t.m + 1 };
  const answers = [];
  const cell = k => {
    if (!t.hide.includes(k)) return `<span class="nb${k === 'm' ? ' mid' : ''}">${values[k]}</span>`;
    answers.push(values[k]);
    return `<span class="nb${k === 'm' ? ' mid' : ''}">${slot(answers.length - 1)}</span>`;
  };
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="nachbarn panel">${cell('l')}${cell('m')}${cell('r')}</div>
      <div class="seil-hint is-hidden">${seilSvg({ from: Math.max(0, t.m - 3), to: Math.min(20, t.m + 3), mark: null })}</div>
    </div>${numpad()}</div>`;
  const hint = root.querySelector('.seil-hint');
  fillSlots(root, answers, api, { hint: HINT.nachbarn, onWrong: () => hint.classList.remove('is-hidden') });
}

/**
 * Das Zahlenseil von `from` bis `to`: ein Knoten je Zahl, dicke Knoten bei 0, 5, 10, 15, 20.
 * mark: Zahl, über der die Möwe sitzt.
 */
function seilSvg({ from = 0, to = 20, mark = null, labels = true }) {
  const n = to - from, W = 1000, pad = 40, step = (W - 2 * pad) / n;
  const x = k => pad + (k - from) * step;
  let s = `<path d="M${pad - 20} 60 Q${W / 2} 74 ${W - pad + 20} 60" fill="none" stroke="#b0703f" stroke-width="12" stroke-linecap="round"/>
    <path d="M${pad - 20} 60 Q${W / 2} 74 ${W - pad + 20} 60" fill="none" stroke="#e2b07a" stroke-width="4" stroke-dasharray="14 10" stroke-linecap="round"/>`;
  for (let k = from; k <= to; k++) {
    const big = k % 5 === 0;
    const y = 60 + 14 * (1 - ((x(k) - W / 2) / (W / 2)) ** 2) * 0.5;
    s += `<circle cx="${x(k)}" cy="${y}" r="${big ? 15 : 9}" fill="${big ? '#8a5530' : '#b0703f'}" stroke="${INK}" stroke-width="3"/>`;
    if (labels && (big || n <= 8)) s += `<text x="${x(k)}" y="${y + 52}" text-anchor="middle" font-size="34" font-weight="800" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${k}</text>`;
  }
  if (mark !== null) {
    const mx = x(mark);
    s += `<g transform="translate(${mx} 0)"><path d="M0 6 V38" stroke="${INK}" stroke-width="4" stroke-dasharray="5 5"/>
      <path d="M-40 0 Q-20 -22 0 0 Q20 -22 40 0" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;
  }
  return `<svg class="seil-svg" viewBox="0 -20 ${W} 150" aria-hidden="true">${s}</svg>`;
}

function mountStrahl(root, t, api) {
  if (t.mode === 'read') {
    // Das Seil in voller Breite (zum Knoten-Zählen), die Zahlentasten flach darunter
    root.innerHTML = `<div class="strahl-read">
        <div class="seil panel">${seilSvg({ mark: t.n })}</div>
        <div class="strahl-row"><div class="equation panel"><span class="eq-text">Die Möwe sitzt bei</span>${slot(0)}</div>${numpad()}</div>
      </div>`;
    fillSlots(root, [t.n], api, { hint: HINT.strahl });
    return;
  }
  // Antippen: unsichtbare Knöpfe über den Knoten
  root.innerHTML = `<div class="strahl-tap">
      <button class="want panel listen" aria-label="Nochmal hören">${t.n}</button>
      <div class="seil panel"><div class="seil-wrap">${seilSvg({})}
        ${Array.from({ length: 21 }, (_, k) => `<button class="knot" data-k="${k}" style="left:${(40 + k * 46) / 10}%" aria-label="${k}"></button>`).join('')}
      </div></div>
    </div>`;
  let tries = 0, locked = false;
  const sayNumber = () => speak(NUMWORDS[t.n]);
  api.ready.then(() => { if (api.alive()) sayNumber(); });
  root.querySelector('.listen').addEventListener('click', sayNumber);
  root.querySelector('.seil-wrap').addEventListener('click', async e => {
    const knot = e.target.closest('.knot');
    if (!knot || locked) return;
    const k = Number(knot.dataset.k);
    if (k === t.n) {
      locked = true;
      knot.classList.add('ok');
      await api.correct({ target: knot, say: NUMWORDS[t.n] });
      api.done(tries === 0);
      return;
    }
    tries++;
    knot.classList.add('no');
    setTimeout(() => knot.classList.remove('no'), 700);
    if (tries < 2) { api.wrong({ target: knot, say: P(HINT.strahl) }); return; }
    locked = true;
    sfx('wrong');
    root.querySelector(`.knot[data-k="${t.n}"]`).classList.add('shown');
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

function mountMauer(root, t, api) {
  // Die Lücken sind in der Reihenfolge nummeriert, in der man sie ausrechnen kann.
  const answers = t.hide.map(([r, c]) => t.rows[r][c]);
  const slotAt = (r, c) => t.hide.findIndex(([hr, hc]) => hr === r && hc === c);
  const rows = [2, 1, 0].map(r => `<div class="mauer-row">${t.rows[r].map((v, c) => {
    const i = slotAt(r, c);
    return `<span class="brick">${i < 0 ? v : slot(i)}</span>`;
  }).join('')}</div>`).join('');
  root.innerHTML = `<div class="calc"><div class="calc-left"><div class="mauer">${rows}</div></div>${numpad()}</div>`;
  fillSlots(root, answers, api, { hint: HINT.mauer });
}

function mountGeschichte(root, t, api) {
  const story = t.story;
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="story panel calc-story">
        <button class="listen-btn listen" aria-label="Vorlesen">${ICON.sound}</button>
        ${story.lines.map(l => `<p>${l}</p>`).join('')}
        <p class="q">${story.q}</p>
      </div>
      <div class="equation panel small">${slot(0)}</div>
      <button class="hint-btn">${ICON.bulb}<span>Hilfe</span></button>
      <div class="frame panel is-hidden">${frameSvg({ a: story.a, b: story.b, op: story.op, hide: 'c' })}</div>
    </div>${numpad()}</div>`;
  let reading = 0;
  const read = async () => {
    const id = ++reading;
    for (const line of [...story.lines, story.q]) {
      if (id !== reading || !api.alive()) return;
      await speak(line);
    }
  };
  api.ready.then(() => { if (api.alive()) read(); });
  root.querySelector('.listen').addEventListener('click', read);
  const frame = root.querySelector('.frame');
  const hintBtn = root.querySelector('.hint-btn');
  const showFrame = () => { frame.classList.remove('is-hidden'); hintBtn.hidden = true; };
  hintBtn.addEventListener('click', () => { sfx('pop'); showFrame(); });
  const answer = story.op === '+' ? story.a + story.b : story.a - story.b;
  fillSlots(root, [answer], api, { hint: HINT.geschichte, onWrong: () => { reading++; showFrame(); } });
  markSeen('r:' + story.id);
}

function mountZaehlen(root, t, api, unit) {
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="purse panel">${t.money.map(v => money(v, unit)).join('')}</div>
      <div class="equation panel">${slot(0)}<span class="eq-unit">${unit}</span></div>
    </div>${numpad()}</div>`;
  fillSlots(root, [t.sum], api, { hint: HINT[unit === 'Fr.' ? 'franken' : 'rappen'] });
}

function mountBezahlen(root, t, api) {
  const VALUES = [1, 2, 5, 10];
  root.innerHTML = `<div class="pay">
      <div class="pay-item panel">${picture(t.pic)}<span class="pay-price">${t.price} Fr.</span></div>
      <div class="pay-counter panel" aria-label="Ladentisch"></div>
      <div class="pay-row">
        <div class="pay-tray">${VALUES.map(v => `<button class="pay-coin" data-v="${v}">${money(v)}</button>`).join('')}</div>
        <button class="key key-ok pay-ok" aria-label="Bezahlen">${ICON.check}</button>
      </div>
    </div>`;
  const counter = root.querySelector('.pay-counter');
  const okBtn = root.querySelector('.pay-ok');
  let paid = [], tries = 0, locked = false;
  const render = () => {
    counter.innerHTML = paid.map((v, i) => `<button class="pay-coin on" data-i="${i}">${money(v)}</button>`).join('');
    okBtn.disabled = !paid.length;
  };
  render();
  root.querySelector('.pay-tray').addEventListener('click', e => {
    const b = e.target.closest('.pay-coin');
    if (!b || locked || paid.length >= 12) return;
    sfx('coin');
    paid.push(Number(b.dataset.v));
    paid.sort((a, c) => c - a);
    render();
  });
  counter.addEventListener('click', e => {
    const b = e.target.closest('.pay-coin');
    if (!b || locked) return;
    sfx('tap');
    paid.splice(Number(b.dataset.i), 1);
    render();
  });
  okBtn.addEventListener('click', async () => {
    if (locked || !paid.length) return;
    const sum = paid.reduce((a, b) => a + b, 0);
    if (sum === t.price) {
      locked = true;
      await api.correct({ target: counter });
      api.done(tries === 0);
      return;
    }
    tries++;
    if (tries < 3) {
      api.wrong({ target: counter, say: P(sum > t.price ? 'bezahlen_zuviel' : 'bezahlen_zuwenig') });
      return;
    }
    // Koko zeigt, wie es geht: mit möglichst wenigen Münzen
    locked = true;
    sfx('wrong');
    let rest = t.price;
    paid = [];
    for (const v of [10, 5, 2, 1]) while (rest >= v) { paid.push(v); rest -= v; }
    render();
    await Promise.all([api.koko.say(P('solution')), wait(2200)]);
    api.done(false);
  });
}

/* ---------- Schnittstelle für die Runde ---------- */

export const zahlen = {
  // Beim Zahlenseil wechseln sich zwei Arten ab: kurze Anleitung je Art, die lange nur am Anfang.
  intro: (opts, t) => P(t.first ? INTRO[opts.kind] : t.kind === 'strahl-tap' ? 'strahl_tap' : t.kind === 'strahl-read' ? 'strahl_read' : INTRO[opts.kind]),

  makeTasks({ kind, n }) {
    if (kind === 'haus') return distinct(n || 5, makeHaus).map(t => ({ ...t, kind }));
    if (kind === 'nachbarn') return distinct(n || 8, makeNachbarn).map(t => ({ ...t, kind }));
    if (kind === 'strahl') return distinct(n || 8, makeStrahl).map((t, i) => ({ ...t, kind: 'strahl-' + t.mode, first: i === 0 }));
    if (kind === 'mauer') return distinct(n || 5, makeMauer).map(t => ({ ...t, kind }));
    if (kind === 'franken') return distinct(n || 6, makeFranken).map(t => ({ ...t, kind }));
    if (kind === 'rappen') return distinct(n || 6, makeRappen).map(t => ({ ...t, kind }));
    if (kind === 'bezahlen') return distinct(n || 6, makeBezahlen).map(t => ({ ...t, kind }));
    if (kind === 'geschichte') {
      const stories = leastSeenFirst(content.rechengeschichten || [], s => 'r:' + s.id).slice(0, n || 5);
      return shuffle(stories).map(story => ({ kind, story }));
    }
    return [];
  },

  mount(root, t, api) {
    const kind = t.kind.startsWith('strahl') ? 'strahl' : t.kind;
    if (kind === 'haus') return mountHaus(root, t, api);
    if (kind === 'nachbarn') return mountNachbarn(root, t, api);
    if (kind === 'strahl') return mountStrahl(root, t, api);
    if (kind === 'mauer') return mountMauer(root, t, api);
    if (kind === 'geschichte') return mountGeschichte(root, t, api);
    if (kind === 'franken') return mountZaehlen(root, t, api, 'Fr.');
    if (kind === 'rappen') return mountZaehlen(root, t, api, 'Rp.');
    if (kind === 'bezahlen') return mountBezahlen(root, t, api);
    return null;
  },
};

export { seilSvg };
