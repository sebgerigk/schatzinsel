// Recheninsel, Form und Raum: Formen erkennen, Lagebegriffe (über, unter, links, rechts) und Spiegeln.
import { INK, rnd, pick, shuffle } from '../engine/util.js';
import { P, content } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { picture } from '../art/pictures.js';
import { ICON } from '../art/icons.js';

/* ---------- Formen ---------- */

const FARBEN = ['#ea4630', '#2f86d8', '#45b565', '#ffcb3d', '#ff7e9d', '#9b6be0', '#f08a2c'];

/** Eine Form im 100er-Raster. type: kreis, oval, dreieck, quadrat, rechteck, fuenfeck. */
function shapeSvg({ type, color, size, rot, variant }) {
  const r = 40 * size;
  let d;
  if (type === 'kreis') return `<circle cx="50" cy="50" r="${r}" fill="${color}"/>`;
  if (type === 'oval') return `<ellipse cx="50" cy="50" rx="${r}" ry="${r * 0.58}" fill="${color}" transform="rotate(${rot} 50 50)"/>`;
  if (type === 'quadrat') d = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * r * 0.8, y * r * 0.8]);
  if (type === 'rechteck') d = [[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]].map(([x, y]) => [x * r, y * r * (variant ? 0.8 : 1)]);
  if (type === 'dreieck') {
    // gleichseitig, rechtwinklig oder schmal – damit nicht nur ein Dreieck „richtig aussieht"
    const forms = [[[0, -1], [0.95, 0.75], [-0.95, 0.75]], [[-0.9, -0.9], [0.9, 0.8], [-0.9, 0.8]], [[0, -1], [0.45, 0.95], [-0.45, 0.95]], [[-1, 0.6], [1, 0.6], [0.3, -0.7]]];
    d = forms[variant % forms.length].map(([x, y]) => [x * r, y * r]);
  }
  if (type === 'fuenfeck') d = Array.from({ length: 5 }, (_, k) => [Math.sin(k * 1.2566) * r, -Math.cos(k * 1.2566) * r]);
  const pts = d.map(([x, y]) => `${(50 + x).toFixed(1)},${(50 + y).toFixed(1)}`).join(' ');
  return `<polygon points="${pts}" fill="${color}" transform="rotate(${rot} 50 50)"/>`;
}

// Was gesucht wird, was dazu zählt und was zum Verwechseln danebenliegt.
const SUCHE = {
  kreis: { ziel: ['kreis'], sonst: ['dreieck', 'quadrat', 'rechteck'] },
  'kreis-oval': { ziel: ['kreis'], sonst: ['oval', 'oval', 'dreieck', 'quadrat'] },
  dreieck: { ziel: ['dreieck'], sonst: ['kreis', 'quadrat', 'rechteck', 'fuenfeck'] },
  viereck: { ziel: ['quadrat', 'rechteck'], sonst: ['kreis', 'dreieck', 'fuenfeck', 'oval'] },
  quadrat: { ziel: ['quadrat'], sonst: ['rechteck', 'rechteck', 'dreieck', 'kreis'] },
};

function makeFormen() {
  return ['kreis', 'dreieck', 'viereck', 'dreieck', 'quadrat', 'kreis-oval'].map((such, i) => {
    const { ziel, sonst } = SUCHE[such];
    const count = rnd(2, 4);
    const hard = i >= 3;   // später gedreht und in verschiedenen Grössen
    const make = type => ({
      type, color: pick(FARBEN), size: hard ? 0.55 + Math.random() * 0.4 : 0.8,
      rot: hard || type === 'dreieck' ? rnd(0, 11) * 30 : 0, variant: rnd(0, 3),
      ok: ziel.includes(type),
    });
    const shapes = [...Array.from({ length: count }, (_, k) => make(ziel[k % ziel.length])),
      ...Array.from({ length: 8 - count }, () => make(pick(sonst)))];
    return { kind: 'formen-' + such.split('-')[0], such: such.split('-')[0], shapes: shuffle(shapes) };
  });
}

// Kleines Zeichen über dem Raster: was gesucht wird (für Kinder, die das Wort noch nicht lesen)
const ZEICHEN = { kreis: ['kreis'], dreieck: ['dreieck'], viereck: ['quadrat', 'rechteck'], quadrat: ['quadrat'] };
const NAMEN = { kreis: 'Kreise', dreieck: 'Dreiecke', viereck: 'Vierecke', quadrat: 'Quadrate' };

function mountFormen(root, t, api) {
  const zeichen = ZEICHEN[t.such].map(type => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round">${shapeSvg({ type, color: '#fff', size: 0.85, rot: 0, variant: 0 })}</g></svg>`).join('');
  root.innerHTML = `<div class="formen">
    <div class="formen-such panel">${zeichen}<span>${NAMEN[t.such]}</span></div>
    <div class="formen-grid">${t.shapes.map((sh, k) => `<button class="choice panel form-tile" data-k="${k}"><svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round">${shapeSvg(sh)}</g></svg></button>`).join('')}</div>
  </div>`;
  let left = t.shapes.filter(s => s.ok).length, mistakes = 0, locked = false;
  root.querySelector('.formen-grid').addEventListener('click', async e => {
    const btn = e.target.closest('.form-tile');
    if (!btn || locked || btn.disabled) return;
    const sh = t.shapes[Number(btn.dataset.k)];
    if (!sh.ok) {
      mistakes++;
      api.wrong({ target: btn, say: P('formen_hint_' + t.such) });
      return;
    }
    btn.disabled = true;
    btn.classList.add('ok');
    left--;
    if (left > 0) { sfx('pop'); return; }
    locked = true;
    await api.correct({ target: btn });
    api.done(mistakes === 0);
  });
}

/* ---------- Lage: über, unter, links, rechts ---------- */

// Felder im 3×3-Raster: Zeile, Spalte. Die Kiste liegt in der Mitte.
const LAGE = {
  ueber: [0, 1], unter: [2, 1], links: [1, 0], rechts: [1, 2],
  obenlinks: [0, 0], obenrechts: [0, 2], untenlinks: [2, 0], untenrechts: [2, 2],
};

function makeLage() {
  const pics = content.words.filter(w => !w.amb && w.w !== 'Kiste');
  // Zuerst nur die vier Nachbarn der Kiste, dann alle neun Felder mit den Ecken.
  const nah = shuffle(['ueber', 'unter', 'links', 'rechts']).map(frage => ({ kind: 'lage', frage, voll: false }));
  const ecken = shuffle(['obenlinks', 'obenrechts', 'untenlinks', 'untenrechts']).map(frage => ({ kind: 'lage', frage, voll: true }));
  return [...nah, ...ecken].map(t => {
    const felder = Object.keys(LAGE).filter(k => t.voll || ['ueber', 'unter', 'links', 'rechts'].includes(k));
    const bilder = shuffle(pics).slice(0, felder.length);
    return { ...t, felder: Object.fromEntries(felder.map((f, i) => [f, bilder[i]])) };
  });
}

function mountLage(root, t, api) {
  const kiste = content.words.find(w => w.w === 'Kiste');
  const at = (r, c) => Object.keys(t.felder).find(f => LAGE[f][0] === r && LAGE[f][1] === c);
  let cells = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const f = at(r, c);
      if (r === 1 && c === 1) cells += `<div class="lage-cell lage-mitte panel">${picture(kiste.pic)}</div>`;
      else if (f) cells += `<button class="choice panel lage-cell" data-w="${f}">${picture(t.felder[f].pic)}</button>`;
      else cells += '<div class="lage-cell lage-leer"></div>';
    }
  }
  root.innerHTML = `<div class="lage">
    <div class="lage-grid">${cells}</div>
    <button class="listen-btn listen lage-hoer" aria-label="Nochmal hören">${ICON.sound}</button>
  </div>`;
  const frage = P('lage_' + t.frage);
  let tries = 0, locked = false;
  api.ready.then(() => { if (api.alive() && !locked) api.koko.say(frage); });
  root.querySelector('.lage-hoer').addEventListener('click', () => { if (!locked) api.koko.say(frage); });
  root.querySelector('.lage-grid').addEventListener('click', async e => {
    const btn = e.target.closest('button.lage-cell');
    if (!btn || locked || btn.disabled) return;
    if (btn.dataset.w === t.frage) {
      locked = true;
      btn.classList.add('ok');
      await api.correct({ target: btn, say: t.felder[t.frage].w });
      api.done(tries === 0);
      return;
    }
    tries++;
    btn.disabled = true;
    btn.classList.add('no');
    // Hinweis: Links ist auf Kokos Seite (er sitzt unten links), oben beim Himmel.
    const lr = LAGE[btn.dataset.w][1] !== LAGE[t.frage][1];
    api.wrong({ target: btn, say: P(lr ? 'lage_hint_lr' : 'lage_hint_ou') });
  });
}

/* ---------- Spiegeln ---------- */

const ROWS = 5, HALF = 3;
// Linke Hälften kleiner Bilder (# = farbig; die rechte Spalte liegt am Spiegel)
const FIGUREN = [
  ['..#', '.##', '###', '..#', '..#'],   // Tanne
  ['.##', '###', '..#', '..#', '...'],   // Pilz
  ['##.', '###', '.##', '..#', '...'],   // Herz
  ['..#', '.##', '..#', '###', '.##'],   // Schiff
  ['..#', '.##', '.##', '.##', '#.#'],   // Rakete
  ['#..', '##.', '###', '##.', '#..'],   // Schmetterling
];

/** Zuerst zwei kleine Muster (3 und 4 Kästchen), dann drei Bilder. */
function makeSpiegel() {
  const zufall = count => {
    const cells = shuffle(Array.from({ length: ROWS * HALF }, (_, k) => k)).slice(0, count);
    return Array.from({ length: ROWS }, (_, r) => Array.from({ length: HALF }, (__, c) => (cells.includes(r * HALF + c) ? '#' : '.')).join(''));
  };
  return [zufall(3), zufall(4), ...shuffle(FIGUREN).slice(0, 3)].map(muster => ({ kind: 'spiegel', muster }));
}

function mountSpiegel(root, t, api) {
  let cells = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < HALF * 2; c++) {
      const left = c < HALF;
      // Spiegelbild: Spalte c rechts entspricht Spalte (2·HALF − 1 − c) links
      const src = left ? c : HALF * 2 - 1 - c;
      const on = t.muster[r][src] === '#';
      cells += left ? `<div class="sp-cell${on ? ' on' : ''}"></div>` : `<button class="sp-cell sp-tap" data-want="${on ? 1 : 0}" aria-label="Kästchen"></button>`;
      if (c === HALF - 1) cells += '<i class="sp-axis"></i>';
    }
  }
  root.innerHTML = `<div class="spiegel"><div class="sp-grid panel">${cells}</div></div>`;
  let left = root.querySelectorAll('.sp-tap[data-want="1"]').length, mistakes = 0, locked = false;
  root.querySelector('.sp-grid').addEventListener('click', async e => {
    const btn = e.target.closest('.sp-tap');
    if (!btn || locked || btn.classList.contains('on')) return;
    if (btn.dataset.want !== '1') {
      mistakes++;
      api.wrong({ target: btn, say: P('spiegel_hint') });
      return;
    }
    btn.classList.add('on');
    left--;
    if (left > 0) { sfx('pop'); return; }
    locked = true;
    root.querySelector('.sp-grid').classList.add('ok');
    await api.correct({ target: root.querySelector('.sp-grid') });
    api.done(mistakes === 0);
  });
}

/* ---------- Schnittstelle für die Runde ---------- */

export const formen = {
  intro: (opts, t) => P(t.kind.startsWith('formen') ? 'formen_' + t.such : t.kind + '_intro'),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label: t => (t.kind === 'lage' ? P('lage_' + t.frage) : t.kind === 'spiegel' ? 'Spiegelbild ergänzen' : `${NAMEN[t.such]} finden`),
  makeTasks({ kind }) {
    if (kind === 'lage') return makeLage();
    if (kind === 'spiegel') return makeSpiegel();
    return makeFormen();
  },
  mount(root, t, api) {
    if (t.kind === 'lage') return mountLage(root, t, api);
    if (t.kind === 'spiegel') return mountSpiegel(root, t, api);
    return mountFormen(root, t, api);
  },
};
