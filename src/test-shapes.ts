import assert from 'node:assert';
import { contours } from './shapes';
const w = 100, mask = Array.from({ length: w * w }, (_, i) => { const x = i % w, y = Math.floor(i / w); return y > 20 && y < 80 && ((x > 10 && x < 40) || (x > 60 && x < 90)); });
const l = contours(mask, w, w);
assert(l.length >= 10 && l.length < 20, `points ${l.length}`);
assert(l.every(p => Math.abs(p[0]) <= 42.1 && Math.abs(p[1]) <= 42.1));
console.log('OK, deux éléments détectés');

const [p] = (await import('./shapes')).rotate([[1, 0]], 90);
assert(Math.abs(p[0]) < 1e-9 && Math.abs(p[1] - 1) < 1e-9);
const { startAt } = await import('./extras');
assert.deepEqual(startAt([[0, 0], [0, 1], [1, 1], [0, 0]], [1, 1]), [[1, 1], [0, 0], [0, 1], [1, 1]]);
console.log('OK, rotation et départ');
