// Entwurf „Reise durch Europa“, 3. Fassung nach zwei Runden Prüf-Panel – die Station als Spielmodul (Schnittstelle wie js/games/geo-*.js):
//   europa-hoch     – der Ballon steigt, die Schweiz wird klein; danach findet das Kind sie auf der Europakarte
//   europa-puzzle   – ein Land ist weggeflogen: seine Form in die richtige Lücke legen
//   europa-nachbarn – die vier grossen Länder antippen, die die Schweiz berühren
//   europa-reise    – von Land zu Land zum Ziel; Umwege gelten, jedes Land grüsst und gibt einen Stempel
//   Zum Schluss, ohne Wertung: Das Kind wählt selbst Länder aus, auch ausserhalb Europas (mountWahl).
// Nichts davon verlangt Vorwissen: Form, Lage und „berührt sich“ stehen auf der Karte. Antippbar ist immer das ganze Land.
import { P } from '../../../js/engine/content.js';
import { sfx, stopSpeech } from '../../../js/engine/audio.js';
import { shuffle, pick, wait, shake, withTimeout } from '../../../js/engine/util.js';
import { ICON } from '../../../js/art/icons.js';
import { choices, question, breathe, markOk, draggable, hoerBtn } from '../../../js/games/geo-ui.js';
import { LAENDER } from './europa-daten.js';
import { ORT, BALLON_BEI, SPIEL, europaSvg, teilSvg, umriss, stempelSvg, flaggeSvg, weltSvg, lupeSvg } from './europa-art.js';
import { GRUSS, LANDNAME } from './saetze.js';

export const EUROPA_INTRO = { 'europa-hoch': 'eu_hoch_intro', 'europa-puzzle': 'eu_puzzle_intro', 'europa-nachbarn': 'eu_nachbarn_intro', 'europa-reise': 'eu_reise_intro' };
/** Der Ballon steht nie so weit oben, dass er aus der Karte ragt. */
const ballonOrt = k => { const [x, y] = BALLON_BEI[k] || ORT[k]; return [x, k in LAENDER ? Math.max(68, y) : y]; };
const ballonBei = k => `translate(${ballonOrt(k)[0]}px, ${ballonOrt(k)[1]}px)`;
const nachbarn = k => LAENDER[k].nb.filter(n => SPIEL.includes(n));

/** Wie viele Flüge von a nach b. */
export function fluege(a, b) {
  const d = { [a]: 0 }, q = [a];
  while (q.length) { const n = q.shift(); if (n === b) return d[n]; for (const m of nachbarn(n)) if (!(m in d)) { d[m] = d[n] + 1; q.push(m); } }
  return Infinity;
}

// Zuerst 18 Flaggen; welche, liesse sich im Elternbereich ergänzen
export const WAHL = ['ITA', 'DEU', 'FRA', 'PRT', 'ESP', 'AUT', 'KOS', 'SRB', 'MKD', 'HRV', 'BIH', 'ALB', 'TUR', 'UKR', 'POL', 'ERI', 'LKA', 'BRA'];

export function makeEuropa() {
  const heft = [];   // das Stempelheft füllt sich über alle Reisen
  // Zwei kurze Reisen (zwei Flüge), die nie mit demselben Nachbarland beginnen, dann eine weite (drei Flüge).
  const kurz = shuffle([['ESP'], ['HUN'], ['DNK', 'POL', 'NLD'], ['CZE']]).slice(0, 2).map(pick);
  // Sieben gezählte Aufgaben; die freie Wahl ist die Belohnung danach.
  return [
    { kind: 'europa-hoch', wahl: shuffle(['CHE', ...shuffle(['AUT', 'CZE', 'BEL', 'HUN', 'PRT', 'ROU']).slice(0, 3)]) },
    { kind: 'europa-puzzle', k: 'ITA', luecken: ['ITA', 'ESP', 'POL', 'GBR'] },
    { kind: 'europa-puzzle', k: 'AUT', luecken: ['AUT', 'PRT', 'GBR', 'ROU'] },
    { kind: 'europa-nachbarn' },
    ...kurz.map(ziel => ({ kind: 'europa-reise', ziel, heft })), { kind: 'europa-reise', ziel: pick(['PRT', 'ROU', 'HRV']), heft, danachWahl: true },
  ];
}
export const europaLabel = t => ({ 'europa-hoch': 'Die Schweiz in Europa finden', 'europa-puzzle': `${LANDNAME[t.k]} in die Karte legen`, 'europa-nachbarn': 'Nachbarländer der Schweiz', 'europa-reise': `Reise nach ${LANDNAME[t.ziel]}` }[t.kind]);
export function mountEuropa(root, t, api) {
  return { 'europa-hoch': mountHoch, 'europa-puzzle': mountPuzzle, 'europa-nachbarn': mountNachbarn, 'europa-reise': mountReise }[t.kind](root, t, api);
}

const landVon = e => { const el = e.target.closest('[data-land]'); return el && SPIEL.includes(el.dataset.land) ? el.dataset.land : null; };
/** Länder hervorheben: 'tipp' pulsiert orange. */
const hervor = (svg, list, cls = 'tipp') => { svg.querySelector('.eu-hervor').innerHTML = list.map(k => umriss(k, cls)).join(''); };
const landEl = (svg, k) => svg.querySelector(`.eu-land[data-land="${k}"]`);

/* ---------- 1 · Höher! ---------- */

function mountHoch(root, t, api) {
  root.innerHTML = `<div class="eu-box eu-hoch vorher"><div class="panel geo-mapbox">${europaSvg({ kreise: t.wahl, rot: true, fein: true, ballonAuf: 'CHE' })}${hoerBtn()}</div></div>`;
  const svg = root.querySelector('.eu-karte'), box = root.querySelector('.eu-box');
  const fein = svg.querySelector('.eu-fein'), grob = landEl(svg, 'CHE'), ball = svg.querySelector('.eu-ballon');
  const [cx, cy] = ORT.CHE, B0 = 120;
  /** Ausschnitt: b breit, die Schweiz wandert dabei von der Mitte an ihren Platz. */
  const sicht = k => {
    const b = B0 * (800 / B0) ** k, f = (b - B0) / (800 - B0);
    svg.setAttribute('viewBox', `${((cx - B0 / 2) * (1 - f)).toFixed(2)} ${((cy - B0 * 0.325) * (1 - f)).toFixed(2)} ${b.toFixed(2)} ${(b * 0.65).toFixed(2)}`);
    ball.style.transform = `translate(${cx}px, ${cy}px) scale(${(b / 800).toFixed(4)})`;
    // Ganz nah gilt der genaue Umriss, weiter oben der vereinfachte der Europakarte.
    fein.style.opacity = Math.max(0, 1 - k * 2.2);
    grob.style.fill = k < 0.25 ? '#ece5c9' : '';
  };
  let oben = false;
  async function steigen() {
    sicht(0);
    await wait(700);
    sfx('whoosh');
    const t0 = performance.now();
    await new Promise(done => { const f = now => { const k = Math.min(1, (now - t0) / 4600); sicht(k * k * (3 - 2 * k)); if (k < 1 && api.alive()) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    await Promise.all([api.ready, wait(700)]);
    if (!api.alive()) return;
    ball.remove();
    box.classList.remove('vorher');   // das Rot verblasst, die Ringe kommen
    oben = true;
    await wait(400);
  }
  // Ein Tipp irgendwo aufs Land gilt wie ein Tipp auf seinen Ring.
  svg.addEventListener('click', e => {
    const el = e.target.closest('.eu-land, .eu-griff');
    const ring = el && svg.querySelector(`.eu-kreis[data-land="${el.dataset.land}"]`);
    if (ring) { e.stopImmediatePropagation(); if (!box.classList.contains('vorher')) ring.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  const q = question(root, api, P('eu_hoch_frage'), { ready: steigen() });
  // Im Aufstieg wiederholt Koko die Ansage, nicht schon die Frage.
  api.koko.asks(() => (oben ? q.say() : api.koko.say(P('eu_hoch_intro'))));
  choices(svg, api, q, {
    right: 'CHE', keyAttr: 'land',
    ignore: el => !el.closest('.eu-kreis'),
    name: k => P('eu_land_' + k),
    hint: { say: P('eu_hoch_tipp'), show: () => hervor(svg, ['FRA', 'AUT']) },
    correctSay: P('eu_hoch_da'),
    onRight: () => { hervor(svg, []); box.classList.add('rot'); },
  });
}

/* ---------- 2–3 · Länder-Puzzle ---------- */

function mountPuzzle(root, t, api) {
  root.innerHTML = `<div class="eu-box eu-puzzle"><div class="panel geo-mapbox">${europaSvg({ luecken: t.luecken, rot: true })}${hoerBtn()}</div>
    <div class="eu-ablage panel"><div class="eu-teil">${teilSvg(t.k)}</div></div></div>`;
  const svg = root.querySelector('.eu-karte'), teil = root.querySelector('.eu-teil'), ablage = root.querySelector('.eu-ablage');
  const lueckeVon = k => svg.querySelector(`.eu-luecke[data-land="${k}"]`);
  // Das Teil ist genau so gross wie auf der Karte: Es passt wirklich hinein.
  const [l, o, r, u] = LAENDER[t.k].box;
  const mass = () => { const s = svg.getBoundingClientRect().width / 800; teil.style.width = (r - l + 12) * s + 'px'; teil.style.height = (u - o + 12) * s + 'px'; };
  mass();
  const ro = new ResizeObserver(() => { if (teil.isConnected) mass(); else ro.disconnect(); });
  ro.observe(svg);
  const q = question(root, api, P('eu_teil_' + t.k));
  choices(svg, api, q, {
    right: t.k, keyAttr: 'land',
    ignore: el => !el.closest('.eu-luecke'),
    // Eine falsche Lücke schliesst sich mit ihrem eigenen Land; nach zwei Fehlern sind noch zwei Plätze übrig.
    name: k => P('eu_hier_' + k),
    hint: { say: P('eu_puzzle_tipp'), show: () => {} },
    correctSay: P('eu_land_' + t.k),
    onRight: async el => {
      ablage.classList.add('leer');
      svg.querySelector('.eu-gelegt').insertAdjacentHTML('beforeend', teilSvg(t.k).match(/<path.*?\/>/)[0]);
      sfx('pop');
      await wait(200);
      return el;
    },
  });
  // Kleine Formen schweben über dem Finger, sonst sieht das Kind nicht, was es ablegt.
  const hoch = () => (teil.offsetHeight < 110 ? 44 : 0);
  draggable(ablage, '.eu-teil', {
    ghost: () => { ablage.classList.add('unterwegs'); return `<div style="width:${teil.offsetWidth}px;height:${teil.offsetHeight}px;transform:translateY(${-hoch()}px)">${teil.innerHTML}</div>`; },
    stop: () => ablage.classList.remove('unterwegs'),
    can: () => !q.over,
    tap: el => { sfx('pop'); shake(el); },
    drop: async (el, under, e) => {
      const x = e.clientX, y = e.clientY - hoch(), m = svg.getBoundingClientRect(), s = m.width / 800;
      const weit = k => { const [a, b, c, d] = LAENDER[k].box; return Math.hypot(x - m.left - ((a + c) / 2) * s, y - m.top - ((b + d) / 2) * s); };
      const offen = t.luecken.filter(k => !lueckeVon(k).classList.contains('no'));
      // Fast richtig ist richtig. Sonst gilt die Lücke unter der Mitte der Form.
      const da = document.elementFromPoint(x, y), dort = da && da.closest('.eu-luecke');
      const k = weit(t.k) <= 45 ? t.k : dort ? dort.dataset.land : offen.find(o2 => weit(o2) <= 45);
      if (!k) return;
      // Kurz nach einem Fehler ist noch gesperrt: Das abgelegte Teil wird danach gewertet.
      // Während der Ansage gilt es nur einmal: Ein falscher Platz zählt dann noch nicht.
      for (let i = 0; i < (q.open ? 14 : 1) && !q.over && api.alive() && !lueckeVon(k).classList.contains('no'); i++) { lueckeVon(k).dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(180); }
    },
  });
}

/* ---------- 4 · Unsere Nachbarn ---------- */

function mountNachbarn(root, t, api) {
  root.innerHTML = `<div class="eu-box eu-frei"><div class="panel geo-mapbox">${europaSvg({ rot: true })}${hoerBtn()}</div></div>`;
  const svg = root.querySelector('.eu-karte');
  const q = question(root, api, P('eu_nachbarn_intro'), { spoken: true });
  const recht = nachbarn('CHE'), offen = new Set(recht);
  let mistakes = 0, busy = false;
  svg.addEventListener('click', async e => {
    const k = landVon(e);
    if (!k || k === 'CHE' || q.over || busy) return;
    const el = landEl(svg, k);
    if (el.classList.contains('hell') || el.classList.contains('blass')) return;
    // Erst wenn die Frage gestellt ist, gilt ein Tipp – sonst liesse sich während der Ansage alles durchprobieren.
    if (!q.open) { sfx('tap'); shake(el); return; }
    if (!recht.includes(k)) {
      mistakes++;
      el.classList.add('blass');
      busy = true;
      if (mistakes === 2) hervor(svg, ['CHE']);
      if (mistakes >= 3) hervor(svg, [...offen]);
      await breathe(api.wrong({ target: el, say: P(mistakes === 2 ? 'eu_nachbarn_tipp' : mistakes >= 3 ? 'eu_nachbarn_hilfe' : 'eu_nachbarn_nein') }));
      busy = false;
      return;
    }
    offen.delete(k);
    el.classList.add('hell');
    svg.querySelector('.eu-hell').insertAdjacentHTML('beforeend', `<g data-m="${ORT[k].join(' ')}">${umriss(k, 'gut')}</g>`);
    markOk(svg.querySelector('.eu-hell').lastElementChild);
    if (mistakes >= 3) hervor(svg, [...offen]);
    if (offen.size) { sfx('pop'); api.koko.say(P('eu_land_' + k)); return; }
    q.over = true;
    hervor(svg, []);
    svg.querySelector('.eu-kreise').insertAdjacentHTML('beforeend', lupeSvg());
    await api.correct({ target: el, say: P('eu_nachbarn_da') });
    await wait(600);
    api.done(mistakes <= 1);
  });
}

/* ---------- 5–7 · Von Land zu Land ---------- */

const heftHtml = heft => `<div class="eu-heft panel">${Array.from({ length: 10 }, (_, i) => `<span class="eu-feld${heft[i] ? ' voll' : ''}">${heft[i] ? stempelSvg(heft[i]) : ''}</span>`).join('')}</div>`;
/** Stempel ins Heft drücken (jedes Land nur einmal). */
function stempeln(root, heft, k) {
  let i = heft.indexOf(k);
  if (i < 0) { i = heft.length; heft.push(k); }
  const f = root.querySelectorAll('.eu-feld')[i];
  if (!f) return null;
  f.innerHTML = stempelSvg(k);
  f.classList.remove('voll');
  void f.offsetWidth;
  f.classList.add('voll');
  return f;
}

function mountReise(root, t, api) {
  if (t.nurWahl) return api.ready.then(() => mountWahl(root, t, api, true));   // Einstieg für Bilder und Tests
  const n = fluege('CHE', t.ziel);
  root.innerHTML = `<div class="eu-box eu-reise eu-frei"><div class="panel geo-mapbox">${europaSvg({ rot: true, ziel: t.ziel, ballonAuf: 'CHE' })}${hoerBtn()}</div>${heftHtml(t.heft)}</div>`;
  const svg = root.querySelector('.eu-karte'), ball = svg.querySelector('.eu-ballon');
  const q = question(root, api, P('eu_ziel_' + t.ziel));
  let cur = 'CHE', flug = 0, daneben = 0, busy = false;
  // Der Ballon lässt sich auch ziehen: Loslassen über einem Land gilt wie ein Tipp darauf.
  draggable(svg, '.eu-ballon', {
    ghost: () => `<svg class="balloon-zug" viewBox="-30 -72 60 76" style="overflow:visible"><g stroke="#3b2a20" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${ball.querySelector('.eu-ballon-bild').innerHTML}</g></svg>`,
    can: () => !busy && !q.over,
    // Ein Tipp auf den Ballon gilt dem Land darunter.
    tap: (el, e) => { const l = document.elementsFromPoint(e.clientX, e.clientY).find(x => !x.closest('.eu-ballon') && x.closest('[data-land]')); if (l) l.closest('[data-land]').dispatchEvent(new MouseEvent('click', { bubbles: true })); },
    drop: (el, under) => { const l = under.closest('[data-land]'); if (l) l.dispatchEvent(new MouseEvent('click', { bubbles: true })); },
  });
  const besser = () => nachbarn(cur).filter(k => fluege(k, t.ziel) < fluege(cur, t.ziel));
  svg.addEventListener('click', async e => {
    const k = landVon(e);
    if (!k || busy || q.over) return;
    if (!q.open || k === cur) { sfx('tap'); shake(k === t.ziel ? svg.querySelector('.eu-ziel circle') : landEl(svg, k)); return; }
    busy = true;
    if (!nachbarn(cur).includes(k)) {
      // Zu weit weg: Der Ballon hüpft nur. Hilfe: zuerst alle Nachbarländer, dann das Land, das näher zum Ziel führt.
      daneben++;
      ball.classList.remove('hopst'); void ball.getBoundingClientRect(); ball.classList.add('hopst');
      if (daneben >= 2) hervor(svg, daneben === 2 ? nachbarn(cur) : besser());
      await breathe(api.wrong({ target: null, say: P(daneben === 1 ? 'eu_zu_weit' : daneben === 2 ? 'eu_neben_tipp' : 'eu_leuchtet') }));
      busy = false;
      return;
    }
    flug++;
    hervor(svg, []);
    stopSpeech();
    sfx('whoosh');
    const [x, y] = ballonOrt(cur);
    ball.style.transform = ballonBei(k);
    await wait(900);
    if (!api.alive()) return;
    cur = k;
    svg.querySelector('.eu-spur').insertAdjacentHTML('beforeend', `<path d="M${x} ${y} L${ballonOrt(k).join(' ')}" fill="none" stroke="#f0553f" stroke-width="5" stroke-dasharray="2 11"/>`);
    if (k !== 'CHE') { landEl(svg, k).classList.add('hell'); svg.querySelector('.eu-hell').insertAdjacentHTML('beforeend', umriss(k, 'besucht')); }
    const feld = stempeln(root, t.heft, k);
    sfx('pop');
    if (k === t.ziel) q.over = true;
    // Das Land grüsst in seiner Sprache. Danach darf das Kind weiter, auch wenn Koko das Land noch beim Namen nennt.
    await gruss(k, api);
    if (!api.alive()) return;
    if (k === t.ziel) {
      await withTimeout(api.koko.say(P('eu_land_' + k)), 4000);
      if (!api.alive()) return;
      await api.correct({ target: feld || ball, say: P('eu_reise_da') });
      // Ein Umweg und ein zu weiter Tipp sind frei.
      const gut = flug <= n + 1 && daneben <= 1;
      return t.danachWahl ? mountWahl(root, t, api, gut) : api.done(gut);
    }
    busy = false;
    const verirrt = flug > n;
    if (verirrt) hervor(svg, besser());
    await api.koko.say(P('eu_land_' + k));
    if (verirrt && !busy && cur === k && api.alive()) api.koko.say(P('eu_leuchtet'));
  });
}

/* ---------- Danach, ohne Wertung · Wähl selbst ---------- */

/**
 * So viele Reisen, wie das Kind mag. Nur die Flaggen starten einen Flug; ein Tipp auf die Karte nennt das Land.
 * Die sieben Aufgaben sind hier schon gelöst: Auch der Zurück-Pfeil führt darum zu den Sternen, nicht aus der Runde.
 */
function mountWahl(root, t, api, gut) {
  if (!api.alive()) return;
  root.innerHTML = `<div class="eu-box eu-wahl"><div class="panel geo-mapbox">${europaSvg({ rot: true, ballonAuf: 'CHE' })}${hoerBtn()}</div>
    <div class="eu-flaggen">${WAHL.map(k => `<button class="eu-flagge${t.heft.includes(k) ? ' war' : ''}" data-wahl="${k}" aria-label="${LANDNAME[k]}">${flaggeSvg(k)}</button>`).join('')}
      <button class="eu-flagge eu-welt" data-wahl="WELT" aria-label="Irgendwohin">${weltSvg()}</button><button class="eu-flagge eu-fertig" aria-label="Fertig">${ICON.check}</button></div></div>`;
  const svg = root.querySelector('.eu-karte'), ball = svg.querySelector('.eu-ballon'), mapbox = root.querySelector('.geo-mapbox'), fertig = root.querySelector('.eu-fertig');
  let busy = false, reisen = 0, geladen = false;
  const q = question(root, api, null, { ready: wait(350), say: async () => { await api.koko.say(P('eu_wahl_intro')); geladen = true; } });
  const ende = () => { document.removeEventListener('click', zurueck, true); api.done(gut); };
  function zurueck(e) {
    if (!root.isConnected || !api.alive()) return document.removeEventListener('click', zurueck, true);
    if (!e.target.closest('.round-top .back')) return undefined;
    e.stopImmediatePropagation();
    sfx('tap');
    stopSpeech();
    if (!q.over) { q.over = true; ende(); }
    return undefined;
  }
  document.addEventListener('click', zurueck, true);
  const flieg = k => { sfx('whoosh'); ball.classList.add('lang'); ball.style.transform = ballonBei(k); };
  svg.addEventListener('click', e => {
    const l = e.target.closest('[data-land]');
    // Erst nach der Einladung: Wer von der letzten Reise her weitertippt, soll sie nicht verpassen.
    if (l && LANDNAME[l.dataset.land] && geladen && !busy && !q.over) api.koko.say(P('eu_land_' + l.dataset.land));
  });
  root.querySelector('.eu-flaggen').addEventListener('click', async e => {
    const btn = e.target.closest('.eu-flagge');
    if (!btn || busy || q.over) return;
    if (btn === fertig) {
      q.over = true;
      root.querySelectorAll('.eu-gross').forEach(g => g.remove());
      stopSpeech();
      flieg('CHE');
      await wait(1000);
      if (!api.alive()) return;
      await api.correct({ target: ball, say: P('eu_wahl_da') });
      return ende();
    }
    const k = btn.dataset.wahl, welt = k === 'WELT', fern = !(k in LAENDER);
    busy = true;
    q.open = true;
    root.querySelectorAll('.eu-gross').forEach(g => g.remove());
    svg.querySelectorAll('.eu-land.hell').forEach(l => l.classList.remove('hell'));
    svg.querySelector('.eu-hell').innerHTML = '';
    stopSpeech();
    flieg(k);
    await Promise.all([wait(1700), fern && !welt && withTimeout(api.koko.say(P('eu_weit')), 5000)]);
    if (!api.alive() || q.over) return;
    if (!fern) { landEl(svg, k).classList.add('hell'); svg.querySelector('.eu-hell').innerHTML = umriss(k, 'besucht'); }
    // Alle Länder stellen sich gleich vor: gross mit ihrer Flagge.
    mapbox.insertAdjacentHTML('beforeend', `<div class="eu-gross panel${ORT[k][0] > 400 ? ' links' : ''}">${welt ? weltSvg() : flaggeSvg(k)}</div>`);
    sfx('pop');
    btn.classList.add('war');
    if (welt) {
      await withTimeout(api.koko.say(P('eu_welt')), 7000);
      await wait(2500);   // Zeit, um laut Hallo zu sagen
    } else {
      await gruss(k, api);
      if (api.alive()) await withTimeout(api.koko.say(P('eu_land_' + k)), 4000);
    }
    if (!api.alive() || q.over) return;
    busy = false;
    fertig.classList.add('ruft');   // erst nach der ersten Reise zu sehen
    if (++reisen === 1) api.koko.say(P('eu_noch_eine'));
  });
}

/** Nur im Entwurf: die Sprachausgabe des Geräts, je Sprache mit eigener Stimme. In der App sind es fertige Clips. */
async function gruss(k, api) {
  const list = GRUSS[k];
  api.koko.show(list.map(g => g[0]).join(' '));
  if (!('speechSynthesis' in window)) return wait(900);
  for (const [text, lang] of list) {
    if (!api.alive()) return undefined;
    await Promise.race([wait(2600), new Promise(done => {
      const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang));
      u.lang = v ? v.lang : lang;
      if (v) u.voice = v;
      u.rate = 0.9;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
    })]);
  }
  return undefined;
}
