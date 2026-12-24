import { length, toXY, type P, type Result } from './engine';

export function save(name: string, type: string, body: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const slug = (name = '') => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trace';
export function toLink({ path, name = '' }: { path: P[]; name?: string }) {
  let last = [0, 0];
  const d = path.map(p => { const now = p.map(v => Math.round(v * 1e5)), step = now.map((v, i) => (v - last[i]).toString(36)); last = now; return step.join('.'); });
  return `#p=${encodeURIComponent(name.slice(0, 60))}~${d.join('_')}`;
}
export function fromLink(hash: string): Result | undefined {
  try {
    const [name, data] = hash.slice(3).split('~');
    let a = 0, o = 0;
    const path = data.split('_').map((s): P => { const [x, y] = s.split('.').map(v => parseInt(v, 36)); a += x; o += y; return [a / 1e5, o / 1e5]; });
    if (path.length < 2 || path.length > 20000 || !path.every(([x, y]) => Math.abs(x) <= 85 && Math.abs(y) <= 180)) return;
    return { path, name: decodeURIComponent(name).slice(0, 60) || 'Parcours partagé', km: length(path.map(p => toXY(p, path[0]))) / 1000, score: -1, scale: 1, center: path[0] };
  } catch { return; }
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

export async function weather([a, o]: P) {
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a.toFixed(3)}&longitude=${o.toFixed(3)}&current=temperature_2m,precipitation,wind_speed_10m`, { signal: AbortSignal.timeout(10000) });
  const c = (await res.json()).current;
  if (!res.ok || !c) throw new Error('météo');
  return `${Math.round(c.temperature_2m)} °C, vent ${Math.round(c.wind_speed_10m)} km/h, ${c.precipitation > 0 ? `pluie ${c.precipitation} mm` : 'pas de pluie'}`;
}

export const themes: Record<string, [string, string, string]> = { Nuit: ['#0c0c0e', '#ff6848', '#f5f5f7'], Papier: ['#f4efe6', '#c2410c', '#1c1917'], Forêt: ['#0f2a1d', '#facc15', '#ecfdf5'], Océan: ['#0b1f33', '#38bdf8', '#f0f9ff'] };

export function video(path: P[], [bg, stroke]: [string, string, string]) {
  const el = document.createElement('canvas'); el.width = el.height = 1080;
  if (!window.MediaRecorder || !el.captureStream) return Promise.reject(new Error('Vidéo non prise en charge par ce navigateur.'));
  const c = el.getContext('2d')!, k = Math.cos(path[0][0] * Math.PI / 180);
  const x = path.map(p => p[1] * k), y = path.map(p => -p[0]);
  const s = 900 / (Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) || 1);
  const at = (i: number) => [540 + (x[i] - (Math.max(...x) + Math.min(...x)) / 2) * s, 540 + (y[i] - (Math.max(...y) + Math.min(...y)) / 2) * s] as const;
  const rec = new MediaRecorder(el.captureStream(30)), chunks: Blob[] = [];
  rec.ondataavailable = e => chunks.push(e.data);
  return new Promise<void>(done => {
    rec.onstop = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      a.download = `trace.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); done();
    };
    rec.start();
    const t0 = performance.now();
    const timer = setInterval(() => {
      const part = Math.min(1, (performance.now() - t0) / 6000), n = Math.max(1, Math.round(part * (path.length - 1)));
      c.fillStyle = bg; c.fillRect(0, 0, 1080, 1080);
      c.strokeStyle = stroke; c.lineWidth = 10; c.lineJoin = c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i <= n; i++) c.lineTo(...at(i));
      c.stroke();
      if (performance.now() - t0 > 7000) { clearInterval(timer); rec.stop(); }
    }, 33);
  });
}
export type Saved = Result & { date: string };
export const history = (): Saved[] => { try { const l = JSON.parse(localStorage.getItem('trace') ?? '[]'); return Array.isArray(l) ? l.filter(r => Array.isArray(r?.path) && r.path.length > 1 && Number.isFinite(r.km)) : []; } catch { return []; } };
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

export function picture(path: P[], title: string, stats: string, [w, h]: number[], target?: P[], [bg, stroke, ink]: [string, string, string] = themes.Nuit) {
  const k = Math.cos(path[0][0] * Math.PI / 180), flat = (l: P[]) => l.map(([a, o]) => [o * k, -a]);
  const xy = flat(path), x = xy.map(p => p[0]), y = xy.map(p => p[1]);
  const scale = Math.min(w * 0.8 / (Math.max(...x) - Math.min(...x) || 1), (h - 320) / (Math.max(...y) - Math.min(...y) || 1));
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d')!;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.lineJoin = c.lineCap = 'round';
  const draw = (l: number[][], color: string, width: number) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    l.forEach(([a, b]) => c.lineTo(w / 2 + (a - (Math.max(...x) + Math.min(...x)) / 2) * scale, (h - 220) / 2 + 20 + (b - (Math.max(...y) + Math.min(...y)) / 2) * scale));
    c.stroke();
  };
  if (target) draw(flat(target), `${ink}2e`, 4);
  draw(xy, stroke, 9);
  const line = (t: string, font: string, color: string, up: number) => { c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.fillText(t, w / 2, h - up, w - 80); };
  line(title, '700 56px system-ui', ink, 170);
  line(stats, '32px system-ui', ink, 105);
  line(`${new Date().toLocaleDateString('fr-FR')} · Tracé · données © OpenStreetMap`, '22px system-ui', '#9b9ba3', 45);
  el.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b!); a.download = `trace-${w}x${h}.png`; a.click(); });
}

export function readGpx(xml: string): P[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const path = [...doc.querySelectorAll('trkpt, rtept')].map(e => [Number(e.getAttribute('lat')), Number(e.getAttribute('lon'))] as P);
  if (path.length < 2 || path.length > 20000 || !path.every(p => p.every(Number.isFinite))) throw new Error('Fichier GPX illisible ou sans tracé.');
  return path;
}
export const outings = (): number[] => { try { const l = JSON.parse(localStorage.getItem('trace-done') ?? '[]'); return Array.isArray(l) ? l.filter(Number.isFinite) : []; } catch { return []; } };
export const finishOuting = (km: number) => { try { localStorage.setItem('trace-done', JSON.stringify([...outings(), km])); } catch { return; } };
export const badges = (done: number[]) => {
  const total = done.reduce((a, b) => a + b, 0);
  return [['Première œuvre', done.length >= 1], ['5 sorties', done.length >= 5], ['25 km', total >= 25], ['100 km', total >= 100]] as [string, boolean][];
};
export function daily(names: string[], date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return { name: names[day % names.length], radius: 700 + day % 5 * 200 };
}
