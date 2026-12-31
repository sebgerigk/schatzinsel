// Balloninsel, Gebiet Dschungel – Mein Schulweg: Den Weg selbst planen.
// Neun Häuserblöcke, dazwischen Strassen. Hinüber kommt man nur auf Fussgängerstreifen, und zwar höchstens so oft, wie Koko
// sagt (das ist immer der kürzeste Weg). Dazu kommen Umwege, Besorgungen (Bäckerei, Post) und Baustellen.
// Jeder Tipp auf einen Streifen neben Koko ist ein Schritt. Sind die erlaubten Strassen aufgebraucht, geht es zurück
// nach Hause – das zählt als Fehler. Wer den Umweg selbst merkt, darf mit dem runden Pfeil frei neu beginnen.
// Hilfe: 1. Fehler – Koko zeigt, bei welchem Streifen der Umweg anfing · ab dem 2. leuchtet immer der nächste gute Streifen.
import { P } from '../engine/content.js';
import { sfx, preload } from '../engine/audio.js';
import { wait, shake, withTimeout, shuffle, burst } from '../engine/util.js';
import { ICON } from '../art/icons.js';
import { one, question, finished, hoerBtn } from './geo-ui.js';
import { quartierSvg, ortSvg } from '../art/wege.js';
import { makeQuartier, kuerzester, blockPlatz } from '../content/geowege.js';
import { KOKO_TOKEN, blick } from './geo-wege.js';

/** Acht Quartiere, vom kleinen Umweg bis zu zwei Besorgungen mit Baustelle. */
const STUFEN = () => {
  const [a, b] = shuffle(['baeckerei', 'post']);
  return [{ max: 3 }, { max: 4, umweg: true }, { max: 4, holen: [a] }, { max: 4, baustelle: true }, { max: 5, holen: [b] },
    { max: 5, holen: ['baeckerei', 'post'] }, { max: 5, holen: [a], baustelle: true }, { max: 6, holen: ['baeckerei', 'post'], baustelle: true }];
};
export const makeSchulweg = () => STUFEN().map((st, i) => ({ kind: 'schulweg', nr: i, q: makeQuartier(st) }));

const AUFTRAG = q => (q.holen.length === 2 ? 'geo_schulweg_beides' : q.holen.length ? 'geo_schulweg_zuerst_' + q.holen[0] : 'geo_schulweg_ziel');
export const schulwegLabel = t => `Schulweg planen: ${t.q.max} Strassen${t.q.holen.length ? ', mit ' + t.q.holen.map(k => ({ baeckerei: 'Bäckerei', post: 'Post' }[k])).join(' und ') : ''}`;

export function mountSchulweg(root, t, api) {
  const { q: karte } = t;
  const offen = karte.stellen.filter(e => e.art === 'streifen');
  root.innerHTML = `<div class="geo-weg geo-schulweg"><div class="geo-chips panel">
      ${karte.holen.map(k => `<span class="geo-chip" data-k="${k}">${ortSvg(k)}</span>`).join('')}${karte.holen.length ? '<b>›</b>' : ''}<span class="geo-chip" data-k="schule">${ortSvg('schule')}</span>
      <span class="geo-zaehler">${Array.from({ length: karte.max }, () => `<i>${ortSvg('streifen')}</i>`).join('')}</span>${hoerBtn()}</div>
    <div class="panel geo-mapbox">${quartierSvg(karte)}<button class="round-btn geo-replay" aria-label="Neu beginnen">${ICON.again}</button></div></div>`;
  const svg = root.querySelector('.geo-map'), dyn = svg.querySelector('.geo-dyn'), zaehler = [...root.querySelectorAll('.geo-zaehler i')];
  const chip = k => root.querySelector(`.geo-chip[data-k="${k}"]`);
  dyn.innerHTML = '<g class="geo-trails"></g>' + KOKO_TOKEN;
  const tok = dyn.querySelector('.geo-koko'), leib = tok.querySelector('.geo-koko-leib'), spur = dyn.querySelector('.geo-trails');
  const setze = ([x, y]) => tok.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.86)`);
  let hier = karte.start, strassen = 0, besorgt = [], mistakes = 0, busy = false, gemerkt = [], ziel = hier, begonnen = 0, letzter = {}, umweg = null, weitGesagt = false;
  setze(blockPlatz(hier).koko);
  preload(['geo_schulweg_zu_weit', 'geo_schulweg_warten', 'geo_schulweg_baustelle', 'geo_schulweg_weit', 'geo_schulweg_brot', 'geo_schulweg_brief'].map(P));

  let run = 0;
  const q = question(root, api, null, { say: async () => {
    if (busy) return;   // Koko ist schon unterwegs: den Auftrag nicht dazwischen sagen
    const my = ++run, saetze = [P(AUFTRAG(karte)), P('geo_schulweg_max_' + karte.max), ...(t.nr === 3 ? [P('geo_schulweg_achtung')] : [])];
    api.koko.show(saetze.join(' '));
    for (const x of saetze) { if (my !== run || !api.alive()) return; await api.koko.talk(x); }
  } });
  const sag = key => { run++; return api.koko.say(P(key)); };

  /** Entlang einer Linie gehen; Koko schaut immer dorthin, wohin es geht. */
  async function gehe(punkte) {
    for (let i = 1; i < punkte.length; i++) {
      const [a, b] = [punkte[i - 1], punkte[i]], weit = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (weit < 2) continue;
      blick(tok, b[0] - a[0], b[1] - a[1]);
      const ms = weit * 3.4, t0 = performance.now();
      await new Promise(fertig => {
        const bild = now => {
          if (!api.alive()) return fertig();
          const k = Math.min(1, (now - t0) / ms);
          setze([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
          if (k < 1) requestAnimationFrame(bild); else fertig();
        };
        requestAnimationFrame(bild);
      });
    }
  }
  /** Ab dem zweiten Fehler leuchtet der nächste Streifen auf einem kürzesten Weg. */
  function hilfe() {
    svg.querySelectorAll('.geo-cross.geo-hint').forEach(e => e.classList.remove('geo-hint'));
    if (mistakes < 2) return;
    const weg = kuerzester(offen, hier, karte.ziel, karte.holen.map(k => karte.orte[k]), besorgt.map(k => karte.orte[k]));
    if (weg && weg[0]) svg.querySelector(`.geo-cross[data-id="${weg[0].id}"]`).classList.add('geo-hint');
  }
  /** Tipps, während Koko geht, gelten danach der Reihe nach – so kann das Kind einen ganzen geplanten Weg antippen. */
  const andere = (e, b) => (e.u === b ? e.v : e.u), an = (e, b) => e.u === b || e.v === b;
  /** Wo Koko steht, wenn alles Vorgemerkte gegangen ist. ziel: der Block, zu dem er gerade geht. */
  const amEnde = () => gemerkt.reduce((b, id) => andere(offen.find(x => x.id === id), b), ziel);
  const merke = id => { gemerkt.push(id); svg.querySelector(`.geo-cross[data-id="${id}"]`).classList.add('gemerkt'); };
  const vergiss = () => { gemerkt = []; svg.querySelectorAll('.gemerkt').forEach(x => x.classList.remove('gemerkt')); };
  const neben = e => an(e, hier);
  /** Die Streifen, die als Nächstes gehen, machen auf sich aufmerksam; beim ersten Mal sagt Koko etwas dazu. */
  function winke(b) {
    offen.filter(x => an(x, b)).forEach(x => { const el = svg.querySelector(`.geo-cross[data-id="${x.id}"]`); el.classList.remove('winkt'); void el.getBoundingClientRect(); el.classList.add('winkt'); });
    if (!weitGesagt && !busy) { weitGesagt = true; sag('geo_schulweg_weit'); }
  }
  function weiter() {
    busy = false;
    const id = gemerkt.shift(), e = id && offen.find(x => x.id === id);
    if (!e || !neben(e)) return vergiss();
    if (!gemerkt.includes(id)) svg.querySelector(`.geo-cross[data-id="${id}"]`).classList.remove('gemerkt');
    return ueber(e);
  }
  function vonVorn() {
    vergiss();
    hier = ziel = karte.start; strassen = 0; besorgt = []; umweg = null; letzter = {};
    svg.querySelectorAll('.umweg').forEach(x => x.classList.remove('umweg'));
    spur.replaceChildren();
    setze(blockPlatz(hier).koko);
    zaehler.forEach(z => z.classList.remove('weg'));
    root.querySelectorAll('.geo-chip').forEach(c => c.classList.remove('done'));
    hilfe();
  }

  async function ueber(e) {
    busy = true;
    run++;
    begonnen = strassen + 1;
    const nach = ziel = andere(e, hier), dir = e.u === hier ? 1 : -1, a = blockPlatz(hier).koko, b = blockPlatz(nach).koko;
    // Am Streifen: davor anhalten, dann gerade hinüber
    const rand = d => (e.quer ? [e.x + d * 34, e.y] : [e.x, e.y + d * 34]);
    const vor = rand(-dir), nachher = rand(dir), knick = e.quer ? [] : [[e.x, a[1]]], knick2 = e.quer ? [] : [[e.x, b[1]]];
    await gehe([a, ...knick, vor]);
    // Beim allerersten Streifen der Runde sagt Koko, wie man über die Strasse geht. Danach schaut er nur noch.
    leib.style.setProperty('--qx', e.quer ? 0 : 1); leib.style.setProperty('--qy', e.quer ? 1 : 0);
    leib.classList.remove('schaut'); void leib.getBoundingClientRect(); leib.classList.add('schaut');
    const erstes = t.nr === 0 && !strassen && !mistakes;
    await Promise.all([wait(erstes ? 2000 : 700), erstes && api.alive() ? withTimeout(sag('geo_schulweg_warten'), 6000) : null]);
    await gehe([vor, nachher]);
    zaehler[strassen].classList.add('weg');
    strassen++;
    sfx('step');
    await gehe([nachher, ...knick2, b]);
    spur.insertAdjacentHTML('beforeend', `<path d="M${[a, ...knick, vor, nachher, ...knick2, b].map(p => p.join(' ')).join(' L')}" fill="none" stroke="#f0553f" stroke-width="6" stroke-dasharray="2 13"/>`);
    hier = nach;
    if (!api.alive()) return;
    const ware = karte.holen.find(k => karte.orte[k] === hier && !besorgt.includes(k));
    if (ware) {
      besorgt.push(ware);
      chip(ware).classList.add('done');
      sfx('coin');
      burst(chip(ware), { n: 6, spread: 50 });
      sag(ware === 'post' ? 'geo_schulweg_brief' : 'geo_schulweg_brot');
    }
    const fehlt = karte.holen.find(k => !besorgt.includes(k));
    // Reichen die Strassen ab hier nicht mehr? Dann hat der Umweg bei diesem Streifen angefangen. Koko sagt es erst am Schluss: Vielleicht merkt es das Kind selbst.
    if (!umweg && kuerzester(offen, hier, karte.ziel, karte.holen.map(k => karte.orte[k]), besorgt.map(k => karte.orte[k])).length > karte.max - strassen) umweg = e.id;
    if (hier === karte.ziel && !fehlt) {
      q.over = true;
      hilfe();
      chip('schule').classList.add('done');
      svg.querySelectorAll('.geo-cross.geo-hint').forEach(x => x.classList.remove('geo-hint'));
      await api.correct({ target: svg.querySelector('.geo-ziel[data-k="schule"]'), say: one(P('geo_schulweg_da')) });
      api.done(mistakes === 0);
      return;
    }
    if (strassen < karte.max) {
      if (hier === karte.ziel) sag(fehlt === 'post' ? 'geo_schulweg_ohne_brief' : 'geo_schulweg_ohne_brot');
      hilfe();
      weiter();
      return;
    }
    // Alle erlaubten Strassen sind aufgebraucht: zurück nach Hause.
    mistakes++;
    run++;
    vergiss();
    if (mistakes === 1 && umweg) svg.querySelector(`.geo-cross[data-id="${umweg}"]`).classList.add('umweg');
    await finished(api.wrong({ target: tok, say: P(mistakes > 1 ? 'geo_schulweg_leuchtet' : 'geo_schulweg_zu_weit') }));
    if (!api.alive()) return;
    vonVorn();
    busy = false;
  }

  svg.addEventListener('click', ev => {
    if (q.over) return;
    const st = ev.target.closest('.geo-cross');
    if (!st) { sfx('tap'); if (!busy) winke(hier); return; }   // auf ein Haus getippt: Gegangen wird über Streifen
    const e = karte.stellen.find(x => x.id === st.dataset.id), frei = e.art === 'streifen';
    // Ein Doppeltipp zählt einmal – sonst ginge Koko gleich wieder zurück.
    const jetzt = performance.now();
    if (letzter.id === e.id && jetzt - letzter.t < 600) return;
    if (busy) {
      // Vormerken geht nur der Reihe nach. Denselben Streifen gleich zurück gibt es nur, wenn man drüben etwas holt.
      const b = amEnde(), zurueck = letzter.id === e.id && !karte.holen.some(k => karte.orte[k] === b);
      if (!frei || zurueck || begonnen + gemerkt.length >= karte.max) return;
      sfx('tap');
      if (an(e, b)) { letzter = { id: e.id, t: jetzt }; merke(e.id); } else winke(b);
      return;
    }
    letzter = { id: e.id, t: jetzt };
    if (neben(e) && frei) { sfx('pop'); ueber(e); return; }
    sfx('tap');
    if (!neben(e)) { winke(hier); return; }
    shake(tok);
    sag(e.art === 'baustelle' ? 'geo_schulweg_baustelle' : 'geo_schulweg_kein_streifen');
  });
  root.querySelector('.geo-replay').addEventListener('click', () => { if (busy || q.over || !strassen) return; sfx('swirl'); vonVorn(); });
}
