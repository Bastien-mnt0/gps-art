import { dist, toXY, type Graph, type Mode, type P } from './engine';
const PUBLIC = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
// Tolère les erreurs de saisie courantes ; une adresse invalide est ignorée.
export function servers(value = '') {
  const url = value.trim().replace(/^VITE_OVERPASS_URL\s*=\s*/, '').replace(/^["']+|["']+$/g, '');
  if (/^https?:\/\/[^\s/]+\.[^\s]+$/.test(url) && !url.includes('TA_CLE')) return [url, ...PUBLIC];
  if (url) console.warn('VITE_OVERPASS_URL ignorée : ce n’est pas une adresse https complète.');
  return PUBLIC;
}
const SERVERS = servers(import.meta.env?.VITE_OVERPASS_URL);

export async function query(q: string) {
  const store = typeof caches === 'undefined' ? undefined : await caches.open('osm');
  const key = 'https://cache.local/?q=' + encodeURIComponent(q);
  const hit = await store?.match(key);
  if (hit && Date.now() - Number(hit.headers.get('x-date')) < 7 * 864e5) return hit.json();
  let failures: string[] = [];
  for (let round = 0; round < 2; round++) {
   // Second essai seulement si un serveur est saturé (502, 503, 504), jamais après un 429.
   if (round) { if (!failures.some(f => /: 50[234]$/.test(f))) break; await new Promise(r => setTimeout(r, 4000)); failures = []; }
   for (const url of SERVERS) {
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(90000) });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json().catch(e => { throw e.name === 'SyntaxError' ? new Error('réponse illisible') : e; });
      if (data.remark) throw new Error('réponse incomplète');
      await store?.put(key, new Response(JSON.stringify(data), { headers: { 'x-date': String(Date.now()) } })).catch(() => {});
      return data;
    } catch (e) {
      failures.push(`${new URL(url).host} : ${(e as Error).message}`);
    }
   }
  }
  if (hit) return hit.json();
  throw new Error(`Les serveurs de cartes gratuits sont surchargés (${failures.join(' ; ')}). Patientez une minute puis relancez, ou réduisez le rayon.`);
}

export async function loadGraph(c: P, radius: number, mode: Mode): Promise<Graph> {
  const bike = mode === 'bike';
  const types = 'primary|secondary|tertiary|unclassified|residential|living_street|service|track|path|' + (bike ? 'cycleway' : 'pedestrian|footway|steps|cycleway');
  const deny = bike ? 'bicycle' : 'foot';
  const dy = radius / 111320, dx = dy / Math.cos(c[0] * Math.PI / 180);
  // Zone alignée sur une grille : un petit déplacement réutilise le cache au lieu de redemander les rues.
  const step = 0.005, down = (v: number) => (Math.floor(v / step) * step).toFixed(3), up = (v: number) => (Math.ceil(v / step) * step).toFixed(3);
  const box = [down(c[0] - dy), down(c[1] - dx), up(c[0] + dy), up(c[1] + dx)];
  const q = `[out:json][timeout:45][maxsize:134217728];way(${box})[highway~"^(${types})$"][access!~"^(private|no)$"]["${deny}"!~"^(no|private|use_sidepath)$"][motorroad!=yes];(._;>;);out body qt;`;
  const { elements } = await query(q);
  const index = new Map<number, number>(), g: Graph = { pos: [], adj: [] };
  for (const e of elements) if (e.type === 'node') {
    index.set(e.id, g.pos.length); g.pos.push(toXY([e.lat, e.lon], c)); g.adj.push([]);
  }
  for (const w of elements) if (w.type === 'way') {
    const t = w.tags, one = bike && t['oneway:bicycle'] !== 'no' && (t.oneway === 'yes' || t.oneway === '-1' || t.junction === 'roundabout');
    for (let i = 1; i < w.nodes.length; i++) {
      let a = index.get(w.nodes[i - 1]), b = index.get(w.nodes[i]);
      if (a === undefined || b === undefined) continue;
      if (t.oneway === '-1') [a, b] = [b, a];
      const d = dist(g.pos[a], g.pos[b]);
      const q = /path|foot|pedestrian|cycleway|track|living/.test(t.highway) ? 1 : /residential|service|unclassified/.test(t.highway) ? 0.7 : /tertiary/.test(t.highway) ? 0.4 : 0.15;
      const rough = /gravel|dirt|ground|grass|sand|mud|unpaved/.test(t.surface ?? '');
      const s = bike ? (t.highway === 'cycleway' || t.cycleway ? 1 : t.highway === 'path' ? 0.4 : q) * (rough ? 0.5 : 1)
        : mode === 'walk' && (t.highway === 'pedestrian' || t.sidewalk === 'both') ? 1 : mode === 'run' && t.highway === 'steps' ? 0.2 : q;
      g.adj[a].push([b, d, s]);
      if (!one) g.adj[b].push([a, d, s]);
    }
  }
  return g;
}
