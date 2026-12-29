// Statische Entwürfe für die Balloninsel. Aufruf über den Entwicklungs-Server:
//   http://localhost:8137/docs/mockups/geografie/mockup.html?view=map|island|vonoben|weg|tiere
// Nutzt CSS und Grafik der App (js/art/*), baut die Bildschirme aber von Hand nach – die App selbst bleibt unverändert.
import { islandSvg, shipSvg, compassSvg, sceneSvg, chestSvg, palm } from '../../../js/art/world.js';
import { createKoko } from '../../../js/art/koko.js';
import { ICON, coinSvg, starSvg } from '../../../js/art/icons.js';
import { skySvg } from '../../../js/art/world.js';
import { picture } from '../../../js/art/pictures.js';
import { balloon, geoIslandSvg, NEW_PICS, TOP, pic, lookDown, routeMap, routeChip, habitatMap, signIconBerge } from './geo-art.js';

const view = new URLSearchParams(location.search).get('view') || 'map';
const app = document.getElementById('app');
const screen = document.createElement('div');
app.appendChild(screen);

const KOKO = {
  map: 'Ahoi, Kapitän! Wohin segeln wir heute? Tippe auf eine Insel!',
  island: 'Willkommen auf der Balloninsel! Steig ein – von hier oben sehen wir alles.',
  vonoben: 'So sieht der Eimer von der Seite aus. Wie sieht er von oben aus?',
  weg: 'Geh an der Palme vorbei, über die Brücke, bis zur Hütte.',
  tiere: 'Wo wohnt die Kuh? Tippe auf ihr Zuhause.',
};

function koko(text) {
  const k = createKoko();
  screen.appendChild(k.el);
  k.show(text);
}

/* ---------- Schatzkarte mit fünf Inseln ---------- */
function route(n) {
  return Array.from({ length: n }, (_, i) => {
    const x = 2 + 96 * (i + 0.5) / n;
    const y = i % 2 ? 70 : 60;
    return `M66 89 C ${(66 + x) / 2} 86, ${x} ${y + 16}, ${x.toFixed(1)} ${y}`;
  }).join(' ');
}

function mapScreen() {
  screen.className = 'screen screen-map';
  const list = [
    ['lesen', 'Leseinsel', 21, 45], ['schreiben', 'Schreibinsel', 9, 24], ['rechnen', 'Recheninsel', 30, 78],
    ['programmieren', 'Programmierinsel', 6, 27], ['geo', 'Balloninsel', 0, 33],
  ];
  const islands = list.map(([id, name, got, max]) => `<button class="island island-${id}">
      ${id === 'geo' ? geoIslandSvg() : islandSvg(id)}
      <span class="ribbon">${name}</span>
      <span class="isl-stars">${starSvg(true)}<b>${got}</b><i>/ ${max}</i></span>
    </button>`).join('');
  screen.innerHTML = `
    <div class="map-sea"></div>
    <svg class="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${route(5)}"/></svg>
    <header class="hud">
      <div class="plank">Schatzkarte</div>
      <div class="hud-right">
        <div class="coins">${coinSvg()}<b>23</b></div>
        <button class="round-btn parents" aria-label="Elternbereich">${ICON.gear}</button>
      </div>
    </header>
    <div class="islands n5">${islands}</div>
    <button class="map-ship" aria-label="Mein Schiff">${shipSvg({ segel: 'blau', flagge: 'rot', extras: ['wimpel'] })}<span class="ship-label">Mein Schiff</span></button>
    <button class="map-compass" aria-label="Kompass">${compassSvg()}</button>`;
  koko(KOKO.map);
}

/* ---------- Inselbildschirm, Gebiet Strand (Kopie der Anordnung aus island.js) ---------- */
const MIN_COL = 15;
function layout(count, w, h, vmin) {
  const rows = Math.max(2, Math.ceil(count / Math.max(1, Math.floor(w / (MIN_COL * vmin)))));
  const cols = Math.ceil(count / rows);
  const colW = w / cols, rowH = h / rows;
  const font = Math.max(12, Math.min(22, colW * .11, 2.5 * vmin));
  const label = 2 * font * 1.15 + 10;
  const extra = 5.2 * vmin + label;
  const m = Math.max(6 * vmin, Math.min(13.5 * vmin, colW * .74, rowH - extra - 2 * vmin));
  const zig = Math.max(0, Math.min(5 * vmin, rowH - m - extra - 2 * vmin));
  const top = Math.max(vmin, (rowH - m - extra - zig) / 2);
  const pts = Array.from({ length: count }, (_, i) => {
    const r = Math.floor(i / cols), k = i % cols;
    const c = r % 2 ? cols - 1 - k : k;
    return { x: (c + .5) * colW, y: r * rowH + top + m / 2 + (k % 2 ? zig : 0), r, c };
  });
  return { pts, colW, m, font };
}
function routePath(pts, colW) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.r === b.r) { const mx = (a.x + b.x) / 2; d += ` C${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`; }
    else { const out = (a.r % 2 ? -1 : 1) * colW * .55; d += ` C${a.x + out} ${a.y}, ${b.x + out} ${b.y}, ${b.x} ${b.y}`; }
  }
  return d;
}
function signSvg(iconSvg) {
  return `<svg class="sign-svg" viewBox="0 0 120 124" aria-hidden="true"><g stroke="#3b2a20" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <rect x="54" y="52" width="12" height="68" rx="3" fill="#8a5530"/>
    <g class="sign-face"><path d="M14 16 H96 L114 38 L96 60 H14Z" fill="#d9a066"/>${iconSvg}</g></g></svg>`;
}
const jungleIcon = '<path d="M62 50 Q44 38 62 18 Q80 38 62 50Z" fill="#45b565"/><path d="M62 48 V24" fill="none" stroke-width="2.5"/>';

function islandScreen() {
  screen.className = 'screen screen-island';
  const stations = [['Von oben', 3], ['Kokos Zimmer', 0], ['Die Insel von oben', 0], ['Karten\u00adzeichen', 0]];
  screen.innerHTML = `
    <div class="scene">${sceneSvg('strand')}</div>
    <header class="hud">
      <button class="round-btn back" aria-label="Zurück zur Karte">${ICON.back}</button>
      <div class="plank">Balloninsel<span class="area-name">Strand</span></div>
      <div class="hud-right"><div class="coins">${coinSvg()}<b>23</b></div></div>
    </header>
    <div class="stations"><div class="track">
      <svg class="route" aria-hidden="true"><path/></svg>
      ${stations.map(([t, st], i) => {
        const open = i <= 1;
        return `<button class="station ${open ? 'open' : 'locked'} ${i === 1 ? 'next' : ''}">
          <span class="medal">${open ? i + 1 : ICON.lock}</span>
          <span class="st-stars">${[1, 2, 3].map(k => starSvg(k <= st)).join('')}</span>
          <span class="st-title">${t}</span></button>`;
      }).join('')}
      <button class="area-sign next-sign locked">${signSvg(jungleIcon)}<span class="st-title">${ICON.lock}Dschungel</span></button>
    </div></div>
    <div class="geo-sky-balloon"><svg viewBox="-60 -6 120 186" aria-hidden="true"><g stroke="#3b2a20" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${balloon(0, 0, 1)}</g></svg></div>`;
  koko(KOKO.island);
  const scroller = screen.querySelector('.stations');
  const placed = [...screen.querySelectorAll('.track > button')];
  const w = scroller.clientWidth, h = scroller.clientHeight;
  const vmin = Math.min(innerWidth, innerHeight) / 100;
  const { pts, colW, m, font } = layout(placed.length, w, h, vmin);
  scroller.style.setProperty('--m', m + 'px');
  scroller.style.setProperty('--colw', colW + 'px');
  scroller.style.setProperty('--font', font + 'px');
  placed.forEach((b, i) => { b.style.left = pts[i].x + 'px'; b.style.top = pts[i].y + 'px'; });
  const face = screen.querySelector('.next-sign .sign-face');
  if (face && pts[pts.length - 1].r % 2 === 1) face.setAttribute('transform', 'translate(120 0) scale(-1 1)');
  const r = screen.querySelector('.route');
  r.setAttribute('viewBox', `0 0 ${w} ${h}`);
  r.querySelector('path').setAttribute('d', routePath(pts, colW));
}

/* ---------- Runden-Bildschirm ---------- */
function horizon() {
  const isle = geoIslandSvg().replace('<svg class="island-svg"', '<svg x="1410" y="38" width="180" height="139"');
  return `<svg class="horizon-svg" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="horizonSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2bb0cf"/><stop offset="1" stop-color="#7fe0ea"/></linearGradient></defs>
    <rect y="150" width="1600" height="150" fill="url(#horizonSea)"/><path d="M0 150 H1600" stroke="#bdeefa" stroke-width="4"/>
    <g class="sea-lines" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55">
      <path d="M60 196 q14 -10 28 0 t28 0"/><path d="M420 184 q14 -10 28 0 t28 0 t28 0"/><path d="M820 210 q14 -10 28 0 t28 0"/></g>
    ${isle}</svg>`;
}

function roundScreen(title, done, body) {
  screen.className = 'screen screen-round';
  screen.innerHTML = `
    <div class="sky">${skySvg()}</div>
    <div class="horizon">${horizon()}</div>
    <div class="rail"></div>
    <div class="deck"></div>
    <header class="round-top">
      <button class="round-btn back" aria-label="Zurück zur Insel">${ICON.back}</button>
      <div class="progress">${Array.from({ length: 8 }, (_, k) => `<i class="${k < done ? 'done' : k === done ? 'now' : ''}"></i>`).join('')}<span class="progress-goal">${coinSvg()}</span></div>
      <div class="plank small">${title}</div>
    </header>
    <main class="task-area"><div class="task">${body}</div></main>`;
}

function vonoben() {
  const opts = [['tasse', ''], ['eimer', ''], ['ball', 'no'], ['topf', '']];
  roundScreen('Von oben', 2, `<div class="geo-vonoben">
    <div class="panel geo-object">${lookDown()}<div class="geo-side">${picture('eimer')}</div></div>
    <div class="geo-tops">${opts.map(([k, cls]) => `<button class="choice panel choice-pic ${cls}" ${cls ? 'disabled' : ''}>${pic(TOP[k]())}</button>`).join('')}</div>
  </div>`);
  koko(KOKO.vonoben);
}

function weg() {
  roundScreen('Dem Weg nach', 1, `<div class="geo-weg">
    <div class="geo-chips panel">
      <span class="geo-chip done">${routeChip.palme()}</span><b>›</b>
      <span class="geo-chip">${routeChip.bruecke()}</span><b>›</b>
      <span class="geo-chip">${routeChip.huette()}</span>
      <button class="listen-btn geo-hoer" aria-label="Nochmal hören">${ICON.sound}</button>
    </div>
    <div class="panel geo-mapbox">${routeMap()}</div>
  </div>`);
  koko(KOKO.weg);
}

function tiere() {
  const tray = [['kuh', NEW_PICS.kuh(), 'picked'], ['murmeltier', NEW_PICS.murmeltier(), ''], ['eichhoernchen', NEW_PICS.eichhoernchen(), '']];
  roundScreen('Wo wohnt das Tier?', 5, `<div class="geo-tiere">
    <div class="panel geo-mapbox">${habitatMap()}</div>
    <div class="geo-tray">${tray.map(([k, svg, cls]) => `<button class="choice panel choice-pic geo-animal ${cls}" data-k="${k}">${pic(svg.replace(/^<svg[^>]*><g[^>]*>|<\/g><\/svg>$/g, ''))}</button>`).join('')}</div>
  </div>`);
  koko(KOKO.tiere);
}

({ map: mapScreen, island: islandScreen, vonoben, weg, tiere }[view] || mapScreen)();
void palm; void chestSvg;
