export type P = [number, number];
export type Mode = 'run' | 'walk' | 'bike';
export type Graph = { pos: P[]; adj: [number, number, number?][][] };
export type Result = { path: P[]; km: number; score: number; scale: number; name?: string; center?: P; angle?: number; target?: P[]; gaps?: P[][]; up?: number; uturns?: number; crossings?: number; rough?: number; quality?: number };
const M = 111320;
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const length = (l: P[]) => l.slice(1).reduce((s, p, i) => s + dist(l[i], p), 0);
export const toXY = ([la, lo]: P, c: P): P => [(lo - c[1]) * M * Math.cos(c[0] * Math.PI / 180), (la - c[0]) * M];
export const toLL = ([x, y]: P, c: P): P => [c[0] + y / M, c[1] + x / (M * Math.cos(c[0] * Math.PI / 180))];

export function resample(l: P[], step: number): P[] {
  const out: P[] = [l[0]];
  for (let i = 1; i < l.length; i++) {
    const n = Math.max(1, Math.ceil(dist(l[i - 1], l[i]) / step));
    for (let k = 1; k <= n; k++)
      out.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / n]);
  }
  return out;
}

export function place(shape: P[], meters: number): P[] {
  const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const k = meters / length(shape);
  return shape.map(([x, y]) => [(x - cx) * k, (cy - y) * k]);
}

function segDist(p: P, a: P, b: P) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return dist(p, [a[0] + t * dx, a[1] + t * dy]);
}
export const lineDist = (p: P, l: P[]) => l.slice(1).reduce((m, q, i) => Math.min(m, segDist(p, l[i], q)), Infinity);

function search(g: Graph, from: number, targets: number[], a: P, b: P, max: number, pull = 40) {
  const cost = new Map([[from, 0]]), prev = new Map<number, number>();
  const heap: [number, number][] = [[0, from]], left = new Set(targets);
  while (heap.length && left.size) {
    const [c, n] = heap[0], last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let j = 2 * i + 1;
        if (j >= heap.length) break;
        if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
        if (heap[j][0] >= last[0]) break;
        heap[i] = heap[j]; i = j;
      }
      heap[i] = last;
    }
    if (c > cost.get(n)!) continue;
    left.delete(n);
    for (const [m, len, q = 1] of g.adj[n]) {
      const mid: P = [(g.pos[n][0] + g.pos[m][0]) / 2, (g.pos[n][1] + g.pos[m][1]) / 2];
      const d = c + len * (1 + segDist(mid, a, b) / pull) * (1.3 - 0.3 * q);
      if (d > max || d >= (cost.get(m) ?? Infinity)) continue;
      cost.set(m, d); prev.set(m, n);
      let i = heap.length;
      heap.push([d, m]);
      while (i && heap[(i - 1) >> 1][0] > d) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
      heap[i] = [d, m];
    }
  }
  return { cost, prev };
}
const trace = (prev: Map<number, number>, from: number, to: number) => {
  const p = [to];
  while (p[0] !== from) p.unshift(prev.get(p[0])!);
  return p;
};

export function prune(ids: number[], g: Graph, max = 300) {
  const out: number[] = [], along: number[] = [];
  for (const n of ids) {
    const seen = out.lastIndexOf(n), last = out.length - 1;
    const here = last < 0 ? 0 : along[last] + dist(g.pos[out[last]], g.pos[n]);
    if (seen >= 0 && here - along[seen] <= max) { out.length = along.length = seen + 1; continue; }
    out.push(n); along.push(here);
  }
  return out;
}

export function weak(target: P[], path: P[], limit = 90) {
  const out: P[][] = [];
  let run: P[] = [];
  for (const p of [...resample(target, 30), null]) {
    if (p && lineDist(p, path) > limit) run.push(p);
    else { if (run.length > 1) out.push(run); run = []; }
  }
  return out;
}

function largest(g: Graph) {
  const links = g.adj.map(a => a.map(([m]) => m));
  g.adj.forEach((a, n) => a.forEach(([m]) => links[m].push(n)));
  const seen = new Set<number>();
  let best: number[] = [];
  for (let s = 0; s < links.length; s++) {
    if (seen.has(s)) continue;
    const group = [s]; seen.add(s);
    for (let i = 0; i < group.length; i++)
      for (const m of links[group[i]]) if (!seen.has(m)) { seen.add(m); group.push(m); }
    if (group.length > best.length) best = group;
  }
  return new Set(best);
}

export function solve(g: Graph, target: P[], closed: boolean, step = 70, pull = 40) {
  const pts = resample(target, step);
  const main = largest(g);
  const layers = pts.map(p => {
    const near = g.pos.map((q, i) => [dist(p, q), i]).filter(([d, i]) => d < 250 && main.has(i)).sort((a, b) => a[0] - b[0]);
    return near.filter((_, i) => i % 2 === 0).slice(0, 6);
  });
  if (layers.some(l => !l.length)) throw new Error('Une partie du dessin n’a aucune voie à moins de 250 m. Déplacez-le.');
  let score = layers[0].map(([d]) => d * 4);
  const back: { from: number; path: number[] }[][] = [];
  for (let i = 1; i < pts.length; i++) {
    const next = layers[i].map(() => Infinity), choice: { from: number; path: number[] }[] = [];
    layers[i - 1].forEach(([, u], a) => {
      if (!isFinite(score[a])) return;
      const goals = layers[i].map(c => c[1]);
      let r = search(g, u, goals, pts[i - 1], pts[i], 12 * step + 1500, pull);
      if (!goals.some(v => r.cost.has(v))) r = search(g, u, goals, pts[i - 1], pts[i], Infinity, pull);
      layers[i].forEach(([d, v], b) => {
        const c = score[a] + (r.cost.get(v) ?? Infinity) + d * 4;
        if (c < next[b]) { next[b] = c; choice[b] = { from: a, path: trace(r.prev, u, v) }; }
      });
    });
    if (next.every(c => !isFinite(c))) throw new Error('Réseau discontinu dans cette zone (rivière, voie ferrée…). Déplacez le dessin.');
    score = next; back.push(choice);
  }
  let k = score.indexOf(Math.min(...score));
  let ids: number[] = [layers[pts.length - 1][k][1]];
  for (let i = back.length - 1; i >= 0; i--) {
    ids = [...back[i][k].path.slice(0, -1), ...ids];
    k = back[i][k].from;
  }
  if (closed && ids[0] !== ids[ids.length - 1]) {
    const end = ids[ids.length - 1], r = search(g, end, [ids[0]], pts[pts.length - 1], pts[0], Infinity);
    if (!r.cost.has(ids[0])) throw new Error('Impossible de refermer la boucle.');
    ids.push(...trace(r.prev, end, ids[0]).slice(1));
  }
  const path = prune(ids, g).map(i => g.pos[i]);
  if (path.length < 2) throw new Error('Dessin trop petit pour ce réseau.');
  return { path, score: fidelity(target, path), ...metrics(prune(ids, g), g) };
}

export function fidelity(target: P[], path: P[]) {
  const mean = (a: P[], b: P[]) => { const s = resample(a, 30); return s.reduce((t, p) => t + lineDist(p, b), 0) / s.length; };
  const size = length(target) / 4;
  const err = (mean(path, target) + mean(target, path)) / 2;
  return Math.round(Math.max(0, 1 - err / (0.15 * size)) * 100);
}

export const meters = (shape: P[], radius: number) =>
  radius * 0.95 * length(shape) / Math.max(...place(shape, length(shape)).map(p => Math.hypot(...p)));

export function spots<T extends { target: P[] }>(g: Graph, list: T[], keep = 4) {
  const nodes = g.pos.filter((_, i) => g.adj[i].length);
  const gap = (t: P[]) => {
    const s = resample(t, 150);
    return s.reduce((sum, p) => sum + Math.sqrt(nodes.reduce((m, q) => Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2), 90000)), 0) / s.length;
  };
  return list.map(c => ({ c, d: gap(c.target) })).sort((a, b) => a.d - b.d).slice(0, keep).map(x => x.c);
}

function metrics(ids: number[], g: Graph) {
  const seen = new Set<number>();
  let uturns = 0, rough = 0, crossings = 0, good = 0, total = 0, again = false;
  ids.forEach((n, i) => {
    const repeat = seen.has(n);
    if (repeat && !again && i < ids.length - 1) crossings++;
    again = repeat; seen.add(n);
    if (!i) return;
    const a = g.pos[ids[i - 1]], b = g.pos[n], len = dist(a, b);
    total += len; good += len * (g.adj[ids[i - 1]].find(x => x[0] === n)?.[2] ?? 0.5);
    if (i < 2) return;
    const o = g.pos[ids[i - 2]];
    let turn = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(a[1] - o[1], a[0] - o[0]));
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    if (turn > 2.6) uturns++; else if (turn > 0.8) rough++;
  });
  return { uturns, crossings, rough: (rough + 5 * uturns) / (total / 1000 || 1), quality: good / (total || 1) };
}

export const note = (r: Result) => Math.round(Math.max(0, Math.min(100,
  r.score * 0.8 + (r.quality ?? 0.5) * 20 - (r.uturns ?? 0) - (r.crossings ?? 0) * 0.3 - (r.up ?? 0) / Math.max(1, r.km) / 3)));

export function awards(list: Result[]) {
  const out = list.map((): string[] => []);
  const give = (name: string, value: (r: Result) => number, pool = list) => {
    if (pool.length) out[list.indexOf(pool.reduce((a, b) => value(b) < value(a) ? b : a))].push(name);
  };
  const top = Math.max(...list.map(r => r.score));
  give('Meilleur compromis', r => -note(r));
  give('Le plus fidèle', r => -r.score);
  give('Le plus court', r => r.km, list.filter(r => r.score >= top - 15));
  give('Le plus fluide', r => r.rough ?? Infinity);
  if (list.every(r => r.up !== undefined)) give('Le moins de montée', r => r.up!);
  return out;
}

export function link(g: Graph, via: P[]): P[][] {
  const main = [...largest(g)];
  const ids = via.map(p => main.reduce((m, i) => dist(g.pos[i], p) < dist(g.pos[m], p) ? i : m, main[0]));
  return ids.slice(1).map((v, i) => {
    const r = search(g, ids[i], [v], g.pos[ids[i]], g.pos[v], Infinity, 1e9);
    if (!r.cost.has(v)) throw new Error('Aucun chemin entre ces points.');
    return trace(r.prev, ids[i], v).map(n => g.pos[n]);
  });
}

export function progress(path: P[], from: number) {
  const find = (start: number, window: number) => {
    let best = { i: start, off: Infinity }, ahead = 0;
    for (let i = start; i < path.length - 1 && ahead < window; i++) {
      const off = segDist([0, 0], path[i], path[i + 1]);
      if (off < best.off - 1) best = { i, off };
      ahead += dist(path[i], path[i + 1]);
    }
    return best;
  };
  let best = find(from, 300);
  if (best.off > 80) best = find(from, Infinity);
  const left = length(path.slice(best.i + 1)) + Math.min(dist([0, 0], path[best.i + 1]), dist(path[best.i], path[best.i + 1]));
  return { ...best, left, arrived: left < 40 && best.off < 40 };
}

export function turns(l: P[]) {
  const along = [0];
  l.slice(1).forEach((p, i) => along.push(along[i] + dist(l[i], p)));
  const out: { at: number; side: 'gauche' | 'droite' }[] = [];
  for (let i = 1; i < l.length - 1; i++) {
    let a = i - 1, b = i + 1;
    while (a > 0 && along[i] - along[a] < 12) a--;
    while (b < l.length - 1 && along[b] - along[i] < 12) b++;
    const u = [l[i][0] - l[a][0], l[i][1] - l[a][1]], v = [l[b][0] - l[i][0], l[b][1] - l[i][1]];
    const angle = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI;
    if (Math.abs(angle) > 50 && (!out.length || along[i] - out[out.length - 1].at > 25)) out.push({ at: along[i], side: angle > 0 ? 'gauche' : 'droite' });
  }
  return out;
}
