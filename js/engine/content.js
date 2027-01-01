// Lerninhalte (Wörter, Sätze, Kokos Texte) – werden beim Start geladen.
import { stufe } from '../content/stufen.js';

export const content = { words: [], sentences: [], stories: [], phrases: {}, extras: {}, seekarten: {}, rechengeschichten: [], gruesse: {}, lesetexte: {}, schreibtexte: {} };

export async function loadContent() {
  const get = name => fetch(`content/${name}.json`).then(r => r.json());
  const [words, sentences, phrases, stories] = await Promise.all([get('words'), get('sentences'), get('phrases'), get('stories')]);
  content.stories = stories;
  content.extras = await get('extras');
  content.seekarten = await get('seekarten');
  content.rechengeschichten = await get('rechengeschichten');
  content.gruesse = await get('gruesse');
  content.lesetexte = await get('lesetexte');
  content.schreibtexte = await get('schreibtexte');
  // lv: Rechtschreib-Stufe 1–4 (siehe stufen.js) · amb: Bild allein ist mehrdeutig (Eis/Glace, Tonne/Fass),
  // solche Wörter kommen nicht in Aufgaben, bei denen das Kind das Bild ohne Wort benennen muss.
  words.forEach(w => { w.lv = w.lv || stufe(w.w); });
  content.words = words;
  content.sentences = sentences;
  content.phrases = phrases;
}

/** Text (oder Liste von Texten) zu einem Schlüssel aus phrases.json. */
export const P = key => content.phrases[key];

export const NUMWORDS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben',
  'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn',
  'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];
