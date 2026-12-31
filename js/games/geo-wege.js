// Balloninsel, Gebiet Dschungel – Wege finden:
//   weg      – Dem Weg nach: „Nimm den Weg mit dem Brunnen“; weg-lr: links, rechts, geradeaus aus Kokos Sicht
//   wegbild  – Wie ging der Weg?: Koko geht, das Kind legt die Bilder der Reihe nach; wegbild-lr: mit Pfeilen
//   tiere    – Wo wohnt das Tier?: Tiere in ihren Lebensraum setzen; tierraetsel: Welches Tier passt zu allen Hinweisen?
//   (Mein Schulweg steht in geo-schulweg.js.)
// Bei den Pfeilen und bei mehreren Tieren ist ein Fehltipp frei; sonst zählt der erste Tipp.
// Hilfe in Stufen, keine Sackgasse (ein falscher Abzweig führt immer zurück zur Kreuzung, und Koko sagt den Weg neu).
import { P } from '../engine/content.js';
import { sfx, preload } from '../engine/audio.js';
import { shuffle, wait, shake } from '../engine/util.js';
import { ICON } from '../art/icons.js';
import { choices, question, breathe, finished, draggable, hoerBtn } from './geo-ui.js';
import { wegMapSvg, habitatSvg, ortSvg, tierSvg, ZONE_PLATZ } from '../art/wege.js';
import {
  makeWegKarte, makeKreuzwege, describe, describeKreuz, abbiegen, ABBIEGEN, goalOf, andereKarten, edgeOf, neighbors, forksOn, onEdge, edgeLen, fussT, FUSS_R,
} from '../content/geowege.js';

export const WEGE_INTRO = {
  weg: 'geo_weg_intro', 'weg-lr': 'geo_weg_lr_intro', wegbild: 'geo_wegbild_intro', 'wegbild-lr': 'geo_wegbild_lr_intro',
  tiere: 'geo_tiere_intro', tierraetsel: 'geo_tierraetsel_intro',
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

/** Tiere, auf die ein Teil der Hinweise auch passt; das erste ist am leichtesten zu verwechseln. */
const VERWANDT = {
  fisch: ['frosch', 'biene'], frosch: ['fisch', 'eichhoernchen'], kuh: ['steinbock', 'schaf'], schaf: ['kuh', 'steinbock'], steinbock: ['kuh', 'murmeltier', 'schaf'],
  murmeltier: ['steinbock', 'eichhoernchen', 'schaf'], eichhoernchen: ['eule', 'specht', 'murmeltier'], eule: ['specht', 'eichhoernchen', 'biene'], specht: ['eule', 'eichhoernchen', 'biene'], biene: ['specht', 'eule', 'fisch'],
};

export function makeWege(kind) {
  const kreuz = (kd, n) => { const map = makeKreuzwege(n, true); return { kind: kd, map, items: describeKreuz(map), open: false }; };
  if (kind === 'weg') {
    // 1–3: Dinge am Weg, zwei oder drei Kreuzungen; das Ziel verrät Koko nicht. · 4–8: links, rechts, geradeaus, zwei bis vier Kreuzungen
    const dinge = f => { const map = makeWegKarte({ forks: f }); return { kind, map, items: describe(map, { geheim: true }), open: false }; };
    const eins = dinge(2);
    let zwei = dinge(2);
    while (zwei.map.form === eins.map.form) zwei = dinge(2);   // nicht zweimal derselbe Laufweg
    return [eins, zwei, dinge(3), ...[2, 3, 3, 4, 4].map(n => kreuz('weg-lr', n))];
  }
  if (kind === 'wegbild') {
    // 1–3: mit Bildern, dazu die Karten eines zweiten Wegs · 4–6: mit Pfeilen
    const bilder = f => {
      for (;;) {
        const map = makeWegKarte({ forks: f }), andere = andereKarten(map), items = describe(map);
        if (andere) return { kind, map, items, cards: shuffle([...items.map(it => it.k), ...andere]) };
      }
    };
    const pfeile = n => { const t = kreuz('wegbild-lr', n); return { ...t, items: t.items.slice(0, -1), cards: ABBIEGEN }; };
    return [bilder(2), bilder(3), bilder(3), pfeile(2), pfeile(3), pfeile(3)];
  }
  // tiere: zuerst drei auf einmal, dann Rätsel. Jeder Hinweis passt auch auf andere Tiere zur Wahl, nur alle zusammen auf eines.
  const alle = Object.keys(TIER_ZONE), zonen = ['berg', 'wald', 'see', 'weide', 'wiese'];
  const drei = list => ({ kind, zones: zonen, animals: shuffle(list).slice(0, 3) });
  const raetsel = k => ({ kind: 'tierraetsel', zones: zonen, k, nah: VERWANDT[k][0], animals: shuffle([k, ...VERWANDT[k], ...shuffle(alle.filter(x => x !== k && !VERWANDT[k].includes(x)))].slice(0, 5)) });
  return [drei(['murmeltier', 'eichhoernchen', 'eule', 'schaf']), drei(['steinbock', 'frosch', 'biene', 'specht']), ...shuffle(alle).slice(0, 6).map(raetsel)];
}

export function wegeLabel(t) {
  const dest = t.map ? NAME[goalOf(t.map)] : '';
  if (t.kind === 'weg') return `Weg zu ${dest} (${t.items.length - 1} Hinweise)`;
  if (t.kind === 'weg-lr') return `Links, rechts, geradeaus: ${t.map.turns.length} Kreuzungen`;
  if (t.kind === 'wegbild') return `Weg zu ${dest} nacherzählen`;
  if (t.kind === 'wegbild-lr') return `Weg mit Pfeilen nacherzählen (${t.map.turns.length})`;
  if (t.kind === 'tierraetsel') return `Tierrätsel: ${NAME[t.k]}`;
  return `Lebensraum: ${t.animals.map(k => NAME[k]).join(', ')}`;
}

export function mountWege(root, t, api) {
  if (t.kind.startsWith('wegbild')) return mountWegbild(root, t, api);
  if (t.kind === 'tierraetsel') return mountRaetsel(root, t, api);
  if (t.kind === 'tiere') return mountTiere(root, t, api);
  return mountWalk(root, t, api);
}

/* ---------- Spielstein und Gehen ---------- */

export const KOKO_TOKEN = `<g class="geo-koko"><path class="geo-koko-nase" d="M25 -18 L54 0 L25 18Z" fill="#ffcb3d" stroke-width="4" style="display:none"/><g class="geo-koko-leib"><circle r="30" fill="#fff" stroke-width="4"/>
  <ellipse cx="0" cy="6" rx="15" ry="17" fill="#ea4630"/><g class="geo-koko-kopf"><circle cy="-10" r="13" fill="#ea4630"/>
  <circle cx="-5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/><circle cx="5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/>
  <path d="M-4 -6 L0 2 L4 -6Z" fill="#ffcb3d" stroke-width="2"/></g><path d="M-15 2 Q-24 12 -16 20Z M15 2 Q24 12 16 20Z" fill="#2f86d8" stroke-width="2.5"/></g></g>`;
/** Der gelbe Zacken am Spielstein zeigt, wohin Koko schaut. */
export function blick(tok, dx, dy) {
  const n = tok.querySelector('.geo-koko-nase');
  n.style.display = '';
  n.setAttribute('transform', `rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)})`);
}
/** Fussspuren in Gehrichtung (deg) mit grosser Tippfläche; s: Grösse. */
const foot = (deg, s = 1) => `<circle r="54" fill="transparent" stroke="none"/><g transform="scale(${s})"><circle class="geo-fuss" r="${FUSS_R}" fill="#fff6b0" stroke-width="5"/><g fill="#3b2a20" stroke="none" transform="rotate(${(deg + 90).toFixed(0)}) scale(1.25)"><ellipse cx="-8" cy="4" rx="6" ry="10"/><ellipse cx="8" cy="-6" rx="6" ry="10"/>
  <circle cx="-12" cy="-10" r="2.4"/><circle cx="-6" cy="-12" r="2.4"/><circle cx="4" cy="-20" r="2.4"/><circle cx="10" cy="-22" r="2.4"/></g></g>`;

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
        const p = at(e, from, t0 + (t1 - t0) * k), vor = e.u === from ? 1 : -1;
        set(p.x, p.y);
        if (t1 > t0) blick(tok, p.dx * vor, p.dy * vor);   // zurück geht Koko rückwärts: Links bleibt links
        if (k < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
  }
  const trails = dyn.querySelector('.geo-trails');
  function trail(e) {
    trails.insertAdjacentHTML('beforeend',
      `<path d="M${e.a[0]} ${e.a[1]} Q${e.c[0]} ${e.c[1]} ${e.b[0]} ${e.b[1]}" fill="none" stroke="#f0553f" stroke-width="7" stroke-dasharray="2 14"/>`);
  }
  return { walk, trail, trails, home, hop: () => play(leib, 'hopst'), steps: dyn.querySelector('.geo-steps'), tok };
}

const chipsHtml = (items, open) => `<div class="geo-chips panel${open ? '' : ' zu'}">
  ${items.map((it, i) => `${i ? '<b>›</b>' : ''}<span class="geo-chip" data-i="${i}">${ortSvg(it.k)}</span>`).join('')}
  ${hoerBtn()}</div>`;

/**
 * Koko spricht die Wegbeschreibung Stück für Stück (feste Clips).
 * rest(): was vom Weg noch kommt – nach einem Fehler sagt Koko nur noch das.
 * Endet mit true, wenn alles gesagt ist. stop() vor jedem anderen Satz: Sonst redet die Beschreibung danach einfach weiter.
 */
function routeSpeaker(api, items, rest) {
  preload([...items.map(it => P(it.say)), P('geo_weg_falsch')]);
  let run = 0;
  const say = async () => {
    // In der Blase steht nur, was Koko gerade sagt, am Schluss die Frage: Den Weg soll sich das Kind merken, nicht ablesen.
    const my = ++run, pieces = rest().map(it => P(it.say));
    for (const p of pieces) { if (my !== run || !api.alive()) return false; await api.koko.say(p); }
    return my === run;
  };
  say.stop = () => { run++; };
  return say;
}

/* ---------- 5 · Dem Weg nach ---------- */

/** Kleines Schild auf einer Fussspur: links, geradeaus oder rechts. x: damit es am Rand nicht abgeschnitten wird. */
const schild = (k, x) => `<g transform="translate(${k === 'gerade' ? Math.max(66 - x, Math.min(734 - x, 0)).toFixed(0) : 0} 0)"><g class="geo-schild"><rect x="${k === 'gerade' ? -56 : -36}" y="-15" width="${k === 'gerade' ? 112 : 72}" height="30" rx="9" fill="#fff" stroke-width="3"/><text y="7" text-anchor="middle" font-size="21" font-weight="800" fill="#1f5fbf" stroke="none">${k === 'gerade' ? 'geradeaus' : k}</text></g></g>`;

function mountWalk(root, t, api) {
  const { map, items } = t;
  const kreuz = t.kind === 'weg-lr';
  root.innerHTML = `<div class="geo-weg">${chipsHtml(items, t.open)}<div class="panel geo-mapbox">${wegMapSvg(map)}</div></div>`;
  const svg = root.querySelector('.geo-map');
  const chips = root.querySelector('.geo-chips');
  const w = makeWalker(svg, map, api);
  const done = new Set();   // schon erreichte Stücke der Beschreibung
  const sayRoute = routeSpeaker(api, items, () => items.filter((_, i) => !done.has(i)));

  let cur = map.start, prev = null, step = 0, mistakes = 0, busy = true;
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
    await api.correct({ target: svg.querySelector(`.geo-ziel[data-k="${k}"]`), say: P('geo_weg_gefunden_' + k) });
    api.done(mistakes === 0);   // An jeder Kreuzung stehen nur zwei oder drei Wege zur Wahl: Es zählt der erste Tipp.
  }
  async function go(m) {
    const e = edgeOf(map, cur, m);
    busy = true;
    await w.walk(e, cur, 0, 1);
    w.trail(e);
    mark(e.id, m);
    prev = cur; cur = m; step++;
  }
  /** Hilfe gibt es nur an der Kreuzung, an der etwas schiefging: ab dem 1. Fehler Schilder, ab dem 2. leuchtet die richtige Spur. */
  function showSteps(opts) {
    const hier = wrongHere().size;
    w.steps.innerHTML = opts.map(m => {
      const e = edgeOf(map, cur, m);
      const vor = e.u === cur ? 1 : -1, p = at(e, cur, kreuz ? 80 / Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) : fussT(e));
      const cls = wrongHere().has(m) ? ' no' : hier >= 2 && m === map.route[step + 1] ? ' geo-hint' : '';
      return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="geo-step${cls}${heard ? '' : ' ruhig'}" data-to="${m}">${foot(Math.atan2(p.dy * vor, p.dx * vor) * 180 / Math.PI, kreuz ? 0.76 : 1)}</g>${kreuz && hier ? schild(abbiegen(map, prev, cur, m), p.x) : ''}</g>`;
    }).join('');
    busy = false;
  }

  /** Wohin führt ein Tipp auf ein Ziel oder einen Orientierungspunkt? Nur wenn der Weg dorthin hier abzweigt. */
  const leadsTo = (thing, opts) => opts.find(m => (thing.dataset.e ? edgeOf(map, cur, m).id === thing.dataset.e : thing.dataset.node === m));
  svg.addEventListener('click', e => {
    if (busy || q.over) return;
    const steps = [...w.steps.querySelectorAll('.geo-step')];
    const st = e.target.closest('.geo-step');
    let m = st && st.dataset.to;
    if (!st) {
      const thing = e.target.closest('.geo-lm');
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
    // Falscher Abzweig: ein Stück hineingehen, merken, zurück. Keine Sackgasse.
    mistakes++;
    wrongAt[cur] = wrongHere().add(m);
    const e = edgeOf(map, cur, m);
    const deep = 0.4;
    await w.walk(e, cur, 0, deep);
    sayRoute.stop();
    const said = api.wrong({ target: w.tok, say: P(kreuz ? 'geo_weg_lr_falsch_' + abbiegen(map, prev, cur, map.route[step + 1]) : 'geo_weg_falsch') });
    await breathe(said);
    await w.walk(e, cur, deep, 0);
    if (!api.alive()) return;
    // Zurück an der Kreuzung schaut Koko wieder so wie beim Ankommen – sonst stimmen links und rechts nicht.
    if (prev) { const [a, b] = [map.nodes[prev], map.nodes[cur]], an = edgeOf(map, prev, cur), p = at(an, prev, 1), vz = an.u === prev ? 1 : -1; blick(w.tok, p.dx * vz || b[0] - a[0], p.dy * vz || b[1] - a[1]); }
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

/* ---------- 6 · Wie ging der Weg? ---------- */

function mountWegbild(root, t, api) {
  const { map, items, cards } = t, pfeile = t.kind === 'wegbild-lr';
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
    w.tok.classList.remove('weg');
    w.hop();
    await wait(800);
    for (let i = 1; i < map.route.length; i++) {
      const e = edgeOf(map, map.route[i - 1], map.route[i]);
      await w.walk(e, map.route[i - 1], 0, i === map.route.length - 1 ? 1 - 24 / edgeLen(e) : 1);
      w.trail(e);
      if (glow) {
        const lm = e.bridge ? null : svg.querySelector(`.geo-lm[data-e="${e.id}"]`);
        if (lm) { lm.classList.add('geo-glow'); setTimeout(() => lm.classList.remove('geo-glow'), 1400); }
      }
    }
    if (!api.alive()) return;
    // Die Spur verschwindet: Das Kind soll sich erinnern, nicht ablesen. Nur nach zwei Fehlern bleibt sie stehen.
    if (!glow) w.trails.classList.add('weg');
    // Auch Koko verschwindet: Sonst liesse sich der Weg vom Ziel her ablesen.
    await wait(500);
    if (!glow) w.tok.classList.add('weg');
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
  const q = question(root, api, P(WEGE_INTRO[t.kind]), { spoken: true });
  // Bei der ersten Aufgabe hat Koko gerade erklärt; danach kündigt er sich an.
  const erste = api.ready;
  let erklaert = false;
  erste.then(() => { erklaert = true; });
  wait(30).then(async () => {
    if (erklaert && api.alive()) await api.koko.say(P('geo_wegbild_los'));
    await erste;
    if (api.alive()) walkAll(false);
  });
  replay.addEventListener('click', () => { if (q.over || locked) return; sfx('tap'); walkAll(mistakes >= 2); });

  root.querySelector('.geo-cards').addEventListener('click', async e => {
    const btn = e.target.closest('.geo-card');
    if (!btn || locked || btn.disabled) return;
    const k = cards[Number(btn.dataset.c)];
    if (k === items[filled].k) {
      sfx('pop');
      // Pfeile darf man mehrmals brauchen, jedes Bild gibt es nur einmal.
      if (!pfeile) { btn.classList.add('used'); btn.disabled = true; }
      slots[filled].innerHTML = ortSvg(k);
      slots[filled].classList.add('full');
      filled++;
      // Karten, die nur zu früh dran waren, sind für den nächsten Platz wieder frei.
      btns.filter(b => b.classList.contains('early')).forEach(b => { b.classList.remove('no', 'early'); b.disabled = false; });
      showNext();
      if (filled < items.length) return;
      locked = q.over = true;
      await api.correct({ target: slots[filled - 1] });
      api.done(mistakes <= (pfeile ? 1 : 0));   // Bei den Bildern hilft der runde Pfeil, so oft man will: Dort zählt der erste Tipp.
      return;
    }
    mistakes++;
    const offRoute = !pfeile && !items.some(it => it.k === k);
    btn.classList.add('no');
    btn.disabled = true;
    if (!offRoute) btn.classList.add('early');
    locked = true;
    const said = api.wrong({ target: btn, say: P(pfeile ? 'geo_wegbild_lr_nein' : offRoute ? 'geo_wegbild_nicht' : filled ? 'geo_wegbild_davor' : 'geo_wegbild_zuerst') });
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
    const said = api.wrong({ target: btn, say: P(tries === 1 ? 'geo_tiere_nein' : 'geo_tier_' + k) });   // zuerst nur ein Denkanstoss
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

/** Tierrätsel: Nur ein Tier passt zu allen Hinweisen. Es zählt der erste Tipp; danach läuft das Tier in seinen Lebensraum. */
function mountRaetsel(root, t, api) {
  root.innerHTML = `<div class="geo-tiere raetsel">
    <div class="panel geo-mapbox">${habitatSvg(t.zones)}${hoerBtn()}</div>
    <div class="geo-tray">${t.animals.map(k => `<button class="choice panel choice-pic geo-animal" data-k="${k}" aria-label="${NAME[k]}">${tierSvg(k)}</button>`).join('')}</div>
  </div>`;
  const placed = root.querySelector('.geo-placed'), ablage = root.querySelector('.geo-tray');
  const q = question(root, api, P('geo_raetsel_' + t.k));
  choices(ablage, api, q, {
    right: t.k, wiederholen: true,
    name: () => P('geo_raetsel_nein'),
    // Hilfe: Es bleiben das richtige und das ähnlichste Tier übrig (oder ein anderes, wenn das schon weg ist).
    hint: { say: P('geo_raetsel_zwei'), show: () => {
      const rest = [...ablage.querySelectorAll('.geo-animal:not(.no)')].filter(b => b.dataset.k !== t.k), bleibt = rest.find(b => b.dataset.k === t.nah) || rest[0];
      rest.forEach(b => { if (b !== bleibt) b.classList.add('no'); });
    } },
    correctSay: P('geo_tier_' + t.k),
    onRight: () => {
      const [x, y] = ZONE_PLATZ[TIER_ZONE[t.k]][0];
      placed.insertAdjacentHTML('beforeend', `<g class="geo-thing">${tierSvg(t.k).replace(/<svg class="pic"/, `<svg x="${x - 44}" y="${y - 44}" width="88" height="88"`)}</g>`);
      return placed.lastElementChild;
    },
  });
}
