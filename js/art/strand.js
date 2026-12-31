// „Lies und tu es": der Strand mit Boot, Kiste, Palme, Eimer und Tuch – und die Dinge, die das Kind dorthin legt.
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { palm } from './world.js';

const group = inner => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
const WOOD = '#b0703f', WOOD2 = '#8a5530', GOLD = '#ffcb3d', SEA = '#3bb3cf', SEA2 = '#2f9fd0';
// Rot, Blau und Gelb: Rot neben Grün könnten manche Kinder nicht unterscheiden.
const FARBE = { rot: '#ea4630', blau: '#2f86d8', gelb: '#ffd23f' };

const bild = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
const klein = inner => `<g transform="translate(25 38) scale(.5)" stroke-width="5.5">${inner}</g>`;

const muschel = `<path d="M50 88 L10 44 Q8 10 50 10 Q92 10 90 44Z" fill="#ffc2d1"/>
  <path d="M50 86 L26 18 M50 86 V11 M50 86 L74 18" stroke-width="3"/><path d="M36 82 H64 L58 94 H42Z" fill="#ffa9bf"/>`;
const krebs = `<path d="M22 62 L8 72 M24 70 L12 84 M78 62 L92 72 M76 70 L88 84" stroke-width="5"/>
  <path d="M26 52 Q12 48 14 32 M74 52 Q88 48 86 32" stroke-width="5"/>
  <path d="M14 34 Q2 26 8 10 L16 22 L26 12 Q30 28 14 34Z" fill="#f0553f"/><path d="M86 34 Q98 26 92 10 L84 22 L74 12 Q70 28 86 34Z" fill="#f0553f"/>
  <path d="M40 48 V36 M60 48 V36"/><circle cx="40" cy="33" r="6" fill="#fff"/><circle cx="60" cy="33" r="6" fill="#fff"/>
  <ellipse cx="50" cy="64" rx="30" ry="21" fill="#f0553f"/>
  <circle cx="41" cy="34" r="2.6" fill="${INK}" stroke="none"/><circle cx="59" cy="34" r="2.6" fill="${INK}" stroke="none"/><path d="M40 68 Q50 77 60 68"/>`;
const flasche = c => `<rect x="42" y="4" width="16" height="9" rx="2" fill="${WOOD}"/>
  <path d="M42 12 H58 V30 Q72 38 72 54 V86 Q72 92 66 92 H34 Q28 92 28 86 V54 Q28 38 42 30Z" fill="${FARBE[c]}"/>
  <rect x="34" y="56" width="32" height="22" rx="3" fill="#fff"/><path d="M36 44 Q34 48 34 52" stroke="#fff" stroke-width="3" opacity=".75"/>`;
const ball = c => `<circle cx="50" cy="52" r="36" fill="${FARBE[c]}"/><path d="M15 44 Q50 62 85 44 L86 58 Q50 76 14 58Z" fill="#fff"/>
  <path d="M30 32 Q36 24 44 22" stroke="#fff" stroke-width="3" opacity=".75"/>`;
const hut = c => `<ellipse cx="50" cy="72" rx="43" ry="13" fill="${FARBE[c]}"/><path d="M27 70 Q24 26 50 26 Q76 26 73 70 Q50 79 27 70Z" fill="${FARBE[c]}"/>
  <path d="M27 59 Q50 68 73 59 L73 70 Q50 79 27 70Z" fill="#fff"/>`;

/** Bild eines Dings, z. B. „flasche-rot", „krebs-klein" oder „schluessel" (100×100). */
export function dingSvg(id) {
  const [was, wie] = id.split('-');
  if (was === 'flasche') return bild(flasche(wie));
  if (was === 'ball') return bild(ball(wie));
  if (was === 'hut') return bild(hut(wie));
  if (was === 'muschel') return bild(wie === 'klein' ? klein(muschel) : muschel);
  if (was === 'krebs') return bild(wie === 'klein' ? klein(krebs) : krebs);
  return picture(id);
}

/**
 * Die Plätze am Strand: x, y = Mitte des abgelegten Dings (und des Tippkreises).
 * „neben" gibt es links und rechts der Kiste – beides stimmt.
 */
export const PLAETZE = [
  { id: 'boot', x: 170, y: 168 }, { id: 'wasser', x: 392, y: 178 }, { id: 'auf', x: 545, y: 226 },
  { id: 'neben', x: 378, y: 388 }, { id: 'neben', x: 712, y: 388 }, { id: 'palme', x: 868, y: 402 },
  { id: 'eimer', x: 128, y: 388 }, { id: 'tuch', x: 545, y: 492 },
];

// Wo das Bild unten aufhört (0 bis 100); ohne Eintrag: 90
const UNTERKANTE = { schluessel: 64, banane: 72, fisch: 71, krone: 79, buch: 84, hut: 85, ball: 88, krebs: 85, 'krebs-klein': 81, muschel: 94, 'muschel-klein': 85, flasche: 92 };
// [wie weit es bis zum Boden rückt, wie viel tiefer es dann steckt]: In Boot und Eimer verdeckt die vordere Wand ein Stück. Auf das Tuch schaut man schräg von oben.
const LIEGT = { auf: [1, 0], neben: [1, 0], palme: [1, 0], tuch: [0.4, 0], boot: [1, 11], eimer: [1, 7] };
/** Um so viel muss ein Ding an diesem Platz nach unten rücken, damit es aufliegt und nicht schwebt (Bildkante bei 94). */
export function absenken(ding, platz) {
  const [boden, tief] = LIEGT[platz] || [0, 0];
  return (94 - (UNTERKANTE[ding] || UNTERKANTE[ding.split('-')[0]] || 90)) * 1.04 * boden + tief;
}

// Was das Kind sieht, zählt: Wer den Ball auf die Truhe zieht, meint „auf die Kiste“. [Nummer in PLAETZE, links, oben, rechts, unten]
const FLAECHEN = [[0, 40, 110, 300, 294], [2, 455, 160, 635, 434], [6, 56, 340, 200, 528], [7, 396, 440, 694, 552],
  [3, 300, 320, 455, 440], [4, 635, 320, 775, 440], [5, 775, 262, 1000, 530], [1, 0, 118, 40, 262], [1, 300, 118, 1000, 262]];
/**
 * Nummern der Plätze an einem Punkt, der deutlichste zuerst (leer: daneben). Es können zwei sein:
 * Knapp über der Kiste ist es „auf die Kiste“ und „ins Wasser“ – dann gilt der, der zum Satz passt.
 */
export function plaetzeBei(x, y) {
  const drin = FLAECHEN.filter(([, a, b, c, d]) => x >= a && x <= c && y >= b && y <= d).map(f => f[0]);
  const nah = PLAETZE.map((q, i) => ({ i, d: Math.hypot(q.x - x, q.y - y) })).filter(q => q.d <= 68).sort((a, b) => a.d - b.d).map(q => q.i);
  return [...new Set([...drin, ...nah])];
}

/** Der Strand (1000×560). Dinge kommen in die Gruppen .tu-dinge: so liegen sie wirklich im Boot, im Eimer, im Wasser. */
export function strandSvg() {
  const hier = id => `<g class="tu-dinge" data-ort="${id}"></g>`;
  return `<svg class="tu-strand" viewBox="0 0 1000 560" aria-hidden="true">
    <defs><linearGradient id="tuHimmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcf7"/><stop offset="1" stop-color="#d9f4fb"/></linearGradient></defs>
    <rect width="1000" height="130" fill="url(#tuHimmel)"/>
    <path d="M620 62 q14 -26 40 -14 q22 -24 44 0 q30 -4 30 20 H606 Q604 64 620 62Z" fill="#fff" opacity=".85"/>
    <rect y="118" width="1000" height="180" fill="${SEA}"/>
    <path d="M40 150 q14 -8 28 0 t28 0 M640 160 q14 -8 28 0 t28 0 M300 228 q14 -8 28 0 t28 0 M770 212 q14 -8 28 0 t28 0" fill="none" stroke="#c9f1f8" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 262 Q90 292 190 280 T400 262 T640 272 T1000 238 V560 H0Z" fill="#fffbe9"/>
    <path d="M0 276 Q90 306 190 294 T400 276 T640 286 T1000 252 V560 H0Z" fill="#f8dc8e"/>
    <path d="M250 470 h.1 M300 520 h.1 M760 500 h.1 M950 500 h.1 M330 330 h.1 M640 320 h.1 M60 520 h.1" stroke="#e2b95f" stroke-width="9" stroke-linecap="round"/>
    ${group(`
      <ellipse cx="170" cy="204" rx="126" ry="20" fill="${WOOD2}"/>
    `)}${hier('boot')}${group(`
      <path d="M44 204 Q170 238 296 204 Q288 278 238 290 H102 Q52 278 44 204Z" fill="${WOOD}"/>
      <path d="M50 236 Q170 266 290 236" fill="none" stroke="${WOOD2}" stroke-width="4"/>`)}
    ${hier('wasser')}
    <path d="M318 212 q18 -14 37 0 t37 0 t37 0 t37 0 V236 Q392 248 318 236Z" fill="${SEA}"/>
    <path d="M318 212 q18 -14 37 0 t37 0 t37 0 t37 0" fill="none" stroke="${SEA2}" stroke-width="5" stroke-linecap="round"/>
    ${palm(935, 452, 2.3, -1)}
    <ellipse cx="868" cy="456" rx="96" ry="15" fill="${INK}" opacity=".13"/>${hier('palme')}
    <ellipse cx="545" cy="432" rx="106" ry="13" fill="${INK}" opacity=".16"/>
    ${group(`<path d="M455 338 Q455 276 485 276 H605 Q635 276 635 338Z" fill="#b97a45"/><rect x="455" y="338" width="180" height="92" rx="7" fill="#a3642f"/>
      <path d="M489 278 V428 M601 278 V428" stroke-width="17" stroke-linecap="butt"/><path d="M489 280 V426 M601 280 V426" stroke="${GOLD}" stroke-width="9" stroke-linecap="butt"/>
      <rect x="527" y="322" width="36" height="38" rx="8" fill="${GOLD}"/><circle cx="545" cy="338" r="5" fill="${INK}" stroke="none"/>`)}
    ${hier('auf')}${hier('neben')}
    <ellipse cx="128" cy="522" rx="66" ry="10" fill="${INK}" opacity=".14"/>
    ${group(`<ellipse cx="128" cy="420" rx="68" ry="15" fill="#2a62a3"/>`)}${hier('eimer')}
    ${group(`<path d="M60 420 Q128 448 196 420 L176 514 Q128 530 80 514Z" fill="#2f86d8"/><path d="M84 446 L92 492" stroke="#fff" stroke-width="7" opacity=".5"/>`)}
    ${group(`<path d="M430 476 H660 L692 542 H398Z" fill="#fff7e2"/><path d="M462 476 L438 542 M508 476 L496 542 M582 476 L594 542 M628 476 L652 542" stroke="#f0553f" stroke-width="13" stroke-linecap="butt"/>`)}
    ${hier('tuch')}
    ${PLAETZE.map(p => `<g class="tu-ort" data-ort="${p.id}" transform="translate(${p.x} ${p.y})"><circle class="tu-griff" r="68"/><circle class="tu-ring dunkel" r="50"/><circle class="tu-ring" r="50"/></g>`).join('')}
  </svg>`;
}
