// Spielstand – liegt ausschliesslich lokal auf dem Gerät.
// Er wird doppelt gesichert: in localStorage und in einer IndexedDB. Beim Start gilt die neuere Fassung.
// So geht nichts verloren, wenn das Gerät einen der beiden Speicher leert oder nicht rechtzeitig schreibt.
import { SHIPYARD, MOVED_FROM_SCHAETZE } from '../content/shipyard.js';
import { MERGED, UEBERARBEITET } from '../content/stations.js';

const KEY = 'schatzinsel.v1';
const DB_NAME = 'schatzinsel';
let idbOk = false;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
  });
}

async function dbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('kv').objectStore('kv').get(key);
    req.onsuccess = () => { db.close(); resolve(req.result); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function dbPut(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

const defaults = () => ({
  coins: 0, stars: {}, played: {}, seen: {}, last: {},
  // Münzen, die an jeder Station schon verdient wurden (höchstens COINS_PER_STATION)
  earned: {},
  // Einstellungen aus dem Elternbereich
  settings: {
    caps: false, limitMin: 0, unlockAll: false, islands: { lesen: true, schreiben: true, rechnen: true, programmieren: true, geo: true },
    // Programmierinsel: Teil 2 (Steuerrad) 'auto' = sichtbar, sobald Teil 1 geschafft ist; Fahrtempo des Schiffs
    progPart2: 'auto', progSpeed: 'normal',
    // Balloninsel: Wohnort (id aus js/content/schweiz.js) – Koko zeigt ihn auf der Schweizer Karte
    wohnort: '',
    // Schreibinsel: Die Gerätestimme liest eigene Briefe vor
    briefStimme: true,
  },
  // Spielzeit: heute (Sekunden, Bonus) und Minuten der letzten Tage
  playtime: { date: '', sec: 0, bonus: 0 }, history: {},
  // Das Schiff des Kindes und was dafür schon gekauft wurde
  ship: { segel: 'rot', flagge: 'rot', rumpf: 'holz', figur: 'keine', extras: [] },
  owned: {},
  // Kompass-Medaillen (Station -> true) und was am Kartentisch entstanden ist
  medals: {},
  werkstatt: { bilder: [], raetsel: [] },
  // Briefe aus „Dein Brief“ (Schreibinsel): [{ an, anrede, text, tag }], der neuste zuerst
  briefe: [],
  // Für den Elternbereich: zuletzt falsch gelöste Aufgaben je Station und wie viel Prozent der letzten Runde
  // beim ersten Versuch richtig waren
  errors: {}, score: {},
});

function load() {
  try {
    return Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY)) || {});
  } catch {
    return defaults();
  }
}

/** false, wenn der Browser nichts speichern darf (z. B. Safari mit blockierten Cookies). */
export const storageOk = (() => {
  try {
    localStorage.setItem(KEY + '.test', '1');
    localStorage.removeItem(KEY + '.test');
    return true;
  } catch {
    return false;
  }
})();

/** Bittet das Gerät, den Spielstand nicht von selbst aufzuräumen. */
export function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch { /* nicht überall verfügbar */ }
}

let state = load();

/**
 * Muss vor dem ersten Bildschirm aufgerufen werden: gleicht beide Speicher ab
 * (die Fassung mit dem höheren Zähler „rev" gewinnt) und zählt den App-Start.
 */
export async function initStorage() {
  try {
    const fromDb = await Promise.race([dbGet('state'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 2500))]);
    idbOk = true;
    if (fromDb && (fromDb.rev || 0) > (state.rev || 0)) state = Object.assign(defaults(), fromDb);
  } catch {
    idbOk = false;
  }
  migrate(state);
  state.launches = (state.launches || 0) + 1;
  save();
}

/**
 * Bringt ältere Spielstände auf den neuesten Stand. Darf beliebig oft laufen.
 * Teile, die von den Schätzen in eine andere Kategorie umgezogen sind, bleiben gekauft;
 * der Preisunterschied kommt als Münzen zurück. Was angebaut war, bleibt angebaut –
 * in Kategorien mit nur einem Teil (z. B. Bug) ersetzt es das bisherige.
 */
function migrate(st) {
  const owned = st.owned || {};
  st.ship = { ...defaults().ship, ...(st.ship || {}) };
  for (const [id, { price: oldPrice, to }] of Object.entries(MOVED_FROM_SCHAETZE)) {
    if (!owned['schaetze:' + id]) continue;
    delete owned['schaetze:' + id];
    const cat = SHIPYARD.find(c => c.cat === to);
    if (!cat.multi && (st.ship.extras || []).includes(id)) {
      st.ship.extras = st.ship.extras.filter(x => x !== id);
      st.ship[to] = id;
    }
    if (owned[to + ':' + id]) continue;
    owned[to + ':' + id] = true;
    st.coins += Math.max(0, oldPrice - cat.items.find(x => x.id === id).price);
  }
  st.owned = owned;
  // Ältere Spielstände kennen die Münzen je Station nicht. Mindestens so viele, wie die Station Sterne hat,
  // hat das Kind dort sicher schon bekommen – das zählt als verdient (einmalig, nur wo noch nichts steht).
  const earned = st.earned || (st.earned = {});
  for (const [id, n] of Object.entries(st.stars || {})) if (earned[id] === undefined) earned[id] = Math.min(n, COINS_PER_STATION);
  // Aufgelöste Stationen: Sterne, Spielzahl und letztes Datum gehen auf die Station über, in der sie aufgingen.
  // Die alten Einträge bleiben stehen; so darf das beliebig oft laufen.
  for (const [from, to] of Object.entries(MERGED)) {
    for (const group of ['stars', 'played']) {
      const g = st[group] || (st[group] = {});
      if (g[from]) g[to] = Math.max(g[to] || 0, g[from]);
    }
    const last = st.last || (st.last = {});
    if (last[from] && (!last[to] || last[from] > last[to])) last[to] = last[from];
  }
  // Angesagte Ehren-Schätze bleiben erreicht, auch wenn eine Insel neue Stationen bekommt.
  const erreicht = st.erreicht || (st.erreicht = {});
  for (const item of SHIPYARD.flatMap(c => c.items)) if (item.needs && (st.schatzAngesagt || {})[item.id]) erreicht[item.needs] = true;
  for (const [id, { insel, stationen }] of Object.entries(UEBERARBEITET)) neuBeginnen(st, id, insel, stationen);
}

/**
 * Überarbeitete Stationen zurücksetzen, einmal je Überarbeitung: Sterne weg, und es gibt dort wieder Münzen zu verdienen.
 * Gesammelte Münzen, gekaufte Teile und schon erreichte Ehren-Schätze behält das Kind.
 */
function neuBeginnen(st, id, insel, stationen) {
  const erledigt = st.ueberarbeitet || (st.ueberarbeitet = {});
  if (erledigt[id]) return;
  erledigt[id] = true;
  const stars = st.stars || {};
  if (!stationen.some(s => stars[s] > 0)) return;
  const erreicht = st.erreicht || (st.erreicht = {});
  if (Object.values(stars).reduce((a, b) => a + b, 0) >= 100) erreicht.sterne100 = true;
  if (stars['geo-ballonfahrt'] > 0) erreicht.ballonfahrt = true;
  for (const s of stationen) for (const group of ['stars', 'earned', 'errors', 'score']) if (st[group]) delete st[group][s];
  // Die Gebiete gehen eines nach dem anderen wieder auf, und Koko sagt sie wieder an.
  for (const k of Object.keys(st.gebiet || {})) if (k.startsWith(insel + ':')) delete st.gebiet[k];
  st.neu = { ...(st.neu || {}), [insel]: true };
}

/** Wurde diese Insel gerade überarbeitet? Koko sagt es beim nächsten Besuch, einmal. */
export function takeNeu(insel) {
  if (!hasFlag('neu', insel)) return false;
  delete state.neu[insel];
  save();
  return true;
}

/** Für die kleine Statuszeile auf dem Startbildschirm und zur Fehlersuche. */
export const storageInfo = () => ({ local: storageOk, idb: idbOk, any: storageOk || idbOk, launches: state.launches || 0, coins: state.coins });

export function getState() {
  return state;
}

export function save() {
  state.rev = (state.rev || 0) + 1;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch { /* privater Modus o. Ä. – Spiel läuft trotzdem */ }
  if (idbOk) dbPut('state', JSON.parse(JSON.stringify(state))).catch(() => {});
}

// Beim Verlassen der App noch einmal sichern – iPadOS beendet Web-Apps ohne Vorwarnung.
if (typeof document !== 'undefined') {
  const flush = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', () => save());
}

/** Heutiges Datum als JJJJ-MM-TT (Ortszeit). */
export function todayKey() {
  const d = new Date();
  const two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Alle Einstellungen, ergänzt um Vorgaben für alles, was in einem älteren Spielstand noch fehlt. */
export function settings() {
  const base = defaults().settings;
  const own = state.settings || {};
  return { ...base, ...own, islands: { ...base.islands, ...(own.islands || {}) } };
}

/** Höchstens so viele Münzen gibt es insgesamt an einer Station – sonst liesse sie sich endlos abernten. */
export const COINS_PER_STATION = 6;

/** Wie viele Münzen es an dieser Station noch zu verdienen gibt. */
export const coinsLeft = id => Math.max(0, COINS_PER_STATION - ((state.earned || {})[id] || 0));

/** Höchstens so viele falsch gelöste Aufgaben merkt sich jede Station. */
const MAX_ERRORS = 6;

/**
 * Merkt sich eine Aufgabe für die Fehlerübersicht der Eltern: falsch gelöst kommt sie nach vorn,
 * beim nächsten richtigen Lösen fällt sie wieder heraus. label: die Aufgabe in Klartext („14 − 8").
 */
export function noteTask(id, label, ok) {
  if (!label) return;
  state.errors = state.errors || {};
  const list = (state.errors[id] || []).filter(e => e.x !== label);
  if (!ok) list.unshift({ x: label, d: todayKey() });
  if (list.length) state.errors[id] = list.slice(0, MAX_ERRORS);
  else delete state.errors[id];
}

/**
 * Trägt eine geschaffte Station ein. Jede Runde bringt Münzen (zurückgegeben), die beste Wertung bleibt.
 * ratio: Anteil der Aufgaben, die beim ersten Versuch richtig waren.
 */
export function awardStation(id, stars, medal = false, ratio = null) {
  // Eine Station, die schon drei Sterne hat, bringt beim Wiederholen höchstens noch eine Münze –
  // und insgesamt gibt es an einer Station nie mehr als COINS_PER_STATION.
  const wanted = (state.stars[id] || 0) >= 3 ? Math.min(stars, 1) : stars;
  const coins = Math.min(wanted, coinsLeft(id));
  state.earned = state.earned || {};
  state.earned[id] = (state.earned[id] || 0) + coins;
  state.coins += coins;
  if (coins > 0) celebrate = true;   // Konfettikanone auf der Karte nur nach einer Runde mit Münzen
  if (medal) { state.medals = state.medals || {}; state.medals[id] = true; }
  state.played[id] = (state.played[id] || 0) + 1;
  state.last = state.last || {};
  state.last[id] = todayKey();
  if (stars > (state.stars[id] || 0)) state.stars[id] = stars;
  if (ratio !== null) {
    state.score = state.score || {};
    state.score[id] = Math.round(ratio * 100);
    // Alles beim ersten Versuch richtig: Die alten Fehler dieser Station sind erledigt.
    if (ratio === 1 && state.errors) delete state.errors[id];
  }
  save();
  return coins;
}

/** Kleine Merker, z. B. setFlag('schatzGesehen', 'goldschiff'). */
export const hasFlag = (group, id) => !!(state[group] && state[group][id]);
export function setFlag(group, id) {
  if (hasFlag(group, id)) return;
  state[group] = { ...(state[group] || {}), [id]: true };
  save();
}

// Nach einer Runde mit Münzen feuert die Konfettikanone auf der Schatzkarte (einmal).
let celebrate = false;
export function takeCelebration() {
  const c = celebrate;
  celebrate = false;
  return c;
}

/** Bilder und Rätsel vom Kartentisch: höchstens 12 je Art, das älteste fällt heraus. */
export function werkstatt() {
  state.werkstatt = { bilder: [], raetsel: [], ...(state.werkstatt || {}) };
  return state.werkstatt;
}
export function saveWerk(kind, item) {
  const w = werkstatt();
  w[kind] = [item, ...w[kind]].slice(0, 12);
  save();
}
export function removeWerk(kind, index) {
  const w = werkstatt();
  w[kind].splice(index, 1);
  save();
}

/** Das Flaschenregal: Ist es voll, muss das Kind zuerst selbst einen Brief wegwerfen – keiner verschwindet still. */
export const MAX_BRIEFE = 12;
export const briefe = () => (Array.isArray(state.briefe) ? state.briefe : (state.briefe = []));
export function saveBrief(b) { state.briefe = [b, ...briefe()].slice(0, MAX_BRIEFE); save(); }
export function removeBrief(i) { briefe().splice(i, 1); save(); }

/** Wie oft ein Buchstabe, eine Zahl oder ein Wort schon geübt wurde. */
export const seenCount = key => (state.seen && state.seen[key]) || 0;

export function markSeen(key) {
  state.seen = state.seen || {};
  state.seen[key] = (state.seen[key] || 0) + 1;
  save();
}

/** Nicht gekonnt: Diese Aufgabe kommt in der nächsten Runde zuerst wieder. */
export function markAgain(key) {
  state.seen = state.seen || {};
  state.seen[key] = -1;
  save();
}

/** Mischt eine Liste und stellt das am seltensten Geübte nach vorn. */
export function leastSeenFirst(items, keyOf) {
  return items
    .map(item => ({ item, n: seenCount(keyOf(item)), r: Math.random() }))
    .sort((a, b) => a.n - b.n || a.r - b.r)
    .map(x => x.item);
}

/** Gehört dieses Schiffsteil schon dem Kind? Teile ohne Preis sind von Anfang an dabei. */
export const isOwned = (cat, item) => item.price === 0 || !!(state.owned && state.owned[cat + ':' + item.id]);

/** Teil anbringen. Bei Extras (multi) wird es an- oder abgebaut. */
export function equipPart(cat, id, multi) {
  state.ship = { ...defaults().ship, ...state.ship };
  if (multi) {
    const set = new Set(state.ship.extras || []);
    if (set.has(id)) set.delete(id); else set.add(id);
    state.ship.extras = [...set];
  } else {
    state.ship[cat] = id;
  }
  save();
}

/** Teil kaufen: Münzen abziehen, merken, gleich anbringen. false, wenn die Münzen nicht reichen. */
export function buyPart(cat, item, multi) {
  if (state.coins < item.price) return false;
  state.coins -= item.price;
  state.owned = state.owned || {};
  state.owned[cat + ':' + item.id] = true;
  if (multi && (state.ship.extras || []).includes(item.id)) { save(); return true; }
  equipPart(cat, item.id, multi);
  return true;
}

/** Einstellung ändern, z. B. setSetting('caps', true) für „nur Grossbuchstaben". */
export function setSetting(key, value) {
  state.settings = { ...settings(), [key]: value };
  save();
}

/** Überträgt die Einstellungen auf die Seite (CSS-Klassen am <html>-Element). */
export function applySettings() {
  document.documentElement.classList.toggle('caps', !!(state.settings && state.settings.caps));
}

/** Fortschritt löschen; die Einstellungen der Eltern bleiben erhalten. */
export function resetProgress() {
  const keep = { settings: settings(), launches: state.launches, rev: state.rev };
  state = Object.assign(defaults(), keep);
  save();
}

const BACKUP_PREFIX = 'SCHATZINSEL1:';

/** Spielstand als Text zum Aufbewahren (z. B. in den Notizen). Die Briefe des Kindes sind privat und bleiben auf dem Gerät. */
export function exportState() {
  const json = JSON.stringify({ ...state, briefe: [] });
  return BACKUP_PREFIX + btoa(unescape(encodeURIComponent(json)));
}

/** Spielstand aus einer Sicherung laden. Gibt false zurück, wenn der Text keine gültige Sicherung ist. */
export function importState(text) {
  try {
    const clean = String(text).trim();
    if (!clean.startsWith(BACKUP_PREFIX)) return false;
    const data = JSON.parse(decodeURIComponent(escape(atob(clean.slice(BACKUP_PREFIX.length).replace(/\s+/g, '')))));
    if (!data || typeof data !== 'object' || typeof data.coins !== 'number' || typeof data.stars !== 'object') return false;
    data.rev = Math.max(data.rev || 0, state.rev || 0) + 1;   // damit die Sicherung beim nächsten Start gewinnt
    const eigene = briefe();   // in einer Sicherung stehen keine Briefe: die auf diesem Gerät behalten
    state = Object.assign(defaults(), data, { briefe: eigene });
    migrate(state);
    save();
    return true;
  } catch {
    return false;
  }
}
