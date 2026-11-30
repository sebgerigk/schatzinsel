// Recheninsel, zweiter Teil: Zahlenhaus (mit Zehnerfreunden), Zahlenseil (mit Nachbarzahlen),
// Aufgabenfamilie, Rechenkette, Rechengeschichten, Zahlenmauer, Uhr, Geld (Franken und Rappen) und als
// Übergang zur 2. Klasse: Zehner und Einer, Rechnen mit Zehnern, Einmaleins (2er, 5er, 10er).
// Eingabe meist über die Zahlentasten;
// mehrere Lücken werden nacheinander gefüllt (die aktive leuchtet, antippen wählt eine andere).
import { INK, rnd, pick, shuffle, wait, burst } from '../engine/util.js';
import { P, content, NUMWORDS } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { picture } from '../art/pictures.js';
import { frameSvg } from './rechnen.js';

const INTRO = {
  haus: 'haus_intro', strahl: 'strahl_intro', mauer: 'mauer_intro', familie: 'familie_intro', kette: 'kette_intro',
  geschichte: 'geschichte_intro', franken: 'franken_intro', bezahlen: 'bezahlen_intro', rappen: 'rappen_intro', uhr: 'uhr_intro',
};
// Wo sich in einer Runde mehrere Aufgabenarten abwechseln: beim ersten Mal die lange Erklärung, danach die kurze.
const FIRST = {
  'haus-zehn': 'haus_zehn', 'strahl-tap': 'strahl_intro', 'strahl-nachbar': 'nachbarn_intro',
  'uhr-read': 'uhr_intro', 'uhr-set': 'uhr_stellen', 'uhr-half': 'uhr_halb',
  'ze-zaehlen': 'ze_intro', 'ze-tafel': 'ze_tafel', 'ze-legen': 'ze_legen',
  'mal-reihe': 'mal_intro', 'mal-sprung': 'mal_sprung', 'mal-rechnen': 'mal_rechnen',
};
const AGAIN = {
  'strahl-tap': 'strahl_tap', 'strahl-read': 'strahl_read', 'strahl-nachbar': 'strahl_nachbar',
  'uhr-read': 'uhr_wie', 'uhr-set': 'uhr_stellen_kurz', 'uhr-half': 'uhr_wie',
  'ze-zaehlen': 'ze_wie', 'ze-tafel': 'ze_tafel_kurz', 'ze-legen': 'ze_legen_kurz',
  'mal-reihe': 'mal_reihe', 'mal-sprung': 'mal_wie', 'mal-rechnen': 'mal_wie',
};
const HINT = {
  haus: 'haus_hint', strahl: 'strahl_hint', nachbar: 'nachbarn_hint', mauer: 'mauer_hint', familie: 'familie_hint',
  kette: 'kette_hint', geschichte: 'geschichte_hint', franken: 'franken_hint', rappen: 'rappen_hint', uhr: 'uhr_hint', halb: 'uhr_halb_hint',
  ze: 'ze_hint', zehner: 'zehner_hint', mal: 'mal_hint',
};
const INTRO2 = { ze: 'ze_intro', zehner: 'zehner_intro', mal: 'mal_intro' };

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

/**
 * Zahlenhaus: Dachzahl und drei Stockwerke mit je zwei Zahlen, die zusammen die Dachzahl ergeben.
 * Die letzten beiden Häuser haben die Zehn auf dem Dach: Zehnerfreunde.
 */
function makeHaus(i) {
  const roof = i < 2 ? rnd(4, 7) : i < 3 ? rnd(6, 9) : 10;
  const parts = shuffle(Array.from({ length: roof - 1 }, (_, k) => k + 1)).slice(0, Math.min(3, roof - 1));
  return { roof, floors: parts.map(a => ({ a, b: roof - a, hide: i < 2 || Math.random() < 0.6 ? 'b' : 'a' })) };
}

/**
 * Zahlenseil, drei Arten im Wechsel: „Wo ist die 13?" (antippen), „Bei welcher Zahl sitzt die Möwe?"
 * (eintippen) und Nachbarzahlen „☐ 14 ☐" (später auch „13 ☐ 15").
 */
const STRAHL_MODES = ['tap', 'read', 'nachbar', 'tap', 'nachbar', 'read', 'tap', 'nachbar'];
function makeStrahl(i) {
  const mode = STRAHL_MODES[i % STRAHL_MODES.length];
  const easy = [0, 5, 10, 15, 20, 1, 9, 11, 19];
  if (mode === 'nachbar') return { mode, n: rnd(1, 19), hide: i < 5 ? ['l', 'r'] : pick([['m'], ['l'], ['r']]) };
  return { mode, n: i < 2 ? pick(easy) : rnd(1, 19) };
}

/**
 * Aufgabenfamilie: drei Zahlen, vier Aufgaben (zwei mit Plus, zwei mit Minus).
 * Anfangs steht die Familie da; später beginnt es mit einer Lücke („8 + ☐ = 13"), und die Familie
 * erscheint erst, wenn die erste Lücke gefunden ist.
 */
function makeFamilie(i) {
  for (;;) {
    const c = i < 2 ? rnd(6, 12) : rnd(9, 20);
    const a = rnd(1, c - 1), b = c - a;
    if (a === b || a > 10 || b > 10) continue;
    const show = i < 2;
    const eqs = show
      ? [{ x: a, op: '+', y: b, z: c, hide: 'z' }, { x: b, op: '+', y: a, z: c, hide: 'z' },
        { x: c, op: '-', y: a, z: b, hide: 'z' }, { x: c, op: '-', y: b, z: a, hide: 'z' }]
      : [{ x: a, op: '+', y: b, z: c, hide: 'y' }, { x: b, op: '+', y: a, z: c, hide: 'x' },
        { x: c, op: '-', y: b, z: a, hide: 'z' }, { x: c, op: '-', y: a, z: b, hide: 'y' }];
    return { family: [a, b, c], show, eqs };
  }
}

/** Rechenkette: Startzahl und drei bis vier Schritte mit Plus und Minus, Zwischenergebnisse bis 10 bzw. 20. */
function makeKette(i) {
  const steps = i < 2 ? 3 : 4, max = i < 2 ? 10 : 20;
  for (;;) {
    let v = rnd(1, max - 2);
    const start = v, ops = [];
    for (let k = 0; k < steps; k++) {
      const plus = Math.random() < 0.5, d = rnd(1, max === 10 ? 5 : 9);
      const next = plus ? v + d : v - d;
      if (next < 0 || next > max) break;
      ops.push({ op: plus ? '+' : '-', d, v: next });
      v = next;
    }
    if (ops.length === steps && ops.some(o => o.op === '+') && ops.some(o => o.op === '-')) return { start, ops };
  }
}

/** Uhr: volle und halbe Stunden ablesen, volle Stunden einstellen. */
const UHR_MODES = ['read', 'read', 'set', 'half', 'set', 'half'];
function makeUhr(i) {
  return { mode: UHR_MODES[i % UHR_MODES.length], h: rnd(1, 12) };
}

/**
 * Zahlenmauer: unten drei Steine, darüber zwei, oben einer. Jeder Stein ist die Summe der beiden darunter.
 * Anfangs fehlen nur die oberen Steine, später auch ein Stein weiter unten.
 */
function makeMauer(i) {
  // Der Deckstein bleibt im Zahlenraum: anfangs höchstens 10, dann höchstens 20.
  const max = i < 2 ? 10 : 20;
  let bottom, mid, top;
  do {
    bottom = [rnd(1, 6), rnd(1, i < 2 ? 3 : 6), rnd(1, 6)];
    mid = [bottom[0] + bottom[1], bottom[1] + bottom[2]];
    top = mid[0] + mid[1];
  } while (top > max || (i >= 2 && top <= 10));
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
/** Rappen zählen: zuerst nur 10er und 20er, dann mit dem ½-Stück (50 Rp.), zuletzt auch mit 5 Rappen. */
function makeRappen(i) {
  const coins = i < 2 ? [10, 10, 20, 20] : i < 4 ? [10, 10, 20, 20, 50] : [5, 10, 10, 20, 20, 50];
  for (;;) {
    const money = Array.from({ length: rnd(2, 5) }, () => pick(coins)).sort((a, b) => b - a);
    const sum = money.reduce((a, b) => a + b, 0);
    if (sum <= 95 && (i < 2 || money.includes(i < 4 ? 50 : 5))) return { money, sum };
  }
}

/** Bezahlen: Dinge aus dem Hafenladen mit ungefähr echten Preisen (Franken, von–bis). */
const SHOP = {
  apfel: [1, 2], banane: [1, 2], kerze: [2, 5], eis: [3, 5], brot: [3, 6], becher: [3, 8], kaese: [4, 9],
  eimer: [5, 9], kuchen: [6, 12], ball: [6, 15], buch: [8, 20], hut: [10, 20], schal: [10, 20], schirm: [10, 20],
  lampe: [12, 20], tasche: [12, 20], brille: [15, 20], puppe: [12, 20], schuh: [15, 20], koffer: [18, 20],
};
function makeBezahlen(i) {
  const [lo, hi] = i < 2 ? [3, 9] : [6, 20];
  const fits = content.words.filter(w => SHOP[w.pic] && SHOP[w.pic][1] >= lo && SHOP[w.pic][0] <= hi);
  const word = pick(fits);
  const [a, b] = SHOP[word.pic];
  return { pic: word.pic, name: word.w, price: rnd(Math.max(a, lo), Math.min(b, hi)) };
}

/* ---------- 2. Klasse ---------- */

/** Zehner und Einer: Stangen und Würfel zählen, Stellenwerttafel, selbst legen. Zahlen bis 50, dann bis 99. */
const ZE_MODES = ['zaehlen', 'zaehlen', 'tafel', 'legen', 'tafel', 'legen'];
function makeZE(i) {
  const max = i < 3 ? 50 : 99;
  const n = rnd(11, max);
  return { mode: ZE_MODES[i % ZE_MODES.length], n };
}

/**
 * Rechnen mit Zehnern bis 100: erst reine Zehner (30 + 40), dann Zehner zu einer Zahl (47 + 20),
 * dann Einer ohne Zehnerübergang (43 + 5).
 */
function makeZehner(i) {
  const plus = Math.random() < 0.5;
  if (i < 3) {
    if (plus) { const a = rnd(1, 8) * 10; return { a, b: rnd(1, 10 - a / 10) * 10, op: '+' }; }
    const a = rnd(3, 10) * 10; return { a, b: rnd(1, a / 10 - 1) * 10, op: '-' };
  }
  let a;
  do a = rnd(12, 89); while (a % 10 === 0);
  if (i < 6) {
    if (plus) return { a, b: rnd(1, Math.max(1, Math.floor((99 - a) / 10))) * 10, op: '+' };
    return { a, b: rnd(1, Math.floor(a / 10)) * 10, op: '-' };
  }
  const e = a % 10;
  if (plus && e < 9) return { a, b: rnd(1, 9 - e), op: '+' };
  return { a, b: rnd(1, e), op: '-' };
}

/** Einmaleins mit der 2er-, 10er- und 5er-Reihe: Reihe ergänzen, Sprünge zählen, dann Malaufgaben gemischt. */
const MAL_PLAN = [['reihe', 2], ['sprung', 2], ['reihe', 10], ['sprung', 10], ['reihe', 5], ['sprung', 5], ['rechnen'], ['rechnen']];
function makeMal(i) {
  const [mode, fixed] = MAL_PLAN[i % MAL_PLAN.length];
  const step = fixed || pick([2, 5, 10]);
  if (mode === 'reihe') {
    const from = rnd(0, 4);
    const holes = shuffle([1, 2, 3, 4, 5]).slice(0, 2).sort((x, y) => x - y);
    return { mode, step, from, holes };
  }
  return { mode, step, k: rnd(2, 10) };
}

/** Zehnerstangen und Einerwürfel. */
function blocksSvg(tens, ones) {
  const S = 15, gap = 9, bw = S + 2;
  let s = '', x = 4;
  for (let t = 0; t < tens; t++, x += bw + gap) {
    for (let k = 0; k < 10; k++) s += `<rect x="${x}" y="${4 + k * S}" width="${bw}" height="${S}" fill="#8cc8ff" stroke="${INK}" stroke-width="2"/>`;
    s += `<rect x="${x}" y="4" width="${bw}" height="${10 * S}" fill="none" stroke="${INK}" stroke-width="3.5" rx="2"/>`;
  }
  if (ones) x += tens ? 10 : 0;
  for (let k = 0; k < ones; k++) {
    const cx = x + (k % 3) * (S + 5), cy = 4 + 10 * S - S - Math.floor(k / 3) * (S + 5);
    s += `<rect x="${cx}" y="${cy}" width="${S}" height="${S}" rx="2" fill="#ffcb3d" stroke="${INK}" stroke-width="2.5"/>`;
  }
  const w = Math.max(40, x + (ones ? Math.min(3, ones) * (S + 5) : 0) + 4);
  return `<svg class="blocks-svg" viewBox="0 0 ${w} ${10 * S + 8}" style="--w:${w}" aria-hidden="true">${s}</svg>`;
}

/** Ein Haufen Einerwürfel (je drei nebeneinander, von unten gestapelt), im selben Massstab wie blocksSvg. */
function pileSvg(n) {
  const S = 15, rows = Math.max(1, Math.ceil(n / 3)), h = rows * (S + 5) + 4;
  let s = '';
  for (let k = 0; k < n; k++) {
    s += `<rect x="${2 + (k % 3) * (S + 5)}" y="${h - 2 - S - Math.floor(k / 3) * (S + 5)}" width="${S}" height="${S}" rx="2" fill="#ffcb3d" stroke="${INK}" stroke-width="2.5"/>`;
  }
  return `<svg class="pile-svg" viewBox="0 0 ${3 * (S + 5)} ${h}" style="height:calc(var(--bar-h) * ${(h / 158).toFixed(3)})" aria-hidden="true">${s}</svg>`;
}

/** Zahlenseil mit gleich grossen Sprüngen: Knoten bei jedem Vielfachen, beschriftet nur 0, Mitte und Ende. */
function sprungSvg(step, k) {
  const W = 1000, pad = 40, n = 10, dx = (W - 2 * pad) / n, x = j => pad + j * dx;
  let s = `<path d="M${pad - 20} 110 H${W - pad + 20}" stroke="#b0703f" stroke-width="12" stroke-linecap="round"/>`;
  for (let j = 0; j <= n; j++) {
    const big = j % 5 === 0;
    s += `<circle cx="${x(j)}" cy="110" r="${big ? 15 : 10}" fill="${big ? '#8a5530' : '#b0703f'}" stroke="${INK}" stroke-width="3"/>`;
    if (big) s += `<text x="${x(j)}" y="160" text-anchor="middle" font-size="34" font-weight="800" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${j * step}</text>`;
  }
  for (let j = 0; j < k; j++) {
    s += `<path d="M${x(j) + 6} 96 Q${(x(j) + x(j + 1)) / 2} ${30} ${x(j + 1) - 6} 96" fill="none" stroke="#d8372a" stroke-width="6" stroke-linecap="round"/>`;
    s += `<path d="M${x(j + 1) - 20} 86 L${x(j + 1) - 6} 96 L${x(j + 1) - 22} 100" fill="none" stroke="#d8372a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<svg class="seil-svg" viewBox="0 10 ${W} 165" aria-hidden="true">${s}</svg>`;
}

/* ---------- Grafik: Franken und Rappen ---------- */

// Grössen ungefähr wie die echten Münzen (5 Fr. ≈ 31 mm … 5 Rp. ≈ 17 mm)
const COIN_SIZE = { 1: 0.8, 2: 0.92, 5: 1.08, r5: 0.62, r10: 0.72, r20: 0.78, r50: 0.66 };

/**
 * Eine Schweizer Münze (vereinfacht): silbern mit Wert und Einheit. Wie bei den echten Münzen
 * trägt das 50-Rappen-Stück „½ Fr." und das 5-Rappen-Stück ist golden.
 */
export function coin(value, unit = 'Fr.') {
  const s = COIN_SIZE[unit === 'Fr.' ? value : 'r' + value] || 0.8;
  const half = unit === 'Rp.' && value === 50;
  const gold = unit === 'Rp.' && value === 5;
  const label = half ? '½' : String(value);
  const [rim, face, line] = gold ? ['#e7c35a', '#f6dd8e', '#c49a2a'] : ['#d7dce3', '#eef1f5', '#9aa3ae'];
  return `<svg class="money coin" viewBox="0 0 100 100" style="--s:${s}" aria-label="${value} ${unit === 'Fr.' ? 'Franken' : 'Rappen'}">
    <circle cx="50" cy="50" r="46" fill="${rim}" stroke="${INK}" stroke-width="4"/>
    <circle cx="50" cy="50" r="37" fill="${face}" stroke="${line}" stroke-width="3" stroke-dasharray="2 5"/>
    <path d="M28 30 Q38 20 52 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <text x="50" y="${unit === 'Fr.' || half ? 58 : 56}" text-anchor="middle" font-size="${label.length > 1 ? 34 : 42}" font-weight="900" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${label}</text>
    <text x="50" y="78" text-anchor="middle" font-size="15" font-weight="800" fill="#59616b" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${half ? 'Fr.' : unit}</text>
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
 * failed: true, wenn das Kind schon vorher einen Fehler gemacht hat (zählt dann nicht als erster Versuch).
 */
function fillSlots(root, answers, api, { hint, onWrong = () => {}, onSettle = () => {}, maxLen = 2, failed = () => false } = {}) {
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
    onSettle(i);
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
      api.done(wrongs === 0 && !failed());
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
    else if (entry.length < maxLen) entry = entry === '0' ? k : entry + k;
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

/** Nachbarzahlen am Zahlenseil: Die Möwe sitzt auf der Zahl, ihre Nachbarn fehlen. */
function mountNachbar(root, t, api) {
  const values = { l: t.n - 1, m: t.n, r: t.n + 1 };
  const answers = [];
  const cell = k => {
    if (!t.hide.includes(k)) return `<span class="nb${k === 'm' ? ' mid' : ''}">${values[k]}</span>`;
    answers.push(values[k]);
    return `<span class="nb${k === 'm' ? ' mid' : ''}">${slot(answers.length - 1)}</span>`;
  };
  root.innerHTML = `<div class="strahl-read">
      <div class="seil panel">${seilSvg({ mark: t.n })}</div>
      <div class="strahl-row"><div class="nachbarn panel">${cell('l')}${cell('m')}${cell('r')}</div>${numpad()}</div>
    </div>`;
  fillSlots(root, answers, api, { hint: HINT.nachbar });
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
  if (t.mode === 'nachbar') return mountNachbar(root, t, api);
  if (t.mode === 'read') {
    // Das Seil in voller Breite (zum Knoten-Zählen), die Zahlentasten flach darunter
    root.innerHTML = `<div class="strahl-read">
        <div class="seil panel">${seilSvg({ mark: t.n })}</div>
        <div class="strahl-row"><div class="equation panel"><span class="eq-text">Die Möwe sitzt bei</span>${slot(0)}</div>${numpad()}</div>
      </div>`;
    fillSlots(root, [t.n], api, { hint: HINT.strahl });
    return;
  }
  // Antippen: unsichtbare Knöpfe über den Knoten. Hochkant zwei Seile (0–10, 10–20), damit die Knoten
  // breit genug für Kinderfinger sind (quer reicht ein Seil).
  const parts = window.innerHeight > window.innerWidth ? [[0, 10], [10, 20]] : [[0, 20]];
  const ropes = parts.map(([from, to]) => {
    const step = 920 / (to - from);
    return `<div class="seil-wrap">${seilSvg({ from, to })}
      ${Array.from({ length: to - from + 1 }, (_, j) => `<button class="knot" data-k="${from + j}" style="left:${(40 + j * step) / 10}%;width:${step / 10}%" aria-label="${from + j}"></button>`).join('')}
    </div>`;
  }).join('');
  root.innerHTML = `<div class="strahl-tap">
      <button class="want panel listen" aria-label="Nochmal hören">${t.n}</button>
      <div class="seil panel${parts.length > 1 ? ' two' : ''}">${ropes}</div>
    </div>`;
  let tries = 0, locked = false, nearMiss = false;
  const sayNumber = () => speak(NUMWORDS[t.n]);
  api.ready.then(() => { if (api.alive()) sayNumber(); });
  root.querySelector('.listen').addEventListener('click', sayNumber);
  root.querySelector('.seil').addEventListener('click', async e => {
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
    knot.classList.add('no');
    setTimeout(() => knot.classList.remove('no'), 700);
    // Einmal knapp daneben (Nachbarknoten) zählt nicht als Fehler – das ist oft nur der Finger.
    if (Math.abs(k - t.n) === 1 && !nearMiss) { nearMiss = true; sfx('tap'); api.koko.say(P('strahl_knapp')); return; }
    tries++;
    if (tries < 2) { api.wrong({ target: knot, say: P(HINT.strahl) }); return; }
    locked = true;
    sfx('wrong');
    root.querySelectorAll(`.knot[data-k="${t.n}"]`).forEach(n => n.classList.add('shown'));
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

const sign = op => (op === '-' ? '−' : '+');
/** Die passende Rechnung einer Rechengeschichte und die mit der anderen Rechenart (grössere Zahl zuerst). */
function rechnungen(story) {
  const right = { a: story.a, b: story.b, op: story.op };
  const other = story.op === '-' ? { a: story.a, b: story.b, op: '+' } : { a: Math.max(story.a, story.b), b: Math.min(story.a, story.b), op: '-' };
  return { right, other };
}

/**
 * Rechengeschichte: Koko liest vor. Zuerst wählt das Kind die passende Rechnung (14 − 8 oder 14 + 8),
 * dann rechnet es sie aus. Eine falsche Wahl zählt wie ein Fehler beim ersten Versuch.
 */
function mountGeschichte(root, t, api) {
  const story = t.story;
  const { right, other } = rechnungen(story);
  const options = shuffle([right, other]);
  const text = e => `${e.a} ${sign(e.op)} ${e.b}`;
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="story panel calc-story">
        <button class="listen-btn listen" aria-label="Vorlesen">${ICON.sound}</button>
        ${story.lines.map(l => `<p>${l}</p>`).join('')}
        <p class="q">${story.q}</p>
      </div>
      <div class="rechnung-wahl">${options.map((e, k) => `<button class="choice panel choice-word rechnung" data-k="${k}">${text(e)}</button>`).join('')}</div>
      <div class="equation panel small is-hidden"><span>${right.a}</span><span class="op">${sign(right.op)}</span><span>${right.b}</span><span class="op">=</span>${slot(0)}</div>
      <button class="hint-btn" hidden>${ICON.bulb}<span>Hilfe</span></button>
      <div class="frame panel is-hidden">${frameSvg({ a: story.a, b: story.b, op: story.op, hide: 'c' })}</div>
    </div>${numpad()}</div>`;
  const keys = [...root.querySelectorAll('.numpad .key:not(.key-ok)')];
  keys.forEach(k => { k.disabled = true; });
  let chosen = false, choseWrong = false, reading = 0;
  const read = async () => {
    const id = ++reading;
    for (const line of [...story.lines, story.q, ...(chosen ? [] : [P('geschichte_welche')])]) {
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

  root.querySelector('.rechnung-wahl').addEventListener('click', e => {
    const btn = e.target.closest('.rechnung');
    if (!btn || chosen || btn.disabled) return;
    reading++;
    if (options[Number(btn.dataset.k)] !== right) {
      choseWrong = true;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, say: P('geschichte_rechnung_hint') });
      return;
    }
    chosen = true;
    sfx('correct');
    burst(btn, { n: 8, spread: 60 });
    // Die gewählte Rechnung wandert in die Gleichung; jetzt sind die Zahlentasten dran.
    root.querySelector('.rechnung-wahl').hidden = true;
    root.querySelector('.equation').classList.remove('is-hidden');
    hintBtn.hidden = false;
    keys.forEach(k => { k.disabled = false; });
    api.koko.say(P('geschichte_rechnen'));
  });
  const answer = story.op === '+' ? story.a + story.b : story.a - story.b;
  fillSlots(root, [answer], api, { hint: HINT.geschichte, onWrong: () => { reading++; showFrame(); }, failed: () => choseWrong });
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

function mountFamilie(root, t, api) {
  const sign = op => (op === '+' ? '+' : '−');
  const answers = t.eqs.map(eq => eq[eq.hide]);
  const part = (eq, k, i) => (eq.hide === k ? slot(i) : `<span>${eq[k]}</span>`);
  const rows = t.eqs.map((eq, i) => `<div class="fam-eq">${part(eq, 'x', i)}<span class="op">${sign(eq.op)}</span>${part(eq, 'y', i)}<span class="op">=</span>${part(eq, 'z', i)}</div>`).join('');
  const [a, b, c] = t.family;
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="familie panel${t.show ? '' : ' is-hidden'}"><span class="fam a">${a}</span><span class="fam b">${b}</span><span class="fam c">${c}</span></div>
      <div class="fam-eqs panel">${rows}</div>
    </div>${numpad()}</div>`;
  const fam = root.querySelector('.familie');
  fillSlots(root, answers, api, { hint: HINT.familie, onSettle: () => fam.classList.remove('is-hidden') });
}

function mountKette(root, t, api) {
  const sign = op => (op === '+' ? '+' : '−');
  const nodes = t.ops.map((o, i) => `<span class="k-step"><span class="k-arrow"><b>${sign(o.op)}${o.d}</b></span><span class="k-node">${slot(i)}</span></span>`).join('');
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="kette panel"><span class="k-step"><span class="k-node k-start">${t.start}</span></span>${nodes}</div>
    </div>${numpad()}</div>`;
  fillSlots(root, t.ops.map(o => o.v), api, { hint: HINT.kette });
}

/** Uhr: Zifferblatt mit Stunden; kurzer Zeiger (rot) für die Stunde, langer für die Minuten. */
function clockSvg({ h = 12, half = false, hand = true }) {
  let s = `<circle cx="100" cy="100" r="94" fill="#fff7e2" stroke="${INK}" stroke-width="6"/>`;
  for (let m = 0; m < 60; m++) {
    const a = m * 6 * Math.PI / 180, r1 = m % 5 ? 86 : 80;
    s += `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * 90}" y2="${100 - Math.cos(a) * 90}" stroke="${INK}" stroke-width="${m % 5 ? 1.5 : 3.5}"/>`;
  }
  for (let k = 1; k <= 12; k++) {
    const a = k * 30 * Math.PI / 180;
    s += `<text x="${100 + Math.sin(a) * 69}" y="${100 - Math.cos(a) * 69 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${INK}" font-family="ui-rounded, Arial Rounded MT Bold, sans-serif">${k}</text>`;
  }
  const hourDeg = (h % 12) * 30 + (half ? 15 : 0);
  s += `<g class="clock-min" style="transform: rotate(${half ? 180 : 0}deg)"><path d="M100 108 V46" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>`;
  s += `<g class="clock-hour" style="transform: rotate(${hourDeg}deg)"${hand ? '' : ' visibility="hidden"'}><path d="M100 110 V62" stroke="#d8372a" stroke-width="11" stroke-linecap="round"/></g>`;
  s += `<circle cx="100" cy="100" r="8" fill="${INK}"/>`;
  return `<svg class="clock-svg" viewBox="0 0 200 200" aria-hidden="true">${s}</svg>`;
}

function mountUhr(root, t, api) {
  if (t.mode !== 'set') {
    const half = t.mode === 'half';
    const answer = half ? (t.h % 12) + 1 : t.h;
    root.innerHTML = `<div class="calc"><div class="calc-left">
        <div class="clock panel">${clockSvg({ h: t.h, half })}</div>
        <div class="equation panel small"><span class="eq-text">Es ist${half ? ' halb' : ''}</span>${slot(0)}${half ? '' : '<span class="eq-unit">Uhr</span>'}</div>
      </div>${numpad()}</div>`;
    fillSlots(root, [answer], api, { hint: half ? HINT.halb : HINT.uhr });
    return;
  }
  // Einstellen: auf eine Zahl tippen dreht den kurzen Zeiger dorthin
  root.innerHTML = `<div class="uhr-set">
      <button class="want panel listen" aria-label="Nochmal hören">${t.h} Uhr</button>
      <div class="clock panel big"><div class="clock-wrap">${clockSvg({ h: 12, hand: false })}
        ${Array.from({ length: 12 }, (_, k) => {
          const n = k + 1, a = n * 30 * Math.PI / 180;
          return `<button class="hour-btn" data-h="${n}" style="left:${50 + Math.sin(a) * 32}%;top:${50 - Math.cos(a) * 32}%" aria-label="${n}"></button>`;
        }).join('')}
      </div></div>
    </div>`;
  const hourHand = root.querySelector('.clock-hour');
  let tries = 0, locked = false;
  const sayHour = () => speak(NUMWORDS[t.h]);
  api.ready.then(() => { if (api.alive()) sayHour(); });
  root.querySelector('.listen').addEventListener('click', sayHour);
  const point = n => { hourHand.setAttribute('visibility', 'visible'); hourHand.style.transform = `rotate(${(n % 12) * 30}deg)`; };
  root.querySelector('.clock-wrap').addEventListener('click', async e => {
    const btn = e.target.closest('.hour-btn');
    if (!btn || locked) return;
    const n = Number(btn.dataset.h);
    sfx('tap');
    point(n);
    if (n === t.h) {
      locked = true;
      btn.classList.add('ok');
      await api.correct({ target: btn });
      api.done(tries === 0);
      return;
    }
    tries++;
    if (tries < 2) { api.wrong({ target: btn, say: P(HINT.uhr) }); return; }
    locked = true;
    sfx('wrong');
    await wait(500);
    point(t.h);
    root.querySelector(`.hour-btn[data-h="${t.h}"]`).classList.add('shown');
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

function mountZE(root, t, api) {
  const tens = Math.floor(t.n / 10), ones = t.n % 10;
  if (t.mode === 'zaehlen') {
    root.innerHTML = `<div class="calc"><div class="calc-left">
        <div class="blocks panel">${blocksSvg(tens, ones)}</div>
        <div class="equation panel small"><span class="eq-text">Das sind</span>${slot(0)}</div>
      </div>${numpad()}</div>`;
    fillSlots(root, [t.n], api, { hint: HINT.ze });
    return;
  }
  if (t.mode === 'tafel') {
    root.innerHTML = `<div class="calc"><div class="calc-left">
        <div class="equation panel">${t.n}</div>
        <div class="ze-tafel panel"><div class="ze-col"><b>Z</b>${slot(0)}</div><div class="ze-col"><b>E</b>${slot(1)}</div></div>
      </div>${numpad()}</div>`;
    fillSlots(root, [tens, ones], api, { hint: HINT.ze });
    return;
  }
  // Legen: Stangen und Würfel dazulegen, antippen nimmt sie wieder weg
  root.innerHTML = `<div class="ze-legen">
      <div class="want panel">${t.n}</div>
      <div class="ze-table panel" aria-label="Tisch"></div>
      <div class="pay-row">
        <button class="ze-add" data-v="10" aria-label="Zehnerstange">${blocksSvg(1, 0)}<span>+10</span></button>
        <button class="ze-add" data-v="1" aria-label="Würfel"><svg class="cube-icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="2.5" fill="#ffcb3d" stroke="${INK}" stroke-width="2.5"/></svg><span>+1</span></button>
        <button class="key key-ok pay-ok" aria-label="Fertig" disabled>${ICON.check}</button>
      </div>
    </div>`;
  const table = root.querySelector('.ze-table');
  const okBtn = root.querySelector('.pay-ok');
  let bars = 0, cubes = 0, tries = 0, locked = false;
  const render = () => {
    // Jede Stange ist ein eigener Knopf; die Würfel liegen als ein Haufen – antippen nimmt einen weg.
    table.innerHTML = `${Array.from({ length: bars }, () => `<button class="ze-item" data-v="10" aria-label="Stange zurücklegen">${blocksSvg(1, 0)}</button>`).join('')}
      ${cubes ? `<button class="ze-item ze-pile" data-v="1" aria-label="Würfel zurücklegen">${pileSvg(cubes)}</button>` : ''}`;
    okBtn.disabled = !bars && !cubes;
  };
  render();
  root.querySelector('.pay-row').addEventListener('click', e => {
    const add = e.target.closest('.ze-add');
    if (!add || locked) return;
    if (add.dataset.v === '10' ? bars >= 10 : cubes >= 19) { sfx('wrong'); return; }
    sfx('pop');
    if (add.dataset.v === '10') bars++; else cubes++;
    render();
  });
  table.addEventListener('click', e => {
    const item = e.target.closest('.ze-item');
    if (!item || locked) return;
    sfx('tap');
    if (item.dataset.v === '10') bars--; else cubes--;
    render();
  });
  okBtn.addEventListener('click', async () => {
    if (locked) return;
    const sum = bars * 10 + cubes;
    if (bars === tens && cubes === ones) {
      locked = true;
      await api.correct({ target: table });
      api.done(tries === 0);
      return;
    }
    tries++;
    const say = sum === t.n ? 'ze_buendeln' : sum > t.n ? 'ze_zuviel' : 'ze_zuwenig';
    if (tries < 3) { api.wrong({ target: table, say: P(say) }); return; }
    locked = true;
    sfx('wrong');
    bars = tens; cubes = ones;
    render();
    await Promise.all([api.koko.say(P('solution')), wait(2200)]);
    api.done(false);
  });
}

function mountZehner(root, t, api) {
  root.innerHTML = `<div class="calc"><div class="calc-left">
      <div class="equation panel"><span>${t.a}</span><span class="op">${t.op === '+' ? '+' : '−'}</span><span>${t.b}</span><span class="op">=</span>${slot(0)}</div>
    </div>${numpad()}</div>`;
  fillSlots(root, [t.op === '+' ? t.a + t.b : t.a - t.b], api, { hint: HINT.zehner, maxLen: 3 });
}

function mountMal(root, t, api) {
  if (t.mode === 'reihe') {
    const cells = Array.from({ length: 6 }, (_, j) => {
      const v = (t.from + j) * t.step;
      const hole = t.holes.indexOf(j);
      return `<span class="r-cell">${hole < 0 ? v : slot(hole)}</span>`;
    }).join('');
    root.innerHTML = `<div class="calc"><div class="calc-left">
        <div class="reihe panel">${cells}</div>
      </div>${numpad()}</div>`;
    fillSlots(root, t.holes.map(j => (t.from + j) * t.step), api, { hint: HINT.mal, maxLen: 3 });
    return;
  }
  const eq = `<div class="equation panel"><span>${t.k}</span><span class="op">·</span><span>${t.step}</span><span class="op">=</span>${slot(0)}</div>`;
  if (t.mode === 'sprung') {
    root.innerHTML = `<div class="strahl-read">
        <div class="seil panel">${sprungSvg(t.step, t.k)}</div>
        <div class="strahl-row">${eq}${numpad()}</div>
      </div>`;
  } else {
    root.innerHTML = `<div class="calc"><div class="calc-left">${eq}
        <div class="seil panel is-hidden mal-hint">${sprungSvg(t.step, t.k)}</div>
      </div>${numpad()}</div>`;
  }
  const help = root.querySelector('.mal-hint');
  fillSlots(root, [t.k * t.step], api, { hint: HINT.mal, maxLen: 3, onWrong: () => help && help.classList.remove('is-hidden') });
}

/* ---------- Schnittstelle für die Runde ---------- */

export const zahlen = {
  intro: (opts, t) => P((t.first && FIRST[t.kind]) || AGAIN[t.kind] || INTRO[opts.kind] || INTRO2[opts.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    const kind = t.kind.split('-')[0];
    if (kind === 'haus') return `Zahlenhaus mit ${t.roof}`;
    if (kind === 'strahl') return t.mode === 'nachbar' ? `Nachbarn von ${t.n}` : `Zahl ${t.n} am Seil`;
    if (kind === 'familie') return `Familie ${t.family.join(', ')}`;
    if (kind === 'kette') return `Rechenkette ab ${t.start}`;
    if (kind === 'uhr') return `${t.h} Uhr`;
    if (kind === 'mauer') return `Zahlenmauer mit ${t.rows[t.rows.length - 1][0]}`;
    if (kind === 'franken') return `${t.sum} Franken`;
    if (kind === 'rappen') return `${t.sum} Rappen`;
    if (kind === 'bezahlen') return `${t.name} für ${t.price} Fr.`;
    if (kind === 'ze') return `Zahl ${t.n}`;
    if (kind === 'zehner') return `${t.a} ${t.op === '-' ? '−' : '+'} ${t.b}`;
    if (kind === 'mal') return t.mode === 'reihe' ? `${t.step}er-Reihe` : `${t.k} · ${t.step}`;
    if (kind === 'geschichte') { const r = rechnungen(t.story).right; return `${t.story.q} (${r.a} ${sign(r.op)} ${r.b})`; }
    return null;
  },

  makeTasks({ kind, n }) {
    // Aufgabenart je Aufgabe (z. B. strahl-tap); first: das erste Mal in dieser Runde
    const mark = list => {
      const seen = new Set();
      return list.map(t => { const first = !seen.has(t.kind); seen.add(t.kind); return { ...t, first }; });
    };
    if (kind === 'haus') return mark(distinct(n || 5, makeHaus).map(t => ({ ...t, kind: t.roof === 10 ? 'haus-zehn' : 'haus' })));
    if (kind === 'strahl') return mark(distinct(n || 8, makeStrahl).map(t => ({ ...t, kind: 'strahl-' + t.mode })));
    if (kind === 'uhr') return mark(distinct(n || 6, makeUhr).map(t => ({ ...t, kind: 'uhr-' + t.mode })));
    if (kind === 'familie') return distinct(n || 5, makeFamilie).map(t => ({ ...t, kind }));
    if (kind === 'kette') return distinct(n || 5, makeKette).map(t => ({ ...t, kind }));
    if (kind === 'ze') return mark(distinct(n || 6, makeZE).map(t => ({ ...t, kind: 'ze-' + t.mode })));
    if (kind === 'zehner') return distinct(n || 8, makeZehner).map(t => ({ ...t, kind }));
    if (kind === 'mal') return mark(distinct(n || 8, makeMal).map(t => ({ ...t, kind: 'mal-' + t.mode })));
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
    const kind = t.kind.split('-')[0];
    if (kind === 'haus') return mountHaus(root, t, api);
    if (kind === 'strahl') return mountStrahl(root, t, api);
    if (kind === 'familie') return mountFamilie(root, t, api);
    if (kind === 'kette') return mountKette(root, t, api);
    if (kind === 'uhr') return mountUhr(root, t, api);
    if (kind === 'ze') return mountZE(root, t, api);
    if (kind === 'zehner') return mountZehner(root, t, api);
    if (kind === 'mal') return mountMal(root, t, api);
    if (kind === 'mauer') return mountMauer(root, t, api);
    if (kind === 'geschichte') return mountGeschichte(root, t, api);
    if (kind === 'franken') return mountZaehlen(root, t, api, 'Fr.');
    if (kind === 'rappen') return mountZaehlen(root, t, api, 'Rp.');
    if (kind === 'bezahlen') return mountBezahlen(root, t, api);
    return null;
  },
};

export { seilSvg };
