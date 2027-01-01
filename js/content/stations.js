// Die vier Inseln und ihre Stationen. Reihenfolge = Lernweg.
// Die ids sind sprechend und bleiben stabil, damit der Spielstand erhalten bleibt,
// wenn später Stationen dazwischen eingefügt werden.
// \u00ad in Titeln: weiche Trennstelle für die Schilder auf dem Inselweg.
export const ISLANDS = {
  lesen: {
    name: 'Leseinsel',
    welcome: 'welcome_lesen',
    // Gebiete: jedes beginnt mit dieser Station (höchstens 7 Stationen pro Gebiet)
    // Strand: Laute und Silben hören · Dschungel: Wörter lesen · Höhle: Sätze und Geschichten
    areas: [['strand', 'lesen-buchstabe'], ['dschungel', 'lesen-wortbild'], ['hoehle', 'lesen-lang']],
    // maxLv: nur Wörter bis zu dieser Rechtschreib-Stufe (siehe stufen.js)
    stations: [
      { id: 'lesen-buchstabe', title: 'Welcher Buchstabe?', game: 'lesen', opts: { kind: 'buchstabe' } },
      { id: 'lesen-anlaut', title: 'Wie fängt es an?', game: 'lesen', opts: { kind: 'anlaut', maxLv: 2 } },
      { id: 'lesen-lautort', title: 'Wo hörst du es?', game: 'lesen', opts: { kind: 'lautort' } },
      { id: 'lesen-klatschen', title: 'Silben klatschen', game: 'lesen', opts: { kind: 'klatschen' } },
      { id: 'lesen-silben', title: 'Silben bauen', game: 'lesen', opts: { kind: 'silben', maxLv: 2 } },
      { id: 'lesen-wortbild', title: 'Wort und Bild', game: 'lesen', opts: { kind: 'wortbild', maxLen: 5, maxLv: 1 } },
      { id: 'lesen-bildwort', title: 'Bild und Wort', game: 'lesen', opts: { kind: 'bildwort', maxLen: 5, maxLv: 2 } },
      { id: 'lesen-reim', title: 'Reimwörter', game: 'lesen', opts: { kind: 'reim' } },
      // match: nur Wörter, in denen dieser Laut vorkommt
      { id: 'lesen-sch', title: 'Wörter mit Sch', game: 'lesen', opts: { kind: 'mix', match: 'sch' } },
      { id: 'lesen-ei-ie', title: 'Ei und ie', game: 'lesen', opts: { kind: 'mix', match: 'ei|ie' } },
      { id: 'lesen-au-eu', title: 'Au und Eu', game: 'lesen', opts: { kind: 'mix', match: 'au|eu' } },
      { id: 'lesen-blitz', title: 'Blitzwörter', game: 'lesetexte', opts: { kind: 'blitz' } },
      { id: 'lesen-lang', title: 'Lange Wörter', game: 'lesen', opts: { kind: 'mix', minLen: 6 } },
      { id: 'lesen-satz', title: 'Stimmt das?', game: 'lesen', opts: { kind: 'satz' } },
      { id: 'lesen-satzbau', title: 'Sätze bauen', game: 'lesen', opts: { kind: 'satzbau' } },
      { id: 'lesen-falsch', title: 'Was passt nicht?', game: 'lesetexte', opts: { kind: 'falsch' } },
      { id: 'lesen-tu', title: 'Lies und tu es', game: 'lesetexte', opts: { kind: 'tu' } },
      { id: 'lesen-post', title: 'Flaschenpost', game: 'lesen', opts: { kind: 'post' } },
      { id: 'lesen-er', title: 'Wer ist er?', game: 'lesetexte', opts: { kind: 'er' } },
    ],
  },
  schreiben: {
    name: 'Schreibinsel',
    welcome: 'welcome_schreiben',
    // Strand: Laute und Buchstaben, lautgetreu schreiben · Dschungel: Rechtschreibung mit Strategien (ie, Verlängern, St und Sp, Merkwörter)
    // Höhle: vom Wort zum Satz (Richtung 2. Klasse)
    areas: [['strand', 'schreiben-woerter'], ['dschungel', 'schreiben-ie'], ['hoehle', 'schreiben-diktat']],
    // Die Wörter werden schwieriger: zuerst lautgetreu, dann mit sch/ei/au, dann doppelte Buchstaben, im Diktat alle.
    stations: [
      { id: 'schreiben-woerter', title: 'Wörter bauen', game: 'schreiben', opts: { kind: 'tiles', maxLen: 4, maxLv: 1 } },
      // Für jeden Laut das Bild suchen, das so anfängt (A wie Apfel)
      { id: 'schreiben-tabelle', title: 'Lauttabelle', game: 'schreiben', opts: { kind: 'tabelle', maxLen: 5, maxLv: 1 } },
      // Einen Buchstaben austauschen: aus Maus wird Haus
      { id: 'schreiben-zaubern', title: 'Wörter verzaubern', game: 'schreiben', opts: { kind: 'zaubern' } },
      // Lange Wörter in Silbenbögen schreiben
      { id: 'schreiben-silben', title: 'Silbe für Silbe', game: 'schreiben', opts: { kind: 'silben', maxLv: 2 } },
      { id: 'schreiben-lang', title: 'Lange Wörter', game: 'schreiben', opts: { kind: 'tiles', minLen: 5, maxLv: 2 } },
      { id: 'schreiben-luecke', title: 'Welcher Laut fehlt?', game: 'schreiben', opts: { kind: 'gap' } },
      { id: 'schreiben-doppelt', title: 'Einer oder zwei?', game: 'schreiben', opts: { kind: 'doppel' } },
      { id: 'schreiben-ie', title: 'i oder ie?', game: 'schreiben', opts: { kind: 'ie' } },
      // Am Ende klingt d wie t: Hund – zwei Hunde
      { id: 'schreiben-verlaengern', title: 'Verlängern', game: 'schreiben', opts: { kind: 'verlaengern' } },
      // Man hört sch, aber vor t und p steht nur ein s. Steht vor den Stationen, in denen Stern und Stein vorkommen
      { id: 'schreiben-stern', title: 'Stern und Schnecke', game: 'saetze', opts: { kind: 'stsp' } },
      { id: 'schreiben-hoeren', title: 'Hören und bauen', game: 'schreiben', opts: { kind: 'hoeren', maxLen: 5, maxLv: 3 } },
      // lower: true -> wird ausgeblendet, wenn „nur Grossbuchstaben" eingeschaltet ist
      { id: 'schreiben-grossklein', title: 'Gross oder klein?', lower: true, game: 'schreiben', opts: { kind: 'gross' } },
      { id: 'schreiben-tippen', title: 'Wörter schreiben', game: 'schreiben', opts: { kind: 'tippen', maxLen: 5, maxLv: 3 } },
      // Anschauen, zudecken, aus dem Kopf schreiben
      { id: 'schreiben-merken', title: 'Merkwörter', game: 'schreiben', opts: { kind: 'merken', maxLen: 8 } },
      // Ganzes Wort schreiben, dann prüfen und vergleichen
      { id: 'schreiben-diktat', title: 'Diktat', game: 'schreiben', opts: { kind: 'diktat', maxLen: 7 } },
      { id: 'schreiben-zwei', title: 'Zwei Wörter, ein Wort', game: 'saetze', opts: { kind: 'zwei' } },
      { id: 'schreiben-fehler', title: 'Koko macht Fehler', game: 'saetze', opts: { kind: 'fehler' } },
      { id: 'schreiben-satz', title: 'Der ganze Satz', game: 'saetze', opts: { kind: 'satz' } },
      { id: 'schreiben-brief', title: 'Dein Brief', game: 'saetze', opts: { kind: 'brief' } },
    ],
  },
  rechnen: {
    name: 'Recheninsel',
    welcome: 'welcome_rechnen',
    // Strand: Mengen, Lage, Formen, bis 10 · Dschungel: Zahlenraum 20 und über den Zehner ·
    // Höhle: Anwenden, Spiegeln und Uhr · Vulkan: Geld und Übergang zur 2. Klasse
    areas: [['strand', 'rechnen-mengen'], ['dschungel', 'rechnen-vergleichen'], ['hoehle', 'rechnen-familie'], ['vulkan', 'rechnen-franken']],
    // Stufen: 1) Mengen sehen, Lage und Formen, bis 10 · 2) Zahlenraum 20 ohne Zehnerübergang ·
    // 3) Verdoppeln/Halbieren als Brücke, dann über den Zehner (Plus, dann Minus) · 4) Anwenden und Grössen ·
    // 5) Übergang zur 2. Klasse (bis 100, Einmaleins).
    stations: [
      // Würfel- und Fünferbilder auf einen Blick erkennen
      { id: 'rechnen-mengen', title: 'Wie viele?', game: 'mengen', opts: { kind: 'blitz' } },
      // Lagebegriffe: über, unter, links, rechts
      { id: 'rechnen-lage', title: 'Wo liegt es?', game: 'formen', opts: { kind: 'lage' } },
      { id: 'rechnen-plus10', title: 'Plus bis 10', game: 'rechnen', opts: { kind: 'plus10' } },
      { id: 'rechnen-minus10', title: 'Minus bis 10', game: 'rechnen', opts: { kind: 'minus10' } },
      // Zahlenhaus enthält die Zehnerfreunde (Dach 10)
      { id: 'rechnen-zahlenhaus', title: 'Zahlenhaus', game: 'zahlen', opts: { kind: 'haus' } },
      { id: 'rechnen-formen', title: 'Formen', game: 'formen', opts: { kind: 'formen' } },
      // Zahlenseil enthält die Nachbarzahlen
      { id: 'rechnen-zahlenseil', title: 'Zahlenseil', game: 'zahlen', opts: { kind: 'strahl' } },
      // Zahlen vergleichen mit <, > und =
      { id: 'rechnen-vergleichen', title: 'Grösser oder kleiner?', game: 'mengen', opts: { kind: 'vergleich' } },
      { id: 'rechnen-plus20', title: 'Plus bis 20', game: 'rechnen', opts: { kind: 'plus20' } },
      { id: 'rechnen-minus20', title: 'Minus bis 20', game: 'rechnen', opts: { kind: 'minus20' } },
      { id: 'rechnen-doppelt', title: 'Verdoppeln', game: 'rechnen', opts: { kind: 'double' } },
      { id: 'rechnen-haelfte', title: 'Halbieren', game: 'rechnen', opts: { kind: 'half' } },
      { id: 'rechnen-ueber10', title: 'Über die 10', game: 'rechnen', opts: { kind: 'cross10' } },
      { id: 'rechnen-minus-ueber10', title: 'Minus über die 10', game: 'rechnen', opts: { kind: 'minusCross' } },
      // Aufgabenfamilie enthält „Welche Zahl fehlt?" (Umkehraufgaben)
      { id: 'rechnen-familie', title: 'Aufgaben\u00adfamilie', game: 'zahlen', opts: { kind: 'familie' } },
      { id: 'rechnen-mauer', title: 'Zahlen\u00admauer', game: 'zahlen', opts: { kind: 'mauer' } },
      { id: 'rechnen-kette', title: 'Rechenkette', game: 'zahlen', opts: { kind: 'kette' } },
      { id: 'rechnen-geschichten', title: 'Rechen\u00adgeschichten', game: 'zahlen', opts: { kind: 'geschichte' } },
      // Symmetrie: das Bild am Spiegel ergänzen
      { id: 'rechnen-spiegel', title: 'Spiegeln', game: 'formen', opts: { kind: 'spiegel' } },
      { id: 'rechnen-uhr', title: 'Uhr', game: 'zahlen', opts: { kind: 'uhr' } },
      // Geld: Schweizer Franken und Rappen
      { id: 'rechnen-franken', title: 'Wie viel Geld?', game: 'zahlen', opts: { kind: 'franken' } },
      { id: 'rechnen-bezahlen', title: 'Im Hafenladen', game: 'zahlen', opts: { kind: 'bezahlen' } },
      { id: 'rechnen-rappen', title: 'Rappen', game: 'zahlen', opts: { kind: 'rappen' } },
      // Übergang zur 2. Klasse: Zahlenraum 100 und das erste Einmaleins
      { id: 'rechnen-ze', title: 'Zehner und Einer', game: 'zahlen', opts: { kind: 'ze' } },
      { id: 'rechnen-zehner', title: 'Rechnen mit Zehnern', game: 'zahlen', opts: { kind: 'zehner' } },
      { id: 'rechnen-einmaleins', title: 'Einmaleins', game: 'zahlen', opts: { kind: 'mal' } },
    ],
  },
  programmieren: {
    name: 'Programmierinsel',
    welcome: 'welcome_programmieren',
    // Strand und Dschungel: Teil 1 (Pfeile) · Höhle: Teil 2 (Steuerrad)
    areas: [['strand', 'prog-ablauf'], ['dschungel', 'prog-muster'], ['hoehle', 'prog-steuerrad']],
    stations: [
      // Teil 1 – Bildschirm-Pfeile (erste Klasse). set: Kartensatz aus content/seekarten.json
      { id: 'prog-ablauf', title: 'Was kommt zuerst?', game: 'denken', opts: { kind: 'ablauf' } },
      { id: 'prog-planen', title: 'Erst planen', game: 'programmieren', opts: { kind: 'planen', set: 'planen', probe: true } },
      { id: 'prog-reise', title: 'Lange Reise', game: 'programmieren', opts: { kind: 'planen', set: 'reise' } },
      { id: 'prog-vorhersage', title: 'Wo landet es?', game: 'programmieren', opts: { kind: 'vorher', set: 'reise' } },
      { id: 'prog-fehler', title: 'Fehler finden', game: 'programmieren', opts: { kind: 'fehler', set: 'reise' } },
      { id: 'prog-muster', title: 'Was kommt dann?', game: 'denken', opts: { kind: 'muster' } },
      { id: 'prog-strudel', title: 'Wiederholen', game: 'programmieren', opts: { kind: 'planen', set: 'strudel' } },
      { id: 'prog-treppe', title: 'Treppen', game: 'programmieren', opts: { kind: 'planen', set: 'treppe' } },
      { id: 'prog-waage', title: 'Schätze sortieren', game: 'denken', opts: { kind: 'waage' } },
      // Teil 2 – Steuerrad (später). part: 2 -> im Elternbereich ausblendbar
      { id: 'prog-steuerrad', title: 'Steuerrad', part: 2, game: 'programmieren', opts: { kind: 'planen', set: 'drehen' } },
      { id: 'prog-kurven', title: 'Kurvenfahrt', part: 2, game: 'programmieren', opts: { kind: 'planen', set: 'kurven' } },
      { id: 'prog-rundfahrt', title: 'Rund um die Insel', part: 2, game: 'programmieren', opts: { kind: 'planen', set: 'rund' } },
      { id: 'prog-ausguck', title: 'Der Ausguck', part: 2, game: 'programmieren', opts: { kind: 'regel' } },
      { id: 'prog-meister', title: 'Meister\u00adprüfung', part: 2, game: 'programmieren', opts: { kind: 'mix' } },
    ],
  },
  geo: {
    name: 'Balloninsel',
    welcome: 'welcome_geo',
    // Strand: von oben schauen · Dschungel: Wege und Lebensräume · Berge: die Schweiz. Der Hafen (Extras) folgt.
    areas: [['strand', 'geo-vonoben'], ['dschungel', 'geo-weg'], ['berge', 'geo-landschaft']],
    stations: [
      { id: 'geo-vonoben', title: 'Von oben', game: 'geo', opts: { kind: 'vonoben' } },
      { id: 'geo-zimmer', title: 'Kokos Zimmer', game: 'geo', opts: { kind: 'zimmer' } },
      { id: 'geo-insel', title: 'Die Insel von oben', game: 'geo', opts: { kind: 'insel' } },
      { id: 'geo-zeichen', title: 'Karten\u00adzeichen', game: 'geo', opts: { kind: 'zeichen' } },
      { id: 'geo-weg', title: 'Dem Weg nach', game: 'geo', opts: { kind: 'weg' } },
      { id: 'geo-wegbild', title: 'Wie ging der Weg?', game: 'geo', opts: { kind: 'wegbild' } },
      { id: 'geo-schulweg', title: 'Mein Schulweg', game: 'geo', opts: { kind: 'schulweg' } },
      { id: 'geo-tiere', title: 'Wo wohnt das Tier?', game: 'geo', opts: { kind: 'tiere' } },
      { id: 'geo-landschaft', title: 'Berg, See und Fluss', game: 'geo', opts: { kind: 'landschaft' } },
      { id: 'geo-wo', title: 'Wo ist Koko?', game: 'geo', opts: { kind: 'wo' } },
      { id: 'geo-schweiz', title: 'Die Schweiz von oben', game: 'geo', opts: { kind: 'schweiz' } },
      { id: 'geo-ballonfahrt', title: 'Ballon\u00adfahrt', game: 'geo', opts: { kind: 'mix' } },
      // Weiterführend, bis in den Stoff der 2. Klasse
      { id: 'geo-europa', title: 'Reise durch Europa', game: 'geo', opts: { kind: 'europa' } },
    ],
  },
};

export const ISLAND_ORDER = ['lesen', 'schreiben', 'rechnen', 'programmieren', 'geo'];

/** Aufgelöste Stationen und die Station, in der sie aufgegangen sind: Ihre Sterne wandern dorthin mit. */
export const MERGED = {
  'rechnen-zehnerfreunde': 'rechnen-zahlenhaus',
  'rechnen-nachbarn': 'rechnen-zahlenseil',
  'rechnen-luecke': 'rechnen-familie',
};

/**
 * Stationen mit ganz neuen Aufgaben: Wer sie schon gelöst hat, fängt dort einmal von vorne an (js/engine/storage.js).
 * Je Überarbeitung ein eigener Eintrag; Einträge bleiben stehen, damit auch alte Sicherungen richtig ankommen.
 */
export const UEBERARBEITET = {
  'balloninsel-2': { insel: 'geo', stationen: ['geo-vonoben', 'geo-zimmer', 'geo-insel', 'geo-zeichen', 'geo-weg', 'geo-wegbild', 'geo-schulweg',
    'geo-tiere', 'geo-landschaft', 'geo-wo', 'geo-schweiz', 'geo-ballonfahrt'] },
};

export const AREA_NAMES = { strand: 'Strand', dschungel: 'Dschungel', hoehle: 'Höhle', vulkan: 'Vulkan', berge: 'Berge' };
export const MAX_PER_AREA = 7;

/**
 * Die Gebiete einer Insel mit ihren sichtbaren Stationen (leere Gebiete fallen weg, z. B. wenn
 * Teil 2 der Programmierinsel ausgeblendet ist). list: Stationen wie bei visibleStations.
 */
export function areasOf(isl, state) {
  const visible = visibleStations(isl, state);
  const starts = isl.areas.map(([id, first]) => ({ id, at: isl.stations.findIndex(s => s.id === first) }));
  return starts.map((a, k) => ({
    id: a.id, name: AREA_NAMES[a.id],
    list: visible.filter(s => s.idx >= a.at && (k + 1 >= starts.length || s.idx < starts[k + 1].at)),
  })).filter(a => a.list.length);
}

/** In welchem Gebiet liegt diese Station? */
export function areaOfStation(isl, stationIdx) {
  let id = isl.areas[0][0];
  for (const [aid, first] of isl.areas) if (isl.stations.findIndex(s => s.id === first) <= stationIdx) id = aid;
  return id;
}

/** Stationen, die mit den aktuellen Einstellungen gezeigt werden (idx = Platz in der vollen Liste). */
export function visibleStations(isl, state) {
  const caps = !!(state.settings && state.settings.caps);
  const part2 = part2Visible(state);
  return isl.stations.map((s, idx) => ({ ...s, idx })).filter(s => !(caps && s.lower) && !(s.part === 2 && !part2));
}

/**
 * Teil 2 der Programmierinsel (Steuerrad): von den Eltern ein- oder ausgeschaltet. Ohne Entscheidung der
 * Eltern erscheint er, sobald das Kind Teil 1 geschafft hat (oder dort schon gespielt hat).
 */
export function part2Visible(state) {
  const s = state.settings || {};
  if (s.progPart2 === true || s.progPart2 === false) return s.progPart2;
  const got = st => (state.stars || {})[st.id] > 0;
  const list = ISLANDS.programmieren.stations;
  return !!s.unlockAll || list.filter(st => st.part !== 2).every(got) || list.some(st => st.part === 2 && got(st));
}
