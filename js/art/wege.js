// Balloninsel, Gebiet Dschungel: Wegkarten, Quartierplan (Schulweg), Lebensraum-Karten und Tiere.
// Karten werden aus Daten gezeichnet (js/content/geowege.js); Koko als Spielstein und die Fussspuren
// legt das Spiel selbst darüber (js/games/geo.js).
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { palm, fir } from './world.js';
import { obenSvg, gipfelOben, kuhSeite } from './karten.js';
import { onEdge, blockPlatz, QUARTIER } from '../content/geowege.js';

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
  // Post: gelb wie der Briefkasten, mit einem Brief
  post: () => `<rect x="10" y="36" width="80" height="56" fill="${GOLD}"/><path d="M6 38 H94 L86 22 H14Z" fill="#4a4a55"/>
    <rect x="18" y="50" width="40" height="28" fill="#fff"/><path d="M18 50 L38 68 L58 50" stroke-width="3"/><rect x="66" y="56" width="17" height="36" fill="${WOOD}"/>`,
  // Abbiegen, aus der Sicht dessen, der geht
  links: () => pfeil('M66 88 V52 Q66 36 50 36 H34', 'M38 16 L12 36 L38 56Z'),
  rechts: () => pfeil('M34 88 V52 Q34 36 50 36 H66', 'M62 16 L88 36 L62 56Z'),
  gerade: () => pfeil('M50 88 V38', 'M28 42 L50 12 L72 42Z'),
};
/** Pfeil mit Umriss: Linie und Spitze. */
function pfeil(linie, spitze) {
  return `<path d="${linie}" stroke-width="22" stroke-linecap="butt"/><path d="${spitze}" fill="#2f86d8" stroke-width="7"/><path d="${linie}" stroke="#2f86d8" stroke-width="14" stroke-linecap="butt"/>`;
}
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
  // Das Plätzchen mit dem Orientierungspunkt hängt an genau einem Weg.
  const plaetze = map.edges.filter(e => e.lm);
  const an = (w, rr, f) => plaetze.map(e => `<path d="M${e.an.x.toFixed(1)} ${e.an.y.toFixed(1)} L${e.lx.toFixed(1)} ${e.ly.toFixed(1)}" fill="none" stroke="${f}" stroke-width="${w}"/><circle cx="${e.lx.toFixed(1)}" cy="${e.ly.toFixed(1)}" r="${rr}" fill="${f}" stroke="none"/>`).join('');
  const roads = map.edges.map(e => `<path d="${edgeD(e)}" fill="none" stroke="${INK}" stroke-width="34"/>`).join('') + an(29, 40, INK)
    + map.edges.map(e => `<path d="${edgeD(e)}" fill="none" stroke="#f3d79a" stroke-width="25"/>`).join('') + an(20, 35.5, '#f3d79a');
  const river = map.river ? `<path d="${riverD(map.river)}" fill="none" stroke="${INK}" stroke-width="62"/><path d="${riverD(map.river)}" fill="none" stroke="${LAKE}" stroke-width="52"/>` : '';
  const bridges = map.edges.filter(e => e.bridge).map(e => bridgeAt(e, e.bridge)).join('');
  const lms = plaetze.map(e => `<g class="geo-lm" data-k="${e.lm}" data-e="${e.id}">${place(ortSvg(e.lm), e.lx - 34, e.ly - 34, 68)}</g>`).join('');
  const places = map.places.map(pl => `<g class="geo-lm geo-ziel" data-k="${pl.k}" data-node="${pl.node}">${place(ortSvg(pl.k), pl.x - 40, pl.y - 66, 80)}</g>`).join('');
  // Büsche und Blumen, bewusst keine Bäume: „Nimm den Weg mit der Tanne“ muss eindeutig sein.
  const deco = (map.deco || []).map(([x, y, s, k]) => (k ? flowers(x, y) : bush(x, y, s * 1.5))).join('');
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    <g stroke="none" fill="#93cc78"><ellipse cx="140" cy="300" rx="90" ry="40"/><ellipse cx="660" cy="300" rx="110" ry="46"/><ellipse cx="330" cy="60" rx="80" ry="30"/></g>
    ${river}${roads}${bridges}${deco}${lms}${places}
    <g class="geo-dyn"></g>`)}</svg>`;
}

/* ---------- Quartierplan für den Schulweg ---------- */

const STREET = '#b9bec6';
const dach = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d98a6a" stroke-width="3"/><path d="M${x} ${y + h / 2} H${x + w}" stroke-width="2.5"/>`;
/** Was in einem Block steht: ein Gebäude mit Bild oder Dächer und Bäume von oben. */
function block(k, b) {
  const { x, y, haus: [hx, hy] } = blockPlatz(b);
  if (k === 'haeuser') return dach(x + 26, y + 26, 62, 40) + dach(x + 108, y + 22, 46, 32) + dach(x + 34, y + 78, 44, 30);
  if (k === 'park') return [[36, 38, 17], [72, 30, 14], [54, 68, 19], [28, 92, 13], [92, 62, 13], [112, 30, 12]].map(([dx, dy, rr], i) => crown(x + dx, y + dy, rr, i % 2 ? G1 : G2)).join('');
  return `<g class="geo-lm geo-ziel" data-k="${k}">${place(ortSvg(k), hx - 40, hy - 42, 80)}</g>`;
}
/** Gelbe Streifen quer über die Strasse. quer: Man geht von links nach rechts darüber. */
const zebra = e => `<g transform="translate(${e.x} ${e.y})${e.quer ? '' : ' rotate(90)'}" stroke="none">${[-26, -12, 2, 16].map(k => `<rect x="${k}" y="-28" width="10" height="56" fill="#ffc400"/>`).join('')}</g>`;
const baustelle = e => `<g transform="translate(${e.x} ${e.y})"><rect x="-36" y="-14" width="72" height="22" rx="3" fill="#fff"/>${[-34, -10, 14].map(k => `<path d="M${k} 8 L${k + 10} -14 H${k + 22} L${k + 12} 8Z" fill="#e8312a" stroke="none"/>`).join('')}
  <rect x="-36" y="-14" width="72" height="22" rx="3" fill="none"/><path d="M-26 8 V24 M26 8 V24" stroke-width="5"/><circle cx="-26" cy="-21" r="6" fill="${GOLD}"/><circle cx="26" cy="-21" r="6" fill="${GOLD}"/></g>`;

/** Quartier von oben: neun Häuserblöcke mit Trottoir, Strassen, Fussgängerstreifen, vielleicht eine Baustelle. */
export function quartierSvg(q) {
  const { w, h, strasse, rand } = QUARTIER;
  const vx = [1, 2].map(i => rand + i * w + (i - .5) * strasse), hy = [1, 2].map(i => rand + i * h + (i - .5) * strasse);
  const auto = (x, y, farbe, hoch) => `<g transform="translate(${x} ${y})${hoch ? ' rotate(90)' : ''}">${place(obenSvg('auto').replace(/fill="#b9c6d3"/g, `fill="${farbe}"`), -27, -27, 54)}</g>`;
  return `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group(`
    <rect x="2" y="2" width="796" height="516" rx="26" fill="${STREET}"/>
    <path d="${vx.map(x => `M${x} 10 V510`).join(' ')} ${hy.map(y => `M10 ${y} H790`).join(' ')}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="16 16"/>
    ${q.bloecke.map((k, b) => { const { x, y } = blockPlatz(b); return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#ece6d8" stroke-width="3"/><rect x="${x + 11}" y="${y + 11}" width="${w - 22}" height="${h - 22}" rx="8" fill="#bfe3a6" stroke="none"/>
      <path d="M${x + 14} ${y + 98} H${x + w - 14} M${x + 178} ${y + 14} V${y + h - 14}" stroke="#ece6d8" stroke-width="20" stroke-linecap="butt"/>${block(k, b)}`; }).join('')}
    ${auto(vx[0], hy[0] - 118, '#ea4630', true)}${auto(vx[1], hy[1] + 58, '#2f86d8', true)}${auto(rand + 70, hy[1], '#ffcb3d')}
    ${q.stellen.map(e => (e.art === 'streifen' ? zebra(e) : e.art === 'baustelle' ? baustelle(e) : '')).join('')}
    ${q.stellen.map(e => `<g class="geo-cross" data-id="${e.id}"><rect x="${e.x - (e.quer ? 47 : 53)}" y="${e.y - (e.quer ? 53 : 47)}" width="${e.quer ? 94 : 106}" height="${e.quer ? 106 : 94}" rx="14" fill="transparent" stroke="none"/></g>`).join('')}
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
  // Kuh und Frosch ganz, nicht nur der Kopf: Koko fragt nach den Beinen.
  kuh: kuhSeite,
  frosch: () => `<path d="M26 58 Q4 58 6 78 Q8 92 30 90 L40 76Z M74 58 Q96 58 94 78 Q92 92 70 90 L60 76Z" fill="${G2}"/><path d="M8 92 H30 M70 92 H92" stroke-width="5"/>
    <path d="M26 66 Q26 46 50 46 Q74 46 74 66 Q74 88 50 88 Q26 88 26 66Z" fill="${G1}"/><ellipse cx="50" cy="70" rx="15" ry="14" fill="#bfeecb" stroke="none"/>
    <path d="M38 72 V90 M62 72 V90" stroke-width="10"/><path d="M38 73 V88 M62 73 V88" stroke="${G1}" stroke-width="5"/><path d="M31 93 H44 M56 93 H69" stroke-width="4.5"/>
    <circle cx="33" cy="19" r="11" fill="${G1}"/><circle cx="67" cy="19" r="11" fill="${G1}"/><ellipse cx="50" cy="37" rx="32" ry="19" fill="${G1}"/>
    <circle cx="33" cy="19" r="6.5" fill="#fff" stroke-width="2.2"/><circle cx="67" cy="19" r="6.5" fill="#fff" stroke-width="2.2"/>${eye(34, 20, 3)}${eye(66, 20, 3)}
    <path d="M28 39 Q50 56 72 39"/>${eye(46, 32, 1.6)}${eye(54, 32, 1.6)}`,
  // Kennzeichen: dicker graubrauner Körper, kleine Ohren, dunkle Kappe, helle Schnauze mit zwei kleinen Nagezähnen, kurzer buschiger Schwanz
  murmeltier: () => `<path d="M70 90 Q80 97 91 90 Q99 82 90 76 Q80 74 70 82Z" fill="#54402e"/>
    <path d="M22 93 Q8 66 26 46 Q36 36 50 36 Q64 36 74 46 Q92 66 78 93Z" fill="#a3876a"/><path d="M34 93 Q26 66 50 58 Q74 66 66 93Z" fill="#dcc6a2" stroke="none"/>
    <circle cx="28" cy="20" r="5.5" fill="#7d6249"/><circle cx="72" cy="20" r="5.5" fill="#7d6249"/>
    <path d="M25 31 Q26 7 50 7 Q74 7 75 31 Q76 50 50 51 Q24 50 25 31Z" fill="#a3876a"/><path d="M28 22 Q32 7 50 7 Q68 7 72 22 Q60 15 50 17 Q40 15 28 22Z" fill="#54402e" stroke="none"/>
    <ellipse cx="41" cy="38" rx="11" ry="9" fill="#efe2c8" stroke="none"/><ellipse cx="59" cy="38" rx="11" ry="9" fill="#efe2c8" stroke="none"/>${eye(38, 25, 3)}${eye(62, 25, 3)}
    <path d="M46 41 H54 V48 H46Z M50 41 V48" fill="#fff" stroke-width="1.7"/><path d="M39 41 Q45 44 50 39 Q55 44 61 41" fill="none" stroke-width="2.2"/><path d="M45 31 H55 L50 37Z" fill="${INK}" stroke-width="2"/>
    <path d="M32 60 Q40 70 46 65 M68 60 Q60 70 54 65" stroke-width="3.4"/><path d="M31 93 H43 M57 93 H69" stroke-width="5.5"/>`,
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

