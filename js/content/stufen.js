// Rechtschreib-Stufen der Wörter für den Lernweg der Lese- und Schreibinsel:
//   1 lautgetreu – man schreibt, was man hört (Hut, Hase, Lampe)
//   2 Buchstabengruppen – sch, ch, ei, au, eu, pf, ng, nk (Fisch, Maus, Eule)
//   3 doppelte Mitlaute, ck, tz, ie, Sp/St am Anfang, b/d/g am Ende (Sonne, Katze, Biene, Stern, Hund –
//     man hört „Hunt", die Regel heisst verlängern: Hunde)
//   4 Merkwörter – Dehnungs-h, doppelte Selbstlaute, ä, v, c, qu, x, y (Stuhl, Boot, Käse, Vase)
// Die ersten Stationen nehmen nur Wörter der Stufe 1, später kommen die anderen dazu.

// Wörter, die die Regeln nicht erkennen: Igel und Krokodil haben ein langes i ohne ie.
const AUSNAHMEN = { Igel: 4, Krokodil: 4 };

export function stufe(word) {
  if (AUSNAHMEN[word]) return AUSNAHMEN[word];
  const w = word.toLowerCase();
  // h in sch/ch und c in ck sind keine Merkstellen
  const rest = w.replace(/sch|ch|ck/g, '_');
  if (/[aeiouäöü]h/.test(rest) || /aa|ee|oo/.test(w) || /[vcqxyäß]/.test(rest)) return 4;
  if (/([bdfgklmnprstz])\1|ck|tz|ie|^s[pt]|[bdg]$/.test(w)) return 3;
  if (/sch|ch|ei|ai|au|eu|äu|pf|ng|nk/.test(w)) return 2;
  return 1;
}
