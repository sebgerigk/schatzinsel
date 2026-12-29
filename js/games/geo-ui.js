// Gemeinsame Bausteine der Balloninsel-Stationen (js/games/geo.js und geo-wege.js).
import { P } from '../engine/content.js';
import { sfx } from '../engine/audio.js';
import { pick, wait } from '../engine/util.js';
import { ICON } from '../art/icons.js';

export const one = v => (Array.isArray(v) ? pick(v) : v);

/**
 * Auswahl mit Hilfe in Stufen. Alles in box mit [data-k] (bzw. keyAttr) ist eine Antwort.
 * name(k): was Koko nach einem Fehltipp sagt · hint: { say, show } beim 2. Fehltipp · onRight: vor dem Lob (darf dauern, z. B. ein Flug).
 * ignore(el): Tipp, der nichts zählt (Koko sagt höchstens etwas dazu).
 * Ein Fehltipp ist frei; beim dritten zeigt Koko die Lösung.
 */
export function choices(box, api, { right, keyAttr = 'k', name, hint, correctSay, onRight, ignore }) {
  let tries = 0, locked = false;
  box.addEventListener('click', async e => {
    if (locked) return;
    if (ignore && ignore(e.target)) return;
    const btn = e.target.closest(`[data-${keyAttr}]`);
    if (!btn || btn.disabled || btn.classList.contains('no')) return;
    const k = btn.dataset[keyAttr];
    if (k === String(right)) {
      locked = true;
      btn.classList.add('ok');
      if (onRight) await onRight(btn);
      await api.correct({ target: btn, say: correctSay });
      api.done(tries <= 1);
      return;
    }
    tries++;
    btn.classList.add('no');
    if ('disabled' in btn) btn.disabled = true;
    if (tries === 1) { api.wrong({ target: btn, say: name(k) }); return; }
    if (tries === 2) { api.wrong({ target: btn, say: hint.say }); hint.show(); return; }
    locked = true;
    sfx('wrong');
    const sol = box.querySelector(`[data-${keyAttr}="${right}"]`);
    if (sol) { sol.classList.add('ok'); if (onRight) await onRight(sol); }
    await Promise.all([api.koko.say(P('solution')), wait(2000)]);
    api.done(false);
  });
}

export const hoerBtn = () => `<button class="listen-btn geo-hoer" aria-label="Nochmal hören">${ICON.sound}</button>`;

/** Den Auftrag der Aufgabe sagen, sobald die Anleitung fertig ist; der Lautsprecher wiederholt ihn. */
export function ask(root, api, text) {
  api.ready.then(() => { if (api.alive()) api.koko.say(text); });
  const btn = root.querySelector('.geo-hoer');
  if (btn) btn.addEventListener('click', () => api.koko.say(text));
}
