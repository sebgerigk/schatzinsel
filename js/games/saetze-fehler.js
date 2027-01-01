// Schreibinsel – Koko macht Fehler: Koko hat geschrieben, das Kind verbessert.
// Ein Tipp auf ein Wort zeigt es wie unter der Lupe: Buchstabe antippen macht gross oder klein, darunter liegen die Stellen
// für eine Lücke, daneben das Satzzeichen. Geprüft wird erst mit dem Haken.
//   fe-gross, fe-luecke, fe-zeichen – je ein Fehler am gelben Wort: So lernt das Kind jede Geste einzeln
//   fe-zwei – zwei Fehler selbst suchen · fe-satz – wo hört der erste Satz auf? · fe-offen – Anzahl unbekannt, einmal ist alles richtig
// Falsch geschriebene Wörter kommen nicht vor, nur gross/klein, Lücken und Satzzeichen.
import { shuffle, wait } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { markSeen, markAgain, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { nurGross } from './schreibfeld.js';
import { breathe } from './geo-ui.js';

const texte = () => content.schreibtexte.fehler;
const gross = c => c !== c.toLowerCase();

/** Ein Text als Liste seiner Buchstaben: { c, gross, zeichen: '.', luecke: kommt danach eine Lücke? }. */
function zerlege(text) {
  const out = [];
  for (const c of text) {
    if (c === ' ') out[out.length - 1].luecke = true;
    else if (/[.?!]/.test(c)) out[out.length - 1].zeichen = c;
    else out.push({ c: c.toLowerCase(), gross: gross(c), zeichen: '', luecke: false });
  }
  return out;
}

/** Was noch nicht stimmt: [{ i: Buchstabe, was: 'gross' | 'luecke' | 'zeichen', art: Kokos Satz }]. */
export function unterschiede(ist, soll, grossEgal = false) {
  const out = [];
  soll.forEach((s, i) => {
    const t = ist[i];
    if (!grossEgal && t.gross !== s.gross) out.push({ i, was: 'gross', art: !s.gross ? 'klein' : !i || soll[i - 1].zeichen ? 'anfang' : 'nomen' });
    if (t.zeichen !== s.zeichen) out.push({ i, was: 'zeichen', art: !s.zeichen ? 'zuviel' : !t.zeichen ? 'punkt' : s.zeichen === '?' ? 'frage' : 'aussage' });
    if (t.luecke !== s.luecke) out.push({ i, was: 'luecke', art: s.luecke ? 'kleben' : 'getrennt' });
  });
  return out;
}

/** Die einzelnen Sätze eines Textes – so spricht Koko sie. */
export const saetzeVon = text => text.match(/[^.?!]+[.?!]/g).map(s => s.trim());

export function makeFehler() {
  const t = texte(), caps = nurGross();
  const auf = (art, [falsch, richtig]) => ({ kind: 'fe-' + art, falsch, richtig, saetze: saetzeVon(richtig), gelb: ['gross', 'luecke', 'zeichen'].includes(art) });
  const nimm = (art, n) => leastSeenFirst(t[art], x => 'fe:' + x[1]).slice(0, n).map(x => auf(art, x));
  const frei = leastSeenFirst(t.frei, x => 'fe:' + x)[0];
  // Bei „nur Grossbuchstaben“ sieht man gross und klein nicht: Dort geht es nur um Lücken und Satzzeichen.
  const zweit = liste => liste.map((x, i) => ({ ...x, zweit: i > 0 && liste[i - 1].kind === x.kind }));
  if (caps) return zweit([...nimm('luecke', 2), ...nimm('zeichen', 2), ...nimm('satz', 2), auf('offen', ['Wo ist mein Hut. Er liegt imBoot.', 'Wo ist mein Hut? Er liegt im Boot.']), auf('offen', [frei, frei])]);
  return zweit([...nimm('gross', 1), ...nimm('luecke', 1), ...nimm('zeichen', 1), ...nimm('zwei', 1), ...nimm('satz', 2), ...shuffle([...nimm('offen', 1), auf('offen', [frei, frei])])]);
}
export const fehlerLabel = t => (t.falsch === t.richtig ? `${t.richtig} (ohne Fehler)` : t.falsch);

export function mountFehler(root, t, api) {
  const caps = nurGross(), soll = zerlege(t.richtig), anfang = zerlege(t.falsch), erste = unterschiede(anfang, soll, caps);
  let ist = anfang.map(x => ({ ...x })), offen = null, tries = 0, blind = false, over = false, zu = false, leuchte = [], zeigen = false;
  const freierVersuch = !t.gelb;   // Wer selbst sucht, darf sich einmal verbessern – wenn er vorher etwas geändert hat
  root.innerHTML = `<div class="fe">
    <div class="panel fe-text"><p></p><button class="listen-btn fe-hoer" aria-label="Anhören">${ICON.sound}</button></div>
    <div class="fe-unten"><button class="key fe-neu" aria-label="Von vorne">${ICON.again}</button><button class="key key-ok" aria-label="Fertig">${ICON.check}</button></div>
    <div class="panel lupe" hidden></div>
  </div>`;
  const text = root.querySelector('.fe-text p'), lupe = root.querySelector('.lupe'), unten = root.querySelector('.fe-unten'), ok = root.querySelector('.key-ok'), neu = root.querySelector('.fe-neu'), box = root.firstElementChild;

  const zeig = x => (x.gross ? x.c.toUpperCase() : x.c);
  /** Die Wörter, wie sie gerade dastehen: [erster Buchstabe, letzter Buchstabe]. */
  const stuecke = () => { const out = []; let a = 0; ist.forEach((x, i) => { if (x.luecke || i === ist.length - 1) { out.push([a, i]); a = i + 1; } }); return out; };
  /** Was die Lupe zeigt: das ganze Stück, wie Koko es geschrieben hat. So lässt sich eine falsch gesetzte Lücke wieder schliessen. */
  const ganzes = i => { let a = i, b = i; while (a > 0 && !anfang[a - 1].luecke) a--; while (b < anfang.length - 1 && !anfang[b].luecke) b++; return [a, b]; };
  const diff = () => unterschiede(ist, soll, caps);
  /** Die betroffenen Buchstaben; bei einer Lücke zu viel die auf beiden Seiten. */
  const stellen = d => d.flatMap(x => (x.art === 'getrennt' ? [x.i, x.i + 1] : [x.i]));
  const geaendert = () => ist.some((x, i) => x.gross !== anfang[i].gross || x.luecke !== anfang[i].luecke || x.zeichen !== anfang[i].zeichen);

  function zeichne() {
    const st = stuecke();
    text.innerHTML = st.map(([a, b]) => `<button class="fe-w${leuchte.some(i => i >= a && i <= b) ? ' gelb' : ''}${offen && offen[0] <= b && offen[1] >= a ? ' an' : ''}" data-a="${a}" data-b="${b}">${ist.slice(a, b + 1).map(zeig).join('')}${ist[b].zeichen}</button>`).join(' ');
    neu.disabled = !geaendert() || over;
    lupe.hidden = !offen;
    unten.hidden = !!offen;
    box.classList.toggle('offen', !!offen);
    if (!offen) return;
    const [a, b] = offen, n = b - a + 1, d = zeigen ? diff().find(x => x.i >= a && x.i <= b) : null, glanz = (was, i) => (d && d.was === was && d.i === i ? ' geo-glow-ring' : '');
    lupe.style.setProperty('--n', n);
    lupe.innerHTML = `<div class="lp-reihe">${ist.slice(a, b + 1).map((x, k) => `<button class="lp-b${glanz('gross', a + k)}${x.luecke && a + k < b ? ' luecke' : ''}" data-i="${a + k}">${zeig(x)}</button>`).join('')}<span class="lp-z">${ist[b].zeichen}</span></div>
      <div class="lp-reihe lp-fugen">${ist.slice(a, b).map((x, k) => `<button class="lp-g${x.luecke ? ' an' : ''}${glanz('luecke', a + k)}" data-g="${a + k}" aria-label="Lücke"><i></i></button>`).join('')}</div>
      <div class="lp-wahl">${['.', '?', ''].map(z => `<button class="key lp-s${ist[b].zeichen === z ? ' an' : ''}${d && d.was === 'zeichen' && soll[d.i].zeichen === z ? ' geo-glow-ring' : ''}" data-z="${z}" aria-label="${{ '.': 'Punkt', '?': 'Fragezeichen' }[z] || 'kein Zeichen'}"${z || ist[b].zeichen ? '' : ' style="visibility:hidden"'}>${z || '<s>.</s>'}</button>`).join('')}<button class="key lp-zu" aria-label="Zurück zum Text">${ICON.check}</button></div>`;
  }
  /** Lupe über dem Wort, in dem der Buchstabe i steht. */
  const oeffne = i => { offen = ganzes(i); zeichne(); };
  const schliesse = () => { offen = null; if (leuchte.length && !t.gelb) leuchte = leuchte.filter(i => stellen(diff()).includes(i)); zeichne(); };

  text.addEventListener('click', e => {
    const w = e.target.closest('.fe-w');
    if (!w || over || zu) return;
    sfx('pop');
    oeffne(Number(w.dataset.a));
  });
  lupe.addEventListener('click', e => {
    if (over || zu) return;
    const b = e.target.closest('.lp-b'), g = e.target.closest('.lp-g'), z = e.target.closest('.lp-s');
    if (e.target.closest('.lp-zu')) { sfx('tap'); schliesse(); return; }
    if (!b && !g && !z) return;
    sfx('tap');
    if (b && !caps) { const x = ist[b.dataset.i]; x.gross = !x.gross; }
    if (g) { const x = ist[g.dataset.g]; x.luecke = !x.luecke; }
    if (z) ist[offen[1]].zeichen = z.dataset.z;
    zeichne();
  });
  neu.addEventListener('click', () => { if (over || zu) return; sfx('swirl'); ist = anfang.map(x => ({ ...x })); offen = null; if (t.gelb) leuchte = erste.map(x => x.i); zeichne(); });
  // Neben die Lupe getippt: zurück zum Text
  // (isConnected: Knöpfe der Lupe werden bei jedem Tipp neu gezeichnet und gehören dann nirgends mehr hin)
  root.addEventListener('click', e => { if (offen && !over && e.target.isConnected && !e.target.closest('.lupe, .fe-w, .fe-hoer, .fe-unten')) schliesse(); });

  let run = 0;
  const lies = async () => { const my = ++run; for (const s of t.saetze) { if (my !== run || !api.alive()) return; await api.koko.talk(s); } };
  root.querySelector('.fe-hoer').addEventListener('click', () => { if (!over) lies(); });
  api.koko.asks(() => (over ? undefined : api.koko.say(P(`${t.kind.replace('-', '_')}_intro`))));

  ok.addEventListener('click', async () => {
    if (over || zu) return;
    run++;
    const d = diff();
    if (!d.length) {
      over = true;
      leuchte = [];
      zeichne();
      text.parentElement.classList.add('ok');
      const gut = tries === 0 || (tries === 1 && freierVersuch && !blind);
      (gut ? markSeen : markAgain)('fe:' + t.richtig);
      await api.correct({ target: text, say: P(erste.length || tries ? 'fe_fertig' : 'fe_frei') });
      await lies();
      if (api.alive()) await wait(500);
      api.done(gut);
      return;
    }
    tries++;
    if (!geaendert()) blind = true;   // nur auf den Haken getippt: Dann ist die erste Hilfe nicht gratis
    zu = true;
    if (tries === 1) { await breathe(api.wrong({ target: text, say: P('fe_' + d[0].art) })); zu = false; return; }
    leuchte = stellen(d);
    if (tries === 2) { zeichne(); await breathe(api.wrong({ target: text, say: P('fe_leuchtet') })); zu = false; return; }
    // Letzte Hilfe: Die Lupe geht auf, und die Stelle leuchtet. Ausführen muss es das Kind selbst.
    zeigen = true;
    zu = false;
    oeffne(d[0].i);
    api.wrong({ target: text, say: P('fe_hier') });
  });

  if (t.gelb) leuchte = erste.map(x => x.i);
  zeichne();
  // Beim Satzzeichen muss man hören, ob es eine Frage ist. Und ein zweiter Text der gleichen Art beginnt nicht stumm.
  api.ready.then(() => { if (!api.alive() || over || offen) return; if (t.kind === 'fe-zeichen') lies(); else if (t.zweit) api.koko.say(P('fe_noch')); });
}
