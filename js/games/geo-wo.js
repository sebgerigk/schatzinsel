// Balloninsel, Gebiet Berge – „Wo ist Koko?“: Eine Stelle über das, was daneben ist, vom Bild auf die Karte übertragen.
//   wo    – Koko steht im Bild, das Kind tippt auf das richtige Fähnchen auf der Karte
//   wo-gedreht – dasselbe, aber die Karte liegt verkehrt herum: Man muss sie im Kopf drehen
//   wo-um – umgekehrt: Das Fähnchen steckt auf der (verkehrten) Karte, das Kind sucht die Stelle im Bild
// Gesucht ist ein Ort, kein Ding: Alle Fähnchen sehen gleich aus, und Farben oder Wörter helfen nicht.
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shuffle, pick, wait } from '../engine/util.js';
import { choices, question, hoerBtn } from './geo-ui.js';
import { taeler } from './geo-berge.js';
import { tal } from '../content/taeler.js';
import { talBildSvg, talObenSvg, talZeichenSvg, bildPunkt, gedrehterPunkt, fahne, kokoImTal } from '../art/taeler.js';

export const WO_INTRO = { wo: 'geo_wo_intro', 'wo-gedreht': 'geo_wo_gedreht_intro', 'wo-um': 'geo_wo_um_intro' };

export function makeWo() {
  const t = taeler(8);
  const used = new Set();
  return t.map((where, i) => {
    const orte = tal(where.nr).orte;
    const fresh = orte.filter(o => !used.has(where.nr + o.id));
    const right = pick(fresh.length ? fresh : orte);
    used.add(where.nr + right.id);
    const others = shuffle(['see', 'fluss', 'wald'].filter(s => s !== right.seite)).map(s => pick(orte.filter(o => o.seite === s)));
    const twin = orte.find(o => o.seite === right.seite && o !== right);
    // Immer dabei: dasselbe Ding, andere Seite. 1–2: Karte wie das Bild · 3–5: Karte verkehrt herum · 6–8: von der verkehrten Karte zum Bild
    return {
      kind: i < 2 ? 'wo' : i < 5 ? 'wo-gedreht' : 'wo-um', tal: where, view: i < 4 ? 'oben' : 'zeichen', right: right.id,
      options: shuffle([right, ...others, twin].map(o => o.id)),
    };
  });
}

export function woLabel(t) {
  const o = tal(t.tal.nr).orte.find(x => x.id === t.right);
  const bei = { see: 'am See', fluss: 'am Fluss', wald: 'am Wald' }[o.seite];
  return t.kind === 'wo-um' ? `Fähnchen ${bei} im Bild finden` : `Kokos Platz ${bei} auf der ${t.kind === 'wo' ? '' : 'verkehrten '}Karte finden`;
}

export function mountWo(root, t, api) {
  const um = t.kind === 'wo-um', gedreht = t.kind !== 'wo', aufKarte = o => { const p = gedreht ? gedrehterPunkt(o) : o; return { x: p.x, y: Math.max(80, p.y) }; };   // der Ring ums Fähnchen braucht oben Platz
  const land = tal(t.tal.nr, t.tal.flip);
  const ort = id => land.orte.find(o => o.id === id);
  const here = ort(t.right);
  const mapSvg = t.view === 'oben' ? talObenSvg : talZeichenSvg;
  const flags = pos => t.options.map(id => { const p = pos(ort(id)); return fahne(id, p.x, p.y); }).join('');
  const im = o => bildPunkt(o.x, o.y);
  const stand = im(here);
  root.innerHTML = `<div class="geo-wo">
    <div class="panel geo-mapbox geo-wo-bild${um ? ' wahl' : ''}">${talBildSvg(land, um ? flags(im) : kokoImTal(stand.x, stand.y))}</div>
    <div class="panel geo-mapbox geo-wo-karte${um ? '' : ' wahl'}">${mapSvg(land, um ? fahne(here.id, aufKarte(here).x, aufKarte(here).y).replace('geo-fahne"', 'geo-fahne fest"') : flags(aufKarte), gedreht)}${hoerBtn()}</div>
  </div>`;
  const bild = root.querySelector('.geo-wo-bild svg'), karte = root.querySelector('.geo-wo-karte svg');
  const box = um ? bild : karte;
  const q = question(root, api, P(WO_INTRO[t.kind]), { spoken: true });

  /** Koko fliegt vom Bild auf die Karte an dieselbe Stelle – oder von der Karte ins Bild. */
  async function flug(target) {
    const spot = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.7]; };
    const from = um ? karte.querySelector('.geo-fahne') : bild.querySelector('.geo-koko-steht');
    const [x0, y0] = spot(from), [x1, y1] = spot(target);
    const ghost = document.createElement('div');
    ghost.className = 'geo-koko-flug';
    ghost.innerHTML = `<svg viewBox="-40 -96 80 104" aria-hidden="true"><g stroke="#3b2a20" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${kokoImTal(0, 0)}</g></svg>`;
    ghost.style.left = x0 + 'px';
    ghost.style.top = y0 + 'px';
    document.body.appendChild(ghost);
    if (!um) from.style.opacity = 0.35;
    void ghost.offsetWidth;
    sfx('whoosh');
    ghost.style.left = x1 + 'px';
    ghost.style.top = y1 + 'px';
    await wait(1000);
    ghost.remove();
    if (!api.alive()) return;
    // Koko steht jetzt am gefundenen Ort
    const p = um ? stand : aufKarte(here);
    target.insertAdjacentHTML('afterend', kokoImTal(p.x, p.y));
  }

  choices(box, api, q, {
    right: t.right,
    keyAttr: 'ort',
    ignore: el => !el.closest('.geo-fahne'),
    // Stimmt das Ding, aber nicht die Seite, fragt Koko nach der Seite; sonst nach dem, was daneben ist.
    name: id => P(ort(id).seite === here.seite ? 'geo_wo_seite_' + here.seite : um ? 'geo_wo_um_neben' : 'geo_wo_neben'),
    hint: {
      say: P(um ? 'geo_wo_um_hilfe' : 'geo_wo_hilfe'),
      show: () => here.bei.forEach(k => root.querySelectorAll(`.geo-tal[data-k="${k}"]`).forEach(el => el.classList.add('geo-hint'))),
    },
    correctSay: P('geo_wo_da'),
    onRight: async el => { await flug(el); return el; },
  });
}
