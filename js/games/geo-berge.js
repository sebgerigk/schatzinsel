// Balloninsel, Gebiet Berge – die Schweiz von oben:
//   landschaft – Berg, See und Fluss: tour – drei oder vier Dinge der Reihe nach antippen; frage – Nähe, Ferne, Flussseite, Quelle
//   schweiz    – Die Schweiz von oben: hohe Berge, grosse Seen, bekannte Orte, unser Wohnort
//   (die Ballonfahrt mischt Aufgaben aller Stationen, siehe geo.js; ihr Schluss ist ein Flug hier)
import { P } from '../engine/content.js';
import { shuffle, shake, wait, withTimeout } from '../engine/util.js';
import { sfx } from '../engine/audio.js';
import { settings } from '../engine/storage.js';
import { choices, question, breathe, markOk, hoerBtn } from './geo-ui.js';
import { schweizSvg, bildChSvg, chIcon } from '../art/berge.js';
import { talBildSvg, talObenSvg, talZeichenSvg } from '../art/taeler.js';
import { tal, TAL_DINGE, TAL_ANZAHL, TAL_FRAGEN, GENANNT } from '../content/taeler.js';
import { ORTE, SEEN, WOHNORTE } from '../content/schweiz.js';

export const BERGE_INTRO = { landschaft: 'geo_landschaft_intro', 'landschaft-frage': 'geo_landschaft_frage_intro', schweiz: 'geo_schweiz_intro' };

const NAME = { berg: 'Berg', wald: 'Wald', see: 'See', fluss: 'Fluss', dorf: 'Dorf', bruecke: 'Brücke' };

/* ---------- 9 · Berg, See und Fluss ---------- */

/** Für jede Aufgabe ein anderes Tal als das vorige, zufällig gespiegelt. */
export function taeler(n) {
  const order = shuffle(Array.from({ length: TAL_ANZAHL }, (_, i) => i));
  return Array.from({ length: n }, (_, i) => ({ nr: order[i % order.length], flip: Math.random() < 0.5 }));
}

export function makeLandschaft() {
  const t = taeler(8);
  const tour = (n, view, i) => ({ kind: 'landschaft', view, folge: shuffle(TAL_DINGE).slice(0, n), tal: t[i] });
  // 1–3: eine Reihenfolge merken (drei, vier, vier Dinge) · 4–8: Fragen, auf die nur die Karte antwortet
  const gefragt = new Set();
  const frage = (art, view, i) => {
    const liste = shuffle(TAL_FRAGEN[t[i].nr][art]), f = liste.find(([k]) => !gefragt.has(k)) || liste[0];
    gefragt.add(f[0]);
    return { kind: 'landschaft-frage', view, frage: f[0], k: f[1], sagen: f[2] || `geo_antwort_${f[0].split('_')[0]}_${f[1]}`, tal: t[i] };
  };
  return [tour(3, 'oben', 0), tour(4, 'zeichen', 1), tour(4, 'zeichen', 2),
    frage('nah', 'oben', 3), frage('weit', 'zeichen', 4), frage('fluss', 'oben', 5), frage('nah', 'zeichen', 6), frage('fluss', 'zeichen', 7)];
}

const VIEWS = { oben: talObenSvg, zeichen: talZeichenSvg };

function mountLandschaft(root, t, api) {
  const land = tal(t.tal.nr, t.tal.flip);
  // Von oben sieht man das Bild klein daneben; bei den Kartenzeichen erst als Hilfe.
  root.innerHTML = `<div class="geo-tal-box mit-bild">
    <div class="panel geo-inset${t.view === 'zeichen' ? ' zu' : ''}">${talBildSvg(land)}</div>
    <div class="panel geo-mapbox">${VIEWS[t.view](land)}${hoerBtn()}</div>
  </div>`;
  const map = root.querySelector('.geo-mapbox > svg'), inset = root.querySelector('.geo-inset');
  const leuchte = ks => { inset.classList.remove('zu'); ks.forEach(k => root.querySelectorAll(`.geo-tal[data-k="${k}"]`).forEach(e => e.classList.add('geo-hint'))); };
  if (t.folge) return mountTour(t, api, root, map, leuchte);
  const q = question(root, api, P('geo_frage_' + t.frage)), bezug = t.frage === 'quelle' ? 'fluss' : t.frage.split('_')[1];
  return choices(map, api, q, {
    right: t.k,
    // Es zählen nur die Dinge, die Koko genannt hat. Bei allem anderen sagt er, was es ist.
    ignore: el => {
      const th = el.closest('.geo-tal');
      if (!th) return true;
      if (GENANNT[t.frage].includes(th.dataset.k)) return false;
      if (q.open) api.koko.say(P(th.dataset.k === bezug && t.frage !== 'quelle' ? 'geo_frage_bezug' : 'geo_ist_' + th.dataset.k));
      return true;
    },
    name: () => P(t.frage === 'quelle' ? 'geo_frage_nein_quelle' : t.frage.startsWith('seite') ? 'geo_frage_nein_seite' : 'geo_frage_nein_abstand'),
    // Hilfe: Das, wovon die Frage ausgeht, wird blau – orange hiesse „hier tippen“.
    hint: { say: P('geo_frage_tipp_' + t.frage.split('_')[0]), show: () => { inset.classList.remove('zu'); root.querySelectorAll(`.geo-tal[data-k="${bezug}"]`).forEach(e => e.classList.add('geo-bezug')); } },
    correctSay: P(t.sagen),
  });
}

/** „Zuerst zum Wald, dann zum See, dann zur Brücke“: merken und der Reihe nach antippen. Ein Fehltipp ist frei. */
function mountTour(t, api, root, map, leuchte) {
  let at = 0, mistakes = 0, busy = false, run = 0;
  const q = question(root, api, null, { say: async () => {
    const my = ++run, saetze = t.folge.slice(at).map((k, i) => P((i + at ? 'geo_tour_dann_' : 'geo_tour_zuerst_') + k));
    for (const x of saetze) { if (my !== run || !api.alive()) return; await api.koko.say(x); }
    gehoert = true;
    api.koko.show(P('geo_tour_los'));   // Die Reihenfolge steht nicht mehr da: Sie ist zum Merken.
  } });
  let gehoert = false;   // erst wenn Koko alles einmal gesagt hat, zählt ein Tipp
  map.addEventListener('click', async e => {
    let th = e.target.closest('.geo-tal');
    if (!th || q.over || busy) return;
    if (!gehoert) { sfx('tap'); shake(th); return; }
    const soll = t.folge[at];
    // Die Brücke liegt mitten auf dem Fluss: Wer den Fluss sucht und sie trifft, hat nicht falsch gedacht.
    if (soll === 'fluss' && th.dataset.k === 'bruecke') th = map.querySelector('.geo-tal[data-k="fluss"]');
    if (th.dataset.k === soll) {
      run++;
      at++;
      root.querySelectorAll('.geo-hint').forEach(x => x.classList.remove('geo-hint'));
      markOk(th);
      if (at < t.folge.length) { sfx('pop'); return; }
      q.over = true;
      await api.correct({ target: th, say: P('geo_tour_da') });
      api.done(mistakes <= 1);
      return;
    }
    mistakes++;
    run++;
    busy = true;
    await breathe(api.wrong({ target: th, say: P(t.folge.slice(at).includes(th.dataset.k) ? 'geo_tour_spaeter' : 'geo_tour_nein') }));
    busy = false;
    if (!api.alive()) return;
    if (mistakes >= 3) leuchte([soll]);
    if (mistakes >= 2) q.say();   // der Rest der Reihe noch einmal
  });
}

/* ---------- 11 · Die Schweiz von oben ---------- */

// Tippkreise: Landschaften, Seen (Mitte aus den Kartendaten) und Orte
const SPOT = {
  berg1: [230, 400], berg2: [300, 330], berg3: [410, 340], berg4: [540, 280], berg5: [640, 285],   // andere hohe Berge
  alpen: [385, 328], huegel: [192, 182], flach: [335, 178],
  ...Object.fromEntries(Object.entries(SEEN).map(([k, s]) => [k, s.c])),
  ...ORTE,
};
const spot = k => ({ k, x: SPOT[k][0], y: SPOT[k][1] });

/** Unser Wohnort aus dem Elternbereich – sonst Bern. */
function home() {
  const id = settings().wohnort;
  const w = WOHNORTE.find(o => o.id === id);
  return w ? { k: w.id, own: true } : { k: 'bern', own: false };
}

// Bekannte Orte: Frage → Ort auf der Karte und sein Bild
const ZIELE = {
  gipfeli: ['genfersee', 'gipfeli'], bodensee: ['bodensee', 'segel'], matterhorn: ['matterhorn', 'matterhorn'],
  rheinfall: ['rheinfall', 'rheinfall'], tessin: ['lugano', 'palme'],
};
const abstand = (a, b) => Math.hypot(SPOT[a][0] - SPOT[b][0], SPOT[a][1] - SPOT[b][1]);

// Zur Wahl steht immer Ähnliches: beim Berg andere Berge, beim See andere Seen. Sonst genügte das Bild neben der Karte.
const AEHNLICH = {
  matterhorn: ['berg1', 'berg2', 'berg3', 'berg4', 'berg5'],
  gipfeli: ['bodensee', 'neuenburgersee', 'vierwaldstaettersee', 'langensee'], bodensee: ['genfersee', 'neuenburgersee', 'vierwaldstaettersee', 'langensee'],
  rheinfall: ['basel', 'stgallen', 'bern', 'genf', 'chur'], tessin: ['sion', 'stmoritz', 'altdorf', 'genf', 'chur'],
};
/** Eine Frage nach einem bekannten Ort. */
export function schweizFrage(frage, extra = {}) {
  const [right, bild] = ZIELE[frage];
  const spots = [right];
  for (const k of shuffle(AEHNLICH[frage])) if (spots.length < 6 && spots.every(s => abstand(s, k) > 84)) spots.push(k);
  return { kind: 'schweiz', frage, right, spots: shuffle(spots), bild, ...extra };
}

export function makeSchweiz() {
  const h = home();
  // Fünf andere Städte, alle gut auseinander, eine davon nicht weit weg
  const staedte = () => { const out = []; for (const k of shuffle(['basel', 'genf', 'lugano', 'chur', 'stgallen', 'bern', 'zuerich', 'luzern', 'sion'])) if (k !== h.k && out.length < 5 && abstand(k, h.k) > 104 && out.every(o => abstand(o, k) > 104)) out.push(k); return out; };
  const task = (frage, right, others, bild = null, extra = {}) => ({ kind: 'schweiz', frage, right, spots: shuffle([right, ...others]), bild, ...extra });
  // Erst zeigen, dann fragen: Ein Rundflug führt zu drei Orten, nach denen Koko danach in anderer Reihenfolge fragt.
  const order = shuffle(Object.keys(ZIELE));
  const block = (list, extra) => shuffle(list).map((f, i) => schweizFrage(f, i ? {} : { rundflug: list, ...extra }));
  return [
    ...block(order.slice(0, 3), { intro: 'geo_ch_rundflug' }),
    // Beim Wohnort: Erst zeigt ein Häuschen, wo wir wohnen; ganz am Schluss muss das Kind es ohne Häuschen wiederfinden.
    task(h.own ? 'zuhause' : 'bern', h.k, staedte(), h.own ? 'haus' : 'bundeshaus', { zeigen: true }),
    task('berge', 'alpen', ['huegel', 'flach', 'genfersee']),
    ...block(order.slice(3)),
    task(h.own ? 'zuhause_wo' : 'bern_wo', h.k, staedte(), null, { home: h.k }),
  ];
}

/** Der Schluss der Ballonfahrt: vom Genfersee zum Bodensee fliegen. */
export function makeFlug() {
  return { kind: 'schweiz', frage: 'flug', right: 'bodensee', spots: shuffle(['bodensee', 'neuenburgersee', 'langensee', 'vierwaldstaettersee']), flug: true, intro: 'geo_flug_intro' };
}

function mountSchweiz(root, t, api) {
  const icon = t.zeigen ? [{ k: t.bild, x: SPOT[t.right][0], y: SPOT[t.right][1] }] : [];
  const start = t.flug ? SPOT.genfersee : t.rundflug ? [400, 300] : null;
  const side = t.bild && !t.zeigen;
  root.innerHTML = `<div class="geo-ch-box${side ? ' mit-bild' : ''}${t.rundflug ? ' vorher' : ''}">
    <div class="panel geo-mapbox">${schweizSvg({ spots: t.spots.map(spot), icons: icon, balloon: start })}${hoerBtn()}</div>
    ${side ? `<div class="panel geo-ch-bild">${bildChSvg(t.bild)}</div>` : ''}
  </div>`;
  const box = root.querySelector('.geo-ch-box');
  const map = root.querySelector('.geo-mapbox > svg');
  const wohnen = t.home || t.zeigen;
  // Lugano steht bei den Fragen für das ganze Tessin, beim Wohnort für die Stadt.
  const zeig = k => P({ genfersee: 'geo_ch_zeig_genfersee', lugano: 'geo_ch_zeig_tessin' }[k] || 'geo_ch_' + k);
  const nameOf = k => (/^berg\d/.test(k) ? P('geo_ch_anderer_berg') : k === 'lugano' && !wohnen ? zeig(k) : P('geo_ch_' + k) || P('geo_ort_' + k));
  const fly = (k, neben = 0) => { map.querySelector('.geo-ch-balloon').style.transform = `translate(${SPOT[k][0] + neben}px, ${SPOT[k][1]}px)`; };

  /** Rundflug: Der Ballon besucht die Orte, das Bild erscheint, Koko sagt, was es ist. Danach verschwinden die Bilder wieder. */
  async function rundflug() {
    await api.ready;
    if (!t.intro && api.alive()) await api.koko.say(P('geo_ch_weiter'));
    for (const [k, bild] of t.rundflug.map(f => ZIELE[f])) {
      if (!api.alive()) return;
      fly(k, SPOT[k][0] > 400 ? -78 : 78);   // neben dem Ort halten, sonst verdeckt der Ballon das Bild
      await wait(1500);
      if (!api.alive()) return;
      map.querySelector('.geo-ch-balloon').insertAdjacentHTML('beforebegin', chIcon(bild, SPOT[k][0], SPOT[k][1] + (SEEN[k] ? 84 : 0), 92));   // bei Seen darunter: Der See selbst soll zu sehen sein
      sfx('pop');
      await Promise.all([withTimeout(api.koko.say(zeig(k)), 6000), wait(1500)]);
    }
    if (!api.alive()) return;
    map.querySelectorAll('.geo-ch-icon, .geo-ch-balloon').forEach(e => e.remove());
    box.classList.remove('vorher');
    if (t.intro) await api.koko.say(P('geo_ch_jetzt_du'));
  }
  const q = question(root, api, P('geo_ch_frage_' + t.frage), t.rundflug ? { ready: rundflug() } : {});
  choices(map, api, q, {
    right: t.right,
    ignore: el => !el.closest('.geo-ch-spot'),
    name: nameOf,
    hint: {
      say: P('geo_ch_tipp_' + t.frage),
      show: () => {
        const s = map.querySelector(`.geo-ch-spot[data-k="${t.right}"]`);
        s.classList.add('geo-hint');
        // Beim Wohnort erscheint das Häuschen noch einmal; sonst bleiben zwei Kreise übrig, und Koko sagt, wo man schauen soll.
        if (t.home) { s.insertAdjacentHTML('beforeend', chIcon(settings().wohnort ? 'haus' : 'bundeshaus', ...SPOT[t.right], 60)); return; }
        shuffle([...map.querySelectorAll('.geo-ch-spot:not(.no):not(.geo-hint)')]).forEach((x, i) => x.classList.add(i ? 'no' : 'geo-hint'));
      },
    },
    correctSay: t.flug ? P('geo_flug_da') : wohnen && settings().wohnort ? P('geo_zuhause') : nameOf(t.right),
    onRight: () => {
      if (!t.flug) return null;
      sfx('whoosh');
      fly(t.right);
      return wait(2300);   // erst landen, dann loben
    },
  });
}

export function makeBerge(kind) {
  if (kind === 'landschaft') return makeLandschaft();
  return makeSchweiz();
}

export function mountBerge(root, t, api) {
  if (t.kind.startsWith('landschaft')) return mountLandschaft(root, t, api);
  return mountSchweiz(root, t, api);
}

export function bergeLabel(t) {
  if (t.folge) return `Reihenfolge auf der Karte: ${t.folge.map(k => NAME[k]).join(', ')}`;
  if (t.kind === 'landschaft-frage') { const [art, x] = t.frage.split('_'); return { nah: `Was ist am nächsten: ${NAME[x]}`, weit: `Was ist am weitesten weg: ${NAME[x]}`, seite: `Gleiche Flussseite: ${NAME[x]}`, quelle: 'Wo fängt der Fluss an?' }[art]; }
  const w = WOHNORTE.find(o => o.id === t.right);
  return { berge: 'Hohe Berge finden', gipfeli: 'Genfersee finden', bodensee: 'Bodensee finden', matterhorn: 'Matterhorn finden',
    rheinfall: 'Rheinfall finden', tessin: 'Tessin finden', flug: 'Flug zum Bodensee' }[t.frage] || `Wohnort finden (${w ? w.name : 'Bern'})`;
}

