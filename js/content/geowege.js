// Wegnetze für die Balloninsel (Gebiet Dschungel). Handgebaut und so angelegt, dass es zu jedem Ziel
// genau einen Weg gibt (Baum) – dann ist jede Wegbeschreibung eindeutig. Gespiegelt und mit zufällig
// verteilten Orientierungspunkten entstehen daraus viele verschiedene Karten.
// Koordinaten im Kartenraster 800 × 520. Kanten: [von, nach, Kontrollpunkt, { bridge: t, side }].
import { shuffle, pick } from '../engine/util.js';

const WEGNETZE = {
  // Start unten links; Kreuzungen A, B, C; vier Ziele, eines hinter dem Fluss mit zwei weiteren Abzweigungen
  a: {
    nodes: { S: [90, 462], A: [230, 405], B: [300, 200], C: [600, 190], L1: [196, 110], L2: [700, 120], L3: [420, 450], L4: [720, 360] },
    edges: [
      ['S', 'A', [170, 450]], ['A', 'B', [250, 300], { side: 1 }], ['A', 'L3', [320, 440], { side: -1 }], ['B', 'L1', [240, 150], { side: -1 }],
      ['B', 'C', [450, 180], { bridge: 0.65 }], ['C', 'L2', [660, 140], { side: 1 }], ['C', 'L4', [680, 260], { side: 1 }],
    ],
    river: [470, -10, 440, 120, 500, 200, 560, 290, 520, 400, 480, 470, 520, 540],
    deco: [[60, 250, 0.6], [130, 330, 0.45, 1], [770, 480, 0.55], [600, 480, 0.5, 1]],
  },
  // Start unten in der Mitte; drei Wege ab der ersten Kreuzung, einer führt über eine Brücke
  b: {
    nodes: { S: [400, 488], A: [400, 390], D: [230, 310], E: [570, 310], L5: [400, 215], L1: [90, 190], L2: [270, 150], L3: [690, 110], L4: [720, 440] },
    edges: [
      ['S', 'A', [400, 440]], ['A', 'D', [320, 380], { side: -1 }], ['A', 'E', [480, 380], { side: 1 }], ['A', 'L5', [380, 300], { side: 1 }],
      ['D', 'L1', [140, 280], { side: -1 }], ['D', 'L2', [230, 220], { side: -1 }], ['E', 'L3', [600, 200], { bridge: 0.68 }], ['E', 'L4', [660, 360], { side: 1 }],
    ],
    river: [560, -10, 600, 110, 650, 170, 720, 230, 810, 220],
    deco: [[120, 450, 0.55], [700, 505, 0.5, 1], [40, 330, 0.5], [500, 120, 0.45, 1]],
  },
};

export const ORIENTIERUNG = ['palme', 'felsen', 'brunnen', 'kapelle', 'tanne', 'kuh'];
export const ZIELE = ['huette', 'turm', 'hoehle', 'zelt', 'schatz'];

/** Kanten mit Koordinaten aufbauen, gespiegelt nach flipX/flipY. */
function build(net, { flipX = false, flipY = false } = {}) {
  const fx = x => (flipX ? 800 - x : x), fy = y => (flipY ? 520 - y : y);
  const P = ([x, y]) => [fx(x), fy(y)];
  const nodes = Object.fromEntries(Object.entries(net.nodes).map(([k, p]) => [k, P(p)]));
  const edges = net.edges.map(([u, v, c, extra = {}], i) => ({
    id: 'e' + i, u, v, a: nodes[u], b: nodes[v], c: P(c), bridge: extra.bridge || 0,
    side: (extra.side || 1) * (flipX !== flipY ? -1 : 1),
  }));
  const river = net.river ? net.river.map((n, i) => (i % 2 ? fy(n) : fx(n))) : null;
  const deco = (net.deco || []).map(([x, y, s, k]) => [fx(x), flipY ? 540 - y : y, s, k]);
  return { nodes, edges, river, deco };
}

/** Punkt und Richtung auf einer Kante (quadratische Kurve a → c → b) an der Stelle t. */
export function onEdge(e, t) {
  const [ax, ay] = e.a, [bx, by] = e.b, [cx, cy] = e.c, u = 1 - t;
  return {
    x: u * u * ax + 2 * u * t * cx + t * t * bx,
    y: u * u * ay + 2 * u * t * cy + t * t * by,
    dx: 2 * u * (cx - ax) + 2 * t * (bx - cx),
    dy: 2 * u * (cy - ay) + 2 * t * (by - cy),
  };
}
export const edgeLen = e => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) * 1.05;
export const FUSS_R = 44;   // Halbmesser der Fussspuren
/**
 * Wo auf der Kante (0 = Kreuzung) die Fussspur liegt: neben Koko, aber noch vor der Mitte des Wegs.
 * Führt der Weg über eine Strasse, liegt sie drüben – so sieht man, ob es dort einen Fussgängerstreifen hat.
 */
export const fussT = (e, max = 0.55) => (e.cross ? 0.97 : Math.min(max, 118 / edgeLen(e)));

/**
 * Jeder Orientierungspunkt bekommt einen freien Platz neben seinem Weg: nicht unter Fussspuren, Zielen oder Koko,
 * nicht auf Wegen oder dem Fluss und deutlich näher am eigenen Weg als an jedem anderen.
 */
export function placeLandmarks(map) {
  const ts = Array.from({ length: 21 }, (_, i) => i / 20);
  const road = e => ts.map(t => onEdge(e, t));
  const forks = Object.keys(map.nodes).filter(n => neighbors(map, n).length > 2);
  // [x, y, Mindestabstand zur Bildmitte des Orientierungspunkts]
  const fixed = [
    ...map.edges.filter(e => forks.includes(e.u)).map(e => { const p = onEdge(e, fussT(e)); return [p.x, p.y, FUSS_R + 33]; }),
    ...Object.values(map.nodes).map(([x, y]) => [x, y, 62]),
    ...map.places.map(pl => [pl.x, pl.y - 26, 72]),
  ];
  if (map.river) for (let i = 0; i + 5 < map.river.length; i += 4) {
    const [ax, ay, cx, cy, bx, by] = map.river.slice(i, i + 6);
    fixed.push(...road({ a: [ax, ay], c: [cx, cy], b: [bx, by] }).map(p => [p.x, p.y, 58]));
  }
  const roads = new Map(map.edges.map(e => [e, road(e)]));
  const near = (pts, x, y) => Math.min(...pts.map(p => Math.hypot(p.x - x, p.y - y)));
  let worst = 0;
  for (const e of map.edges.filter(d => d.lm)) {
    let best = null;
    for (let t = 0.3; t <= 0.96; t += 0.06) for (const side of [1, -1]) for (const off of [52, 60, 70, 82]) {
      const p = onEdge(e, t), n = Math.hypot(p.dx, p.dy) || 1;
      const x = p.x - p.dy / n * off * side, y = p.y + p.dx / n * off * side;
      let bad = Math.max(0, 42 - x, x - 758, 42 - y, y - 478) * 3;
      for (const [fx, fy, min] of fixed) bad += Math.max(0, min - Math.hypot(fx - x, fy - y));
      const own = near(roads.get(e), x, y);
      bad += Math.max(0, 46 - own);
      for (const o of map.edges) if (o !== e) bad += Math.max(0, own + 24 - near(roads.get(o), x, y));
      const score = bad * 10 + off * 0.2 + Math.abs(t - 0.6) * 20;
      if (!best || score < best.score) best = { score, bad, x, y };
    }
    e.lx = best.x; e.ly = best.y;
    // Ein Plätzchen, das nur an diesem Weg hängt: So ist klar, zu welchem Weg der Brunnen gehört.
    e.an = roads.get(e).reduce((a, p) => (Math.hypot(p.x - best.x, p.y - best.y) < Math.hypot(a.x - best.x, a.y - best.y) ? p : a));
    fixed.push([best.x, best.y, 72]);
    worst = Math.max(worst, best.bad);
  }
  // Büsche und Blumen nur, wo sie nichts stören
  const lms = map.edges.filter(d => d.lm);
  map.deco = map.deco.filter(([x, y]) => near([...roads.values()].flat(), x, y - 12) > 48 && lms.every(l => Math.hypot(l.lx - x, l.ly - y + 12) > 66) && fixed.every(([fx, fy]) => Math.hypot(fx - x, fy - y + 12) > 56));
  return worst;
}

export const edgeOf = (map, u, v) => map.edges.find(e => (e.u === u && e.v === v) || (e.u === v && e.v === u));
export const neighbors = (map, n) => map.edges.filter(e => e.u === n || e.v === n).map(e => (e.u === n ? e.v : e.u));

/** Weg im Baum vom Start zum Ziel (Breitensuche). */
export function routeTo(map, from, to) {
  const prev = { [from]: null }, queue = [from];
  while (queue.length) {
    const n = queue.shift();
    if (n === to) break;
    for (const m of neighbors(map, n)) if (!(m in prev)) { prev[m] = n; queue.push(m); }
  }
  const path = [];
  for (let n = to; n !== null && n !== undefined; n = prev[n]) path.unshift(n);
  return path;
}

/** Wie viele Kreuzungen (Knoten mit Wahl) auf dem Weg liegen. */
export function forksOn(map, route) {
  return route.slice(0, -1).filter((n, i) => neighbors(map, n).filter(m => m !== route[i - 1]).length > 1).length;
}

/**
 * Eine fertige Wegkarte: Orientierungspunkte zufällig verteilt, Ziele an den Enden.
 * forks: wie viele Kreuzungen der Weg haben soll. Jedes Ding gibt es auf der Karte nur einmal.
 */
export function makeWegKarte({ forks }) {
  for (let tries = 0; tries < 60; tries++) {
    const net = forks >= 3 ? WEGNETZE.a : WEGNETZE[pick(['a', 'b'])];
    const map = build(net, { flipX: Math.random() < 0.5, flipY: Math.random() < 0.3 });
    const leaves = Object.keys(map.nodes).filter(n => n !== 'S' && neighbors(map, n).length === 1);
    const goal = shuffle(leaves).find(l => forksOn(map, routeTo(map, 'S', l)) === forks);
    if (!goal) continue;
    const dests = shuffle(ZIELE);
    map.places = leaves.map((l, i) => ({ k: dests[i], node: l, x: map.nodes[l][0], y: map.nodes[l][1] }));
    const lms = shuffle(ORIENTIERUNG);
    map.edges.filter(e => e.u !== 'S' && !e.bridge).forEach((e, i) => { e.lm = lms[i % lms.length]; });
    map.start = 'S';
    map.route = routeTo(map, 'S', goal);
    map.goal = goal;
    map.form = `${net === WEGNETZE.a ? 'a' : 'b'} ${map.route.join('')}`;   // zum Vergleichen: gleicher Laufweg?
    map.eng = placeLandmarks(map);   // 0 = alles frei
    if (map.eng > 6 && tries < 40) continue;
    return map;
  }
  return null;
}

/**
 * Was Koko sagt und welche Bildkarten oben stehen: Orientierungspunkte, Brücken, das Ziel.
 * geheim: Das Ziel wird nicht genannt („Was findest du dort?“) – sonst genügt es, sich das letzte Wort zu merken.
 */
export function describe(map, { geheim = false } = {}) {
  const items = [];
  for (let i = 1; i < map.route.length; i++) {
    const e = edgeOf(map, map.route[i - 1], map.route[i]);
    if (e.bridge) items.push({ k: 'bruecke', say: 'geo_weg_bruecke', edge: e.id });
    else if (e.lm) items.push({ k: e.lm, say: 'geo_weg_mit_' + e.lm, edge: e.id });
  }
  const dest = goalOf(map);
  items.push(geheim ? { k: 'frage', say: 'geo_weg_was', node: map.goal } : { k: dest, say: 'geo_weg_bis_' + dest, node: map.goal });
  return items;
}

/** Was am Ziel steht. */
export const goalOf = map => map.places.find(p => p.node === map.goal).k;

/**
 * Die falsche Bildkarte für „Wie ging der Weg?“: etwas auf der Karte, das deutlich weiter weg vom Weg steht als die
 * Orientierungspunkte daran – sonst wäre „Da sind wir nicht vorbeigekommen“ ungerecht. nah: das Nächste davon, sonst das Fernste.
 */
export function strayCard(map, nah) {
  const way = map.route.slice(1).flatMap((n, i) => { const e = edgeOf(map, map.route[i], n); return Array.from({ length: 21 }, (_, k) => onEdge(e, k / 20)); });
  const dist = (x, y) => Math.min(...way.map(p => Math.hypot(p.x - x, p.y - y)));
  const used = new Set(describe(map).map(it => it.k));
  const far = [...map.edges.filter(e => e.lm).map(e => ({ k: e.lm, d: dist(e.lx, e.ly) })), ...map.places.map(p => ({ k: p.k, d: dist(p.x, p.y - 26) }))]
    .filter(c => !used.has(c.k) && c.d > 115).sort((a, b) => a.d - b.d);
  return far.length ? (nah ? far[0] : far[far.length - 1]).k : null;
}

/* ---------- Kreuzwege: links, rechts, geradeaus – aus der Sicht dessen, der geht ---------- */

const SPALTEN = [125, 262, 400, 538, 675], REIHEN = [125, 260, 395];
const RICHTUNGEN = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // hinauf, nach rechts, hinunter, nach links (im Uhrzeigersinn)
export const ABBIEGEN = ['links', 'gerade', 'rechts'];

/**
 * Ein Weg mit so vielen Kreuzungen, wie n sagt. An jeder gehen mindestens zwei Wege ab (links, geradeaus, rechts), und jeder
 * endet bei etwas – sonst verriete sich der richtige. abwaerts: Der erste Schritt geht nicht nach oben,
 * damit links und rechts nicht dasselbe sind wie auf dem Bildschirm.
 */
export function makeKreuzwege(n, abwaerts = false) {
  // Aus vielen Karten die, auf der auch die falschen Wege am häufigsten weitergehen, dann die mit den meisten Abzweigungen
  const wert = m => m.weiter * 10 + m.edges.length;
  return Array.from({ length: 40 }, () => kreuzwege(n, abwaerts)).sort((a, b) => wert(b) - wert(a))[0];
}
function kreuzwege(n, abwaerts) {
  for (;;) {
    const key = (c, r) => c + ',' + r, frei = (c, r) => c >= 0 && c < 5 && r >= 0 && r < 3;
    let c = Math.floor(Math.random() * 5), r = Math.floor(Math.random() * 3);
    let d = Math.floor(Math.random() * 4);
    if (abwaerts && d === 0) continue;
    const route = [[c, r]], dirs = [], turns = [];
    let ok = true;
    for (let i = 0; i <= n && ok; i++) {
      if (i) { const t = pick([-1, 0, 1]); d = (d + t + 4) % 4; turns.push(ABBIEGEN[t + 1]); }
      c += RICHTUNGEN[d][0]; r += RICHTUNGEN[d][1];
      if (!frei(c, r) || route.some(([a, b]) => a === c && b === r)) ok = false;
      route.push([c, r]); dirs.push(d);
    }
    // Abwechslung: nicht dreimal dasselbe, nicht nur geradeaus und möglichst beide Seiten
    if (!ok || turns.filter(t => t !== 'gerade').length < Math.min(2, n - 1) || (n > 2 && !(turns.includes('links') && turns.includes('rechts'))) || turns.some((t, i) => i > 1 && t === turns[i - 1] && t === turns[i - 2])) continue;
    const id = ([a, b]) => key(a, b), xy = ([a, b]) => [SPALTEN[a], REIHEN[b]];
    const belegt = new Set(route.map(id)), nodes = {}, edges = [], enden = [];
    route.forEach(p => { nodes[id(p)] = xy(p); });
    const kante = (u, v) => { const a = nodes[u], b = nodes[v]; edges.push({ id: 'k' + edges.length, u, v, a, b, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bridge: 0 }); };
    for (let i = 1; i < route.length; i++) kante(id(route[i - 1]), id(route[i]));
    let gabel = true;
    for (let i = 1; i < route.length - 1; i++) {
      let wahl = 1;
      for (const t of shuffle([-1, 0, 1])) {
        const e = (dirs[i - 1] + t + 4) % 4;
        if (e === dirs[i]) continue;
        const [a, b] = [route[i][0] + RICHTUNGEN[e][0], route[i][1] + RICHTUNGEN[e][1]], k = key(a, b);
        if (belegt.has(k) || !frei(a, b)) continue;
        belegt.add(k);
        nodes[k] = xy([a, b]);
        enden.push(k);
        kante(id(route[i]), k);
        wahl++;
      }
      if (wahl < 2) gabel = false;
    }
    if (!gabel || !enden.length) continue;
    // Falsche Wege führen, wo Platz ist, ebenfalls zu einer Kreuzung oder um eine Ecke – sonst verriete sich der richtige,
    // weil nur er weitergeht. weiter: bei wie vielen Kreuzungen (ohne die letzte) das gelingt.
    let weiter = 0;
    for (const p of route.slice(1, -2)) {
      for (const k of shuffle(enden.filter(e => edges.some(x => x.u === id(p) && x.v === e)))) {
        const [a, b] = k.split(',').map(Number);
        const neu = shuffle(RICHTUNGEN).map(([x, y]) => [a + x, b + y]).filter(([x, y]) => frei(x, y) && !belegt.has(key(x, y))).slice(0, 2);
        if (!neu.length) continue;
        enden.splice(enden.indexOf(k), 1);
        for (const [x, y] of neu) { const m = key(x, y); belegt.add(m); nodes[m] = xy([x, y]); enden.push(m); kante(k, m); }
        weiter++;
        break;
      }
    }
    // Am Ziel und an den anderen Enden steht je etwas anderes.
    const goal = id(route[route.length - 1]), dinge = shuffle(ZIELE), rest = shuffle(ORIENTIERUNG);
    const map = { nodes, edges, river: null, start: id(route[0]), route: route.map(id), goal, turns, kreuz: true, weiter };
    map.places = [goal, ...enden].map((k, i) => ({ k: dinge[i] || rest[i - dinge.length], node: k, x: nodes[k][0], y: nodes[k][1] }));
    const punkte = [...Object.values(nodes), ...edges.map(e => e.c)];
    map.deco = [[190, 195, 0.5], [330, 330, 0.45, 1], [470, 190, 0.45, 1], [608, 330, 0.5], [735, 480, 0.5], [60, 480, 0.45, 1], [60, 50, 0.45], [740, 50, 0.45, 1]]
      .filter(([x, y]) => punkte.every(([a, b]) => Math.hypot(a - x, b - y) > 62));
    return map;
  }
}

/** „Geh nach links. Dann geradeaus. …“ – eine Anweisung je Kreuzung, zum Schluss die Frage, was dort steht. */
export function describeKreuz(map) {
  const items = map.turns.map((t, i) => ({ k: t, say: (i ? 'geo_dann_' : 'geo_geh_') + t, edge: edgeOf(map, map.route[i + 1], map.route[i + 2]).id }));
  return [...items, { k: 'frage', say: 'geo_weg_was', node: map.goal }];
}

/** Wohin es von prev über cur nach next geht: links, gerade oder rechts. */
export function abbiegen(map, prev, cur, next) {
  const [p, c, n] = [prev, cur, next].map(k => map.nodes[k]);
  const x = (c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0]);
  return Math.abs(x) < 1 ? 'gerade' : x > 0 ? 'rechts' : 'links';
}

/* ---------- Quartier für den Schulweg: neun Häuserblöcke, Strassen dazwischen ---------- */

export const QUARTIER = { w: 224, h: 130, strasse: 56, rand: 8 };
const blockXY = b => [QUARTIER.rand + (b % 3) * (QUARTIER.w + QUARTIER.strasse), QUARTIER.rand + Math.floor(b / 3) * (QUARTIER.h + QUARTIER.strasse)];
/** Wo in einem Block das Gebäude steht und wo Koko. */
export const blockPlatz = b => { const [x, y] = blockXY(b); return { x, y, haus: [x + 100, y + 44], koko: [x + 100, y + 98] }; };

/** Alle zwölf Stellen, an denen man von einem Block zum nächsten kommt – mit Fussgängerstreifen, Baustelle oder nichts. */
const STELLEN = Array.from({ length: 9 }, (_, b) => {
  const { x, y } = blockPlatz(b), out = [];
  if (b % 3 < 2) out.push({ id: `s${b}-${b + 1}`, u: b, v: b + 1, x: x + QUARTIER.w + QUARTIER.strasse / 2, y: y + 98, quer: true });
  if (b < 6) out.push({ id: `s${b}-${b + 3}`, u: b, v: b + 3, x: x + 178, y: y + QUARTIER.h + QUARTIER.strasse / 2, quer: false });
  return out;
}).flat();

/**
 * Über welche Streifen kommt man mit möglichst wenig Strassen vom Start zur Schule, mit allen Besorgungen? (Breitensuche)
 * direkt: ohne vorher schon an der Schule vorbeizukommen.
 */
export function kuerzester(streifen, start, ziel, holen, besorgt = [], direkt = false) {
  const alle = (1 << holen.length) - 1, bit = b => holen.reduce((m, h, i) => (h === b ? m | (1 << i) : m), 0);
  const s0 = [start, besorgt.reduce((m, b) => m | bit(b), bit(start))], seen = new Map([[s0.join(), null]]), q = [s0];
  while (q.length) {
    const s = q.shift(), [b, m] = s;
    if (b === ziel && m === alle) { const weg = []; for (let k = s.join(); seen.get(k); k = seen.get(k)[0]) weg.unshift(seen.get(k)[1]); return weg; }
    for (const e of streifen) {
      if (e.u !== b && e.v !== b) continue;
      const n = e.u === b ? e.v : e.u, t = [n, m | bit(n)];
      if (direkt && n === ziel && t[1] !== alle) continue;
      if (!seen.has(t.join())) { seen.set(t.join(), [s.join(), e]); q.push(t); }
    }
  }
  return null;
}
const luftlinie = (a, b) => Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3));

/**
 * Ein Quartier-Rätsel. max: So oft muss man mindestens über die Strasse – und mehr ist nicht erlaubt.
 * holen: Besorgungen unterwegs · umweg: Der gerade Weg geht nicht auf · baustelle: Ein Streifen auf dem kürzesten Weg ist gesperrt.
 */
export function makeQuartier({ max, holen = [], umweg = false, baustelle = false }) {
  for (let versuch = 0; versuch < 20000; versuch++) {
    const frei = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const start = frei.pop(), ziel = frei.pop(), orte = Object.fromEntries(holen.map(k => [k, frei.pop()]));
    const stops = holen.map(k => orte[k]);
    if (luftlinie(start, ziel) < 2) continue;
    const mit = shuffle(STELLEN).slice(0, 8 + (versuch % 2));
    let gesperrt = null;
    const vorher = kuerzester(mit, start, ziel, stops);
    if (!vorher) continue;
    let offen = mit;
    if (baustelle) { gesperrt = pick(vorher); offen = mit.filter(e => e !== gesperrt); }
    const weg = kuerzester(offen, start, ziel, stops);
    if (!weg || weg.length !== max || (baustelle && weg.length <= vorher.length)) continue;
    // Umweg: Wer nur auf die Schule zuläuft, kommt nicht mit so wenig Strassen durch.
    if (umweg && weg.length < luftlinie(start, ziel) + 2) continue;
    // Mit Besorgungen muss man wirklich planen: Der direkte Weg zur Schule führt nicht schon überall vorbei.
    if (holen.length && kuerzester(offen, start, ziel, []).length === max) continue;
    // Der richtige Weg führt nie zu früh an der Schule vorbei – „zuerst Brot“ klänge dort wie ein Fehler.
    const gut = kuerzester(offen, start, ziel, stops, [], true);
    if (!gut || gut.length !== max) continue;
    // Bei zwei Besorgungen kommt es auf die Reihenfolge an, und schon am Anfang gibt es eine Wahl.
    const lang = folge => [...folge, ziel].reduce(([n, von], nach) => [n + kuerzester(offen, von, nach, []).length, nach], [0, start])[0];
    if (stops.length === 2 && lang(stops) === lang([...stops].reverse())) continue;
    if (offen.filter(e => e.u === start || e.v === start).length < 2) continue;
    const deko = shuffle(['kapelle', 'brunnen', 'haeuser', 'park', 'haeuser', 'park']);
    const bloecke = Array.from({ length: 9 }, (_, b) => (b === start ? 'haus' : b === ziel ? 'schule' : holen.find(k => orte[k] === b) || deko.pop() || 'haeuser'));
    return { start, ziel, orte, holen, max, bloecke, stellen: STELLEN.map(e => ({ ...e, art: e === gesperrt ? 'baustelle' : offen.includes(e) ? 'streifen' : '' })) };
  }
  return null;
}
