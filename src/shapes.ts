import type { P } from './engine';

export function fit(l: P[]): P[] {
  const x = l.map(p => p[0]), y = l.map(p => p[1]);
  const a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y), k = 84 / Math.max(b - a, d - c, 1);
  return l.map(p => [(p[0] - (a + b) / 2) * k, (p[1] - (c + d) / 2) * k]);
}
const polar = (n: number, f: (i: number) => number): P[] =>
  Array.from({ length: n }, (_, i) => [f(i) * Math.sin(i / n * 2 * Math.PI), -f(i) * Math.cos(i / n * 2 * Math.PI)]);
export const presets: Record<string, P[]> = {
  Cœur: fit(Array.from({ length: 60 }, (_, i) => {
    const t = i / 60 * 2 * Math.PI;
    return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as P;
  })),
  Étoile: fit(polar(10, i => i % 2 ? 4 : 10)),
  Éclair: fit([[5, 0], [1, 9], [5, 9], [3, 16], [11, 6], [7, 6], [10, 0]]),
  Maison: fit([[0, 4], [5, 0], [10, 4], [10, 10], [0, 10]]),
  Poisson: fit([[0, 5], [4, 2], [9, 3], [12, 5], [16, 1], [16, 9], [12, 5], [9, 7], [4, 8]]),
  Flèche: fit([[0, 4], [8, 4], [8, 0], [15, 7], [8, 14], [8, 10], [0, 10]]),
  Sapin: fit([[6, 0], [10, 5], [8, 5], [12, 11], [7, 11], [7, 15], [5, 15], [5, 11], [0, 11], [4, 5], [2, 5]]),
  Cercle: fit(polar(40, () => 1)),
  Fleur: fit(polar(72, i => 7 + 3 * Math.cos(i / 72 * 12 * Math.PI))),
  Trèfle: fit(polar(60, i => 6 + 4 * Math.cos(i / 60 * 6 * Math.PI))),
  Infini: fit(Array.from({ length: 48 }, (_, i): P => { const t = i / 48 * 2 * Math.PI, d = 1 + Math.sin(t) ** 2; return [Math.cos(t) / d, Math.sin(t) * Math.cos(t) / d]; })),
  Lune: fit([[6, 0], [3, 2], [2, 5], [3, 8], [6, 10], [9, 10], [12, 8], [8, 8], [6, 6], [5, 4], [5, 2]]),
  Couronne: fit([[0, 10], [0, 2], [3, 5], [6, 0], [9, 5], [12, 2], [12, 10]]),
  Chat: fit([[1, 0], [4, 3], [8, 3], [11, 0], [12, 7], [9, 11], [3, 11], [0, 7]]),
};

function simplify(l: P[], eps: number): P[] {
  if (l.length < 3) return l;
  const [ax, ay] = l[0], [bx, by] = l[l.length - 1], len = Math.hypot(bx - ax, by - ay);
  let max = 0, at = 0;
  for (let i = 1; i < l.length - 1; i++) {
    const [x, y] = l[i];
    const d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay);
    if (d > max) { max = d; at = i; }
  }
  return max > eps ? [...simplify(l.slice(0, at + 1), eps).slice(0, -1), ...simplify(l.slice(at), eps)] : [l[0], l[l.length - 1]];
}

const AROUND: P[] = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];

export function contours(mask: boolean[], w: number, h: number): P[] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x];
  const seen = new Set<number>(), loops: P[][] = [];
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || seen.has(s)) continue;
    const stack = [s]; let area = 0; seen.add(s);
    while (stack.length) {
      const i = stack.pop()!; area++;
      for (const [dx, dy] of AROUND) {
        const x = i % w + dx, y = Math.floor(i / w) + dy;
        if (on(x, y) && !seen.has(y * w + x)) { seen.add(y * w + x); stack.push(y * w + x); }
      }
    }
    if (area < 30) continue;
    const start: P = [s % w, Math.floor(s / w)], loop: P[] = [start];
    let [x, y] = start, back = 0;
    for (let n = 0; n < 4 * w * h; n++) {
      let k = 1;
      while (k <= 8 && !on(x + AROUND[(back + k) % 8][0], y + AROUND[(back + k) % 8][1])) k++;
      if (k > 8) break;
      const dir = (back + k) % 8;
      x += AROUND[dir][0]; y += AROUND[dir][1];
      back = (dir + (dir % 2 ? 5 : 6)) % 8;
      if (loop.length > 2 && loop[loop.length - 1][0] === start[0] && loop[loop.length - 1][1] === start[1] && x === loop[1][0] && y === loop[1][1]) break;
      loop.push([x, y]);
    }
    const mid = Math.floor(loop.length / 2);
    loops.push([...simplify(loop.slice(0, mid + 1), 1.5), ...simplify(loop.slice(mid), 1.5).slice(1)]);
  }
  if (!loops.length) throw new Error('Aucune forme détectée. Utilisez un dessin contrasté sur fond uni.');
  if (loops.length > 15) throw new Error('Image trop complexe. Choisissez un logo ou une silhouette.');
  return fit(loops.sort((a, b) => Math.min(...a.map(p => p[0])) - Math.min(...b.map(p => p[0]))).flat());
}

function read(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d')!; paint(c);
  const d = c.getImageData(0, 0, w, h).data;
  const clear = d[3] < 128;
  return contours(Array.from({ length: w * h }, (_, i) => d[i * 4 + 3] > 128 &&
    (clear || Math.abs(d[i * 4] - d[0]) + Math.abs(d[i * 4 + 1] - d[1]) + Math.abs(d[i * 4 + 2] - d[2]) > 90)), w, h);
}

export async function fromImage(file: File) {
  if (file.size > 8e6) throw new Error('Image trop lourde (8 Mo au maximum).');
  const img = new Image(), url = URL.createObjectURL(file);
  img.src = url;
  try {
    await img.decode().catch(() => { throw new Error('Image illisible. Utilisez un fichier PNG, JPG ou SVG valide.'); });
    const iw = img.width || 300, ih = img.height || 300, k = 240 / Math.max(iw, ih);
    return read(Math.ceil(iw * k) + 8, Math.ceil(ih * k) + 8, c => c.drawImage(img, 4, 4, iw * k, ih * k));
  } finally { URL.revokeObjectURL(url); }
}

export const fromText = (text: string) => read(Math.max(120, text.length * 90), 140, c => {
  c.font = '900 110px sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillText(text, c.canvas.width / 2, 70);
});

export function rotate(l: P[], deg: number): P[] {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return l.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}
