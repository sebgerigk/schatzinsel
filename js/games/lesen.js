// Leseinsel: Buchstaben und Laute hören, Silben klatschen und bauen, Wort–Bild, Bild–Wort, Reime,
// „Stimmt das?"-Sätze, Sätze bauen und kleine Flaschenpost-Geschichten.
// maxLv: nur Wörter bis zu dieser Rechtschreib-Stufe (1 lautgetreu … 4 Merkwörter, siehe stufen.js).
// Wichtig: Koko liest Wörter und Sätze erst NACH der Antwort vor – sonst wäre es kein Lesen.
import { shuffle, pick, wait } from '../engine/util.js';
import { content, P } from '../engine/content.js';
import { sfx, speak, stressed } from '../engine/audio.js';
import { markSeen, leastSeenFirst } from '../engine/storage.js';
import { picture } from '../art/pictures.js';
import { ICON } from '../art/icons.js';
import { mountBuild } from './build.js';

/** Wort mit farbigen Silben (blau/rot wie in der Fibel). */
export function sylHtml(word) {
  return word.syl.split('-').map((s, i) => `<span class="syl${i % 2}">${s}</span>`).join('');
}

/** Der Anlaut, wie er in der Schule benannt wird: Sch, St, Sp, Ei, Au, Eu – sonst der erste Buchstabe. */
const ANLAUTE = ['Sch', 'St', 'Sp', 'Ei', 'Au', 'Eu'];
export const anlaut = w => ANLAUTE.find(a => w.startsWith(a)) || w[0];

/** Der Gegenlaut zu einem Wort: ei ↔ ie, au ↔ eu/äu, sch ↔ s/ch. */
function contrast(word) {
  const w = word.toLowerCase();
  if (w.includes('ei')) return /ie/i;
  if (w.includes('ie')) return /ei/i;
  if (w.includes('au')) return /eu|äu/i;
  if (w.includes('eu') || w.includes('äu')) return /au/i;
  if (w.includes('sch')) return /^s(?!ch)|[^s]ch/i;
  return null;
}

function distractors(target, count, { similar = false, filter = null } = {}) {
  let pool = content.words.filter(w => w.w !== target.w && !(target.grp && w.grp === target.grp));
  if (filter) pool = pool.filter(filter);
  pool = shuffle(pool);
  if (similar) {
    // Ähnlich aussehende Wörter zuerst: gleicher Anfangsbuchstabe, dann ähnliche Länge.
    const score = w => (w.w[0] === target.w[0] ? 0 : 2) + Math.min(2, Math.abs(w.w.length - target.w.length));
    pool.sort((a, b) => score(a) - score(b));
  }
  const out = [];
  for (const w of pool) {
    if (out.length >= count) break;
    if (out.some(o => o.grp && o.grp === w.grp)) continue;
    out.push(w);
  }
  return out;
}

export const wordByName = name => content.words.find(w => w.w === name);
/** Bild ohne Wort eindeutig? (Eis sieht aus wie eine Glace, die Tonne wie ein Fass) */
const clearPic = w => !w.amb;
const sylCount = w => w.syl.split('-').length;
/** So spricht Koko ein Wort in Silben: „Ba, na, ne." – einsilbige Wörter einfach als Wort („Mond"). */
export const sylSpoken = w => (w.syl.includes('-') ? w.syl.split('-').map((p, i) => (i ? p.toLowerCase() : p)).join(', ') + '.' : w.w);

// Buchstaben, die Kinder leicht verwechseln (ähnlicher Klang oder ähnliche Form)
const NAH = { B: ['D', 'P'], D: ['B', 'T'], P: ['B'], T: ['D'], M: ['N', 'W'], N: ['M'], W: ['M', 'F'], K: ['G'], G: ['K'],
  E: ['I', 'A'], I: ['E'], A: ['E', 'O'], O: ['U', 'A'], U: ['O'], L: ['R'], R: ['L'], S: ['Z'], Z: ['S'], F: ['W'], H: ['K'] };

// Mitlaute für „Wo hörst du es?" – Selbstlaute sind zu mehrdeutig (lang, kurz, ei, ie).
const LAUTORT = 'mlnstfrpkbdgwhz';
/**
 * Mitlaute, die in einem Wort genau einmal als eigener Laut vorkommen, mit ihrer Stelle.
 * Ausgelassen: Buchstaben in sch, ch, ck, pf, ng, nk, tz, St/Sp am Anfang, Dehnungs-h,
 * b/d/g am Ende (klingen wie p/t/k) und r nach einem Selbstlaut (klingt fast wie a).
 */
export function lautStellen(word) {
  const w = word.toLowerCase();
  const hidden = new Set();
  for (const re of [/sch/g, /ch/g, /ck/g, /pf/g, /n[gk]/g, /tz/g, /qu/g, /^s[pt]/g, /(?<=[aeiouäöü])h/g]) {
    for (const m of w.matchAll(re)) for (let k = m.index; k < m.index + m[0].length; k++) hidden.add(k);
  }
  const out = [];
  for (const ch of new Set(w)) {
    if (!LAUTORT.includes(ch)) continue;
    const at = [...w].map((c, k) => (c === ch ? k : -1)).filter(k => k >= 0);
    if (at.some(k => hidden.has(k))) continue;
    // nur ein Laut: einmal, oder doppelt direkt nebeneinander (Sonne)
    if (at.length > 2 || (at.length === 2 && at[1] !== at[0] + 1)) continue;
    const first = at[0], last = at[at.length - 1], end = last === w.length - 1;
    if (end && 'bdg'.includes(ch)) continue;
    const after = w[last + 1];
    if (ch === 'r' && first > 0 && !(after && 'aeiouäöü'.includes(after))) continue;
    if (ch === 'h' && first > 0) continue;
    out.push({ ch, at: first, pos: first === 0 ? 'anfang' : end ? 'ende' : 'mitte' });
  }
  return out;
}

const STELLE_NAME = { anfang: 'am Anfang', mitte: 'in der Mitte', ende: 'am Ende' };

export const lesen = {
  intro: (opts, task) => P(task.kind + '_intro'),
  /** Die Aufgabe in Klartext für die Fehlerübersicht der Eltern. */
  label(t) {
    if (t.kind === 'buchstabe') return `${t.w.w}: Anfangsbuchstabe ${t.w.w[0]}`;
    if (t.kind === 'lautort') return `${t.w.w}: ${t.ch.toUpperCase()} ${STELLE_NAME[t.pos]}`;
    if (t.kind === 'klatschen') return `${t.w.w}: ${sylCount(t.w)} ${sylCount(t.w) > 1 ? 'Silben' : 'Silbe'}`;
    if (t.kind === 'anlaut') return `${t.w.w}: fängt mit ${anlaut(t.w.w)} an`;
    if (t.kind === 'reim') return `${t.a.w} – ${t.b.w}`;
    if (t.s) return t.s.t;
    if (t.story) return t.story.q;
    return t.w ? t.w.w : null;
  },

  makeTasks({ kind, minLen = 0, maxLen = 99, match = null, n, maxLv = 4 }) {
    const upTo = w => w.lv <= maxLv;
    if (kind === 'buchstabe') {
      // Wörter mit einem einzelnen, regelmässigen Anlaut (nicht Sch, St, Ei, Au … und nicht V wie in Vase)
      const fits = content.words.filter(w => clearPic(w) && anlaut(w.w).length === 1 && !/^[VCQXYÄÖÜ]|^Ch|^Pf/.test(w.w));
      const letters = [...new Set(fits.map(w => w.w[0]))];
      const pool = shuffle(leastSeenFirst(fits, w => 'bu:' + w.w).slice(0, n || 8));
      return pool.map((w, i) => {
        const L = w.w[0], near = (NAH[L] || []).filter(x => letters.includes(x));
        // Zuerst deutlich verschiedene Buchstaben, ab der fünften Aufgabe ein ähnlicher dabei (b/d, m/n).
        const far = shuffle(letters.filter(x => x !== L && !near.includes(x)));
        const wrong = i >= 4 && near.length ? [pick(near), far[0]] : far.slice(0, 2);
        return { kind, w, options: shuffle([L, ...wrong]) };
      });
    }
    if (kind === 'lautort') {
      const all = shuffle(content.words.flatMap(w => lautStellen(w.w).map(st => ({ kind, w, ...st }))));
      const used = new Set();
      const take = (pos, count) => {
        const out = [];
        for (const c of leastSeenFirst(all.filter(x => x.pos === pos), x => 'lo:' + x.w.w + x.ch)) {
          if (out.length >= count) break;
          if (used.has(c.w.w)) continue;
          used.add(c.w.w);
          out.push(c);
        }
        return out;
      };
      // Am Anfang hört man am leichtesten – damit geht es los, dann gemischt Ende und Mitte.
      return [...take('anfang', 2), ...shuffle([...take('ende', 3), ...take('mitte', 3)])];
    }
    if (kind === 'klatschen') {
      const by = k => leastSeenFirst(content.words.filter(w => sylCount(w) === k), w => 'kl:' + w.w);
      return shuffle([...by(1).slice(0, 2), ...by(2).slice(0, 3), ...by(3).slice(0, 2), ...by(4).slice(0, 1)]).map(w => ({ kind, w }));
    }
    if (kind === 'satz') {
      const yes = shuffle(content.sentences.filter(s => s.ok)).slice(0, 4);
      const no = shuffle(content.sentences.filter(s => !s.ok)).slice(0, 4);
      return shuffle([...yes, ...no]).map(s => ({ kind, s }));
    }
    if (kind === 'satzbau') {
      const fits = content.sentences.filter(s => s.ok && s.t.split(' ').length <= 6);
      return shuffle(fits).slice(0, n || 5).map(s => ({ kind, s }));
    }
    if (kind === 'post') {
      return shuffle(leastSeenFirst(content.stories, s => 'g:' + s.id).slice(0, n || 4)).map(story => ({ kind, story }));
    }
    if (kind === 'reim') {
      const groups = {};
      content.words.filter(w => w.reim).forEach(w => (groups[w.reim] = groups[w.reim] || []).push(w));
      return shuffle(Object.values(groups).filter(g => g.length > 1)).slice(0, n || 8).map(g => {
        const [a, b] = shuffle(g);
        const wrong = distractors(b, 2, { filter: w => w.reim !== a.reim });
        return { kind, a, b, options: shuffle([b, ...wrong]) };
      });
    }
    if (kind === 'silben') {
      const multi = content.words.filter(w => w.syl.includes('-') && upTo(w));
      return shuffle(leastSeenFirst(multi, w => 's:' + w.w).slice(0, n || 6)).map(w => ({ kind, w }));
    }
    if (kind === 'anlaut') {
      // Die Bilder stehen ohne Wort da – also nur eindeutige Bilder.
      return shuffle(leastSeenFirst(content.words.filter(w => upTo(w) && clearPic(w)), w => 'a:' + w.w).slice(0, n || 8)).map(w => ({
        kind, w, options: shuffle([w, ...distractors(w, 2, { filter: o => o.w[0] !== w.w[0] && clearPic(o) })]),
      }));
    }
    // Wort–Bild / Bild–Wort, wahlweise nur Wörter mit einem bestimmten Laut (match)
    const re = match ? new RegExp(match, 'i') : null;
    const fits = content.words.filter(w => w.w.length >= minLen && w.w.length <= maxLen && upTo(w) && (!re || re.test(w.w)));
    const pool = shuffle(leastSeenFirst(fits, w => 'l:' + w.w).slice(0, n || 8));
    return pool.map((w, i) => {
      const k = kind === 'mix' ? (i % 2 ? 'bildwort' : 'wortbild') : kind;
      // Bei Laut-Stationen haben die falschen Antworten möglichst den Gegenlaut (Ziege ↔ Kleid, Eule ↔ Auge),
      // damit das Kind den Laut unterscheiden muss und nicht über den Anfangsbuchstaben rät.
      const other = match ? contrast(w.w) : null;
      let wrong = other ? distractors(w, 2, { filter: o => other.test(o.w) && !re.test(o.w.replace(other, '')) }) : [];
      // Falsche Wörter zum Lesen (Bild–Wort) höchstens so schwer wie das richtige, falsche Bilder eindeutig.
      const fair = o => !wrong.includes(o) && (k === 'bildwort' ? upTo(o) : clearPic(o));
      if (wrong.length < 2) wrong = [...wrong, ...distractors(w, 2 - wrong.length, { similar: k === 'bildwort', filter: fair })];
      return { kind: k, w, options: shuffle([w, ...wrong]) };
    });
  },

  mount(root, t, api) {
    switch (t.kind) {
      case 'satz': return mountSatz(root, t, api);
      case 'reim': return mountReim(root, t, api);
      case 'post': return mountPost(root, t, api);
      case 'silben': return mountSilben(root, t, api);
      case 'buchstabe': return mountBuchstabe(root, t, api);
      case 'lautort': return mountLautort(root, t, api);
      case 'klatschen': return mountKlatschen(root, t, api);
      case 'satzbau':
        return mountBuild(root, { parts: t.s.t.split(' '), say: t.s.t, wide: true }, api);
      default: return mountChoice(root, t, api);
    }
  },
};

/** Auswahl aus drei Karten – für Wort–Bild, Bild–Wort und Anlaute. */
function mountChoice(root, t, api) {
  const showPics = t.kind !== 'bildwort';   // Antwortkarten sind Bilder
  const prompt = t.kind === 'wortbild' ? `<div class="prompt panel word-card">${sylHtml(t.w)}</div>`
    : t.kind === 'anlaut' ? `<div class="prompt panel word-card anlaut letter">${letterHtml(anlaut(t.w.w))}</div>`
      : `<div class="prompt panel pic-card">${picture(t.w.pic)}</div>`;
  root.innerHTML = `<div class="read ${t.kind}">
    ${prompt}
    <div class="choices">
      ${t.options.map(o => `<button class="choice panel ${showPics ? 'choice-pic' : 'choice-word'}" data-w="${o.w}">${showPics ? picture(o.pic) : sylHtml(o)}</button>`).join('')}
    </div>
  </div>`;
  const seenKey = (t.kind === 'anlaut' ? 'a:' : 'l:') + t.w.w;
  // Bei „Wie fängt es an?" nennt Koko nach einem Fehler das getippte Bild mit gedehntem Anfang –
  // so merkt das Kind, wie es heisst und dass es anders anfängt.
  const onWrong = t.kind === 'anlaut' ? btn => api.koko.sayAs(btn.dataset.w, stressed(btn.dataset.w, 0)) : null;
  onPick(root, t.w.w, api, async btn => {
    markSeen(seenKey);
    await api.correct({ target: btn, say: t.w.w });
  }, null, onWrong);
}

/**
 * Gemeinsame Logik: richtige Karte finden, falsche werden blass und sind gesperrt.
 * onWrong: eigener Hinweis nach einem Fehler (sonst sagt Koko „Versuch es nochmal").
 * ok(tries): zählt die Aufgabe als geschafft? Sonst zählt der erste Tipp.
 */
export function onPick(root, rightWord, api, onRight, onAny, onWrong, ok = tries => tries === 0) {
  let tries = 0;
  let locked = false;
  root.querySelector('.choices').addEventListener('click', async e => {
    const btn = e.target.closest('.choice');
    if (!btn || locked || btn.disabled) return;
    if (onAny) onAny();
    if (btn.dataset.w === rightWord) {
      locked = true;
      btn.classList.add('ok');
      await onRight(btn);
      api.done(ok(tries));
    } else {
      tries++;
      btn.disabled = true;
      btn.classList.add('no');
      api.wrong({ target: btn, silent: !!onWrong });
      if (onWrong) onWrong(btn);
    }
  });
}

/**
 * Nach einem Fehler: „Hör genau hin!" (steht auch in der Blase), dann das Wort mit gedehntem Laut.
 * Das Wort selbst steht nicht in der Blase – sonst wäre der Buchstabe verraten.
 */
async function hearAgain(api, word, at) {
  await api.koko.say(P('hoer_genau'));
  if (api.alive()) api.koko.talk(stressed(word, at));
}

/** Grossbuchstabe mit kleinem daneben: „M m" (bei „nur Grossbuchstaben" nur „M"). */
const letterHtml = L => `${L}<span class="lo">${L.toLowerCase()}</span>`;

/** Welcher Buchstabe? Koko sagt das Wort zum Bild, das Kind tippt den Anfangsbuchstaben. */
function mountBuchstabe(root, t, api) {
  const word = t.w.w;
  root.innerHTML = `<div class="read buchstabe">
    <button class="prompt panel pic-card listen" aria-label="Anhören">${picture(t.w.pic)}</button>
    <div class="choices">${t.options.map(L => `<button class="choice panel choice-word letter" data-w="${L}">${letterHtml(L)}</button>`).join('')}</div>
  </div>`;
  let locked = false;
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => speak(word));
  onPick(root, word[0], api, async btn => {
    locked = true;
    markSeen('bu:' + word);
    await api.correct({ target: btn, say: word });
  }, null, () => hearAgain(api, word, 0));
}

/** Wo hörst du es? Am Anfang, in der Mitte oder am Ende – drei Kästchen wie im Arbeitsheft. */
const STELLEN = [['anfang', 'Anfang'], ['mitte', 'Mitte'], ['ende', 'Ende']];
function mountLautort(root, t, api) {
  const word = t.w.w;
  root.innerHTML = `<div class="read lautort">
    <div class="lautort-top">
      <button class="prompt panel pic-card listen" aria-label="Anhören">${picture(t.w.pic)}</button>
      <div class="panel letter-card letter">${letterHtml(t.ch.toUpperCase())}</div>
    </div>
    <div class="choices">${STELLEN.map(([pos, label], k) => `<button class="choice panel stelle" data-w="${pos}">
      <span class="boxes">${[0, 1, 2].map(j => `<i${j === k ? ' class="on"' : ''}></i>`).join('')}</span><span class="cap">${label}</span></button>`).join('')}</div>
  </div>`;
  let locked = false;
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => speak(word));
  onPick(root, t.pos, api, async btn => {
    locked = true;
    markSeen('lo:' + word + t.ch);
    await api.correct({ target: btn, say: word });
  }, null, () => hearAgain(api, word, t.at));
}

/** Silben klatschen: Bei jeder Silbe einmal auf die Hände tippen, dann auf den Haken. */
const CLAP = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#3b2a20" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M30 94 Q20 80 22 58 L18 34 Q17 27 23 26 Q28 26 29 32 L32 48 L30 20 Q30 13 36 13 Q42 13 42 20 L43 46 L46 22 Q47 16 53 17 Q58 18 57 25 L54 54 Q57 74 52 94Z" fill="#f5c9a3" transform="rotate(-14 40 70) translate(-2 0)"/>
  <path d="M30 94 Q20 80 22 58 L18 34 Q17 27 23 26 Q28 26 29 32 L32 48 L30 20 Q30 13 36 13 Q42 13 42 20 L43 46 L46 22 Q47 16 53 17 Q58 18 57 25 L54 54 Q57 74 52 94Z" fill="#f7d6b6" transform="translate(100 0) scale(-1 1) rotate(-14 40 70) translate(-2 0)"/>
  <path d="M50 8 V0 M34 10 L28 3 M66 10 L72 3" stroke="#e9a21f" stroke-width="4"/></g></svg>`;
function mountKlatschen(root, t, api) {
  const word = t.w.w, parts = t.w.syl.split('-');
  root.innerHTML = `<div class="read klatschen">
    <button class="prompt panel pic-card listen" aria-label="Anhören">${picture(t.w.pic)}</button>
    <div class="bows panel"><span class="bow-row"></span></div>
    <div class="clap-row">
      <button class="key key-del" aria-label="Löschen">${ICON.del}</button>
      <button class="clap" aria-label="Klatschen">${CLAP}</button>
      <button class="key key-ok" aria-label="Fertig" disabled>${ICON.check}</button>
    </div>
  </div>`;
  const row = root.querySelector('.bow-row'), ok = root.querySelector('.key-ok'), clap = root.querySelector('.clap');
  let count = 0, tries = 0, locked = false;
  const render = () => {
    row.innerHTML = Array.from({ length: count }, () => '<i class="bow"></i>').join('');
    ok.disabled = count === 0;
  };
  const solve = cls => {
    row.innerHTML = parts.map(p => `<span class="bow-syl">${p}<i class="bow"></i></span>`).join('');
    root.querySelector('.bows').classList.add(cls);
  };
  api.ready.then(() => { if (api.alive() && !locked) speak(word); });
  root.querySelector('.listen').addEventListener('click', () => { if (!locked) speak(word); });
  clap.addEventListener('click', () => {
    if (locked || count >= 5) return;
    sfx('pop');
    count++;
    clap.classList.remove('clapped');
    void clap.offsetWidth;
    clap.classList.add('clapped');
    render();
  });
  root.querySelector('.key-del').addEventListener('click', () => {
    if (locked || !count) return;
    sfx('tap');
    count--;
    render();
  });
  ok.addEventListener('click', async () => {
    if (locked || !count) return;
    if (count === parts.length) {
      locked = true;
      markSeen('kl:' + word);
      solve('ok');
      await api.correct({ target: row, say: sylSpoken(t.w) });
      api.done(tries === 0);
      return;
    }
    tries++;
    count = 0;
    render();
    if (tries < 2) {
      // Koko klatscht vor: Sie spricht das Wort in Silben.
      api.wrong({ target: row, silent: true });
      await api.koko.say(P('klatschen_hint'));
      if (api.alive()) api.koko.say(sylSpoken(t.w));
      return;
    }
    locked = true;
    sfx('wrong');
    solve('shown');
    await api.koko.say(sylSpoken(t.w));
    if (!api.alive()) return;
    await wait(600);
    api.done(false);
  });
}

export const labeledChoice = o => `<button class="choice panel choice-pic labeled" data-w="${o.w}">${picture(o.pic)}<span class="cap">${sylHtml(o)}</span></button>`;

function mountReim(root, t, api) {
  root.innerHTML = `<div class="read reim">
    <div class="prompt panel pic-word">${picture(t.a.pic)}<span>${sylHtml(t.a)}</span></div>
    <div class="choices">${t.options.map(labeledChoice).join('')}</div>
  </div>`;
  onPick(root, t.b.w, api, async btn => {
    await api.correct({ target: btn, say: t.a.w });
    if (api.alive()) await api.koko.say(t.b.w);   // „Haus … Maus"
  });
}

function mountSilben(root, t, api) {
  const parts = t.w.syl.split('-');
  // Eine fremde Silbe dazumischen.
  const others = content.words.flatMap(w => w.syl.split('-').slice(1)).filter(s => !parts.includes(s));
  mountBuild(root, {
    parts, extras: [pick(others)], pic: picture(t.w.pic), say: t.w.w, wide: true,
    onSolved: () => markSeen('s:' + t.w.w),
  }, api);
}

function mountPost(root, t, api) {
  const story = t.story;
  // Antworten sind Bildwörter (Apfel, Hund) oder kurze Sätze, z. B. bei Warum-Fragen („Es ist kalt.")
  const option = o => {
    const w = wordByName(o);
    return w ? labeledChoice(w) : `<button class="choice panel choice-text" data-w="${o}">${o}</button>`;
  };
  root.innerHTML = `<div class="read post">
    <div class="story panel">
      <button class="listen-btn listen" aria-label="Vorlesen" hidden>${ICON.sound}</button>
      ${story.lines.map(l => `<p>${l}</p>`).join('')}
    </div>
    <div class="question">${story.q}</div>
    <div class="choices">${story.options.map(option).join('')}</div>
  </div>`;
  // Zuerst liest das Kind selbst; Koko liest nur die Frage vor. Vorlesen der Geschichte ist die Hilfe
  // nach einer falschen Antwort (dann zählt die Aufgabe ohnehin nicht mehr als erster Versuch).
  let reading = 0, over = false;
  const listen = root.querySelector('.listen');
  const read = async (lines) => {
    const id = ++reading;
    for (const line of lines) {
      if (over || id !== reading || !api.alive()) return;
      await speak(line);
    }
  };
  api.ready.then(() => { if (!reading) read([story.q]); });   // nicht mehr, wenn das Kind schon getippt hat
  listen.addEventListener('click', () => read([...story.lines, story.q]));
  onPick(root, story.answer, api, async btn => {
    over = true;
    markSeen('g:' + story.id);
    await api.correct({ target: btn, say: story.answer });
  }, () => { reading++; }, async () => {
    listen.hidden = false;
    listen.classList.add('pulse-btn');
    const id = reading;
    await api.koko.say(P('post_vorlesen'));
    if (id === reading) read([...story.lines, story.q]);
  });
}

function mountSatz(root, t, api) {
  root.innerHTML = `<div class="read satz">
    <div class="prompt panel sentence">${t.s.t}</div>
    <div class="yesno">
      <button class="yn yes" data-v="1">${ICON.check}<span>Ja</span></button>
      <button class="yn no" data-v="0">${ICON.cross}<span>Nein</span></button>
    </div>
  </div>`;
  let locked = false;
  root.querySelector('.yesno').addEventListener('click', async e => {
    const btn = e.target.closest('.yn');
    if (!btn || locked) return;
    locked = true;
    const right = (btn.dataset.v === '1') === t.s.ok;
    const correctBtn = root.querySelector(t.s.ok ? '.yes' : '.no');
    correctBtn.classList.add('ok');
    if (right) {
      // Zuerst loben – sonst klingt „Das stimmt nicht!“ nach der richtigen Antwort wie ein Tadel.
      await api.correct({ target: btn, say: P(t.s.ok ? 'satz_genau_ja' : 'satz_genau_nein') });
    } else {
      sfx('wrong');
      btn.classList.add('wrong');
      await api.koko.say(P('satz_schau'));
      if (api.alive()) await api.koko.say(t.s.t);
      if (api.alive()) await api.koko.say(P(t.s.ok ? 'satz_true' : 'satz_false'));
    }
    if (!api.alive()) return;
    await wait(300);
    api.done(right);
  });
}
