// Schreibinsel – Dein Brief: frei schreiben. Nichts ist falsch, und nichts wird markiert.
// Ablauf: Empfänger wählen → schreiben → die Muschel liest vor → ab in die Flasche und ins Meer.
// Die Muschel spricht mit der Stimme des Geräts (für freie Texte gibt es keine fertigen Clips). Die Briefe bleiben auf diesem
// Gerät im Flaschenregal; in der Sicherung der Eltern sind sie nicht enthalten.
import { shuffle, wait } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, stopSpeech, vorlesen } from '../engine/audio.js';
import { briefe, saveBrief, removeBrief, MAX_BRIEFE, settings } from '../engine/storage.js';
import { ICON } from '../art/icons.js';
import { picture } from '../art/pictures.js';
import { dingSvg } from '../art/strand.js';
import { feldHtml, schreibfeld } from './schreibfeld.js';

const MAX = 100, WOERTER = 3, BUCHSTABEN = 8;
const BIRNE = '<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#3b2a20" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M50 8 V2 M16 22 L10 16 M84 22 L90 16 M6 52 H0 M94 52 H100" fill="none"/><path d="M36 68 Q20 56 20 40 Q20 14 50 14 Q80 14 80 40 Q80 56 64 68Z" fill="#ffe066"/><path d="M40 48 L46 58 L54 46 L60 58" fill="none" stroke-width="3"/><rect x="36" y="68" width="28" height="20" rx="5" fill="#aab3bf"/><path d="M38 78 H62" stroke-width="3"/></g></svg>';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function mountBrief(root, t, api) {
  const texte = content.schreibtexte.brief;
  let an = null, feld = null, gehoert = false, over = false, idee = 0, tipp = false;
  const box = document.createElement('div');
  box.className = 'brief';
  root.appendChild(box);
  /** Vorlesen mit der Gerätestimme; die Eltern können das abschalten. */
  const muschel = async text => {
    if (settings().briefStimme === false) return;
    stopSpeech();
    const el = box.querySelector('.br-muschel');
    if (el) el.classList.add('spricht');
    await vorlesen(text);
    if (el) el.classList.remove('spricht');
  };

  /* ---------- 1. An wen? ---------- */
  function wahl() {
    const regal = briefe(), voll = regal.length >= MAX_BRIEFE;
    box.innerHTML = `<div class="choices br-an">${texte.an.map(([name]) => `<button class="choice panel choice-word" data-an="${name}"${voll ? ' disabled' : ''}>${name}</button>`).join('')}</div>
      ${regal.length ? `<div class="br-regal panel" aria-label="Flaschenregal">${regal.map((b, i) => `<button class="br-flasche" data-i="${i}" aria-label="Brief an ${esc(b.an)}">${picture('flasche')}<span>${esc(b.an)}</span></button>`).join('')}</div>` : ''}`;
    if (voll) api.ready.then(() => { if (api.alive() && !an) api.koko.say(P('br_regal_voll')); });
    api.koko.asks(() => api.koko.say(P(voll ? 'br_regal_voll' : 'br_intro')));
    box.querySelector('.br-an').addEventListener('click', e => {
      const b = e.target.closest('[data-an]');
      if (!b || b.disabled) return;
      sfx('pop');
      an = texte.an.find(x => x[0] === b.dataset.an);
      schreiben();
    });
    const reg = box.querySelector('.br-regal');
    if (reg) reg.addEventListener('click', e => { const b = e.target.closest('.br-flasche'); if (b) { sfx('pop'); oeffne(Number(b.dataset.i)); } });
  }

  /* ---------- Ein alter Brief aus dem Regal ---------- */
  function oeffne(i) {
    const b = briefe()[i];
    let sicher = false;
    box.innerHTML = `<div class="panel br-papier"><p>${esc(b.anrede)}</p><p class="br-eigen">${esc(b.text)}</p><p>Viele Grüsse</p></div>
      <div class="br-knoepfe"><button class="round-btn br-zurueck" aria-label="Zurück">${ICON.back}</button><button class="choice panel br-muschel" aria-label="Vorlesen">${dingSvg('muschel')}</button><button class="key key-del br-weg" aria-label="Wegwerfen">${ICON.trash || ICON.del}</button></div>`;
    const lies = () => muschel(`${b.anrede}. ${b.text}. Viele Grüsse.`);
    lies();
    api.koko.asks(lies);
    box.querySelector('.br-muschel').addEventListener('click', lies);
    box.querySelector('.br-zurueck').addEventListener('click', () => { sfx('tap'); stopSpeech(); wahl(); api.koko.say(P('br_wem')); });
    box.querySelector('.br-weg').addEventListener('click', e => {
      if (!sicher) { sicher = true; sfx('tap'); e.currentTarget.classList.add('pulse-btn', 'sicher'); api.koko.say(P('br_weg')); return; }
      removeBrief(i);
      sfx('swirl');
      wahl();
      api.koko.say(P('br_wem'));
    });
  }

  /* ---------- 2. Schreiben, hören, abschicken ---------- */
  function schreiben() {
    box.innerHTML = `<div class="br-oben"><div class="br-blatt"><p class="br-anrede">${an[1]}</p></div>
        <div class="br-knoepfe"><button class="choice panel br-idee" aria-label="Idee">${BIRNE}</button><button class="choice panel br-muschel" aria-label="Vorlesen">${dingSvg('muschel')}</button><button class="choice panel br-ab" aria-label="Abschicken">${picture('flasche')}</button></div></div>
      <div class="br-bilder" hidden></div>
      ${feldHtml({ zeichen: '.?!', ok: false, hoeren: false, klasse: 'frei' })}`;
    box.querySelector('.br-blatt').appendChild(box.querySelector('.sf-row'));   // die Schreibzeile gehört aufs Blatt
    const flasche = box.querySelector('.br-ab'), bilder = box.querySelector('.br-bilder');
    feld = schreibfeld(box, { max: MAX, onEdit() { gehoert = false; flasche.classList.remove('pulse-btn'); }, onVoll() { api.koko.say(P('br_voll')); } });
    const zahl = re => (feld.text().match(re) || []).length;
    api.koko.say(P('br_schreib'));
    api.koko.asks(() => (over ? undefined : api.koko.say(P('br_schreib'))));

    async function hoeren() {
      if (!feld.text()) return api.koko.say(P('br_schreib'));
      gehoert = true;
      await muschel(feld.text());
      if (!api.alive() || over || !gehoert) return undefined;
      flasche.classList.add('pulse-btn');
      return api.koko.say(P('br_muschel'));
    }
    box.querySelector('.br-muschel').addEventListener('click', () => { if (!over) { sfx('tap'); hoeren(); } });

    // Ideen in drei Stufen: eine Frage · ein Satzanfang · Bilder mit dem Wort zum Abschreiben
    box.querySelector('.br-idee').addEventListener('click', () => {
      if (over) return;
      sfx('pop');
      idee++;
      if (idee % 3 === 2 && !feld.text()) { feld.setze(shuffle(texte.starts)[0]); api.koko.say(P('br_start')); return; }
      if (idee % 3 === 0) {
        bilder.hidden = false;
        bilder.innerHTML = shuffle(texte.bilder).slice(0, 4).map(w => `<button class="choice panel br-bild" data-w="${w}">${picture(content.words.find(x => x.w === w).pic)}<span></span></button>`).join('');
        api.koko.say(P('br_bilder'));
        return;
      }
      api.koko.say(shuffle(texte.ideen)[0]);
    });
    bilder.addEventListener('click', e => {
      const b = e.target.closest('.br-bild');
      if (!b) return;
      sfx('tap');
      b.querySelector('span').textContent = b.dataset.w;
      api.koko.talk(b.dataset.w);
    });

    flasche.addEventListener('click', async () => {
      if (over) return;
      const n = zahl(/[a-zäöü]+/gi), b = zahl(/[a-zäöü]/gi);
      if (!b) { sfx('tap'); api.koko.say(P('br_schreib')); return; }
      // Nichts ist falsch: Zu den Lücken gibt es einmal einen Tipp, danach geht der Brief auch so ab.
      if (b < BUCHSTABEN) { sfx('tap'); api.koko.say(P('br_mehr')); return; }
      if (n < WOERTER && !tipp) { tipp = true; sfx('tap'); api.koko.say(P('br_luecken')); return; }
      // Vor dem Abschicken einmal hören: Dann fällt dem Kind vielleicht selbst etwas auf.
      if (!gehoert && settings().briefStimme !== false) { sfx('tap'); hoeren(); return; }
      over = true;
      feld.sperre(true);
      saveBrief({ an: an[0], anrede: an[1], text: feld.text(), tag: new Date().toISOString().slice(0, 10) });
      sfx('whoosh');
      box.insertAdjacentHTML('beforeend', `<div class="br-flug">${picture('flasche')}</div>`);
      box.classList.add('ab');
      await Promise.all([wait(2200), api.koko.say(P('br_ab'))]);
      // Kein Lob wie „Genau richtig!“: Ein Brief wird nicht bewertet.
      sfx('correct');
      api.koko.cheer();
      await wait(600);
      api.done(true);
    });
  }
  wahl();
}
