import assert from 'node:assert';
import { dist, place, solve, type Graph, type P } from './engine';
const g: Graph = { pos: [], adj: [] }, n = 41;
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.pos.push([(x - 20) * 80, (y - 20) * 80]); g.adj.push([]); }
g.pos.forEach((p, i) => [i % n < n - 1 ? i + 1 : -1, i + n < n * n ? i + n : -1].forEach(j => {
  if (j >= 0) { const d = dist(p, g.pos[j]); g.adj[i].push([j, d]); g.adj[j].push([i, d]); }
}));
const square: P[] = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
const r = solve(g, place(square, 3200), true);
assert(r.score > 70, `score ${r.score}`);
assert.deepEqual(r.path[0], r.path.at(-1));
r.path.slice(1).forEach((p, i) => assert(Math.abs(dist(p, r.path[i]) - 80) < 1e-6, 'saut hors réseau'));
console.log('OK, ressemblance', r.score);

const at = g.pos.length;
g.pos.push([-640, -640], [-630, -640]);
g.adj.push([[at + 1, 10]], [[at, 10]]);
g.adj.forEach((a, i) => { if (i < at) g.adj[i] = a.filter(([j]) => (g.pos[i][0] < 0) === (g.pos[j][0] < 0) || g.pos[i][1] === 1600); });
assert(solve(g, place(square, 3200), true).path.length > 10);
console.log('OK, îlot ignoré et long détour accepté');

const { spots } = await import('./engine');
const near = { target: place(square, 800) }, far = { target: place(square, 800).map(([x, y]): P => [x + 9000, y]) };
assert.equal(spots(g, [far, near], 1)[0], near);
console.log('OK, placement automatique');

const { link, awards } = await import('./engine');
const legs = link(g, [g.pos[0], g.pos[5], g.pos[10]]);
assert.equal(legs.length, 2); assert.deepEqual(legs[0].at(-1), legs[1][0]);
const base = { path: [], scale: 1, uturns: 0, crossings: 0, quality: 1 };
const a = awards([{ ...base, km: 8, score: 90, up: 80, rough: 3 }, { ...base, km: 6, score: 80, up: 10, rough: 1 }]);
assert(a[0].includes('Le plus fidèle') && a[1].includes('Le plus court') && a[1].includes('Le moins de montée'));
console.log('OK, raccords et classement');

const { progress } = await import('./engine');
const loop: P[] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];
const begin = progress(loop, 0), end = progress(loop, 3);
assert(!begin.arrived && Math.abs(begin.left - 400) < 1 && end.arrived);
const { daily } = await import('./extras');
assert.deepEqual(daily(['a', 'b'], new Date(2026, 11, 23)), daily(['a', 'b'], new Date(2026, 11, 23, 22)));
console.log('OK, suivi et défi du jour');

const { prune } = await import('./engine');
assert.deepEqual(prune([0, 1, 2, 43, 2, 3], g), [0, 1, 2, 3]);
assert.deepEqual(prune([0, 1, 42, 41, 0], g, 200), [0, 1, 42, 41, 0]);
console.log('OK, antennes supprimées, boucle conservée');

const corner = (await import('./engine')).turns([[0, 0], [100, 0], [100, 100]]);
if (corner.length !== 1 || corner[0].side !== 'gauche' || corner[0].at !== 100) throw new Error('virage');
console.log('OK, virage détecté');
