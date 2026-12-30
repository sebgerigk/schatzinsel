// Balloninsel, Gebiet Berge – die Schweiz von oben:
//   landschaft – Berg, See und Fluss: im Bild (1–3), von oben (4–6), nur mit Kartenzeichen (7–8)
//   schweiz    – Die Schweiz von oben: hohe Berge, grosse Seen, bekannte Orte, unser Wohnort
//   (die Ballonfahrt mischt Aufgaben aller Stationen, siehe geo.js; ihr Schluss ist ein Flug hier)
import { P } from '../engine/content.js';
import { shuffle, wait, withTimeout } from '../engine/util.js';
import { sfx } from '../engine/audio.js';
import { settings } from '../engine/storage.js';
import { choices, question, hoerBtn } from './geo-ui.js';
import { schweizSvg, bildChSvg, chIcon } from '../art/berge.js';
import { talBildSvg, talObenSvg, talZeichenSvg } from '../art/taeler.js';
import { tal, TAL_DINGE, TAL_ANZAHL } from '../content/taeler.js';
import { ORTE, SEEN, WOHNORTE } from '../content/schweiz.js';

export const BERGE_INTRO = { landschaft: 'geo_landschaft_intro', schweiz: 'geo_schweiz_intro' };

const NAME = { berg: 'Berg', wald: 'Wald', see: 'See', fluss: 'Fluss', dorf: 'Dorf', bruecke: 'Brücke' };

/* ---------- 9 · Berg, See und Fluss ---------- */

/** Für jede Aufgabe ein anderes Tal als das vorige, zufällig gespiegelt. */
export function taeler(n) {
  const order = shuffle(Array.from({ length: TAL_ANZAHL }, (_, i) => i));
  return Array.from({ length: n }, (_, i) => ({ nr: order[i % order.length], flip: Math.random() < 0.5 }));
}

export function makeLandschaft() {
  const t = taeler(8);
  const three = () => shuffle(TAL_DINGE).slice(0, 3);
  return [...three().map(k => ['bild', k]), ...three().map(k => ['oben', k]), ...three().slice(0, 2).map(k => ['zeichen', k])]
    .map(([view, k], i) => ({ kind: 'landschaft', view, k, tal: t[i] }));
}

const VIEWS = { bild: talBildSvg, oben: talObenSvg, zeichen: talZeichenSvg };

function mountLandschaft(root, t, api) {
  const land = tal(t.tal.nr, t.tal.flip);
  // Von oben sieht man das Bild klein daneben; bei den Kartenzeichen erst als Hilfe.
  const inset = t.view !== 'bild';
  root.innerHTML = `<div class="geo-tal-box${inset ? ' mit-bild' : ''}">
    ${inset ? `<div class="panel geo-inset${t.view === 'zeichen' ? ' zu' : ''}">${talBildSvg(land)}</div>` : ''}
    <div class="panel geo-mapbox">${VIEWS[t.view](land)}${hoerBtn()}</div>
  </div>`;
  const map = root.querySelector('.geo-mapbox > svg');
  const q = question(root, api, P('geo_landschaft_tippe_' + t.k));
  choices(map, api, q, {
    right: t.k,
    ignore: el => {
      const th = el.closest('.geo-tal');
      if (!th) return true;
      // Die Brücke liegt mitten auf dem Fluss: Wer den Fluss sucht und sie trifft, hat nicht falsch gedacht.
      if (t.k !== 'fluss' || th.dataset.k !== 'bruecke') return false;
      if (q.open) api.koko.say(P('geo_ist_bruecke'));
      return true;
    },
    name: k => P('geo_ist_' + k),
    hint: {
      say: P('geo_zeichen_tipp_' + t.k),
      show: () => {
        const box = root.querySelector('.geo-inset');
        if (box) box.classList.remove('zu');
        (box || map).querySelector(`.geo-tal[data-k="${t.k}"]`).classList.add('geo-hint');
      },
    },
    correctSay: P('geo_ist_' + t.k),
  });
}

/* ---------- 11 · Die Schweiz von oben ---------- */

// Tippkreise: Landschaften, Seen (Mitte aus den Kartendaten) und Orte
const SPOT = {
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

/** Eine Frage nach einem bekannten Ort. Zur Wahl stehen andere bekannte Orte und eine Stadt, alle gut auseinander. */
export function schweizFrage(frage, extra = {}) {
  const [right, bild] = ZIELE[frage];
  const spots = [right];
  const known = shuffle(Object.values(ZIELE).map(z => z[0]).filter(k => k !== right)).slice(0, 2);
  for (const k of [...known, ...shuffle(['basel', 'bern', 'zuerich', 'luzern'])]) {
    if (spots.length < 4 && spots.every(s => abstand(s, k) > 110)) spots.push(k);
  }
  return { kind: 'schweiz', frage, right, spots: shuffle(spots), bild, ...extra };
}

export function makeSchweiz() {
  const h = home();
  const far = ['basel', 'genf', 'lugano', 'chur', 'stgallen', 'bern', 'zuerich', 'luzern', 'sion'].filter(k => k !== h.k && abstand(k, h.k) > 150);
  const task = (frage, right, others, bild = null, extra = {}) => ({ kind: 'schweiz', frage, right, spots: shuffle([right, ...others]), bild, ...extra });
  // Erst zeigen, dann fragen: Ein Rundflug führt zu drei Orten, nach denen Koko danach in anderer Reihenfolge fragt.
  const order = shuffle(Object.keys(ZIELE));
  const block = (list, extra) => shuffle(list).map((f, i) => schweizFrage(f, i ? {} : { rundflug: list, ...extra }));
  return [
    ...block(order.slice(0, 3), { intro: 'geo_ch_rundflug' }),
    task('berge', 'alpen', ['huegel', 'flach', 'genfersee']),
    ...block(order.slice(3)),
    // Auch beim Wohnort: Erst zeigt ein Häuschen, wo wir wohnen; dann muss das Kind es ohne Häuschen finden.
    task(h.own ? 'zuhause' : 'bern', h.k, shuffle(far).slice(0, 3), h.own ? 'haus' : 'bundeshaus', { zeigen: true }),
    task(h.own ? 'zuhause_wo' : 'bern_wo', h.k, shuffle(far).slice(0, 3), null, { home: h.k }),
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
  const nameOf = k => (k === 'lugano' && !wohnen ? zeig(k) : P('geo_ch_' + k) || P('geo_ort_' + k));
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
      map.querySelector('.geo-ch-balloon').insertAdjacentHTML('beforebegin', chIcon(bild, ...SPOT[k], 92));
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
        // Hilfe: das Bild erscheint an seinem Platz (beim Wohnort das Häuschen), und der Kreis leuchtet
        const k = t.home ? (settings().wohnort ? 'haus' : 'bundeshaus') : t.bild;
        const s = map.querySelector(`.geo-ch-spot[data-k="${t.right}"]`);
        if (k && !t.zeigen) s.insertAdjacentHTML('beforeend', chIcon(k, ...SPOT[t.right], 60));
        s.classList.add('geo-hint');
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
  if (t.kind === 'landschaft') return mountLandschaft(root, t, api);
  return mountSchweiz(root, t, api);
}

export function bergeLabel(t) {
  if (t.kind === 'landschaft') return `${NAME[t.k]} finden (${{ bild: 'im Bild', oben: 'von oben', zeichen: 'Kartenzeichen' }[t.view]})`;
  const w = WOHNORTE.find(o => o.id === t.right);
  return { berge: 'Hohe Berge finden', gipfeli: 'Genfersee finden', bodensee: 'Bodensee finden', matterhorn: 'Matterhorn finden',
    rheinfall: 'Rheinfall finden', tessin: 'Tessin finden', flug: 'Flug zum Bodensee' }[t.frage] || `Wohnort finden (${w ? w.name : 'Bern'})`;
}

