// Gemeinsame Bausteine der Balloninsel-Stationen (js/games/geo.js, geo-wege.js, geo-berge.js, geo-wo.js).
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { pick, wait, shake } from '../engine/util.js';
import { ICON } from '../art/icons.js';

export const one = v => (Array.isArray(v) ? pick(v) : v);

export const hoerBtn = () => `<button class="listen-btn geo-hoer" aria-label="Nochmal hören">${ICON.sound}</button>`;

/**
 * Kokos Frage zu einer Aufgabe. Sie kommt, sobald die Anleitung fertig ist – ausser das Kind hat schon richtig
 * getippt (q.over), sonst würde sie das Lob abwürgen. Lautsprecher, Koko und Sprechblase wiederholen immer die Frage.
 * text: der Satz · say: stattdessen eine eigene Ansage · spoken: die Anleitung war schon die Frage ·
 * ready: worauf die Frage wartet (z. B. eine Vorführung).
 * Zurück kommt q: open – die Frage ist gestellt, ab jetzt zählen Fehltipps · over – die Aufgabe ist entschieden.
 */
export function question(root, api, text, { say = () => api.koko.say(text), spoken = false, ready = api.ready } = {}) {
  let asked = spoken;
  const q = { open: false, over: false, say() { if (q.over) return undefined; asked = q.open = true; return say(); } };
  ready.then(() => { q.open = true; if (!asked && !q.over && api.alive()) q.say(); });
  api.koko.asks(q.say);
  const btn = root.querySelector('.geo-hoer');
  if (btn) btn.addEventListener('click', q.say);
  return q;
}

/** Nach einem Fehler gelten Tipps erst wieder, wenn Koko fertig gesprochen hat – höchstens zwei Sekunden. */
export const breathe = said => Promise.race([said, wait(2000)]);
/** Bevor Koko weiterspricht: den letzten Satz ganz ausreden lassen. */
export const finished = said => Promise.race([said, wait(5000)]);

/** Richtig: grün und mit Häkchen, nie nur mit Farbe. Knöpfe bekommen ihr Häkchen aus dem CSS, Zeichnungen ein gezeichnetes. */
export function markOk(el) {
  el.classList.remove('geo-hint', 'geo-glow');
  el.classList.add('ok');
  const svg = el.ownerSVGElement;
  if (!svg) return;
  const r = el.getBoundingClientRect(), m = svg.getScreenCTM();
  if (!m) return;
  // data-m: Stelle fürs Häkchen (sonst die Mitte des Elements)
  const at = el.dataset.m ? el.dataset.m.split(' ').map(Number)
    : (p => [p.x, p.y])(new DOMPoint(r.left + r.width / 2, r.top + r.height / 2).matrixTransform(m.inverse()));
  const s = svg.viewBox.baseVal.width / 800;
  svg.insertAdjacentHTML('beforeend', `<g class="geo-haken" transform="translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) scale(${s.toFixed(2)})"><g>
    <circle r="27" fill="#3fb563" stroke="#fff" stroke-width="5"/><path d="M-12 1 L-3 10 L13 -9" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g></g>`);
}

/**
 * Auswahl mit Hilfe in Stufen. Alles in box mit [data-k] (bzw. keyAttr) ist eine Antwort.
 * name(k): was Koko nach einem Fehltipp sagt · hint: { say, show } beim 2. Fehltipp · onRight: vor dem Lob (darf dauern,
 * z. B. ein Flug; ein zurückgegebenes Element bekommt die Sternchen).
 * ignore(el): Tipp, der nichts zählt (Koko sagt höchstens etwas dazu).
 * wiederholen: Nach dem Hinweis stellt Koko die Frage noch einmal (wo man genau zuhören muss).
 * Der erste Tipp zählt, wie auf den anderen Inseln. Beim dritten Fehltipp zeigt Koko die Lösung.
 */
export function choices(box, api, q, { right, keyAttr = 'k', name, hint, correctSay, onRight, ignore, wiederholen = false }) {
  let tries = 0, busy = false, zug = 0;
  box.addEventListener('click', async e => {
    if (q.over || busy) return;
    if (ignore && ignore(e.target)) return;
    const btn = e.target.closest(`[data-${keyAttr}]`);
    if (!btn || btn.classList.contains('no')) return;
    const k = btn.dataset[keyAttr], z = ++zug;
    if (k === String(right)) {
      q.over = true;
      markOk(btn);
      const shown = onRight && await onRight(btn);
      await api.correct({ target: shown || btn, say: correctSay });
      api.done(tries === 0);
      return;
    }
    // Koko erklärt noch: Der Tipp zählt nicht, und Koko spricht zu Ende.
    if (!q.open) { sfx('tap'); shake(btn); return; }
    tries++;
    btn.classList.add('no');
    if (tries < 3) {
      const said = api.wrong({ target: btn, say: tries === 1 ? name(k) : hint.say });
      if (tries === 2) hint.show();
      busy = true;
      if (wiederholen) said.then(() => { if (z === zug && !q.over && api.alive()) q.say(); });
      await breathe(said);
      busy = false;
      return;
    }
    q.over = true;
    sfx('wrong');
    const sol = box.querySelector(`[data-${keyAttr}="${right}"]`);
    if (sol) { markOk(sol); if (onRight) await onRight(sol); }
    await Promise.all([api.koko.say(P('solution')), wait(3200)]);   // Zeit, die Lösung anzuschauen
    api.done(false);
  });
}

/**
 * Etwas aus einer Ablage auf die Karte ziehen (Tiere, Möbel). Antippen ruft tap(el, Ereignis), Loslassen drop(el, Ziel unter dem Finger, Ereignis).
 * ghost(el): das Bild, das am Finger hängt · can(el): darf es jetzt bewegt werden? · stop(el): Ziehen zu Ende oder abgebrochen.
 * Es zählt nur der erste Finger: Eine aufliegende Hand soll nichts durcheinanderbringen.
 */
export function draggable(tray, selector, { ghost, can = () => true, lift = () => {}, tap = () => {}, drop, stop = () => {} }) {
  let drag = null;
  const mine = e => drag && e.pointerId === drag.id;
  // Verschwindet die Ablage mitten im Ziehen (Zurück-Knopf mit einem zweiten Finger), meldet der Browser das Ende nur am Dokument.
  const lost = e => { if (mine(e) && !tray.isConnected) end(); };
  const end = () => {
    if (!drag) return;
    if (drag.ghost) { drag.ghost.remove(); stop(drag.el); }
    drag = null;
    document.removeEventListener('lostpointercapture', lost);
  };
  tray.addEventListener('pointerdown', e => {
    if (drag) {
      if (!e.isPrimary) return;
      end();   // ein neuer erster Finger: Das alte Loslassen ist verloren gegangen
    }
    const el = e.target.closest(selector);
    if (!el || !can(el)) return;
    drag = { id: e.pointerId, el, x: e.clientX, y: e.clientY, ghost: null };
    document.addEventListener('lostpointercapture', lost);
    try { tray.setPointerCapture(e.pointerId); } catch { /* künstliche Ereignisse */ }
  });
  tray.addEventListener('pointermove', e => {
    if (!mine(e)) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 18) {
      lift(drag.el);
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'geo-ghost';
      drag.ghost.innerHTML = ghost(drag.el);
      document.body.appendChild(drag.ghost);
    }
    if (drag.ghost) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; }
  });
  tray.addEventListener('pointerup', e => {
    if (!mine(e)) return;
    const { el, ghost: g } = drag;
    end();
    if (!g) return tap(el, e);
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (under) drop(el, under, e);
  });
  tray.addEventListener('pointercancel', e => { if (mine(e)) end(); });
}
