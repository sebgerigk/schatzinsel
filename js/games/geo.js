// Balloninsel, Gebiet Strand – von oben schauen:
//   vonoben – Wie sieht das Ding von oben aus?; tisch: ein gedeckter Tisch von oben, zuletzt mit zwei Reihen
//   zimmer  – Kokos Zimmer und sein Plan: kleine Dinge finden, Möbel hineinlegen; -um: Der Plan liegt verkehrt herum
//   insel   – Welche Karte zeigt die Insel?; insel-boot: Was sieht Koko vom Boot aus – von vorne, hinten oder von der Seite?
//   (Kartenzeichen stehen in geo-zeichen.js.)
// Gebiet Dschungel (Wege, Lebensräume) steht in geo-wege.js, der Schulweg in geo-schulweg.js, Gebiet Berge in geo-berge.js,
// geo-wo.js und geo-europa.js.
// Regeln (docs/konzept-geografieinsel.md, Abschnitt 6): Wo ein Tipp genügt, zählt der erste; bei Aufgaben mit
// mehreren Tipps ist einer frei. Falsch Getipptes wird blass und gesperrt, beim zweiten Fehltipp kommt eine Hilfe,
// beim dritten zeigt Koko die Lösung. Tipps auf Stellen ohne Bedeutung zählen nie als Fehler.
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shuffle, pick, wait, shake } from '../engine/util.js';
import { one, choices, question, breathe, markOk, draggable, hoerBtn } from './geo-ui.js';
import { ZEICHEN_INTRO, zeichenLabel, makeZeichen, mountZeichen } from './geo-zeichen.js';
import { WEGE_INTRO, wegeLabel, makeWege, mountWege } from './geo-wege.js';
import { makeSchulweg, mountSchulweg, schulwegLabel } from './geo-schulweg.js';
import { BERGE_INTRO, bergeLabel, makeBerge, mountBerge, schweizFrage, makeFlug } from './geo-berge.js';
import { WO_INTRO, woLabel, makeWo, mountWo } from './geo-wo.js';
import { EUROPA_INTRO, europaLabel, makeEuropa, mountEuropa, mountWahl } from './geo-europa.js';
import {
  DINGE, UEBERRASCHUNG, obenSvg, kippHtml, lookDownSvg, SLOTS, MOEBEL, KLEIN, roomSvg, planSvg,
  INSELDINGE, panoramaSvg, islandMapSvg, vomBoot, tischSvg, tischObenSvg,
} from '../art/karten.js';

const NAME = {
  eimer: 'Eimer', tasse: 'Tasse', topf: 'Topf', ball: 'Ball', hut: 'Hut', schirm: 'Schirm', baum: 'Baum', tisch: 'Tisch',
  stuhl: 'Stuhl', bett: 'Bett', auto: 'Auto', schiff: 'Schiff', kuh: 'Kuh', haus: 'Haus', kiste: 'Truhe', lampe: 'Lampe',
  blume: 'Blume', katze: 'Katze', schuh: 'Schuh', wald: 'Wald', see: 'See', fluss: 'Fluss', berg: 'Berg', bruecke: 'Brücke',
  strasse: 'Strasse', bahn: 'Bahn', kirche: 'Kirche',
};

const INTRO = {
  vonoben: 'geo_vonoben_intro', tisch: 'geo_tisch_intro',
  'zimmer-klein': 'geo_zimmer_intro', 'zimmer-legen': 'geo_zimmer_legen_intro',
  'zimmer-klein-um': 'geo_zimmer_um_intro', 'zimmer-legen-um': 'geo_zimmer_legen_um_intro',
  insel: 'geo_insel_intro', 'insel-boot': 'geo_insel_boot_intro',
  ...ZEICHEN_INTRO,
  ...WEGE_INTRO,
  schulweg: 'geo_schulweg_intro',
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
  // 1: zum Einstieg zeigt Koko mit einem Eimer, was „von oben“ heisst · 2–3: lauter ähnliche Formen ·
  // 4–5: ein gedeckter Tisch, vier Dinge in der richtigen Reihenfolge · 6–8: zwei Reihen, hinten und vorne
  const erste = take(UEBERRASCHUNG);
  const start = { ...task('vonoben', erste, [...group(erste, true).filter(x => x !== DEMO).slice(0, 1), ...group(erste, false).filter(x => x !== DEMO).slice(0, 2)]), demo: DEMO, intro: 'geo_vonoben_demo' };
  const similar = [take(all.filter(k => DINGE[k].round)), take(all.filter(k => !DINGE[k].round))].map(k => task('vonoben', k, group(k, true).slice(0, 3)));
  return [start, ...similar, makeTisch(), makeTisch(), makeReihen(), makeReihen(), makeReihen()];
}

/** Vier Dinge auf einem Tisch. Falsch sind: zwei Nachbarn vertauscht, alles gespiegelt, ein Ding ausgetauscht. */
const TISCHDINGE = ['tasse', 'topf', 'eimer', 'hut', 'ball', 'schirm'];
const tausche = (list, i, j) => { const l = [...list]; [l[i], l[j]] = [l[j], l[i]]; return l; };
function makeTisch() {
  const ks = shuffle(TISCHDINGE), vier = ks.slice(0, 4), xs = [0, 1 / 3, 2 / 3, 1];
  const reihe = list => list.map((k, i) => ({ k, x: xs[i] }));
  const i = Math.floor(Math.random() * 3), anders = [...vier]; anders[Math.floor(Math.random() * 4)] = ks[4];
  return { kind: 'tisch', things: reihe(vier), options: shuffle([['ok', vier], ['platz', tausche(vier, i, i + 1)], ['verkehrt', [...vier].reverse()], ['anders', anders]].map(([id, l]) => ({ id, things: reihe(l) }))) };
}
/** Fünf Dinge in zwei Reihen: hinten drei, vorne zwei. Falsch sind: gespiegelt, zwei vertauscht, eines hinten statt vorne. */
function makeReihen() {
  const orte = [[0, 0], [0.5, 0], [1, 0], [0.22, 1], [0.78, 1]], fuenf = shuffle(TISCHDINGE).slice(0, 5);
  const stell = list => list.map((k, i) => ({ k, x: orte[i][0], y: orte[i][1] }));
  const [a, b, c, d, e] = fuenf, seite = Math.random() < 0.5;
  // „reihen“: ein Ding von vorne und das schräg dahinter haben die Plätze getauscht
  return { kind: 'tisch', zwei: true, things: stell(fuenf), options: shuffle([['ok', fuenf], ['verkehrt', [c, b, a, e, d]], ['platz', seite ? [b, a, c, d, e] : [a, c, b, d, e]], ['reihen', seite ? [a, b, e, d, c] : [d, b, c, a, e]]].map(([id, l]) => ({ id, things: stell(l) }))) };
}

function mountVonoben(root, t, api) {
  root.innerHTML = `<div class="geo-vonoben${t.demo ? ' vorher' : ''}">
    <div class="panel geo-object">${lookDownSvg()}<div class="geo-side">${kippHtml(t.demo || t.k)}</div>${hoerBtn()}</div>
    <div class="geo-opts">${t.options.map(o => `<button class="choice panel choice-pic geo-opt" data-k="${o}">${obenSvg(o)}</button>`).join('')}</div>
  </div>`;
  const side = root.querySelector('.geo-side');
  /** Das Ding kippt: von der Seite in die Draufsicht. */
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
  const q = question(root, api, P('geo_vonoben_intro'), t.demo ? { ready: demo() } : { spoken: !t.intro });
  choices(root.querySelector('.geo-opts'), api, q, {
    right: t.k,
    name: k => P('geo_ding_' + k),
    // Hilfe: Das Ding kippt vor den Augen des Kindes in die andere Ansicht.
    hint: { say: P('geo_tipp_' + t.k), show: () => { root.querySelector('.geo-object').classList.add('geo-glow'); tip(true); } },
    correctSay: P('geo_ding_' + t.k),
    onRight: () => { tip(true); },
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
  const gefragt = new Set();
  const klein = kind => {
    const room = makeRoom(4, 4), k = shuffle(room.small.map(it => it.k)).find(x => !gefragt.has(x)) || room.small[0].k;
    gefragt.add(k);
    return { kind, room, k };
  };
  const legen = kind => {
    const room = makeRoom(5, 0), it = freeView(room)[0];
    return { kind, room, k: it.k, slot: it.slot, holes: shuffle([it.slot, ...room.free]) };
  };
  // 1–3: der Plan liegt richtig · 4–8: Er liegt verkehrt herum, Tür und Fenster helfen
  return [klein('zimmer-klein'), klein('zimmer-klein'), legen('zimmer-legen'),
    klein('zimmer-klein-um'), klein('zimmer-klein-um'), legen('zimmer-legen-um'), legen('zimmer-legen-um'), legen('zimmer-legen-um')];
}

function mountZimmer(root, t, api) {
  const legen = t.kind.startsWith('zimmer-legen'), klein = !legen, gedreht = t.kind.endsWith('-um');
  root.innerHTML = `<div class="geo-zimmer">
    <div class="panel geo-room">${roomSvg(t.room)}</div>
    <div class="panel geo-plan">${planSvg(t.room, { gedreht, ...(legen ? { hide: t.k, empty: t.holes } : {}) })}${legen ? `<div class="geo-piece panel">${obenSvg(t.k)}</div>` : ''}${hoerBtn()}</div>
  </div>`;
  const q = question(root, api, P((legen ? 'geo_zimmer_leg_' : 'geo_zimmer_wo_') + t.k));
  // Im Zimmerbild antippen: Koko sagt, was das ist (zählt nicht).
  root.querySelector('.geo-room').addEventListener('click', e => {
    const th = e.target.closest('.geo-thing');
    if (!th || q.over) return;
    sfx('pop');
    if (q.open) api.koko.say(P('geo_ding_' + th.dataset.k)); else shake(th);
  });
  // Hilfe: Das Gesuchte leuchtet im Zimmer; liegt der Plan verkehrt, dazu Tür und Fenster in beiden Bildern.
  const glow = () => root.querySelectorAll(`.geo-room .geo-thing[data-k="${t.k}"]${gedreht ? ', .geo-anker' : ''}`).forEach(e => e.classList.add('geo-glow'));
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
    hint: { say: P(gedreht ? 'geo_zimmer_schau_um' : 'geo_zimmer_schau'), show: glow },
    correctSay: one(P('praise')),
    onRight: () => {
      if (!legen) return null;
      piece.remove();
      box.innerHTML = planSvg(t.room, { gedreht }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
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
  // Vom Boot aus: Jedes Ding hat links–rechts und vorne–hinten einen eigenen Platz, so sieht die Insel von jeder Seite anders aus.
  const boot = von => {
    const xs = shuffle([0.1, 0.37, 0.63, 0.9]), ys = shuffle([0, 0.33, 0.67, 1]);
    const things = shuffle(INSELDINGE).slice(0, 4).map((k, i) => ({ k, x: xs[i], y: ys[i] }));
    const sicht = d => vomBoot(things, d), reihe = l => [...l].sort((a, b) => a.x - b.x).map(t => t.k).join();
    const gegen = { s: 'n', n: 's', w: 'o', o: 'w' }[von], quer = 'sn'.includes(von) ? 'w' : 's';
    const options = [['ok', sicht(von)], ['gegen', sicht(gegen)], ['quer', sicht(quer)], ['platz', variant(sicht(von), 'platz')]].map(([id, l]) => ({ id, things: l }));
    return new Set(options.map(o => reihe(o.things))).size === 4 ? { kind: 'insel-boot', von, things, options: shuffle(options) } : boot(von);
  };
  // 1–2: Karte zum Bild, mit vielen Dingen · 3–8: vom Boot aus, zuerst von vorne, dann von hinten und von den Seiten
  return [forward(4), forward(5), boot('s'), boot('n'), ...shuffle(['w', 'o']).map(boot), boot('n'), boot(pick(['w', 'o']))];
}

function mountInsel(root, t, api) {
  if (t.kind === 'insel-boot') return mountBoot(root, t, api);
  const tisch = t.kind === 'tisch';
  root.innerHTML = `<div class="geo-insel${tisch ? ' um tisch' : ''}">
    <div class="panel geo-pano">${tisch ? tischSvg(t.things) : panoramaSvg(t.things)}${hoerBtn()}</div>
    <div class="geo-opts geo-maps">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${tisch ? tischObenSvg(o.things) : islandMapSvg(o.things)}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P(tisch ? 'geo_tisch_intro' : 'geo_insel_intro'), { spoken: !t.intro });
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok',
    keyAttr: 'opt',   // die Dinge in den Karten haben selbst data-k
    name: id => P(id === 'anders' || id === 'reihen' ? 'geo_tisch_' + id : 'geo_insel_' + id),
    hint: {
      say: P('geo_insel_genau'),
      // Die Dinge oben wackeln eins nach dem anderen: So vergleicht das Kind Stück für Stück.
      show: () => root.querySelectorAll('.geo-pano .geo-thing').forEach((th, i) => { th.style.animationDelay = (i * 0.45) + 's'; th.classList.add('geo-seq'); }),
    },
    correctSay: one(P('praise')),
  });
}

/** Koko sitzt im Boot vor der Insel: Welches Bild sieht er von dort? */
function mountBoot(root, t, api) {
  root.innerHTML = `<div class="geo-insel um">
    <div class="panel geo-pano">${islandMapSvg(t.things, '', t.von)}${hoerBtn()}</div>
    <div class="geo-opts geo-maps">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${panoramaSvg(o.things)}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P('geo_insel_boot_intro'), { spoken: true });
  // Hilfe: Was steht vom Boot aus ganz links? Dieses Ding leuchtet auf der Karte und in allen Bildern.
  const links = vomBoot(t.things, t.von).sort((a, b) => a.x - b.x)[0].k;
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok', keyAttr: 'opt',
    name: id => P('geo_boot_' + id),
    hint: { say: P('geo_boot_links'), show: () => root.querySelectorAll(`.geo-thing[data-k="${links}"]`).forEach(e => e.classList.add('geo-glow')) },
    correctSay: one(P('praise')),
  });
}

/* ---------- 12 · Ballonfahrt: je eine schwierigere Aufgabe aus sieben Stationen, zum Schluss ein Flug ---------- */

function makeBallonfahrt() {
  const tasks = [makeVonoben()[5], makeInsel()[4], makeWege('weg')[5], makeSchulweg()[4],
    makeWege('tiere')[4], makeWo()[5], schweizFrage('matterhorn'), makeFlug()];
  tasks[0] = { ...tasks[0], intro: 'geo_ballonfahrt_intro' };
  return tasks;
}

/* ---------- Schnittstelle für die Runde ---------- */

export const geo = {
  intro: (opts, t) => P(t.intro || INTRO[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'schulweg') return schulwegLabel(t);
    if (WEGE_INTRO[t.kind]) return wegeLabel(t);
    if (BERGE_INTRO[t.kind]) return bergeLabel(t);
    if (WO_INTRO[t.kind]) return woLabel(t);
    if (EUROPA_INTRO[t.kind]) return europaLabel(t);
    if (t.kind === 'vonoben') return `${NAME[t.k]} von oben erkennen`;
    if (t.kind === 'tisch') return `Gedeckter Tisch von oben${t.zwei ? ' (zwei Reihen)' : ''}`;
    if (t.kind.startsWith('zimmer')) {
      const um = t.kind.endsWith('-um') ? ' (Plan verkehrt herum)' : '';
      return t.kind.startsWith('zimmer-klein') ? `Im Plan: wo ist ${t.k === 'katze' ? 'die' : 'der'} ${NAME[t.k]}?${um}` : `${NAME[t.k]} in den Plan legen${um}`;
    }
    if (t.kind === 'insel') return `Karte zur Insel (${t.things.length} Dinge)`;
    if (t.kind === 'insel-boot') return `Insel vom Boot aus: ${{ s: 'von vorne', n: 'von hinten', w: 'von links', o: 'von rechts' }[t.von]}`;
    return zeichenLabel(t);
  },
  makeTasks({ kind }) {
    if (kind === 'vonoben') return makeVonoben();
    if (kind === 'zimmer') return makeZimmer();
    if (kind === 'insel') return makeInsel();
    if (kind === 'zeichen') return makeZeichen();
    if (BERGE_INTRO[kind]) return makeBerge(kind);
    if (kind === 'wo') return makeWo();
    if (kind === 'europa') return makeEuropa();
    if (kind === 'schulweg') return makeSchulweg();
    if (kind === 'mix') return makeBallonfahrt();
    return makeWege(kind);
  },
  /** Nach den Aufgaben, ohne Wertung: In Europa darf das Kind selbst weiterreisen. */
  after: ({ kind }, tasks) => (kind === 'europa' ? (root, api) => mountWahl(root, tasks[tasks.length - 1].heft, api) : null),
  mount(root, t, api) {
    if (t.kind === 'schulweg') return mountSchulweg(root, t, api);
    if (WEGE_INTRO[t.kind]) return mountWege(root, t, api);
    if (BERGE_INTRO[t.kind]) return mountBerge(root, t, api);
    if (WO_INTRO[t.kind]) return mountWo(root, t, api);
    if (EUROPA_INTRO[t.kind]) return mountEuropa(root, t, api);
    if (t.kind.startsWith('vonoben')) return mountVonoben(root, t, api);
    if (t.kind.startsWith('zimmer')) return mountZimmer(root, t, api);
    if (t.kind.startsWith('insel') || t.kind === 'tisch') return mountInsel(root, t, api);
    return mountZeichen(root, t, api);
  },
};
