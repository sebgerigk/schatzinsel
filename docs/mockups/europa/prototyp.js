// Spielbarer Entwurf: startet die echte Runde (js/screens/round.js) mit der neuen Station. Die App bleibt unverändert.
// Aufruf über den Entwicklungs-Server: http://localhost:8137/docs/mockups/europa/index.html (?aufgabe=5 beginnt bei Aufgabe 5, 8 bei der freien Wahl)
import { go, onScreen } from '../../../js/engine/router.js';
import { loadContent, content } from '../../../js/engine/content.js';
import { initAudio } from '../../../js/engine/audio.js';
import { startShading } from '../../../js/art/shade.js';
import { ISLANDS } from '../../../js/content/stations.js';
import { geo } from '../../../js/games/geo.js';
import '../../../js/screens/island.js';
import '../../../js/screens/round.js';
import { makeEuropa, mountEuropa, europaLabel, EUROPA_INTRO } from './europa.js';
import { SAETZE } from './saetze.js';

const st = ISLANDS.geo.stations, at = st.findIndex(s => s.id === 'geo-ballonfahrt');
st.splice(at, 0, { id: 'geo-europa-entwurf', title: 'Reise durch Europa', game: 'geo', opts: { kind: 'europa' } });
const orig = { intro: geo.intro, label: geo.label.bind(geo), makeTasks: geo.makeTasks.bind(geo), mount: geo.mount.bind(geo) };
const ab = Math.max(1, Number(new URLSearchParams(location.search).get('aufgabe')) || 1) - 1;
geo.intro = (o, t) => (t.nurWahl ? '' : EUROPA_INTRO[t.kind] ? SAETZE[EUROPA_INTRO[t.kind]] : orig.intro(o, t));
geo.label = t => (EUROPA_INTRO[t.kind] ? europaLabel(t) : orig.label(t));
geo.makeTasks = o => (o.kind === 'europa' ? (ab < 7 ? makeEuropa().slice(ab) : [{ ...makeEuropa()[6], nurWahl: true }]) : orig.makeTasks(o));
geo.mount = (r, t, api) => (EUROPA_INTRO[t.kind] ? mountEuropa(r, t, api) : orig.mount(r, t, api));

document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

const app = document.getElementById('app');
startShading(app);
await Promise.all([loadContent(), initAudio()]);
Object.assign(content.phrases, SAETZE);
// Es gibt hier nur die Station: Zurück und Weiter führen wieder zum Anfang.
const start = () => {
  app.innerHTML = '<div class="screen eu-start"><button class="btn green start">Entwurf starten</button></div>';
  app.querySelector('.start').addEventListener('click', () => go('round', { island: 'geo', idx: at }));
};
onScreen(name => { if (name === 'island') setTimeout(start, 0); });
start();
