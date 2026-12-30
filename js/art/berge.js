// Balloninsel, Gebiet Berge: Szene (Alpweide), die Schweiz von oben und die Werft-Bilder (Ballon, Kuhglocke).
// Die Täler stehen in taeler.js.
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { palm, fir, mountain, balloon, swissFlag } from './world.js';
import { tierSvg } from './wege.js';
import { UMRISS, SEEN, FLUESSE } from '../content/schweiz.js';

const G1 = '#45b565', G2 = '#2c8f4b', WOOD = '#b0703f', WOOD2 = '#8a5530', GOLD = '#ffcb3d';
const LAKE = '#5cc3e6', ROCK = '#8fa3c0', ROCK2 = '#6f84a6';
const group = inner => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
const place = (svg, x, y, w) => svg.replace(/<svg class="pic"/, `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}"`);
const wrap = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

/* ---------- Gebietsszene „Berge“ (1024 × 768 wie die anderen Szenen) ---------- */

export function bergeSceneSvg() {
  const firs = [[70, 560, 1.5], [150, 600, 1.1, 1], [930, 540, 1.4], [990, 600, 1.0, 1], [860, 620, 0.9]].map(([x, y, s, k]) => fir(x, y, s, k ? G1 : G2)).join('');
  const posts = Array.from({ length: 7 }, (_, k) => `<rect x="${640 + k * 46}" y="${396 - k * 4}" width="10" height="44" rx="2" fill="${WOOD}"/>`).join('');
  return `<svg class="scene-svg" viewBox="0 0 1024 768" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="alpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd8f7"/><stop offset="1" stop-color="#e9f9ff"/></linearGradient>
    <linearGradient id="alpGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe59a"/><stop offset="1" stop-color="#9fd27c"/></linearGradient>
  </defs>
  <rect width="1024" height="768" fill="url(#alpSky)"/>
  <g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    ${mountain(180, 330, 420, 280)}${mountain(470, 320, 360, 230, ROCK2)}${mountain(760, 330, 460, 300)}${mountain(990, 320, 300, 200, ROCK2)}
  </g>
  <path d="M0 300 Q260 250 520 290 Q800 330 1024 280 V768 H0Z" fill="#8fcf6f"/>
  <path d="M0 340 Q260 300 520 330 Q800 365 1024 320 V768 H0Z" fill="url(#alpGrass)"/>
  <g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M330 372 Q420 352 520 366 Q600 380 560 404 Q470 424 360 410 Q300 396 330 372Z" fill="${LAKE}"/>
    <path d="M380 388 q10 -6 20 0 M470 396 q10 -6 20 0" fill="none" stroke="#fff" stroke-width="3"/>
    ${posts}<path d="M630 410 Q770 390 960 380 M630 426 Q770 406 960 396" fill="none" stroke-width="6"/><path d="M630 410 Q770 390 960 380 M630 426 Q770 406 960 396" fill="none" stroke="${WOOD}" stroke-width="2.5"/>
    ${firs}
    ${swissFlag(250, 420, 0.9)}
    <g class="deco" data-deko="kuh" transform="translate(330 540)"><g class="deco-body">${place(picture('kuh'), -55, -55, 110)}</g></g>
    <g class="deco" data-deko="murmeltier" transform="translate(735 690)"><g class="deco-body">${place(tierSvg('murmeltier'), -50, -90, 100)}</g></g>
    ${[[330, 690, '#ff6f91'], [560, 720, GOLD], [880, 700, '#b08cf0'], [470, 640, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3" fill="${GOLD}" stroke="none"/>`).join('')}
  </g>
  </svg>`;
}
/** Kleines Bild für den Wegweiser ins Gebiet Berge (signSvg in island.js). */
export const SIGN_BERGE = `<path d="M44 52 L60 26 L76 52Z" fill="${ROCK}"/><path d="M55 34 L60 26 L65 34 Q60 32 55 34Z" fill="#fff"/>`;

/* ---------- Die Schweiz von oben ---------- */

// Gipfel in den Alpen und Hügel im Jura (Kartenraster der Umrechnung)
const ALPEN = [[230, 400], [270, 432], [312, 446], [350, 390], [300, 330], [360, 318], [410, 340], [440, 290], [490, 270], [540, 280], [590, 300], [640, 285], [668, 312], [625, 335], [470, 330], [250, 360]];
// Hügel im Jura: zwischen den Jurafuss-Seen und der Landesgrenze
const JURA = [[98, 300], [140, 238], [174, 198], [210, 168], [250, 146], [292, 126]];

export const BILDER_CH = {
  // die typische krumme Spitze: steile Ostwand im Licht, Nordwand im Schatten, Schnee am Fuss
  matterhorn: () => `<path d="M2 94 L26 70 L36 44 L42 20 Q46 6 56 8 Q62 12 60 22 L68 44 L80 66 L98 94Z" fill="${ROCK}"/>
    <path d="M56 8 Q62 12 60 22 L68 44 L80 66 L98 94 H58 L52 60 L50 30Z" fill="${ROCK2}" stroke="none"/>
    <path d="M42 20 Q46 6 56 8 L52 20 L47 26 L44 38 L38 40Z" fill="#fff" stroke-width="2.5"/>
    <path d="M2 94 L26 70 L34 76 L42 70 L52 80 L62 72 L72 80 L80 66 L98 94Z" fill="#fff" stroke-width="2.5"/>
    <path d="M2 94 L26 70 L36 44 L42 20 Q46 6 56 8 Q62 12 60 22 L68 44 L80 66 L98 94Z"/>`,
  // breit und nicht sehr hoch, mit den zwei Felsen in der Mitte
  rheinfall: () => `<path d="M2 24 H98 V96 H2Z" fill="${LAKE}"/><path d="M2 24 H98 V38 H2Z" fill="#2f9fd0" stroke="none"/>
    <path d="M6 38 H94 V74 H6Z" fill="#eaf8ff" stroke="none"/><path d="M16 40 V72 M26 42 V74 M36 40 V70 M66 42 V74 M76 40 V72 M86 42 V74" stroke="${LAKE}" stroke-width="3"/>
    <path d="M44 78 L46 40 Q48 28 53 32 L56 78Z" fill="#8a7a6a"/><path d="M58 78 L59 54 Q62 46 65 54 L67 78Z" fill="#8a7a6a"/><path d="M46 38 Q50 26 55 34Z" fill="${G2}" stroke-width="2.5"/>
    <path d="M4 78 q8 -9 16 0 t16 0 t16 0 t16 0 t16 0 t12 0" stroke="#fff" stroke-width="5"/>
    <path d="M2 24 Q2 10 16 12 Q20 4 30 10 L30 24Z M98 24 Q98 8 84 12 Q76 6 70 14 L70 24Z" fill="${G1}"/><path d="M2 24 H98 V96 H2Z"/>`,
  bundeshaus: () => `<rect x="10" y="50" width="80" height="42" fill="#e9dcc0"/><path d="M30 50 Q50 18 70 50Z" fill="#5fae7a"/><path d="M50 22 V12" stroke-width="3"/>
    ${[22, 38, 54, 70].map(x => `<rect x="${x}" y="60" width="8" height="20" fill="#9fdcf0"/>`).join('')}`,
  palme: () => palm(48, 96, 0.52),
  // Der Genfersee sieht aus wie ein Gipfeli; auf dem Bodensee fährt ein Segelschiff.
  gipfeli: () => `<path d="M8 74 Q4 42 30 26 Q50 16 70 26 Q96 42 92 74 Q88 84 78 76 Q76 58 62 52 Q50 48 38 52 Q24 58 22 76 Q12 84 8 74Z" fill="#e0a04c"/>
    <path d="M26 30 Q34 40 34 53 M46 21 Q50 34 48 49 M68 25 Q64 38 64 53 M86 46 Q76 50 73 64 M14 46 Q24 50 27 64" stroke="#a8692a" stroke-width="3.5"/>`,
  segel: () => `<path d="M2 74 q8 -7 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 V96 H2Z" fill="${LAKE}"/><path d="M24 66 H78 L68 80 H34Z" fill="${WOOD}"/>
    <path d="M52 66 V10" stroke-width="4.5"/><path d="M56 14 Q80 36 80 58 H56Z" fill="#fff"/><path d="M47 22 Q32 40 28 58 H47Z" fill="#e8312a"/>`,
  haus: () => `<rect x="18" y="48" width="64" height="44" fill="#fde9bd"/><path d="M8 50 L50 14 L92 50Z" fill="#2f86d8"/>
    <rect x="42" y="64" width="16" height="28" rx="2" fill="${WOOD}"/><path d="M50 40 q-8 -8 0 -12 q8 4 0 12Z" fill="#ff6f91" stroke-width="2.5"/>`,
};
export const bildChSvg = k => wrap(BILDER_CH[k]());

/** Ein kleines Bild auf der Karte, das auf seinem Ort steht. */
export const chIcon = (k, x, y, w = 68) => `<g class="geo-ch-icon" data-k="${k}">${place(bildChSvg(k), x - w / 2, y - w / 2, w)}</g>`;

/**
 * Die Schweiz; rundherum liegt beiges Land (kein Blau – sie ist keine Insel). spots: [{ k, x, y }] Tippkreise · icons: [{ k, x, y }] kleine Bilder auf der Karte · balloon: [x, y].
 */
export function schweizSvg({ spots = [], icons = [], balloon: b = null } = {}) {
  const rivers = Object.values(FLUESSE).flat().map(d => `<path d="${d}" fill="none" stroke="${LAKE}" stroke-width="5"/>`).join('');
  const lakes = Object.values(SEEN).map(s => `<path d="${s.d}" fill="${LAKE}" stroke-width="2.5"/>`).join('');
  const peaks = ALPEN.map(([x, y]) => `<path d="M${x - 18} ${y + 12} L${x} ${y - 16} L${x + 18} ${y + 12}Z" fill="${ROCK}" stroke-width="2.5"/><path d="M${x - 6} ${y - 7} L${x} ${y - 16} L${x + 6} ${y - 7}Z" fill="#fff" stroke="none"/>`).join('');
  const hills = JURA.map(([x, y]) => `<path d="M${x - 20} ${y + 8} Q${x} ${y - 18} ${x + 20} ${y + 8}Z" fill="#7fbf6a" stroke-width="2.5"/>`).join('');
  return `<svg class="geo-map geo-ch" viewBox="0 0 800 520" aria-hidden="true">
    <defs><clipPath id="chClip"><path d="${UMRISS}"/></clipPath></defs>${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#efe2c4" stroke="none"/>
    <path d="${UMRISS}" fill="#c4e7a8"/>
    <g clip-path="url(#chClip)">${rivers}</g>
    ${hills}${peaks}${lakes}
    <path d="${UMRISS}" fill="none" stroke-width="5"/>
    ${icons.map(i => chIcon(i.k, i.x, i.y)).join('')}
    ${spots.map(s => `<g class="geo-spot geo-ch-spot" data-k="${s.k}" data-m="${s.x + 28} ${s.y - 28}"><circle cx="${s.x}" cy="${s.y}" r="38"/></g>`).join('')}
    ${b ? `<g class="geo-ch-balloon" style="transform: translate(${b[0]}px, ${b[1]}px)"><g transform="translate(0 -70)">${balloon(0, 0, 0.42)}</g></g>` : ''}`)}</svg>`;
}

/* ---------- Werft: Vorschaubilder und Ballon über der Schatzkarte ---------- */

const card = (bg, inner) => `<svg class="ship-svg thumb-svg" viewBox="0 0 280 216" aria-hidden="true"><rect x="8" y="8" width="264" height="200" rx="26" fill="${bg}"/>${group(inner)}</svg>`;
export const balloonShape = () => `<svg class="balloon-svg" viewBox="-60 -6 120 186" aria-hidden="true">${group(balloon(0, 0, 1))}</svg>`;
export const THUMBS_BERGE = {
  ballon: () => card('#cdeffc', `<path d="M8 168 Q140 140 272 168 V182 Q272 208 246 208 H34 Q8 208 8 182Z" fill="#49c4d8" stroke="none"/>${balloon(140, 20, 0.8)}`),
  kuhglocke: () => card('#fdf1cf', `<path d="M110 40 H170" stroke="#e8312a" stroke-width="12"/><path d="M118 44 H162 L176 150 H104Z" fill="${GOLD}"/>
    <path d="M98 150 H182" stroke-width="10"/><circle cx="140" cy="166" r="11" fill="#e9a21f"/><path d="M196 90 q14 14 0 30 M210 80 q24 24 0 50" fill="none" stroke-width="5"/>
    <path d="M130 70 L150 70 M140 60 V80" stroke="#e8312a" stroke-width="6"/>`),
};

