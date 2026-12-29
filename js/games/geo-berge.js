// Balloninsel, Gebiet Berge – die Schweiz von oben:
//   landschaft – Berg, See und Fluss: im Bild (1–3), von oben (4–6), nur mit Kartenzeichen (7–8)
//   schweiz    – Die Schweiz von oben: hohe Berge, grosse Seen, bekannte Orte, unser Wohnort
//   (die Ballonfahrt mischt Aufgaben aller Stationen, siehe geo.js; ihr Schluss ist ein Flug hier)
import { P } from '../engine/content.js';
import { shuffle, wait } from '../engine/util.js';
import { sfx } from '../engine/audio.js';
import { settings } from '../engine/storage.js';
import { choices, hoerBtn } from './geo-ui.js';
import { talBildSvg, talObenSvg, talZeichenSvg, TAL_DINGE, schweizSvg, bildChSvg } from '../art/berge.js';
import { ORTE, SEEN, WOHNORTE } from '../content/schweiz.js';

export const BERGE_INTRO = { landschaft: 'geo_landschaft_intro', schweiz: 'geo_schweiz_intro' };

const NAME = { berg: 'Berg', wald: 'Wald', see: 'See', fluss: 'Fluss', dorf: 'Dorf', bruecke: 'Brücke' };

/* ---------- 9 · Berg, See und Fluss ---------- */

export function makeLandschaft() {
  const pickThree = () => shuffle(TAL_DINGE).slice(0, 3);
  const flip = () => Math.random() < 0.5;
  return [
    ...pickThree().map(k => ({ kind: 'landschaft', view: 'bild', k, flip: flip() })),
    ...pickThree().map(k => ({ kind: 'landschaft', view: 'oben', k, flip: flip() })),
    ...shuffle(TAL_DINGE).slice(0, 2).map(k => ({ kind: 'landschaft', view: 'zeichen', k, flip: flip() })),
  ];
}

const VIEWS = { bild: talBildSvg, oben: talObenSvg, zeichen: talZeichenSvg };

function mountLandschaft(root, t, api) {
  // Von oben sieht man das Bild klein daneben; bei den Kartenzeichen erst als Hilfe.
  const inset = t.view !== 'bild';
  root.innerHTML = `<div class="geo-tal-box${inset ? ' mit-bild' : ''}">
    ${inset ? `<div class="panel geo-inset${t.view === 'zeichen' ? ' zu' : ''}">${talBildSvg({ flip: t.flip })}</div>` : ''}
    <div class="panel geo-mapbox">${VIEWS[t.view]({ flip: t.flip })}${hoerBtn()}</div>
  </div>`;
  const map = root.querySelector('.geo-mapbox > svg');
  const text = P('geo_landschaft_tippe_' + t.k);
  api.ready.then(() => { if (api.alive()) api.koko.say(text); });
  root.querySelector('.geo-hoer').addEventListener('click', () => api.koko.say(text));
  choices(map, api, {
    right: t.k,
    ignore: el => !el.closest('.geo-tal'),
    name: k => P('geo_ist_' + k),
    hint: {
      say: P('geo_zeichen_tipp_' + t.k),
      show: () => {
        const box = root.querySelector('.geo-inset');
        if (box) {
          box.classList.remove('zu');
          const th = box.querySelector(`.geo-tal[data-k="${t.k}"]`);
          if (th) th.classList.add('geo-hint');
        } else {
          map.querySelector(`.geo-tal[data-k="${t.k}"]`).classList.add('geo-hint');
        }
      },
    },
    correctSay: P('geo_ist_' + t.k),
  });
}

/* ---------- 10 · Die Schweiz von oben ---------- */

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

export function makeSchweiz() {
  const h = home();
  const far = ['basel', 'genf', 'lugano', 'chur', 'stgallen', 'bern', 'zuerich', 'luzern', 'sion']
    .filter(k => k !== h.k && Math.hypot(SPOT[k][0] - SPOT[h.k][0], SPOT[k][1] - SPOT[h.k][1]) > 150);
  const task = (frage, right, others, bild = null, extra = {}) => ({ kind: 'schweiz', frage, right, spots: shuffle([right, ...others]), bild, ...extra });
  return [
    task('berge', 'alpen', ['huegel', 'flach', 'genfersee']),
    task('gipfeli', 'genfersee', ['bodensee', 'neuenburgersee', 'langensee']),
    task('bodensee', 'bodensee', ['genfersee', 'neuenburgersee', 'vierwaldstaettersee']),
    task('matterhorn', 'matterhorn', ['basel', 'zuerich', 'genf'], 'matterhorn'),
    task('rheinfall', 'rheinfall', ['chur', 'lugano', 'bern'], 'rheinfall'),
    task('tessin', 'lugano', ['bern', 'basel', 'stgallen'], 'palme'),
    // Erst zeigt ein Häuschen, wo wir wohnen; dann muss das Kind es ohne Häuschen finden.
    task(h.own ? 'zuhause' : 'bern', h.k, shuffle(far).slice(0, 3), h.own ? 'haus' : 'bundeshaus', { zeigen: true }),
    task(h.own ? 'zuhause_wo' : 'bern_wo', h.k, shuffle(far).slice(0, 3), null, { home: h.k }),
  ];
}

/** Der Schluss der Ballonfahrt: vom Genfersee zum Bodensee fliegen. */
export function makeFlug() {
  return { kind: 'schweiz', frage: 'flug', right: 'bodensee', spots: shuffle(['bodensee', 'neuenburgersee', 'langensee', 'vierwaldstaettersee']), flug: true, intro: 'geo_flug_intro' };
}

function mountSchweiz(root, t, api) {
  const icon = t.zeigen ? [{ k: t.bild, x: SPOT[t.right][0], y: SPOT[t.right][1] + 28 }] : [];
  const start = t.flug ? SPOT.genfersee : null;
  root.innerHTML = `<div class="geo-ch-box${t.bild && !t.zeigen ? ' mit-bild' : ''}">
    <div class="panel geo-mapbox">${schweizSvg({ spots: t.spots.map(spot), icons: icon, balloon: start })}${hoerBtn()}</div>
    ${t.bild && !t.zeigen ? `<div class="panel geo-ch-bild">${bildChSvg(t.bild)}</div>` : ''}
  </div>`;
  const map = root.querySelector('.geo-mapbox > svg');
  const text = P('geo_ch_frage_' + t.frage);
  api.ready.then(() => { if (api.alive()) api.koko.say(text); });
  root.querySelector('.geo-hoer').addEventListener('click', () => api.koko.say(text));
  const nameOf = k => P('geo_ch_' + k) || P('geo_ort_' + k);
  choices(map, api, {
    right: t.right,
    ignore: el => !el.closest('.geo-ch-spot'),
    name: nameOf,
    hint: {
      say: P('geo_ch_tipp_' + t.frage),
      show: () => {
        // Hilfe: das Bild erscheint an seinem Platz (beim Wohnort das Häuschen)
        const k = t.home ? (settings().wohnort ? 'haus' : 'bundeshaus') : t.bild;
        if (k) map.querySelector(`.geo-ch-spot[data-k="${t.right}"]`).insertAdjacentHTML('beforeend', `<g class="geo-ch-icon">${bildChSvg(k).replace(/<svg class="pic"/, `<svg x="${SPOT[t.right][0] - 30}" y="${SPOT[t.right][1] - 32}" width="60" height="60"`)}</g>`);
        else map.querySelector(`.geo-ch-spot[data-k="${t.right}"]`).classList.add('geo-hint');
      },
    },
    correctSay: t.flug ? P('geo_flug_da') : (t.home || t.zeigen) && settings().wohnort ? P('geo_zuhause') : nameOf(t.right),
    onRight: () => {
      if (!t.flug) return undefined;
      sfx('whoosh');
      const b = map.querySelector('.geo-ch-balloon');
      b.style.transform = `translate(${SPOT[t.right][0]}px, ${SPOT[t.right][1]}px)`;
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

