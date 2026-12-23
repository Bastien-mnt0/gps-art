import type { P, Result } from './engine';

export function save(name: string, type: string, body: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name; a.click();
}
export const geojson = (path: P[]) => JSON.stringify({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: path.map(([a, o]) => [o, a]) } });

const known = new Map<string, ReturnType<typeof fetchClimb>>();
export function climb(path: P[]) {
  const key = path.join(';');
  if (!known.has(key)) known.set(key, fetchClimb(path).catch(e => { known.delete(key); throw e; }));
  return known.get(key)!;
}

async function fetchClimb(path: P[]) {
  const s = Array.from({ length: 100 }, (_, i) => path[Math.round(i * (path.length - 1) / 99)]);
  const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${s.map(p => p[0].toFixed(5))}&longitude=${s.map(p => p[1].toFixed(5))}`);
  if (!res.ok) throw new Error('altitude');
  const { elevation } = await res.json() as { elevation: number[] };
  return { up: Math.round(elevation.reduce((t, h, i) => t + Math.max(0, h - (elevation[i - 1] ?? h)), 0)), profile: elevation };
}

export type Saved = Result & { date: string };
export const history = (): Saved[] => { try { return JSON.parse(localStorage.getItem('trace') ?? '[]'); } catch { return []; } };
export const remember = (r: Result) => {
  try { localStorage.setItem('trace', JSON.stringify([{ ...r, date: new Date().toLocaleString('fr-FR') }, ...history()].slice(0, 20))); } catch { return; }
};

export function edit(i: number, name?: string) {
  const list = history();
  if (name === undefined) list.splice(i, 1); else list[i].name = name;
  try { localStorage.setItem('trace', JSON.stringify(list)); } catch { return; }
}
export function startAt(path: P[], [a, o]: P): P[] {
  const gap = (p: P) => Math.hypot(p[0] - a, (p[1] - o) * Math.cos(a * Math.PI / 180));
  const i = path.reduce((best, p, n) => gap(p) < gap(path[best]) ? n : best, 0);
  return [...path.slice(i, -1), ...path.slice(0, i + 1)];
}

export function picture(path: P[], title: string, stats: string, [w, h]: number[], target?: P[]) {
  const k = Math.cos(path[0][0] * Math.PI / 180), flat = (l: P[]) => l.map(([a, o]) => [o * k, -a]);
  const xy = flat(path), x = xy.map(p => p[0]), y = xy.map(p => p[1]);
  const scale = Math.min(w * 0.8 / (Math.max(...x) - Math.min(...x) || 1), (h - 320) / (Math.max(...y) - Math.min(...y) || 1));
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d')!;
  c.fillStyle = '#0c0c0e'; c.fillRect(0, 0, w, h);
  c.lineJoin = c.lineCap = 'round';
  const draw = (l: number[][], color: string, width: number) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    l.forEach(([a, b]) => c.lineTo(w / 2 + (a - (Math.max(...x) + Math.min(...x)) / 2) * scale, (h - 220) / 2 + 20 + (b - (Math.max(...y) + Math.min(...y)) / 2) * scale));
    c.stroke();
  };
  if (target) draw(flat(target), '#ffffff2e', 4);
  draw(xy, '#ff6a45', 9);
  const line = (t: string, font: string, color: string, up: number) => { c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.fillText(t, w / 2, h - up, w - 80); };
  line(title, '700 56px system-ui', '#f5f5f7', 170);
  line(stats, '32px system-ui', '#f5f5f7', 105);
  line(`${new Date().toLocaleDateString('fr-FR')} · Tracé · données © OpenStreetMap`, '22px system-ui', '#9b9ba3', 45);
  el.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b!); a.download = `trace-${w}x${h}.png`; a.click(); });
}

export function readGpx(xml: string): P[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const path = [...doc.querySelectorAll('trkpt, rtept')].map(e => [Number(e.getAttribute('lat')), Number(e.getAttribute('lon'))] as P);
  if (path.length < 2 || path.length > 20000 || !path.every(p => p.every(Number.isFinite))) throw new Error('Fichier GPX illisible ou sans tracé.');
  return path;
}
export const outings = (): number[] => { try { return JSON.parse(localStorage.getItem('trace-done') ?? '[]'); } catch { return []; } };
export const finishOuting = (km: number) => { try { localStorage.setItem('trace-done', JSON.stringify([...outings(), km])); } catch { return; } };
export const badges = (done: number[]) => {
  const total = done.reduce((a, b) => a + b, 0);
  return [['Première œuvre', done.length >= 1], ['5 sorties', done.length >= 5], ['25 km', total >= 25], ['100 km', total >= 100]] as [string, boolean][];
};
export function daily(names: string[], date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return { name: names[day % names.length], radius: 700 + day % 5 * 200 };
}
