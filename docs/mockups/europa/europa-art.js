// Entwurf „Reise durch Europa“: Karte, Flaggen, Reisebilder und Stempel. Gleicher Stil wie js/art/*.js.
import { INK } from '../../../js/engine/util.js';
import { picture } from '../../../js/art/pictures.js';
import { balloon } from '../../../js/art/world.js';
import { LAENDER, SCHWEIZ_FEIN, LIECHTENSTEIN_FEIN } from './europa-daten.js';

const G1 = '#45b565', G2 = '#2c8f4b', WOOD = '#b0703f', WOOD2 = '#8a5530', GOLD = '#ffcb3d', RED = '#e8312a', SEA = '#8fd6ee';
const FARBEN = ['#f6e3a8', '#c9e6b0', '#f5cdb0', '#d9cdee', '#bfe0dc'];
const wrap = inner => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

/* ---------- Flaggen (60 × 40) ---------- */

const quer = (...f) => f.map((c, i) => `<rect x="0" y="${(i * 40) / f.length}" width="60" height="${40 / f.length + 0.3}" fill="${c}"/>`).join('');
const hoch = (...f) => f.map((c, i) => `<rect x="${(i * 60) / f.length}" y="0" width="${60 / f.length + 0.3}" height="40" fill="${c}"/>`).join('');
const stern = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.42 : r; return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; }).join('L')}Z" fill="#fff"/>`;
const FLAGGE = {
  CHE: () => `<rect width="60" height="40" fill="${RED}"/><path d="M30 9 V31 M19 20 H41" stroke="#fff" stroke-width="7.5" stroke-linecap="butt"/>`,
  FRA: () => hoch('#2b4ea2', '#fff', '#e23a3f'), ITA: () => hoch('#1f9a55', '#fff', '#d6383f'), BEL: () => hoch('#2b2b2b', '#ffd83d', '#e23a3f'), ROU: () => hoch('#2b4ea2', '#ffd83d', '#d6383f'),
  DEU: () => quer('#2b2b2b', '#dd2e2e', '#ffcf33'), AUT: () => quer('#dd3340', '#fff', '#dd3340'), NLD: () => quer('#c8323a', '#fff', '#2b4ea2'), HUN: () => quer('#d6383f', '#fff', '#3b8a56'), POL: () => quer('#fff', '#dc2f4a'),
  ESP: () => `<rect width="60" height="40" fill="#d6232f"/><rect y="10" width="60" height="20" fill="#ffc933"/>`,
  PRT: () => `<rect width="60" height="40" fill="#d6232f"/><rect width="24" height="40" fill="#1d7a43"/><circle cx="24" cy="20" r="8" fill="#ffd83d"/><circle cx="24" cy="20" r="4" fill="#fff"/>`,
  DNK: () => `<rect width="60" height="40" fill="#d2283c"/><path d="M21 0 V40 M0 20 H60" stroke="#fff" stroke-width="7" stroke-linecap="butt"/>`,
  CZE: () => `${quer('#fff', '#d6232f')}<path d="M0 0 L28 20 L0 40Z" fill="#2b4ea2"/>`,
  SVK: () => `${quer('#fff', '#2b4ea2', '#d6232f')}<path d="M12 11 H28 V22 Q28 30 20 33 Q12 30 12 22Z" fill="#d6232f" stroke="#fff" stroke-width="2"/><path d="M20 14 V26 M16 19 H24" stroke="#fff" stroke-width="2.5"/>`,
  SVN: () => `${quer('#fff', '#2b4ea2', '#d6232f')}<path d="M10 8 H22 V17 Q22 23 16 25 Q10 23 10 17Z" fill="#2b4ea2" stroke="#d6232f" stroke-width="1.5"/><path d="M12 19 L16 13 L20 19Z" fill="#fff"/>`,
  LIE: () => quer('#2b4ea2', '#d6232f'),
  UKR: () => quer('#2f6fd0', '#ffd83d'), BGR: () => quer('#fff', '#1f9a55', '#d6232f'), LTU: () => quer('#ffcb3d', '#1f7a45', '#c8323a'), LVA: () => quer('#96303a', '#96303a', '#fff', '#96303a', '#96303a'),
  RUS: () => quer('#fff', '#2b4ea2', '#d6232f'), IRL: () => hoch('#1f9a55', '#fff', '#f08a2c'), BLR: () => quer('#c8323a', '#c8323a', '#1f7a45'), MDA: () => `${hoch('#2b4ea2', '#ffd83d', '#d6232f')}<path d="M25 12 L30 9 L35 12 L33 26 L30 30 L27 26Z" fill="#8a5530"/>`,
  SWE: () => `<rect width="60" height="40" fill="#1f62a8"/><path d="M21 0 V40 M0 20 H60" stroke="#ffcb3d" stroke-width="7.5" stroke-linecap="butt"/>`,
  GRC: () => `${quer(...Array.from({ length: 9 }, (_, i) => (i % 2 ? '#fff' : '#2f6fd0')))}<rect width="22" height="22.2" fill="#2f6fd0"/><path d="M11 0 V22 M0 11 H22" stroke="#fff" stroke-width="4.5" stroke-linecap="butt"/>`,
  TUR: () => `<rect width="60" height="40" fill="#dc2f35"/><circle cx="23" cy="20" r="10.5" fill="#fff"/><circle cx="26" cy="20" r="8.4" fill="#dc2f35"/>${stern(38, 20, 6)}`,
  KOS: () => `<rect width="60" height="40" fill="#2b52ad"/><path d="M30 13 L36 17 L39 24 L33 27 L31 34 L25 29 L21 23 L26 19Z" fill="#dba94a"/>${[[17, 11], [22, 8], [27.3, 6.6], [32.7, 6.6], [38, 8], [43, 11]].map(([x, y]) => stern(x, y, 2.6)).join('')}`,
  SRB: () => `${quer('#c8323a', '#2b4ea2', '#fff')}<path d="M16 9 H28 V20 Q28 27 22 30 Q16 27 16 20Z" fill="#c8323a" stroke="#fff" stroke-width="1.6"/><path d="M22 13 V25 M18.5 18 H25.5" stroke="#fff" stroke-width="2.4"/><path d="M17 8 L19 4 L22 7 L25 4 L27 8Z" fill="#ffcb3d"/>`,
  MKD: () => `<rect width="60" height="40" fill="#d6232f"/><path d="M0 0 H9 L30 20Z M60 0 H51 L30 20Z M0 40 H9 L30 20Z M60 40 H51 L30 20Z M25 0 H35 L30 20Z M25 40 H35 L30 20Z M0 15 V25 L30 20Z M60 15 V25 L30 20Z" fill="#ffd83d"/><circle cx="30" cy="20" r="7.5" fill="#ffd83d" stroke="#d6232f" stroke-width="2"/>`,
  HRV: () => `${quer('#d6232f', '#fff', '#2b4ea2')}<path d="M21 10 H39 V24 Q39 31 30 33 Q21 31 21 24Z" fill="#fff"/>${[0, 1, 2, 3].flatMap(r => [0, 1, 2].map(c => ((r + c) % 2 ? '' : `<rect x="${21 + c * 6}" y="${10 + r * 5}" width="6" height="5" fill="#d6232f"/>`))).join('')}`,
  BIH: () => `<rect width="60" height="40" fill="#2b4590"/><path d="M20 0 H52 V32Z" fill="#ffcb3d"/>${[0, 1, 2, 3, 4].map(i => stern(15 + i * 7, 4 + i * 7.4, 2.8)).join('')}`,
  ALB: () => `<rect width="60" height="40" fill="#d6232f"/><path d="M30 13 Q28 7 23 8 L25 11 Q20 10 15 13 L19 15 L14 17 L19 19 L15 22 L21 22 L18 26 L24 25 L23 30 L28 28 L30 35 L32 28 L37 30 L36 25 L42 26 L39 22 L45 22 L41 19 L46 17 L41 15 L45 13 Q40 10 35 11 L37 8 Q32 7 30 13Z" fill="#26222a"/>`,
  MNE: () => `<rect width="60" height="40" fill="#e0b23a"/><rect x="4" y="4" width="52" height="32" fill="#c8323a"/><path d="M30 12 Q28 8 24 9 L26 12 L18 13 L22 18 L18 22 L24 22 L26 28 H34 L36 22 L42 22 L38 18 L42 13 L34 12 L36 9 Q32 8 30 12Z" fill="#e0b23a"/>`,
  LUX: () => quer('#dd3340', '#fff', '#4aa6dc'),
  ERI: () => `<path d="M0 0 H60 V20Z" fill="#3aa655"/><path d="M0 40 H60 V20Z" fill="#4a90d6"/><path d="M0 0 L60 20 L0 40Z" fill="#d6232f"/><circle cx="17" cy="20" r="7.5" fill="none" stroke="#ffcb3d" stroke-width="2.2"/><path d="M17 26 V14 M17 20 L13.5 16.5 M17 20 L20.5 16.5" stroke="#ffcb3d" stroke-width="2"/>`,
  LKA: () => `<rect width="60" height="40" fill="#f3b52c"/><rect x="3.5" y="4" width="8" height="32" fill="#1f7a55"/><rect x="11.5" y="4" width="8" height="32" fill="#ee7f2d"/><rect x="23" y="4" width="33.5" height="32" fill="#8e2f3a"/><path d="M30 31 V24 Q28 18 32 15 L31 10 Q36 8 38 12 Q40 15 38 18 H47 Q52 18 51 12 Q55 15 52 21 Q51 24 50 31 H46 L45 25 H36 L34 31Z" fill="#f3b52c"/><path d="M29 8 V22" stroke="#f3b52c" stroke-width="2"/>`,
  BRA: () => `<rect width="60" height="40" fill="#2a9d4b"/><path d="M30 5 L54 20 L30 35 L6 20Z" fill="#ffd83d"/><circle cx="30" cy="20" r="8.5" fill="#2b4ea2"/><path d="M22 18 Q31 16 38 23" stroke="#fff" stroke-width="2"/>`,
  GBR: () => `<rect width="60" height="40" fill="#2b3f8c"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#fff" stroke-width="8" stroke-linecap="butt"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#d6232f" stroke-width="3" stroke-linecap="butt"/><path d="M30 0 V40 M0 20 H60" stroke="#fff" stroke-width="13" stroke-linecap="butt"/><path d="M30 0 V40 M0 20 H60" stroke="#d6232f" stroke-width="7.5" stroke-linecap="butt"/>`,
};
export const flagge = (k, x, y, b) => `<svg x="${x}" y="${y}" width="${b}" height="${(b * 2) / 3}" viewBox="0 0 60 40"><g stroke="none">${FLAGGE[k]()}</g><rect x="1" y="1" width="58" height="38" fill="none" stroke="${INK}" stroke-width="${120 / b}"/></svg>`;
export const flaggeSvg = k => `<svg class="flagge" viewBox="-2 -2 64 44" aria-hidden="true">${flagge(k, 0, 0, 60)}</svg>`;

/* ---------- Reisebilder: je Land etwas zum Wiedererkennen ---------- */

const BILD = {
  FRA: () => `<path d="M20 94 Q42 66 46 20 H54 Q58 66 80 94 H66 Q62 80 50 80 Q38 80 34 94Z" fill="#a98a6a"/><path d="M50 20 V6 M40 46 H60 M34 66 H66" stroke-width="5"/><path d="M43 46 L58 64 M57 46 L42 64" stroke-width="2.5"/>`,
  ITA: () => `<g transform="rotate(9 50 94)"><rect x="32" y="18" width="36" height="74" fill="#fffaf0"/><path d="M28 92 H72 M30 76 H70 M30 61 H70 M30 46 H70 M30 31 H70" stroke-width="4"/><rect x="36" y="6" width="28" height="12" fill="#fffaf0"/>
    <path d="M41 36 V46 M50 36 V46 M59 36 V46 M41 51 V61 M50 51 V61 M59 51 V61 M41 66 V76 M50 66 V76 M59 66 V76" stroke-width="2.5"/></g><path d="M10 95 H90" stroke-width="4"/>`,
  DEU: () => `<rect x="10" y="30" width="80" height="14" fill="#ead9b5"/><rect x="20" y="18" width="60" height="12" fill="#ead9b5"/><path d="M42 18 Q50 4 58 18Z" fill="#6fae95"/>${[14, 29, 44, 59, 74].map(x => `<rect x="${x}" y="44" width="11" height="46" fill="#f4e8cc"/>`).join('')}<path d="M6 92 H94" stroke-width="5"/>`,
  AUT: () => `<path d="M50 50 L28 94 M50 50 L72 94" stroke-width="5"/><circle cx="50" cy="46" r="34" fill="#fff" fill-opacity=".6"/><path d="M50 12 V80 M16 46 H84 M26 22 L74 70 M74 22 L26 70" stroke-width="2"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<rect x="${(44 + Math.cos(a) * 34).toFixed(1)}" y="${(40.5 + Math.sin(a) * 34).toFixed(1)}" width="12" height="11" rx="2" fill="${RED}" stroke-width="2.5"/>`; }).join('')}<circle cx="50" cy="46" r="5" fill="${GOLD}"/>`,
  ESP: () => `<path d="M56 44 L82 10 L90 16 L64 50Z" fill="${WOOD2}"/><path d="M80 8 L94 18" stroke-width="7"/><path d="M58 40 Q72 46 64 60 Q74 74 58 86 Q36 100 18 84 Q4 66 20 48 Q32 36 42 44 Q50 34 58 40Z" fill="#e08a3a"/><circle cx="42" cy="66" r="10" fill="${INK}"/><path d="M28 82 L80 16" stroke-width="2" stroke="#fff"/>`,
  PRT: () => `<path d="M50 24 L62 8 M42 8 H80" stroke-width="3.5"/><rect x="12" y="24" width="76" height="54" rx="8" fill="#ffc933"/><path d="M12 54 H88" stroke-width="3"/><rect x="20" y="32" width="16" height="18" fill="#bfe8f5"/><rect x="42" y="32" width="16" height="18" fill="#bfe8f5"/><rect x="64" y="32" width="16" height="18" fill="#bfe8f5"/>
    <circle cx="50" cy="66" r="6" fill="#fff"/><circle cx="30" cy="82" r="7" fill="#5a5a66"/><circle cx="70" cy="82" r="7" fill="#5a5a66"/><path d="M6 92 H94" stroke-width="4"/>`,
  NLD: () => `<path d="M34 92 L40 46 H60 L66 92Z" fill="#c98a5a"/><path d="M36 46 Q50 26 64 46Z" fill="#7a5634"/><rect x="45" y="74" width="10" height="18" fill="${WOOD2}"/><g transform="rotate(20 50 42)"><path d="M50 42 V4 M50 42 V80 M50 42 H12 M50 42 H88" stroke-width="4"/><path d="M50 6 H60 V34 H50Z M50 78 H40 V50 H50Z M14 42 V32 H42 V42Z M86 42 V52 H58 V42Z" fill="#fff" stroke-width="2.5"/></g><path d="M8 94 H92" stroke-width="4"/>`,
  DNK: () => `<path d="M50 60 V10" stroke-width="5"/><path d="M26 16 H74 Q80 34 74 52 H26 Q32 34 26 16Z" fill="#fff"/><path d="M38 16 Q42 34 38 52 M62 16 Q66 34 62 52" stroke="${RED}" stroke-width="7" stroke-linecap="butt"/><path d="M6 58 Q2 40 14 36 Q22 38 18 44 Q14 46 18 60 H82 Q88 46 92 42 Q98 60 86 74 Q76 84 50 84 Q24 84 14 74 Q8 68 6 58Z" fill="${WOOD}"/>
    ${[30, 44, 58, 72].map((x, i) => `<circle cx="${x}" cy="66" r="6.5" fill="${i % 2 ? GOLD : RED}" stroke-width="2.5"/>`).join('')}<path d="M4 92 q8 -7 16 0 t16 0 t16 0 t16 0 t16 0 t12 0" stroke="#2f9fd0" stroke-width="4"/>`,
  POL: () => `<path d="M46 66 V90 M56 66 V90" stroke="${RED}" stroke-width="4"/><path d="M28 48 Q44 34 66 46 Q84 52 92 66 Q74 66 62 68 Q38 72 28 58Z" fill="#fff"/><path d="M64 47 Q84 52 92 66 Q78 66 68 62Z" fill="#33333d"/><path d="M34 56 Q26 44 34 32 Q36 18 26 16" stroke="${INK}" stroke-width="13"/><path d="M34 56 Q26 44 34 32 Q36 18 26 16" stroke="#fff" stroke-width="6.5"/><circle cx="28" cy="16" r="9" fill="#fff"/><path d="M20 14 L2 22 L21 21Z" fill="${RED}"/><circle cx="27" cy="14" r="2" fill="${INK}"/>
    <path d="M22 92 Q50 82 80 92 L74 98 H28Z" fill="#a9793f"/>`,
  ROU: () => picture('baer').replace(/^<svg[^>]*><g[^>]*>/, '').replace(/<\/g><\/svg>$/, ''),
  CZE: () => `<path d="M14 92 V48 H30 V38 H44 V92Z M56 92 V38 H70 V48 H86 V92Z" fill="#ead9b5"/><path d="M40 92 V30 H60 V92Z" fill="#f4e8cc"/><path d="M36 30 L50 6 L64 30Z M10 48 L22 28 L34 48Z M66 48 L78 28 L90 48Z" fill="${RED}"/><path d="M44 92 V78 Q50 70 56 78 V92Z" fill="${WOOD2}"/>`,
  HUN: () => `<path d="M50 26 Q74 18 78 42 Q78 74 50 94 Q40 70 24 60 Q14 40 32 28 Q42 22 50 26Z" fill="${RED}"/><path d="M48 26 Q46 12 58 8" stroke="${G2}" stroke-width="7"/><path d="M36 30 Q50 38 64 28" stroke="${G2}" stroke-width="5"/>`,
  HRV: () => `<path d="M2 74 q8 -7 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 V96 H2Z" fill="#5cc3e6"/><path d="M22 64 H80 L68 80 H34Z" fill="${WOOD}"/><path d="M52 64 V8" stroke-width="4.5"/><path d="M56 12 Q82 34 82 56 H56Z" fill="#fff"/><path d="M47 20 Q30 38 26 56 H47Z" fill="${RED}"/>`,
  BEL: () => `<path d="M30 40 H70 L64 94 H36Z" fill="${RED}"/>${[[36, 12], [45, 6], [54, 9], [63, 14]].map(([x, y]) => `<rect x="${x - 4}" y="${y}" width="8" height="38" rx="2" fill="${GOLD}" stroke-width="2.5"/>`).join('')}<path d="M30 40 Q50 52 70 40" fill="${RED}"/>`,
  SVK: () => picture('berg').replace(/^<svg[^>]*><g[^>]*>/, '').replace(/<\/g><\/svg>$/, ''),
  GBR: () => `<path d="M32 94 V34 H68 V94Z" fill="#ead9b5"/><path d="M28 34 H72 L50 4Z" fill="#6f8c7a"/><circle cx="50" cy="50" r="13" fill="#fff"/><path d="M50 42 V50 L56 54" stroke-width="3"/><path d="M40 70 V92 M50 70 V92 M60 70 V92" stroke-width="2.5"/>`,
};
export const reiseBild = k => wrap(BILD[k]());

export const hatBild = k => k in BILD;
/** Weltkugel für alle, deren Land nicht unter den Flaggen ist. */
export const weltSvg = () => wrap(`<circle cx="50" cy="50" r="42" fill="${SEA}"/><path d="M22 24 Q40 12 48 22 Q54 34 40 38 Q42 50 30 50 Q14 44 22 24Z M54 46 Q70 38 82 50 Q84 68 68 80 Q58 78 60 64 Q50 58 54 46Z M30 66 Q42 62 44 76 Q38 86 32 82Z" fill="${G1}"/><path d="M62 18 Q76 22 84 34 Q72 36 64 28Z" fill="${G1}"/><circle cx="50" cy="50" r="42"/>`);
/** Ein Stempel im Stempelheft: die Flagge gross, darunter das Reisebild, wenn es eines gibt. */
export const stempelSvg = k => `<svg class="stempel" viewBox="0 0 100 ${hatBild(k) ? 108 : 62}" aria-hidden="true"><rect x="3" y="3" width="94" height="${hatBild(k) ? 102 : 56}" rx="7" fill="#fffdf4" stroke="${INK}" stroke-width="3.5" stroke-dasharray="5 6"/>
  ${flagge(k, 17, 9, 66)}${hatBild(k) ? `<svg x="26" y="56" width="48" height="48">${reiseBild(k)}</svg>` : ''}</svg>`;

/* ---------- Karte ---------- */

// Zu klein zum Antippen oder am Rand: gezeichnet, aber nicht im Spiel
const STUMM = ['VAT', 'SMR', 'MCO', 'LIE', 'AND', 'LUX', 'NOR', 'EST', 'CYP', 'EGY'];
export const SPIEL = Object.keys(LAENDER).filter(k => !LAENDER[k].fern && !STUMM.includes(k));
// Wo Ballon, Zielbild und Häkchen eines Landes liegen (nicht immer die Mitte: Italien hätte sie im Meer)
const ORTE = {
  CHE: [350, 255], FRA: [248, 246], DEU: [385, 150], AUT: [462, 238], ITA: [414, 322], ESP: [124, 386], PRT: [46, 390], GBR: [218, 104], IRL: [118, 72], NLD: [328, 110], BEL: [292, 166], DNK: [370, 44],
  POL: [518, 122], CZE: [472, 180], SVK: [534, 202], HUN: [534, 242], ROU: [634, 254], GRC: [596, 420], BGR: [644, 330], SVN: [462, 270], LTU: [572, 40], HRV: [486, 288], BLR: [640, 70], UKR: [690, 160], TUR: [745, 410],
  SRB: [566, 310], KOS: [570, 346], MKD: [588, 366], ALB: [560, 384], MNE: [542, 344], BIH: [510, 316], MDA: [676, 216], SWE: [430, 24], LVA: [576, 8], RUS: [740, 30],
  // ausserhalb der Karte: Der Ballon fliegt über den Rand hinaus
  ERI: [830, 640], LKA: [960, 420], BRA: [-90, 640], WELT: [400, -90],
};
export const ORT = ORTE;
/** Wo der Ballon steht, wenn er am üblichen Ort das Zielbild eines Nachbarlands verdecken würde. */
export const BALLON_BEI = { AUT: [416, 250], BEL: [278, 172], SVK: [560, 206], SVN: [452, 274] };
const land = (k, cls = '') => `<path class="eu-land ${cls}" data-land="${k}" d="${LAENDER[k].d}" fill="${LAENDER[k].fern ? '#e9e2d0' : FARBEN[LAENDER[k].f % 5]}"/>`;
/** Umriss eines Landes, zuoberst gezeichnet (Hilfe, Ziel, Richtig): nimmt keine Tipps weg. */
export const umriss = (k, cls) => `<path class="eu-umriss ${cls}" d="${LAENDER[k].d}"/>`;

/**
 * Europa. Jedes Land ist als Ganzes antippbar (data-land); ein unsichtbarer Rand macht kleine Küstenländer grösser.
 * luecken: Länder, die als Loch erscheinen (Puzzle) · kreise: Länder mit Ring · rot: Schweiz hervorheben · ziel: Land mit Zielbild ·
 * fein: genauer Umriss der Schweiz für den Anfang des Aufstiegs · ballonAuf: Startland.
 */
export function europaSvg({ luecken = [], kreise = [], rot = false, ziel = null, fein = false, ballonAuf = null } = {}) {
  const alle = Object.keys(LAENDER);
  return `<svg class="geo-map eu-karte" viewBox="0 0 800 520" aria-hidden="true"><g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <rect x="-20" y="-20" width="840" height="560" fill="${SEA}" stroke="none"/>
    <path d="M70 250 q8 -5 16 0 M96 300 q8 -5 16 0 M300 420 q8 -5 16 0 M660 385 q8 -5 16 0 M420 20 q8 -5 16 0 M20 130 q8 -5 16 0 M720 300 q8 -5 16 0 M470 440 q8 -5 16 0" fill="none" stroke="#fff" stroke-width="2.5" opacity=".8"/>
    ${SPIEL.filter(k => !luecken.includes(k)).map(k => `<path class="eu-griff" data-land="${k}" d="${LAENDER[k].d}"/>`).join('')}
    ${alle.filter(k => !luecken.includes(k)).map(k => land(k, k === 'CHE' && rot ? 'rot' : '')).join('')}
    ${fein ? `<path class="eu-fein" d="${SCHWEIZ_FEIN}" fill="${RED}"/>` : ''}
    <g class="eu-kreuz" transform="translate(${ORT.CHE.join(' ')})"><path d="M0 -9 V9 M-9 0 H9" stroke="#fff" stroke-width="6" stroke-linecap="butt"/></g>
    ${luecken.map(k => { const [l, o, r, u] = LAENDER[k].box; return `<g class="eu-luecke" data-land="${k}" data-m="${((l + r) / 2).toFixed(0)} ${((o + u) / 2).toFixed(0)}" style="--eigen:${farbeVon(k)}"><path class="eu-griff" d="${LAENDER[k].d}"/><path class="loch" d="${LAENDER[k].d}"/></g>`; }).join('')}
    <g class="eu-gelegt"></g><g class="eu-hell"></g><g class="eu-spur"></g><g class="eu-hervor"></g>
    ${ziel ? `${umriss(ziel, 'zielrand')}<g class="eu-ziel" data-land="${ziel}" transform="translate(${ORT[ziel].join(' ')})"><circle r="31" fill="#fff" fill-opacity=".9" stroke-width="3"/><svg x="-21" y="-24" width="42" height="42">${reiseBild(ziel)}</svg></g>` : ''}
    <g class="eu-kreise">${kreise.map(k => `<g class="eu-kreis" data-land="${k}" data-m="${ORT[k][0] + 27} ${ORT[k][1] - 27}"><circle cx="${ORT[k][0]}" cy="${ORT[k][1]}" r="39"/></g>`).join('')}</g>
    ${ballonAuf ? ballon(ballonAuf) : ''}
  </g></svg>`;
}
export const ballon = k => `<g class="eu-ballon" style="transform: translate(${ORT[k][0]}px, ${ORT[k][1]}px)"><g class="eu-ballon-bild"><g transform="translate(0 -68)">${balloon(0, 0, 0.4)}</g></g></g>`;
export function farbeVon(k) { return FARBEN[LAENDER[k].f % 5]; }
/** Ein Land allein, im gleichen Massstab wie auf der Karte (Rand 6). */
export function teilSvg(k) {
  const [l, o, r, u] = LAENDER[k].box;
  return `<svg class="eu-teil-svg" viewBox="${l - 6} ${o - 6} ${r - l + 12} ${u - o + 12}" aria-hidden="true"><path d="${LAENDER[k].d}" fill="${farbeVon(k)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
/** Die Lupe zeigt Liechtenstein, das auf der Karte nur ein Strich ist. */
export function lupeSvg() {
  const [x, y] = [371.6, 246.6], z = 19, r = 78, [cx, cy] = [600, 150];
  return `<g class="eu-lupe"><path d="M${x} ${y} L${cx - r * 0.75} ${cy - r * 0.7} M${x} ${y} L${cx - r * 0.1} ${cy + r}" stroke-width="3" stroke-dasharray="3 7" fill="none"/><path d="M${cx + 55} ${cy + 55} L${cx + 98} ${cy + 98}" stroke="${WOOD2}" stroke-width="16"/>
    <clipPath id="lupe"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#lupe)"><rect x="${cx - r}" y="${cy - r}" width="${r}" height="${2 * r}" fill="${RED}"/><rect x="${cx}" y="${cy - r}" width="${r}" height="${2 * r}" fill="#ffd95e"/>
    <g transform="translate(${cx} ${cy}) scale(${z}) translate(${-x} ${-y})"><path d="${LIECHTENSTEIN_FEIN}" fill="#fff" stroke-width="0.24"/></g></g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke-width="8"/>${flagge('LIE', cx + 28, cy - 14, 40)}</g>`;
}
