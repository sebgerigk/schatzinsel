// Schreibinsel, weiter Richtung 2. Klasse. Gewählt und verbessert vom Panel (docs/panel-schreibinsel.md).
//   stsp   – Stern und Schnecke: St, Sp oder Sch? (saetze-wort.js)
//   zwei   – Zwei Wörter, ein Wort: Bootshaus oder Hausboot? (saetze-wort.js)
//   fehler – Koko macht Fehler: einen Text verbessern (saetze-fehler.js)
//   satz   – Der ganze Satz: nach Gehör schreiben, zuletzt ohne Gerüst
//   brief  – Dein Brief: frei schreiben, nichts ist falsch (saetze-brief.js)
// Die Texte stehen in content/schreibtexte.json; tools/gen-audio.py erzeugt daraus dieselben Sätze, die Koko hier sagt.
import { shuffle, pick, wait } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, markAgain, leastSeenFirst } from '../engine/storage.js';
import { feldHtml, schreibfeld, pruefeSatz, nurGross } from './schreibfeld.js';
import { makeStsp, mountStsp, makeZwei, mountZwei, mountWort, wortLabel, WORT_INTRO } from './saetze-wort.js';
import { makeFehler, mountFehler, fehlerLabel } from './saetze-fehler.js';
import { mountBrief } from './saetze-brief.js';

const texte = () => content.schreibtexte;
const INTRO = { ...WORT_INTRO, 'satz-verb': 'sa_verb_intro', 'satz-striche': 'sa_striche_intro', 'satz-frei': 'sa_frei_intro', brief: 'br_intro' };

/** Sechs Sätze: zweimal fehlt nur das Verb, zweimal helfen Striche, zweimal ist die Zeile leer (einmal eine Frage). */
function makeSatz() {
  const nimm = (liste, n, key = s => s) => shuffle(leastSeenFirst(liste, s => 'sa:' + key(s)).slice(0, n)), t = texte().satz;
  return [
    ...nimm(t.verb, 2, s => s[0]).map(([satz, wort]) => ({ kind: 'satz-verb', satz, wort })),
    ...nimm(t.drei, 2).map(satz => ({ kind: 'satz-striche', satz })),
    ...shuffle([...nimm(t.aussage, 1), ...nimm(t.frage, 1)]).map(satz => ({ kind: 'satz-frei', satz })),
  ].map(x => ({ ...x, woerter: x.satz.replace(/[.?]$/, '').split(' ') }));   // woerter: einzeln gesprochen als Hilfe
}

/**
 * Das Kind schreibt, was Koko sagt. Hilfe in Stufen: 1. Koko nennt nur die Art des Fehlers – wer ihn dann selbst findet,
 * hat es richtig · 2. das Wort leuchtet, Koko sagt es einzeln · 3. der richtige Satz steht als Vorlage da.
 */
function mountSatz(root, t, api) {
  const nurVerb = t.kind === 'satz-verb', soll = nurVerb ? t.wort : t.satz, caps = nurGross();
  const [vor, nach] = nurVerb ? t.satz.split(new RegExp(` ?${t.wort} ?`)) : ['', ''];
  root.innerHTML = feldHtml({ vor, nach, leer: !nurVerb, zeichen: nurVerb ? '' : '.?' });
  const sagSatz = () => speak(t.satz);
  let tries = 0, over = false;
  const feld = schreibfeld(root, { max: nurVerb ? 14 : 34, striche: nurVerb ? 1 : t.kind === 'satz-striche' ? t.woerter.length : 0, onOk: pruefe });
  api.ready.then(() => { if (api.alive() && !over) sagSatz(); });
  root.querySelector('.listen').addEventListener('click', () => { if (!over) sagSatz(); });
  api.koko.asks(() => (over ? undefined : sagSatz()));

  const fehler = text => {
    if (!nurVerb) return pruefeSatz(text, soll, caps);
    if (text === soll || (caps && text.toLowerCase() === soll)) return null;
    return { art: text.toLowerCase() === soll ? 'klein' : 'wort', i: 0, soll };
  };
  async function pruefe(text) {
    if (over) return;
    const f = fehler(text);
    if (!f) {
      over = true;
      feld.gut();
      (tries <= 1 ? markSeen : markAgain)('sa:' + t.satz);
      await api.correct({ target: feld.zeile, say: pick(P('praise')) });
      if (api.alive()) await api.koko.talk(t.satz);
      api.done(tries <= 1);   // die erste eigene Korrektur ist frei
      return;
    }
    tries++;
    const laut = ['wort', 'fehlt', 'mehr'].includes(f.art);
    if (tries === 1) {
      await api.wrong({ target: feld.zeile, say: P('sa_' + f.art) });
      if (api.alive() && !over && tries === 1 && laut) sagSatz();
      return;
    }
    if (tries === 2) {
      // Koko nennt die Art noch einmal, und die Stelle leuchtet. Bei einem falschen Wort sagt er es einzeln.
      const ort = !nurVerb && f.art !== 'fehlt' && f.art !== 'schluss';
      if (ort) feld.markiere([f.i]);
      if (f.art === 'schluss') feld.markiereSchluss();
      await api.wrong({ target: feld.zeile, say: P(ort && laut ? 'sa_gelb' : 'sa_' + f.art) });
      if (api.alive() && !over && tries === 2 && laut && f.soll) await api.koko.talk(f.soll);
      if (api.alive() && !over && tries === 2 && ort && !laut) api.koko.say(P('sa_gelb'));
      return;
    }
    if (tries >= 6) {
      over = true;
      sfx('wrong');
      feld.setze(soll);
      feld.gut();
      markAgain('sa:' + t.satz);
      await Promise.all([api.koko.say(P('solution')), wait(2500)]);
      api.done(false);
      return;
    }
    const w = soll.split(' ');
    feld.zeig(w.map((x, i) => (i === Math.min(f.i, w.length - 1) ? `<b>${x}</b>` : x)).join(' '));
    if (f.art === 'schluss') feld.markiereSchluss(); else if (!nurVerb && f.art !== 'fehlt') feld.markiere([f.i]);
    api.wrong({ target: feld.zeile, say: P('sa_vergleich') });
  }
}

export const saetze = {
  intro: (opts, t) => P(INTRO[t.kind] || (t.kind.startsWith('fe-') ? `fe_${t.kind.slice(3)}_intro` : '')),
  label(t) {
    if (t.kind.startsWith('satz')) return t.satz;
    if (t.kind.startsWith('fe-')) return fehlerLabel(t);
    return t.kind === 'brief' ? null : wortLabel(t);
  },
  makeTasks({ kind }) {
    if (kind === 'stsp') return makeStsp();
    if (kind === 'zwei') return makeZwei();
    if (kind === 'fehler') return makeFehler();
    if (kind === 'satz') return makeSatz();
    return [{ kind: 'brief' }];   // ein Brief, immer „richtig“: So gibt es nach dem Abschicken drei Sterne
  },
  /** Was Koko am Schluss der Runde sagt (sonst etwas zu Sternen und Münzen). */
  schluss: ({ kind }) => (kind === 'brief' ? P('br_schluss') : null),
  mount(root, t, api) {
    if (t.kind === 'st-tippen' || t.kind === 'zw-schreiben') return mountWort(root, t, api);
    if (t.kind.startsWith('st-')) return mountStsp(root, t, api);
    if (t.kind.startsWith('zw-')) return mountZwei(root, t, api);
    if (t.kind.startsWith('fe-')) return mountFehler(root, t, api);
    if (t.kind === 'brief') return mountBrief(root, t, api);
    return mountSatz(root, t, api);
  },
};
