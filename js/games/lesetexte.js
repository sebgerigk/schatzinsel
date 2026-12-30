// Leseinsel, weiter Richtung 2. Klasse: genau lesen und danach handeln.
//   blitz  – Blitzwörter: häufige kleine Wörter auf einen Blick erkennen (blitz-hoer: dieselben Wörter nach Gehör finden)
//   falsch – Ein Wort passt nicht: das falsche Wort antippen, dann das richtige einsetzen
//   er     – Wer ist er?: Fürwörter auflösen (er-detektiv: Die Antwort steht nicht wörtlich da)
//   tu     – Lies und tu es: einen Auftrag lesen und am Strand ausführen
// Wie überall auf der Leseinsel: Koko liest Sätze erst NACH der Lösung vor – oder als letzte Hilfe.
// sag: Sätze, die Koko am Schluss sagt (werden beim Start der Runde vorgeladen).
// Die Texte stehen in content/lesetexte.json. tools/gen-audio.py setzt dieselben Sätze zusammen wie fertig() und ohne().
import { shuffle, pick, wait, shake } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { dingSvg, strandSvg, PLAETZE } from '../art/strand.js';
import { onPick, labeledChoice, wordByName } from './lesen.js';
import { draggable, breathe } from './geo-ui.js';

const texte = () => content.lesetexte;
/** Der Satz mit dem richtigen Wort, samt dem Satz davor. */
export const fertig = s => (s.vor ? s.vor + ' ' : '') + s.t.replace(s.x, s.o[0]);
/** Auftrag ohne die Klammern um Ding und Ort. */
export const ohne = t => t.replace(/[[\]{}]/g, '');
/** Teil eines Auftrags, wie Koko ihn einzeln sagt: „die Flasche, die nicht blau ist" (ohne Komma am Schluss). */
export const teil = t => t.replace(/,$/, '');

/** Loben, dann den ganzen Satz vorlesen: So hört das Kind, was es gelesen hat. */
async function lobUndLesen(api, target, text) {
  await api.correct({ target, say: pick(P('praise')) });
  if (api.alive()) await api.koko.talk(text);
}

/** n Aufgaben einer Stufe, die am seltensten geübten zuerst. */
const wenig = (list, key, n) => leastSeenFirst(list, s => key + s.t).slice(0, n);

/* ---------- Blitzwörter ---------- */

function makeBlitz() {
  const sets = leastSeenFirst(texte().blitz, s => 'bl:' + s[0]).slice(0, 5);
  // Das Wort bleibt immer kürzer stehen. Danach kommen drei der Wörter noch einmal, diesmal nach Gehör.
  const zeit = [1800, 1500, 1200, 1000, 800];
  const blitz = sets.map((s, i) => ({ kind: 'blitz', wort: s[0], ms: zeit[i], options: shuffle(s) }));
  return [...blitz, ...shuffle(sets).slice(0, 3).map(s => ({ kind: 'blitz-hoer', wort: s[0], options: shuffle(s) }))];
}

const AUGE = '<svg class="icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 24 Q24 4 44 24 Q24 44 4 24Z" fill="#fff" stroke="#3b2a20" stroke-width="4" stroke-linejoin="round"/><circle cx="24" cy="24" r="8" fill="#2f86d8" stroke="#3b2a20" stroke-width="4"/></svg>';

function mountBlitz(root, t, api) {
  const hoer = t.kind === 'blitz-hoer';
  root.innerHTML = `<div class="read blitz${hoer ? '' : ' zu'}">
    ${hoer ? `<button class="listen-btn big listen" aria-label="Nochmal hören">${ICON.sound}</button>`
      : `<button class="panel blitz-karte pulse-btn" aria-label="Wort zeigen"><span class="blitz-auge">${AUGE}</span><span class="blitz-wort">${t.wort}</span></button>`}
    <div class="choices">${t.options.map(o => `<button class="choice panel choice-word" data-w="${o}">${o}</button>`).join('')}</div>
  </div>`;
  const box = root.firstElementChild, karte = root.querySelector('.blitz-karte');
  let over = false;
  if (hoer) {
    api.ready.then(() => { if (api.alive() && !over) speak(t.wort); });
    root.querySelector('.listen').addEventListener('click', () => speak(t.wort));
    api.koko.asks(() => api.koko.talk(t.wort));
  } else {
    let blitzt = 0;
    const zeig = async ms => {
      const id = ++blitzt;
      karte.classList.remove('pulse-btn');
      karte.classList.add('an');
      await wait(ms);
      if (id !== blitzt || over) return;
      karte.classList.remove('an');
      // Die Antworten erscheinen erst nach dem Blitz: Vorher schaut das Kind auf die Karte.
      if (box.classList.contains('zu') && api.alive()) api.koko.say(P('blitz_such'));
      box.classList.remove('zu');
    };
    // So oft schauen, wie das Kind will: Es geht um genaues Hinsehen, nicht um Tempo.
    karte.addEventListener('click', () => { if (over || karte.classList.contains('an')) return; sfx('pop'); zeig(t.ms); });
    t.nochmal = () => { t.ms = Math.max(t.ms, 2500); karte.classList.add('pulse-btn'); };
  }
  let tries = 0;
  onPick(root, t.wort, api, async btn => {
    over = true;
    if (karte) karte.classList.add('an');
    markSeen('bl:' + t.wort);
    await api.correct({ target: btn, say: t.wort });
  }, null, () => {
    tries++;
    if (hoer) { api.koko.say(P('hoer_genau')).then(() => { if (api.alive() && !over) speak(t.wort); }); return; }
    api.koko.say(P('blitz_nochmal'));
    t.nochmal();
    // Beim zweiten Fehler bleibt das Wort stehen.
    if (tries >= 2) { over = true; karte.classList.add('an'); }
  });
}

/* ---------- Ein Wort passt nicht ---------- */

function makeFalsch() {
  const lv = k => texte().falsch.filter(s => s.lv === k);
  return [...wenig(lv(1), 'fa:', 3), ...wenig(lv(2), 'fa:', 3), ...wenig(lv(3), 'fa:', 2)].map(s => ({ kind: 'falsch', s, sag: [fertig(s)] }));
}

function mountFalsch(root, t, api) {
  const { s } = t, words = s.t.split(' '), kern = w => w.replace(/[.,!?]$/, '');
  const at = words.findIndex(w => kern(w) === s.x);
  root.innerHTML = `<div class="read falsch">
    <div class="prompt panel sentence">${s.vor ? `<p class="falsch-vor">${s.vor}</p>` : ''}
      <p class="falsch-satz">${words.map((w, i) => `<button class="falsch-w" data-i="${i}">${w}</button>`).join(' ')}</p></div>
    <div class="choices wartet">${shuffle(s.o).map(o => `<button class="choice panel choice-word" data-w="${o}">${o}</button>`).join('')}</div>
  </div>`;
  const ws = [...root.querySelectorAll('.falsch-w')], wahl = root.querySelector('.choices'), bad = ws[at];
  let mistakes = 0, busy = false, step = 1;
  api.koko.asks(() => api.koko.say(P(step === 1 ? 'falsch_intro' : 'falsch_was')));

  const gefunden = () => {
    step = 2;
    ws.forEach(b => b.classList.remove('hint'));
    bad.classList.add('weg');
    wahl.classList.remove('wartet');
  };
  root.querySelector('.falsch-satz').addEventListener('click', async e => {
    const b = e.target.closest('.falsch-w');
    if (!b || step !== 1 || busy || b.classList.contains('gut')) return;
    if (b === bad) {
      sfx('pop');
      gefunden();
      api.koko.say(P('falsch_was'));
      return;
    }
    mistakes++;
    b.classList.add('gut');
    if (mistakes >= 3) {
      sfx('wrong');
      gefunden();
      api.koko.say(P('falsch_hier'));
      return;
    }
    if (mistakes === 2) {
      // Zwei Wörter bleiben übrig: das falsche und ein anderes, möglichst langes.
      const rest = ws.filter(x => x !== bad && !x.classList.contains('gut')).sort((x, y) => y.textContent.length - x.textContent.length);
      ws.forEach(x => { if (x !== bad && x !== rest[0]) x.classList.add('gut'); });
      [bad, rest[0]].forEach(x => x && x.classList.add('hint'));
    }
    busy = true;
    await breathe(api.wrong({ target: b, say: P(mistakes === 2 ? 'falsch_zwei' : 'falsch_passt') }));
    busy = false;
  });
  onPick(root, s.o[0], api, async () => {
    step = 3;
    markSeen('fa:' + s.t);
    bad.textContent = words[at].replace(s.x, s.o[0]);
    bad.classList.remove('weg');
    bad.classList.add('neu');
    await lobUndLesen(api, bad, fertig(s));
  }, null, btn => {
    mistakes++;
    // Das gewählte Wort steht kurz im Satz: So kann das Kind prüfen, ob es passt.
    bad.textContent = words[at].replace(s.x, btn.dataset.w);
    api.koko.say(P('falsch_lies'));
  }, () => mistakes <= 1);   // zwei Schritte: ein Fehltipp ist frei
}

/* ---------- Wer ist er? ---------- */

function makeEr() {
  const art = (k, n) => leastSeenFirst(texte().er.filter(s => s.art === k), s => 'er:' + s.id).slice(0, n);
  return [...art('wort', 3), ...art('sinn', 3), ...art('detektiv', 2)].map(s => ({ kind: s.art === 'detektiv' ? 'er-detektiv' : 'er', s, sag: s.l.map(glatt) }));
}

const zeile = l => l.replace(/\*(.+?)\*/, '<b class="er-wort">$1</b>');
const glatt = l => l.replace(/\*/g, '');

function mountEr(root, t, api) {
  const { s } = t, right = s.o[0];
  const option = o => { const w = wordByName(o); return w ? labeledChoice(w) : `<button class="choice panel choice-text" data-w="${o}">${o}</button>`; };
  root.innerHTML = `<div class="read post er">
    <div class="story panel"><button class="listen-btn listen" aria-label="Vorlesen" hidden>${ICON.sound}</button>${s.l.map(l => `<p>${zeile(l)}</p>`).join('')}</div>
    <div class="question">${s.q}</div>
    <div class="choices">${shuffle(s.o).map(option).join('')}</div>
  </div>`;
  const listen = root.querySelector('.listen');
  let reading = 0;
  const read = async lines => {
    const id = ++reading;
    for (const line of lines) { if (id !== reading || !api.alive()) return; await speak(line); }
  };
  api.ready.then(() => { if (api.alive()) read([s.q]); });
  api.koko.asks(() => read([s.q]));
  listen.addEventListener('click', () => read([...s.l.map(glatt), s.q]));
  let tries = 0;
  onPick(root, right, api, async btn => {
    markSeen('er:' + s.id);
    // Das Bild springt zum Fürwort: „Er“ ist der Fisch.
    const w = root.querySelector('.er-wort'), pic = btn.querySelector('.pic');
    if (w && pic) w.insertAdjacentHTML('beforeend', `<i class="er-bild">${pic.outerHTML}</i>`);
    if (s.da) await lobUndLesen(api, btn, s.da);
    else await api.correct({ target: btn, say: wordByName(right) ? pick(P('praise')) : right });
  }, () => { reading++; }, async () => {
    tries++;
    listen.hidden = false;
    // Zuerst ein Denkanstoss, nach dem zweiten Fehler liest Koko vor.
    if (tries === 1) { await api.koko.say(P(s.art === 'wort' ? 'er_tipp' : 'er_stell')); return; }
    listen.classList.add('pulse-btn');
    await api.koko.say(P('post_vorlesen'));
    if (api.alive()) read([...s.l.map(glatt), s.q]);
  });
}

/* ---------- Lies und tu es ---------- */

function makeTu() {
  const lv = k => wenig(texte().tu.filter(s => s.lv === k), 'tu:', 2);
  return [1, 2, 3, 4].flatMap(lv).map(s => ({ kind: 'tu', s, dinge: shuffle([...s.do.map(d => d[0]), ...s.mit]), sag: [ohne(s.t)] }));
}

/** Aus „Leg [den Ball] {in das Boot}." werden Teile mit Nummer: So lässt sich genau der Teil hervorheben, der noch nicht stimmt. */
function tuHtml(text) {
  let was = 0, wohin = 0;
  return text.replace(/\[(.+?)\]|\{(.+?)\}/g, (_, a, b) => (a ? `<span class="tu-was" data-n="${was++}">${a}</span>` : `<span class="tu-wohin" data-n="${wohin++}">${b}</span>`));
}

function mountTu(root, t, api) {
  const { s } = t;
  root.innerHTML = `<div class="tu">
    <div class="prompt panel sentence tu-satz">${tuHtml(s.t)}</div>
    <div class="tu-unten"><div class="panel tu-bild">${strandSvg()}</div>
      <div class="panel tu-ablage">${t.dinge.map(d => `<button class="tu-ding" data-ding="${d}">${dingSvg(d)}</button>`).join('')}</div></div>
  </div>`;
  const box = root.firstElementChild, svg = root.querySelector('.tu-strand'), ablage = root.querySelector('.tu-ablage');
  const offen = s.do.map((d, i) => ({ ding: d[0], ort: d[1], i }));
  const teile = [...s.t.matchAll(/\[(.+?)\]/g)].map(m => m[1]), orte = [...s.t.matchAll(/\{(.+?)\}/g)].map(m => m[1]);
  let mistakes = 0, busy = false, over = false, picked = null;
  api.koko.asks(() => api.koko.say(P('tu_intro')));

  const nimm = el => {
    picked = el;
    ablage.querySelectorAll('.tu-ding').forEach(b => b.classList.toggle('picked', b === el));
    box.classList.toggle('waehlt', !!el);
  };
  /** Das Ding liegt jetzt wirklich dort: im Boot hinter der Bordwand, im Wasser hinter der Welle. */
  const lege = (ding, ort, spot) => {
    const g = svg.querySelector(`.tu-dinge[data-ort="${ort}"]`), n = g.childElementCount;
    const p = spot || PLAETZE.find(q => q.id === ort), dx = n ? (n % 2 ? 62 : -62) : 0;
    g.insertAdjacentHTML('beforeend', `<g transform="translate(${p.x + dx} ${p.y})"><g class="tu-liegt"><svg x="-52" y="-52" width="104" height="104" viewBox="0 0 100 100" overflow="visible">${dingSvg(ding).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g></g>`);
    const b = ablage.querySelector(`[data-ding="${ding}"]:not(.used)`);
    if (b) b.classList.add('used');
    return g.lastElementChild;
  };
  const fett = (sel, n) => { const e = root.querySelector(`.${sel}[data-n="${n}"]`) || root.querySelector('.' + sel); if (e) e.classList.add('fett'); };

  /** ein Ding an einen Ort: Stimmt beides, bleibt es liegen. */
  async function versuch(el, spotEl) {
    if (over || busy) return;
    const ding = el.dataset.ding, ort = spotEl.dataset.ort;
    const spot = PLAETZE[[...svg.querySelectorAll('.tu-ort')].indexOf(spotEl)];
    nimm(null);
    const k = offen.findIndex(o => o.ding === ding && o.ort === ort);
    if (k >= 0) {
      const [o] = offen.splice(k, 1), da = lege(ding, ort, spot);
      root.querySelectorAll('.fett').forEach(e => e.classList.remove('fett'));
      if (offen.length) {
        // Nur bei zwei verschiedenen Aufträgen bekommt der erste sein Häkchen.
        if (teile.length > 1) root.querySelectorAll(`.tu-was[data-n="${o.i}"], .tu-wohin[data-n="${o.i}"]`).forEach(e => e.classList.add('erledigt'));
        sfx('correct');
        api.koko.say(P('tu_mehr'));
        return;
      }
      over = true;
      markSeen('tu:' + s.t);
      await lobUndLesen(api, da, ohne(s.t));
      api.done(mistakes <= 1);   // Ding und Ort sind zwei Entscheidungen: ein Fehler ist frei
      return;
    }
    mistakes++;
    // Stimmt das Ding, ist der Ort falsch – sonst wurde das falsche Ding genommen.
    const soll = offen.find(o => o.ding === ding) || offen[0], wo = soll.ding === ding;
    const n = Math.min(soll.i, (wo ? orte : teile).length - 1), wort = teil((wo ? orte : teile)[n]);
    if (mistakes < 3) {
      fett(wo ? 'tu-wohin' : 'tu-was', n);
      busy = true;
      const said = api.wrong({ target: el, say: P(wo ? 'tu_wohin' : 'tu_was') });
      if (mistakes === 2) said.then(() => { if (api.alive() && !over) api.koko.talk(wort); });   // jetzt liest Koko diesen Teil vor
      await breathe(said);
      busy = false;
      return;
    }
    over = true;
    sfx('wrong');
    api.koko.show(P('solution'));
    for (const o of offen.splice(0)) lege(o.ding, o.ort).classList.add('gezeigt');
    await api.koko.talk(ohne(s.t));
    await wait(700);
    api.done(false);
  }

  svg.addEventListener('click', e => {
    if (over || busy) return;
    const spot = e.target.closest('.tu-ort');
    if (!picked) { if (spot) { sfx('tap'); shake(ablage); api.koko.say(P('tu_nimm')); } return; }
    if (spot) versuch(picked, spot);
  });
  draggable(ablage, '.tu-ding', {
    ghost: el => dingSvg(el.dataset.ding),
    can: el => !over && !busy && !el.classList.contains('used'),
    lift: el => { nimm(el); el.classList.add('unterwegs'); },
    stop: el => { el.classList.remove('unterwegs'); nimm(null); },
    tap: el => { sfx('pop'); nimm(picked === el ? null : el); },
    drop: (el, under, e) => {
      // Es gilt der nächste Platz, wenn das Ding nahe genug liegt. Sonst kommt es ohne Fehler zurück.
      const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
      const nah = PLAETZE.map((q, i) => ({ i, d: Math.hypot(q.x - p.x, q.y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (nah.d <= 90) versuch(el, svg.querySelectorAll('.tu-ort')[nah.i]);
    },
  });
}

export const lesetexte = {
  intro: (opts, t) => P({ blitz: 'blitz_intro', 'blitz-hoer': 'blitz_hoer_intro', falsch: 'falsch_intro', er: 'er_intro', 'er-detektiv': 'er_detektiv_intro', tu: 'tu_intro' }[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'blitz') return `Blitzwort „${t.wort}“`;
    if (t.kind === 'blitz-hoer') return `„${t.wort}“ nach Gehör finden`;
    if (t.kind === 'tu') return ohne(t.s.t);
    if (t.kind === 'falsch') return `${t.s.t} (${t.s.x} → ${t.s.o[0]})`;
    return `${t.s.l.map(glatt).join(' ')} ${t.s.q}`;
  },
  makeTasks: ({ kind }) => ({ blitz: makeBlitz, falsch: makeFalsch, er: makeEr, tu: makeTu }[kind]()),
  mount(root, t, api) {
    if (t.kind.startsWith('blitz')) return mountBlitz(root, t, api);
    if (t.kind === 'falsch') return mountFalsch(root, t, api);
    if (t.kind === 'tu') return mountTu(root, t, api);
    return mountEr(root, t, api);
  },
};
