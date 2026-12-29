// Schreibinsel: Wörter bauen (auch mit der Lauttabelle und Silbe für Silbe), Wörter verzaubern, fehlende Laute finden,
// i oder ie, Verlängern, Gross-/Kleinschreibung im Satz, Wörter schreiben, Merkwörter und Diktat.
// (Das Nachspuren einzelner Buchstaben gibt es weiterhin als Aufgabenart 'trace', es liegt aber nicht mehr auf dem Weg.)
import { shuffle, pick, shake, wait, burst } from '../engine/util.js';
import { content, P, NUMWORDS } from '../engine/content.js';
import { sfx, speak, stressed } from '../engine/audio.js';
import { ICON } from '../art/icons.js';
import { mountBuild } from './build.js';
import { picture } from '../art/pictures.js';
import { STROKES, isLower } from '../content/strokes.js';
import { markSeen, leastSeenFirst } from '../engine/storage.js';
import { INK } from '../engine/util.js';
import { starPoints } from '../art/icons.js';

const STEP = 2.5;        // Abstand der Prüfpunkte entlang des Strichs (Raster-Einheiten)
const LOOKAHEAD = 5;     // so viele Prüfpunkte darf man „vorausgreifen"
const TOL = { touch: 15, mouse: 15, pen: 10 };  // erlaubter Abstand zur Linie

/* ---------- Lücken: welcher Laut / wie viele Buchstaben fehlen? ---------- */

// Laute, die leicht verwechselt werden. [Muster, Auswahl]
const LAUTE = [[/sch/i, ['sch', 'ch']], [/(?<!s)ch/i, ['ch', 'sch']], [/ei|ie/i, ['ei', 'ie']], [/au|eu/i, ['au', 'eu']]];

/** Sucht in einem Wort einen dieser Laute und macht daraus eine Lücke. */
function lautGap(word) {
  const found = [];
  for (const [re, options] of LAUTE) {
    const m = re.exec(word);
    if (!m) continue;
    const fix = o => (m.index === 0 ? o[0].toUpperCase() + o.slice(1) : o);   // am Wortanfang gross
    found.push({ start: m.index, len: m[0].length, answer: m[0], options: options.map(fix) });
  }
  return found.length ? pick(found) : null;
}

/** Doppelter Mitlaut (Sonne, Schiff) oder ck. */
function doppelGap(word) {
  const m = /([bdfglmnprst])\1|ck/.exec(word);
  if (!m) return null;
  const single = m[0] === 'ck' ? 'k' : m[1];
  return { start: m.index, len: 2, answer: m[0], options: [m[0], single] };
}

// Wörter mit langem Selbstlaut: hier steht der Mitlaut nur einmal.
const EINFACH = { Hose: 's', Nase: 's', Vase: 's', Rose: 's', Dose: 's', Hase: 's', Blume: 'm', Krone: 'n', Schere: 'r', Igel: 'g', Raupe: 'p', Eule: 'l', Biene: 'n', Ziege: 'g' };
function einfachGap(word) {
  const c = EINFACH[word];
  return { start: word.lastIndexOf(c), len: 1, answer: c, options: [c + c, c] };
}

const INTRO = {
  trace: 'trace_intro', tiles: 'tiles_intro', gap: 'gap_intro', doppel: 'doppel_intro', hoeren: 'hoeren_intro', gross: 'gross_intro',
  tippen: 'tippen_intro', diktat: 'diktat_intro', tabelle: 'tabelle_intro', silben: 'silben_schreiben_intro', zaubern: 'zauber_intro',
  ie: 'ie_intro', verlaengern: 'verl_intro', merken: 'merken_intro',
};

/* ---------- Lauttabelle: zu jedem Laut ein Bild, das so anfängt (A wie Apfel) ---------- */
// Nur die Laute, die die Wörter dieser Station brauchen – und F und G dazu, damit es eine richtige Tabelle ist.
export const TABELLE = [['a', 'apfel'], ['b', 'ball'], ['d', 'delfin'], ['e', 'ente'], ['f', 'fisch'], ['g', 'gabel'], ['h', 'hut'],
  ['i', 'igel'], ['k', 'katze'], ['l', 'lampe'], ['m', 'maus'], ['n', 'nase'], ['o', 'ohr'], ['p', 'pilz'], ['r', 'rakete'],
  ['s', 'sonne'], ['t', 'tomate'], ['u', 'uhr'], ['w', 'wolke'], ['z', 'zitrone']];
const IN_TABELLE = new Set(TABELLE.map(([c]) => c));

/* ---------- i oder ie? ---------- */
// Langes i ohne ie (Igel, Krokodil, Delfin) und unbetontes i (Zitrone) kommen hier nicht dran.
const IE_NICHT = new Set(['Igel', 'Krokodil', 'Delfin', 'Zitrone']);
function ieGap(word) {
  if (IE_NICHT.has(word)) return null;
  const w = word.toLowerCase();
  let at = w.indexOf('ie');
  if (at >= 0) return { start: at, len: 2, answer: 'ie', options: ['i', 'ie'] };
  at = w.search(/(?<![ae])i(?!e)/);          // nicht in ei/ai; i am Wortanfang (Insel) auch nicht
  return at > 0 ? { start: at, len: 1, answer: 'i', options: ['i', 'ie'] } : null;
}

/* ---------- Verlängern: am Ende klingt d wie t (Hund – zwei Hunde) ---------- */
const PAAR = { d: 't', t: 'd', g: 'k', k: 'g', b: 'p', p: 'b' };

/* ---------- Wörter verzaubern: ein Buchstabe anders, ein neues Wort (Maus – Haus) ---------- */
const SELBST = 'aeiouäöü';
/** Alle Wortpaare gleicher Länge, die sich an genau einer Stelle unterscheiden – Mitlaut gegen Mitlaut, Selbstlaut gegen Selbstlaut. */
function zauberPaare() {
  const list = content.words.filter(w => !/v/i.test(w.w));     // V klingt wie F oder W: nicht zum Zaubern
  const out = [];
  for (const a of list) {
    for (const b of list) {
      if (a === b || a.w.length !== b.w.length) continue;
      const x = a.w.toLowerCase(), y = b.w.toLowerCase();
      const diff = [...x].map((c, i) => (c === y[i] ? -1 : i)).filter(i => i >= 0);
      if (diff.length !== 1) continue;
      const at = diff[0];
      if (SELBST.includes(x[at]) !== SELBST.includes(y[at])) continue;
      // Stufe: 0 Anfangslaut, 1 Mitlaut weiter hinten, 2 Selbstlaut
      out.push({ from: a, to: b, at, step: SELBST.includes(y[at]) ? 2 : at === 0 ? 0 : 1 });
    }
  }
  return out;
}
function zauberTask(p) {
  const { from, to, at } = p;
  const known = new Set(content.words.map(w => w.w.toLowerCase()));
  const vowel = SELBST.includes(to.w[at].toLowerCase());
  // Andere Buchstaben zur Auswahl – keiner davon darf ein anderes Bildwort ergeben (Hose: nicht R und D zusammen).
  const pool = [...(vowel ? 'aeiou' : 'bdfghklmnprstwz')].filter(c => c !== to.w[at].toLowerCase() && c !== from.w[at].toLowerCase()
    && !known.has((from.w.slice(0, at) + c + from.w.slice(at + 1)).toLowerCase()));
  const up = c => (at === 0 ? c.toUpperCase() : c);
  return { kind: 'zaubern', from, to, at, options: shuffle([to.w[at], ...shuffle(pool).slice(0, 2).map(up)]) };
}

/* ---------- Merkwörter: die Stellen, die man nicht hört ---------- */
const MERK_REGELN = [/[aeiouäöü]h(?![aeiouäöü])/g, /aa|ee|oo/g, /ie/g, /([bdfgklmnprstz])\1|ck|tz/g, /^s[pt]/g, /[äöü]/g, /[vcqxy]/g, /[bdg]$/g];
/** [[Start, Länge]] der Merkstellen eines Wortes (Stuhl: uh, Boot: oo, Käse: ä, Hund: d). */
export function merkstellen(word) {
  if (word === 'Igel') return [[0, 1]];
  if (word === 'Krokodil') return [[6, 1]];
  const w = word.toLowerCase().replace(/sch|ch/g, m => '_'.repeat(m.length));   // h in sch/ch ist keine Merkstelle
  const out = [];
  for (const re of MERK_REGELN) {
    for (const m of w.matchAll(re)) {
      if (!out.some(([a, n]) => m.index < a + n && a < m.index + m[0].length)) out.push([m.index, m[0].length]);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

export const schreiben = {
  // Im Diktat erklärt Koko die Pfeil-Taste (bei „nur Grossbuchstaben" gibt es sie nicht).
  intro: opts => P(opts.kind === 'diktat' && document.documentElement.classList.contains('caps') ? 'diktat_intro_caps' : INTRO[opts.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'gross') return `${t.noun ? t.text : t.text.toLowerCase()} (${t.noun ? 'gross' : 'klein'})`;
    if (t.kind === 'gap' || t.kind === 'doppel' || t.kind === 'ie') return `${t.w.w} (${t.gap.answer})`;
    if (t.kind === 'zaubern') return `${t.from.w} → ${t.to.w}`;
    if (t.kind === 'trace') return t.ch;
    return t.w ? t.w.w : null;
  },

  makeTasks({ kind, chars = '', minLen = 0, maxLen = 99, n, maxLv = 4 }) {
    // maxLv: nur Wörter bis zu dieser Rechtschreib-Stufe (1 lautgetreu … 4 Merkwörter, siehe stufen.js)
    const words = content.words.filter(w => w.w.length >= minLen && w.w.length <= maxLen && w.lv <= maxLv);
    // Selten Geübtes kommt zuerst dran.
    const take = (pool, prefix, count) => shuffle(leastSeenFirst(pool, w => prefix + w.w).slice(0, count));
    switch (kind) {
      case 'trace':
        return shuffle(leastSeenFirst([...chars], ch => 'z:' + ch).slice(0, n || 6)).map(ch => ({ kind, ch }));
      case 'gap':
        return take(words.filter(w => lautGap(w.w)), 'k:', n || 8).map(w => ({ kind, w, gap: lautGap(w.w) }));
      case 'doppel': {
        const two = take(words.filter(w => doppelGap(w.w)), 'k:', 5).map(w => ({ kind, w, gap: doppelGap(w.w) }));
        const one = take(words.filter(w => EINFACH[w.w]), 'k:', 3).map(w => ({ kind, w, gap: einfachGap(w.w) }));
        return shuffle([...two, ...one]);
      }
      case 'gross': {
        // Immer ein Wort in einem Satz: Allein gehört wäre „essen" auch als „das Essen" richtig.
        const spots = grossStellen();
        const used = new Set();
        const pickSpots = (noun, count) => {
          const out = [];
          for (const sp of leastSeenFirst(shuffle(spots.filter(x => x.noun === noun)), x => 'gk:' + x.text)) {
            if (out.length >= count) break;
            if (used.has(sp.sentence) || used.has(sp.text)) continue;
            used.add(sp.sentence);
            used.add(sp.text);
            out.push({ kind, ...sp });
          }
          return out;
        };
        return shuffle([...pickSpots(true, 4), ...pickSpots(false, 4)]);
      }
      case 'tabelle':
        // Nur Wörter, deren Laute alle in der Tabelle stehen; kurze zuerst.
        return take(words.filter(w => [...w.w.toLowerCase()].every(c => IN_TABELLE.has(c))), 'lt:', n || 6)
          .sort((a, b) => a.w.length - b.w.length).map(w => ({ kind, w }));
      case 'silben': {
        // Zuerst drei Wörter mit zwei Silben, dann drei mit drei oder mehr.
        const multi = words.filter(w => w.syl.includes('-'));
        const many = take(multi.filter(w => w.syl.split('-').length > 2), 'sb:', 3);
        const two = take(multi.filter(w => w.syl.split('-').length === 2), 'sb:', 6 - many.length);
        const syl = w => w.syl.split('-').map((p, i) => (i ? p.toLowerCase() : p)).join(', ') + '.';   // wie Silben klatschen
        return [...two, ...many].map(w => ({ kind, w, sylSay: syl(w) }));
      }
      case 'zaubern': {
        // 3 × Anfangslaut, 1 × Mitlaut weiter hinten, 2 × Selbstlaut – jedes Wort nur einmal pro Runde.
        const paare = leastSeenFirst(zauberPaare(), p => `zb:${p.from.w}>${p.to.w}`);
        const used = new Set(), out = [];
        for (const [step, count] of [[0, 3], [1, 1], [2, 2]]) {
          for (const p of paare) {
            if (out.filter(x => x.step === step).length >= count) break;
            if (p.step !== step || used.has(p.from.w) || used.has(p.to.w)) continue;
            used.add(p.from.w);
            used.add(p.to.w);
            out.push(p);
          }
        }
        return out.map(zauberTask);
      }
      case 'ie': {
        const lang = take(words.filter(w => (ieGap(w.w) || {}).answer === 'ie'), 'k:', 4);
        const kurz = take(words.filter(w => (ieGap(w.w) || {}).answer === 'i'), 'k:', 4);
        return shuffle([...lang, ...kurz]).map(w => ({ kind, w, gap: ieGap(w.w) }));
      }
      case 'verlaengern': {
        // Meist b/d/g am Ende, ein paar Wörter mit echtem t dazwischen. Koko sagt die Mehrzahl: „zwei Hunde."
        const end = w => w.w.slice(-1);
        const mit = words.filter(w => w.mz && PAAR[end(w)]);
        // Immer auch ein Wort mit g oder b am Ende (Zug, Korb), damit es nicht nur um d geht.
        const gb = take(mit.filter(w => 'bg'.includes(end(w))), 'v:', 1);
        const d = take(mit.filter(w => end(w) === 'd'), 'v:', 5 - gb.length);
        const hart = take(mit.filter(w => !'bdg'.includes(end(w))), 'v:', 3);
        return shuffle([...gb, ...d, ...hart]).map(w => ({ kind, w, mzSay: `zwei ${w.mz}.`, options: shuffle([end(w), PAAR[end(w)]]) }));
      }
      case 'merken': {
        // Vor allem Merkwörter (Stufe 4), dazu zwei mit doppelten Buchstaben, ie oder d am Ende.
        const merk = take(words.filter(w => w.lv === 4), 'm:', 4);
        const mehr = take(words.filter(w => w.lv === 3), 'm:', 6 - merk.length);
        return [...merk, ...mehr].map(w => ({ kind, w }));
      }
      case 'hoeren': return take(words, 'h:', n || 6).map(w => ({ kind, w }));
      case 'tippen': return take(words, 't:', n || 6).map(w => ({ kind, w }));
      case 'diktat': return take(words, 'd:', n || 6).map(w => ({ kind, w }));
      default: return take(words, 'w:', n || 6).map(w => ({ kind, w }));
    }
  },

  mount(root, t, api) {
    switch (t.kind) {
      case 'trace': return mountTrace(root, t, api);
      case 'gap': case 'doppel': case 'ie': return mountGap(root, t, api);
      case 'tabelle': return mountTabelle(root, t, api);
      case 'silben': return mountSilben(root, t, api);
      case 'zaubern': return mountZauber(root, t, api);
      case 'verlaengern': return mountVerl(root, t, api);
      case 'merken': return mountDiktat(root, t, api, true);
      case 'gross': return mountGross(root, t, api);
      case 'tippen': return mountType(root, t, api);
      case 'diktat': return mountDiktat(root, t, api);
      case 'hoeren': return mountTiles(root, t, api, false);
      default: return mountTiles(root, t, api, true);
    }
  },
};

/* ---------- Nachspuren ---------- */

function mountTrace(root, t, api) {
  const strokes = STROKES[t.ch];
  const lower = isLower(t.ch);
  const height = lower ? 180 : 140;   // Kleinbuchstaben: zusätzliche Unterlinie für g, j, p, q, y
  root.innerHTML = `<div class="trace panel">
    <svg class="trace-svg${lower ? ' lower' : ''}" viewBox="0 0 100 ${height}" style="aspect-ratio:100/${height}">
      <g class="lines"><line x1="3" x2="97" y1="20" y2="20"/><line class="mid" x1="3" x2="97" y1="70" y2="70"/><line x1="3" x2="97" y1="120" y2="120"/>${lower ? '<line class="low" x1="3" x2="97" y1="170" y2="170"/>' : ''}</g>
      <g class="ghost">${strokes.map(d => `<path d="${d}"/>`).join('')}</g>
      <g class="ink">${strokes.map(d => `<path d="${d}"/>`).join('')}</g>
      <path class="guide"/>
      <g class="demo"></g>
      <g class="handle">
        <circle class="ring" r="8.5"/>
        <circle r="8.5" fill="#ffcb3d" stroke="${INK}" stroke-width="1.6"/>
        <circle r="6" fill="none" stroke="#e9a21f" stroke-width="1"/>
        <text y="3.2" text-anchor="middle">1</text>
      </g>
    </svg>
  </div>`;

  const svg = root.querySelector('.trace-svg');
  const inkPaths = [...root.querySelectorAll('.ink path')];
  const ghostPaths = [...root.querySelectorAll('.ghost path')];
  const guide = root.querySelector('.guide');
  const demo = root.querySelector('.demo');
  const handle = root.querySelector('.handle');
  const ring = handle.querySelector('.ring');
  const label = handle.querySelector('text');

  let cur = -1, samples = [], idx = 0, len = 0;
  let active = false, finished = false;
  let offCount = 0, moveCount = 0;

  inkPaths.forEach(p => {
    const l = p.getTotalLength();
    p.style.strokeDasharray = l + ' ' + l;
    p.style.strokeDashoffset = l;
  });

  function setStroke(k) {
    cur = k;
    const path = inkPaths[k];
    len = path.getTotalLength();
    samples = [];
    for (let l = 0; l < len; l += STEP) samples.push(path.getPointAtLength(l));
    samples.push(path.getPointAtLength(len));
    idx = 0;
    active = false;
    ghostPaths.forEach((g, i) => g.classList.toggle('now', i === k));
    guide.setAttribute('d', strokes[k]);
    label.textContent = k + 1;
    ring.style.display = '';
    demo.innerHTML = `<circle r="3.2"><animateMotion dur="${Math.max(1.1, len / 70).toFixed(2)}s" repeatCount="indefinite" path="${strokes[k]}"/></circle>`;
    moveHandle();
  }

  function moveHandle() {
    const p = samples[idx];
    handle.setAttribute('transform', `translate(${p.x} ${p.y})`);
    const path = inkPaths[cur];
    path.classList.toggle('on', idx > 0);
    path.style.strokeDashoffset = Math.max(0, len - idx * STEP);
  }

  function toSvg(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function track(e) {
    const p = toSvg(e);
    const tol = TOL[e.pointerType] || TOL.touch;
    if (!active) {
      if (dist(p, samples[idx]) > tol * 1.7) return;
      active = true;
      ring.style.display = 'none';
      demo.innerHTML = '';
    }
    moveCount++;
    if (dist(p, samples[idx]) > tol * 1.8) offCount++;
    let moved = false;
    for (;;) {
      let best = -1;
      const max = Math.min(idx + LOOKAHEAD, samples.length - 1);
      for (let j = idx + 1; j <= max; j++) if (dist(p, samples[j]) <= tol) best = j;
      if (best < 0) break;
      idx = best;
      moved = true;
    }
    if (!moved) return;
    moveHandle();
    if (idx >= samples.length - 1) strokeDone();
  }

  async function strokeDone() {
    inkPaths[cur].style.strokeDashoffset = 0;
    inkPaths[cur].classList.add('done');
    active = false;
    if (cur + 1 < strokes.length) {
      sfx('pop');
      setStroke(cur + 1);
      return;
    }
    finished = true;
    svg.classList.add('complete');
    const clean = moveCount === 0 || offCount / moveCount < 0.3;
    const spoken = /\d/.test(t.ch) ? NUMWORDS[Number(t.ch)] : t.ch.toUpperCase();
    markSeen('z:' + t.ch);
    await api.correct({ target: svg, say: spoken });
    api.done(clean);
  }

  let down = false;
  svg.addEventListener('pointerdown', e => {
    if (finished) return;
    e.preventDefault();
    down = true;
    try { svg.setPointerCapture(e.pointerId); } catch { /* ok */ }
    track(e);
  });
  svg.addEventListener('pointermove', e => {
    if (finished || !down) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    if (list.length) { for (const c of list) { if (!finished) track(c); } } else track(e);
  });
  const lift = () => { down = false; active = false; };
  svg.addEventListener('pointerup', lift);
  svg.addEventListener('pointercancel', lift);

  setStroke(0);
}

/* ---------- Wörter bauen (mit Bild oder nur nach Gehör) ---------- */

function mountTiles(root, t, api, withPicture) {
  const word = t.w.w;
  // Fremde Buchstaben dazumischen, die im Wort nicht vorkommen – nach Gehör einen mehr.
  const extras = shuffle([...'aeinrstlmoubdkh'].filter(c => !word.toLowerCase().includes(c))).slice(0, withPicture ? 2 : 3);
  mountBuild(root, {
    parts: [...word], extras, pic: withPicture ? picture(t.w.pic) : null, say: word,
    onSolved: () => markSeen((withPicture ? 'w:' : 'h:') + word),
    // Falscher Buchstabe: Koko spricht das Wort noch einmal und dehnt den Laut an dieser Stelle.
    stress: i => stressed(word, i),
  }, api);
}

/* ---------- Lauttabelle: für jeden Laut das Bild suchen, das so anfängt ---------- */

function mountTabelle(root, t, api) {
  const word = t.w.w;
  const letters = [...word];
  root.innerHTML = `<div class="tabelle">
    <div class="tb-top">
      <button class="pic-card panel build-pic listen" aria-label="Anhören">${picture(t.w.pic)}</button>
      <div class="slots">${letters.map(() => '<span class="slot-l"></span>').join('')}</div>
    </div>
    <div class="tb-grid">${TABELLE.map(([c, pic]) => `<button class="tb-cell" data-c="${c}">${picture(pic)}<b>${c.toUpperCase()}<i>${c}</i></b></button>`).join('')}</div>
  </div>`;
  const slots = [...root.querySelectorAll('.slot-l')];
  const cells = [...root.querySelectorAll('.tb-cell')];
  let pos = 0, mistakes = 0, missHere = 0, locked = false;
  slots[0].classList.add('next');
  api.ready.then(() => { if (api.alive() && pos === 0) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });

  root.querySelector('.tb-grid').addEventListener('click', async e => {
    const cell = e.target.closest('.tb-cell');
    if (!cell || locked) return;
    if (cell.dataset.c === letters[pos].toLowerCase()) {
      sfx('pop');
      cells.forEach(c => c.classList.remove('hint'));
      slots[pos].textContent = letters[pos];   // gross am Wortanfang, sonst klein
      slots[pos].classList.remove('next');
      slots[pos].classList.add('set');
      burst(slots[pos], { n: 5, spread: 40 });
      pos++;
      missHere = 0;
      if (pos < letters.length) { slots[pos].classList.add('next'); return; }
      locked = true;
      markSeen('lt:' + word);
      root.querySelector('.slots').classList.add('ok');
      await api.correct({ target: root.querySelector('.slots'), say: word });
      api.done(mistakes <= 1);   // ein Fehltipp pro Wort zählt nicht
    } else {
      mistakes++;
      missHere++;
      sfx('wrong');
      shake(cell);
      api.koko.talk(stressed(word, pos));
      if (missHere >= 2) cells.find(c => c.dataset.c === letters[pos].toLowerCase()).classList.add('hint');
    }
  });
}

/* ---------- Silbe für Silbe: lange Wörter in Silbenbögen schreiben ---------- */

function mountSilben(root, t, api) {
  const word = t.w.w;
  const syl = t.w.syl.split('-');
  const starts = syl.map((_, k) => syl.slice(0, k).join('').length);
  root.innerHTML = `<div class="build silben${word.length > 7 ? ' long' : ''}">
    <button class="pic-card panel build-pic listen" aria-label="Anhören">${picture(t.w.pic)}</button>
    <div class="slots syl-slots">${syl.map(s => `<span class="syl">${[...s].map(() => '<span class="slot-l"></span>').join('')}</span>`).join('')}</div>
    <div class="tiles"></div>
  </div>`;
  const slots = [...root.querySelectorAll('.slot-l')];
  const groups = [...root.querySelectorAll('.syl')];
  const rack = root.querySelector('.tiles');
  // Pro Silbe nur ihre Buchstaben und zwei fremde dazu
  const others = shuffle([...'aeinrstlmoubdkh'].filter(c => !word.toLowerCase().includes(c)));
  let k = 0, i = 0, mistakes = 0, missHere = 0, locked = false, tiles = [];

  function deal() {
    const parts = [...syl[k]];
    const extras = [others[(2 * k) % others.length], others[(2 * k + 1) % others.length]];
    for (let n = 0; n < 8; n++) {
      tiles = shuffle([...parts, ...extras]);
      if (parts.length < 2 || parts.some((p, j) => tiles[j] !== p)) break;
    }
    rack.innerHTML = tiles.map((c, j) => `<button class="tile" data-i="${j}">${c}</button>`).join('');
    groups.forEach((g, j) => g.classList.toggle('now', j === k));
    slots[starts[k]].classList.add('next');
  }
  deal();
  const say = async () => { await speak(word); if (api.alive() && !locked) await speak(t.sylSay); };
  api.ready.then(() => { if (api.alive() && k === 0 && i === 0) say(); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(t.sylSay); });

  rack.addEventListener('click', async e => {
    const el = e.target.closest('.tile');
    if (!el || locked || el.classList.contains('used')) return;
    const at = starts[k] + i;
    if (tiles[Number(el.dataset.i)] === syl[k][i]) {
      sfx('pop');
      el.classList.add('used');
      rack.querySelectorAll('.tile').forEach(n => n.classList.remove('hint'));
      slots[at].textContent = syl[k][i];
      slots[at].classList.remove('next');
      slots[at].classList.add('set');
      i++;
      missHere = 0;
      if (i < syl[k].length) { slots[at + 1].classList.add('next'); return; }
      // Silbe fertig: der Bogen wird grün
      groups[k].classList.remove('now');
      groups[k].classList.add('done');
      burst(groups[k], { n: 6, spread: 50 });
      k++;
      i = 0;
      if (k < syl.length) { locked = true; await wait(350); locked = false; if (api.alive()) deal(); return; }
      locked = true;
      markSeen('sb:' + word);
      root.querySelector('.slots').classList.add('ok');
      await api.correct({ target: root.querySelector('.slots'), say: word });
      api.done(mistakes <= 1);
    } else {
      mistakes++;
      missHere++;
      sfx('wrong');
      shake(el);
      api.koko.talk(stressed(word, at));
      if (missHere >= 2) {
        const right = [...rack.querySelectorAll('.tile')].find(n => !n.classList.contains('used') && tiles[Number(n.dataset.i)] === syl[k][i]);
        if (right) right.classList.add('hint');
      }
    }
  });
}

/* ---------- Wörter verzaubern: einen Buchstaben austauschen ---------- */

const WAND = `<svg class="zb-wand-svg" viewBox="0 0 64 44" aria-hidden="true">
  <path d="M8 38 L42 14" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M8 38 L42 14" stroke="#7a52a8" stroke-width="4" stroke-linecap="round"/>
  <polygon points="${starPoints(47, 11, 10, 4.4)}" fill="#ffcb3d" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M30 6 v6 M27 9 h6 M58 28 v6 M55 31 h6" stroke="#f0a020" stroke-width="2.6" stroke-linecap="round"/>
</svg>`;

function mountZauber(root, t, api) {
  const from = t.from.w, to = t.to.w, at = t.at;
  root.innerHTML = `<div class="zauber">
    <div class="zb-pics">
      <button class="pic-card panel zb-pic zb-from" aria-label="${from}">${picture(t.from.pic)}</button>
      <span class="zb-wand">${WAND}</span>
      <button class="pic-card panel zb-pic zb-to" aria-label="${to}">${picture(t.to.pic)}</button>
    </div>
    <div class="zb-word">${[...from].map((c, i) => `<button class="tile zb-l" data-i="${i}">${c}</button>`).join('')}</div>
    <div class="choices zb-choices">${t.options.map(o => `<button class="choice panel choice-word zb-opt" data-o="${o}" disabled>${o}</button>`).join('')}</div>
  </div>`;
  const wordEl = root.querySelector('.zb-word');
  const letterEls = [...root.querySelectorAll('.zb-l')];
  const choices = root.querySelector('.zb-choices');
  let picked = false, mistakes = 0, miss1 = 0, miss2 = 0, locked = false;

  const both = async () => { await speak(from); if (api.alive() && !locked) { await wait(200); await speak(to); } };
  api.ready.then(() => { if (api.alive() && !picked) both(); });
  root.querySelector('.zb-from').addEventListener('click', () => { if (!locked) speak(from); });
  root.querySelector('.zb-to').addEventListener('click', () => { if (!locked) speak(to); });

  // 1. Welcher Buchstabe muss weg?
  wordEl.addEventListener('click', async e => {
    const el = e.target.closest('.zb-l');
    if (!el || locked || picked) return;
    if (Number(el.dataset.i) === at) {
      picked = true;
      sfx('pop');
      letterEls.forEach(n => n.classList.remove('hint'));
      el.classList.add('gone');
      el.textContent = '';
      choices.classList.add('open');
      choices.querySelectorAll('.zb-opt').forEach(b => { b.disabled = false; });
      api.koko.talk(stressed(to, at));
    } else {
      mistakes++;
      miss1++;
      sfx('wrong');
      shake(el);
      if (miss1 >= 2) letterEls[at].classList.add('hint');
      await api.koko.say(P('zauber_anders'));
      if (api.alive() && !picked) both();
    }
  });

  // 2. Welcher neue Buchstabe?
  choices.addEventListener('click', async e => {
    const btn = e.target.closest('.zb-opt');
    if (!btn || locked || !picked || btn.disabled) return;
    if (btn.dataset.o === to[at]) {
      locked = true;
      btn.classList.add('ok');
      letterEls[at].textContent = to[at];
      letterEls[at].classList.remove('gone');
      letterEls[at].classList.add('magic');
      wordEl.classList.add('ok');
      markSeen(`zb:${from}>${to}`);
      await api.correct({ target: wordEl, say: to });
      api.done(mistakes <= 1);   // ein Fehltipp zählt nicht
    } else {
      mistakes++;
      miss2++;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, silent: true });
      api.koko.talk(stressed(to, at));
      if (miss2 >= 2) choices.querySelector(`.zb-opt[data-o="${to[at]}"]`).classList.add('hint');
    }
  });
}

/* ---------- Verlängern: d oder t am Ende? ---------- */

function mountVerl(root, t, api) {
  const word = t.w.w, head = word.slice(0, -1), right = word.slice(-1);
  root.innerHTML = `<div class="read gap verl">
    <div class="verl-row">
      <button class="prompt panel pic-word listen" aria-label="Anhören">${picture(t.w.pic)}
        <span>${head}<span class="gap-slot">__</span></span>
      </button>
      <button class="verl-btn panel pulse-btn" aria-label="Verlängern"><span class="verl-two">${picture(t.w.pic)}${picture(t.w.pic)}</span><b>2</b></button>
    </div>
    <div class="choices">${t.options.map(o => `<button class="choice panel choice-word" data-o="${o}">${o}</button>`).join('')}</div>
  </div>`;
  const verlBtn = root.querySelector('.verl-btn');
  let tries = 0, locked = false;
  const verl = () => {
    verlBtn.classList.remove('pulse-btn');
    verlBtn.classList.remove('flash');
    void verlBtn.offsetWidth;
    verlBtn.classList.add('flash');
    return api.koko.talk(t.mzSay);
  };
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });
  verlBtn.addEventListener('click', () => { if (!locked) { sfx('tap'); verl(); } });
  root.querySelector('.choices').addEventListener('click', async e => {
    const btn = e.target.closest('.choice');
    if (!btn || locked || btn.disabled) return;
    if (btn.dataset.o === right) {
      locked = true;
      markSeen('v:' + word);
      btn.classList.add('ok');
      const slot = root.querySelector('.gap-slot');
      slot.textContent = right;
      slot.classList.add('filled');
      // Zur Bestätigung noch einmal verlängert: „zwei Hunde" – da hört man das d.
      await api.correct({ target: root.querySelector('.pic-word'), say: t.mzSay });
      api.done(tries === 0);
    } else {
      tries++;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, silent: true });
      verl();
    }
  });
}

/* ---------- Lückenwort ---------- */

function mountGap(root, t, api) {
  const word = t.w.w, g = t.gap;
  root.innerHTML = `<div class="read gap">
    <button class="prompt panel pic-word listen" aria-label="Anhören">${picture(t.w.pic)}
      <span>${word.slice(0, g.start)}<span class="gap-slot">__</span>${word.slice(g.start + g.len)}</span>
    </button>
    <div class="choices">${shuffle(g.options).map(o => `<button class="choice panel choice-word" data-o="${o}">${o}</button>`).join('')}</div>
  </div>`;
  let tries = 0, locked = false;
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });
  root.querySelector('.choices').addEventListener('click', async e => {
    const btn = e.target.closest('.choice');
    if (!btn || locked || btn.disabled) return;
    if (btn.dataset.o === g.answer) {
      locked = true;
      markSeen('k:' + word);
      btn.classList.add('ok');
      const slot = root.querySelector('.gap-slot');
      slot.textContent = g.answer;
      slot.classList.add('filled');
      await api.correct({ target: root.querySelector('.pic-word'), say: word });
      api.done(tries === 0);
    } else {
      tries++;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, silent: true });
      if (t.kind === 'ie') {
        // Langes i gedehnt vorsprechen (Biiiiene), kurzes i normal – dann die Regel dazu.
        (async () => {
          await api.koko.talk(g.answer === 'ie' ? stressed(word, g.start) : word);
          if (api.alive() && !locked) api.koko.say(P(g.answer === 'ie' ? 'ie_lang' : 'ie_kurz'));
        })();
        return;
      }
      // Koko spricht das Wort mit Betonung auf der Lücke. Steht dort nur ein Mitlaut (Hose),
      // wird der lange Selbstlaut davor gedehnt – genau den soll das Kind hören.
      const at = g.len === 1 && g.start > 0 ? g.start - 1 : g.start;
      api.koko.talk(stressed(word, at));
    }
  });
}

/* ---------- Gross oder klein? (im Satz, mit der Artikelprobe als Hilfe) ---------- */

// Diese Wörter kommen als Lücke nicht dran: Namen (gross, aber keine Artikelprobe) und kleine Füllwörter.
const NICHT_FRAGEN = new Set(['Lea', 'Tom', 'Koko', 'Mama', 'Papa', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen',
  'einem', 'im', 'in', 'am', 'an', 'auf', 'zum', 'zur', 'mit', 'und', 'es', 'ist', 'sind', 'kann', 'hat', 'schon', 'man']);

/** Alle möglichen Lücken: ein Wort (nicht das erste) in einem Satz, gross = Nomen. */
function grossStellen() {
  const sentences = [...content.sentences.filter(s => s.ok).map(s => s.t), ...(content.extras.grossSaetze || [])];
  const out = [];
  for (const sentence of sentences) {
    const words = sentence.replace(/[.!?]$/, '').split(' ');
    words.forEach((text, i) => {
      if (i === 0 || NICHT_FRAGEN.has(text) || text.length < 3) return;
      out.push({ sentence, at: i, text, noun: text[0] === text[0].toUpperCase() });
    });
  }
  return out;
}

function mountGross(root, t, api) {
  const upper = t.text[0].toUpperCase() + t.text.slice(1);
  const lower = t.text.toLowerCase();
  const right = t.noun ? upper : lower;
  const end = t.sentence.match(/[.!?]$/) ? t.sentence.slice(-1) : '';
  const words = t.sentence.replace(/[.!?]$/, '').split(' ');
  const show = words.map((w, i) => (i === t.at ? `<span class="gap-slot gk">?${w.slice(1)}</span>` : w)).join(' ') + end;
  root.innerHTML = `<div class="read gross">
    <button class="prompt panel sentence listen" aria-label="Vorlesen">${show}</button>
    <div class="choices">${shuffle([upper, lower]).map(o => `<button class="choice panel choice-word" data-o="${o}">${o}</button>`).join('')}</div>
  </div>`;
  let locked = false;
  api.ready.then(() => { if (api.alive() && !locked) speak(t.sentence); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(t.sentence); });
  root.querySelector('.choices').addEventListener('click', async e => {
    const btn = e.target.closest('.choice');
    if (!btn || locked) return;
    locked = true;
    const ok = btn.dataset.o === right;
    [...root.querySelectorAll('.choice')].find(b => b.dataset.o === right).classList.add('ok');
    const slot = root.querySelector('.gk');
    slot.textContent = right;
    slot.classList.add('filled');
    markSeen('gk:' + t.text);
    if (ok) {
      await api.correct({ target: btn });
    } else {
      sfx('wrong');
      btn.classList.add('no');
      // Begründen statt nur „falsch": die Artikelprobe
      await api.koko.say(P(t.noun ? 'gross_warum_gross' : 'gross_warum_klein'));
      if (!api.alive()) return;
      await wait(400);
    }
    api.done(ok);
  });
}

/* ---------- Wörter schreiben: Buchstabe für Buchstabe, mit Hilfe ---------- */

const TASTEN = [...'abcdefghijklmnopqrstuvwxyzäöü'];   // Schweizer Schreibweise: ohne Eszett-Taste
// Merkwörter: Auge zu (zudecken und schreiben) und Auge auf (nochmal schauen)
const EYE_ZU = `<svg class="icon" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M5 20 Q24 38 43 20"/><path d="M11 27 L6 33 M20 31 L18 38 M28 31 L30 38 M37 27 L42 33"/></g></svg>`;
const EYE_AUF = `<svg class="icon" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><path d="M4 24 Q24 4 44 24 Q24 44 4 24Z"/><circle cx="24" cy="24" r="6.5" fill="currentColor"/></g></svg>`;

function mountType(root, t, api) {
  const word = t.w.w;
  const letters = [...word];
  root.innerHTML = `<div class="typing">
    <button class="pic-card panel build-pic listen" aria-label="Anhören">${picture(t.w.pic)}</button>
    <div class="slots">${letters.map(() => '<span class="slot-l"></span>').join('')}</div>
    <div class="kb">${TASTEN.map(c => `<button class="kb-key" data-c="${c}">${c}</button>`).join('')}</div>
  </div>`;
  const slots = [...root.querySelectorAll('.slot-l')];
  const keys = [...root.querySelectorAll('.kb-key')];
  let pos = 0, mistakes = 0, missHere = 0, locked = false;
  slots[0].classList.add('next');
  api.ready.then(() => { if (api.alive() && pos === 0) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });

  root.querySelector('.kb').addEventListener('click', async e => {
    const key = e.target.closest('.kb-key');
    if (!key || locked) return;
    if (key.dataset.c === letters[pos].toLowerCase()) {
      sfx('pop');
      keys.forEach(k => k.classList.remove('hint'));
      slots[pos].textContent = letters[pos];   // Grossbuchstabe am Wortanfang kommt von selbst
      slots[pos].classList.remove('next');
      slots[pos].classList.add('set');
      pos++;
      missHere = 0;
      if (pos < letters.length) { slots[pos].classList.add('next'); return; }
      locked = true;
      markSeen('t:' + word);
      root.querySelector('.slots').classList.add('ok');
      await api.correct({ target: root.querySelector('.slots'), say: word });
      api.done(mistakes <= 1);   // ein Fehltipp pro Wort zählt nicht
    } else {
      mistakes++;
      missHere++;
      sfx('wrong');
      shake(key);
      api.koko.talk(stressed(word, pos));
      if (missHere >= 2) keys.find(k => k.dataset.c === letters[pos].toLowerCase()).classList.add('hint');
    }
  });
}

/* ---------- Diktat: ganzes Wort schreiben, dann prüfen und vergleichen ---------- */

/** Unterschied zweier Wörter (Levenshtein) mit der Zuordnung der Buchstaben: same, sub, ins (zu viel), del (fehlt). */
export function compareWords(typed, target) {
  const n = typed.length, m = target.length;
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (typed[i - 1] === target[j - 1] ? 0 : 1));
    }
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (typed[i - 1] === target[j - 1] ? 0 : 1)) {
      ops.push({ op: typed[i - 1] === target[j - 1] ? 'same' : 'sub', a: typed[i - 1], b: target[j - 1] });
      i--; j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {
      ops.push({ op: 'ins', a: typed[i - 1] });
      i--;
    } else {
      ops.push({ op: 'del', b: target[j - 1] });
      j--;
    }
  }
  return { dist: D[n][m], ops: ops.reverse() };
}

/**
 * So klingt ein Wort – für „gut gehört": Schreibt das Kind lautgetreu (Fase, Schtuhl, Hama),
 * ist der Klang derselbe, nur die Rechtschreibung anders.
 */
export function klang(word) {
  return word.toLowerCase()
    .replace(/äu|oi|oy/g, 'eu').replace(/ai/g, 'ei')
    .replace(/^sch(?=[tp])/, 's')
    .replace(/ieh|ih|ie/g, 'i')
    .replace(/([aeiouäöü])h(?![aeiouäöü])/g, '$1')
    .replace(/aa/g, 'a').replace(/ee/g, 'e').replace(/oo/g, 'o')
    .replace(/ä/g, 'e').replace(/ph|v/g, 'f')
    .replace(/chs|x/g, 'ks').replace(/ck/g, 'k').replace(/tz|ts/g, 'z').replace(/dt/g, 't').replace(/qu/g, 'kw')
    .replace(/([bdfgklmnprstz])\1/g, '$1')
    .replace(/d$/, 't').replace(/b$/, 'p').replace(/g$/, 'k')
    .replace(/er$/, 'a');
}

/**
 * merk: Merkwörter – erst das Wort anschauen (die Merkstellen leuchten), dann mit dem Auge zudecken und aus dem
 * Kopf schreiben. Der Anfangsbuchstabe wird von selbst gross, es gibt keine Gross-Taste.
 */
function mountDiktat(root, t, api, merk = false) {
  const word = t.w.w;
  // Bei „nur Grossbuchstaben" zählt Gross/klein nicht, und die Gross-Taste fällt weg.
  const caps = document.documentElement.classList.contains('caps');
  const key = c => `<button class="kb-key" data-c="${c}">${c}</button>`;
  // Merkwort: die Merkstellen gelb hervorheben
  let model = word;
  if (merk) {
    model = '';
    let k = 0;
    for (const [a, n] of merkstellen(word)) { model += word.slice(k, a) + `<span class="mk">${word.slice(a, a + n)}</span>`; k = a + n; }
    model += word.slice(k);
  }
  root.innerHTML = `<div class="typing diktat${merk ? ' merk look' : ''}">
    <div class="dk-row">
      ${merk ? `<button class="pic-card panel mk-pic listen" aria-label="Anhören">${picture(t.w.pic)}</button>`
    : `<button class="listen-btn listen" aria-label="Anhören">${ICON.sound}</button>`}
      <div class="dk-line panel"><span class="dk-text"></span>${merk ? `<span class="mk-word">${model}</span>` : ''}<i class="dk-caret"></i></div>
      ${merk ? `<button class="key key-eye pulse-btn" aria-label="Zudecken">${EYE_ZU}</button>` : ''}
      <button class="key key-del" aria-label="Löschen">${ICON.del}</button>
      <button class="key key-ok" aria-label="Prüfen" disabled>${ICON.check}</button>
    </div>
    <div class="dk-compare" hidden></div>
    <div class="kb">${TASTEN.slice(0, 20).map(key).join('')}${caps || merk ? '' : '<button class="kb-key kb-shift" data-c="shift" aria-label="Grossbuchstabe">⇧</button>'}${TASTEN.slice(20).map(key).join('')}</div>
  </div>`;
  const textEl = root.querySelector('.dk-text'), ok = root.querySelector('.key-ok'), kb = root.querySelector('.kb');
  const compareEl = root.querySelector('.dk-compare');
  let text = '', shift = false, fixing = false, locked = false, fixTries = 0;
  let looking = merk, peeks = 0;   // Merkwort: zuerst anschauen; Nochmal-Schauen ist einmal frei
  const typing = root.querySelector('.typing');
  const eye = root.querySelector('.key-eye');
  if (eye) {
    eye.addEventListener('click', () => {
      if (locked || fixing) return;
      sfx('tap');
      looking = !looking;
      if (looking) { peeks++; text = ''; shift = false; }
      typing.classList.toggle('look', looking);
      eye.classList.remove('pulse-btn');
      eye.innerHTML = looking ? EYE_ZU : EYE_AUF;
      eye.setAttribute('aria-label', looking ? 'Zudecken' : 'Nochmal schauen');
      render();
    });
  }
  const same = s => (caps ? s.toLowerCase() : s);
  const render = () => {
    textEl.textContent = text;
    ok.disabled = text === '' || looking;
    kb.classList.toggle('shift', shift);
  };
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });

  kb.addEventListener('click', e => {
    const k = e.target.closest('.kb-key');
    if (!k || locked || looking) return;
    sfx('tap');
    if (k.dataset.c === 'shift') { shift = !shift; return render(); }
    if (text.length >= 14) return;
    text += shift || (merk && text === '') ? k.dataset.c.toUpperCase() : k.dataset.c;
    shift = false;
    render();
  });
  root.querySelector('.key-del').addEventListener('click', () => {
    if (locked || looking || !text) return;
    sfx('tap');
    text = text.slice(0, -1);
    render();
  });

  /** Zeigt unter dem Wort des Kindes die richtige Schreibweise; was anders ist, leuchtet. */
  function showCompare(ops) {
    const mine = ops.filter(o => o.op !== 'del').map(o => `<span class="${o.op === 'same' ? '' : 'bad'}">${o.a}</span>`).join('');
    const right = ops.filter(o => o.op !== 'ins').map(o => `<span class="${o.op === 'same' ? '' : 'good'}">${o.b}</span>`).join('');
    compareEl.innerHTML = `<div class="dk-mine">${mine}</div><div class="dk-right">${right}</div>`;
    compareEl.hidden = false;
  }

  ok.addEventListener('click', async () => {
    if (locked || looking || !text) return;
    const { dist, ops } = compareWords(same(text), same(word));
    if (fixing) {
      // Berichtigung: abschreiben. Zählt nicht mehr für die Sterne, aber das richtige Wort bleibt hängen.
      if (dist === 0) {
        locked = true;
        markSeen((merk ? 'm:' : 'd:') + word);
        root.querySelector('.dk-line').classList.add('ok');
        await api.correct({ target: root.querySelector('.dk-line'), say: word });
        api.done(false);
        return;
      }
      fixTries++;
      if (fixTries < 2) {
        api.wrong({ target: root.querySelector('.dk-line'), say: P('diktat_abschreiben') });
        text = '';
        return render();
      }
      locked = true;
      sfx('wrong');
      await Promise.all([api.koko.say(P('solution')), wait(1500)]);
      api.done(false);
      return;
    }
    if (dist === 0) {
      locked = true;
      markSeen((merk ? 'm:' : 'd:') + word);
      root.querySelector('.dk-line').classList.add('ok');
      await api.correct({ target: root.querySelector('.dk-line'), say: word });
      api.done(peeks <= 1);   // einmal nochmal schauen ist erlaubt
      return;
    }
    // Nur ein fehlerfreies Wort zählt (auch Gross/klein): sonst vergleichen und richtig abschreiben.
    showCompare(ops);
    if (eye) eye.hidden = true;   // die Vorlage steht jetzt im Vergleich
    sfx('wrong');
    shake(root.querySelector('.dk-line'));
    locked = true;
    const onlyCase = !caps && text.toLowerCase() === word.toLowerCase();
    await api.koko.say(P(onlyCase ? 'diktat_gross' : klang(text) === klang(word) ? 'diktat_gut_gehoert' : 'diktat_vergleich'));
    if (!api.alive()) return;
    api.koko.say(P('diktat_abschreiben'));
    fixing = true;
    locked = false;
    text = '';
    shift = false;
    compareEl.classList.add('model');
    render();
  });
}
