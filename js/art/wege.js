// Balloninsel, Gebiet Dschungel: Wegkarten, Quartierplan (Schulweg), Lebensraum-Karten und Tiere.
// Karten werden aus Daten gezeichnet (js/content/geowege.js); Koko als Spielstein und die Fussspuren
// legt das Spiel selbst darüber (js/games/geo.js).
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { palm, fir } from './world.js';
import { obenSvg, gipfelOben } from './karten.js';
import { onEdge } from '../content/geowege.js';

const G1 = '#45b565', G2 = '#2c8f4b', WOOD = '#b0703f', WOOD2 = '#8a5530', GOLD = '#ffcb3d';
const RED = '#ea4630', LAKE = '#5cc3e6', ROCK = '#aab3bf';

const wrap = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
const place = (svg, x, y, w) => svg.replace(/<svg class="pic"/, `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}"`);
const group = inner => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;

/* ---------- Orientierungspunkte und Ziele (je ein 100er-Bild) ---------- */

const ORTE = {
  palme: () => palm(48, 96, 0.52),
  felsen: () => `<path d="M10 90 Q6 62 30 50 Q52 30 76 48 Q96 62 90 90Z" fill="${ROCK}"/><path d="M44 50 L52 64 L46 74" stroke="#7d8794" stroke-width="3"/>`,
  brunnen: () => `<path d="M24 56 V30 M76 56 V30" stroke="${WOOD2}" stroke-width="6"/><path d="M16 32 L50 12 L84 32Z" fill="${RED}"/>
    <path d="M14 56 H86 V88 Q50 96 14 88Z" fill="#c9ccd3"/><path d="M14 70 H86 M32 56 V90 M50 56 V94 M68 56 V90" stroke="#9aa3ad" stroke-width="2.5"/>
    <ellipse cx="50" cy="56" rx="36" ry="7" fill="${LAKE}"/>`,
  kapelle: () => `<rect x="24" y="50" width="52" height="42" fill="#fff"/><path d="M18 52 L50 26 L82 52Z" fill="${WOOD}"/>
    <path d="M50 26 V10 M44 15 H56" stroke-width="3"/><rect x="42" y="66" width="16" height="26" rx="8" fill="${WOOD2}"/>`,
  tanne: () => fir(50, 96, 0.92),
  kuh: () => picture('kuh').replace(/^<svg[^>]*><g[^>]*>/, '').replace(/<\/g><\/svg>$/, ''),
  huette: () => `<rect x="18" y="50" width="64" height="42" fill="#fde9bd"/><path d="M8 52 L50 16 L92 52Z" fill="${RED}"/><rect x="42" y="64" width="16" height="28" rx="2" fill="${WOOD}"/>`,
  turm: () => `<rect x="32" y="26" width="36" height="68" fill="#d9d2c4"/><path d="M28 26 H72 V12 H64 V20 H56 V12 H44 V20 H36 V12 H28Z" fill="#d9d2c4"/>
    <rect x="43" y="40" width="14" height="18" rx="7" fill="${INK}"/><rect x="42" y="72" width="16" height="22" rx="2" fill="${WOOD}"/>`,
  hoehle: () => `<path d="M6 94 Q8 22 50 18 Q92 22 94 94Z" fill="#9c8eba"/><path d="M28 94 Q28 50 50 48 Q72 50 72 94Z" fill="${INK}"/>`,
  zelt: () => `<path d="M8 92 L50 14 L92 92Z" fill="#f08a2c"/><path d="M50 14 L36 92 H64Z" fill="#ffcb3d"/><path d="M50 14 L50 92" stroke-width="3"/>`,
  schatz: () => picture('kiste').replace(/^<svg[^>]*><g[^>]*>/, '').replace(/<\/g><\/svg>$/, ''),
  bruecke: () => `<path d="M0 46 Q30 56 50 52 T100 58 V100 H0Z" fill="${LAKE}"/><rect x="6" y="40" width="88" height="34" rx="4" fill="${WOOD}"/>
    <path d="M24 40 V74 M42 40 V74 M60 40 V74 M78 40 V74" stroke="${WOOD2}" stroke-width="3"/><path d="M2 38 H98 M2 76 H98" stroke-width="6"/>`,
  // das Ziel, das Koko nicht verrät
  frage: () => `<path d="M30 34 Q30 12 51 12 Q72 12 72 32 Q72 46 58 52 Q51 55 51 66" stroke="${INK}" stroke-width="20"/><path d="M30 34 Q30 12 51 12 Q72 12 72 32 Q72 46 58 52 Q51 55 51 66" stroke="${GOLD}" stroke-width="12"/>
    <circle cx="51" cy="87" r="8" fill="${GOLD}"/>`,
  // Schulweg
  streifen: () => `<rect x="2" y="30" width="96" height="44" fill="#b9bec6"/><path d="M2 30 H98 M2 74 H98" stroke-width="3"/>
    ${[14, 32, 50, 68, 86].map(x => `<rect x="${x - 6}" y="34" width="12" height="36" fill="#ffc400" stroke="none"/>`).join('')}`,
  haus: () => `<rect x="18" y="48" width="64" height="44" fill="#fde9bd"/><path d="M8 50 L50 14 L92 50Z" fill="#2f86d8"/>
    <rect x="42" y="64" width="16" height="28" rx="2" fill="${WOOD}"/><path d="M50 36 q-8 -8 0 -12 q8 4 0 12Z" fill="#ff6f91" stroke-width="2.5"/>`,
  schule: () => `<rect x="8" y="40" width="84" height="52" fill="#ffe0a3"/><path d="M4 42 L50 18 L96 42Z" fill="${RED}"/>
    <rect x="42" y="64" width="16" height="28" fill="${WOOD}"/><rect x="16" y="52" width="16" height="14" fill="#9fdcf0"/><rect x="68" y="52" width="16" height="14" fill="#9fdcf0"/>
    <circle cx="50" cy="34" r="6" fill="${GOLD}"/><path d="M50 18 V4" stroke-width="3"/><rect x="50" y="4" width="16" height="10" fill="#e8312a"/>`,
  spielplatz: () => `<path d="M14 92 L30 40 H44 L70 92" fill="none" stroke="#2f86d8" stroke-width="6"/><path d="M30 40 H44 V60 H30Z" fill="#ffcb3d"/>
    <path d="M60 30 V92 M90 30 V92 M56 30 H94" stroke="${WOOD2}" stroke-width="5"/><path d="M68 30 V66 M82 30 V66" stroke-width="2.5"/><rect x="64" y="64" width="22" height="6" fill="${RED}"/>`,
  baeckerei: () => `<rect x="10" y="38" width="80" height="54" fill="#fde9bd"/><path d="M6 40 H94 L86 26 H14Z" fill="#f08a2c"/>
    <path d="M14 30 H86" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/><rect x="18" y="54" width="34" height="24" fill="#9fdcf0"/><rect x="60" y="54" width="20" height="38" fill="${WOOD}"/>
    <path d="M24 70 Q35 56 46 70 Q35 64 24 70Z" fill="#d99a52" stroke-width="2.5"/>`,
};
export const ortSvg = k => wrap(ORTE[k]());

/* ---------- Wegkarten ---------- */

const bush = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s.toFixed(2)})"><path d="M-28 0 Q-36 -18 -18 -22 Q-10 -38 6 -30 Q26 -34 28 -14 Q34 0 24 0Z" fill="#6fbf5e" stroke-width="3"/></g>`;
const flowers = (x, y) => [[0, 0, '#ff6f91'], [22, -8, GOLD], [12, 14, '#fff']]
  .map(([dx, dy, c]) => `<circle cx="${x + dx}" cy="${y + dy}" r="7" fill="${c}" stroke-width="2.5"/>`).join('');

const edgeD = e => `M${e.a[0]} ${e.a[1]} Q${e.c[0]} ${e.c[1]} ${e.b[0]} ${e.b[1]}`;
const riverD = pts => `M${pts[0]} ${pts[1]}` + Array.from({ length: (pts.length - 2) / 4 }, (_, i) => ` Q${pts.slice(2 + i * 4, 6 + i * 4).join(' ')}`).join('');

function bridgeAt(e, t) {
  const p = onEdge(e, t), deg = Math.atan2(p.dy, p.dx) * 180 / Math.PI;
  return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)})"><rect x="-42" y="-19" width="84" height="38" rx="4" fill="${WOOD}"/>
    ${[-26, -9, 8, 25].map(k => `<path d="M${k} -19 V19" stroke="${WOOD2}" stroke-width="3"/>`).join('')}<path d="M-46 -21 H46 M-46 21 H46" stroke-width="6"/></g>`;
}

/**
 * Eine Dschungel-Wegkarte. map: { edges: [{ a, b, c, lm, bridge }], places: [{ k, x, y }], river }.
 * Die Orientierungspunkte stehen neben dem Weg; class geo-lm + data-k, damit die Hilfe sie leuchten lassen kann.
 */
export function wegMapSvg(map) {
  const roads = map.edges.map(e => `<path d="${edgeD(e)}" fill="none" stroke="${INK}" stroke-width="34"/>`).join('')
    + map.edges.map(e => `<path d="${edgeD(e)}" fill="none" stroke="#f3d79a" stroke-width="25"/>`).join('');
  const river = map.river ? `<path d="${riverD(map.river)}" fill="none" stroke="${INK}" stroke-width="62"/><path d="${riverD(map.river)}" fill="none" stroke="${LAKE}" stroke-width="52"/>` : '';
  const bridges = map.edges.filter(e => e.bridge).map(e => bridgeAt(e, e.bridge)).join('');
  const lms = map.edges.filter(e => e.lm).map(e => `<g class="geo-lm" data-k="${e.lm}" data-e="${e.id}">${place(ortSvg(e.lm), e.lx - 34, e.ly - 34, 68)}</g>`).join('');
  const places = map.places.map(pl => `<g class="geo-lm geo-ziel" data-k="${pl.k}" data-node="${pl.node}">${place(ortSvg(pl.k), pl.x - 40, pl.y - 66, 80)}</g>`).join('');
  // Büsche und Blumen, bewusst keine Bäume: „Geh an der Tanne vorbei“ muss eindeutig sein.
  const deco = (map.deco || []).map(([x, y, s, k]) => (k ? flowers(x, y) : bush(x, y, s * 1.5))).join('');
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    <g stroke="none" fill="#93cc78"><ellipse cx="140" cy="300" rx="90" ry="40"/><ellipse cx="660" cy="300" rx="110" ry="46"/><ellipse cx="330" cy="60" rx="80" ry="30"/></g>
    ${river}${roads}${bridges}${deco}${lms}${places}
    <g class="geo-dyn"></g>`)}</svg>`;
}

/* ---------- Quartierplan für den Schulweg ---------- */

const STREET = '#b9bec6';
function zebra(e) {
  // Gelbe Streifen (wie in der Schweiz) quer über die Strasse an der Mitte der Kante
  const p = onEdge(e, 0.5), deg = Math.atan2(p.dy, p.dx) * 180 / Math.PI;
  return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)})" stroke="none">
    ${[-25, -11, 3, 17].map(k => `<rect x="${k}" y="-26" width="10" height="52" fill="#ffc400"/>`).join('')}</g>`;
}

/** Quartier von oben: zwei Strassen, Häuserblocks, Trottoirs (die Wege), Fussgängerstreifen. */
export function quartierSvg(map) {
  const walks = map.edges.filter(e => !e.cross).map(e => `<path d="${edgeD(e)}" fill="none" stroke="#e8e2d4" stroke-width="22"/>`).join('')
    // vom Trottoir bis vor die Bäckerei und den Spielplatz
    + map.places.map(pl => `<path d="M${map.nodes[pl.node].join(' ')} L${pl.x} ${pl.y - 6}" fill="none" stroke="#e8e2d4" stroke-width="22"/>`).join('');
  const crossings = map.edges.filter(e => e.cross);
  const zebras = crossings.filter(e => e.zebra).map(zebra).join('');
  const roofs = [[40, 30, 120, 70], [640, 444, 124, 52], [520, 40, 60, 50], [36, 370, 62, 60], [180, 314, 70, 44]]
    .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d98a6a"/><path d="M${x} ${y + h / 2} H${x + w}" stroke-width="3"/>`).join('');
  const places = map.places.map(pl => `<g class="geo-lm geo-ziel" data-k="${pl.k}" data-node="${pl.node}">${place(ortSvg(pl.k), pl.x - 42, pl.y - 70, 84)}</g>`).join('');
  // Das Auto steht auf seinem Parkplatz, nicht auf der Strasse.
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#bfe3a6"/>
    <g${map.flip ? ' transform="translate(800 0) scale(-1 1)"' : ''}>
    <rect x="360" y="2" width="72" height="516" fill="${STREET}" stroke="none"/><rect x="2" y="240" width="796" height="62" fill="${STREET}" stroke="none"/>
    <path d="M396 10 V230 M396 312 V510 M10 271 H350 M442 271 H790" stroke="#fff" stroke-width="4" stroke-dasharray="18 16"/>
    <path d="M360 2 V240 M432 2 V240 M360 302 V518 M432 302 V518 M2 240 H360 M432 240 H798 M2 302 H360 M432 302 H798" stroke-width="3"/>
    <rect x="184" y="26" width="92" height="58" rx="4" fill="#d5d8dd" stroke-width="3"/>${place(obenSvg('auto').replace(/fill="#b9c6d3"/g, 'fill="#ea4630"'), 198, 23, 64)}
    ${roofs}</g>
    ${walks}${zebras}
    ${crossings.map(e => `<g class="geo-cross" data-k="${e.id}" data-m="${(e.a[0] + e.b[0]) / 2} ${(e.a[1] + e.b[1]) / 2}"><path d="${edgeD(e)}" fill="none" stroke="transparent" stroke-width="80"/></g>`).join('')}
    ${places}
    <g class="geo-dyn"></g>`)}</svg>`;
}

/* ---------- Lebensraum-Karten (von oben) ---------- */

const crown = (x, y, r, fill = G2) => `<circle cx="${x + r * .18}" cy="${y + r * .18}" r="${r}" fill="#2a6b3a" stroke="none" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
// Tippflächen der Lebensräume (unsichtbar, über der Zeichnung)
const ZONEN = {
  berg: 'M4 30 Q4 4 30 4 H470 Q480 120 420 190 Q340 260 200 250 Q80 250 4 290Z',
  wald: 'M520 4 H770 Q796 4 796 30 V250 H540 Q510 150 520 4Z',
  see: 'M120 360 Q110 296 200 292 Q300 288 352 330 Q396 382 330 432 Q260 480 170 458 Q106 438 120 360Z',
  weide: 'M486 300 H794 V492 Q794 514 772 514 H486Z',
  wiese: 'M372 330 Q370 300 420 300 H476 V514 H392 Q366 470 372 330Z',
};
export const ZONEN_NAMEN = Object.keys(ZONEN);

/** zones: welche Lebensräume die Karte hat (Berg, Wald, See, Weide und eventuell die Blumenwiese). */
export function habitatSvg(zones) {
  const forest = [[590, 70, 30], [650, 60, 26], [710, 80, 32], [760, 60, 24], [620, 130, 28], [690, 140, 30], [750, 130, 26], [580, 190, 24], [650, 200, 28], [720, 200, 26], [770, 190, 22]]
    .map(([x, y, r], i) => crown(x, y, r, i % 2 ? G1 : G2)).join('');
  const posts = Array.from({ length: 10 }, (_, k) => `<rect x="${492 + k * 30}" y="300" width="9" height="9" fill="${WOOD2}"/>`).join('');
  const flowers = zones.includes('wiese') ? `<path d="${ZONEN.wiese}" fill="#d7f0a0"/>${[[400, 340], [440, 370], [410, 420], [452, 450], [398, 480], [446, 500], [420, 380]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${['#ff6f91', '#ffcb3d', '#b08cf0'][i % 3]}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="none"/>`).join('')}` : '';
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    <path d="${ZONEN.berg}" fill="#c8e6a0" stroke="none"/>
    ${gipfelOben(100, 96, 74)}${gipfelOben(254, 76, 62)}${gipfelOben(384, 100, 52)}${gipfelOben(190, 196, 42)}
    ${forest}
    <path d="${ZONEN.see}" fill="${LAKE}"/>
    <path d="M180 350 q12 -8 24 0 M260 400 q12 -8 24 0" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="${ZONEN.weide}" fill="#c9ec8e"/>
    <path d="M486 304 H794" stroke="${WOOD}" stroke-width="3"/>${posts}
    ${flowers}
    <g class="geo-placed"></g>
    ${zones.map(z => `<g class="geo-zone" data-zone="${z}"><path class="geo-rand" d="${ZONEN[z]}"/></g>`).join('')}
  `)}</svg>`;
}
/** Wo ein gesetztes Tier in seinem Lebensraum sitzt (mehrere Tiere nebeneinander). */
export const ZONE_PLATZ = { berg: [[230, 200], [320, 170], [140, 220]], wald: [[600, 110], [700, 170], [740, 100]], see: [[230, 370], [300, 400], [180, 420]], weide: [[560, 400], [660, 440], [740, 380]], wiese: [[424, 360], [424, 460], [424, 410]] };

/* ---------- Neue Tiere (100er-Raster wie pictures.js) ---------- */

const eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/>`;
const TIERE = {
  // Kennzeichen: kleine Ohren seitlich, dunkle Kappe, Nagezähne, rundlicher Körper, buschiger Schwanz
  murmeltier: () => `<path d="M70 84 Q92 86 95 70 Q92 60 82 66 Q76 72 68 72Z" fill="#7a5634"/>
    <path d="M26 92 Q14 62 32 42 Q40 34 50 34 Q60 34 68 42 Q86 62 74 92Z" fill="#b98a5a"/><path d="M37 92 Q31 64 50 58 Q69 64 63 92Z" fill="#ecd0a4" stroke="none"/>
    <circle cx="30" cy="24" r="4.5" fill="#9a6d42"/><circle cx="70" cy="24" r="4.5" fill="#9a6d42"/>
    <path d="M30 30 Q28 8 50 8 Q72 8 70 30 Q70 46 50 47 Q30 46 30 30Z" fill="#b98a5a"/><path d="M31 24 Q31 8 50 8 Q69 8 69 24 Q58 16 50 18 Q42 16 31 24Z" fill="#6f4d2e" stroke="none"/>
    <ellipse cx="50" cy="35" rx="13" ry="9" fill="#ecd0a4" stroke="none"/>${eye(39, 26, 2.8)}${eye(61, 26, 2.8)}
    <path d="M46 30 H54 L50 34Z" fill="${INK}" stroke-width="2"/><path d="M45.5 38 H54.5 V46 H45.5Z M50 38 V46" fill="#fff" stroke-width="2"/>
    <path d="M36 35 L24 33 M36 38 L25 40 M64 35 L76 33 M64 38 L75 40" stroke-width="1.8"/>
    <path d="M34 60 Q42 68 47 63 M66 60 Q58 68 53 63" stroke-width="3.2"/><path d="M34 92 H44 M56 92 H66" stroke-width="5"/>`,
  eichhoernchen: () => `<path d="M62 86 Q96 82 92 46 Q90 18 70 14 Q60 26 72 36 Q82 48 74 62 Q68 72 62 74Z" fill="#d9692c"/>
    <path d="M28 88 Q24 64 36 54 Q50 46 60 60 Q66 74 58 88Z" fill="#e07a3a"/>
    <circle cx="36" cy="40" r="15" fill="#e07a3a"/><path d="M28 28 L26 16 L36 26Z" fill="#e07a3a"/>
    ${eye(32, 38, 2.6)}<circle cx="22" cy="44" r="2.4" fill="${INK}" stroke="none"/><ellipse cx="44" cy="70" rx="7" ry="8" fill="#a0552a"/>`,
  steinbock: () => `<path d="M30 30 Q14 8 30 4 Q26 16 38 26 M44 28 Q36 6 52 4 Q46 16 52 26" fill="none" stroke="#7a5a3a" stroke-width="7"/>
    <path d="M28 70 V94 M40 72 V94 M68 72 V94 M80 70 V94" stroke-width="6"/>
    <path d="M24 56 Q24 44 40 44 H76 Q90 44 90 58 V68 Q90 78 78 78 H36 Q24 78 24 68Z" fill="#a08a6a"/>
    <path d="M22 26 Q40 22 46 34 Q50 52 36 56 Q22 56 18 44 Q16 32 22 26Z" fill="#a08a6a"/>${eye(34, 36, 2.6)}
    <path d="M20 50 Q22 62 28 60" fill="#7a5a3a" stroke-width="2.5"/>`,
  specht: () => `<rect x="62" y="4" width="22" height="92" fill="${WOOD}"/><path d="M68 20 V40 M76 56 V80" stroke="${WOOD2}" stroke-width="3"/>
    <path d="M56 40 Q36 40 34 60 Q34 82 48 90 L60 92 Q64 70 62 50Z" fill="#2e2e36"/><path d="M42 62 Q48 72 56 70 Q54 58 42 62Z" fill="#fff" stroke-width="2.5"/>
    <circle cx="48" cy="34" r="14" fill="#fff"/><path d="M36 28 Q46 16 58 26 Q50 24 36 28Z" fill="${RED}"/>${eye(46, 34, 2.4)}
    <path d="M36 36 L20 38 L36 40Z" fill="#4a4a55" stroke-width="2"/>`,
};
export const tierSvg = k => (TIERE[k] ? wrap(TIERE[k]()) : picture(k));

