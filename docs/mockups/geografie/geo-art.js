// Mockup-Grafik für die Balloninsel (Arbeitstitel „Geografieinsel“).
// Nur für die Entwürfe in docs/mockups/geografie – kein App-Code. Gleicher Stil wie js/art/world.js:
// dicke Kontur (INK, 4 px, runde Ecken), flache Farben aus der vorhandenen Palette.
import { INK } from '../../../js/engine/util.js';
import { palm } from '../../../js/art/world.js';
import { starPoints } from '../../../js/art/icons.js';

const SAND = '#f8dc8e', SAND2 = '#e9bf62';
const G1 = '#45b565', G2 = '#2c8f4b', G3 = '#5fcc7c';
const WOOD = '#b0703f', WOOD2 = '#8a5530';
const GOLD = '#ffcb3d', CORAL = '#f0553f', PARCH = '#fdf1cf', CREAM = '#fff7e2';
const ROCK = '#8fa3c0', ROCK2 = '#6f84a6', LAKE = '#5cc3e6', LAKE2 = '#2f9fd0';

const group = inner => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;

/** Kopie von islandBase() aus world.js (dort nicht exportiert). */
function islandBase() {
  return `
    <ellipse cx="170" cy="226" rx="166" ry="46" fill="#e2f8fb" stroke="none" opacity=".75"/>
    <ellipse cx="170" cy="224" rx="152" ry="38" fill="#8fe3ec" stroke="none"/>
    <path d="M34 216 Q28 178 96 166 Q170 142 244 166 Q312 178 306 216 Q300 242 170 244 Q40 242 34 216Z" fill="${SAND}"/>
    <path d="M50 226 Q170 252 290 226 Q276 238 170 240 Q64 238 50 226Z" fill="${SAND2}" stroke="none"/>
    <path d="M92 186 q8 -4 16 0 M226 204 q8 -4 16 0 M150 214 q8 -4 16 0" stroke="${SAND2}" stroke-width="3" fill="none"/>`;
}

/** Tanne (Spitze oben), Fuss bei x/y. */
export function fir(x, y, s = 1, fill = G2) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-5" y="-14" width="10" height="16" rx="2" fill="${WOOD2}"/>
    <path d="M0 -92 L22 -56 H12 L30 -30 H16 L36 -12 H-36 L-16 -30 H-30 L-12 -56 H-22Z" fill="${fill}"/></g>`;
}

/** Berg mit Schneekappe, Fuss-Mitte x/y. */
export function mountain(x, y, w, h, fill = ROCK) {
  const top = y - h, l = x - w / 2, r = x + w / 2;
  const sx = w * 0.16, sy = h * 0.3;
  return `<path d="M${l} ${y} L${x} ${top} L${r} ${y}Z" fill="${fill}"/>
    <path d="M${x - sx} ${top + sy} L${x} ${top} L${x + sx} ${top + sy} Q${x + sx / 2} ${top + sy * 0.7} ${x} ${top + sy * 1.1} Q${x - sx / 2} ${top + sy * 0.7} ${x - sx} ${top + sy}Z" fill="#fff"/>`;
}

/** Heissluftballon: Hülle mit Streifen, Seile, Korb. Mitte oben bei cx, Hülle von y bis y+120. */
export function balloon(cx, y, s = 1) {
  return `<g transform="translate(${cx} ${y}) scale(${s})">
    <path d="M-18 124 L-12 150 M18 124 L12 150" fill="none" stroke-width="3"/>
    <path d="M0 0 C56 0 70 62 40 100 L20 124 H-20 L-40 100 C-70 62 -56 0 0 0Z" fill="${CORAL}"/>
    <path d="M0 0 C-26 14 -30 70 -12 124 H12 C30 70 26 14 0 0Z" fill="${GOLD}"/>
    <path d="M0 0 C-48 8 -62 60 -40 100 L-28 112 C-44 70 -34 18 0 0Z" fill="${CREAM}"/>
    <path d="M0 0 C48 8 62 60 40 100 L28 112 C44 70 34 18 0 0Z" fill="${CREAM}"/>
    <path d="M0 0 C56 0 70 62 40 100 L20 124 H-20 L-40 100 C-70 62 -56 0 0 0Z" fill="none"/>
    <path d="M-40 100 Q0 110 40 100" fill="none" stroke-width="3"/>
    <rect x="-16" y="148" width="32" height="24" rx="4" fill="${WOOD}"/>
    <path d="M-16 156 H16 M-8 148 V172 M0 148 V172 M8 148 V172" stroke="${WOOD2}" stroke-width="2.5"/>
    <path d="M-36 30 Q-30 14 -16 8" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>
  </g>`;
}

/** Schweizer Fahne an einer Stange (Fuss bei x/y). */
export function swissFlag(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 V-70" stroke-width="5"/>
    <rect x="0" y="-70" width="34" height="34" rx="3" fill="#e8312a"/>
    <path d="M17 -63 V-43 M7 -53 H27" stroke="#fff" stroke-width="6" stroke-linecap="butt"/></g>`;
}

/** Die Insel auf der Schatzkarte (gleiches Format wie islandSvg: 340 × 262). */
export function geoIslandSvg() {
  const art = `
    ${mountain(262, 196, 104, 92)}
    ${mountain(296, 200, 62, 52, ROCK2)}
    ${fir(70, 200, 0.62)}${fir(98, 206, 0.46, G1)}
    ${swissFlag(232, 214, 0.55)}
    <path d="M150 214 Q160 190 168 170" fill="none" stroke="${WOOD2}" stroke-width="3" stroke-dasharray="1 7"/>
    <rect x="144" y="206" width="12" height="12" rx="2" fill="${WOOD2}"/>
    <g class="geo-balloon">${balloon(166, 6, 0.95)}</g>`;
  return `<svg class="island-svg" viewBox="0 0 340 262" aria-hidden="true">${group(islandBase() + art)}</svg>`;
}

/** Bild im 100er-Raster wie picture(): für neue Wortbilder (Kuh, Murmeltier …). */
export const pic = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
const eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/>`;

export const NEW_PICS = {
  kuh: () => `<path d="M30 80 V94 M44 82 V94 M70 82 V94 M82 78 V92" stroke-width="6"/>
    <path d="M20 46 Q20 34 34 34 H80 Q92 34 92 48 V72 Q92 84 80 84 H32 Q20 84 20 72Z" fill="#fff"/>
    <path d="M44 34 Q40 50 52 54 Q62 50 60 34Z M76 58 Q70 70 80 80 Q90 76 92 64 Q86 56 76 58Z" fill="${INK}" stroke="none" opacity=".85"/>
    <path d="M10 26 Q4 20 8 14 M30 26 Q36 20 32 14" stroke-width="4"/>
    <path d="M6 32 Q4 22 20 20 Q36 22 34 32 V50 Q34 62 20 62 Q6 62 6 50Z" fill="#fff"/>
    <ellipse cx="20" cy="54" rx="12" ry="8" fill="#ffb3c4"/>
    ${eye(14, 36)}${eye(26, 36)}<circle cx="16" cy="54" r="1.6" fill="${INK}" stroke="none"/><circle cx="24" cy="54" r="1.6" fill="${INK}" stroke="none"/>
    <path d="M20 64 V70" stroke-width="2.5"/><circle cx="20" cy="74" r="5" fill="${GOLD}" stroke-width="2.5"/>`,
  murmeltier: () => `<ellipse cx="50" cy="94" rx="34" ry="5" fill="${SAND2}" stroke="none" opacity=".6"/>
    <path d="M28 92 Q18 60 32 40 Q40 30 50 30 Q60 30 68 40 Q82 60 72 92Z" fill="#b98a5a"/>
    <path d="M38 92 Q34 66 50 60 Q66 66 62 92Z" fill="#e7c79a" stroke="none"/>
    <circle cx="50" cy="28" r="18" fill="#b98a5a"/>
    <circle cx="36" cy="14" r="5" fill="#9a6d42"/><circle cx="64" cy="14" r="5" fill="#9a6d42"/>
    <ellipse cx="50" cy="34" rx="9" ry="7" fill="#e7c79a"/>
    ${eye(43, 24, 2.6)}${eye(57, 24, 2.6)}<path d="M47 31 H53 L50 34Z" fill="${INK}" stroke-width="2"/>
    <path d="M47 38 H53 V43 H47Z" fill="#fff" stroke-width="2"/>
    <path d="M36 56 Q42 62 46 58 M64 56 Q58 62 54 58" stroke-width="3"/>`,
  eichhoernchen: () => `<path d="M62 86 Q96 82 92 46 Q90 18 70 14 Q60 26 72 36 Q82 48 74 62 Q68 72 62 74Z" fill="#d9692c"/>
    <path d="M28 88 Q24 64 36 54 Q50 46 60 60 Q66 74 58 88Z" fill="#e07a3a"/>
    <circle cx="36" cy="40" r="15" fill="#e07a3a"/><path d="M28 28 L26 16 L36 26Z" fill="#e07a3a"/>
    ${eye(32, 38, 2.6)}<circle cx="22" cy="44" r="2.4" fill="${INK}" stroke="none"/>
    <ellipse cx="44" cy="70" rx="7" ry="8" fill="#a0552a"/>`,
};

/* ---------- Station „Von oben“: Dinge von der Seite und von oben ---------- */

// Alle Antwortkarten in denselben, neutralen Farben – sonst verrät die Farbe die Lösung.
const N1 = '#b9c6d3', N2 = '#e6edf3', N3 = '#8b9bab';
export const TOP = {
  // Eimer von oben: Ring, Henkel quer darüber
  eimer: () => `<circle cx="50" cy="50" r="38" fill="${N1}"/><circle cx="50" cy="50" r="30" fill="${N2}"/>
    <path d="M14 50 H86" stroke-width="5"/><circle cx="14" cy="50" r="4" fill="${N3}"/><circle cx="86" cy="50" r="4" fill="${N3}"/>`,
  // Tasse von oben: Kreis, Henkel aussen an einer Seite
  tasse: () => `<path d="M80 40 Q98 40 98 50 Q98 60 80 60" stroke-width="5"/>
    <circle cx="48" cy="50" r="34" fill="${N1}"/><circle cx="48" cy="50" r="26" fill="${N2}"/>`,
  // Ball von oben: Kreis mit Naht (sieht von überall gleich aus)
  ball: () => `<circle cx="50" cy="50" r="36" fill="${N1}"/><path d="M14 50 Q50 32 86 50 M50 14 Q34 50 50 86" stroke="${N3}" stroke-width="5"/>`,
  // Topf von oben: Kreis, zwei Griffe gegenüber
  topf: () => `<rect x="4" y="44" width="16" height="12" rx="4" fill="${N3}"/><rect x="80" y="44" width="16" height="12" rx="4" fill="${N3}"/>
    <circle cx="50" cy="50" r="34" fill="${N1}"/><circle cx="50" cy="50" r="27" fill="${N2}"/>`,
};

/** Kleiner Ballon mit gepunkteten Blicklinien nach unten: „Wir schauen von oben.“ */
export function lookDown() {
  return `<svg class="geo-look" viewBox="0 0 120 150" aria-hidden="true">${group(`
    <path d="M44 66 L22 140 M60 70 V140 M76 66 L98 140" fill="none" stroke="#2f86d8" stroke-width="4" stroke-dasharray="2 9"/>
    ${balloon(60, 2, 0.4)}`)}</svg>`;
}

/* ---------- Station „Dem Weg nach“: Weg-Karte mit Gabelungen ---------- */

const road = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="34"/><path d="${d}" fill="none" stroke="#f3d79a" stroke-width="25"/>`;

/** Kleine Hütte (Mitte unten x/y). */
const hut = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-30" y="-40" width="60" height="40" fill="#fde9bd"/>
  <path d="M-40 -38 L0 -72 L40 -38Z" fill="${CORAL}"/><rect x="-8" y="-24" width="16" height="24" rx="2" fill="${WOOD}"/></g>`;
const tower = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-18" y="-76" width="36" height="76" fill="#d9d2c4"/>
  <path d="M-22 -76 H22 V-90 H14 V-82 H6 V-90 H-6 V-82 H-14 V-90 H-22Z" fill="#d9d2c4"/><rect x="-7" y="-60" width="14" height="18" rx="7" fill="${INK}"/>
  <path d="M0 -90 V-112" stroke-width="3"/><path d="M0 -112 L22 -105 L0 -98Z" fill="${GOLD}"/></g>`;
const cave = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-62 0 Q-58 -66 0 -70 Q58 -66 62 0Z" fill="#9c8eba"/>
  <path d="M-24 0 Q-24 -36 0 -38 Q24 -36 24 0Z" fill="#3b2a20"/></g>`;
const rock = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 0 Q-38 -22 -16 -32 Q4 -48 24 -30 Q40 -18 34 0Z" fill="#aab3bf"/>
  <path d="M-6 -30 L0 -18 L-4 -10" fill="none" stroke="#7d8794" stroke-width="3"/></g>`;
const bridge = (x, y, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-46" y="-20" width="92" height="40" rx="4" fill="${WOOD}"/>
  ${[-30, -12, 6, 24].map(k => `<path d="M${k + 4} -20 V20" stroke="${WOOD2}" stroke-width="3"/>`).join('')}
  <path d="M-50 -22 H50 M-50 22 H50" stroke-width="6"/></g>`;
const footprint = (x, y, rot) => `<g class="geo-step" transform="translate(${x} ${y}) rotate(${rot})">
  <circle r="44" fill="#fff6b0" stroke="${INK}" stroke-width="5"/>
  <g fill="${INK}" stroke="none" transform="scale(1.35)"><ellipse cx="-8" cy="4" rx="6" ry="10"/><ellipse cx="8" cy="-6" rx="6" ry="10"/>
  <circle cx="-12" cy="-10" r="2.4"/><circle cx="-6" cy="-12" r="2.4"/><circle cx="4" cy="-20" r="2.4"/><circle cx="10" cy="-22" r="2.4"/></g></g>`;

/** Kleiner Koko von oben als Spielfigur (Kreis mit Kopf und Schnabel). */
const kokoToken = (x, y) => `<g transform="translate(${x} ${y})"><circle r="30" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="0" cy="6" rx="15" ry="17" fill="#ea4630"/><circle cy="-10" r="13" fill="#ea4630"/>
  <circle cx="-5" cy="-12" r="2.6" fill="${INK}" stroke="none"/><circle cx="5" cy="-12" r="2.6" fill="${INK}" stroke="none"/>
  <path d="M-4 -6 L0 2 L4 -6Z" fill="${GOLD}" stroke-width="2"/><path d="M-15 2 Q-24 12 -16 20Z M15 2 Q24 12 16 20Z" fill="#2f86d8" stroke-width="2.5"/></g>`;

export function routeMap() {
  const river = 'M470 -10 Q440 120 500 200 Q560 290 510 400 Q480 470 520 540';
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    <g stroke="none" fill="#93cc78"><ellipse cx="140" cy="300" rx="90" ry="40"/><ellipse cx="660" cy="300" rx="110" ry="46"/><ellipse cx="330" cy="60" rx="80" ry="30"/></g>
    <path d="${river}" fill="none" stroke="${INK}" stroke-width="62"/><path d="${river}" fill="none" stroke="${LAKE}" stroke-width="52"/>
    <path d="M478 100 q10 -6 20 0 M510 300 q10 -6 20 0 M500 450 q10 -6 20 0" fill="none" stroke="#fff" stroke-width="4"/>
    ${road('M90 462 Q160 450 220 410')}
    ${road('M220 410 Q240 320 250 260 Q262 210 310 190')}
    ${road('M220 410 Q300 440 400 440')}
    ${road('M310 190 Q250 140 210 100')}
    ${road('M310 190 Q400 180 560 176 Q620 172 660 150')}
    ${bridge(498, 182, -4)}
    ${palm(258, 250, 0.62)}
    ${rock(366, 420, 1.1)}
    ${hut(668, 140)}${tower(196, 100)}${cave(402, 470)}
    ${fir(720, 300, 0.7)}${fir(760, 330, 0.55, G1)}${fir(60, 230, 0.6)}${fir(600, 470, 0.6, G1)}
    <path d="M560 260 Q580 250 600 262" fill="none" stroke="${G2}" stroke-width="4"/>
    ${kokoToken(220, 410)}
    ${footprint(244, 312, 10)}${footprint(330, 424, 80)}
    <path d="M90 462 Q160 450 196 424" fill="none" stroke="${CORAL}" stroke-width="7" stroke-dasharray="2 14"/>
  `)}</svg>`;
}

/** Kleine Bildkarten für die gehörte Wegbeschreibung (Palme → Brücke → Hütte). */
export const routeChip = {
  palme: () => `<svg viewBox="0 0 100 100">${group(palm(46, 96, 0.5))}</svg>`,
  bruecke: () => `<svg viewBox="0 0 100 100">${group(`<path d="M0 40 Q30 50 50 46 T100 52 V100 H0Z" fill="${LAKE}"/>${bridge(50, 56, 0)}`)}</svg>`,
  huette: () => `<svg viewBox="0 0 100 100">${group(hut(50, 88))}</svg>`,
};

/* ---------- Station „Wo wohnt das Tier?“: Landschaftskarte ---------- */

/** Baumkrone von oben (Kreis mit Schatten). */
const crown = (x, y, r, fill = G2) => `<circle cx="${x + r * .18}" cy="${y + r * .18}" r="${r}" fill="#2a6b3a" stroke="none" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** Berg von oben: Fels mit Grat und Schneefleck. */
const peak = (x, y, r) => `<path d="M${x - r} ${y + r * .2} Q${x - r * .8} ${y - r * .8} ${x} ${y - r} Q${x + r * .9} ${y - r * .7} ${x + r} ${y + r * .1} Q${x + r * .6} ${y + r} ${x - r * .1} ${y + r * .9} Q${x - r * .8} ${y + r * .8} ${x - r} ${y + r * .2}Z" fill="${ROCK}"/>
  <path d="M${x - r * .5} ${y - r * .45} Q${x - r * .1} ${y - r * .75} ${x + r * .35} ${y - r * .55} Q${x + r * .1} ${y - r * .25} ${x - r * .5} ${y - r * .45}Z" fill="#fff"/>
  <path d="M${x - r * .8} ${y + r * .1} L${x} ${y - r * .15} L${x + r * .7} ${y + r * .3}" fill="none" stroke="${ROCK2}" stroke-width="4"/>`;

/** Lebensraum-Karte von oben: Berge mit Alpweide, Wald, See mit Bach, Weide mit Zaun. */
export function habitatMap() {
  const forest = [[590, 70, 30], [650, 60, 26], [710, 80, 32], [760, 60, 24], [620, 130, 28], [690, 140, 30], [750, 130, 26], [580, 190, 24], [650, 200, 28], [720, 200, 26], [770, 190, 22]]
    .map(([x, y, r], i) => crown(x, y, r, i % 2 ? G1 : G2)).join('');
  const posts = Array.from({ length: 10 }, (_, k) => `<rect x="${492 + k * 30}" y="300" width="9" height="9" fill="${WOOD2}"/>`).join('');
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    <path d="M4 30 Q4 4 30 4 H470 Q480 120 420 190 Q340 260 200 250 Q80 250 4 290Z" fill="#c8e6a0" stroke="none"/>
    ${peak(110, 90, 74)}${peak(250, 70, 62)}${peak(370, 96, 52)}${peak(190, 170, 40)}
    <path d="M300 170 q10 -6 20 0 M80 210 q10 -6 20 0" fill="none" stroke="#7fae5a" stroke-width="3"/>
    ${forest}
    <path d="M130 360 Q120 300 200 296 Q300 292 350 330 Q392 380 330 430 Q260 478 170 456 Q110 436 130 360Z" fill="${LAKE}"/>
    <path d="M180 350 q12 -8 24 0 M260 400 q12 -8 24 0" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M352 334 Q430 300 470 240 Q490 200 520 180" fill="none" stroke="${INK}" stroke-width="20"/><path d="M352 334 Q430 300 470 240 Q490 200 520 180" fill="none" stroke="${LAKE}" stroke-width="12"/>
    <path d="M486 300 H794 V492 Q794 514 772 514 H486Z" fill="#c9ec8e"/>
    <path d="M486 304 H794" stroke="${WOOD}" stroke-width="3"/>${posts}
    ${[[560, 380], [640, 440], [720, 380], [600, 480], [760, 470]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="2.6" fill="${GOLD}" stroke="none"/>`).join('')}
    <g transform="translate(232 372) scale(.9)"><circle r="44" fill="#c9f2d3" stroke="#2c8f4b" stroke-width="5"/>
      <g transform="translate(-36 -36) scale(.72)"><path d="M38 32 Q50 14 62 34Z" fill="#f08a2c"/><path d="M14 52 Q42 18 76 50 Q42 82 14 52Z" fill="#ff9f43"/><path d="M76 50 L94 34 V66Z" fill="#f08a2c"/><circle cx="30" cy="46" r="3.6" fill="${INK}" stroke="none"/></g>
      <circle cx="30" cy="-32" r="15" fill="#3fb563"/><path d="M22 -32 L28 -26 L39 -38" fill="none" stroke="#fff" stroke-width="5"/></g>
  `)}</svg>`;
}

/* ---------- Kleines Wegweiser-Bild für das Gebiet Berge (signSvg) ---------- */
export const signIconBerge = `<path d="M44 52 L60 26 L76 52Z" fill="${ROCK}"/><path d="M55 34 L60 26 L65 34 Q60 32 55 34Z" fill="#fff"/>`;

export { starPoints };
