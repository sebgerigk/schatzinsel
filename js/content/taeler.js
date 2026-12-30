// Drei Täler für „Berg, See und Fluss“ und „Wo ist Koko?“. Alles steht in Kartenkoordinaten (800 × 520, von oben,
// y wächst nach vorne); js/art/taeler.js zeichnet daraus das Bild, die Ansicht von oben und die Karte mit Zeichen.
// Gespiegelt werden aus den dreien sechs. Die Berge liegen immer hinten, sonst verdecken sie im Bild das Tal.
//
// weg: der Weg vor und nach der Brücke (er führt immer genau darüber) · bruecke: wo auf dem Fluss (0 bis 1).
// orte: Stellen, an denen Koko stehen kann. bei: die zwei Dinge daneben (sie leuchten als Hilfe) ·
// seite: das Ding, von dem es zwei Seiten gibt – die Orte mit gleicher Seite sind Zwillinge.

export const TAL_DINGE = ['berg', 'wald', 'see', 'fluss', 'dorf', 'bruecke'];

const TAELER = [
  { // Berge hinten links, Wald hinten rechts, Dorf vorne rechts; der Fluss mündet in den See
    berg: [[110, 96, 66], [232, 84, 60], [336, 128, 44], [168, 196, 42]],
    wald: [[590, 70], [650, 60], [715, 78], [762, 118], [612, 128], [676, 122], [735, 170], [600, 186], [660, 192]],
    see: [420, 424, 104, 58],
    fluss: [[236, 170], [262, 240], [306, 300], [340, 348], [384, 386]],
    dorf: [[640, 372], [708, 352], [752, 404], [664, 440], [730, 466]],
    weg: [[[612, 356], [520, 306], [410, 296]], [[200, 326], [110, 344], [-140, 420]]],
    bruecke: 0.52,
    orte: [
      { id: 'see-dorf', x: 566, y: 430, bei: ['see', 'dorf'], seite: 'see' },
      { id: 'see-fern', x: 262, y: 458, bei: ['see', 'fluss'], seite: 'see' },
      { id: 'bruecke-berg', x: 190, y: 316, bei: ['bruecke', 'berg'], seite: 'fluss' },
      { id: 'bruecke-wald', x: 410, y: 286, bei: ['bruecke', 'see'], seite: 'fluss' },
      { id: 'wald-berg', x: 498, y: 142, bei: ['wald', 'berg'], seite: 'wald' },
      { id: 'wald-dorf', x: 640, y: 272, bei: ['wald', 'dorf'], seite: 'wald' },
    ],
  },
  { // See hinten links, Berge hinten rechts; der Fluss fliesst aus dem See nach vorne, der Wald steht vorne rechts
    berg: [[690, 92, 66], [574, 78, 56], [476, 116, 44], [640, 196, 42]],
    wald: [[600, 372], [664, 356], [728, 380], [764, 430], [616, 432], [680, 426], [640, 482], [712, 480]],
    see: [196, 138, 118, 56],
    fluss: [[292, 172], [340, 226], [390, 300], [408, 390], [398, 530]],
    dorf: [[92, 352], [164, 372], [226, 346], [116, 428], [196, 442]],
    weg: [[[246, 380], [310, 350]], [[500, 300], [620, 288], [940, 250]]],
    bruecke: 0.5,
    orte: [
      { id: 'bruecke-dorf', x: 306, y: 356, bei: ['bruecke', 'dorf'], seite: 'fluss' },
      { id: 'bruecke-wald', x: 496, y: 300, bei: ['bruecke', 'wald'], seite: 'fluss' },
      { id: 'see-dorf', x: 172, y: 254, bei: ['see', 'dorf'], seite: 'see' },
      { id: 'see-berg', x: 372, y: 118, bei: ['see', 'berg'], seite: 'see' },
      { id: 'wald-fluss', x: 510, y: 470, bei: ['wald', 'fluss'], seite: 'wald' },
      { id: 'wald-berg', x: 690, y: 286, bei: ['wald', 'berg'], seite: 'wald' },
    ],
  },
  { // Berge hinten in der Mitte, Wald links, See rechts, Dorf vorne rechts; der Fluss fliesst zwischen Wald und See
    berg: [[384, 86, 64], [262, 98, 54], [496, 118, 46], [140, 80, 48]],
    wald: [[80, 250], [138, 232], [196, 252], [92, 312], [156, 298], [210, 318], [122, 362], [186, 368]],
    see: [628, 252, 112, 56],
    fluss: [[396, 158], [432, 236], [400, 320], [346, 400], [330, 530]],
    dorf: [[562, 436], [628, 418], [694, 442], [596, 492], [668, 496]],
    weg: [[[536, 440], [456, 410]], [[270, 392], [170, 430], [-140, 440]]],
    bruecke: 0.62,
    orte: [
      { id: 'bruecke-wald', x: 266, y: 402, bei: ['bruecke', 'wald'], seite: 'fluss' },
      { id: 'bruecke-dorf', x: 462, y: 402, bei: ['bruecke', 'dorf'], seite: 'fluss' },
      { id: 'see-berg', x: 616, y: 152, bei: ['see', 'berg'], seite: 'see' },
      { id: 'see-dorf', x: 632, y: 354, bei: ['see', 'dorf'], seite: 'see' },
      { id: 'wald-berg', x: 142, y: 172, bei: ['wald', 'berg'], seite: 'wald' },
      { id: 'wald-fluss', x: 116, y: 452, bei: ['wald', 'bruecke'], seite: 'wald' },
    ],
  },
];
export const TAL_ANZAHL = TAELER.length;

/** Ein Tal, auf Wunsch links und rechts vertauscht. */
export function tal(nr, flip = false) {
  const d = TAELER[nr];
  const fx = flip ? x => 800 - x : x => x;
  const pts = list => list.map(([x, ...rest]) => [fx(x), ...rest]);
  return {
    nr, flip, bruecke: d.bruecke, see: [fx(d.see[0]), ...d.see.slice(1)],
    berg: pts(d.berg), wald: pts(d.wald), fluss: pts(d.fluss), dorf: pts(d.dorf), weg: d.weg.map(pts),
    orte: d.orte.map(o => ({ ...o, x: fx(o.x) })),
  };
}

/** Wald und Dorf tauschen ihren Platz (für „Welches Tal zeigt die Karte?“). */
export function vertauscht(land) {
  const mitte = l => l.reduce((m, p) => [m[0] + p[0] / l.length, m[1] + p[1] / l.length], [0, 0]);
  const [w, d] = [mitte(land.wald), mitte(land.dorf)], schieb = (l, a, b) => l.map(([x, y]) => [x - a[0] + b[0], Math.max(66, Math.min(486, y - a[1] + b[1]))]);
  return { ...land, wald: schieb(land.wald, w, d), dorf: schieb(land.dorf, d, w) };
}

/**
 * Fragen zu den Tälern, bei denen die Karte eine klare Antwort gibt (nachgemessen: Mitte zu Mitte und Rand zu Rand).
 * [Frage, richtige Antwort, die genannten Antworten]
 */
export const TAL_FRAGEN = [
  { nah: [['nah_wald', 'dorf'], ['nah_see', 'dorf']], weit: [['weit_berg', 'dorf'], ['weit_dorf', 'berg']], fluss: [['seite_wald', 'dorf'], ['quelle', 'berg', 'geo_fluss_berg_see']] },
  { nah: [['nah_wald', 'berg'], ['nah_dorf', 'see']], weit: [['weit_berg', 'dorf'], ['weit_see', 'wald']], fluss: [['seite_wald', 'berg'], ['seite_dorf', 'see'], ['quelle', 'see', 'geo_fluss_aus_see']] },
  { nah: [['nah_wald', 'berg'], ['nah_dorf', 'see']], weit: [['weit_berg', 'dorf'], ['weit_see', 'wald']], fluss: [['seite_dorf', 'see'], ['quelle', 'berg', 'geo_fluss_berg']] },
];
/** Welche Dinge Koko in der Frage nennt – nur Tipps darauf zählen. */
export const GENANNT = {
  nah_wald: ['berg', 'see', 'dorf'], nah_see: ['berg', 'wald', 'dorf'], nah_dorf: ['berg', 'wald', 'see'],
  weit_berg: ['wald', 'see', 'dorf'], weit_see: ['berg', 'wald', 'dorf'], weit_dorf: ['berg', 'wald', 'see'],
  seite_wald: ['berg', 'dorf'], seite_dorf: ['wald', 'see'], quelle: ['berg', 'see', 'wald', 'dorf'],
};
