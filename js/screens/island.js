// Insel-Bildschirm: ein Gebiet der Insel (Strand, Dschungel, Höhle) mit höchstens 7 Stationen.
// Der Weg schlängelt sich in Reihen über den Boden; am Ende führt ein Wegweiser ins nächste Gebiet,
// das sich öffnet, sobald die letzte Station davor geschafft ist.
import { register, go } from '../engine/router.js';
import { getState, settings, hasFlag, setFlag, takeNeu } from '../engine/storage.js';
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shake, pick } from '../engine/util.js';
import { ISLANDS, visibleStations, areasOf } from '../content/stations.js';
import { sceneSvg, chestSvg, balloonSvg } from '../art/world.js';
import { bergeSceneSvg, SIGN_BERGE } from '../art/berge.js';
import { createKoko } from '../art/koko.js';
import { ICON, coinSvg, starSvg } from '../art/icons.js';
import { medalSvg, tableSvg } from '../art/sea.js';

const welcomed = new Set();
const MIN_COL = 15;   // schmalste Spalte (vmin) – darunter kommt eine Reihe dazu

/**
 * Plätze für n Stationen und die Truhe in einer Fläche w × h (px).
 * Reihe für Reihe, abwechselnd von links und von rechts, wie eine Schlange.
 */
function layout(count, w, h, vmin) {
  const rows = Math.max(2, Math.ceil(count / Math.max(1, Math.floor(w / (MIN_COL * vmin)))));
  const cols = Math.ceil(count / rows);
  const colW = w / cols, rowH = h / rows;
  const font = Math.max(12, Math.min(22, colW * .11, 2.5 * vmin));
  const label = 2 * font * 1.15 + 10;                      // höchstens zwei Zeilen
  const extra = 5.2 * vmin + label;                        // Sterne und Schild unter der Münze
  const m = Math.max(6 * vmin, Math.min(13.5 * vmin, colW * .74, rowH - extra - 2 * vmin));
  const zig = Math.max(0, Math.min(5 * vmin, rowH - m - extra - 2 * vmin));
  const top = Math.max(vmin, (rowH - m - extra - zig) / 2);   // Reihe mittig in ihrem Streifen
  const pts = Array.from({ length: count }, (_, i) => {
    const r = Math.floor(i / cols), k = i % cols;
    const c = r % 2 ? cols - 1 - k : k;
    return { x: (c + .5) * colW, y: r * rowH + top + m / 2 + (k % 2 ? zig : 0), r, c };
  });
  return { pts, colW, m, font };
}

/** Gepunkteter Weg durch alle Plätze; am Ende einer Reihe eine Kehre nach aussen. */
function routePath(pts, colW) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.r === b.r) {
      const mx = (a.x + b.x) / 2;
      d += ` C${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
    } else {
      const out = (a.r % 2 ? -1 : 1) * colW * .55;
      d += ` C${a.x + out} ${a.y}, ${b.x + out} ${b.y}, ${b.x} ${b.y}`;
    }
  }
  return d;
}

/** Wegweiser ins nächste (dir 1) oder vorige (dir -1) Gebiet, mit kleinem Bild des Ziels. */
function signSvg(dir, target) {
  const icon = {
    strand: '<circle cx="62" cy="38" r="12" fill="#ffcb3d"/>',
    dschungel: '<path d="M62 50 Q44 38 62 18 Q80 38 62 50Z" fill="#45b565"/><path d="M62 48 V24" fill="none" stroke-width="2.5"/>',
    hoehle: '<path d="M52 50 L58 26 L64 20 L70 50Z" fill="#7fd3f0"/><path d="M64 50 L70 32 L76 50Z" fill="#ff9ecf"/>',
    berge: SIGN_BERGE,
    vulkan: '<path d="M46 52 L58 28 H66 L78 52Z" fill="#8a5a44"/><path d="M58 28 Q62 22 66 28Z" fill="#ff7a2e"/><circle cx="62" cy="18" r="5" fill="#fff"/>',
  }[target] || '';
  const board = dir > 0 ? 'M14 16 H96 L114 38 L96 60 H14Z' : 'M106 16 H24 L6 38 L24 60 H106Z';
  return `<svg class="sign-svg" viewBox="0 0 120 124" aria-hidden="true"><g stroke="#3b2a20" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <rect x="54" y="52" width="12" height="68" rx="3" fill="#8a5530"/>
    <g class="sign-face"><path d="${board}" fill="#d9a066"/>${icon}</g></g></svg>`;
}

register('island', (el, { island, area: wantArea }) => {
  const isl = ISLANDS[island];
  const state = getState();
  const list = visibleStations(isl, state);   // alle sichtbaren Stationen: für Nummern und Freischalten
  const areas = areasOf(isl, state);
  const stars = s => state.stars[s.id] || 0;
  const unlockAll = settings().unlockAll;   // Einstellung der Eltern
  // Offen: die erste Station, jede nach einer geschafften – und jede schon geschaffte (auch wenn davor eine neue eingefügt wurde).
  const unlocked = i => unlockAll || i === 0 || stars(list[i - 1]) > 0 || stars(list[i]) > 0;
  const posOf = st => list.findIndex(x => x.id === st.id);
  const areaOpen = k => k === 0 || unlocked(posOf(areas[k].list[0]));
  const allDone = list.every(s => stars(s) > 0);
  const nextIdx = list.findIndex(s => !(stars(s) > 0));
  // Welches Gebiet? Das gewünschte, wenn es offen ist; sonst das mit der nächsten Station; sonst das letzte.
  let ai = areas.findIndex(a => a.id === wantArea);
  if (ai < 0 || !areaOpen(ai)) ai = nextIdx < 0 ? areas.length - 1 : areas.findIndex(a => a.list.some(s => s.id === list[nextIdx].id));
  if (ai < 0) ai = 0;
  const area = areas[ai];
  const lastArea = ai === areas.length - 1;
  const nextOpen = !lastArea && areaOpen(ai + 1);
  // Ein neues Gebiet wird beim ersten Besuch angesagt.
  const freshArea = ai > 0 && !hasFlag('gebiet', island + ':' + area.id);
  if (ai > 0) setFlag('gebiet', island + ':' + area.id);
  // Der Kartentisch (freies Spielen) steht auf der Programmierinsel, sobald die „Lange Reise" geschafft ist.
  const table = island === 'programmieren' && (unlockAll || state.stars['prog-reise'] > 0);

  const items = area.list.map(posOf);   // Plätze in list
  el.innerHTML = `
    <div class="scene">${area.id === 'berge' ? bergeSceneSvg() : sceneSvg(area.id)}${island === 'geo' ? `<div class="sky-balloon deco" data-deko="ballon"><div class="deco-body">${balloonSvg()}</div></div>` : ''}</div>
    <header class="hud">
      <button class="round-btn back" aria-label="Zurück zur Karte">${ICON.back}</button>
      <div class="plank">${isl.name}<span class="area-name">${area.name}</span></div>
      <div class="hud-right">
        ${table ? `<button class="round-btn tisch-btn" aria-label="Kartentisch">${tableSvg()}</button>` : ''}
        <div class="coins">${coinSvg()}<b>${state.coins}</b></div>
      </div>
    </header>
    <div class="stations"><div class="track">
      <svg class="route" aria-hidden="true"><path/></svg>
      ${ai > 0 ? `<button class="area-sign back-sign" data-go="${ai - 1}" aria-label="Zurück: ${areas[ai - 1].name}">${signSvg(-1, areas[ai - 1].id)}<span class="st-title">${areas[ai - 1].name}</span></button>` : ''}
      ${items.map(i => {
        const s = list[i], open = unlocked(i);
        return `<button class="station ${open ? 'open' : 'locked'} ${i === nextIdx ? 'next' : ''}" data-i="${i}">
          <span class="medal">${open ? i + 1 : ICON.lock}</span>
          <span class="st-stars">${[1, 2, 3].map(k => starSvg(k <= stars(s))).join('')}${(state.medals || {})[s.id] ? medalSvg() : ''}</span>
          <span class="st-title">${s.title}</span>
        </button>`;
      }).join('')}
      ${lastArea ? `<button class="goal ${allDone ? 'open' : ''}" aria-label="Schatztruhe">${chestSvg()}</button>`
        : `<button class="area-sign next-sign ${nextOpen ? 'open' : 'locked'}" data-go="${ai + 1}" aria-label="Weiter: ${areas[ai + 1].name}">${signSvg(1, areas[ai + 1].id)}<span class="st-title">${nextOpen ? '' : ICON.lock}${areas[ai + 1].name}</span></button>`}
    </div></div>`;

  const koko = createKoko();
  el.appendChild(koko.el);
  if (freshArea) koko.say(P('gebiet_' + area.id));
  else if (takeNeu(island)) { welcomed.add(island); koko.say(P('insel_neu')); }
  else if (!welcomed.has(island)) { welcomed.add(island); koko.say(P(isl.welcome)); } else koko.show(P('island_again'));
  // Balloninsel: Beim ersten Besuch eines neuen Gebiets steigt der Ballon ein Stück höher.
  if (freshArea && island === 'geo') {
    const rise = document.createElement('div');
    rise.className = 'balloon-rise';
    rise.innerHTML = balloonSvg();
    el.appendChild(rise);
    sfx('whoosh');
    setTimeout(() => rise.remove(), 3400);
  }

  // Alles auf die Fläche verteilen – neu, sobald sich die Grösse ändert (iPad drehen).
  const scroller = el.querySelector('.stations');
  const placed = [...el.querySelectorAll('.track > button, .track > .goal')];
  const route = el.querySelector('.route');
  function place() {
    const w = scroller.clientWidth, h = scroller.clientHeight;
    if (!w || !h) return;
    const vmin = Math.min(window.innerWidth, window.innerHeight) / 100;
    const { pts, colW, m, font } = layout(placed.length, w, h, vmin);
    scroller.style.setProperty('--m', m + 'px');
    scroller.style.setProperty('--colw', colW + 'px');
    scroller.style.setProperty('--font', font + 'px');
    placed.forEach((b, i) => { b.style.left = pts[i].x + 'px'; b.style.top = pts[i].y + 'px'; });
    // Der Wegweiser ins nächste Gebiet zeigt in die Laufrichtung: Ungerade Reihen laufen nach links.
    const face = el.querySelector('.next-sign .sign-face');
    if (face) face.setAttribute('transform', pts[pts.length - 1].r % 2 === 1 ? 'translate(120 0) scale(-1 1)' : '');
    route.setAttribute('viewBox', `0 0 ${w} ${h}`);
    route.querySelector('path').setAttribute('d', routePath(pts, colW));
  }
  place();
  const ro = new ResizeObserver(place);
  ro.observe(scroller);

  el.querySelector('.back').addEventListener('click', () => { sfx('tap'); go('map'); });
  if (table) el.querySelector('.tisch-btn').addEventListener('click', () => { sfx('pop'); go('kartentisch'); });
  scroller.addEventListener('click', e => {
    // Die Schatztruhe am Ende der Insel: geht auf, wenn alle Stationen geschafft sind.
    const goal = e.target.closest('.goal');
    if (goal) {
      sfx(allDone ? 'correct' : 'tap');
      wiggle(goal);
      koko.say(P(allDone ? 'truhe_offen' : 'truhe_zu'));
      return;
    }
    const sign = e.target.closest('.area-sign');
    if (sign) {
      const k = Number(sign.dataset.go);
      if (!areaOpen(k)) { sfx('wrong'); shake(sign); koko.say(P('gebiet_zu')); return; }
      sfx('sail');
      go('island', { island, area: areas[k].id });
      return;
    }
    const btn = e.target.closest('.station');
    if (!btn) return;
    const i = Number(btn.dataset.i);
    if (!unlocked(i)) {
      sfx('wrong');
      shake(btn);
      koko.say(P('locked'));
      return;
    }
    sfx('pop');
    go('round', { island, idx: list[i].idx });
  });
  // Tiere im Bild liegen auch unter der Stationsfläche – deshalb hört der ganze Bildschirm zu.
  el.addEventListener('click', e => { if (!e.target.closest('button, .koko')) tickle(e); });

  /** Tiere im Bild (Krebs, Seestern, Schmetterling …): Antippen lässt sie hüpfen, Koko sagt etwas dazu. */
  function tickle(e) {
    const hit = [...el.querySelectorAll('.scene .deco')].find(d => {
      const r = d.getBoundingClientRect();
      return e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12;
    });
    if (!hit) return;
    sfx('pop');
    wiggle(hit.querySelector('.deco-body') || hit);
    koko.say(pick(P('deko_' + hit.dataset.deko)));
  }
  return () => ro.disconnect();
});

/** Kurzes Hüpfen (CSS-Klasse wird neu gesetzt, damit es auch beim zweiten Antippen wieder hüpft). */
function wiggle(node) {
  node.classList.remove('wiggle');
  void node.getBoundingClientRect();
  node.classList.add('wiggle');
}
