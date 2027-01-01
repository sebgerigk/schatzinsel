// Sprache (vorerzeugte Clips, sonst Sprachausgabe des Geräts) und Soundeffekte.
let ctx = null;
let master = null;
let voiceGain = null;
let busyUntil = 0; // bis wann (Audio-Zeit) noch ein Soundeffekt klingt
let index = {};
let emphasis = {};   // Wort -> je Buchstabe die betonte Fassung (erzeugt von tools/gen-audio.py)
const buffers = new Map();
const leads = new Map();   // Clip -> Sekunden Stille am Anfang
let lastVoiceEnd = -1;     // Audio-Zeit, zu der Koko zuletzt fertig gesprochen hat
let currentSrc = null;
let resolveCurrent = null;
let speakToken = 0;

export async function initAudio() {
  const get = name => fetch('assets/audio/' + name).then(r => r.json()).catch(() => ({}));
  [index, emphasis] = await Promise.all([get('index.json'), get('emphasis.json')]);
  // iOS pausiert den Ton, wenn die App im Hintergrund war – bei jeder Berührung wieder aufwecken.
  document.addEventListener('pointerdown', unlockAudio, true);
}

/** Muss aus einer Berührung heraus aufgerufen werden (Vorgabe von iOS). */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // „playback": grösserer Puffer in der Tonausgabe. Sprache startet dadurch ein paar
    // Hundertstelsekunden später, stockt aber nicht, wenn das iPad gerade viel zeichnet.
    try { ctx = new AC({ latencyHint: 'playback' }); } catch { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    voiceGain = ctx.createGain();
    voiceGain.gain.value = 1.15;
    voiceGain.connect(master);
    // Unhörbarer Dauerton hält die Tonausgabe wach – sonst fehlt nach Pausen der Anfang der Sprache.
    try {
      const hum = ctx.createOscillator();
      const quiet = ctx.createGain();
      hum.frequency.value = 20;
      quiet.gain.value = 0.0008;
      hum.connect(quiet).connect(master);
      hum.start();
    } catch { /* nicht kritisch */ }
    try {
      // Spielt auch dann, wenn das iPad stummgeschaltet ist.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* nicht überall verfügbar */ }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

const MAX_BUFFERS = 150;   // so viele entpackte Clips höchstens im Speicher (das iPad hat nicht unbegrenzt Platz)

async function loadBuffer(file) {
  if (buffers.has(file)) {
    const buf = buffers.get(file);
    buffers.delete(file);      // ans Ende rücken: zuletzt gebraucht
    buffers.set(file, buf);
    return buf;
  }
  const data = await (await fetch('assets/audio/' + file)).arrayBuffer();
  const buf = await new Promise((res, rej) => ctx.decodeAudioData(data, res, rej));
  buffers.set(file, buf);
  leads.set(buf, leadingSilence(buf));
  while (buffers.size > MAX_BUFFERS) {
    const oldest = buffers.keys().next().value;
    leads.delete(buffers.get(oldest));
    buffers.delete(oldest);
  }
  return buf;
}

/** Wie lange ein Clip mit Stille beginnt (die Clips haben absichtlich etwas Vorlauf). */
function leadingSilence(buf) {
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > 0.01) return i / buf.sampleRate;
  return 0;
}

export function stopSpeech() {
  speakToken++;
  if (currentSrc) {
    lastVoiceEnd = ctx.currentTime;   // unterbrochen: die Tonausgabe ist trotzdem wach
    try { currentSrc.onended = null; currentSrc.stop(); } catch { /* schon beendet */ }
    currentSrc = null;
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (resolveCurrent) { resolveCurrent(); resolveCurrent = null; }
}

function playBuffer(buf) {
  return new Promise(res => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(voiceGain);
    // Erst sprechen, wenn der Soundeffekt (Klingeln, Fanfare …) ausgeklungen ist.
    const delay = Math.min(0.9, Math.max(0, busyUntil - ctx.currentTime - 0.15));
    // Spricht Koko gleich im Anschluss weiter, ist die Tonausgabe schon wach: Den Vorlauf
    // fast ganz überspringen, damit die Sätze fliessend ineinander übergehen statt Stück für Stück.
    const chained = lastVoiceEnd >= 0 && ctx.currentTime - lastVoiceEnd < 1.2;
    const offset = chained ? Math.max(0, (leads.get(buf) || 0) - 0.06) : 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (currentSrc === src) { currentSrc = null; resolveCurrent = null; lastVoiceEnd = ctx.currentTime; }
      res();
    };
    currentSrc = src;
    resolveCurrent = res;
    src.onended = finish;
    src.start(ctx.currentTime + delay, offset);
    setTimeout(finish, (delay + buf.duration - offset) * 1000 + 1200); // Sicherheitsnetz
  });
}

// Spassstimmen, die auf iPads oft zuvorderst in der Liste stehen
const SPASS = /^(eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|albert|bubbles|zarvox|whisper)\b/i;
/** Die beste Gerätestimme einer Sprache: Premium vor Erweitert vor normal, nie eine Spassstimme, wenn es anders geht. */
function stimme(lang) {
  const rang = v => (SPASS.test(v.name) ? 9 : /premium/i.test(v.name) ? 0 : /enhanced|erweitert|verbessert/i.test(v.name) ? 1 : v.default ? 2 : 3);
  return speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(lang)).sort((a, b) => rang(a) - rang(b))[0];
}

/** Ein freier Text (Brief des Kindes) mit der Stimme des Geräts, Satz für Satz: Lange Texte brechen sonst ab. */
export async function vorlesen(text) {
  stopSpeech();
  const token = speakToken;
  for (const teil of text.match(/[^.?!]+[.?!]*/g) || []) {
    if (token !== speakToken) return;
    await tts(teil.trim());
  }
}

function tts(text, lang = 'de') {
  return new Promise(res => {
    if (!('speechSynthesis' in window)) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'de' ? 'de-DE' : lang;
    u.rate = 0.9;
    const voice = stimme(lang);
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => res();
    resolveCurrent = res;
    speechSynthesis.speak(u);
    setTimeout(res, Math.max(9000, 3000 + text.length * 160));
  });
}

/**
 * Spricht einen Text. Das Promise endet, wenn fertig gesprochen oder unterbrochen wurde.
 * lang: Begrüssung in einer anderen Sprache (Clip „fr:Bonjour!“) · schrift: derselbe Gruss in seiner eigenen Schrift,
 * falls das Gerät ihn selbst sprechen muss.
 */
export async function speak(text, lang = null, schrift = null) {
  stopSpeech();
  const token = speakToken;
  if (!text) return;
  const file = index[lang ? lang + ':' + text : text];
  if (file && ctx) {
    try {
      const buf = await loadBuffer(file);
      if (token !== speakToken) return;
      await playBuffer(buf);
      return;
    } catch { /* Clip fehlt oder nicht dekodierbar -> Sprachausgabe */ }
    if (token !== speakToken) return;
  }
  await tts(schrift || text, lang || 'de');
}

/**
 * Das Wort so, wie Koko es nach einem Fehler an Buchstabe i spricht: der Laut dort wird
 * gedehnt (Schneeeeecke) oder durch eine kleine Pause hervorgehoben (Kis-te).
 * Ohne passende Fassung ist es einfach das Wort.
 */
export function stressed(word, i) {
  const list = emphasis[word];
  return (list && list[i]) || word;
}

/**
 * Lädt Clips schon einmal vor, damit sie ohne Verzögerung starten.
 * stressed: bei Wörtern auch die betonten Fassungen für Fehler beim Schreiben.
 */
export function preload(texts, { stressed: withStress = false } = {}) {
  if (!ctx) return;
  const all = [];
  for (const t of texts) {
    if (typeof t !== 'string') continue;
    all.push(t);
    if (withStress && emphasis[t]) all.push(...new Set(emphasis[t]));
  }
  // Die neue Anfrage kommt zuerst dran (sie gehört zum aktuellen Bildschirm), in ihrer Reihenfolge.
  const files = [...new Set(all.map(t => index[t]).filter(f => f && !buffers.has(f)))];
  const rest = queue.filter(f => !files.includes(f));
  queue.length = 0;
  // Mehr als in den Speicher passt, lohnt nicht – es würde gleich wieder verdrängt.
  queue.push(...[...files, ...rest].slice(0, MAX_BUFFERS / 2));
  if (!queueBusy) drainQueue();
}

// Vorladen geschieht nacheinander im Hintergrund, damit Kokos nächster Satz nicht warten muss.
const queue = [];
let queueBusy = false;
async function drainQueue() {
  queueBusy = true;
  while (queue.length) {
    const file = queue.shift();
    if (!buffers.has(file)) await loadBuffer(file).catch(() => {});
  }
  queueBusy = false;
}

function tone(freq, start, dur, type = 'sine', gain = 0.2, slideTo = null) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t0 = ctx.currentTime + start;
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

const SFX = {
  tap: () => tone(620, 0, 0.07, 'triangle', 0.13),
  pop: () => tone(420, 0, 0.12, 'sine', 0.22, 880),
  correct: () => { tone(784, 0, 0.16, 'triangle', 0.2); tone(1175, 0.11, 0.3, 'triangle', 0.2); },
  wrong: () => { tone(233, 0, 0.18, 'sine', 0.22, 185); },
  coin: () => { tone(1319, 0, 0.09, 'square', 0.07); tone(1760, 0.07, 0.35, 'square', 0.07); },
  star: () => { tone(988, 0, 0.12, 'triangle', 0.18); tone(1480, 0.08, 0.4, 'sine', 0.16); },
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.28, 'triangle', 0.2));
    tone(1319, 0.56, 0.6, 'triangle', 0.2);
  },
  sail: () => { tone(392, 0, 0.18, 'triangle', 0.16); tone(523, 0.12, 0.18, 'triangle', 0.16); tone(659, 0.24, 0.35, 'triangle', 0.16); },
  // Programmierinsel: ein Feld weiter, gegen einen Felsen, Drehen/Strudel, Waage
  step: () => { tone(330, 0, 0.12, 'sine', 0.1, 260); },
  bump: () => { tone(140, 0, 0.22, 'square', 0.08, 90); tone(110, 0.04, 0.2, 'sine', 0.2); },
  swirl: () => { tone(500, 0, 0.18, 'sine', 0.12, 900); },
  scale: () => { tone(440, 0, 0.1, 'triangle', 0.14); tone(370, 0.12, 0.22, 'triangle', 0.14); },
  // Werft-Schätze: Schiffsglocke, Nebelhorn, Seemannslied, Katze, Äffchen
  bell: () => { [0, 0.55].forEach(t => { tone(880, t, 1.1, 'sine', 0.2); tone(2215, t, 0.5, 'sine', 0.06); }); },
  horn: () => { tone(110, 0, 1.3, 'sawtooth', 0.07); tone(165, 0, 1.3, 'sine', 0.12); },
  shanty: () => {
    // eine eigene kleine Seemannsweise
    [[392, 0], [392, 0.22], [440, 0.44], [392, 0.66], [330, 0.88], [294, 1.1], [330, 1.32], [392, 1.54], [523, 1.86]]
      .forEach(([f, t], i, a) => tone(f, t, i === a.length - 1 ? 0.5 : 0.2, 'triangle', 0.16));
  },
  // Balloninsel: Kuhglocke (blechern, zweimal) und der Brenner des Ballons
  kuhglocke: () => { [0, 0.42].forEach(t => { tone(523, t, 0.6, 'square', 0.05); tone(1046, t, 0.35, 'triangle', 0.08); tone(1568, t, 0.2, 'sine', 0.05); }); },
  whoosh: () => { tone(160, 0, 0.9, 'sawtooth', 0.04, 90); tone(320, 0.05, 0.8, 'triangle', 0.05, 180); },
  miau: () => { tone(620, 0, 0.18, 'triangle', 0.14, 900); tone(900, 0.18, 0.3, 'triangle', 0.14, 520); },
  affe: () => { [0, 0.16, 0.32].forEach(t => tone(700, t, 0.12, 'square', 0.06, 1100)); },
  boom: () => { tone(90, 0, 0.35, 'sawtooth', 0.12, 40); tone(1200, 0.05, 0.25, 'triangle', 0.06, 2400); },
};

const SFX_LEN = { tap: 0.08, pop: 0.14, correct: 0.42, wrong: 0.2, coin: 0.42, star: 0.48, fanfare: 1.15, sail: 0.6, step: 0.13, bump: 0.25, swirl: 0.2, scale: 0.35, bell: 1.7, horn: 1.3, kuhglocke: 1.1, whoosh: 1.0, shanty: 2.4, miau: 0.5, affe: 0.45, boom: 0.4 };

export function sfx(name) {
  if (!ctx || ctx.state !== 'running' || !SFX[name]) return;
  try {
    SFX[name]();
    busyUntil = Math.max(busyUntil, ctx.currentTime + SFX_LEN[name]);
  } catch { /* Ton ist nie kritisch */ }
}
