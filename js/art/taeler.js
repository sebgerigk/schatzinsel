// Ein Tal (js/content/taeler.js) in drei Ansichten: als Bild vom Ballon aus, von oben und nur mit Kartenzeichen.
// Alle drei entstehen aus denselben Koordinaten. Jedes Ding ist eine Gruppe .geo-tal mit data-k und einem unsichtbaren
// Umriss .geo-rand: die Tippfläche, die bei Hilfe und Lösung sichtbar wird. Falsch Getipptes wird samt Bild blass.
import { INK } from '../engine/util.js';
import { picture } from './pictures.js';
import { fir, mountain } from './world.js';
import { zeichenSvg, gipfelOben } from './karten.js';

const G1 = '#45b565', G2 = '#2c8f4b', WOOD = '#b0703f', LAKE = '#5cc3e6';
const group = inner => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
const place = (svg, x, y, w) => svg.replace(/<svg class="pic"/, `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}"`);
const r1 = v => v.toFixed(1);

/* ---------- Formen ---------- */

/** Weiche Kurve durch alle Punkte, in kleine Stücke zerlegt (Catmull-Rom). */
function curve(pts, n = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = j => 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * t + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * t * t + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, pts[pts.length - 1]];
}
const line = pts => 'M' + pts.map(p => p.map(r1).join(' ')).join(' L');
/** Ufer: eine leicht unregelmässige Ellipse. */
const shore = ([x, y, rx, ry]) => Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2, w = 1 + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.cos(5 * a);
  return [x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w];
});
/** Umriss um eine Gruppe von Punkten mit Abstand pad (konvexe Hülle, gerundet durch den Strich). */
function hull(pts, pad) {
  const all = pts.flatMap(([x, y, r = 0]) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * (r + pad), y + Math.sin(i * Math.PI / 6) * (r + pad)]))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => { const h = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  // Am Kartenrand abschneiden, damit der Rand ganz zu sehen ist
  return line([...half(all), ...half([...all].reverse())].map(([x, y]) => [Math.max(10, Math.min(790, x)), Math.max(10, Math.min(510, y))])) + 'Z';
}
const mitte = pts => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);

/** Ein Ding des Tals: Zeichnung und Umriss; m: Stelle fürs Häkchen. */
const ding = (k, art, rand, m) => `<g class="geo-tal" data-k="${k}" data-m="${m.map(r1).join(' ')}">${art}${rand}</g>`;
const flaeche = d => `<path class="geo-rand" d="${d}"/>`;
/** Für den Fluss: Umriss als breiter Strich, der Fluss liegt obenauf. */
const band = (d, w) => `<path class="geo-band" d="${d}" fill="none" stroke-width="${w}"/>`;

/* ---------- Blick vom Ballon: Kartenpunkt → Bildpunkt ---------- */

/** Schräg von vorne oben: hinten (y = 0) etwas kleiner und höher im Bild. s ist die Grösse der Dinge dort. */
export function bildPunkt(x, y) {
  const s = 0.8 / (1 - 0.2 * (y / 520));
  return { x: 400 + (x - 400) * s, y: -1095 + 1600 * s, s };
}
const zumBild = pts => pts.map(([x, y]) => { const p = bildPunkt(x, y); return [p.x, p.y]; });

/* ---------- Die drei Ansichten ---------- */

/** Punkt und Richtung auf dem Fluss, wo die Brücke steht. */
function brueckenPlatz(t, map = p => p) {
  const c = map(curve(t.fluss)), i = Math.round((c.length - 1) * t.bruecke);
  const a = c[i - 1], b = c[i + 1];
  return { x: c[i][0], y: c[i][1], deg: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 90 };
}
/** Der Weg vom Dorf über die Brücke und weiter (in Kartenkoordinaten). */
function wegPunkte(t) {
  const b = brueckenPlatz(t), a = b.deg * Math.PI / 180, dx = Math.cos(a) * 34, dy = Math.sin(a) * 34;
  const [vor, nach] = t.weg, from = vor[vor.length - 1];
  const s = Math.hypot(b.x + dx - from[0], b.y + dy - from[1]) < Math.hypot(b.x - dx - from[0], b.y - dy - from[1]) ? 1 : -1;
  return curve([...vor, [b.x + dx * s, b.y + dy * s], [b.x - dx * s, b.y - dy * s], ...nach]);
}
// Die Brücke liegt quer zum Fluss, soll aber nie auf dem Kopf stehen
const quer = deg => ((deg + 90) % 180 + 180) % 180 - 90;

/** extra: was zuoberst dazukommt (Koko, Fähnchen). */
// gedreht: Die Karte liegt verkehrt herum (halbe Drehung). extra bleibt aufrecht, z. B. Fähnchen – ihre Stellen dreht gedrehtePunkt().
const rahmen = (inner, extra = '', gedreht = false) => `<svg class="geo-map" viewBox="0 0 800 520" aria-hidden="true">${group((gedreht ? `<g transform="rotate(180 400 260)">${inner}</g>` : inner) + extra)}</svg>`;
export const gedrehterPunkt = ({ x, y }) => ({ x: 800 - x, y: 520 - y });

export function talBildSvg(t, extra = '') {
  const see = zumBild(shore(t.see)), fluss = line(zumBild(curve(t.fluss))), weg = line(zumBild(wegPunkte(t)));
  const b = brueckenPlatz(t, zumBild), bs = bildPunkt(400, t.fluss[Math.floor(t.fluss.length / 2)][1]).s;
  const berge = [...t.berg].sort((a, c) => a[1] - c[1]).map(([x, y, r], i) => { const p = bildPunkt(x, y + r * 0.55); return { x: p.x, y: p.y, w: r * 2.5, h: r * 2.25, c: i % 2 ? '#6f84a6' : undefined }; });
  const baeume = [...t.wald].sort((a, c) => a[1] - c[1]).map(([x, y], i) => ({ ...bildPunkt(x, y + 16), c: i % 3 === 1 ? G1 : G2 }));
  const haeuser = [...t.dorf].sort((a, c) => a[1] - c[1]).map(([x, y]) => bildPunkt(x, y + 20));
  const seeM = bildPunkt(t.see[0], t.see[1]);
  const dinge = [
    [0, ding('berg', berge.map(m => mountain(m.x, m.y, m.w, m.h, m.c)).join(''),
      flaeche(hull(berge.flatMap(m => [[m.x, m.y - m.h], [m.x - m.w / 2, m.y], [m.x + m.w / 2, m.y]]), 6)), mitte(berge.map(m => [m.x, m.y - m.h / 2])))],
    [1, ding('fluss', `${band(fluss, 74)}<path d="${fluss}" fill="none" stroke-width="28"/><path d="${fluss}" fill="none" stroke="${LAKE}" stroke-width="20"/>`, '', zumBild(curve(t.fluss))[Math.round(curve(t.fluss).length * (t.bruecke > 0.55 ? 0.3 : 0.8))])],
    [2, ding('see', `<path d="${line(see)}Z" fill="${LAKE}"/><path d="M${r1(seeM.x - 40)} ${r1(seeM.y - 6)} q10 -6 20 0 M${r1(seeM.x + 16)} ${r1(seeM.y + 8)} q10 -6 20 0" fill="none" stroke="#fff" stroke-width="3"/>`, flaeche(line(see) + 'Z'), [seeM.x, seeM.y])],
    [3, `<path d="${weg}" fill="none" stroke-width="17"/><path d="${weg}" fill="none" stroke="#f3dca8" stroke-width="10"/>`],
    [4, ding('bruecke', `<g transform="translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(quer(b.deg))}) scale(${r1(bs)})"><rect x="-34" y="-13" width="68" height="26" rx="3" fill="${WOOD}"/><path d="M-17 -13 V13 M0 -13 V13 M17 -13 V13" stroke="#8a5530" stroke-width="2.5"/><path d="M-37 -15 H37 M-37 15 H37" stroke-width="5"/></g>`,
      `<circle class="geo-rand" cx="${r1(b.x)}" cy="${r1(b.y)}" r="40"/>`, [b.x, b.y])],
    [5 + mitte(t.wald)[1] / 520, ding('wald', baeume.map(p => fir(p.x, p.y, 0.72 * p.s, p.c)).join(''),
      flaeche(hull(baeume.flatMap(p => [[p.x, p.y - 78 * p.s], [p.x - 24 * p.s, p.y], [p.x + 24 * p.s, p.y]]), 8)), mitte(baeume.map(p => [p.x, p.y - 34])))],
    [5 + mitte(t.dorf)[1] / 520, ding('dorf', haeuser.map(p => place(picture('haus'), p.x - 33 * p.s, p.y - 58 * p.s, 66 * p.s)).join(''),
      flaeche(hull(haeuser.flatMap(p => [[p.x, p.y - 50 * p.s], [p.x - 28 * p.s, p.y - 6], [p.x + 28 * p.s, p.y - 6]]), 8)), mitte(haeuser.map(p => [p.x, p.y - 26])))],
  ].sort((a, c) => a[0] - c[0]).map(d => d[1]).join('');
  return rahmen(`<rect x="2" y="2" width="796" height="516" rx="26" fill="#dff4fb" stroke="none"/>
    <path d="M2 190 Q180 162 400 180 Q620 164 798 188 V492 Q798 518 772 518 H28 Q2 518 2 492Z" fill="#8fcf6f" stroke="none"/>
    <path d="M2 212 Q200 188 400 200 Q600 188 798 210 V492 Q798 518 772 518 H28 Q2 518 2 492Z" fill="#a6d98b" stroke="none"/>${dinge}`, extra);
}

export function talObenSvg(t, extra = '', gedreht = false) {
  const see = line(shore(t.see)) + 'Z', fluss = line(curve(t.fluss)), weg = line(wegPunkte(t));
  const b = brueckenPlatz(t);
  const krone = ([x, y], i) => `<circle cx="${x + 5}" cy="${y + 5}" r="27" fill="#2a6b3a" stroke="none" opacity=".35"/><circle cx="${x}" cy="${y}" r="27" fill="${i % 3 === 1 ? G1 : G2}"/><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#1f6b38" stroke-width="2.5"/>`;
  const dach = ([x, y], i) => { const [w, h] = i % 2 ? [38, 38] : [38, 44]; return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="#ea4630"/><path d="M${x} ${y - h / 2} V${y + h / 2}" stroke-width="3"/>`; };   // First von vorne nach hinten, wie im Bild
  return rahmen(`<rect x="2" y="2" width="796" height="516" rx="26" fill="#a6d98b"/>
    ${ding('fluss', `${band(fluss, 74)}<path d="${fluss}" fill="none" stroke-width="24"/><path d="${fluss}" fill="none" stroke="${LAKE}" stroke-width="16"/>`, '', flussMitte(t))}
    ${ding('berg', t.berg.map(g => gipfelOben(...g)).join(''), flaeche(hull(t.berg, 12)), mitte(t.berg))}
    ${ding('see', `<path d="${see}" fill="${LAKE}"/><path d="M${t.see[0] - 40} ${t.see[1] - 8} q10 -6 20 0 M${t.see[0] + 16} ${t.see[1] + 12} q10 -6 20 0" fill="none" stroke="#fff" stroke-width="3"/>`, flaeche(see), t.see)}
    <path d="${weg}" fill="none" stroke-width="16"/><path d="${weg}" fill="none" stroke="#f3dca8" stroke-width="9"/>
    ${ding('bruecke', `<g transform="translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(quer(b.deg))})"><rect x="-28" y="-12" width="56" height="24" rx="3" fill="${WOOD}"/><path d="M-31 -14 H31 M-31 14 H31" stroke-width="4.5"/></g>`, `<circle class="geo-rand" cx="${r1(b.x)}" cy="${r1(b.y)}" r="40"/>`, [b.x, b.y])}
    ${ding('wald', t.wald.map(krone).join(''), flaeche(hull(t.wald, 34)), mitte(t.wald))}
    ${ding('dorf', t.dorf.map(dach).join(''), flaeche(hull(t.dorf, 34)), mitte(t.dorf))}`, extra, gedreht);
}

/** Die Mitte von Berg, Wald, See und Dorf. */
export const talMitten = t => ({ berg: mitte(t.berg), wald: mitte(t.wald), see: [t.see[0], t.see[1]], dorf: mitte(t.dorf) });

/** Nur mit Kartenzeichen (wie in Station „Kartenzeichen“). */
export function talZeichenSvg(t, extra = '', gedreht = false) {
  const see = line(shore(t.see)) + 'Z', fluss = line(curve(t.fluss)), weg = line(wegPunkte(t));
  const b = brueckenPlatz(t);
  const wald = hull(t.wald, 20);
  return rahmen(`<rect x="2" y="2" width="796" height="516" rx="26" fill="#f4f1e4"/>
    ${ding('fluss', `${band(fluss, 74)}<path d="${fluss}" fill="none" stroke-width="15"/><path d="${fluss}" fill="none" stroke="${LAKE}" stroke-width="9"/>`, '', flussMitte(t))}
    ${ding('berg', t.berg.map(([x, y, r]) => place(zeichenSvg('berg'), x - r * 0.95, y - r * 0.95, r * 1.9)).join(''), flaeche(hull(t.berg, 12)), mitte(t.berg))}
    ${ding('see', `<path d="${see}" fill="${LAKE}"/>`, flaeche(see), t.see)}
    <path d="${weg}" fill="none" stroke-width="13"/><path d="${weg}" fill="none" stroke="#ffe08a" stroke-width="7"/>
    ${ding('bruecke', `<g transform="translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(quer(b.deg))})"><rect x="-26" y="-9" width="52" height="18" fill="#fff" stroke="none"/><path d="M-26 -9 H26 M-26 9 H26 M-33 -17 L-26 -9 M33 -17 L26 -9 M-33 17 L-26 9 M33 17 L26 9" fill="none" stroke-width="4"/></g>`, `<circle class="geo-rand" cx="${r1(b.x)}" cy="${r1(b.y)}" r="40"/>`, [b.x, b.y])}
    ${ding('wald', `<path d="${wald}" fill="#b8e0a0" stroke-width="3"/>${t.wald.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${G2}" stroke-width="2.5"/>`).join('')}`, flaeche(hull(t.wald, 34)), mitte(t.wald))}
    ${ding('dorf', t.dorf.map(([x, y]) => `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" fill="#ea4630" stroke-width="3"/>`).join(''), flaeche(hull(t.dorf, 34)), mitte(t.dorf))}`, extra, gedreht);
}
/** Häkchen für den Fluss: auf dem längeren Stück neben der Brücke. */
const flussMitte = t => { const c = curve(t.fluss); return c[Math.round(c.length * (t.bruecke > 0.55 ? 0.3 : 0.8))]; };

/* ---------- Fähnchen und Koko („Wo ist Koko?“) ---------- */

/** Ein Fähnchen, das im Boden steckt; der unsichtbare Kreis ist die Tippfläche. */
export const fahne = (id, x, y) => `<g class="geo-fahne" data-ort="${id}" data-m="${r1(x + 26)} ${r1(y - 66)}"><g class="geo-fahne-bild">
  <circle class="geo-ring" cx="${r1(x)}" cy="${r1(y - 20)}" r="53"/><ellipse cx="${r1(x)}" cy="${r1(y)}" rx="12" ry="5" fill="${INK}" stroke="none" opacity=".35"/>
  <path d="M${r1(x)} ${r1(y)} V${r1(y - 58)}" stroke-width="6"/><path d="M${r1(x + 2)} ${r1(y - 58)} L${r1(x + 38)} ${r1(y - 44)} L${r1(x + 2)} ${r1(y - 30)}Z" fill="#ffcb3d"/></g></g>`;

/** Koko steht im Tal (Fussspitze bei x, y). */
export const kokoImTal = (x, y, s = 1) => `<g class="geo-koko-steht" transform="translate(${r1(x)} ${r1(y)}) scale(${s.toFixed(2)})"><ellipse rx="24" ry="7" fill="${INK}" stroke="none" opacity=".3"/>
  <path d="M-8 -8 V0 M8 -8 V0" stroke="#f0a020" stroke-width="5"/><path d="M-20 -36 Q-34 -20 -24 -8Z M20 -36 Q34 -20 24 -8Z" fill="#2f86d8"/><ellipse cy="-30" rx="20" ry="25" fill="#ea4630"/><ellipse cy="-24" rx="11" ry="15" fill="#ff8a66" stroke="none"/>
  <circle cy="-62" r="21" fill="#ea4630"/><ellipse cx="-9" cy="-61" rx="8" ry="9" fill="#fff4dc" stroke="none"/><ellipse cx="9" cy="-61" rx="8" ry="9" fill="#fff4dc" stroke="none"/>
  <circle cx="-8" cy="-62" r="4" fill="${INK}" stroke="none"/><circle cx="8" cy="-62" r="4" fill="${INK}" stroke="none"/><path d="M-7 -56 Q0 -61 7 -56 Q6 -46 0 -42 Q-6 -46 -7 -56Z" fill="#ffcb3d" stroke-width="3"/>
  <path d="M-23 -72 Q-14 -90 0 -91 Q14 -90 23 -72 Q0 -80 -23 -72Z" fill="#2f2a3d" stroke-width="3"/></g>`;
