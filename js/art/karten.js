// Balloninsel: Bilder von oben, Zimmer und Pläne, Inseln mit ihren Karten, Kartenzeichen.
// Alles im gleichen Stil wie pictures.js (100er-Raster, dicke Kontur) und aus Daten gezeichnet,
// damit Bild und Plan bzw. Seitenansicht und Karte immer zusammenpassen.
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { palm, balloon } from './world.js';

const G1 = '#45b565', G2 = '#2c8f4b', WOOD = '#b0703f', WOOD2 = '#8a5530', GOLD = '#ffcb3d';
const RED = '#ea4630', SAND = '#f8dc8e', SEA = '#8fe3ec', SEA2 = '#5cc3e6', ROCK = '#aab3bf';
// Bilder von oben in neutralen Farben: Die Farbe darf die Lösung nicht verraten.
const N1 = '#b9c6d3', N2 = '#e6edf3', N3 = '#8b9bab';

const wrap = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
/** Ein 100er-Bild als verschachteltes SVG an einer Stelle einer grösseren Zeichnung. */
const place = (svg, x, y, w, extra = '') => svg.replace(/<svg class="pic"/, `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}" ${extra}`);
const innerOf = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

/* ---------- Dinge von oben (Station 1 und Planzeichen in Station 2) ---------- */

const OBEN = {
  eimer: () => `<circle cx="50" cy="50" r="38" fill="${N1}"/><circle cx="50" cy="50" r="30" fill="${N2}"/>
    <path d="M14 50 H86" stroke-width="5"/><circle cx="14" cy="50" r="4" fill="${N3}"/><circle cx="86" cy="50" r="4" fill="${N3}"/>`,
  // Tasse auf der Untertasse, Henkel rechts wie im Seitenbild
  tasse: () => `<circle cx="50" cy="50" r="45" fill="${N2}"/><path d="M70 42 Q86 42 86 50 Q86 58 70 58" stroke-width="5"/>
    <circle cx="46" cy="50" r="27" fill="${N1}"/><circle cx="46" cy="50" r="19" fill="#fff"/>`,
  topf: () => `<rect x="4" y="44" width="16" height="12" rx="4" fill="${N3}"/><rect x="80" y="44" width="16" height="12" rx="4" fill="${N3}"/>
    <circle cx="50" cy="50" r="34" fill="${N1}"/><circle cx="50" cy="50" r="27" fill="${N2}" stroke-width="2.5"/><circle cx="50" cy="50" r="7" fill="${N3}"/>`,
  ball: () => `<circle cx="50" cy="50" r="36" fill="${N1}"/><path d="M14 50 Q50 32 86 50 M50 14 Q34 50 50 86" stroke="${N3}" stroke-width="5"/>`,
  hut: () => `<circle cx="50" cy="50" r="43" fill="${N1}"/><circle cx="50" cy="50" r="25" fill="${N3}"/><circle cx="50" cy="50" r="19" fill="${N2}"/>`,
  schirm: () => {
    const pts = Array.from({ length: 8 }, (_, k) => [50 + 42 * Math.cos(k * Math.PI / 4 + 0.39), 50 + 42 * Math.sin(k * Math.PI / 4 + 0.39)]);
    return `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${N1}"/>
      ${pts.map(([x, y]) => `<path d="M50 50 L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${N3}" stroke-width="3"/>`).join('')}<circle cx="50" cy="50" r="6" fill="${N3}"/>`;
  },
  baum: () => `<g fill="${N1}"><circle cx="34" cy="40" r="22"/><circle cx="64" cy="36" r="22"/><circle cx="50" cy="64" r="24"/><circle cx="30" cy="64" r="17"/><circle cx="72" cy="62" r="18"/></g>
    <circle cx="50" cy="50" r="22" fill="${N1}" stroke="none"/><path d="M40 48 q6 -6 12 0 M56 62 q6 -6 12 0" stroke="${N3}" stroke-width="3"/>`,
  tisch: () => `<rect x="12" y="24" width="76" height="52" rx="4" fill="${N1}"/><path d="M24 40 H60 M36 58 H78" stroke="${N3}" stroke-width="3"/>`,
  stuhl: () => `<rect x="24" y="32" width="52" height="48" rx="5" fill="${N2}"/><rect x="20" y="16" width="60" height="14" rx="4" fill="${N3}"/>`,
  // quer wie das Seitenbild: Kissen links
  bett: () => `<rect x="4" y="24" width="92" height="52" rx="5" fill="${N2}"/><rect x="9" y="31" width="18" height="38" rx="7" fill="#fff"/>
    <rect x="34" y="24" width="62" height="52" rx="5" fill="${N1}"/><path d="M42 24 V76" stroke="${N3}" stroke-width="3"/>`,
  // Auto, Schiff und Kuh liegen gleich wie im Seitenbild (Auto und Schiff fahren nach rechts, die Kuh schaut nach links):
  // So kippt das Seitenbild ohne Drehung in die Draufsicht.
  auto: () => `<g transform="rotate(90 50 50)"><rect x="26" y="6" width="48" height="88" rx="16" fill="${N1}"/>
    <path d="M32 30 Q50 22 68 30 L64 40 H36Z M34 70 H66 L68 80 Q50 86 32 80Z" fill="${N2}"/><rect x="36" y="42" width="28" height="26" rx="3" fill="${N3}"/></g>`,
  schiff: () => `<g transform="rotate(90 50 50)"><path d="M50 4 Q80 30 76 70 Q74 94 50 96 Q26 94 24 70 Q20 30 50 4Z" fill="${N1}"/>
    <path d="M40 30 V88 M60 30 V88" stroke="${N3}" stroke-width="2.5"/><path d="M26 50 H74" stroke-width="6"/><circle cx="50" cy="50" r="7" fill="${N3}"/></g>`,
  kuh: () => `<path d="M88 50 Q96 46 98 38" stroke-width="3"/><path d="M22 38 Q24 28 15 25 M22 62 Q24 72 15 75" stroke-width="4"/>
    <ellipse cx="29" cy="33" rx="4" ry="6.5" fill="${N1}"/><ellipse cx="29" cy="67" rx="4" ry="6.5" fill="${N1}"/>
    <ellipse cx="58" cy="50" rx="33" ry="22" fill="${N2}"/><ellipse cx="20" cy="50" rx="14" ry="11" fill="${N2}"/>
    <path d="M42 34 Q54 30 56 42 Q50 52 40 46Z M66 54 Q80 50 84 60 Q76 68 64 64Z" fill="${N3}" stroke="none"/><path d="M10 45 V47 M10 53 V55" stroke-width="3"/>`,
  // Im Seitenbild sieht man den Giebel: Der First läuft also von vorne nach hinten, der Kamin steht rechts davon.
  haus: () => `<rect x="14" y="12" width="72" height="76" fill="${N1}"/><path d="M50 12 V88" stroke-width="4"/>
    <path d="M32 12 V88 M68 12 V88" stroke="${N3}" stroke-width="2.5"/><rect x="62" y="24" width="13" height="13" fill="${N3}"/>`,
  // Nur als Planzeichen im Zimmer
  kiste: () => `<rect x="14" y="26" width="72" height="48" rx="4" fill="${N1}"/><path d="M30 26 V74 M70 26 V74" stroke="${N3}" stroke-width="6"/><rect x="45" y="64" width="10" height="10" rx="2" fill="${N3}"/>`,
  lampe: () => `<circle cx="50" cy="50" r="32" fill="${N2}"/><circle cx="50" cy="50" r="20" fill="none" stroke="${N3}" stroke-width="3"/><circle cx="50" cy="50" r="8" fill="${N3}"/>`,
  blume: () => `${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="24" rx="11" ry="20" transform="rotate(${a} 50 50)" fill="${N1}"/>`).join('')}<circle cx="50" cy="50" r="16" fill="${N3}"/>`,
};
export const obenSvg = k => wrap(OBEN[k]());

// Die Kuh ganz von der Seite (pictures.js zeigt nur ihren Kopf): Rücken und Flecken wie von oben, der Kopf links.
export const kuhSeite = () => `<path d="M88 44 Q97 54 94 70" stroke-width="3"/><path d="M92 68 q-1 8 3 9 q4 -3 1 -10Z" fill="#4a4a55" stroke-width="2"/>
  <path d="M38 64 V91 M50 66 V91 M74 66 V91 M86 62 V91" stroke-width="8"/><path d="M38 66 V88 M50 66 V88 M74 66 V88 M86 62 V88" stroke="#fff" stroke-width="3.5"/>
  <path d="M66 70 Q67 79 74 78 Q80 77 79 69Z" fill="#ffb3c6" stroke-width="2.5"/>
  <path d="M30 46 Q32 34 46 35 H80 Q91 36 91 48 V60 Q90 71 78 71 H46 Q31 71 30 58Z" fill="#fff"/>
  <path d="M42 35 H60 Q62 48 52 50 Q42 48 42 35Z M70 71 Q68 57 80 54 Q90 54 91 60 Q90 71 78 71Z" fill="#4a4a55" stroke="none"/>
  <path d="M30 46 Q32 34 46 35 H80 Q91 36 91 48 V60 Q90 71 78 71 H46 Q31 71 30 58Z"/>
  <path d="M18 24 Q12 18 14 11 M30 24 Q36 18 34 11" stroke-width="4"/><path d="M33 31 Q42 27 44 33 Q40 40 33 37Z" fill="#fff" stroke-width="2.5"/>
  <path d="M14 27 Q25 18 35 28 Q39 44 30 54 Q18 59 11 50 Q9 37 14 27Z" fill="#fff"/><path d="M11 50 Q8 43 14 41 Q24 40 29 46 Q29 56 20 57 Q13 56 11 50Z" fill="#ffb3c6"/>
  <circle cx="22" cy="34" r="3" fill="${INK}" stroke="none"/><circle cx="15" cy="49" r="1.8" fill="${INK}" stroke="none"/>`;
export const seiteSvg = k => (k === 'kuh' ? wrap(kuhSeite()) : picture(k));

/**
 * Ein Ding als Würfel mit zwei Seiten: vorne das Seitenbild, obendrauf die Draufsicht. Mit der Klasse „oben“ kippt er
 * nach vorne, und man sieht das Ding von oben (css/app.css, .geo-kipp).
 */
export const kippHtml = (k, oben = false) => `<div class="geo-kipp${oben ? ' oben' : ''}"><div class="geo-kipp-box"><div class="geo-kipp-seite">${seiteSvg(k)}</div><div class="geo-kipp-oben">${obenSvg(k)}</div></div></div>`;

// Station 1: welche Dinge. round: von oben rund – ähnliche Dinge für schwerere Aufgaben.
export const DINGE = {
  eimer: { round: true }, tasse: { round: true }, topf: { round: true }, ball: { round: true }, hut: { round: true },
  schirm: { round: true }, baum: { round: true }, tisch: {}, stuhl: {}, bett: {}, auto: {}, schiff: {}, kuh: {}, haus: {},
};
// Dinge, die von oben überraschen – eines davon kommt schon in den leichten Aufgaben vor.
export const UEBERRASCHUNG = ['kuh', 'schirm', 'baum', 'haus'];

/** Kleiner Ballon mit gepunkteten Blicklinien nach unten: „Wir schauen von oben.“ */
export function lookDownSvg() {
  return `<svg class="geo-look" viewBox="0 0 120 150" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M44 66 L22 140 M60 70 V140 M76 66 L98 140" fill="none" stroke="#2f86d8" stroke-width="4" stroke-dasharray="2 9"/>
    ${balloon(60, 2, 0.4)}</g></svg>`;
}

/* ---------- Station 2: Zimmer und Plan ---------- */

// Plätze im Zimmer: vier Spalten, zwei Reihen (hinten an der Wand, vorne). x, y von 0 bis 1.
export const SLOTS = [0.14, 0.38, 0.62, 0.86].flatMap(x => [0.3, 0.75].map(y => ({ x, y })));
export const MOEBEL = ['bett', 'tisch', 'stuhl', 'kiste', 'lampe', 'blume'];
export const KLEIN = ['ball', 'katze', 'hut', 'schuh'];

/** Wo ein Platz im Zimmerbild liegt (Boden in Schrägsicht) und wie gross Dinge dort sind. */
function roomPos({ x, y }) {
  const half = 160 + y * 40;
  return { sx: 200 + (x - 0.5) * 2 * half, sy: 100 + y * 150, s: 0.62 + 0.5 * y };
}
const planPos = ({ x, y }) => ({ px: 20 + x * 360, py: 20 + y * 220 });

/**
 * Das Zimmer von schräg vorne, wie ein Puppenhaus. room: { items: [{ k, slot }], small: [{ k, slot }] }.
 * mark: k, das leuchten soll (Hilfe).
 */
export function roomSvg(room) {
  const things = [...room.items.map(it => ({ ...it, big: true })), ...(room.small || [])]
    .map(it => ({ ...it, ...roomPos(SLOTS[it.slot]) }))
    .sort((a, b) => a.sy - b.sy);
  const planks = [0.2, 0.4, 0.6, 0.8].map(t => {
    const y = 100 + t * 150;
    return `<path d="M${(40 - t * 40).toFixed(0)} ${y} H${(360 + t * 40).toFixed(0)}" stroke="#c48a55" stroke-width="2"/>`;
  }).join('');
  return `<svg class="geo-room-svg" viewBox="0 0 400 260" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect x="40" y="2" width="320" height="98" fill="#fde9bd"/>
    <path d="M2 2 H40 V100 L2 250Z" fill="#f6d9a0"/><path d="M398 2 H360 V100 L398 250Z" fill="#f6d9a0"/>
    <path d="M40 100 H360 L398 250 H2Z" fill="#e0b27a"/>${planks}
    <g class="geo-anker"><rect x="106" y="20" width="60" height="50" rx="3" fill="#9fdcf0"/><path d="M136 20 V70 M106 45 H166" stroke-width="3"/></g>
    <g class="geo-anker"><rect x="266" y="28" width="48" height="72" rx="3" fill="${WOOD}"/><circle cx="306" cy="66" r="3" fill="${GOLD}"/></g>
    ${things.map(t => {
      const w = (t.big ? 104 : 58) * t.s;
      return `<g class="geo-thing" data-k="${t.k}">${place(picture(t.k), t.sx - w / 2, t.sy - w * 0.86, w)}</g>`;
    }).join('')}
  </g></svg>`;
}

/**
 * Der Plan von oben. Möbel als Planzeichen, kleine Dinge als gleiche Punkte.
 * opts.hide: Möbel, das (noch) fehlt · opts.empty: Plätze, die als gestrichelte Lücke erscheinen (zum Hineinlegen).
 * opts.gedreht: Der Plan liegt verkehrt herum (halbe Drehung) – Tür und Fenster zeigen, wie er gehört.
 * Antippbar ist alles mit data-k (Möbel und Punkte) bzw. data-slot (Lücken).
 */
export function planSvg(room, { hide = null, empty = [], dots = true, gedreht = false } = {}) {
  const items = room.items.filter(it => it.k !== hide).map(it => {
    const { px, py } = planPos(SLOTS[it.slot]);
    return `<g class="geo-spot" data-k="${it.k}"><circle cx="${px}" cy="${py}" r="40" fill="transparent" stroke="none"/>${place(obenSvg(it.k), px - 36, py - 36, 72)}</g>`;
  }).join('');
  const smalls = dots ? (room.small || []).map(it => {
    const { px, py } = planPos(SLOTS[it.slot]);
    return `<g class="geo-spot geo-dot" data-k="${it.k}"><circle cx="${px}" cy="${py}" r="36" fill="transparent" stroke="none"/><circle cx="${px}" cy="${py}" r="13" fill="${N3}"/></g>`;
  }).join('') : '';
  const holes = empty.map(slot => {
    const { px, py } = planPos(SLOTS[slot]);
    return `<g class="geo-spot geo-hole" data-slot="${slot}"><rect x="${px - 38}" y="${py - 38}" width="76" height="76" rx="10" fill="#fff" fill-opacity=".55" stroke="${N3}" stroke-width="3" stroke-dasharray="6 7"/></g>`;
  }).join('');
  return `<svg class="geo-plan-svg" viewBox="0 0 400 260" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"${gedreht ? ' transform="rotate(180 200 130)"' : ''}>
    <rect x="16" y="16" width="368" height="228" rx="4" fill="#fffaf0" stroke-width="8"/>
    <g class="geo-anker"><path d="M98 16 H158" stroke="#9fdcf0" stroke-width="8"/><path d="M98 12 H158 M98 20 H158" stroke-width="2"/></g>
    <g class="geo-anker"><path d="M280 16 H322" stroke="#fffaf0" stroke-width="10"/><path d="M280 16 V58 M280 58 A42 42 0 0 0 322 16" fill="none" stroke-width="2.5"/></g>
    ${holes}${items}${smalls}
  </g></svg>`;
}

/** Ein Planzeichen allein (das Möbel, das in den Plan gelegt werden soll). */
export const pieceSvg = k => obenSvg(k);
export { planPos };

/* ---------- Station 3: Insel von der Seite und von oben ---------- */

const leuchtturm = () => `<path d="M38 92 L42 30 H58 L62 92Z" fill="#fff"/><path d="M41 46 H59 L60 58 H40Z M39.5 70 H60.5 L61.5 82 H38.5Z" fill="${RED}" stroke="none"/>
  <path d="M38 92 L42 30 H58 L62 92Z" fill="none"/><rect x="40" y="18" width="20" height="12" rx="2" fill="#ffe07a"/><path d="M38 18 L50 6 L62 18Z" fill="${RED}"/>`;
const seitenBild = k => k === 'turm' ? wrap(leuchtturm()) : picture(k);

// Was auf der Insel stehen kann: Seitenbild aus pictures.js (palme, haus, stein, kiste, tanne) bzw. Leuchtturm; Zeichen von oben farbig.
export const INSELDINGE = ['palme', 'haus', 'turm', 'stein', 'kiste', 'tanne'];
const KARTE = {
  palme: () => `${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="26" rx="10" ry="24" transform="rotate(${a} 50 50)" fill="${G1}"/>`).join('')}<circle cx="50" cy="50" r="8" fill="${WOOD2}"/>`,
  haus: () => `<rect x="20" y="18" width="60" height="64" fill="${RED}"/><path d="M50 18 V82" stroke-width="4"/><rect x="61" y="28" width="12" height="12" fill="${WOOD2}"/>`,
  turm: () => `<circle cx="50" cy="50" r="34" fill="#fff"/><circle cx="50" cy="50" r="24" fill="${RED}"/><circle cx="50" cy="50" r="11" fill="#ffe07a"/>`,
  stein: () => `<path d="M16 60 Q12 30 40 22 Q70 14 84 40 Q92 66 70 80 Q40 92 16 60Z" fill="${ROCK}"/><path d="M40 40 L50 52 L44 62" stroke="#7d8794" stroke-width="3"/>`,
  kiste: () => `<rect x="18" y="28" width="64" height="44" rx="4" fill="#b97a45"/><path d="M34 28 V72 M66 28 V72" stroke="${GOLD}" stroke-width="6"/>`,
  tanne: () => `<path d="M50 8 L60 30 L80 24 L70 44 L92 50 L70 56 L80 76 L60 70 L50 92 L40 70 L20 76 L30 56 L8 50 L30 44 L20 24 L40 30Z" fill="${G2}"/><circle cx="50" cy="50" r="6" fill="${WOOD2}"/>`,
};

/** Insel von der Seite (vom Meer aus). things: [{ k, x, y }] mit x, y von 0 bis 1 (y: 0 hinten, 1 vorne). */
export function panoramaSvg(things, cls = '') {
  const items = [...things].sort((a, b) => a.y - b.y).map(t => {
    const sx = 50 + t.x * 300, u = (sx - 20) / 360;
    const ground = 135 - 130 * u * (1 - u) + t.y * 10;
    const w = 62 * (0.85 + t.y * 0.3);
    return `<g class="geo-thing" data-k="${t.k}">${place(seitenBild(t.k), sx - w / 2, ground - w * 0.92, w)}</g>`;
  }).join('');
  return `<svg class="geo-pano-svg ${cls}" viewBox="0 0 400 170" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect x="0" y="0" width="400" height="170" fill="#dff4fb" stroke="none"/>
    <rect x="0" y="128" width="400" height="42" fill="${SEA2}" stroke="none"/>
    <path d="M20 140 Q200 50 380 140Z" fill="${SAND}"/>
    ${items}
    <path d="M30 154 q10 -6 20 0 M300 160 q10 -6 20 0 M180 158 q10 -6 20 0" fill="none" stroke="#fff" stroke-width="3"/>
  </g></svg>`;
}

/** Was man vom Boot aus sieht: s = vom vorderen Ufer, n = von hinten, w = von links, o = von rechts. x wächst nach rechts, y nach vorne. */
export const vomBoot = (things, von) => things.map(t => ({ ...t, ...{ s: { x: t.x, y: t.y }, n: { x: 1 - t.x, y: 1 - t.y }, o: { x: 1 - t.y, y: t.x }, w: { x: t.y, y: 1 - t.x } }[von] }));

const BOOT_ORT = { s: [200, 240, 0], n: [200, 20, 180], w: [28, 130, 90], o: [372, 130, -90] };
/** Wo ein Ding auf der Karte steht. Mit Boot ist die Insel etwas kleiner, damit es ganz im Wasser schwimmt. */
const KLEINER = 0.8;
const inselOrt = (t, boot) => (boot ? [200 + (60 + t.x * 280 - 200) * KLEINER, 130 + (66 + t.y * 128 - 130) * KLEINER] : [60 + t.x * 280, 78 + t.y * 104]);
/** Unter welchem Winkel (Grad, von links nach rechts) Koko die Dinge vom Boot aus sieht. */
export function blickwinkel(things, von) {
  const [bx, by] = BOOT_ORT[von], vor = { s: [0, -1], n: [0, 1], w: [1, 0], o: [-1, 0] }[von], rechts = { s: [1, 0], n: [-1, 0], w: [0, 1], o: [0, -1] }[von];
  return things.map(t => { const [x, y] = inselOrt(t, von), dx = x - bx, dy = y - by; return { k: t.k, grad: Math.atan2(dx * rechts[0] + dy * rechts[1], dx * vor[0] + dy * vor[1]) * 180 / Math.PI }; }).sort((a, b) => a.grad - b.grad);
}
/** Kokos Boot am Ufer; gepunktete Linien zeigen, wohin Koko schaut. */
const bootAufKarte = von => { const [x, y, d] = BOOT_ORT[von]; return `<g transform="translate(${x} ${y}) rotate(${d})"><path d="M-20 -22 L-64 -92 M0 -26 V-96 M20 -22 L64 -92" fill="none" stroke="#2f86d8" stroke-width="4.5" stroke-dasharray="2 10"/>
  <path d="M-34 -8 Q0 -30 34 -8 Q0 16 -34 -8Z" fill="${WOOD}"/><circle cy="-8" r="11" fill="${RED}"/><path d="M-5 -17 L0 -27 L5 -17Z" fill="${GOLD}" stroke-width="2.5"/></g>`; };

/**
 * Ein Tisch von vorne mit Dingen darauf – und derselbe Tisch von oben (grau, wie bei „Von oben“).
 * Haben die Dinge ein y (0 hinten, 1 vorne), stehen sie in zwei Reihen: Dann sieht man schräg auf die Tischplatte.
 */
export function tischSvg(things) {
  const reihen = things.some(t => t.y !== undefined);
  const platte = reihen ? `<path d="M52 150 V188 M348 150 V188" stroke-width="16"/><path d="M52 152 V186 M348 152 V186" stroke="${WOOD}" stroke-width="9"/><path d="M62 74 H338 L386 152 H14Z" fill="#c98f58"/><path d="M14 152 H386 V166 H14Z" fill="${WOOD}"/>`
    : `<path d="M52 132 V186 M348 132 V186" stroke-width="16"/><path d="M52 134 V184 M348 134 V184" stroke="${WOOD}" stroke-width="9"/><rect x="16" y="118" width="368" height="20" rx="6" fill="${WOOD}"/>`;
  const bild = t => {
    if (!reihen) return place(seiteSvg(t.k), 58 + t.x * 284 - 37, 42, 78);
    const w = t.y ? 76 : 58, mx = t.y ? 48 + t.x * 304 : 84 + t.x * 232;
    return place(seiteSvg(t.k), mx - w / 2, (t.y ? 148 : 96) - w * 0.92, w);
  };
  return `<svg class="geo-pano-svg" viewBox="0 0 400 190" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect width="400" height="190" fill="#fdeccb" stroke="none"/>${platte}
    ${[...things].sort((p, q) => (p.y || 0) - (q.y || 0)).map(t => `<g class="geo-thing" data-k="${t.k}">${bild(t)}</g>`).join('')}</g></svg>`;
}
export function tischObenSvg(things) {
  const reihen = things.some(t => t.y !== undefined), w = reihen ? 68 : 84;
  return `<svg class="geo-imap-svg" viewBox="0 0 400 190" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect width="400" height="190" fill="#f3ead6" stroke="none"/><rect x="14" y="${reihen ? 12 : 26}" width="372" height="${reihen ? 166 : 138}" rx="10" fill="#dcb98c"/>
    ${things.map(t => `<g class="geo-thing" data-k="${t.k}">${place(obenSvg(t.k), 58 + t.x * 284 - w / 2, (reihen ? (t.y ? 136 : 54) : 95) - w / 2, w)}</g>`).join('')}</g></svg>`;
}

/** Dieselbe Insel von oben als Karte. boot: von welcher Seite Koko schaut (s, n, w, o). */
export function islandMapSvg(things, cls = '', boot = null) {
  const size = things.length > 4 ? 62 : things.length > 3 ? 72 : 86;
  const items = things.map(t => {
    const [mx, my] = inselOrt(t, boot), w = boot ? size * 0.92 : size;
    return `<g class="geo-thing" data-k="${t.k}">${place(wrap(KARTE[t.k]()), mx - w / 2, my - w / 2, w)}</g>`;
  }).join('');
  return `<svg class="geo-imap-svg ${cls}" viewBox="0 0 400 260" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect x="0" y="0" width="400" height="260" fill="${SEA}" stroke="none"/>
    <path d="M30 130 Q30 30 200 28 Q370 30 370 130 Q370 232 200 234 Q30 232 30 130Z" fill="${SAND}"${boot ? ` transform="translate(${200 * (1 - KLEINER)} ${130 * (1 - KLEINER)}) scale(${KLEINER})"` : ''}/>
    <path d="M60 120 q8 -4 16 0 M300 170 q8 -4 16 0" stroke="#e9bf62" stroke-width="3" fill="none"/>
    ${items}${boot ? bootAufKarte(boot) : ''}
  </g></svg>`;
}

/**
 * Ein Berg von oben: der Schnee mitten auf dem Gipfel, davon laufen Grate nach aussen; die eine Seite liegt im Schatten.
 * (Für die Lebensraum-Karte und die Täler.)
 */
export function gipfelOben(x, y, r) {
  // Grate: Winkel in Grad und Länge. Zwischen zwei Graten liegt ein Tal, dort reicht der Fels weniger weit hinaus.
  const grate = [[-100, 1], [-38, 1.12], [22, 0.95], [88, 1.1], [150, 1], [205, 1.14]];
  const at = (deg, d) => { const a = deg * Math.PI / 180; return [x + Math.cos(a) * d * r * 1.08, y + Math.sin(a) * d * r * 0.95].map(v => v.toFixed(1)).join(' '); };
  const next = i => (i + 1 < grate.length ? grate[i + 1] : [grate[0][0] + 360, grate[0][1]]);
  const mid = i => (grate[i][0] + next(i)[0]) / 2;
  const shade = deg => { const c = Math.cos((deg + 135) * Math.PI / 180); return c > 0.45 ? '#c3cfe2' : c > -0.35 ? '#8fa3c0' : '#6379a0'; };
  const facets = grate.map(([d, l], i) => `<path d="M${x} ${y} L${at(d, l)} L${at(mid(i), 0.8)}Z" fill="${shade((d + mid(i)) / 2)}"/><path d="M${x} ${y} L${at(mid(i), 0.8)} L${at(...next(i))}Z" fill="${shade((mid(i) + next(i)[0]) / 2)}"/>`).join('');
  const ring = (a, b) => grate.map(([d, l], i) => `${at(d, l * a)} L${at(mid(i), b)}`).join(' L');
  return `<g stroke="none">${facets}</g>${grate.map(([d, l]) => `<path d="M${x} ${y} L${at(d, l * 0.92)}" stroke="#4d6086" stroke-width="2.5"/>`).join('')}
    <path d="M${ring(0.46, 0.24)}Z" fill="#fff" stroke="none"/><path d="M${ring(1, 0.8)}Z" fill="none"/>`;
}

/* ---------- Station 4: Kartenzeichen ---------- */

const tree = (x, y, s = 1, fill = G2) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-8" width="6" height="10" fill="${WOOD2}"/><path d="M0 -44 L14 -20 H8 L18 -6 H-18 L-8 -20 H-14Z" fill="${fill}"/></g>`;

const ZEICHEN = {
  wald: () => `<path d="M12 30 Q10 10 34 12 Q60 4 78 16 Q94 30 88 56 Q92 84 64 88 Q36 96 18 80 Q4 60 12 30Z" fill="#b8e0a0"/>
    ${[[30, 30], [54, 24], [72, 40], [36, 56], [60, 60], [44, 78], [72, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${G2}" stroke-width="2.5"/>`).join('')}`,
  see: () => `<path d="M14 46 Q12 18 44 16 Q80 14 86 44 Q92 78 56 84 Q18 88 14 46Z" fill="${SEA2}"/>`,
  fluss: () => `<path d="M10 92 Q30 70 46 56 Q62 42 54 26 Q48 14 62 4" fill="none" stroke-width="16"/><path d="M10 92 Q30 70 46 56 Q62 42 54 26 Q48 14 62 4" fill="none" stroke="${SEA2}" stroke-width="9"/>`,
  haus: () => `<rect x="34" y="34" width="32" height="32" fill="${RED}" stroke-width="4"/>`,
  dorf: () => `${[[14, 20], [52, 12], [70, 46], [30, 54], [56, 72]].map(([x, y]) => `<rect x="${x}" y="${y}" width="22" height="22" fill="${RED}" stroke-width="3.5"/>`).join('')}`,
  berg: () => `<path d="M10 82 L50 16 L90 82Z" fill="#c9a27a"/><path d="M38 36 L50 16 L62 36 Q56 32 50 38 Q44 32 38 36Z" fill="#fff"/><path d="M50 16 L46 82 M50 16 L68 82" stroke="#9a7650" stroke-width="2.5"/>`,
  bruecke: () => `<path d="M42 0 V100 M58 0 V100" stroke="none"/><rect x="38" y="0" width="24" height="100" fill="${SEA2}" stroke="none"/>
    <rect x="0" y="40" width="100" height="20" fill="#fff"/><path d="M0 40 H100 M0 60 H100" stroke-width="3.5"/>
    <path d="M30 32 Q34 40 30 40 M30 68 Q34 60 30 60 M70 32 Q66 40 70 40 M70 68 Q66 60 70 60" stroke-width="3.5" fill="none"/>`,
  strasse: () => `<path d="M0 64 Q40 60 54 44 Q66 30 100 30" fill="none" stroke-width="20"/><path d="M0 64 Q40 60 54 44 Q66 30 100 30" fill="none" stroke="#ffe08a" stroke-width="12"/>`,
  bahn: () => `<path d="M4 76 Q50 30 96 24" fill="none" stroke-width="6"/>${[[16, 66], [32, 52], [50, 41], [68, 32], [86, 27]].map(([x, y]) => `<path d="M${x - 4} ${y - 7} L${x + 4} ${y + 7}" stroke-width="3.5"/>`).join('')}`,
  kirche: () => `<rect x="36" y="44" width="28" height="28" fill="${INK}"/><path d="M50 16 V42 M40 26 H60" stroke-width="6"/>`,
};
/** Zeichen für die Wege. Das Dorf (mehrere Häuser) gibt es nur auf den Karten der Täler. */
export const ZEICHEN_ARTEN = Object.keys(ZEICHEN).filter(k => k !== 'dorf');
export const zeichenSvg = k => wrap(ZEICHEN[k]());

/** Ein Weg von links nach rechts mit Kartenzeichen darauf: Koko am Anfang, ein Fähnchen am Ende. */
export function zeichenWegSvg(folge) {
  const w = 120 + folge.length * 116 + 60;
  return `<svg class="geo-zw-svg" viewBox="0 0 ${w} 112" aria-hidden="true"><rect width="${w}" height="112" fill="#f4f1e4"/><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none">
    <path d="M56 56 H${w - 34}" stroke="#c9a56a" stroke-width="7" stroke-dasharray="2 14"/>
    <circle cx="44" cy="56" r="25" fill="#fff"/><circle cx="44" cy="54" r="15" fill="${RED}"/><path d="M38 58 L44 68 L50 58Z" fill="${GOLD}" stroke-width="2.5"/><circle cx="38" cy="50" r="2.6" fill="${INK}" stroke="none"/><circle cx="50" cy="50" r="2.6" fill="${INK}" stroke="none"/>
    ${folge.map((k, i) => `<g class="geo-zw" data-k="${k}"><rect x="${90 + i * 116}" y="8" width="96" height="96" rx="12" fill="#fffdf4"/>${place(zeichenSvg(k), 98 + i * 116, 16, 80)}</g>`).join('')}
    <path d="M${w - 34} 92 V22" stroke-width="5"/><path d="M${w - 34} 22 L${w - 8} 33 L${w - 34} 45Z" fill="${GOLD}"/></g></svg>`;
}

export { palm };
