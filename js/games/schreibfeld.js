// Schreibfeld mit Tastatur für Wörter, Sätze und Briefe (Schreibinsel, Höhle „Ganze Sätze“).
// Der Text lässt sich überall verbessern: Ein Tipp setzt den Strich genau dorthin, auch mitten ins Wort.
import { sfx } from '../engine/audio.js';
import { ICON } from '../art/icons.js';
import { compareWords } from './schreiben.js';

export const TASTEN = [...'abcdefghijklmnopqrstuvwxyzäöü'];   // Schweizer Schreibweise: ohne Eszett-Taste
export const nurGross = () => document.documentElement.classList.contains('caps');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Alle Wörter eines Textes mit ihrer Stelle: [[Anfang, Wort], …]. Satzzeichen gehören zum Wort davor. */
const stellen = text => [...text.matchAll(/[^ ]+/g)].map(m => [m.index, m[0]]);

/**
 * vor, nach: was schon dasteht (fehlendes Wort im Satz) · leer: Taste für die Lücke · zeichen: Satzzeichen-Tasten ·
 * ok: Haken · hoeren: Lautsprecher · links: Bilder vor der Zeile
 */
export function feldHtml({ vor = '', nach = '', leer = true, zeichen = '.?', ok = true, hoeren = true, links = '', klasse = '' } = {}) {
  // Vierte Reihe, zehn Felder: Lücke · Satzzeichen · Löschen (2) · Haken (2)
  const frei = (ok ? 6 : 8) - zeichen.length;
  const taste = c => `<button class="kb-key" data-c="${c}">${c}</button>`;
  return `<div class="typing sf ${klasse}">
    <div class="sf-row">${links}${hoeren ? `<button class="listen-btn listen" aria-label="Anhören">${ICON.sound}</button>` : ''}
      <div class="sf-line panel">${vor ? `<span class="sf-fest">${vor}</span>` : ''}<span class="sf-text"></span>${nach ? `<span class="sf-fest">${nach}</span>` : ''}</div></div>
    <div class="sf-vorlage panel" hidden></div>
    <div class="kb sf-kb">${TASTEN.slice(0, 20).map(taste).join('')}${nurGross() ? '' : '<button class="kb-key kb-shift" data-c="shift" aria-label="Grossbuchstabe">⇧</button>'}${TASTEN.slice(20).map(taste).join('')}
      ${leer ? `<button class="kb-key sf-leer" style="grid-column: 1 / span ${Math.min(5, frei)}" data-c=" " aria-label="Lücke"><i></i></button>` : ''}${[...zeichen].map((c, i) => `<button class="kb-key sf-zeichen" style="grid-column: ${frei + 1 + i}" data-c="${c}">${c}</button>`).join('')}
      <button class="kb-key sf-del" aria-label="Löschen">${ICON.del}</button>${ok ? `<button class="kb-key sf-ok" aria-label="Prüfen" disabled>${ICON.check}</button>` : ''}</div>
  </div>`;
}

/**
 * Bedienung zu feldHtml. striche: so viele Wörter bekommen einen Strich · max: höchstens so viele Zeichen ·
 * onOk(text) beim Haken · onEdit() nach jeder Änderung · onVoll(), wenn nichts mehr Platz hat.
 */
export function schreibfeld(root, { max = 30, striche = 0, start = '', onOk = () => {}, onEdit = () => {}, onVoll = () => {} } = {}) {
  const box = root.querySelector('.sf'), zeile = root.querySelector('.sf-text'), kb = box.querySelector('.kb'), ok = box.querySelector('.sf-ok'), vorlage = box.querySelector('.sf-vorlage');
  let text = start, pos = start.length, shift = false, zu = false, falsch = [], schluss = false;

  function render() {
    const w = stellen(text), strich = '<i class="dk-caret"></i>', leer = `<span class="sf-w an leer">${strich}</span>`;
    const buchstaben = (a, wort, drin) => [...wort].map((c, k) => `${drin && pos === a + k ? strich : ''}<b data-p="${a + k}">${esc(c)}</b>`).join('') + (drin && pos === a + wort.length ? strich : '');
    // Steht der Strich in keinem Wort, beginnt dort ein neues.
    const frei = !w.some(([a, wort]) => pos >= a && pos <= a + wort.length);
    let out = '', gesetzt = false;
    w.forEach(([a, wort], i) => {
      if (frei && !gesetzt && a > pos) { out += leer; gesetzt = true; }
      const drin = !frei && !gesetzt && pos <= a + wort.length;
      if (drin) gesetzt = true;
      out += `<span class="sf-w${falsch.includes(i) ? ' falsch' : ''}${drin ? ' an' : ''}" data-i="${i}">${buchstaben(a, wort, drin)}</span>`;
    });
    if (frei && !gesetzt) out += leer;
    if (schluss) out += '<span class="sf-w falsch ende"></span>';   // hier fehlt das Satzzeichen
    for (let i = w.length + (frei ? 1 : 0); i < striche; i++) out += '<span class="sf-w leer"></span>';
    zeile.innerHTML = out;
    zeile.classList.toggle('striche', striche > 0);
    if (ok) ok.disabled = !text.trim();
    kb.classList.toggle('shift', shift);
  }
  function tippe(c) {
    if (c === ' ' && (!pos || text[pos - 1] === ' ')) return;
    if (text.length >= max) return onVoll();
    // Ein Satzzeichen gehört direkt ans Wort: Eine Lücke davor verschwindet.
    if (/[.?!]/.test(c) && text[pos - 1] === ' ') { text = text.slice(0, pos - 1) + text.slice(pos); pos--; }
    text = text.slice(0, pos) + c + text.slice(pos);
    pos++;
  }
  const geaendert = () => { falsch = []; schluss = false; render(); onEdit(text); };
  kb.addEventListener('click', e => {
    const k = e.target.closest('.kb-key');
    if (!k || zu || k.disabled) return;
    if (k === ok) { onOk(text.replace(/ +/g, ' ').trim()); return; }
    sfx('tap');
    if (k.classList.contains('sf-del')) {
      if (pos) { text = text.slice(0, pos - 1) + text.slice(pos); pos--; }
      return geaendert();
    }
    if (k.dataset.c === 'shift') { shift = !shift; return render(); }
    tippe(shift ? k.dataset.c.toUpperCase() : k.dataset.c);
    shift = false;
    geaendert();
  });
  // Der nächste Buchstabe zum Finger: links davon getippt steht der Strich davor, rechts davon dahinter.
  root.querySelector('.sf-line').addEventListener('click', e => {
    if (zu) return;
    let best = null;
    zeile.querySelectorAll('b[data-p]').forEach(el => {
      const q = el.getBoundingClientRect(), mitte = q.left + q.width / 2, d = Math.abs(e.clientX - mitte) + Math.max(0, q.top - e.clientY, e.clientY - q.bottom) * 6;
      if (!best || d < best.d) best = { d, p: Number(el.dataset.p) + (e.clientX > mitte ? 1 : 0) };
    });
    sfx('tap');
    pos = best ? best.p : text.length;
    render();
  });
  render();
  return {
    text: () => text.replace(/ +/g, ' ').trim(),
    setze(t) { text = t; pos = t.length; geaendert(); },
    sperre(v) { zu = v; box.classList.toggle('zu', v); },
    /** Diese Wörter leuchten gelb, bis das Kind etwas ändert; der Strich steht gleich im ersten davon. */
    markiere(liste) {
      const w = stellen(text);
      if (w[liste[0]]) pos = w[liste[0]][0] + w[liste[0]][1].replace(/[.?!]+$/, '').length;
      falsch = liste;
      render();
    },
    /** Am Schluss des Satzes leuchtet ein leerer Platz: Dort fehlt das Zeichen. */
    markiereSchluss() { text = text.trimEnd(); pos = text.length; schluss = true; render(); },
    /** Der richtige Text als Vorlage über der Zeile (html: was gelb ist, steht in <b>). */
    zeig(html) { vorlage.innerHTML = html; vorlage.hidden = false; box.classList.add('mit-vorlage'); },
    gut() { zu = true; root.querySelector('.sf-line').classList.add('ok'); },
    zeile: root.querySelector('.sf-line'),
  };
}

const klein = s => s.toLowerCase();
/**
 * Was stimmt am geschriebenen Satz nicht? null = alles richtig, sonst { art, i, soll }.
 * art: luecke, getrennt, wort, fehlt, mehr, anfang, nomen, klein, schluss, zeichen · i: das betroffene Wort · soll: das richtige Wort
 */
export function pruefeSatz(getippt, satz, grossEgal = false) {
  const teile = t => { const m = t.trim().replace(/\s+([.?!])/g, '$1').match(/^(.*?)([.?!]?)$/); return [m[1].trim().split(/ +/).filter(Boolean), m[2]]; };
  const [a, za] = teile(getippt), [b, zb] = teile(satz);
  const gleich = klein(a.join('')) === klein(b.join(''));
  if (a.length !== b.length) {
    const i = Math.max(0, a.findIndex((w, k) => klein(w) !== klein(b[k] || '')));
    if (gleich) return { art: a.length < b.length ? 'luecke' : 'getrennt', i, soll: b[i] };
    // Ein Wort ist falsch geschrieben UND zwei kleben zusammen: zuerst die Lücke.
    const wie = (x, y) => compareWords(klein(x), klein(y)).dist, klebt = a[i] && b[i + 1] && wie(a[i], b[i] + b[i + 1]) < Math.min(wie(a[i], b[i]), wie(a[i], b[i + 1]));
    if (a.length < b.length) return { art: klebt ? 'luecke' : 'fehlt', i, soll: b[i] };
    return { art: 'mehr', i, soll: b[i] || '' };
  }
  let i = a.findIndex((w, k) => klein(w) !== klein(b[k]));
  if (i >= 0) return { art: 'wort', i, soll: b[i] };
  if (!grossEgal) {
    i = a.findIndex((w, k) => w !== b[k]);
    if (i >= 0) return { art: b[i][0] !== klein(b[i][0]) && a[i][0] === klein(a[i][0]) ? (i ? 'nomen' : 'anfang') : 'klein', i, soll: b[i] };
  }
  if (za !== zb) return { art: za ? 'zeichen' : 'schluss', i: b.length - 1, soll: b[b.length - 1] };
  return null;
}
