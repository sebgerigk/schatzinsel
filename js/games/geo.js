// Balloninsel, Gebiet Strand – von oben schauen:
//   vonoben – Wie sieht das Ding von oben aus? (und umgekehrt)
//   zimmer  – Kokos Zimmer und sein Plan: Möbel finden, kleine Dinge finden, Möbel in den Plan legen
//   insel   – Welche Karte zeigt die Insel? (und umgekehrt: Welches Bild passt zur Karte?)
//   zeichen – Kartenzeichen: Bild → Zeichen, Zeichen → Bild, „Tippe auf alle …“
// Gebiet Dschungel (Wege, Schulweg, Lebensräume) steht in geo-wege.js, Gebiet Berge in geo-berge.js,
// geo-wo.js und geo-europa.js.
// Regeln (docs/konzept-geografieinsel.md, Abschnitt 6): Wo ein Tipp genügt, zählt der erste; bei Aufgaben mit
// mehreren Tipps ist einer frei. Falsch Getipptes wird blass und gesperrt, beim zweiten Fehltipp kommt eine Hilfe,
// beim dritten zeigt Koko die Lösung. Tipps auf Stellen ohne Bedeutung zählen nie als Fehler.
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shuffle, pick, wait, shake } from '../engine/util.js';
import { one, choices, question, breathe, markOk, draggable, hoerBtn } from './geo-ui.js';
import { WEGE_INTRO, wegeLabel, makeWege, mountWege } from './geo-wege.js';
import { BERGE_INTRO, bergeLabel, makeBerge, mountBerge, schweizFrage, makeFlug } from './geo-berge.js';
import { WO_INTRO, woLabel, makeWo, mountWo } from './geo-wo.js';
import { EUROPA_INTRO, europaLabel, makeEuropa, mountEuropa, mountWahl } from './geo-europa.js';
import {
  DINGE, UEBERRASCHUNG, obenSvg, seiteSvg, kippHtml, lookDownSvg, SLOTS, MOEBEL, KLEIN, roomSvg, planSvg,
  INSELDINGE, panoramaSvg, islandMapSvg, ZEICHEN_ARTEN, echtSvg, zeichenSvg, tileSvg,
} from '../art/karten.js';

const NAME = {
  eimer: 'Eimer', tasse: 'Tasse', topf: 'Topf', ball: 'Ball', hut: 'Hut', schirm: 'Schirm', baum: 'Baum', tisch: 'Tisch',
  stuhl: 'Stuhl', bett: 'Bett', auto: 'Auto', schiff: 'Schiff', kuh: 'Kuh', haus: 'Haus', kiste: 'Truhe', lampe: 'Lampe',
  blume: 'Blume', katze: 'Katze', schuh: 'Schuh', wald: 'Wald', see: 'See', fluss: 'Fluss', berg: 'Berg', bruecke: 'Brücke',
  strasse: 'Strasse', bahn: 'Bahn', kirche: 'Kirche',
};

const INTRO = {
  vonoben: 'geo_vonoben_intro', 'vonoben-um': 'geo_vonoben_umgekehrt',
  zimmer: 'geo_zimmer_intro', 'zimmer-klein': 'geo_zimmer_klein_intro', 'zimmer-legen': 'geo_zimmer_legen_intro',
  insel: 'geo_insel_intro', 'insel-um': 'geo_insel_umgekehrt',
  zeichen: 'geo_zeichen_intro', 'zeichen-um': 'geo_zeichen_umgekehrt', 'zeichen-alle': 'geo_zeichen_alle_intro',
  ...WEGE_INTRO,
  ...BERGE_INTRO,
  ...WO_INTRO,
  ...EUROPA_INTRO,
};

/* ---------- 1 · Von oben ---------- */

const DEMO = 'eimer';   // damit führt Koko das Kippen vor (Satz geo_vonoben_demo)

function makeVonoben() {
  const all = Object.keys(DINGE);
  const used = new Set();
  const take = list => { const k = shuffle(list.filter(x => !used.has(x)))[0]; used.add(k); return k; };
  const group = (k, same) => shuffle(all.filter(x => x !== k && (!!DINGE[x].round === !!DINGE[k].round) === same));
  const task = (kind, k, others) => ({ kind, k, options: shuffle([k, ...others]) });
  // 1–3: deutlich verschiedene Dinge (eines überrascht von oben). Immer zwei runde und zwei eckige Antworten,
  // sonst wäre die richtige der Ausreisser. · 4–6: lauter ähnliche Formen · 7–8: umgekehrt
  const mixed = (k, not = []) => [...group(k, true).filter(x => !not.includes(x)).slice(0, 1), ...group(k, false).filter(x => !not.includes(x)).slice(0, 2)];
  const plain = all.filter(k => !UEBERRASCHUNG.includes(k) && k !== DEMO);
  const easy = [take(plain), take(plain), take(UEBERRASCHUNG)].map((k, i) => task('vonoben', k, mixed(k, i ? [] : [DEMO])));
  // Zum Einstieg zeigt Koko mit einem Eimer, was „von oben“ heisst.
  Object.assign(easy[0], { demo: DEMO, intro: 'geo_vonoben_demo' });
  const similar = [take(all.filter(k => DINGE[k].round)), take(all.filter(k => DINGE[k].round)), take(all.filter(k => !DINGE[k].round))]
    .map(k => task('vonoben', k, group(k, true).slice(0, 3)));
  const back = [take(all), take(all)].map(k => task('vonoben-um', k, group(k, true).slice(0, 3)));
  return [...easy, ...similar, ...back];
}

function mountVonoben(root, t, api) {
  const um = t.kind === 'vonoben-um';
  root.innerHTML = `<div class="geo-vonoben${t.demo ? ' vorher' : ''}">
    <div class="panel geo-object">${lookDownSvg()}<div class="geo-side">${kippHtml(t.demo || t.k, um)}</div>${hoerBtn()}</div>
    <div class="geo-opts">${t.options.map(o => `<button class="choice panel choice-pic geo-opt" data-k="${o}">${um ? seiteSvg(o) : obenSvg(o)}</button>`).join('')}</div>
  </div>`;
  const side = root.querySelector('.geo-side');
  /** Das Ding kippt (oder kippt zurück): von der Seite in die Draufsicht. */
  const tip = up => side.querySelector('.geo-kipp').classList.toggle('oben', up);

  // Vorführung vor der ersten Aufgabe; die Antworten erscheinen erst danach.
  const demo = async () => {
    const intro = api.ready;
    await wait(900);
    tip(true);
    await Promise.all([intro, wait(2600)]);
    await wait(500);
    if (!api.alive()) return;
    side.innerHTML = kippHtml(t.k);
    root.querySelector('.geo-vonoben').classList.remove('vorher');
  };
  const q = question(root, api, P(um ? 'geo_vonoben_umgekehrt' : 'geo_vonoben_intro'), t.demo ? { ready: demo() } : { spoken: !t.intro });
  choices(root.querySelector('.geo-opts'), api, q, {
    right: t.k,
    name: k => P('geo_ding_' + k),
    // Hilfe: Das Ding kippt vor den Augen des Kindes in die andere Ansicht.
    hint: { say: P('geo_tipp_' + t.k), show: () => { root.querySelector('.geo-object').classList.add('geo-glow'); tip(!um); } },
    correctSay: P('geo_ding_' + t.k),
    onRight: () => { tip(!um); },
  });
}

/* ---------- 2 · Kokos Zimmer ---------- */

/** Ein Zimmer. Steht vorne ein Möbel, kommt dahinter kein kleines Ding zu liegen – man sähe es nicht. */
function makeRoom(nItems, nSmall) {
  for (;;) {
    const slots = shuffle(SLOTS.map((_, i) => i));
    const items = shuffle(MOEBEL).slice(0, nItems).map((k, i) => ({ k, slot: slots[i] }));
    const small = shuffle(KLEIN).slice(0, nSmall).map((k, i) => ({ k, slot: slots[nItems + i] }));
    // Plätze: gerade Nummer hinten, die nächste Nummer steht davor
    if (small.some(it => it.slot % 2 === 0 && items.some(m => m.slot === it.slot + 1))) continue;
    return { items, small, free: slots.slice(nItems + nSmall) };
  }
}

/** Möbel, vor denen nichts steht: Nur nach ihnen fragt Koko. */
const freeView = room => shuffle(room.items.filter(it => it.slot % 2 === 1 || !room.items.some(m => m.slot === it.slot + 1)));

function makeZimmer() {
  const out = [];
  const asked = new Set();
  for (let i = 0; i < 3; i++) {
    const room = makeRoom(4, 0);
    const list = freeView(room).map(it => it.k), k = list.find(x => !asked.has(x)) || list[0];
    asked.add(k);
    out.push({ kind: 'zimmer', room, k });
  }
  const askedSmall = new Set();
  for (let i = 0; i < 3; i++) {
    const room = makeRoom(4, 4);
    const k = shuffle(room.small.map(it => it.k)).find(x => !askedSmall.has(x));
    askedSmall.add(k);
    out.push({ kind: 'zimmer-klein', room, k });
  }
  for (let i = 0; i < 2; i++) {
    const room = makeRoom(5, 0);
    const it = freeView(room)[0];
    out.push({ kind: 'zimmer-legen', room, k: it.k, slot: it.slot, holes: shuffle([it.slot, ...room.free]) });
  }
  return out;
}

function mountZimmer(root, t, api) {
  const legen = t.kind === 'zimmer-legen', klein = t.kind === 'zimmer-klein';
  root.innerHTML = `<div class="geo-zimmer">
    <div class="panel geo-room">${roomSvg(t.room)}</div>
    <div class="panel geo-plan">${planSvg(t.room, legen ? { hide: t.k, empty: t.holes } : {})}${legen ? `<div class="geo-piece panel">${obenSvg(t.k)}</div>` : ''}${hoerBtn()}</div>
  </div>`;
  const q = question(root, api, P((legen ? 'geo_zimmer_leg_' : klein ? 'geo_zimmer_wo_' : 'geo_zimmer_tippe_') + t.k));
  // Im Zimmerbild antippen: Koko sagt, was das ist (zählt nicht).
  root.querySelector('.geo-room').addEventListener('click', e => {
    const th = e.target.closest('.geo-thing');
    if (!th || q.over) return;
    sfx('pop');
    if (q.open) api.koko.say(P('geo_ding_' + th.dataset.k)); else shake(th);
  });
  const glow = () => { const th = root.querySelector(`.geo-room .geo-thing[data-k="${t.k}"]`); if (th) th.classList.add('geo-glow'); };
  const box = root.querySelector('.geo-plan svg');
  const piece = root.querySelector('.geo-piece');
  choices(box, api, q, {
    right: legen ? t.slot : t.k,
    keyAttr: legen ? 'slot' : 'k',
    // Bei den kleinen Dingen sind nur die Punkte Antworten, beim Hineinlegen nur die Lücken.
    ignore: el => {
      const spot = el.closest('.geo-spot');
      if (!spot) return true;
      const other = (klein && !spot.classList.contains('geo-dot')) || (legen && !spot.classList.contains('geo-hole'));
      if (other && q.open) api.koko.say(P('geo_da_' + spot.dataset.k));
      return other;
    },
    name: k => (legen ? P('geo_zimmer_falscher_platz') : P('geo_da_' + k)),
    hint: { say: P('geo_zimmer_schau'), show: glow },
    correctSay: one(P('praise')),
    onRight: () => {
      if (!legen) return null;
      piece.remove();
      box.innerHTML = planSvg(t.room).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      const placed = box.querySelector(`[data-k="${t.k}"]`);
      markOk(placed);
      return placed;
    },
  });
  // Das Möbel lässt sich auch auf seinen Platz ziehen.
  if (legen) draggable(piece, '.geo-piece', {
    ghost: () => obenSvg(t.k),
    can: () => !q.over,
    tap: el => { sfx('pop'); shake(el); },
    drop: (el, under) => { const hole = under.closest('.geo-hole'); if (hole) hole.dispatchEvent(new MouseEvent('click', { bubbles: true })); },
  });
}

/* ---------- 3 · Die Insel von oben ---------- */

function makeIsland(n) {
  const xs = shuffle(n === 3 ? [0.1, 0.5, 0.9] : n === 4 ? [0.05, 0.35, 0.65, 0.95] : [0, 0.25, 0.5, 0.75, 1]);
  return shuffle(INSELDINGE).slice(0, n).map((k, i) => ({ k, x: xs[i], y: 0.15 + Math.random() * 0.7 }));
}

/** Abwandlungen einer Insel: etwas fehlt, etwas zu viel, zwei vertauscht, alles verkehrt herum. */
function variant(things, kind) {
  const copy = things.map(t => ({ ...t }));
  if (kind === 'fehlt') return shuffle(copy).slice(1);
  if (kind === 'zuviel') {
    const k = pick(INSELDINGE.filter(x => !copy.some(t => t.k === x)));
    const gaps = copy.length === 3 ? [0.3, 0.7] : [0.125, 0.375, 0.625, 0.875];
    return [...copy, { k, x: pick(gaps), y: 0.15 + Math.random() * 0.7 }];
  }
  if (kind === 'platz') {
    // zwei Nachbarn tauschen (nicht die beiden äussersten: das sähe aus wie „verkehrt“)
    const order = [...copy].sort((a, b) => a.x - b.x);
    const i = Math.floor(Math.random() * (order.length - 1));
    const a = order[i], b = order[i + 1];
    [a.k, b.k] = [b.k, a.k];
    return copy;
  }
  return copy.map(t => ({ ...t, x: 1 - t.x }));   // verkehrt
}

function makeInsel() {
  const forward = n => {
    const things = makeIsland(n);
    return { kind: 'insel', things, options: shuffle(['ok', 'fehlt', 'zuviel', 'platz'].map(id => ({ id, things: id === 'ok' ? things : variant(things, id) }))) };
  };
  const back = () => {
    const things = makeIsland(4);
    return { kind: 'insel-um', things, options: shuffle(['ok', 'platz', 'verkehrt', 'fehlt'].map(id => ({ id, things: id === 'ok' ? things : variant(things, id) }))) };
  };
  return [forward(3), forward(3), forward(3), forward(5), forward(5), forward(5), back(), back()];
}

function mountInsel(root, t, api) {
  const um = t.kind === 'insel-um';
  root.innerHTML = `<div class="geo-insel${um ? ' um' : ''}">
    <div class="panel geo-pano">${um ? islandMapSvg(t.things) : panoramaSvg(t.things)}${hoerBtn()}</div>
    <div class="geo-opts geo-maps">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${um ? panoramaSvg(o.things) : islandMapSvg(o.things)}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P(um ? 'geo_insel_umgekehrt' : 'geo_insel_intro'), { spoken: true });
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok',
    keyAttr: 'opt',   // die Dinge in den Karten haben selbst data-k
    name: id => P('geo_insel_' + id),
    hint: {
      say: P('geo_insel_genau'),
      // Die Dinge oben wackeln eins nach dem anderen: So vergleicht das Kind Stück für Stück.
      show: () => root.querySelectorAll('.geo-pano .geo-thing').forEach((th, i) => { th.style.animationDelay = (i * 0.45) + 's'; th.classList.add('geo-seq'); }),
    },
    correctSay: one(P('praise')),
  });
}

/* ---------- 4 · Kartenzeichen ---------- */

const ALLE = {
  bruecke: ['strasse', 'fluss', 'bahn', 'see', 'wald'],
  haus: ['kirche', 'wald', 'see', 'strasse', 'berg'],
  wald: ['see', 'berg', 'haus', 'fluss', 'kirche'],
};

function makeZeichen() {
  const pool = k => shuffle(ZEICHEN_ARTEN.filter(x => x !== k)).slice(0, 3);
  const a = shuffle(['wald', 'see', 'haus', 'berg']).slice(0, 3).map(k => ({ kind: 'zeichen', k, options: shuffle([k, ...pool(k)]) }));
  const b = shuffle(['fluss', 'bruecke', 'strasse', 'bahn', 'kirche']).slice(0, 3).map(k => ({ kind: 'zeichen-um', k, options: shuffle([k, ...pool(k)]) }));
  const c = shuffle(Object.keys(ALLE)).slice(0, 2).map(k => {
    const others = Array.from({ length: 9 }, (_, i) => ALLE[k][i % ALLE[k].length]);
    return { kind: 'zeichen-alle', k, tiles: shuffle([k, k, k, ...others]) };
  });
  return [...a, ...b, ...c];
}

function mountZeichen(root, t, api) {
  if (t.kind === 'zeichen-alle') return mountAlle(root, t, api);
  const um = t.kind === 'zeichen-um';
  root.innerHTML = `<div class="geo-vonoben geo-zeichen">
    <div class="panel geo-object"><div class="geo-side">${um ? zeichenSvg(t.k) : echtSvg(t.k)}</div>${hoerBtn()}</div>
    <div class="geo-opts">${t.options.map(o => `<button class="choice panel choice-pic geo-opt" data-k="${o}">${um ? echtSvg(o) : zeichenSvg(o)}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P(um ? 'geo_zeichen_umgekehrt' : 'geo_zeichen_frage_' + t.k), { spoken: um });
  choices(root.querySelector('.geo-opts'), api, q, {
    right: t.k,
    name: k => P((um ? 'geo_ist_' : 'geo_zeichen_') + k),
    hint: { say: P('geo_zeichen_tipp_' + t.k), show: () => root.querySelector('.geo-object').classList.add('geo-glow') },
    correctSay: P((um ? 'geo_ist_' : 'geo_zeichen_') + t.k),
  });
}

/** Tippe auf alle Brücken (Häuser, Wälder): ein Fehltipp ist frei, falsch Getipptes wird blass. Keine Sackgasse. */
function mountAlle(root, t, api) {
  root.innerHTML = `<div class="geo-alle">
    <div class="panel geo-alle-ziel">${zeichenSvg(t.k)}${hoerBtn()}</div>
    <div class="panel geo-alle-map">${t.tiles.map((k, i) => `<button class="geo-tile" data-i="${i}">${tileSvg(k)}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P('geo_alle_' + t.k));
  let left = 3, mistakes = 0, busy = false;
  root.querySelector('.geo-alle-map').addEventListener('click', async e => {
    const btn = e.target.closest('.geo-tile');
    if (!btn || q.over || busy || btn.disabled) return;
    const k = t.tiles[Number(btn.dataset.i)];
    if (k !== t.k) {
      if (!q.open) { sfx('tap'); shake(btn); return; }
      btn.disabled = true;
      mistakes++;
      btn.classList.add('no');
      busy = true;
      await breathe(api.wrong({ target: btn, say: mistakes === 2 ? P('geo_zeichen_tipp_' + t.k) : P('geo_zeichen_' + k) }));
      busy = false;
      return;
    }
    btn.disabled = true;
    btn.classList.add('ok');
    if (--left > 0) { sfx('pop'); return; }
    q.over = true;
    await api.correct({ target: btn });
    api.done(mistakes <= 1);
  });
}

/* ---------- 12 · Ballonfahrt: je eine schwierigere Aufgabe aus sieben Stationen, zum Schluss ein Flug ---------- */

function makeBallonfahrt() {
  const tasks = [makeVonoben()[4], makeInsel()[4], makeWege('weg')[4], makeWege('schulweg')[6],
    makeWege('tiere')[4], makeWo()[3], schweizFrage('matterhorn'), makeFlug()];
  tasks[0] = { ...tasks[0], intro: 'geo_ballonfahrt_intro' };
  return tasks;
}

/* ---------- Schnittstelle für die Runde ---------- */

export const geo = {
  intro: (opts, t) => P(t.intro || INTRO[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (WEGE_INTRO[t.kind]) return wegeLabel(t);
    if (BERGE_INTRO[t.kind]) return bergeLabel(t);
    if (WO_INTRO[t.kind]) return woLabel(t);
    if (EUROPA_INTRO[t.kind]) return europaLabel(t);
    if (t.kind === 'vonoben') return `${NAME[t.k]} von oben erkennen`;
    if (t.kind === 'vonoben-um') return `Von oben gesehen: ${NAME[t.k]}`;
    if (t.kind === 'zimmer') return `Im Plan: ${NAME[t.k]} finden`;
    if (t.kind === 'zimmer-klein') return `Im Plan: wo ist ${t.k === 'katze' ? 'die' : 'der'} ${NAME[t.k]}?`;
    if (t.kind === 'zimmer-legen') return `${NAME[t.k]} in den Plan legen`;
    if (t.kind === 'insel') return `Karte zur Insel (${t.things.length} Dinge)`;
    if (t.kind === 'insel-um') return 'Inselbild zur Karte';
    if (t.kind === 'zeichen') return `Kartenzeichen für ${NAME[t.k]}`;
    if (t.kind === 'zeichen-um') return `Kartenzeichen ${NAME[t.k]} lesen`;
    return `Alle Zeichen für ${NAME[t.k]} finden`;
  },
  makeTasks({ kind }) {
    if (kind === 'vonoben') return makeVonoben();
    if (kind === 'zimmer') return makeZimmer();
    if (kind === 'insel') return makeInsel();
    if (kind === 'zeichen') return makeZeichen();
    if (BERGE_INTRO[kind]) return makeBerge(kind);
    if (kind === 'wo') return makeWo();
    if (kind === 'europa') return makeEuropa();
    if (kind === 'mix') return makeBallonfahrt();
    return makeWege(kind);
  },
  /** Nach den Aufgaben, ohne Wertung: In Europa darf das Kind selbst weiterreisen. */
  after: ({ kind }, tasks) => (kind === 'europa' ? (root, api) => mountWahl(root, tasks[tasks.length - 1].heft, api) : null),
  mount(root, t, api) {
    if (WEGE_INTRO[t.kind]) return mountWege(root, t, api);
    if (BERGE_INTRO[t.kind]) return mountBerge(root, t, api);
    if (WO_INTRO[t.kind]) return mountWo(root, t, api);
    if (EUROPA_INTRO[t.kind]) return mountEuropa(root, t, api);
    if (t.kind.startsWith('vonoben')) return mountVonoben(root, t, api);
    if (t.kind.startsWith('zimmer')) return mountZimmer(root, t, api);
    if (t.kind.startsWith('insel')) return mountInsel(root, t, api);
    return mountZeichen(root, t, api);
  },
};
