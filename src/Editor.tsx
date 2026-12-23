import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { link, solve, toLL, toXY, type Mode, type P } from './engine';
import { loadGraph } from './osm';

type State = { path: P[]; cuts: number[]; locks: boolean[] };
const gap = (a: P, b: P) => Math.hypot(...toXY(a, b));
const near = (l: P[], p: P) => l.reduce((m, q, i) => gap(q, p) < gap(l[m], p) ? i : m, 0);
const split = (path: P[]): State => {
  const k = Math.min(8, path.length - 1);
  return { path, cuts: Array.from({ length: k + 1 }, (_, i) => Math.round(i * (path.length - 1) / k)), locks: Array(k).fill(false) };
};

export function Editor({ map, start, target, mode, done }: { map: L.Map; start: P[]; target?: P[]; mode: Mode; done: (path?: P[]) => void }) {
  const [s, setS] = useState(() => split(start));
  const [past, setPast] = useState<State[]>([]);
  const [future, setFuture] = useState<State[]>([]);
  const [sel, setSel] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const graph = useRef<ReturnType<typeof loadGraph>>();
  const origin: P = start[0];
  const commit = (n: State) => { setPast([...past, s]); setFuture([]); setS(n); };

  const reroute = async (i: number, j: number, make: (g: Awaited<ReturnType<typeof loadGraph>>, a: P, b: P) => P[][]) => {
    if (s.locks.slice(i, j).some(Boolean)) return setMessage('Déverrouillez ce segment d’abord.');
    setBusy(true); setMessage('Recalcul…');
    try {
      graph.current ??= loadGraph(origin, Math.min(12000, Math.max(...start.map(p => gap(p, origin))) + 600), mode);
      const legs = make(await graph.current, toXY(s.path[s.cuts[i]], origin), toXY(s.path[s.cuts[j]], origin)).map(l => l.map(p => toLL(p, origin)));
      const mid = [legs[0][0]], inner: number[] = [];
      legs.forEach(l => { mid.push(...l.slice(1)); inner.push(s.cuts[i] + mid.length - 1); });
      const delta = s.cuts[i] + mid.length - 1 - s.cuts[j];
      commit({ path: [...s.path.slice(0, s.cuts[i]), ...mid, ...s.path.slice(s.cuts[j] + 1)], locks: s.locks,
        cuts: [...s.cuts.slice(0, i + 1), ...inner.slice(0, -1), ...s.cuts.slice(j).map(c => c + delta)] });
      setMessage('');
    } catch (e) { graph.current = undefined; setMessage((e as Error).message); setS({ ...s }); }
    setBusy(false);
  };

  useEffect(() => {
    const layer = L.layerGroup().addTo(map);
    s.locks.forEach((locked, i) => {
      const line = L.polyline(s.path.slice(s.cuts[i], s.cuts[i + 1] + 1), { color: i === sel ? '#facc15' : locked ? '#60a5fa' : '#ff5a36', weight: i === sel ? 8 : 5 }).addTo(layer);
      line.on('click', e => { L.DomEvent.stop(e); setSel(i); });
      if (i && !locked && !s.locks[i - 1]) {
        const m = L.marker(s.path[s.cuts[i]], { draggable: !busy, icon: L.divIcon({ className: 'handle edge', iconSize: [18, 18] }) }).addTo(layer);
        m.on('dragend', () => {
          const { lat, lng } = m.getLatLng();
          reroute(i - 1, i + 1, (g, a, b) => link(g, [a, toXY([lat, lng], origin), b]));
        });
      }
    });
    return () => { layer.remove(); };
  }, [s, sel, busy]);

  const recompute = () => reroute(sel, sel + 1, (g, a, b) => {
    const t = target!, i = near(t, s.path[s.cuts[sel]]), j = near(t, s.path[s.cuts[sel + 1]]);
    const part = t.slice(Math.min(i, j), Math.max(i, j) + 1).map(p => toXY(p, origin));
    if (i > j) part.reverse();
    if (part.length < 2) throw new Error('Portion trop courte pour suivre le dessin.');
    const best = solve(g, part, false, 70, 15).path;
    return [[...link(g, [a, best[0]])[0], ...best.slice(1), ...link(g, [best[best.length - 1], b])[0].slice(1)]];
  });
  const reverse = () => commit({ path: [...s.path].reverse(), cuts: s.cuts.map(c => s.path.length - 1 - c).reverse(), locks: [...s.locks].reverse() });

  return <section>
    <h2>Éditeur <span>segment {sel + 1} sur {s.locks.length}</span></h2>
    <p className="hint">Touchez un segment pour le choisir. Faites glisser un point blanc pour modifier le passage.</p>
    <div className="chips">
      <button onClick={() => commit({ ...s, locks: s.locks.map((l, i) => i === sel ? !l : l) })}>{s.locks[sel] ? 'Déverrouiller' : 'Verrouiller'}</button>
      <button disabled={busy} onClick={() => reroute(sel, sel + 1, (g, a, b) => link(g, [a, b]))}>Raccourcir</button>
      <button disabled={busy || !target} onClick={recompute}>Recalculer</button>
      <button disabled={busy || !past.length} onClick={() => { setFuture([s, ...future]); setS(past[past.length - 1]); setPast(past.slice(0, -1)); }}>Annuler</button>
      <button disabled={busy || !future.length} onClick={() => { setPast([...past, s]); setS(future[0]); setFuture(future.slice(1)); }}>Rétablir</button>
      {mode !== 'bike' && <button disabled={busy} onClick={reverse}>Inverser</button>}
    </div>
    {message && <p className="hint" role="status">{message}</p>}
    <button className="primary" disabled={busy} onClick={() => done(past.length ? s.path : undefined)}>Terminer</button>
    <button onClick={() => done()}>Abandonner les modifications</button>
  </section>;
}
