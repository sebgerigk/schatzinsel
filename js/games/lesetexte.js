// Leseinsel, weiter Richtung 2. Klasse: genau lesen und danach handeln.
//   blitz  – Blitzwörter: häufige kleine Wörter auf einen Blick erkennen (blitz-hoer: dieselben Wörter nach Gehör finden)
//   falsch – Was passt nicht?: das falsche Wort antippen, dann das richtige einsetzen (falsch-zwei: ein Satz davor hilft)
//   er     – Wer ist er?: Fürwörter auflösen (er-detektiv: Die Antwort steht nicht wörtlich da)
//   tu     – Lies und tu es: einen Auftrag lesen und am Strand ausführen
// Wie überall auf der Leseinsel: Koko liest Sätze erst NACH der Lösung vor – oder als letzte Hilfe.
// sag: Sätze, die Koko am Schluss sagt (werden beim Start der Runde vorgeladen).
// Die Texte stehen in content/lesetexte.json. tools/gen-audio.py setzt dieselben Sätze zusammen wie fertig() und ohne().
import { shuffle, pick, wait, shake } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, markAgain, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { dingSvg, strandSvg, PLAETZE, plaetzeBei, absenken } from '../art/strand.js';
import { onPick, labeledChoice, wordByName } from './lesen.js';
import { draggable, breathe, one } from './geo-ui.js';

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

/** Ohne Hilfe gekonnt? Sonst kommt dieselbe Aufgabe in der nächsten Runde wieder. */
const merken = (key, ok) => (ok ? markSeen(key) : markAgain(key));

/** n Aufgaben einer Stufe, die am seltensten geübten zuerst. */
const wenig = (list, key, n) => leastSeenFirst(list, s => key + s.t).slice(0, n);

/* ---------- Blitzwörter ---------- */

const ZEIT = [1800, 1500, 1200, 1000, 800];

function makeBlitz() {
  // Lange Wörter zuerst, solange das Wort noch lange stehen bleibt.
  const sets = leastSeenFirst(texte().blitz, s => 'bl:' + s[0]).slice(0, 5).sort((a, b) => b[0].length - a[0].length);
  // tempo: Nur nach einem Treffer wird es schneller. Danach kommen drei der Wörter nach Gehör, die verfehlten zuerst.
  const runde = { tempo: 0, sets: shuffle(sets), verfehlt: [] };
  const blitz = sets.map(s => ({ kind: 'blitz', wort: s[0], options: shuffle(s), runde }));
  return [...blitz, ...[0, 1, 2].map(nr => ({ kind: 'blitz-hoer', wort: '', options: [], nr, runde }))];
}

const AUGE = '<svg class="icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 24 Q24 4 44 24 Q24 44 4 24Z" fill="#fff" stroke="#3b2a20" stroke-width="4" stroke-linejoin="round"/><circle cx="24" cy="24" r="8" fill="#2f86d8" stroke="#3b2a20" stroke-width="4"/></svg>';

function mountBlitz(root, t, api) {
  const hoer = t.kind === 'blitz-hoer', { runde } = t;
  if (hoer) {
    const v = runde.verfehlt, set = [...v, ...runde.sets.filter(s => !v.includes(s))][t.nr];
    t.wort = set[0];
    t.options = shuffle(set);
  }
  // zu: Die Wörter zur Auswahl sind noch versteckt – bis zum Blitz bzw. bis Koko das Wort sagt.
  root.innerHTML = `<div class="read blitz zu">
    ${hoer ? `<button class="listen-btn big listen" aria-label="Nochmal hören">${ICON.sound}</button>`
      : `<button class="panel blitz-karte pulse-btn" aria-label="Wort zeigen"><span class="blitz-auge">${AUGE}</span><span class="blitz-wort">${t.wort}</span></button>`}
    <div class="choices">${t.options.map(o => `<button class="choice panel choice-word" data-w="${o}">${o}</button>`).join('')}</div>
  </div>`;
  const box = root.firstElementChild, karte = root.querySelector('.blitz-karte');
  let tries = 0, over = false, gefragt = false;
  if (hoer) {
    // Zwischen dem Lob für das letzte Wort und dem neuen ein kurzer Satz – sonst klingen beide wie die Aufgabe.
    api.ready.then(async () => { if (t.nr) await api.koko.say(P('blitz_jetzt')); box.classList.remove('zu'); if (api.alive() && !over) speak(t.wort); });
    const nochmal = () => (over ? undefined : api.koko.talk(t.wort));
    root.querySelector('.listen').addEventListener('click', nochmal);
    api.koko.asks(nochmal);
  } else {
    // So oft schauen, wie das Kind will: Es geht um genaues Hinsehen, nicht um Tempo.
    karte.addEventListener('click', async () => {
      if (over || karte.classList.contains('gleich')) return;
      sfx('pop');
      karte.classList.remove('pulse-btn');
      karte.classList.add('gleich');
      // Während des Blitzes sind die Antworten weg, sonst wäre es Abschreiben. Nach einem Fehler dürfen sie bleiben.
      if (!tries) box.classList.add('zu');
      await wait(500);   // die tippende Hand muss erst weg sein
      karte.classList.add('an');
      await wait(tries ? 2500 : ZEIT[runde.tempo]);
      box.classList.remove('zu');
      if (over || tries >= 2) return;
      karte.classList.remove('an', 'gleich');
      if (!gefragt && api.alive()) { gefragt = true; api.koko.say(P('blitz_such')); }
    });
    api.koko.asks(() => (over ? undefined : api.koko.say(P(gefragt ? 'blitz_such' : 'blitzwort_intro'))));
  }
  onPick(root, t.wort, api, async btn => {
    over = true;
    if (karte) karte.classList.add('an');
    if (!hoer) {
      if (!tries) runde.tempo = Math.min(runde.tempo + 1, ZEIT.length - 1);
      else runde.verfehlt.push(runde.sets.find(s => s[0] === t.wort));
    }
    if (!hoer || tries) merken('bl:' + t.wort, !tries);
    await api.correct({ target: btn, say: t.wort });
  }, null, () => {
    tries++;
    if (hoer) { api.koko.say(P('hoer_genau')).then(() => { if (api.alive() && !over) speak(t.wort); }); return; }
    api.koko.say(P('blitz_nochmal'));
    karte.classList.add('pulse-btn');
    // Beim zweiten Fehler bleibt das Wort stehen.
    if (tries >= 2) karte.classList.add('gleich', 'an');
  });
}

/* ---------- Was passt nicht? ---------- */

function makeFalsch() {
  const lv = k => texte().falsch.filter(s => s.lv === k);
  return [...wenig(lv(1), 'fa:', 3), ...wenig(lv(2), 'fa:', 3), ...wenig(lv(3), 'fa:', 2)].map(s => ({ kind: s.vor ? 'falsch-zwei' : 'falsch', s, sag: [fertig(s)] }));
}

function mountFalsch(root, t, api) {
  const { s } = t, words = s.t.split(' '), kern = w => w.replace(/[.,!?]$/, '');
  const at = words.findIndex(w => kern(w) === s.x);
  root.innerHTML = `<div class="read falsch">
    <div class="prompt panel sentence">${s.vor ? `<p class="falsch-vor">${s.vor}</p>` : ''}
      <p class="falsch-satz">${words.map((w, i) => `<button class="falsch-w" data-i="${i}">${w}</button>`).join(' ')}</p></div>
    <div class="choices wartet">${shuffle(s.o).map(o => `<button class="choice panel choice-word" data-w="${o}">${o}</button>`).join('')}</div>
  </div>`;
  const satz = root.querySelector('.falsch-satz'), ws = [...root.querySelectorAll('.falsch-w')], wahl = root.querySelector('.choices'), bad = ws[at];
  let mistakes = 0, busy = false, step = 1;   // 1: falsches Wort suchen · 2: richtiges einsetzen · 3: gelöst
  api.koko.asks(() => (step === 3 ? undefined : api.koko.say(step === 1 ? P(s.vor ? 'falsch_zwei_intro' : 'falsch_intro') : P('falsch_frage'))));

  const gefunden = () => {
    step = 2;
    ws.forEach(b => b.classList.remove('hint', 'gut'));
    satz.classList.add('gefunden');
    bad.classList.add('weg');
    wahl.classList.remove('wartet');
  };
  if (s.vor) root.querySelector('.falsch-vor').addEventListener('click', e => { if (step === 1 && !busy) { shake(e.currentTarget); api.koko.say(P('falsch_oben')); } });
  satz.addEventListener('click', async e => {
    const b = e.target.closest('.falsch-w');
    if (!b || step !== 1 || busy || b.classList.contains('gut')) return;
    if (b === bad) {
      sfx('pop');
      gefunden();
      api.koko.say(one(P('falsch_was')));
      return;
    }
    mistakes++;
    b.classList.add('gut');
    if (mistakes >= 3) {
      // Zuhören hilft beim Finden – und der verkehrte Satz ist lustig: Koko liest ihn vor und zeigt das Wort.
      sfx('wrong');
      busy = true;
      await api.koko.talk(s.t);
      busy = false;
      if (!api.alive()) return;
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
    satz.classList.add('warte');
    await breathe(api.wrong({ target: b, say: P(mistakes === 2 ? 'falsch_zwei' : 'falsch_passt') }));
    satz.classList.remove('warte');
    busy = false;
  });
  onPick(root, s.o[0], api, async () => {
    step = 3;
    merken('fa:' + s.t, mistakes <= 1);
    bad.textContent = words[at].replace(s.x, s.o[0]);
    bad.classList.remove('weg', 'probe');
    bad.classList.add('neu');
    await lobUndLesen(api, bad, fertig(s));
  }, null, btn => {
    mistakes++;
    // Das gewählte Wort steht kurz im Satz: So kann das Kind prüfen, ob es passt.
    bad.textContent = words[at].replace(s.x, btn.dataset.w);
    bad.classList.remove('weg');
    bad.classList.add('probe');
    api.koko.say(P('falsch_lies'));
  }, () => mistakes <= 1);   // zwei Schritte: ein Fehltipp ist frei
}

/* ---------- Wer ist er? ---------- */

function makeEr() {
  const art = (k, n) => leastSeenFirst(texte().er.filter(s => s.art === k), s => 'er:' + s.id).slice(0, n);
  return [...art('wort', 2), ...art('sinn', 2), ...art('detektiv', 2)].map(s => ({ kind: s.art === 'detektiv' ? 'er-detektiv' : 'er', s, sag: [...s.l.map(glatt), s.da] }));
}

const zeile = l => l.replace(/\*(.+?)\*/, '<b class="er-wort">$1</b>');
const glatt = l => l.replace(/\*/g, '');

function mountEr(root, t, api) {
  const { s } = t, right = s.o[0], wort = s.art === 'wort';
  const option = o => { const w = wordByName(o); return w ? labeledChoice(w) : `<button class="choice panel choice-text" data-w="${o}">${o}</button>`; };
  // Bei „der wird zu er“ sind die Artikel im ersten Satz die Hilfe nach einem Fehler.
  const artikel = l => (wort ? l.replace(/\b(der|die|das)\b/gi, '<span class="er-art">$1</span>') : l);
  root.innerHTML = `<div class="read post er">
    <div class="story panel"><button class="listen-btn listen" aria-label="Vorlesen" hidden>${ICON.sound}</button>${s.l.map((l, i) => `<p>${i ? zeile(l) : artikel(zeile(l))}</p>`).join('')}</div>
    <div class="question">${s.q}</div>
    <div class="choices">${shuffle(s.o).map(option).join('')}</div>
  </div>`;
  const listen = root.querySelector('.listen');
  let reading = 0, over = false, tries = 0;
  const read = async lines => {
    const id = ++reading;
    for (const line of lines) { if (over || id !== reading || !api.alive()) return; await speak(line); }
  };
  api.ready.then(() => { if (!reading) read([s.q]); });   // nicht mehr, wenn das Kind schon getippt hat
  api.koko.asks(() => read([s.q]));
  listen.addEventListener('click', () => read([...s.l.map(glatt), s.q]));
  onPick(root, right, api, async btn => {
    over = true;
    merken('er:' + s.id, !tries);
    // Das Bild springt zum Fürwort: „Er“ ist der Fisch.
    const w = root.querySelector('.er-wort'), pic = btn.querySelector('.pic');
    if (w && pic) w.insertAdjacentHTML('beforeend', `<i class="er-bild">${pic.outerHTML}</i>`);
    await lobUndLesen(api, btn, s.da);
  }, () => { reading++; }, async () => {
    tries++;
    listen.hidden = false;
    listen.classList.add('pulse-btn');
    // Zuerst ein Denkanstoss (der Lautsprecher ist schon da), nach dem zweiten Fehler liest Koko von selbst vor.
    if (tries === 1) {
      if (wort) {
        root.querySelector('.story').classList.add('zeigt-artikel');
        root.querySelectorAll('.choice .cap').forEach(c => { const a = s.l[0].match(new RegExp(`(der|die|das) ${c.textContent}\\b`, 'i')); if (a) c.insertAdjacentHTML('afterbegin', `<span class="er-art">${a[1].toLowerCase()}</span> `); });
      }
      const er = s.l.join(' ').match(/\*(.+?)\*/);
      await api.koko.say(P(wort ? 'er_tipp_' + er[1].toLowerCase() : 'er_stell'));
      return;
    }
    const id = reading;
    await api.koko.say(P('post_vorlesen'));
    if (id === reading) read([...s.l.map(glatt), s.q]);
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
  const { s } = t, name = d => texte().dinge[d];
  root.innerHTML = `<div class="tu">
    <div class="prompt panel sentence tu-satz">${tuHtml(s.t)}</div>
    <div class="tu-unten"><div class="panel tu-bild">${strandSvg()}</div>
      <div class="panel tu-ablage">${t.dinge.map(d => `<button class="tu-ding" data-ding="${d}" aria-label="${name(d)}">${dingSvg(d)}</button>`).join('')}</div></div>
  </div>`;
  const box = root.firstElementChild, svg = root.querySelector('.tu-strand'), ablage = root.querySelector('.tu-ablage');
  const ringe = [...svg.querySelectorAll('.tu-ort')];
  const offen = s.do.map((d, i) => ({ ding: d[0], ort: d[1], i }));
  const teile = [...s.t.matchAll(/\[(.+?)\]/g)].map(m => m[1]), orte = [...s.t.matchAll(/\{(.+?)\}/g)].map(m => m[1]);
  // mistakes: für die Wertung · stufe: Hilfe, beginnt nach jedem richtig gelegten Ding neu · zug: jeder Versuch
  let mistakes = 0, stufe = 0, zug = 0, seit = 0, busy = false, over = false, picked = null;
  api.koko.asks(() => (over ? undefined : api.koko.say(P(stufe >= 3 ? 'tu_selbst' : 'tu_intro'))));

  const nimm = el => {
    picked = el;
    ablage.querySelectorAll('.tu-ding').forEach(b => b.classList.toggle('picked', b === el));
    box.classList.toggle('waehlt', !!el);
  };
  /** Das Ding liegt jetzt wirklich dort: im Boot hinter der Bordwand, im Wasser hinter der Welle. */
  const lege = (ding, nr) => {
    const p = PLAETZE[nr], g = svg.querySelector(`.tu-dinge[data-ort="${p.id}"]`);
    // Ein zweites Ding am selben Platz rückt daneben.
    const n = g.querySelectorAll(`[data-nr="${nr}"]`).length, weit = p.id === 'eimer' ? 30 : 62, dx = n ? (n % 2 ? weit : -weit) : 0;
    g.insertAdjacentHTML('beforeend', `<g data-nr="${nr}" transform="translate(${p.x + dx} ${p.y + absenken(ding, p.id)})"><g class="tu-liegt"><svg x="-52" y="-52" width="104" height="104" viewBox="0 0 100 100" overflow="visible">${dingSvg(ding).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g></g>`);
    ablage.querySelector(`[data-ding="${ding}"]`).classList.add('used');
    return g.lastElementChild;
  };
  const fett = (sel, n) => { const e = root.querySelector(`.${sel}[data-n="${n}"]`); if (e) e.classList.add('fett'); };
  /** Die Lösung zeigen: Ding und Platz leuchten, legen darf das Kind selbst. */
  const leuchte = () => {
    root.querySelectorAll('.leuchtet').forEach(e => e.classList.remove('leuchtet'));
    if (stufe < 3 || !offen.length) return;
    ablage.querySelector(`[data-ding="${offen[0].ding}"]`).classList.add('leuchtet');
    ringe.filter(r => r.dataset.ort === offen[0].ort).forEach(r => r.classList.add('leuchtet'));
  };

  /** Ein Ding an einen Ort: Stimmt beides, bleibt es liegen. nrs: die Plätze unter dem Finger, der nächstliegende zuerst. */
  async function versuch(el, nrs) {
    if (over || busy) return;
    const ding = el.dataset.ding, z = ++zug;
    nimm(null);
    const nr = nrs.find(n => offen.some(o => o.ding === ding && o.ort === PLAETZE[n].id));
    if (nr !== undefined) {
      const [o] = offen.splice(offen.findIndex(x => x.ding === ding && x.ort === PLAETZE[nr].id), 1), da = lege(ding, nr);
      root.querySelectorAll('.fett').forEach(e => e.classList.remove('fett'));
      stufe = 0;
      leuchte();
      if (offen.length) {
        // Nur bei zwei verschiedenen Aufträgen bekommt der erste sein Häkchen.
        if (teile.length > 1) root.querySelectorAll(`.tu-was[data-n="${o.i}"], .tu-wohin[data-n="${o.i}"]`).forEach(e => e.classList.add('erledigt'));
        sfx('correct');
        api.koko.say(P(teile.length > 1 ? 'tu_mehr' : 'tu_fehlt'));
        return;
      }
      over = true;
      merken('tu:' + s.t, mistakes <= 1);
      await lobUndLesen(api, da, ohne(s.t));
      api.done(mistakes <= 1);   // Ding und Ort sind zwei Entscheidungen: ein Fehler ist frei
      return;
    }
    mistakes++;
    stufe++;
    // Stimmt das Ding, ist der Ort falsch – sonst wurde das falsche Ding genommen.
    const soll = offen.find(o => o.ding === ding) || offen[0], wo = soll.ding === ding;
    const n = Math.min(soll.i, (wo ? orte : teile).length - 1), wort = teil((wo ? orte : teile)[n]);
    if (stufe < 3) fett(wo ? 'tu-wohin' : 'tu-was', n);
    leuchte();
    busy = true;
    ablage.classList.add('warte');
    const said = api.wrong({ target: el, say: P(stufe >= 3 ? 'tu_selbst' : wo ? 'tu_wohin' : 'tu_was') });
    // Beim zweiten Fehler liest Koko genau diesen Teil vor.
    if (stufe === 2) said.then(() => { if (api.alive() && !over && z === zug) api.koko.talk(wort); });
    await breathe(said);
    ablage.classList.remove('warte');
    busy = false;
  }

  /** Die Plätze unter dem Finger: Es zählt das ganze Ding, nicht nur der Kreis. */
  const plaetze = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return plaetzeBei(p.x, p.y); };
  svg.addEventListener('click', e => {
    if (over || busy) return;
    const nrs = plaetze(e);
    if (!picked) { if (nrs.length) { sfx('tap'); shake(ablage); api.koko.say(P('tu_nimm')); } return; }
    if (nrs.length) versuch(picked, nrs); else api.koko.say(P('tu_genau'));
  });
  draggable(ablage, '.tu-ding', {
    ghost: el => dingSvg(el.dataset.ding),
    can: el => !over && !busy && !el.classList.contains('used'),
    lift: el => { nimm(el); el.classList.add('unterwegs'); },
    stop: el => { el.classList.remove('unterwegs'); nimm(null); },
    tap: el => {
      const jetzt = performance.now();
      if (picked === el && jetzt - seit < 500) return;   // Doppeltipp: Das Ding bleibt gewählt
      seit = jetzt;
      sfx('pop');
      nimm(picked === el ? null : el);
      // Nach einem Fehler sagt Koko, wie das Ding heisst: Vielleicht kennt das Kind „Krebs“ nicht.
      if (picked && stufe) api.koko.talk(name(el.dataset.ding));
    },
    drop: (el, under, e) => {
      const nrs = plaetze(e);
      if (nrs.length) { versuch(el, nrs); return; }
      // Daneben ist kein Fehler: Es kommt zurück. Auf dem Bild sagt Koko, was fehlt.
      sfx('tap');
      shake(el);
      if (under.closest('.tu-strand')) api.koko.say(P('tu_genau'));
    },
  });
}

export const lesetexte = {
  intro: (opts, t) => P({ blitz: 'blitzwort_intro', 'blitz-hoer': 'blitz_hoer_intro', falsch: 'falsch_intro', 'falsch-zwei': 'falsch_zwei_intro', er: 'er_intro', 'er-detektiv': 'er_detektiv_intro', tu: 'tu_intro' }[t.kind]),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'blitz') return `Blitzwort „${t.wort}“`;
    if (t.kind === 'blitz-hoer') return `„${t.wort}“ nach Gehör finden`;
    if (t.kind === 'tu') return ohne(t.s.t);
    if (t.kind.startsWith('falsch')) return `${t.s.t} (${t.s.x} → ${t.s.o[0]})`;
    return `${t.s.l.map(glatt).join(' ')} ${t.s.q}`;
  },
  makeTasks: ({ kind }) => ({ blitz: makeBlitz, falsch: makeFalsch, er: makeEr, tu: makeTu }[kind]()),
  mount(root, t, api) {
    if (t.kind.startsWith('blitz')) return mountBlitz(root, t, api);
    if (t.kind.startsWith('falsch')) return mountFalsch(root, t, api);
    if (t.kind === 'tu') return mountTu(root, t, api);
    return mountEr(root, t, api);
  },
};
