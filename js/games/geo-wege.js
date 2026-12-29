// Balloninsel, Gebiet Dschungel – Wege finden:
//   weg      – Dem Weg nach: Koko beschreibt den Weg, das Kind wählt an jeder Kreuzung die Fussspuren
//   wegbild  – Wie ging der Weg?: Koko geht, das Kind legt die Orientierungspunkte der Reihe nach
//   schulweg – Mein Schulweg: Quartierplan mit Fussgängerstreifen
//   tiere    – Wo wohnt das Tier?: Tiere in ihren Lebensraum auf der Karte setzen
// Fair wie überall: ein Fehltipp pro Aufgabe ist frei, falsch Gewähltes wird grau, Hilfe in Stufen,
// keine Sackgasse (ein falscher Abzweig führt immer zurück zur Kreuzung).
import { P } from '../engine/content.js';
import { sfx, preload } from '../engine/audio.js';
import { shuffle, pick, wait } from '../engine/util.js';
import { ICON } from '../art/icons.js';
import { one, choices, hoerBtn } from './geo-ui.js';
import { wegMapSvg, quartierSvg, habitatSvg, ortSvg, tierSvg, ZONE_PLATZ } from '../art/wege.js';
import { makeWegKarte, describe, edgeOf, neighbors, onEdge, edgeLen, fussT, FUSS_R, makeQuartier, describeQuartier, QUARTIER_WEGE } from '../content/geowege.js';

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
    // 1–3: eine Kreuzung · 4–6: zwei · 7–8: drei, mit Lockvogel. Die Bildkarten sind nur in 1–3 offen.
    return [1, 1, 1, 2, 2, 2, 3, 3].map((f, i) => {
      const map = karte(f, f === 3);
      return { kind, map, items: describe(map), open: i < 3 };
    });
  }
  if (kind === 'wegbild') {
    return [1, 1, 1, 2, 2, 2, 3, 3].map(f => {
      const map = karte(f, false);
      const items = describe(map);
      const used = new Set(items.map(it => it.k));
      // falsche Karte: zuerst ein Orientierungspunkt an einem Abzweig direkt neben dem Weg
      const near = map.edges.filter(e => e.lm && !used.has(e.lm) && map.route.some(n => n === e.u || n === e.v));
      const far = map.edges.filter(e => e.lm && !used.has(e.lm));
      const extra = f === 1 ? null : (f === 3 && near.length ? pick(near) : pick(far.length ? far : near));
      return { kind, map, items, cards: shuffle([...items.map(it => it.k), ...(extra ? [extra.lm] : [])]) };
    });
  }
  if (kind === 'schulweg') {
    const walk = (name, open) => {
      const w = QUARTIER_WEGE[name];
      const map = makeQuartier(w);
      return { kind, map, items: describeQuartier(map, { baeckerei: name === 'umweg' }), open, weg: name };
    };
    const streifen = () => {
      const target = pick(['X1', 'X2', 'X3', 'X4', 'X5']);
      return { kind: 'schulweg-streifen', map: makeQuartier({ zebras: [target], route: ['H'] }), target };
    };
    return [walk('spielplatz', true), walk('baeckerei', true), streifen(),
      walk(pick(['rechts', 'links']), false), streifen(), walk(pick(['rechts', 'links']), false),
      walk('umweg', false), walk('umweg', false)];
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
  const dest = t.map && t.map.places && t.map.goal ? NAME[t.map.places.find(p => p.node === t.map.goal).k] : '';
  if (t.kind === 'weg') return `Weg zu ${dest} (${t.items.length - 1} Orientierungspunkte)`;
  if (t.kind === 'wegbild') return `Weg zu ${dest} nacherzählen`;
  if (t.kind === 'schulweg') return t.weg === 'umweg' ? 'Schulweg an der Bäckerei vorbei' : `Schulweg zu ${dest}`;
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

const KOKO_TOKEN = `<g class="geo-koko"><circle r="30" fill="#fff" stroke-width="4"/>
  <ellipse cx="0" cy="6" rx="15" ry="17" fill="#ea4630"/><circle cy="-10" r="13" fill="#ea4630"/>
  <circle cx="-5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/><circle cx="5" cy="-12" r="2.6" fill="#3b2a20" stroke="none"/>
  <path d="M-4 -6 L0 2 L4 -6Z" fill="#ffcb3d" stroke-width="2"/><path d="M-15 2 Q-24 12 -16 20Z M15 2 Q24 12 16 20Z" fill="#2f86d8" stroke-width="2.5"/></g>`;
const FOOT = `<circle r="${FUSS_R}" fill="#fff6b0" stroke-width="5"/><g fill="#3b2a20" stroke="none" transform="scale(1.25)"><ellipse cx="-8" cy="4" rx="6" ry="10"/><ellipse cx="8" cy="-6" rx="6" ry="10"/>
  <circle cx="-12" cy="-10" r="2.4"/><circle cx="-6" cy="-12" r="2.4"/><circle cx="4" cy="-20" r="2.4"/><circle cx="10" cy="-22" r="2.4"/></g>`;

/** Stelle t auf der Kante, gesehen vom Knoten from aus (0 = bei from). */
const at = (e, from, t) => onEdge(e, e.u === from ? t : 1 - t);

function makeWalker(svg, map, api) {
  const dyn = svg.querySelector('.geo-dyn');
  dyn.insertAdjacentHTML('beforeend', '<g class="geo-trails"></g><g class="geo-steps"></g>' + KOKO_TOKEN);
  const tok = dyn.querySelector('.geo-koko');
  const set = (x, y) => tok.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  set(...map.nodes[map.start]);
  /** Ein Stück entlang der Kante gehen (von t0 bis t1, vom Knoten from aus gesehen). */
  function walk(e, from, t0, t1) {
    const ms = Math.max(300, edgeLen(e) * Math.abs(t1 - t0) * 3.2);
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
  function trail(e) {
    dyn.querySelector('.geo-trails').insertAdjacentHTML('beforeend',
      `<path d="M${e.a[0]} ${e.a[1]} Q${e.c[0]} ${e.c[1]} ${e.b[0]} ${e.b[1]}" fill="none" stroke="#f0553f" stroke-width="7" stroke-dasharray="2 14"/>`);
  }
  const steps = dyn.querySelector('.geo-steps');
  return { walk, trail, steps, tok };
}

const chipsHtml = (items, open) => `<div class="geo-chips panel${open ? '' : ' zu'}">
  ${items.map((it, i) => `${i ? '<b>›</b>' : ''}<span class="geo-chip" data-i="${i}">${ortSvg(it.k)}</span>`).join('')}
  ${hoerBtn()}</div>`;

/**
 * Koko spricht die Wegbeschreibung Stück für Stück (feste Clips), die Blase zeigt alles.
 * stop() vor jedem anderen Satz: Sonst redet die Beschreibung nach der Unterbrechung einfach weiter.
 */
function routeSpeaker(api, items) {
  const pieces = items.map(it => P(it.say));
  preload([...pieces, P('geo_weg_falsch'), P('geo_schulweg_halt'), P('geo_weg_da')]);
  let run = 0;
  const say = async () => {
    const my = ++run;
    api.koko.show(pieces.join(' '), say);
    for (const p of pieces) { if (my !== run || !api.alive()) return; await api.koko.talk(p); }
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
  const sayRoute = routeSpeaker(api, items);
  api.ready.then(() => { if (api.alive()) sayRoute(); });
  root.querySelector('.geo-hoer').addEventListener('click', () => sayRoute());

  let cur = map.start, prev = null, step = 0, mistakes = 0, busy = false, hint = false;
  const wrongAt = {};
  const done = new Set();
  const mark = (edgeId, node) => items.forEach((it, i) => {
    if ((edgeId && it.edge === edgeId) || (node && it.node === node)) { done.add(i); chips.querySelector(`.geo-chip[data-i="${i}"]`).classList.add('done'); }
  });

  /** Weitergehen, solange es keine Wahl gibt; dann die Fussspuren zeigen. */
  async function next() {
    while (cur !== map.goal) {
      const opts = neighbors(map, cur).filter(m => m !== prev);
      if (opts.length === 1 && opts[0] === map.route[step + 1]) { await go(opts[0]); continue; }
      return showSteps(opts);
    }
    sayRoute.stop();
    const goal = svg.querySelector(`.geo-ziel[data-k="${map.places.find(p => p.node === map.goal).k}"]`);
    await api.correct({ target: goal, say: P('geo_weg_da') });
    api.done(mistakes <= 1);
  }
  async function go(m) {
    const e = edgeOf(map, cur, m);
    busy = true;
    await w.walk(e, cur, 0, 1);
    w.trail(e);
    mark(e.id, m);
    prev = cur; cur = m; step++;
    busy = false;
  }
  function showSteps(opts) {
    w.steps.innerHTML = opts.map(m => {
      const e = edgeOf(map, cur, m);
      // im Quartier sind manche Trottoirs kurz: die Fussspur darf dort bis ans Ende, sonst liegt sie unter Koko
      const p = at(e, cur, fussT(e, quartier ? 0.95 : 0.55));
      const no = (wrongAt[cur] || new Set()).has(m);
      const glow = hint && m === map.route[step + 1];
      return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="geo-step${no ? ' no' : ''}${glow ? ' geo-hint' : ''}" data-to="${m}">${FOOT}</g></g>`;
    }).join('');
  }
  svg.addEventListener('click', async e => {
    const st = e.target.closest('.geo-step');
    if (!st || busy || st.classList.contains('no')) return;
    const m = st.dataset.to;
    w.steps.innerHTML = '';
    sfx('pop');
    if (m === map.route[step + 1]) { await go(m); return next(); }
    // Falscher Abzweig: ein Stück hineingehen, merken, zurück. Keine Sackgasse.
    mistakes++;
    (wrongAt[cur] = wrongAt[cur] || new Set()).add(m);
    const edge = edgeOf(map, cur, m);
    const unsafe = quartier && edge.cross && !edge.zebra;
    busy = true;
    await w.walk(edge, cur, 0, unsafe ? 0.22 : 0.4);
    sayRoute.stop();
    api.wrong({ target: w.tok, say: P(unsafe ? 'geo_schulweg_halt' : 'geo_weg_falsch') });
    await wait(1300);
    await w.walk(edge, cur, unsafe ? 0.22 : 0.4, 0);
    busy = false;
    if (mistakes === 2) { chips.classList.remove('zu'); api.koko.say(P('geo_weg_bilder')); }
    if (mistakes >= 3) hint = true;
    showSteps(neighbors(map, cur).filter(n => n !== prev));
  });
  // Koko läuft schon los, während die Beschreibung noch gesprochen wird.
  api.ready.then(() => wait(400)).then(() => { if (api.alive()) next(); });
}

/* ---------- 7 · Fussgängerstreifen finden ---------- */

function mountStreifen(root, t, api) {
  root.innerHTML = `<div class="geo-weg"><div class="panel geo-mapbox">${quartierSvg(t.map)}${hoerBtn()}</div></div>`;
  const svg = root.querySelector('.geo-map');
  const text = P('geo_schulweg_streifen_intro');
  root.querySelector('.geo-hoer').addEventListener('click', () => api.koko.say(text));
  choices(svg, api, {
    right: t.target,
    ignore: el => !el.closest('.geo-cross'),
    name: () => P('geo_schulweg_kein_streifen'),
    hint: { say: P('geo_schulweg_streifen_tipp'), show: () => svg.querySelector(`.geo-cross[data-k="${t.target}"]`).classList.add('geo-hint') },
    correctSay: one(P('praise')),
  });
}

/* ---------- 6 · Wie ging der Weg? ---------- */

function mountWegbild(root, t, api) {
  const { map, items, cards } = t;
  root.innerHTML = `<div class="geo-wegbild">
    <div class="panel geo-mapbox">${wegMapSvg(map)}<button class="round-btn geo-replay" aria-label="Nochmal zuschauen" disabled>${ICON.again}</button></div>
    <div class="geo-order">
      <div class="geo-slots">${items.map((_, i) => `<span class="geo-slot" data-i="${i}"><i>${i + 1}</i></span>`).join('')}</div>
      <div class="geo-cards">${cards.map((k, i) => `<button class="choice panel geo-card" data-c="${i}" disabled>${ortSvg(k)}</button>`).join('')}</div>
    </div>
  </div>`;
  const svg = root.querySelector('.geo-map');
  const w = makeWalker(svg, map, api);
  const slots = [...root.querySelectorAll('.geo-slot')];
  const btns = [...root.querySelectorAll('.geo-card')];
  let filled = 0, mistakes = 0, locked = true, glowNext = false;

  /** Koko geht den ganzen Weg; die Orientierungspunkte leuchten kurz, wenn glow. */
  async function walkAll(glow) {
    locked = true;
    btns.forEach(b => { b.disabled = true; });
    root.querySelector('.geo-replay').disabled = true;
    w.trail && svg.querySelector('.geo-trails').replaceChildren();
    w.tok.setAttribute('transform', `translate(${map.nodes[map.start].join(' ')})`);
    for (let i = 1; i < map.route.length; i++) {
      const e = edgeOf(map, map.route[i - 1], map.route[i]);
      await w.walk(e, map.route[i - 1], 0, 1);
      w.trail(e);
      if (glow) {
        const lm = e.bridge ? null : svg.querySelector(`.geo-lm[data-k="${e.lm}"]`);
        if (lm) { lm.classList.add('geo-glow'); setTimeout(() => lm.classList.remove('geo-glow'), 1200); }
      }
    }
    if (!api.alive()) return;
    locked = false;
    btns.forEach(b => { if (!b.classList.contains('used') && !b.classList.contains('no')) b.disabled = false; });
    root.querySelector('.geo-replay').disabled = false;
    showGlow();
  }
  const showGlow = () => {
    btns.forEach(b => b.classList.remove('geo-hint'));
    if (!glowNext || filled >= items.length) return;
    const b = btns.find(x => !x.disabled && cards[Number(x.dataset.c)] === items[filled].k);
    if (b) b.classList.add('geo-hint');
  };
  api.ready.then(() => api.alive() && walkAll(false));
  root.querySelector('.geo-replay').addEventListener('click', () => { sfx('tap'); walkAll(false); });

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
      showGlow();
      if (filled < items.length) return;
      locked = true;
      await api.correct({ target: slots[filled - 1] });
      api.done(mistakes <= 1);
      return;
    }
    mistakes++;
    const offRoute = !items.some(it => it.k === k);
    btn.classList.add('no');
    btn.disabled = true;
    if (!offRoute) btn.classList.add('early');
    api.wrong({ target: btn, say: P(offRoute ? 'geo_wegbild_nicht' : 'geo_wegbild_davor') });
    if (mistakes === 2) { await wait(1500); api.koko.say(P('geo_wegbild_nochmal')); walkAll(true); }
    if (mistakes >= 3) { glowNext = true; showGlow(); }
  });
}

/* ---------- 8 · Wo wohnt das Tier? ---------- */

function mountTiere(root, t, api) {
  root.innerHTML = `<div class="geo-tiere">
    <div class="panel geo-mapbox">${habitatSvg(t.zones)}</div>
    <div class="geo-tray">${t.animals.map(k => `<button class="choice panel choice-pic geo-animal" data-a="${k}">${tierSvg(k)}</button>`).join('')}</div>
  </div>`;
  const svg = root.querySelector('.geo-map');
  const placed = svg.querySelector('.geo-placed');
  const used = {};   // Lebensraum -> wie viele Tiere schon dort sitzen
  let current = null, mistakes = 0, tries = 0, locked = false, left = t.animals.length;

  function select(btn) {
    root.querySelectorAll('.geo-animal').forEach(b => b.classList.toggle('picked', b === btn));
    current = btn ? btn.dataset.a : null;
    tries = 0;
    svg.querySelectorAll('.geo-zone').forEach(z => z.classList.remove('no', 'geo-hint'));
    if (current) api.koko.say(P('geo_tiere_wo_' + current));
  }
  api.ready.then(() => { if (api.alive()) select(root.querySelector('.geo-animal')); });

  async function drop(zoneEl) {
    if (locked || !current) return;
    const zone = zoneEl.dataset.zone;
    const k = current, btn = root.querySelector(`.geo-animal[data-a="${k}"]`);
    if (zone === TIER_ZONE[k]) return settle(k, btn);
    if (zoneEl.classList.contains('no')) return;
    mistakes++; tries++;
    zoneEl.classList.add('no');
    api.wrong({ target: btn, say: P('geo_tier_' + k) });
    if (tries === 2) svg.querySelector(`.geo-zone[data-zone="${TIER_ZONE[k]}"]`).classList.add('geo-hint');
    if (tries >= 3) { await wait(1800); settle(k, btn, true); }
  }
  async function settle(k, btn, shown = false) {
    locked = true;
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
    if (left === 0) return api.done(mistakes <= 1);
    locked = false;
    select(root.querySelector('.geo-animal:not(.used)'));
  }

  // Tier antippen wählt es aus; Karte antippen setzt es. Ziehen geht auch.
  const tray = root.querySelector('.geo-tray');
  let drag = null;
  tray.addEventListener('pointerdown', e => {
    const btn = e.target.closest('.geo-animal');
    if (!btn || btn.disabled || locked) return;
    drag = { btn, x: e.clientX, y: e.clientY, ghost: null };
    try { tray.setPointerCapture(e.pointerId); } catch { /* künstliche Ereignisse */ }
  });
  tray.addEventListener('pointermove', onMove);
  tray.addEventListener('pointerup', onUp);
  tray.addEventListener('pointercancel', () => { if (drag && drag.ghost) drag.ghost.remove(); drag = null; });
  function onMove(e) {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 18) {
      if (drag.btn.dataset.a !== current) select(drag.btn);
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'geo-ghost';
      drag.ghost.innerHTML = tierSvg(drag.btn.dataset.a);
      document.body.appendChild(drag.ghost);
    }
    if (drag.ghost) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; }
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.ghost) { if (d.btn.dataset.a !== current) { sfx('pop'); select(d.btn); } return; }
    d.ghost.remove();
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const zone = under && under.closest('.geo-zone');
    if (zone) drop(zone);
  }
  svg.addEventListener('click', e => {
    const zone = e.target.closest('.geo-zone');
    if (!zone) return;
    if (!current) { api.koko.say(P('geo_zone_' + zone.dataset.zone)); return; }
    drop(zone);
  });
}

