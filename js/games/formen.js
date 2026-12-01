// Recheninsel, Form und Raum: Formen erkennen, Lagebegriffe (über, unter, links, rechts) und Spiegeln.
import { INK, rnd, pick, shuffle, wait } from '../engine/util.js';
import { P, content, NUMWORDS } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { picture } from '../art/pictures.js';
import { ICON } from '../art/icons.js';

/* ---------- Formen ---------- */
// Vier Aufgabenarten, zunehmend schwerer:
//   umwelt  – Welches Ding hat diese Form? (Uhr, Tür, Tanne)
//   find    – Tippe auf alle Dreiecke/Vierecke/Kreise – neben fast gleichen Formen
//             (offene oder runde „Dreiecke", Achteck und Ei neben Kreisen; Rauten und Trapeze sind auch Vierecke)
//   ecken   – Wie viele Ecken hat diese Form?
//   zaehlen – Wie viele Dreiecke hat die Rakete? (auch grosse Formen und Formen in Formen zählen)

const FARBEN = ['#ea4630', '#2f86d8', '#45b565', '#e9a21f', '#ff6f91', '#9b6be0', '#f08a2c'];

// Eckpunkte (Einheitsmass, Mitte 0/0) der Vielecke
const ECKEN_VON = {
  dreieck: [[[0, -1], [0.95, 0.75], [-0.95, 0.75]], [[-0.9, -0.9], [0.9, 0.8], [-0.9, 0.8]], [[0, -1], [0.45, 0.95], [-0.45, 0.95]], [[-1, 0.6], [1, 0.6], [0.3, -0.7]]],
  quadrat: [[[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]],
  rechteck: [[[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]], [[-0.45, -1], [0.45, -1], [0.45, 1], [-0.45, 1]]],
  raute: [[[0, -1], [0.65, 0], [0, 1], [-0.65, 0]]],
  trapez: [[[-0.5, -0.6], [0.5, -0.6], [1, 0.6], [-1, 0.6]], [[-0.2, -0.6], [0.6, -0.6], [1, 0.6], [-1, 0.6]]],
  drachen: [[[0, -1], [0.6, -0.3], [0, 1], [-0.6, -0.3]]],
  schief: [[[-0.8, -0.7], [0.6, -0.9], [0.9, 0.7], [-0.6, 0.8]]],
  fuenfeck: [Array.from({ length: 5 }, (_, k) => [Math.sin(k * 1.2566), -Math.cos(k * 1.2566)])],
  sechseck: [Array.from({ length: 6 }, (_, k) => [Math.sin(k * 1.0472), -Math.cos(k * 1.0472)])],
  achteck: [Array.from({ length: 8 }, (_, k) => [Math.sin(k * 0.7854 + 0.39), -Math.cos(k * 0.7854 + 0.39)])],
};
const VIERECKE = ['quadrat', 'rechteck', 'raute', 'trapez', 'drachen', 'schief'];

/**
 * Eine Form im 100er-Raster. type: kreis, oval, ei, ein Vieleck aus ECKEN_VON oder eine Fast-Form:
 * dreieck-offen / viereck-offen (eine Ecke offen), dreieck-rund / viereck-rund (eine Seite gebogen).
 * outline: nur Umriss in Farbe (dann sieht man offene Formen gleich gut wie geschlossene).
 */
function shapeSvg({ type, color, size = 0.8, rot = 0, variant = 0, outline = false }) {
  const r = 40 * size;
  const paint = outline ? `fill="none" stroke="${color}" stroke-width="7"` : `fill="${color}"`;
  const turn = `transform="rotate(${rot} 50 50)"`;
  if (type === 'kreis') return `<circle cx="50" cy="50" r="${r}" ${paint}/>`;
  if (type === 'oval') return `<ellipse cx="50" cy="50" rx="${r}" ry="${r * 0.6}" ${paint} ${turn}/>`;
  if (type === 'ei') return `<path d="M50 ${50 - r} C${50 + r * 0.95} ${50 - r} ${50 + r * 0.85} ${50 + r} 50 ${50 + r} C${50 - r * 0.85} ${50 + r} ${50 - r * 0.95} ${50 - r} 50 ${50 - r}Z" ${paint} ${turn}/>`;
  const [base, mod] = type.split('-');
  const list = ECKEN_VON[base === 'viereck' ? 'rechteck' : base];
  const pts = list[variant % list.length].map(([x, y]) => [50 + x * r, 50 + y * r]);
  const f = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  if (mod === 'offen') {
    // letzte Seite nur halb gezogen: Die Form ist nicht geschlossen
    const a = pts[pts.length - 1], b = pts[0], half = [a[0] + (b[0] - a[0]) * 0.45, a[1] + (b[1] - a[1]) * 0.45];
    return `<path d="M${pts.map(f).join(' L')} L${f(half)}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" ${turn}/>`;
  }
  if (mod === 'rund') {
    // eine Seite nach aussen gewölbt
    const a = pts[0], b = pts[1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cx = 50 + (m[0] - 50) * 1.9, cy = 50 + (m[1] - 50) * 1.9;
    return `<path d="M${f(a)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${f(b)} L${pts.slice(2).map(f).join(' L')}Z" ${paint} ${turn}/>`;
  }
  return `<polygon points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" ${paint} ${turn}/>`;
}

// Tippe auf alle …: was dazugehört und welche Fast-Formen danebenliegen (je mindestens einmal)
const SUCHE = {
  dreieck: { ziel: ['dreieck'], fallen: ['dreieck-offen', 'dreieck-rund', 'trapez'], sonst: ['kreis', 'raute', 'fuenfeck'] },
  viereck: { ziel: VIERECKE, fallen: ['viereck-rund', 'viereck-offen', 'fuenfeck'], sonst: ['dreieck', 'sechseck', 'kreis'] },
  kreis: { ziel: ['kreis'], fallen: ['achteck', 'oval', 'ei'], sonst: ['sechseck', 'oval', 'quadrat'] },
};

// Dinge aus dem Alltag und ihre Form (Bildwörter)
const UMWELT = {
  kreis: { ja: ['Uhr', 'Sonne', 'Ball'], nein: ['Tür', 'Brief', 'Tanne', 'Schokolade', 'Ei'] },
  dreieck: { ja: ['Tanne'], nein: ['Uhr', 'Tür', 'Brief', 'Ball', 'Sonne'] },
  rechteck: { ja: ['Tür', 'Brief', 'Schokolade'], nein: ['Uhr', 'Ball', 'Tanne', 'Sonne', 'Ei'] },
};

// Bilder aus Formen. t: Art der Form (zum Zählen), d: SVG im Raster 200 × 170
const BILDER = {
  haus: { fragen: ['quadrat', 'viereck'], teile: [
    { t: 'rechteck', d: '<rect x="124" y="28" width="13" height="30" fill="#b0703f"/>' },
    { t: 'quadrat', d: '<rect x="55" y="72" width="90" height="90" fill="#ffe0a3"/>' },
    { t: 'dreieck', d: '<polygon points="45,72 100,20 155,72" fill="#ea4630"/>' },
    { t: 'kreis', d: '<circle cx="100" cy="50" r="9" fill="#9fdcf0"/>' },
    { t: 'quadrat', d: '<rect x="64" y="86" width="20" height="20" fill="#9fdcf0"/>' },
    { t: 'quadrat', d: '<rect x="116" y="86" width="20" height="20" fill="#9fdcf0"/>' },
    { t: 'rechteck', d: '<rect x="88" y="118" width="24" height="44" fill="#8a5530"/>' },
  ] },
  schiff: { fragen: ['dreieck', 'kreis'], teile: [
    { t: 'kreis', d: '<circle cx="172" cy="30" r="14" fill="#ffcb3d"/>' },
    { t: 'rechteck', d: '<rect x="97" y="26" width="6" height="86" fill="#8a5530"/>' },
    { t: 'dreieck', d: '<polygon points="103,26 103,14 122,20" fill="#ea4630"/>' },
    { t: 'dreieck', d: '<polygon points="105,36 105,104 152,104" fill="#fff4dc"/>' },
    { t: 'dreieck', d: '<polygon points="95,46 95,104 58,104" fill="#fff4dc"/>' },
    { t: 'viereck', d: '<polygon points="28,112 172,112 150,146 50,146" fill="#b0703f"/>' },
    { t: 'kreis', d: '<circle cx="68" cy="128" r="7" fill="#9fdcf0"/>' },
    { t: 'kreis', d: '<circle cx="100" cy="128" r="7" fill="#9fdcf0"/>' },
    { t: 'kreis', d: '<circle cx="132" cy="128" r="7" fill="#9fdcf0"/>' },
  ] },
  rakete: { fragen: ['dreieck', 'kreis'], teile: [
    { t: 'dreieck', d: '<polygon points="80,104 80,142 56,142" fill="#ea4630"/>' },
    { t: 'dreieck', d: '<polygon points="120,104 120,142 144,142" fill="#ea4630"/>' },
    { t: 'rechteck', d: '<rect x="80" y="54" width="40" height="88" fill="#e4e9f0"/>' },
    { t: 'dreieck', d: '<polygon points="80,54 120,54 100,14" fill="#ea4630"/>' },
    { t: 'kreis', d: '<circle cx="100" cy="78" r="9" fill="#9fdcf0"/>' },
    { t: 'kreis', d: '<circle cx="100" cy="108" r="9" fill="#9fdcf0"/>' },
    { t: 'kreis', d: '<circle cx="40" cy="40" r="10" fill="#ffcb3d"/>' },
  ] },
  roboter: { fragen: ['kreis', 'viereck'], teile: [
    { t: 'kreis', d: '<circle cx="100" cy="12" r="6" fill="#ea4630"/>' },
    { t: 'quadrat', d: '<rect x="75" y="22" width="50" height="50" fill="#aab3bf"/>' },
    { t: 'kreis', d: '<circle cx="90" cy="42" r="6" fill="#ffcb3d"/>' },
    { t: 'kreis', d: '<circle cx="110" cy="42" r="6" fill="#ffcb3d"/>' },
    { t: 'rechteck', d: '<rect x="88" y="58" width="24" height="7" fill="#4a4a55"/>' },
    { t: 'rechteck', d: '<rect x="45" y="80" width="18" height="40" fill="#aab3bf"/>' },
    { t: 'rechteck', d: '<rect x="137" y="80" width="18" height="40" fill="#aab3bf"/>' },
    { t: 'rechteck', d: '<rect x="65" y="76" width="70" height="56" fill="#2f86d8"/>' },
    { t: 'kreis', d: '<circle cx="100" cy="104" r="8" fill="#ffcb3d"/>' },
    { t: 'rechteck', d: '<rect x="78" y="134" width="16" height="30" fill="#aab3bf"/>' },
    { t: 'rechteck', d: '<rect x="106" y="134" width="16" height="30" fill="#aab3bf"/>' },
  ] },
};
// Zählt eine Form im Bild mit? Vierecke sind Quadrate, Rechtecke und alle anderen mit vier Ecken.
const zaehltMit = (teil, frage) => (frage === 'viereck' ? ['quadrat', 'rechteck', 'viereck'].includes(teil.t) : teil.t === frage);

function makeFormen() {
  const make = (type, ok, outline) => ({ type, ok, outline, color: pick(FARBEN), size: 0.6 + Math.random() * 0.3, rot: rnd(0, 11) * 30, variant: rnd(0, 3) });
  const find = such => {
    const { ziel, fallen, sonst } = SUCHE[such];
    const count = rnd(3, 4);
    const ja = Array.from({ length: count }, (_, k) => make(such === 'viereck' ? shuffle(ziel)[0] : ziel[k % ziel.length], true, true));
    const nein = [...fallen, ...shuffle(sonst)].slice(0, 8 - count).map(type => make(type, false, true));
    return { mode: 'find', ask: 'formen_' + such, such, shapes: shuffle([...ja, ...nein]) };
  };
  const umwelt = form => {
    const { ja, nein } = UMWELT[form];
    const right = pick(ja);
    return { mode: 'umwelt', ask: 'formen_umwelt_' + form, form, right, options: shuffle([right, ...shuffle(nein).slice(0, 2)]) };
  };
  const ecken = () => {
    const type = pick(['fuenfeck', 'sechseck', 'trapez', 'raute', 'drachen']);
    return { mode: 'ecken', ask: 'formen_ecken', type, n: ECKEN_VON[type][0].length, color: pick(FARBEN), rot: rnd(0, 5) * 15 };
  };
  const [b1, b2] = shuffle(Object.keys(BILDER));
  const zaehlen = bild => {
    const frage = pick(BILDER[bild].fragen);
    return { mode: 'zaehlen', ask: 'formen_zaehlen_' + frage, bild, frage, n: BILDER[bild].teile.filter(teil => zaehltMit(teil, frage)).length };
  };
  const [u1, u2] = shuffle(Object.keys(UMWELT));
  return [umwelt(u1), umwelt(u2), find('dreieck'), find('viereck'), find('kreis'), ecken(), zaehlen(b1), zaehlen(b2)]
    .map(t => ({ ...t, kind: 'formen-' + t.ask }));
}

// Kleines Zeichen über der Aufgabe: was gesucht wird (für Kinder, die das Wort noch nicht lesen)
const ZEICHEN = { kreis: ['kreis'], dreieck: ['dreieck'], viereck: ['quadrat', 'trapez'], quadrat: ['quadrat'], rechteck: ['rechteck'] };
const NAMEN = { kreis: 'Kreise', dreieck: 'Dreiecke', viereck: 'Vierecke', quadrat: 'Quadrate', rechteck: 'Rechtecke' };
const zeichenHtml = (form, text) => `<div class="formen-such panel">${ZEICHEN[form].map(type => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round">${shapeSvg({ type, color: '#fff', size: 0.85 })}</g></svg>`).join('')}<span>${text}</span></div>`;
const formSvg = sh => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round">${shapeSvg(sh)}</g></svg>`;

/** Tippe auf alle …: Ein Fehltipp ist frei (wie beim Wörterbauen); falsch getippte Formen werden grau und gesperrt. */
function mountFind(root, t, api) {
  root.innerHTML = `<div class="formen">
    ${zeichenHtml(t.such, NAMEN[t.such])}
    <div class="formen-grid">${t.shapes.map((sh, k) => `<button class="choice panel form-tile" data-k="${k}">${formSvg(sh)}</button>`).join('')}</div>
  </div>`;
  let left = t.shapes.filter(sh => sh.ok).length, mistakes = 0, locked = false;
  root.querySelector('.formen-grid').addEventListener('click', async e => {
    const btn = e.target.closest('.form-tile');
    if (!btn || locked || btn.disabled) return;
    const sh = t.shapes[Number(btn.dataset.k)];
    btn.disabled = true;
    if (!sh.ok) {
      mistakes++;
      btn.classList.add('no');
      api.wrong({ target: btn, say: P('formen_hint_' + t.such) });
      return;
    }
    btn.classList.add('ok');
    left--;
    if (left > 0) { sfx('pop'); return; }
    locked = true;
    await api.correct({ target: btn });
    api.done(mistakes <= 1);
  });
}

/** Welches Ding hat diese Form? Drei Bilder zur Wahl. */
function mountUmwelt(root, t, api) {
  const word = name => content.words.find(w => w.w === name);
  root.innerHTML = `<div class="formen">
    ${zeichenHtml(t.form, NAMEN[t.form].replace(/e$/, ''))}
    <div class="choices">${t.options.map(name => `<button class="choice panel choice-pic" data-w="${name}">${picture(word(name).pic)}</button>`).join('')}</div>
  </div>`;
  let tries = 0, locked = false;
  root.querySelector('.choices').addEventListener('click', async e => {
    const btn = e.target.closest('.choice');
    if (!btn || locked || btn.disabled) return;
    if (btn.dataset.w === t.right) {
      locked = true;
      btn.classList.add('ok');
      await api.correct({ target: btn, say: t.right });
      api.done(tries === 0);
      return;
    }
    tries++;
    btn.disabled = true;
    btn.classList.add('no');
    api.wrong({ target: btn, silent: true });
    api.koko.say(btn.dataset.w);   // Koko nennt das Ding – dann sieht das Kind selbst, dass die Form nicht passt
  });
}

const zahlKnoepfe = (von, bis) => `<div class="num-row">${Array.from({ length: bis - von + 1 }, (_, k) => `<button class="key" data-k="${von + k}">${von + k}</button>`).join('')}</div>`;

/** Zahl antippen; nach dem ersten Fehler eine Hilfe (help), nach dem zweiten die Lösung. */
function onNumber(root, answer, api, { hint, help, show }) {
  let tries = 0, locked = false;
  root.querySelector('.num-row').addEventListener('click', async e => {
    const key = e.target.closest('.key');
    if (!key || locked || key.disabled) return;
    if (Number(key.dataset.k) === answer) {
      locked = true;
      key.classList.add('ok');
      show();
      await api.correct({ target: key, say: NUMWORDS[answer] });
      api.done(tries === 0);
      return;
    }
    tries++;
    key.disabled = true;
    key.classList.add('no');
    if (tries < 2) {
      api.wrong({ target: key, say: P(hint) });
      help();
      return;
    }
    locked = true;
    sfx('wrong');
    show();
    root.querySelector(`.key[data-k="${answer}"]`).classList.add('ok');
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

/** Wie viele Ecken? Nach einem Fehler leuchten die Ecken als Punkte. */
function mountEcken(root, t, api) {
  const r = 34, pts = ECKEN_VON[t.type][0].map(([x, y]) => [50 + x * r, 50 + y * r]);
  const dots = pts.map(([x, y]) => `<circle class="ecke" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#ffcb3d" stroke="${INK}" stroke-width="2.5"/>`).join('');
  root.innerHTML = `<div class="formen ecken-wrap"><div class="zaehlen-row">
    <div class="panel ecken-form"><svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${t.rot} 50 50)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round">
      ${shapeSvg({ type: t.type, color: t.color, size: 0.85 })}<g class="ecken-dots">${dots}</g></g></svg></div>
    ${zahlKnoepfe(3, 8).replace('num-row', 'num-row drei')}
  </div></div>`;
  const reveal = () => root.querySelector('.ecken-dots').classList.add('on');
  onNumber(root, t.n, api, { hint: 'formen_ecken_hint', help: reveal, show: reveal });
}

/** Wie viele Dreiecke im Bild? Nach dem Lösen (oder zweitem Fehler) leuchten die gezählten Formen auf. */
function mountZaehlen(root, t, api) {
  const teile = BILDER[t.bild].teile;
  root.innerHTML = `<div class="formen zaehlen-wrap">
    ${zeichenHtml(t.frage, NAMEN[t.frage])}
    <div class="zaehlen-row">
      <div class="panel formen-bild"><svg viewBox="0 0 200 170" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
        ${teile.map(teil => teil.d.replace(/^<(\w+)/, `<$1 class="teil${zaehltMit(teil, t.frage) ? ' zaehlt' : ''}"`)).join('')}</g></svg></div>
      ${zahlKnoepfe(1, 10)}
    </div>
  </div>`;
  const show = () => root.querySelector('.formen-bild').classList.add('zeigen');
  onNumber(root, t.n, api, { hint: 'formen_zaehlen_hint', help: () => {}, show });
}

function mountFormen(root, t, api) {
  if (t.mode === 'umwelt') return mountUmwelt(root, t, api);
  if (t.mode === 'ecken') return mountEcken(root, t, api);
  if (t.mode === 'zaehlen') return mountZaehlen(root, t, api);
  return mountFind(root, t, api);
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
    if (!btn || locked || btn.disabled || btn.classList.contains('on')) return;
    if (btn.dataset.want !== '1') {
      // Falsches Kästchen: grau und gesperrt; ein Fehltipp ist frei.
      mistakes++;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, say: P('spiegel_hint') });
      return;
    }
    btn.classList.add('on');
    left--;
    if (left > 0) { sfx('pop'); return; }
    locked = true;
    root.querySelector('.sp-grid').classList.add('ok');
    await api.correct({ target: root.querySelector('.sp-grid') });
    api.done(mistakes <= 1);
  });
}

/* ---------- Schnittstelle für die Runde ---------- */

export const formen = {
  intro: (opts, t) => P(t.kind.startsWith('formen') ? t.ask : t.kind + '_intro'),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'lage') return P('lage_' + t.frage);
    if (t.kind === 'spiegel') return 'Spiegelbild ergänzen';
    if (t.mode === 'umwelt') return `${t.right} hat die Form ${t.form === 'kreis' ? 'eines Kreises' : t.form === 'dreieck' ? 'eines Dreiecks' : 'eines Rechtecks'}`;
    if (t.mode === 'ecken') return `${t.n} Ecken zählen`;
    if (t.mode === 'zaehlen') return `${t.n} ${NAMEN[t.frage]} im Bild (${t.bild})`;
    return `${NAMEN[t.such]} finden`;
  },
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
