// Balloninsel, Gebiet Strand – Kartenzeichen: Karten zeichnen und lesen.
//   zeichnen   – Das Kind macht aus einem Bild eine Karte: Jedes Zeichen kommt an seinen Platz, eines bleibt übrig;
//                zeichnen-um: Die Karte liegt verkehrt herum, und zwei Zeichen bleiben übrig.
//   zeichenweg – Koko erzählt, was auf seinem Weg kommt. Welcher Weg aus Kartenzeichen ist es?
//   tal-karte  – Welches von vier Tälern zeigt die Karte? (dasselbe, gespiegelt, Wald und Dorf vertauscht, beides);
//                tal-karte-um: Die Karte liegt verkehrt herum.
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { shuffle, pick, shake, wait } from '../engine/util.js';
import { one, choices, question, breathe, draggable, hoerBtn } from './geo-ui.js';
import { ZEICHEN_ARTEN, zeichenSvg, zeichenWegSvg } from '../art/karten.js';
import { talBildSvg, talZeichenSvg, talMitten, gedrehterPunkt } from '../art/taeler.js';
import { tal, vertauscht } from '../content/taeler.js';

export const ZEICHEN_INTRO = { zeichnen: 'geo_zeichnen_intro', 'zeichnen-um': 'geo_zeichnen_um_intro', zeichenweg: 'geo_zeichenweg_intro', 'tal-karte': 'geo_tal_karte_intro', 'tal-karte-um': 'geo_tal_karte_um_intro' };
const PLAETZE = ['berg', 'wald', 'see', 'dorf'];
const flip = () => Math.random() < 0.5;

export function makeZeichen() {
  const [a, b, c] = shuffle([0, 1, 2]);
  const uebrig = shuffle(['kirche', 'bahn']);
  const zeichnen = (nr, n) => ({ kind: n ? 'zeichnen-um' : 'zeichnen', nr, flip: flip(), zeichen: shuffle([...PLAETZE, ...uebrig.slice(0, n + 1)]) });
  /**
   * Zwei Änderungen, einzeln und zusammen: vorne zwei vertauscht, hinten zwei vertauscht oder das letzte Zeichen ein anderes.
   * So ist keine Reihe allen anderen am ähnlichsten – man muss zuhören.
   */
  const weg = n => {
    const ks = shuffle(ZEICHEN_ARTEN), folge = ks.slice(0, n);
    const vorne = l => [l[1], l[0], ...l.slice(2)], hinten = n > 3 && flip() ? l => [...l.slice(0, -2), l[n - 1], l[n - 2]] : l => [...l.slice(0, -1), ks[n]];
    return { kind: 'zeichenweg', folge, options: shuffle([['ok', folge], ['a', vorne(folge)], ['c', hinten(folge)], ['b', hinten(vorne(folge))]].map(([id, l]) => ({ id, folge: l }))) };
  };
  // Das richtige Tal ist nie genau das, was das Kind eben gezeichnet hat: gespiegelt, oder Wald und Dorf vertauscht.
  const karte = (nr, vor) => ({ kind: vor ? 'tal-karte-um' : 'tal-karte', nr, flip: vor ? !vor.flip : flip(), tausch: flip(), options: shuffle(['ok', 'gespiegelt', 'vertauscht', 'beides']) });
  const [z1, z2] = [zeichnen(a, 0), zeichnen(b, 1)];
  return [z1, z2, weg(3), weg(4), weg(4), karte(c), karte(a, z1), karte(b, z2)];
}

export function zeichenLabel(t) {
  if (t.kind.startsWith('zeichnen')) return `Aus einem Bild eine Karte zeichnen${t.kind === 'zeichnen' ? '' : ' (verkehrt herum)'}`;
  if (t.kind === 'zeichenweg') return `Weg aus ${t.folge.length} Kartenzeichen finden`;
  return `Welches Tal zeigt die ${t.kind === 'tal-karte' ? '' : 'verkehrte '}Karte?`;
}

export function mountZeichen(root, t, api) {
  if (t.kind.startsWith('zeichnen')) return mountZeichnen(root, t, api);
  if (t.kind === 'zeichenweg') return mountZeichenweg(root, t, api);
  return mountTalKarte(root, t, api);
}

/** Auf der Karte sind nur Fluss, Strasse und Brücke. Die übrigen Zeichen legt das Kind; sind Bild und Platz richtig, erscheint es. */
function mountZeichnen(root, t, api) {
  const land = tal(t.nr, t.flip), gedreht = t.kind === 'zeichnen-um';
  const mitten = Object.fromEntries(Object.entries(talMitten(land)).map(([k, [x, y]]) => { const p = gedreht ? gedrehterPunkt({ x, y }) : { x, y }; return [k, [p.x, p.y]]; }));
  root.innerHTML = `<div class="geo-zeichnen">
    <div class="panel geo-mapbox geo-vorlage">${talBildSvg(land)}</div>
    <div class="panel geo-mapbox geo-leer">${talZeichenSvg(land, PLAETZE.map(k => `<g class="geo-platz" data-slot="${k}" transform="translate(${mitten[k].map(v => v.toFixed(0)).join(' ')})"><circle r="58" fill="#fff" fill-opacity=".6" stroke="#8b9bab" stroke-width="5" stroke-dasharray="9 12"/></g>`).join(''), gedreht)}${hoerBtn()}</div>
    <div class="geo-zeichen-ablage panel">${t.zeichen.map(k => `<button class="geo-zeichen-karte" data-k="${k}">${zeichenSvg(k)}</button>`).join('')}</div>
  </div>`;
  const karte = root.querySelector('.geo-leer svg'), vorlage = root.querySelector('.geo-vorlage svg'), ablage = root.querySelector('.geo-zeichen-ablage');
  const q = question(root, api, P(ZEICHEN_INTRO[t.kind]), { spoken: true });
  let gewaehlt = null, mistakes = 0, busy = false, offen = PLAETZE.length;
  const tries = {};
  const hinweisWeg = () => root.querySelectorAll('.geo-hint').forEach(e => e.classList.remove('geo-hint'));
  // Die Hilfe gilt einem Zeichen: Nimmt das Kind ein anderes, verschwindet sie.
  let hilfeFuer = null;
  const nimm = el => { gewaehlt = el; if (el && el.dataset.k !== hilfeFuer) hinweisWeg(); ablage.querySelectorAll('button').forEach(b => b.classList.toggle('picked', b === el)); };

  async function lege(el, platz) {
    if (q.over || busy) return;
    const k = el.dataset.k;
    nimm(null);
    if (platz.dataset.slot === k) {
      hinweisWeg();
      platz.remove();
      el.classList.add('used');
      const da = karte.querySelector(`.geo-tal[data-k="${k}"]`);
      da.classList.add('da');
      if (--offen) { sfx('correct'); return; }
      q.over = true;
      await api.correct({ target: da, say: P('geo_zeichnen_da') });
      await wait(500);   // die fertige Karte noch kurz anschauen
      api.done(mistakes <= 1);
      return;
    }
    mistakes++;
    tries[k] = (tries[k] || 0) + 1;
    busy = true;
    shake(el);
    // Ein Zeichen, das im Bild gar nicht vorkommt, bleibt übrig.
    const gibts = PLAETZE.includes(k);
    hinweisWeg();
    hilfeFuer = k;
    if (tries[k] >= 2 && gibts) vorlage.querySelector(`.geo-tal[data-k="${k}"]`).classList.add('geo-hint');
    if (tries[k] >= 3 && gibts) karte.querySelector(`.geo-platz[data-slot="${k}"]`).classList.add('geo-hint');
    await breathe(api.wrong({ target: el, say: P(!gibts ? 'geo_zeichnen_uebrig' : tries[k] >= 2 ? 'geo_zeichnen_hilfe' : gedreht ? 'geo_zeichnen_um_nein' : 'geo_zeichnen_nein') }));
    busy = false;
  }
  const platzBei = e => {
    const m = karte.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [...karte.querySelectorAll('.geo-platz')].map(g => { const [x, y] = mitten[g.dataset.slot]; return { g, d: Math.hypot(x - p.x, y - p.y) }; }).filter(o => o.d < 95).sort((a, b) => a.d - b.d).map(o => o.g)[0];
  };
  karte.addEventListener('click', e => {
    const g = platzBei(e);
    if (!g || q.over || busy) return;
    if (gewaehlt) lege(gewaehlt, g); else { sfx('tap'); shake(ablage); }
  });
  draggable(ablage, '.geo-zeichen-karte', {
    ghost: el => zeichenSvg(el.dataset.k),
    can: el => !q.over && !busy && !el.classList.contains('used'),
    lift: el => nimm(el),
    // Antippen nimmt das Zeichen, und Koko sagt, was es bedeutet: So steht die Legende immer bereit.
    tap: el => { sfx('pop'); nimm(gewaehlt === el ? null : el); if (gewaehlt && q.open) api.koko.say(P('geo_ist_' + el.dataset.k)); },
    drop: (el, under, e) => { const g = under.closest('.geo-leer') && platzBei(e); if (g) lege(el, g); else { nimm(null); sfx('tap'); } },
  });
}

/** „Zuerst kommt eine Brücke. Dann kommt ein Wald. …“ – vier Wege zur Wahl. */
function mountZeichenweg(root, t, api) {
  root.innerHTML = `<div class="geo-zeichenweg">${t.options.map(o => `<button class="choice panel geo-mapopt" data-opt="${o.id}">${zeichenWegSvg(o.folge)}</button>`).join('')}${hoerBtn()}</div>`;
  const box = root.firstElementChild;
  let run = 0;
  // Ein Tipp beendet die Erzählung – sonst redet sie in den Hinweis hinein.
  box.addEventListener('click', e => { if (e.target.closest('.geo-mapopt')) run++; }, true);
  const q = question(root, api, null, { say: async () => {
    // Die Blase zeigt nur den Satz, den Koko gerade sagt: zuhören und merken, nicht ablesen.
    const my = ++run, saetze = [...t.folge.map((k, i) => P((i ? 'geo_zw_dann_' : 'geo_zw_zuerst_') + k)), P('geo_zw_frage')];
    for (const x of saetze) { if (my !== run || !api.alive()) return; await api.koko.say(x); }
  } });
  choices(box, api, q, {
    right: 'ok', keyAttr: 'opt', wiederholen: true,
    name: id => P(id === 'c' ? 'geo_zw_fehlt' : 'geo_zw_nein'),
    // Es leuchten die Stellen, an denen sich die letzten zwei Wege unterscheiden: Dort lohnt sich das Hinhören.
    hint: { say: P('geo_zw_tipp'), show: () => {
      const rest = [...box.querySelectorAll('.geo-mapopt:not(.no)')], folgen = rest.map(b => t.options.find(o => o.id === b.dataset.opt).folge);
      rest.forEach(b => b.querySelectorAll('.geo-zw').forEach((e, i) => e.classList.toggle('geo-hint', folgen.some(f => f[i] !== folgen[0][i]))));
    } },
    correctSay: one(P('praise')),
  });
}

/** Eine Karte mit Zeichen und vier Bilder. */
function mountTalKarte(root, t, api) {
  const gedreht = t.kind === 'tal-karte-um';
  const land = id => { const f = t.flip !== (id === 'gespiegelt' || id === 'beides'), l = tal(t.nr, f); return t.tausch !== (id === 'vertauscht' || id === 'beides') ? vertauscht(l) : l; };
  root.innerHTML = `<div class="geo-insel um talkarte">
    <div class="panel geo-pano">${talZeichenSvg(land('ok'), '', gedreht)}${hoerBtn()}</div>
    <div class="geo-opts geo-maps">${t.options.map(id => `<button class="choice panel geo-mapopt" data-opt="${id}">${talBildSvg(land(id))}</button>`).join('')}</div>
  </div>`;
  const q = question(root, api, P(ZEICHEN_INTRO[t.kind]), { spoken: true });
  choices(root.querySelector('.geo-maps'), api, q, {
    right: 'ok', keyAttr: 'opt',
    name: id => P(gedreht ? 'geo_tal_karte_um_nein' : 'geo_tal_karte_' + id),
    hint: { say: P('geo_tal_karte_tipp'), show: () => root.querySelectorAll('.geo-tal[data-k="wald"], .geo-tal[data-k="dorf"]').forEach(e => e.classList.add('geo-hint')) },
    correctSay: one(P('praise')),
  });
}
