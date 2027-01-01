// Schreibfeld mit Tastatur für Wörter, Sätze und Briefe (Schreibinsel, Höhle „Ganze Sätze“).
// Der Text lässt sich überall verbessern: Ein Tipp auf ein Wort setzt den Strich ans Ende dieses Wortes.
import { sfx } from '../engine/audio.js';
import { ICON } from '../art/icons.js';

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
 * onOk(text) beim Haken · onEdit() nach jeder Änderung.
 */
export function schreibfeld(root, { max = 30, striche = 0, start = '', onOk = () => {}, onEdit = () => {} } = {}) {
  const box = root.querySelector('.sf'), zeile = root.querySelector('.sf-text'), kb = box.querySelector('.kb'), ok = box.querySelector('.sf-ok'), vorlage = box.querySelector('.sf-vorlage');
  let text = start, pos = start.length, shift = false, zu = false, falsch = [];

  function render() {
    const w = stellen(text), strich = '<i class="dk-caret"></i>';
    let out = '', gesetzt = false;
    w.forEach(([a, wort], i) => {
      const drin = !gesetzt && pos >= a && pos <= a + wort.length;
      if (drin) gesetzt = true;
      out += `<span class="sf-w${falsch.includes(i) ? ' falsch' : ''}${drin ? ' an' : ''}" data-i="${i}">${drin ? esc(wort.slice(0, pos - a)) + strich + esc(wort.slice(pos - a)) : esc(wort)}</span>`;
    });
    // Der Strich steht nach einer Lücke: Dort beginnt das nächste Wort.
    if (!gesetzt) { out += `<span class="sf-w an leer">${strich}</span>`; }
    for (let i = w.length + (gesetzt ? 0 : 1); i < striche; i++) out += '<span class="sf-w leer"></span>';
    zeile.innerHTML = out;
    zeile.classList.toggle('striche', striche > 0);
    if (ok) ok.disabled = !text.trim();
    kb.classList.toggle('shift', shift);
  }
  function tippe(c) {
    if (c === ' ') {
      if (!pos || text[pos - 1] === ' ') return;
      if (text[pos] === ' ') { pos++; return; }
    }
    if (text.length >= max) return;
    // Ein Satzzeichen gehört direkt ans Wort: Eine Lücke davor verschwindet.
    if (/[.?!]/.test(c) && text[pos - 1] === ' ') { text = text.slice(0, pos - 1) + text.slice(pos); pos--; }
    text = text.slice(0, pos) + c + text.slice(pos);
    pos++;
  }
  const geaendert = () => { falsch = []; render(); onEdit(text); };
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
  zeile.addEventListener('click', e => {
    const el = e.target.closest('.sf-w');
    if (!el || zu) return;
    const s = stellen(text)[Number(el.dataset.i)];
    if (!s) { pos = text.length; return render(); }
    // Ans Ende des Wortes, aber vor das Satzzeichen; ein zweiter Tipp springt dahinter.
    const vorZeichen = s[0] + s[1].replace(/[.?!]+$/, '').length, ende = s[0] + s[1].length;
    pos = pos === vorZeichen ? ende : vorZeichen;
    sfx('tap');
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
    if (a.length < b.length) return { art: a[i] && b[i + 1] && a[i].length > b[i].length + 1 ? 'luecke' : 'fehlt', i, soll: b[i] };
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
