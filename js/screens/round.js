// Eine Runde an einer Station: Aufgaben nacheinander, Fortschritt, Belohnung am Ende.
import { register, go } from '../engine/router.js';
import { awardStation, getState, coinsLeft, noteTask } from '../engine/storage.js';
import { P } from '../engine/content.js';
import { sfx, preload } from '../engine/audio.js';
import { h, pick, wait, withTimeout, shake, burst, confetti } from '../engine/util.js';
import { ISLANDS, visibleStations, areaOfStation } from '../content/stations.js';
import { rechnen } from '../games/rechnen.js';
import { lesen } from '../games/lesen.js';
import { lesetexte } from '../games/lesetexte.js';
import { saetze } from '../games/saetze.js';
import { schreiben } from '../games/schreiben.js';
import { programmieren } from '../games/programmieren.js';
import { denken } from '../games/denken.js';
import { zahlen } from '../games/zahlen.js';
import { mengen } from '../games/mengen.js';
import { formen } from '../games/formen.js';
import { geo } from '../games/geo.js';
import { medalSvg } from '../art/sea.js';
import { createKoko } from '../art/koko.js';
import { skySvg, chestSvg, horizonSvg } from '../art/world.js';
import { ICON, coinSvg, starSvg } from '../art/icons.js';

const GAMES = { rechnen, lesen, lesetexte, schreiben, saetze, programmieren, denken, zahlen, mengen, formen, geo };

/** Alle Texte in den Aufgaben (Wörter, Sätze, Geschichten). preload() nimmt nur die mit Clip. */
function textsIn(value, out = [], depth = 0) {
  if (typeof value === 'string') out.push(value);
  else if (value && typeof value === 'object' && depth < 4) Object.values(value).forEach(v => textsIn(v, out, depth + 1));
  return out;
}

register('round', (el, { island, idx }) => {
  const isl = ISLANDS[island];
  const station = isl.stations[idx];
  const game = GAMES[station.game];
  const tasks = game.makeTasks(station.opts);
  // Alles, was Koko in dieser Runde sagen könnte, schon jetzt laden – dann gibt es
  // zwischen den Sätzen keine ungleichen Pausen, weil ein Clip erst noch geladen werden muss.
  preload(textsIn(tasks), { stressed: station.game === 'schreiben' });
  let i = 0;
  let firstTry = 0;
  let allBest = true;   // Kompass-Medaille: jede Aufgabe mit der kürzesten Lösung
  let alive = true;
  let introKind = null;

  el.innerHTML = `
    <div class="sky">${skySvg()}</div>
    <div class="horizon">${horizonSvg(island)}</div>
    <div class="rail"></div>
    <div class="deck"></div>
    <header class="round-top">
      <button class="round-btn back" aria-label="Zurück zur Insel">${ICON.back}</button>
      <div class="progress">${tasks.map(() => '<i></i>').join('')}<span class="progress-goal">${coinSvg()}</span></div>
      <div class="plank small">${station.title}</div>
    </header>
    <main class="task-area"></main>`;

  const area = el.querySelector('.task-area');
  const dots = [...el.querySelectorAll('.progress i')];
  const koko = createKoko();
  el.appendChild(koko.el);
  const here = areaOfStation(isl, idx);
  el.querySelector('.back').addEventListener('click', () => { sfx('tap'); go('island', { island, area: here }); });

  /**
   * „Weiter“: Die nächste Station startet gleich, wenn sie neu ist und im selben Gebiet liegt.
   * Sonst geht es zur Insel – bei einem frisch geöffneten Gebiet gleich dorthin (Koko sagt es an).
   */
  function goOn(gotStar) {
    const st = getState();
    const vis = visibleStations(isl, st);
    const next = vis[vis.findIndex(s => s.idx === idx) + 1];
    const fresh = gotStar && next && !(st.stars[next.id] > 0);
    const nextArea = next && areaOfStation(isl, next.idx);
    if (fresh && nextArea === here) return go('round', { island, idx: next.idx });
    go('island', { island, area: fresh ? nextArea : here });
  }

  function makeApi(ready) {
    return {
      koko,
      ready,
      alive: () => alive,
      /** Richtige Antwort: Klang, Sternchen, Koko freut sich und sagt das Wort bzw. ein Lob. */
      async correct({ target, say } = {}) {
        sfx('correct');
        koko.cheer();
        if (target) burst(target);
        await Promise.all([withTimeout(koko.say(say || pick(P('praise'))), 5000), wait(900)]);
      },
      /** Falsche Antwort: sanfter Hinweis, kein Punktabzug-Drama. silent: das Spiel spricht selbst. Endet, wenn Koko fertig ist. */
      wrong({ target, say, silent = false } = {}) {
        sfx('wrong');
        shake(target);
        return silent ? Promise.resolve() : koko.say(say || pick(P('retry')));
      },
      done(ok, { best = false } = {}) {
        if (!alive) return;
        if (ok) firstTry++;
        // Für die Fehlerübersicht der Eltern: die Aufgabe in Klartext (nicht jedes Spiel kann das)
        if (game.label) noteTask(station.id, game.label(tasks[i]), ok);
        if (!best) allBest = false;
        dots[i].classList.remove('now');
        dots[i].classList.add(ok ? 'done' : 'miss');
        i++;
        setTimeout(next, 250);
      },
    };
  }

  function next() {
    if (!alive) return;
    if (i >= tasks.length) return finish();
    dots[i].classList.add('now');
    area.innerHTML = '';
    // Kurz nicht antippbar: Ein zweiter Tipp nach dem Treffer gilt sonst schon der neuen Aufgabe.
    const wrap = h('<div class="task fresh"></div>');
    area.appendChild(wrap);
    setTimeout(() => wrap.classList.remove('fresh'), 450);
    koko.asks(null);
    const intro = game.intro(station.opts, tasks[i]);
    // Die Anleitung wird nur gesprochen, wenn sich die Aufgabenart ändert.
    const kind = tasks[i].kind || station.game;
    const ready = kind !== introKind ? koko.say(intro) : (koko.show(intro), Promise.resolve());
    introKind = kind;
    game.mount(wrap, tasks[i], makeApi(ready));
  }

  async function finish() {
    const ratio = firstTry / tasks.length;
    // Einen Stern gibt es erst, wenn mindestens die Hälfte beim ersten Versuch richtig war –
    // sonst liesse sich die Insel einfach durchtippen (Münzen und Freischalten ohne zu lernen).
    // 3: alles beim ersten Versuch richtig · 2: ab drei Vierteln · 1: ab der Hälfte (so gibt es auch bei
    // 5 Aufgaben alle Stufen: 5 → 3, 4 → 2, 3 → 1 Stern).
    const stars = ratio === 1 ? 3 : ratio >= 0.75 ? 2 : ratio >= 0.5 ? 1 : 0;
    const medalGame = !!(game.hasMedal && game.hasMedal(station.opts));
    const hadMedal = !!(getState().medals || {})[station.id];
    const medal = medalGame && allBest && stars > 0;
    const coins = awardStation(station.id, stars, medal, ratio);
    const hasNext = idx + 1 < isl.stations.length;
    // Manche Stationen haben danach noch etwas Freies ohne Wertung. Sterne und Münzen sind dann schon sicher,
    // auch wenn das Kind dort zurück zur Insel geht.
    const extra = game.after && game.after(station.opts, tasks);
    if (extra) {
      area.innerHTML = '';
      const wrap = h('<div class="task"></div>');
      area.appendChild(wrap);
      await new Promise(done => extra(wrap, { ...makeApi(Promise.resolve()), done }));
      if (!alive) return;
    }
    area.innerHTML = '';
    koko.asks(null);
    if (stars === 0) return tryAgain();
    const panel = h(`<div class="result panel">
      <div class="result-chest${coins === 0 ? ' empty' : ''}">${chestSvg()}</div>
      <div class="result-stars">${[1, 2, 3].map(k => `<span class="rs ${k <= stars ? 'on' : ''}">${starSvg(k <= stars)}</span>`).join('')}</div>
      <div class="result-coins">${Array.from({ length: coins }, () => `<span class="rc">${coinSvg()}</span>`).join('')}</div>
      ${medal ? `<div class="result-medal">${medalSvg()}</div>` : ''}
      <div class="result-actions">
        <button class="btn gold again">${ICON.again}<span>Nochmal</span></button>
        <button class="btn green cont">${ICON.check}<span>Weiter</span></button>
      </div>
    </div>`);
    area.appendChild(panel);
    panel.querySelector('.again').addEventListener('click', () => { sfx('tap'); go('round', { island, idx }); });
    panel.querySelector('.cont').addEventListener('click', () => { sfx('tap'); goOn(true); });

    sfx('fanfare');
    confetti();
    koko.cheer();
    await wait(350);
    if (!alive) return;
    panel.querySelector('.result-chest').classList.add('open');
    for (let k = 0; k < stars; k++) {
      await wait(380);
      if (!alive) return;
      sfx('star');
      panel.querySelectorAll('.rs')[k].classList.add('show');
      if (k < coins) panel.querySelectorAll('.rc')[k].classList.add('show');
    }
    panel.classList.add('ready');
    // Wiederholt mit schon drei Sternen: Koko erklärt, warum es nur eine Münze gibt.
    // Was Koko sagt: alle Münzen dieser Station schon gesammelt / die letzten Münzen / Wiederholung / Sterne
    const full = coinsLeft(station.id) === 0;
    const resultKey = coins === 0 ? 'result_voll' : full ? 'result_letzte' : coins < stars ? 'result_repeat' : 'result' + stars;
    if (medal) {
      await wait(300);
      if (!alive) return;
      sfx('fanfare');
      panel.querySelector('.result-medal').classList.add('show');
      await koko.say(P(hadMedal ? resultKey : 'prog_medaille'));
    } else {
      await koko.say((game.schluss && game.schluss(station.opts)) || P(resultKey));
      // Die Medaille wird erst erwähnt, wenn die Station schon drei Sterne hat.
      if (alive && medalGame && stars === 3 && !hadMedal) koko.say(P('prog_medaille_tipp'));
    }
    void hasNext;
  }

  /** Weniger als die Hälfte richtig: kein Stern, keine Münze – Koko macht Mut, gleich nochmal zu spielen. */
  async function tryAgain() {
    const panel = h(`<div class="result panel retry">
      <div class="result-chest">${chestSvg()}</div>
      <div class="result-stars">${[1, 2, 3].map(() => `<span class="rs">${starSvg(false)}</span>`).join('')}</div>
      <div class="result-actions">
        <button class="btn gold again pulse-btn">${ICON.again}<span>Nochmal</span></button>
        <button class="btn plain cont">${ICON.back}<span>Zur Insel</span></button>
      </div>
    </div>`);
    area.appendChild(panel);
    panel.querySelector('.again').addEventListener('click', () => { sfx('tap'); go('round', { island, idx }); });
    panel.querySelector('.cont').addEventListener('click', () => { sfx('tap'); goOn(false); });
    sfx('pop');
    panel.classList.add('ready');
    await koko.say(P('result0'));
  }

  next();
  return () => { alive = false; };
});
