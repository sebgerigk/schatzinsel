// Balloninsel, Gebiet Strand – von oben schauen:
//   vonoben – Wie sieht das Ding von oben aus?; tisch: ein Tisch mit vielen Dingen von oben, zuletzt mit zwei Reihen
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
  INSELDINGE, panoramaSvg, islandMapSvg, vomBoot, blickwinkel, tischSvg, tischObenSvg,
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
  // 4–5: ein Tisch, vier Dinge in der richtigen Reihenfolge · 6–8: zwei Reihen, hinten und vorne
  const erste = take(UEBERRASCHUNG);
  const start = { ...task('vonoben', erste, [...group(erste, true).filter(x => x !== DEMO).slice(0, 1), ...group(erste, false).filter(x => x !== DEMO).slice(0, 2)]), demo: DEMO, intro: 'geo_vonoben_demo' };
  const similar = [take(all.filter(k => DINGE[k].round && k !== DEMO)), take(all.filter(k => !DINGE[k].round))].map(k => task('vonoben', k, group(k, true).filter(x => x !== DEMO).slice(0, 3)));
  return [start, ...similar, makeTisch(), makeTisch(), makeReihen(), makeReihen(), makeReihen()];
}

/** Vier oder fünf Dinge auf einem Tisch. Alle Antworten zeigen dieselben Dinge, nur anders hingestellt. */
const TISCHDINGE = ['tasse', 'topf', 'eimer', 'hut', 'ball', 'schirm'];
const tischTask = (plaetze, ks, a, b, extra = {}) => ({ kind: 'tisch', ...extra, things: stelle(plaetze, ks), options: shuffle(viererlei(ks, a, b).map(o => ({ id: o.id, things: stelle(plaetze, o.things) }))) });
function makeTisch() {
  const i = pick([0, 1, 2]), andere = i === 0 ? tausche(2, 3) : i === 2 ? tausche(0, 1) : null;
  return tischTask([0, 1 / 3, 2 / 3, 1].map(x => ({ x })), shuffle(TISCHDINGE).slice(0, 4), ['platz', tausche(i, i + 1)], andere && Math.random() < 0.6 ? ['platz2', andere] : ['verkehrt', drehe]);
}
/** Zwei Reihen, hinten drei und vorne zwei: Eines ist von vorne nach hinten gerutscht, dazu zwei vertauscht oder alles gespiegelt. */
function makeReihen() {
  const orte = [[0, 0], [0.5, 0], [1, 0], [0.22, 1], [0.78, 1]].map(([x, y]) => ({ x, y }));
  const spiegel = ([a, b, c, d, e]) => [c, b, a, e, d], rutsch = Math.random() < 0.5 ? tausche(0, 3) : tausche(2, 4);
  return tischTask(orte, shuffle(TISCHDINGE).slice(0, 5), pick([['verkehrt', spiegel], ['platz', tausche(0, 1)], ['platz', tausche(3, 4)]]), ['reihen', rutsch], { zwei: true });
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
  const gefragt = new Set(), gelegt = new Set();
  const klein = kind => {
    const room = makeRoom(4, 4), k = shuffle(room.small.map(it => it.k)).find(x => !gefragt.has(x)) || room.small[0].k;
    gefragt.add(k);
    return { kind, room, k };
  };
  const legen = kind => {
    let room, it;
    do { room = makeRoom(5, 0); it = freeView(room)[0]; } while (gelegt.has(it.k));
    gelegt.add(it.k);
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
    <div class="panel geo-plan">${planSvg(t.room, { gedreht, ...(legen ? { hide: t.k, empty: t.holes } : {}) })}${legen ? `<div class="geo-piece panel${gedreht ? ' gedreht' : ''}">${obenSvg(t.k)}</div>` : ''}${hoerBtn()}</div>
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
    ghost: () => `<div class="geo-stueck${gedreht ? ' gedreht' : ''}">${obenSvg(t.k)}</div>`,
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

/**
 * Vier Antworten aus zwei Änderungen a und b: richtig, a, b, beides. So ist die richtige nicht die, die allen anderen am
 * ähnlichsten sieht – sonst liesse sie sich ohne das Bild herausfinden.
 */
const viererlei = (list, [ida, a], [idb, b]) => [['ok', list], [ida, a(list)], [idb, b(list)], ['beides', b(a(list))]].map(([id, l]) => ({ id, things: l }));
const tausche = (i, j) => list => { const l = [...list]; [l[i], l[j]] = [l[j], l[i]]; return l; };
const drehe = list => [...list].reverse();

/** Dinge der Reihe nach auf die Plätze einer Insel stellen (jeder Platz behält sein x und y). */
const stelle = (plaetze, ks) => ks.map((k, i) => ({ ...plaetze[i], k }));

function makeInsel() {
  // Alle vier Karten zeigen dieselben Dinge: zwei Nachbarn vertauscht, zwei andere vertauscht oder alles verkehrt herum.
  const forward = n => {
    // Koko schaut vom Boot vorne: Die Reihenfolge muss auch in Blickrichtung stimmen.
    let things;
    do things = makeIsland(n).sort((a, b) => a.x - b.x); while (blickwinkel(things, 's').some((o, j, w) => o.k !== things[j].k || (j && o.grad - w[j - 1].grad < 6)));
    const ks = things.map(t => t.k), i = pick([0, 1]);
    const zweite = Math.random() < 0.5 ? ['verkehrt', drehe] : ['platz2', tausche(i + 2 < n - 1 ? i + 2 : n - 2, i + 2 < n - 1 ? i + 3 : n - 1)];
    return { kind: 'insel', things, options: shuffle(viererlei(ks, ['platz', tausche(i, i + 1)], zweite).map(o => ({ id: o.id, things: stelle(things, o.things) }))) };
  };
  // Vom Boot aus: Jedes Ding hat links–rechts und vorne–hinten einen eigenen Platz. Die Reihenfolge stimmt auch dann, wenn
  // man den Blicklinien folgt, und nichts steht (fast) hinter etwas anderem.
  const boot = von => {
    for (;;) {
      const xs = shuffle([0.08, 0.36, 0.64, 0.92]), ys = shuffle([0, 0.33, 0.67, 1]);
      const things = shuffle(INSELDINGE).slice(0, 4).map((k, i) => ({ k, x: xs[i], y: ys[i] }));
      const sicht = d => vomBoot(things, d).sort((a, b) => a.x - b.x), reihe = l => l.map(t => t.k).join();
      const w = blickwinkel(things, von);
      if (w.map(o => o.k).join() !== reihe(sicht(von)) || w.some((o, i) => i && o.grad - w[i - 1].grad < 7.5)) continue;
      const gegen = { s: 'n', n: 's', w: 'o', o: 'w' }[von], quer = 'sn'.includes(von) ? pick(['w', 'o']) : 's', i = Math.floor(Math.random() * 3);
      // Neben dem richtigen Bild: von der anderen Seite, von einer Nachbarseite und eines davon mit zwei vertauschten Dingen
      const vertauscht = l => stelle(l, tausche(i, i + 1)(l.map(t => t.k)));
      const options = [['ok', sicht(von)], ['gegen', sicht(gegen)], ['quer', sicht(quer)], ['platz', vertauscht(sicht(pick([von, von, gegen, quer])))]].map(([id, l]) => ({ id, things: l }));
      if (new Set(options.map(o => reihe(o.things))).size === 4) return { kind: 'insel-boot', von, things, options: shuffle(options) };
    }
  };
  // 1–2: Karte zum Bild, mit vielen Dingen · 3–8: vom Boot aus, zuerst von vorne, dann von hinten und von den Seiten
  return [forward(4), forward(5), boot('s'), ...['n', ...shuffle(['w', 'o']), 'n', pick(['w', 'o'])].map(von => ({ ...boot(von), neu: true }))];
}

function mountInsel(root, t, api) {
  if (t.kind === 'insel-boot') return mountBoot(root, t, api);
  const tisch = t.kind === 'tisch';
  root.innerHTML = `<div class="geo-insel${tisch ? ' um tisch' : ''}">
    <div class="panel geo-pano">${tisch ? tischSvg(t.things) : panoramaSvg(t.things)}${hoerBtn()}</div>
    <div class="geo-opts geo-maps">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${tisch ? tischObenSvg(o.things) : islandMapSvg(o.things, '', 's')}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P(tisch ? 'geo_tisch_intro' : 'geo_insel_intro'), { spoken: !t.intro });
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok',
    keyAttr: 'opt',   // die Dinge in den Karten haben selbst data-k
    name: id => P({ reihen: 'geo_tisch_reihen', verkehrt: 'geo_insel_verkehrt', beides: 'geo_insel_mehr' }[id] || 'geo_insel_platz'),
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
  // Beim ersten Mal erklärt Koko, danach sagt er, dass er an einer neuen Stelle sitzt.
  const q = question(root, api, P(t.neu ? 'geo_insel_boot_neu' : 'geo_insel_boot_intro'), { spoken: !t.neu });
  // Hilfe: Ein Ding leuchtet auf der Karte und in den Bildern, und zwar eines, an dem sich die übrigen Bilder unterscheiden.
  const folge = id => [...t.options.find(o => o.id === id).things].sort((a, b) => a.x - b.x).map(x => x.k);
  const zeige = () => {
    const rest = [...root.querySelectorAll('.geo-mapopt:not(.no)')].map(e => e.dataset.opt).find(id => id !== 'ok');
    const ok = folge('ok'), k = rest ? ok[folge(rest).findIndex((x, i) => x !== ok[i])] : ok[0];
    root.querySelectorAll(`.geo-thing[data-k="${k}"]`).forEach(e => e.classList.add('geo-glow'));
  };
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok', keyAttr: 'opt',
    name: id => P('geo_boot_' + id),
    hint: { say: P('geo_boot_links'), show: zeige },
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
    if (t.kind === 'tisch') return `Tisch von oben${t.zwei ? ' (zwei Reihen)' : ''}`;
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
