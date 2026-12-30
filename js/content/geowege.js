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
 * forks: wie viele Kreuzungen der Weg haben soll · lockvogel: der erste Orientierungspunkt steht auch an einem falschen Abzweig.
 */
export function makeWegKarte({ forks, lockvogel = false }) {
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
    if (lockvogel) {
      const first = edgeOf(map, map.route[1], map.route[2]);
      const sibling = map.edges.find(e => e !== first && !e.bridge && (e.u === map.route[1] || e.v === map.route[1]) && e.u !== 'S');
      if (!first.lm || !sibling) continue;
      sibling.lm = first.lm;
    }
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
    else if (e.lm) items.push({ k: e.lm, say: 'geo_weg_vorbei_' + e.lm, edge: e.id });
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

/* ---------- Quartier für den Schulweg (ein Plan, auch gespiegelt; die Aufgaben wechseln) ---------- */

const QUARTIER = {
  nodes: { H: [150, 440], a: [300, 440], b: [490, 440], c: [300, 350], d: [490, 350], e: [300, 200], f: [490, 200], S: [650, 160] },
  // cross: Kante führt über eine Strasse (X1 … X5)
  edges: [['H', 'a'], ['a', 'b', 'X1'], ['a', 'c'], ['b', 'd'], ['c', 'd', 'X2'], ['c', 'e', 'X3'], ['d', 'f', 'X4'], ['e', 'f', 'X5'], ['f', 'S']],
  // Bäckerei und Spielplatz stehen an einer Ecke direkt am Weg: „vorbei“ und „bis zur“ stimmen beide.
  places: [['haus', 'H', 150, 440], ['schule', 'S', 650, 160], ['spielplatz', 'b', 578, 474], ['baeckerei', 'e', 220, 204]],
};
/** Bis hierhin (0 = Trottoir) geht Koko am Strassenrand, bevor es über die Strasse geht. */
export const STRASSENRAND = 0.2;

export function makeQuartier({ zebras, route }, flip = false) {
  const fx = x => (flip ? 800 - x : x);
  const nodes = Object.fromEntries(Object.entries(QUARTIER.nodes).map(([k, [x, y]]) => [k, [fx(x), y]]));
  const edges = QUARTIER.edges.map(([u, v, cross], i) => {
    const a = nodes[u], b = nodes[v];
    return { id: cross || 'w' + i, u, v, a, b, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cross: !!cross, zebra: !!cross && zebras.includes(cross) };
  });
  const places = QUARTIER.places.map(([k, node, x, y]) => ({ k, node, x: fx(x), y }));
  return { nodes, edges, places, start: 'H', route, goal: route[route.length - 1], flip };
}

/** Wegbeschreibung im Quartier: Fussgängerstreifen oder das, woran der Weg vorbeiführt, dann das Ziel. */
export function describeQuartier(map, vorbei = null) {
  const items = [];
  for (let i = 1; i < map.route.length; i++) {
    const e = edgeOf(map, map.route[i - 1], map.route[i]);
    if (vorbei) { if (map.places.some(p => p.k === vorbei && p.node === map.route[i])) items.push({ k: vorbei, say: 'geo_weg_vorbei_' + vorbei, node: map.route[i] }); }
    else if (e.zebra) items.push({ k: 'streifen', say: 'geo_weg_streifen', edge: e.id });
  }
  const dest = goalOf(map);
  items.push({ k: dest, say: 'geo_weg_bis_' + dest, node: map.goal });
  return items;
}

const UNTEN = ['H', 'a', 'b', 'd', 'f', 'S'], OBEN = ['H', 'a', 'c', 'e', 'f', 'S'], ALLE = ['X1', 'X3', 'X4', 'X5'];
export const QUARTIER_WEGE = {
  spielplatz: { route: ['H', 'a', 'b'], zebras: ['X1'] },
  baeckerei: { route: ['H', 'a', 'c', 'e'], zebras: ['X3'] },
  // Zur Schule führt nur eine Reihe von Fussgängerstreifen …
  unten: { route: UNTEN, zebras: ['X1', 'X4'] },
  oben: { route: OBEN, zebras: ['X3', 'X5'] },
  // … oder es gibt überall welche, und das Kind muss zuhören, woran der Weg vorbeiführt.
  'am-spielplatz': { route: UNTEN, zebras: ALLE, vorbei: 'spielplatz' },
  'an-der-baeckerei': { route: OBEN, zebras: ALLE, vorbei: 'baeckerei' },
};
