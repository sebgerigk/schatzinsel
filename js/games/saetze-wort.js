// Schreibinsel: Stern und Schnecke (St, Sp, Sch) und Zwei Wörter, ein Wort (zusammengesetzte Nomen).
//   st-anfang, st-mitte, st-lang – Karte mit drei Bildern; gelöst, wenn alle drei Lücken stimmen
//   zw-paar  – zwei Wörter in die richtige Reihenfolge: Bootshaus oder Hausboot? · zw-wahl: zwei aus fünf, dann der, die, das
//   st-tippen, zw-schreiben – das ganze Wort selbst schreiben
import { shuffle, pick, wait, shake } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, speak } from '../engine/audio.js';
import { markSeen, markAgain, leastSeenFirst } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { picture } from '../art/pictures.js';
import { breathe } from './geo-ui.js';
import { compareWords } from './schreiben.js';
import { feldHtml, schreibfeld, nurGross } from './schreibfeld.js';

export const WORT_INTRO = {
  'st-anfang': 'st_intro', 'st-mitte': 'st_mitte_intro', 'st-lang': 'st_lang_intro', 'st-tippen': 'st_tippen_intro',
  'zw-paar': 'zw_paar_intro', 'zw-wahl': 'zw_wahl_intro', 'zw-schreiben': 'zw_schreiben_intro',
};
const texte = () => content.schreibtexte;
const bildVon = wort => content.words.find(w => w.w === wort).pic;
const merken = (key, ok) => (ok ? markSeen(key) : markAgain(key));
const nimm = (liste, n, key) => leastSeenFirst(liste, key).slice(0, n);

export const wortLabel = t => (t.woerter ? t.woerter.map(w => w.w).join(', ') : t.soll);

/* ---------- Stern und Schnecke ---------- */

const WAHL = { anfang: ['Sch', 'St', 'Sp', 'S'], mitte: ['sch', 'st', 's', 'ch'], lang: ['sch', 'st', 'sp', 's'] };

export function makeStsp() {
  const t = texte(), gebraucht = new Set();
  /** Drei Wörter mit mindestens zwei verschiedenen Antworten – aber nicht immer genau eines von jeder Sorte. */
  const karte = art => {
    let frisch = t[art].filter(w => !gebraucht.has(w[1]));
    if (new Set(frisch.map(w => w[2])).size < 2 || frisch.length < 3) frisch = t[art];
    const pool = leastSeenFirst(frisch, w => 'st:' + w[0]);
    let drei;
    do drei = [pool[0], ...shuffle(pool.slice(1, 8)).slice(0, 2)]; while (new Set(drei.map(w => w[2])).size < 2);
    drei.forEach(w => gebraucht.add(w[1]));   // gemerkt am Bild: Nach dem Stuhl soll nicht gleich der Gartenstuhl kommen
    return { kind: 'st-' + art, art, woerter: shuffle(drei).map(([w, pic, g]) => ({ w, pic, g, at: art === 'lang' ? w.lastIndexOf(g) : w.indexOf(g) })) };
  };
  return [karte('anfang'), karte('anfang'), karte('anfang'), karte('mitte'), karte('mitte'), karte('lang'),
    ...nimm(t.tippen, 2, w => 'sw:' + w[0]).map(([soll, pic]) => ({ kind: 'st-tippen', soll, bilder: [[pic, '']] }))];
}

export function mountStsp(root, t, api) {
  const n = t.woerter.length;
  /** Kokos Hinweis zum ersten falschen Wort: Bei Schiff und Fisch hilft „nur ein s“ nicht, es führt in die Irre. */
  const hinweis = g => P(/sch/i.test(g) ? (tries === 1 ? 'st_regel_sch' : 'st_wie_schaf') : tries > 1 ? 'st_wie_stern' : t.art === 'mitte' ? 'st_regel_mitte' : 'st_regel');
  root.innerHTML = `<div class="read st">
    <div class="st-reihe ${t.art}">${t.woerter.map((w, i) => `<button class="panel st-karte" data-i="${i}">${picture(w.pic)}<span class="st-wort">${w.w.slice(0, w.at)}<span class="st-luecke">\u00a0</span>${w.w.slice(w.at + w.g.length)}</span></button>`).join('')}</div>
    <div class="st-unten"><div class="choices">${WAHL[t.art].map(o => `<button class="choice panel choice-word" data-o="${o}">${o}</button>`).join('')}</div>
      <button class="key key-ok blass" aria-label="Prüfen">${ICON.check}</button></div>
  </div>`;
  const karten = [...root.querySelectorAll('.st-karte')], ok = root.querySelector('.key-ok'), knoepfe = [...root.querySelectorAll('.choice')];
  const gewaehlt = Array(n).fill(null), fest = Array(n).fill(false);
  let an = 0, tries = 0, zu = false, angefangen = false;
  const sag = () => (zu ? undefined : speak(t.woerter[an].w));

  function zeige() {
    karten.forEach((k, i) => {
      k.classList.toggle('an', i === an && !zu);
      k.querySelector('.st-luecke').textContent = gewaehlt[i] || '\u00a0';
      k.classList.toggle('voll', !!gewaehlt[i]);
    });
    // Nach dem zweiten Fehler bleiben zu jedem Bild zwei Antworten.
    const g = t.woerter[an].g;
    knoepfe.forEach(b => { b.disabled = tries >= 2 && b.dataset.o !== g && b.dataset.o !== t.woerter[an].rest; });
    ok.classList.toggle('blass', gewaehlt.some(x => !x));
    ok.classList.toggle('pulse-btn', gewaehlt.every(Boolean) && !zu);
  }
  const aktiv = (i, laut = true) => { an = i; zeige(); if (laut) sag(); };
  api.ready.then(() => { if (api.alive() && !angefangen) sag(); });
  // Koko antippen: die Anleitung noch einmal, dann das Wort
  api.koko.asks(async () => { if (zu) return; const i = an; await api.koko.say(P(WORT_INTRO[t.kind])); if (api.alive() && i === an) sag(); });
  root.querySelector('.st-reihe').addEventListener('click', e => {
    const k = e.target.closest('.st-karte');
    if (!k || zu) return;
    angefangen = true;
    if (fest[k.dataset.i]) { speak(t.woerter[k.dataset.i].w); return; }
    aktiv(Number(k.dataset.i));
  });
  root.querySelector('.choices').addEventListener('click', e => {
    const b = e.target.closest('.choice');
    if (!b || zu || b.disabled) return;
    angefangen = true;
    sfx('pop');
    gewaehlt[an] = b.dataset.o;
    const naechste = gewaehlt.findIndex(x => !x);
    if (naechste >= 0) aktiv(naechste); else zeige();
  });
  ok.addEventListener('click', async () => {
    if (zu) return;
    const offen = gewaehlt.findIndex(x => !x);
    if (offen >= 0) { angefangen = true; sfx('tap'); shake(karten[offen]); aktiv(offen); return; }   // zuerst alle drei Bilder füllen
    const falsch = t.woerter.map((w, i) => i).filter(i => gewaehlt[i] !== t.woerter[i].g);
    t.woerter.forEach((w, i) => { if (!falsch.includes(i)) { fest[i] = true; karten[i].classList.add('ok'); } });
    if (!falsch.length) {
      zu = true;
      zeige();
      t.woerter.forEach(w => merken('st:' + w.w, tries === 0));
      await api.correct({ target: root.querySelector('.st-reihe') });
      api.done(tries === 0);
      return;
    }
    tries++;
    falsch.forEach(i => { shake(karten[i]); t.woerter[i].rest = gewaehlt[i]; });
    if (tries >= 3) {
      zu = true;
      sfx('wrong');
      falsch.forEach(i => { gewaehlt[i] = t.woerter[i].g; karten[i].classList.add('ok'); });
      zeige();
      t.woerter.forEach(w => markAgain('st:' + w.w));
      await Promise.all([api.koko.say(P('solution')), wait(3000)]);
      api.done(false);
      return;
    }
    falsch.forEach(i => { gewaehlt[i] = null; });
    aktiv(falsch[0], false);
    await breathe(api.wrong({ target: karten[falsch[0]], say: hinweis(t.woerter[falsch[0]].g) }));
  });
  zeige();
}

/* ---------- Zwei Wörter, ein Wort ---------- */

const ziel = ([a, b, soll, art, tipp]) => ({ a, b, soll, art, tipp, mitArtikel: `${art} ${soll}` });
/** „Ist es ein Boot oder ein Haus?“ – nach dem ABC geordnet, damit die Reihenfolge nichts verrät. */
const istEs = (a, b) => `Ist es ${[a, b].sort((x, y) => x.localeCompare(y, 'de')).map(w => texte().ein[w]).join(' oder ')}?`;

export function makeZwei() {
  const t = texte(), key = w => 'zw:' + w[2];
  const paare = nimm(t.paare, 3, p => 'zp:' + p[0][2]).map(p => ({ kind: 'zw-paar', gruppe: 'zp:' + p[0][2], ...ziel(pick(p.slice(0, 2))), daneben: [p[2]] }));
  const wahl = nimm(t.wahl, 2, key).map(w => ({ kind: 'zw-wahl', ...ziel(w), daneben: w[5] }));
  const alle = [...t.paare.flatMap(p => p.slice(0, 2)), ...t.wahl], schon = new Set([...paare, ...wahl].map(x => x.soll));
  const schreib = ['leicht', 'mittel', 'schwer'].map((st, i) => {
    const soll = leastSeenFirst(t.schreiben[st].filter(w => !schon.has(w)), w => 'zs:' + w)[0], x = ziel(alle.find(w => w[2] === soll));
    return { kind: 'zw-schreiben', ...x, bilder: [[bildVon(x.a), i ? '' : x.a], [bildVon(x.b), i ? '' : x.b]] };   // beim ersten stehen die Wörter noch da
  });
  return [...paare, ...wahl, ...schreib].map(x => ({ ...x, frage: istEs(x.a, x.b), karten: shuffle([x.a, x.b, ...(x.daneben || [])]) }));
}

export function mountZwei(root, t, api) {
  const karte = w => `${picture(bildVon(w))}<span${w.length > 7 ? ' class="eng"' : ''}>${w}</span>`, mitArtikel = t.kind === 'zw-wahl';
  root.innerHTML = `<div class="read zw">
    <div class="panel zw-platz"><button class="zw-fach" data-f="0"></button><button class="zw-fach" data-f="1"></button><b class="zw-wort"></b></div>
    <div class="choices zw-karten">${t.karten.map(w => `<button class="choice panel zw-karte" data-w="${w}">${karte(w)}</button>`).join('')}</div>
    <div class="choices zw-artikel" hidden>${['der', 'die', 'das'].map(a => `<button class="choice panel choice-word" data-a="${a}">${a}</button>`).join('')}</div>
  </div>`;
  const faecher = [...root.querySelectorAll('.zw-fach')], wahl = root.querySelector('.zw-karten'), artikel = root.querySelector('.zw-artikel'), wortEl = root.querySelector('.zw-wort');
  const gelegt = [null, null];
  let fehler = 0, zu = false, schritt = 1, hintenFest = false;
  const sag = () => (schritt === 3 ? undefined : api.koko.say(schritt === 1 ? t.tipp : P('zw_artikel')));
  api.ready.then(() => { if (api.alive() && schritt === 1 && !gelegt[0]) sag(); });
  api.koko.asks(sag);

  function zeige() {
    faecher.forEach((f, i) => {
      f.innerHTML = gelegt[i] ? karte(gelegt[i]) : '';
      f.classList.toggle('voll', !!gelegt[i]);
      f.classList.toggle('an', schritt === 1 && gelegt.findIndex(x => !x) === i);
      f.classList.toggle('fest', i === 1 && hintenFest);
    });
    wahl.querySelectorAll('.zw-karte').forEach(k => { k.disabled = gelegt.includes(k.dataset.w); });
  }
  async function fertig(ok) {
    schritt = 3;
    merken('zw:' + t.soll, ok);
    if (t.gruppe) merken(t.gruppe, ok);
    await api.correct({ target: root.querySelector('.zw-platz'), say: t.mitArtikel });
    api.done(ok);
  }
  /** Die zwei Bilder rücken zusammen, darunter steht das neue Wort. */
  function zusammen() {
    root.querySelector('.zw-platz').classList.add('eins');
    wortEl.textContent = t.soll;
  }
  async function pruefe() {
    zu = true;
    await wait(450);
    if (!api.alive()) return;
    if (gelegt[0] === t.a && gelegt[1] === t.b) {
      sfx('pop');
      zusammen();
      if (!mitArtikel) return fertig(fehler === 0);
      schritt = 2;
      zu = false;
      wahl.hidden = true;
      artikel.hidden = false;
      zeige();
      api.koko.say(P('zw_artikel'));
      return;
    }
    fehler++;
    if (fehler >= 3) {
      sfx('wrong');
      gelegt[0] = t.a; gelegt[1] = t.b;
      zeige();
      zusammen();
      schritt = 3;
      merken('zw:' + t.soll, false);
      await Promise.all([api.koko.say(P('solution')), wait(2600)]);
      if (api.alive()) await api.koko.talk(t.mitArtikel);
      api.done(false);
      return;
    }
    const said = api.wrong({ target: root.querySelector('.zw-platz'), say: fehler === 1 ? t.frage : P('zw_vorne') });
    gelegt[0] = gelegt[1] = null;
    if (fehler === 2) { gelegt[1] = t.b; hintenFest = true; }   // das hintere Wort rückt an seinen Platz
    zeige();
    await breathe(said);
    zu = false;
  }
  wahl.addEventListener('click', e => {
    const k = e.target.closest('.zw-karte');
    if (!k || zu || k.disabled || schritt !== 1) return;
    sfx('tap');
    gelegt[gelegt.findIndex(x => !x)] = k.dataset.w;
    zeige();
    if (gelegt[0] && gelegt[1]) pruefe();
  });
  // Ein gelegtes Bild antippen nimmt es zurück.
  faecher.forEach((f, i) => f.addEventListener('click', () => {
    if (zu || schritt !== 1 || !gelegt[i] || (i === 1 && hintenFest)) return;
    sfx('tap');
    gelegt[i] = null;
    zeige();
  }));
  artikel.addEventListener('click', async e => {
    const b = e.target.closest('.choice');
    if (!b || zu || schritt !== 2 || b.classList.contains('no')) return;
    if (b.dataset.a === t.art) {
      b.classList.add('ok');
      wortEl.textContent = t.mitArtikel;
      return fertig(fehler === 0);
    }
    fehler++;
    b.classList.add('no');
    faecher[1].classList.add('an');
    zu = true;
    await breathe(api.wrong({ target: b, say: P('zw_artikel_hinten') }));
    zu = false;
  });
  zeige();
}

/* ---------- Ein Wort selbst schreiben ---------- */

/** Was ist am zusammengesetzten Wort schiefgegangen? Koko nennt genau das. */
function tippZuWort(t, text, caps) {
  const k = s => s.toLowerCase();
  if (!t.a) return !caps && k(text) === k(t.soll) ? 'diktat_gross' : /sch[tp]/i.test(text) ? 'st_regel' : null;
  if (k(text.replace(/ /g, '')) === k(t.soll) && text.includes(' ')) return 'zw_luecke';
  if (!caps && k(text) === k(t.soll)) return text[0] === k(text[0]) ? 'diktat_gross' : 'zw_klein';
  const fuge = k(t.soll).slice(t.a.length, -t.b.length);
  if (fuge && k(text.replace(/ /g, '')) === k(t.a + t.b)) return fuge === 'n' ? 'zw_mit_n' : fuge === 's' ? 'zw_mit_s' : null;
  return null;
}

export function mountWort(root, t, api) {
  const caps = nurGross(), gleich = s => (caps ? s.toLowerCase() : s), paar = t.bilder.length > 1;
  root.innerHTML = feldHtml({ leer: paar, zeichen: '', klasse: 'wort', links: t.bilder.map(([pic, name]) => `<div class="panel wb">${picture(pic)}${name ? `<span>${name}</span>` : ''}</div>`).join('') });
  let tries = 0, over = false;
  const sag = () => (over ? undefined : speak(t.soll)), key = (paar ? 'zs:' : 'sw:') + t.soll;
  api.ready.then(() => { if (api.alive()) sag(); });
  root.querySelector('.listen').addEventListener('click', sag);
  api.koko.asks(sag);
  const feld = schreibfeld(root, { max: 20, async onOk(text) {
    if (over) return;
    const { dist, ops } = compareWords(gleich(text), gleich(t.soll));
    if (!dist) {
      over = true;
      feld.gut();
      merken(key, tries === 0);
      await api.correct({ target: feld.zeile, say: t.soll });
      api.done(tries === 0);
      return;
    }
    tries++;
    const tipp = tippZuWort(t, text, caps);
    if (tries === 1 && tipp) { await api.wrong({ target: feld.zeile, say: P(tipp) }); if (api.alive() && !over && tries === 1) sag(); return; }
    if (tries >= 5) {
      over = true;
      sfx('wrong');
      feld.setze(t.soll);
      feld.gut();
      markAgain(key);
      await Promise.all([api.koko.say(P('solution')), wait(2000)]);
      api.done(false);
      return;
    }
    // Vergleich wie im Diktat: Was anders ist, ist gelb.
    feld.zeig(ops.filter(o => o.op !== 'ins').map(o => (o.op === 'same' ? o.b : `<b>${o.b}</b>`)).join(''));
    await api.wrong({ target: feld.zeile, say: P('diktat_vergleich') });
    if (api.alive() && !over) api.koko.say(P('diktat_abschreiben'));
  } });
}
