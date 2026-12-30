// Balloninsel, Gebiet Dschungel – Wege finden:
//   weg      – Dem Weg nach: Koko beschreibt den Weg, das Kind wählt an jeder Kreuzung die Fussspuren
//   wegbild  – Wie ging der Weg?: Koko geht, das Kind legt die Orientierungspunkte der Reihe nach
//   schulweg – Mein Schulweg: Quartierplan mit Fussgängerstreifen
//   tiere    – Wo wohnt das Tier?: Tiere in ihren Lebensraum auf der Karte setzen
// Führt ein Weg über mehrere Kreuzungen (oder sind es mehrere Tiere), ist ein Fehltipp frei; sonst zählt der erste Tipp.
// Hilfe in Stufen, keine Sackgasse (ein falscher Abzweig führt immer zurück zur Kreuzung, und Koko sagt den Weg neu).
import { P } from '../engine/content.js';
import { sfx, preload } from '../engine/audio.js';
import { shuffle, wait, shake, withTimeout } from '../engine/util.js';
import { ICON } from '../art/icons.js';
import { choices, question, breathe, finished, draggable, hoerBtn } from './geo-ui.js';
import { wegMapSvg, quartierSvg, habitatSvg, ortSvg, tierSvg, ZONE_PLATZ } from '../art/wege.js';
import {
  makeWegKarte, describe, goalOf, strayCard, edgeOf, neighbors, forksOn, onEdge, edgeLen, fussT, FUSS_R,
  makeQuartier, describeQuartier, QUARTIER_WEGE, STRASSENRAND,
} from '../content/geowege.js';

export const WEGE_INTRO = {
  weg: 'geo_weg_intro', wegbild: 'geo_wegbild_intro', schulweg: 'geo_schulweg_intro',
  'schulweg-streifen': 'geo_schulweg_streifen_intro', tiere: 'geo_tiere_intro',
};

const NAME = {
  palme: 'Palme', felsen: 'Felsen', brunnen: 'Brunnen', kapelle: 'Kapelle', tanne: 'Tanne', kuh: 'Kuh', bruecke: 'Brücke',
  huette: 'Hütte', turm: 'Turm', hoehle: 'Höhle', zelt: 'Zelt', schatz: 'Schatzkiste', schule: 'Schule', spielplatz: 'Spielplatz',
  baeckerei: 'Bäckerei', fisch: 'Fisch', murmeltier: 'Murmeltier', eichhoernchen: 'Eichhörnchen', eule: 'Eule', schaf: 'Schaf',
  steinbock: 'Steinbock', frosch: 'Frosch', biene: 'Biene', specht: 'Specht',
};

/* ---------- Aufgaben ---------- */

const TIER_ZONE = {
  fisch: 'see', kuh: 'weide', murmeltier: 'berg', eichhoernchen: 'wald', eule: 'wald', schaf: 'weide',
  steinbock: 'berg', frosch: 'see', biene: 'wiese', specht: 'wald',
};

export function makeWege(kind) {
  const karte = (forks, lockvogel) => makeWegKarte({ forks, lockvogel }) || makeWegKarte({ forks: 1 });
  if (kind === 'weg') {
    // 1–3: eine Kreuzung · 4–6: zwei · 7–8: drei, mit Lockvogel (dasselbe Ding steht zweimal an der ersten Kreuzung).
    // Bildkarten offen und Ziel genannt nur in 1–3; danach findet das Kind heraus, was am Ende steht.
    return [1, 1, 1, 2, 2, 2, 3, 3].map((f, i) => {
      const map = karte(f, f === 3);
      return { kind, map, items: describe(map, { geheim: i >= 3 }), open: i < 3 };
    });
  }
  if (kind === 'wegbild') {
    // Immer eine Karte zu viel; in 7–8 steht das falsche Ding näher am Weg.
    return [1, 1, 1, 2, 2, 2, 3, 3].map(f => {
      for (let i = 0; ; i++) {
        const map = karte(f, false), extra = strayCard(map, f === 3);
        if (!extra && i < 50) continue;
        const items = describe(map);
        return { kind, map, items, cards: shuffle([...items.map(it => it.k), ...(extra ? [extra] : [])]) };
      }
    });
  }
  if (kind === 'schulweg') {
    const flip = () => Math.random() < 0.5;
    const walk = (weg, open = false) => {
      const map = makeQuartier(QUARTIER_WEGE[weg], flip());
      return { kind, map, items: describeQuartier(map, QUARTIER_WEGE[weg].vorbei), open, weg };
    };
    const [x, y] = shuffle(['X1', 'X2', 'X3', 'X4', 'X5']);
    const streifen = target => ({ kind: 'schulweg-streifen', map: makeQuartier({ zebras: [target], route: ['H'] }, flip()), target });
    const [w1, w2] = shuffle(['unten', 'oben']), [w3, w4] = shuffle(['am-spielplatz', 'an-der-baeckerei']);
    return [walk('spielplatz', true), walk('baeckerei', true), streifen(x), walk(w1), streifen(y), walk(w2), walk(w3), walk(w4)];
  }
  // tiere
  const easy = shuffle(['fisch', 'kuh', 'murmeltier', 'eichhoernchen']);
  const zones4 = ['berg', 'wald', 'see', 'weide'];
  const one4 = k => ({ kind, zones: zones4, animals: [k] });
  const three = () => ({ kind, zones: zones4, animals: shuffle(['fisch', 'kuh', 'murmeltier', 'eichhoernchen', 'eule', 'schaf']).slice(0, 3) });
  const hard = () => ({ kind, zones: [...zones4, 'wiese'], animals: shuffle(['steinbock', 'frosch', 'biene', 'specht']).slice(0, 3) });
  return [one4(easy[0]), one4(easy[1]), one4(easy[2]), three(), three(), three(), hard(), hard()];
}

export function wegeLabel(t) {
  const dest = t.map && t.map.goal !== 'H' ? NAME[goalOf(t.map)] : '';
  if (t.kind === 'weg') return `Weg zu ${dest} (${t.items.length - 1} Orientierungspunkte)`;
  if (t.kind === 'wegbild') return `Weg zu ${dest} nacherzählen`;
  if (t.kind === 'schulweg') {
    return { 'am-spielplatz': 'Schulweg am Spielplatz vorbei', 'an-der-baeckerei': 'Schulweg an der Bäckerei vorbei' }[t.weg] || `Schulweg zu ${dest}`;
  }
  if (t.kind === 'schulweg-streifen') return 'Fussgängerstreifen finden';
  return `Lebensraum: ${t.animals.map(k => NAME[k]).join(', ')}`;
}

export function mountWege(root, t, api) {
  if (t.kind === 'wegbild') return mountWegbild(root, t, api);
  if (t.kind === 'schulweg-streifen') return mountStreifen(root, t, api);
  if (t.kind === 'tiere') return mountTiere(root, t, api);
  return mountWalk(root, t, api);
}

/* ---------- Spielstein und Gehen ---------- */

export const KOKO_TOKEN = `<g class="geo-koko"><g class="geo-koko-leib"><circle r="30" fill="#fff" stroke-width="4"/>
  <ellipse cx="0" cy="6" rx="15" ry="17" fill="#ea4630"/><g class="geo-koko-kopf"><circle cy="-10" r="13" fill="#ea4630"/>
  <circle cx="-5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/><circle cx="5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/>
  <path d="M-4 -6 L0 2 L4 -6Z" fill="#ffcb3d" stroke-width="2"/></g><path d="M-15 2 Q-24 12 -16 20Z M15 2 Q24 12 16 20Z" fill="#2f86d8" stroke-width="2.5"/></g></g>`;
const FOOT = `<circle r="${FUSS_R}" fill="#fff6b0" stroke-width="5"/><g fill="#3b2a20" stroke="none" transform="scale(1.25)"><ellipse cx="-8" cy="4" rx="6" ry="10"/><ellipse cx="8" cy="-6" rx="6" ry="10"/>
  <circle cx="-12" cy="-10" r="2.4"/><circle cx="-6" cy="-12" r="2.4"/><circle cx="4" cy="-20" r="2.4"/><circle cx="10" cy="-22" r="2.4"/></g>`;

/** Stelle t auf der Kante, gesehen vom Knoten from aus (0 = bei from). */
const at = (e, from, t) => onEdge(e, e.u === from ? t : 1 - t);

/** Eine CSS-Klasse mit Animation (neu) starten. */
function play(node, cls) {
  node.classList.remove(cls);
  void node.getBoundingClientRect();
  node.classList.add(cls);
}

/** tempo: Millisekunden je Karteneinheit. */
function makeWalker(svg, map, api, tempo = 3.2) {
  const dyn = svg.querySelector('.geo-dyn');
  dyn.insertAdjacentHTML('beforeend', '<g class="geo-trails"></g><g class="geo-steps"></g>' + KOKO_TOKEN);
  const tok = dyn.querySelector('.geo-koko'), leib = tok.querySelector('.geo-koko-leib');
  const set = (x, y) => tok.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  const home = () => set(...map.nodes[map.start]);
  home();
  /** Ein Stück entlang der Kante gehen (von t0 bis t1, vom Knoten from aus gesehen). */
  function walk(e, from, t0, t1) {
    const ms = Math.max(300, edgeLen(e) * Math.abs(t1 - t0) * tempo);
    return new Promise(resolve => {
      const begin = performance.now();
      const frame = now => {
        if (!api.alive()) return resolve();
        const k = Math.min(1, (now - begin) / ms);
        const p = at(e, from, t0 + (t1 - t0) * k);
        set(p.x, p.y);
        if (k < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
  }
  /** Am Strassenrand stehen und nach beiden Seiten in die Strasse schauen. */
  async function look(e) {
    const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], n = Math.hypot(dx, dy);
    leib.style.setProperty('--qx', (-dy / n).toFixed(2));
    leib.style.setProperty('--qy', (dx / n).toFixed(2));
    play(leib, 'schaut');
    await wait(2000);
  }
  const trails = dyn.querySelector('.geo-trails');
  function trail(e) {
    trails.insertAdjacentHTML('beforeend',
      `<path d="M${e.a[0]} ${e.a[1]} Q${e.c[0]} ${e.c[1]} ${e.b[0]} ${e.b[1]}" fill="none" stroke="#f0553f" stroke-width="7" stroke-dasharray="2 14"/>`);
  }
  return { walk, look, trail, trails, home, hop: () => play(leib, 'hopst'), steps: dyn.querySelector('.geo-steps'), tok };
}

const chipsHtml = (items, open) => `<div class="geo-chips panel${open ? '' : ' zu'}">
  ${items.map((it, i) => `${i ? '<b>›</b>' : ''}<span class="geo-chip" data-i="${i}">${ortSvg(it.k)}</span>`).join('')}
  ${hoerBtn()}</div>`;

/**
 * Koko spricht die Wegbeschreibung Stück für Stück (feste Clips), die Blase zeigt alles.
 * rest(): was vom Weg noch kommt – nach einem Fehler sagt Koko nur noch das.
 * Endet mit true, wenn alles gesagt ist. stop() vor jedem anderen Satz: Sonst redet die Beschreibung danach einfach weiter.
 */
function routeSpeaker(api, items, rest) {
  preload([...items.map(it => P(it.say)), P('geo_weg_falsch'), P('geo_weg_auch'), P('geo_schulweg_halt'), P('geo_schulweg_warten'), P('geo_weg_da')]);
  let run = 0;
  const say = async () => {
    const my = ++run, pieces = rest().map(it => P(it.say));
    api.koko.show(pieces.join(' '));
    for (const p of pieces) { if (my !== run || !api.alive()) return false; await api.koko.talk(p); }
    return my === run;
  };
  say.stop = () => { run++; };
  return say;
}

/* ---------- 5 · Dem Weg nach / 7 · Mein Schulweg ---------- */

function mountWalk(root, t, api) {
  const { map, items } = t;
  const quartier = t.kind === 'schulweg';
  root.innerHTML = `<div class="geo-weg">${chipsHtml(items, t.open)}<div class="panel geo-mapbox">${quartier ? quartierSvg(map) : wegMapSvg(map)}</div></div>`;
  const svg = root.querySelector('.geo-map');
  const chips = root.querySelector('.geo-chips');
  const w = makeWalker(svg, map, api);
  const done = new Set();   // schon erreichte Stücke der Beschreibung
  const sayRoute = routeSpeaker(api, items, () => items.filter((_, i) => !done.has(i)));

  let cur = map.start, prev = null, step = 0, mistakes = 0, busy = true, hint = false, warned = false;
  let heard = false;   // erst wenn Koko den Weg einmal ganz gesagt hat, sind die Fussspuren wach
  let turn = 0;
  const wrongAt = {};
  const wrongHere = () => wrongAt[cur] || new Set();
  const q = question(root, api, null, { say: async () => {
    if (await sayRoute() && !heard) { heard = true; w.steps.querySelectorAll('.geo-step').forEach(s => s.classList.remove('ruhig')); }
  } });
  const mark = (edgeId, node) => items.forEach((it, i) => {
    if ((edgeId && it.edge === edgeId) || (node && it.node === node)) { done.add(i); chips.querySelector(`.geo-chip[data-i="${i}"]`).classList.add('done'); }
  });

  /** Weitergehen, solange es keine Wahl gibt; dann die Fussspuren zeigen. */
  async function next() {
    while (cur !== map.goal && api.alive()) {
      const opts = neighbors(map, cur).filter(m => m !== prev);
      if (opts.length === 1 && opts[0] === map.route[step + 1]) { await go(opts[0]); continue; }
      return showSteps(opts);
    }
    if (!api.alive()) return;
    q.over = true;
    sayRoute.stop();
    const k = goalOf(map);
    await api.correct({ target: svg.querySelector(`.geo-ziel[data-k="${k}"]`), say: P(items.some(it => it.k === 'frage') ? 'geo_weg_gefunden_' + k : 'geo_weg_da') });
    api.done(mistakes <= (forksOn(map, map.route) > 1 ? 1 : 0));
  }
  async function go(m) {
    const e = edgeOf(map, cur, m);
    busy = true;
    if (e.cross) {
      // Auch am Fussgängerstreifen: anhalten, nach beiden Seiten schauen, dann gehen.
      await w.walk(e, cur, 0, STRASSENRAND);
      sayRoute.stop();
      const said = warned || !api.alive() ? null : api.koko.say(P('geo_schulweg_warten'));
      warned = true;
      await Promise.all([w.look(e), said && withTimeout(said, 6000)]);
      await w.walk(e, cur, STRASSENRAND, 1);
    } else await w.walk(e, cur, 0, 1);
    w.trail(e);
    mark(e.id, m);
    prev = cur; cur = m; step++;
  }
  function showSteps(opts) {
    w.steps.innerHTML = opts.map(m => {
      const e = edgeOf(map, cur, m);
      // im Quartier sind manche Trottoirs kurz: die Fussspur darf dort bis ans Ende, sonst liegt sie unter Koko
      const p = at(e, cur, fussT(e, quartier ? 0.95 : 0.55));
      const cls = wrongHere().has(m) ? ' no' : hint && m === map.route[step + 1] ? ' geo-hint' : '';
      return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="geo-step${cls}${heard ? '' : ' ruhig'}" data-to="${m}">${FOOT}</g></g>`;
    }).join('');
    busy = false;
  }

  /** Wohin führt ein Tipp auf ein Ziel, einen Orientierungspunkt oder einen Fussgängerstreifen? Nur wenn der Weg dorthin hier abzweigt. */
  function leadsTo(thing, opts) {
    return opts.find(m => {
      const e = edgeOf(map, cur, m);
      return thing.classList.contains('geo-cross') ? e.id === thing.dataset.k && e.zebra : thing.dataset.e ? e.id === thing.dataset.e : thing.dataset.node === m;
    });
  }
  svg.addEventListener('click', e => {
    if (busy || q.over) return;
    const steps = [...w.steps.querySelectorAll('.geo-step')];
    const st = e.target.closest('.geo-step');
    let m = st && st.dataset.to;
    if (!st) {
      const thing = e.target.closest('.geo-lm, .geo-cross');
      if (!thing) return;
      m = leadsTo(thing, steps.map(s => s.dataset.to));
      if (!m || wrongHere().has(m)) {
        // Zu weit weg: Das Ding hüpft, und die Fussspuren machen auf sich aufmerksam.
        sfx('tap');
        play(thing, 'geo-hops');
        steps.filter(s => !s.classList.contains('no')).forEach(s => play(s, 'geo-hops'));
        return;
      }
    }
    if (wrongHere().has(m)) return;
    // Koko beschreibt den Weg noch: Der Tipp zählt nicht, und Koko spricht zu Ende.
    if (!heard) { sfx('tap'); shake(steps.find(s => s.dataset.to === m)); return; }
    choose(m);
  });

  async function choose(m) {
    const my = ++turn;
    busy = true;
    w.steps.innerHTML = '';
    sfx('pop');
    if (m === map.route[step + 1]) { await go(m); return next(); }
    // Falscher Abzweig: ein Stück hineingehen (nie auf die Strasse), merken, zurück. Keine Sackgasse.
    mistakes++;
    wrongAt[cur] = wrongHere().add(m);
    const e = edgeOf(map, cur, m);
    const want = items.find((_, i) => !done.has(i));
    const key = e.cross && !e.zebra ? 'geo_schulweg_halt' : e.lm && want && e.lm === want.k ? 'geo_weg_auch' : 'geo_weg_falsch';
    const deep = e.cross ? STRASSENRAND : 0.4;
    await w.walk(e, cur, 0, deep);
    sayRoute.stop();
    const said = api.wrong({ target: w.tok, say: P(key) });
    await breathe(said);
    await w.walk(e, cur, deep, 0);
    if (!api.alive()) return;
    hint = mistakes >= 2;
    const closed = chips.classList.contains('zu');
    chips.classList.remove('zu');
    showSteps(neighbors(map, cur).filter(n => n !== prev));
    await finished(said);
    if (closed && my === turn && api.alive()) await api.koko.say(P('geo_weg_bilder'));
    // Den Rest des Wegs nochmals sagen – ausser das Kind ist schon weitergegangen.
    if (my === turn && !busy && api.alive()) q.say();
  }
  // Koko läuft schon los, während die Beschreibung noch gesprochen wird.
  api.ready.then(() => wait(400)).then(() => { if (api.alive()) next(); });
}

/* ---------- 7 · Fussgängerstreifen finden ---------- */

function mountStreifen(root, t, api) {
  root.innerHTML = `<div class="geo-weg"><div class="panel geo-mapbox">${quartierSvg(t.map)}${hoerBtn()}</div></div>`;
  const svg = root.querySelector('.geo-map');
  const q = question(root, api, P('geo_schulweg_streifen_intro'), { spoken: true });
  choices(svg, api, q, {
    right: t.target,
    ignore: el => !el.closest('.geo-cross'),
    name: () => P('geo_schulweg_kein_streifen'),
    hint: { say: P('geo_schulweg_streifen_tipp'), show: () => svg.querySelector(`.geo-cross[data-k="${t.target}"]`).classList.add('geo-hint') },
    correctSay: P('geo_schulweg_streifen_da'),
  });
}

/* ---------- 6 · Wie ging der Weg? ---------- */

function mountWegbild(root, t, api) {
  const { map, items, cards } = t;
  root.innerHTML = `<div class="geo-wegbild">
    <div class="panel geo-mapbox">${wegMapSvg(map)}<button class="round-btn geo-replay" aria-label="Nochmal zuschauen" disabled>${ICON.again}</button></div>
    <div class="geo-order">
      <div class="geo-slots panel">${items.map((_, i) => `<span class="geo-slot" data-i="${i}"><i>${i + 1}</i></span>`).join('')}</div>
      <div class="geo-cards">${cards.map((k, i) => `<button class="choice panel geo-card" data-c="${i}" disabled>${ortSvg(k)}</button>`).join('')}</div>
    </div>
  </div>`;
  const svg = root.querySelector('.geo-map');
  const w = makeWalker(svg, map, api, 4.4);   // gemütlich: Das Kind soll sich den Weg merken
  const slots = [...root.querySelectorAll('.geo-slot')];
  const btns = [...root.querySelectorAll('.geo-card')];
  const replay = root.querySelector('.geo-replay');
  let filled = 0, mistakes = 0, locked = true, glowNext = false;

  /** Koko hüpft kurz („Aufgepasst!“) und geht den ganzen Weg; die Orientierungspunkte leuchten dabei, wenn glow. */
  async function walkAll(glow) {
    locked = true;
    btns.forEach(b => { b.disabled = true; });
    replay.disabled = true;
    w.trails.replaceChildren();
    w.trails.classList.remove('weg');
    w.home();
    w.hop();
    await wait(800);
    for (let i = 1; i < map.route.length; i++) {
      const e = edgeOf(map, map.route[i - 1], map.route[i]);
      // vor dem Ziel stehen bleiben, damit man sieht, was dort ist
      await w.walk(e, map.route[i - 1], 0, i === map.route.length - 1 ? 1 - 62 / edgeLen(e) : 1);
      w.trail(e);
      if (glow) {
        const lm = e.bridge ? null : svg.querySelector(`.geo-lm[data-e="${e.id}"]`);
        if (lm) { lm.classList.add('geo-glow'); setTimeout(() => lm.classList.remove('geo-glow'), 1400); }
      }
    }
    if (!api.alive()) return;
    // Die Spur verschwindet: Das Kind soll sich erinnern, nicht ablesen. Nur nach zwei Fehlern bleibt sie stehen.
    if (!glow) w.trails.classList.add('weg');
    locked = false;
    btns.forEach(b => { if (!b.classList.contains('used') && !b.classList.contains('no')) b.disabled = false; });
    replay.disabled = false;
    showNext();
  }
  /** Der nächste leere Platz ist umrandet; nach drei Fehlern leuchtet auch die richtige Karte. */
  function showNext() {
    slots.forEach((s, i) => s.classList.toggle('next', i === filled && !locked));
    btns.forEach(b => b.classList.remove('geo-hint'));
    if (!glowNext || filled >= items.length) return;
    const b = btns.find(x => !x.disabled && cards[Number(x.dataset.c)] === items[filled].k);
    if (b) b.classList.add('geo-hint');
  }
  const q = question(root, api, P('geo_wegbild_intro'), { spoken: true });
  api.ready.then(() => api.alive() && walkAll(false));
  replay.addEventListener('click', () => { if (q.over || locked) return; sfx('tap'); walkAll(mistakes >= 2); });

  root.querySelector('.geo-cards').addEventListener('click', async e => {
    const btn = e.target.closest('.geo-card');
    if (!btn || locked || btn.disabled) return;
    const k = cards[Number(btn.dataset.c)];
    if (k === items[filled].k) {
      sfx('pop');
      btn.classList.add('used');
      btn.disabled = true;
      slots[filled].innerHTML = ortSvg(k);
      slots[filled].classList.add('full');
      filled++;
      // Karten, die nur zu früh dran waren, sind für den nächsten Platz wieder frei.
      btns.filter(b => b.classList.contains('early')).forEach(b => { b.classList.remove('no', 'early'); b.disabled = false; });
      showNext();
      if (filled < items.length) return;
      locked = q.over = true;
      await api.correct({ target: slots[filled - 1] });
      api.done(mistakes <= 1);
      return;
    }
    mistakes++;
    const offRoute = !items.some(it => it.k === k);
    btn.classList.add('no');
    btn.disabled = true;
    if (!offRoute) btn.classList.add('early');
    locked = true;
    const said = api.wrong({ target: btn, say: P(offRoute ? 'geo_wegbild_nicht' : filled ? 'geo_wegbild_davor' : 'geo_wegbild_zuerst') });
    await (mistakes === 2 ? finished : breathe)(said);
    if (!api.alive()) return;
    if (mistakes >= 3) glowNext = true;
    if (mistakes === 2) { api.koko.say(P('geo_wegbild_nochmal')); walkAll(true); return; }
    locked = false;
    showNext();
  });
}

/* ---------- 8 · Wo wohnt das Tier? ---------- */

function mountTiere(root, t, api) {
  root.innerHTML = `<div class="geo-tiere">
    <div class="panel geo-mapbox">${habitatSvg(t.zones)}${hoerBtn()}</div>
    <div class="geo-tray">${t.animals.map(k => `<button class="choice panel choice-pic geo-animal" data-a="${k}">${tierSvg(k)}</button>`).join('')}</div>
  </div>`;
  const svg = root.querySelector('.geo-map');
  const placed = svg.querySelector('.geo-placed');
  const used = {};   // Lebensraum -> wie viele Tiere schon dort sitzen
  let current = null, mistakes = 0, tries = 0, locked = false, left = t.animals.length;
  const first = () => root.querySelector('.geo-animal:not(.used)');
  const q = question(root, api, null, { say: () => { if (current) return api.koko.say(P('geo_tiere_wo_' + current)); select(first()); return undefined; } });

  function select(btn) {
    root.querySelectorAll('.geo-animal').forEach(b => b.classList.toggle('picked', b === btn));
    current = btn.dataset.a;
    tries = 0;
    svg.querySelectorAll('.geo-zone').forEach(z => z.classList.remove('no', 'geo-hint'));
    q.say();
  }

  async function drop(zoneEl) {
    if (locked) return;
    if (!current) { sfx('tap'); shake(first()); return; }   // Koko erklärt noch
    const zone = zoneEl.dataset.zone;
    const k = current, btn = root.querySelector(`.geo-animal[data-a="${k}"]`);
    if (zone === TIER_ZONE[k]) return settle(k, btn);
    if (zoneEl.classList.contains('no')) return;
    mistakes++; tries++;
    zoneEl.classList.add('no');
    locked = true;
    const said = api.wrong({ target: btn, say: P('geo_tier_' + k) });
    if (tries === 2) svg.querySelector(`.geo-zone[data-zone="${TIER_ZONE[k]}"]`).classList.add('geo-hint');
    await (tries >= 3 ? finished : breathe)(said);
    if (tries >= 3) return settle(k, btn, true);
    locked = false;
  }
  async function settle(k, btn, shown = false) {
    locked = true;
    if (left === 1) q.over = true;
    const zone = TIER_ZONE[k];
    const n = used[zone] = (used[zone] || 0) + 1;
    const [x, y] = ZONE_PLATZ[zone][(n - 1) % 3];
    placed.insertAdjacentHTML('beforeend', `<g class="geo-thing">${tierSvg(k).replace(/<svg class="pic"/, `<svg x="${x - 40}" y="${y - 40}" width="80" height="80"`)}<circle cx="${x + 30}" cy="${y - 30}" r="14" fill="#3fb563" stroke-width="3"/><path d="M${x + 23} ${y - 30} L${x + 28} ${y - 25} L${x + 37} ${y - 35}" fill="none" stroke="#fff" stroke-width="4"/></g>`);
    btn.classList.add('used');
    btn.disabled = true;
    svg.querySelectorAll('.geo-zone').forEach(z => z.classList.remove('no', 'geo-hint'));
    if (shown) await api.koko.say(P('solution'));
    else await api.correct({ target: placed.lastElementChild, say: P('geo_tier_' + k) });
    if (!api.alive()) return;
    left--;
    // Bei einem einzigen Tier zählt der erste Tipp, bei dreien ist ein Fehltipp frei.
    if (left === 0) return api.done(mistakes <= (t.animals.length > 1 ? 1 : 0));
    locked = false;
    select(first());
  }

  // Tier antippen wählt es aus; Karte antippen setzt es. Ziehen geht auch.
  const pickUp = btn => { if (btn.dataset.a !== current) { sfx('pop'); select(btn); } };
  draggable(root.querySelector('.geo-tray'), '.geo-animal', {
    ghost: btn => tierSvg(btn.dataset.a),
    can: btn => !btn.disabled && !locked,
    lift: pickUp,
    tap: pickUp,
    drop: (btn, under) => { const zone = under.closest('.geo-zone'); if (zone) drop(zone); },
  });
  svg.addEventListener('click', e => {
    const zone = e.target.closest('.geo-zone');
    if (zone) drop(zone);
  });
}
