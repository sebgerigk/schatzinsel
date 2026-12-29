// Balloninsel, Gebiet Strand – von oben schauen:
//   vonoben – Wie sieht das Ding von oben aus? (und umgekehrt)
//   zimmer  – Kokos Zimmer und sein Plan: Möbel finden, kleine Dinge finden, Möbel in den Plan legen
//   insel   – Welche Karte zeigt die Insel? (und umgekehrt: Welches Bild passt zur Karte?)
//   zeichen – Kartenzeichen: Bild → Zeichen, Zeichen → Bild, „Tippe auf alle …“
// Regeln wie überall (docs/konzept-geografieinsel.md, Abschnitt 6): ein Fehltipp ist frei, falsch Getipptes
// wird grau und gesperrt, beim zweiten Fehltipp kommt eine Hilfe, beim dritten zeigt Koko die Lösung.
// Tipps auf Stellen ohne Bedeutung zählen nie als Fehler.
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shuffle, pick, wait } from '../engine/util.js';
import { picture } from '../art/pictures.js';
import { ICON } from '../art/icons.js';
import {
  DINGE, UEBERRASCHUNG, obenSvg, lookDownSvg, SLOTS, MOEBEL, KLEIN, roomSvg, planSvg,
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
};

const one = v => (Array.isArray(v) ? pick(v) : v);

/**
 * Auswahl mit Hilfe in Stufen. Alles in box mit [data-k] (bzw. keyAttr) ist eine Antwort.
 * name(k): was Koko nach einem Fehltipp sagt · hint: { say, show } beim 2. Fehltipp · onRight: vor dem Lob.
 * ignore(el): Tipp, der nichts zählt (Koko sagt höchstens etwas dazu).
 */
function choices(box, api, { right, keyAttr = 'k', name, hint, correctSay, onRight, ignore }) {
  let tries = 0, locked = false;
  box.addEventListener('click', async e => {
    if (locked) return;
    const free = ignore && ignore(e.target);
    if (free) return;
    const btn = e.target.closest(`[data-${keyAttr}]`);
    if (!btn || btn.disabled || btn.classList.contains('no')) return;
    const k = btn.dataset[keyAttr];
    if (k === String(right)) {
      locked = true;
      btn.classList.add('ok');
      if (onRight) onRight(btn);
      await api.correct({ target: btn, say: correctSay });
      api.done(tries <= 1);
      return;
    }
    tries++;
    btn.classList.add('no');
    if ('disabled' in btn) btn.disabled = true;
    if (tries === 1) { api.wrong({ target: btn, say: name(k) }); return; }
    if (tries === 2) { api.wrong({ target: btn, say: hint.say }); hint.show(); return; }
    // Dritter Fehltipp: Koko zeigt die Lösung. Es geht immer weiter.
    locked = true;
    sfx('wrong');
    const sol = box.querySelector(`[data-${keyAttr}="${right}"]`);
    if (sol) { sol.classList.add('ok'); if (onRight) onRight(sol); }
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

/** Den Auftrag der Aufgabe sagen, sobald die Anleitung fertig ist; der Knopf wiederholt ihn. */
function ask(root, api, text) {
  api.ready.then(() => { if (api.alive()) api.koko.say(text); });
  const btn = root.querySelector('.geo-hoer');
  if (btn) btn.addEventListener('click', () => api.koko.say(text));
}
const hoerBtn = () => `<button class="listen-btn geo-hoer" aria-label="Nochmal hören">${ICON.sound}</button>`;

/* ---------- 1 · Von oben ---------- */

function makeVonoben() {
  const all = Object.keys(DINGE);
  const used = new Set();
  const take = list => { const k = shuffle(list.filter(x => !used.has(x)))[0]; used.add(k); return k; };
  const sameGroup = k => all.filter(x => x !== k && !!DINGE[x].round === !!DINGE[k].round);
  const otherGroup = k => all.filter(x => !!DINGE[x].round !== !!DINGE[k].round);
  const task = (kind, k, pool) => ({ kind, k, options: shuffle([k, ...shuffle(pool).slice(0, 3)]) });
  const plain = all.filter(k => !UEBERRASCHUNG.includes(k));
  // 1–3: deutlich verschiedene Dinge (eines überrascht von oben) · 4–6: ähnliche Formen · 7–8: umgekehrt
  const easy = [take(plain), take(plain), take(UEBERRASCHUNG)].map(k => task('vonoben', k, otherGroup(k)));
  const similar = [take(all.filter(k => DINGE[k].round)), take(all.filter(k => DINGE[k].round)), take(all.filter(k => !DINGE[k].round))]
    .map(k => task('vonoben', k, sameGroup(k)));
  const back = [take(all), take(all)].map(k => task('vonoben-um', k, sameGroup(k)));
  return [...easy, ...similar, ...back];
}

function mountVonoben(root, t, api) {
  const um = t.kind === 'vonoben-um';
  root.innerHTML = `<div class="geo-vonoben">
    <div class="panel geo-object">${lookDownSvg()}<div class="geo-side">${um ? obenSvg(t.k) : picture(DINGE[t.k].pic)}</div></div>
    <div class="geo-opts">${t.options.map(o => `<button class="choice panel choice-pic geo-opt" data-k="${o}">${um ? picture(DINGE[o].pic) : obenSvg(o)}</button>`).join('')}</div>
  </div>`;
  choices(root.querySelector('.geo-opts'), api, {
    right: t.k,
    name: k => P('geo_ding_' + k),
    hint: { say: P('geo_tipp_' + t.k), show: () => root.querySelector('.geo-object').classList.add('geo-glow') },
    correctSay: P('geo_ding_' + t.k),
  });
}

/* ---------- 2 · Kokos Zimmer ---------- */

function makeRoom(nItems, nSmall) {
  const slots = shuffle(SLOTS.map((_, i) => i));
  const items = shuffle(MOEBEL).slice(0, nItems).map((k, i) => ({ k, slot: slots[i] }));
  const small = shuffle(KLEIN).slice(0, nSmall).map((k, i) => ({ k, slot: slots[nItems + i] }));
  return { items, small, free: slots.slice(nItems + nSmall) };
}

function makeZimmer() {
  const out = [];
  const asked = new Set();
  for (let i = 0; i < 3; i++) {
    const room = makeRoom(4, 0);
    const k = shuffle(room.items.map(it => it.k)).find(x => !asked.has(x)) || room.items[0].k;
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
    const it = pick(room.items);
    out.push({ kind: 'zimmer-legen', room, k: it.k, slot: it.slot, holes: shuffle([it.slot, ...room.free]) });
  }
  return out;
}

function mountZimmer(root, t, api) {
  const legen = t.kind === 'zimmer-legen', klein = t.kind === 'zimmer-klein';
  const plan = () => planSvg(t.room, legen ? { hide: t.k, empty: t.holes } : {});
  root.innerHTML = `<div class="geo-zimmer">
    <div class="panel geo-room">${roomSvg(t.room)}</div>
    <div class="panel geo-plan">${plan()}${legen ? `<div class="geo-piece panel">${obenSvg(t.k)}</div>` : ''}${hoerBtn()}</div>
  </div>`;
  const frage = P((legen ? 'geo_zimmer_leg_' : klein ? 'geo_zimmer_wo_' : 'geo_zimmer_tippe_') + t.k);
  ask(root, api, frage);
  // Im Zimmerbild antippen: Koko sagt, was das ist (zählt nicht).
  root.querySelector('.geo-room').addEventListener('click', e => {
    const th = e.target.closest('.geo-thing');
    if (th) { sfx('pop'); api.koko.say(P('geo_ding_' + th.dataset.k)); }
  });
  const glow = () => { const th = root.querySelector(`.geo-room .geo-thing[data-k="${t.k}"]`); if (th) th.classList.add('geo-glow'); };
  const box = root.querySelector('.geo-plan svg');
  choices(box, api, {
    right: legen ? t.slot : t.k,
    keyAttr: legen ? 'slot' : 'k',
    // Bei den kleinen Dingen sind nur die Punkte Antworten, beim Hineinlegen nur die Lücken.
    ignore: el => {
      const spot = el.closest('.geo-spot');
      if (!spot) return true;
      if (klein && !spot.classList.contains('geo-dot')) { api.koko.say(P('geo_da_' + spot.dataset.k)); return true; }
      if (legen && !spot.classList.contains('geo-hole')) { api.koko.say(P('geo_da_' + spot.dataset.k)); return true; }
      return false;
    },
    name: k => (legen ? P('geo_zimmer_falscher_platz') : P('geo_da_' + k)),
    hint: { say: P('geo_zimmer_schau'), show: glow },
    correctSay: one(P('praise')),
    onRight: () => {
      if (!legen) return;
      root.querySelector('.geo-piece').remove();
      const fresh = planSvg(t.room);
      box.innerHTML = fresh.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      const placed = box.querySelector(`[data-k="${t.k}"]`);
      if (placed) placed.classList.add('ok');
    },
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
    <div class="panel geo-pano">${um ? islandMapSvg(t.things) : panoramaSvg(t.things)}</div>
    <div class="geo-opts geo-maps">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${um ? panoramaSvg(o.things) : islandMapSvg(o.things)}</button>`).join('')}</div>
  </div>`;
  choices(root.querySelector('.geo-maps'), api, {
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
    <div class="panel geo-object"><div class="geo-side">${um ? zeichenSvg(t.k) : echtSvg(t.k)}</div></div>
    <div class="geo-opts">${t.options.map(o => `<button class="choice panel choice-pic geo-opt" data-k="${o}">${um ? echtSvg(o) : zeichenSvg(o)}</button>`).join('')}</div>
  </div>`;
  if (!um) ask(root, api, P('geo_zeichen_frage_' + t.k));
  choices(root.querySelector('.geo-opts'), api, {
    right: t.k,
    name: k => P((um ? 'geo_ist_' : 'geo_zeichen_') + k),
    hint: { say: P('geo_zeichen_tipp_' + t.k), show: () => root.querySelector('.geo-object').classList.add('geo-glow') },
    correctSay: P((um ? 'geo_ist_' : 'geo_zeichen_') + t.k),
  });
}

/** Tippe auf alle Brücken (Häuser, Wälder): ein Fehltipp ist frei, falsch Getipptes wird grau. Keine Sackgasse. */
function mountAlle(root, t, api) {
  root.innerHTML = `<div class="geo-alle">
    <div class="panel geo-alle-ziel">${zeichenSvg(t.k)}${hoerBtn()}</div>
    <div class="panel geo-alle-map">${t.tiles.map((k, i) => `<button class="geo-tile" data-i="${i}">${tileSvg(k)}</button>`).join('')}</div>
  </div>`;
  ask(root, api, P('geo_alle_' + t.k));
  let left = 3, mistakes = 0, locked = false;
  root.querySelector('.geo-alle-map').addEventListener('click', async e => {
    const btn = e.target.closest('.geo-tile');
    if (!btn || locked || btn.disabled) return;
    const k = t.tiles[Number(btn.dataset.i)];
    btn.disabled = true;
    if (k !== t.k) {
      mistakes++;
      btn.classList.add('no');
      api.wrong({ target: btn, say: mistakes === 2 ? P('geo_zeichen_tipp_' + t.k) : P('geo_zeichen_' + k) });
      return;
    }
    btn.classList.add('ok');
    if (--left > 0) { sfx('pop'); return; }
    locked = true;
    await api.correct({ target: btn });
    api.done(mistakes <= 1);
  });
}

/* ---------- Schnittstelle für die Runde ---------- */

export const geo = {
  intro: (opts, t) => P(INTRO[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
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
    return makeZeichen();
  },
  mount(root, t, api) {
    if (t.kind.startsWith('vonoben')) return mountVonoben(root, t, api);
    if (t.kind.startsWith('zimmer')) return mountZimmer(root, t, api);
    if (t.kind.startsWith('insel')) return mountInsel(root, t, api);
    return mountZeichen(root, t, api);
  },
};
