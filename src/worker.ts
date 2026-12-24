import { length, meters, place, solve, spots, toLL, weak, type Mode, type P, type Result } from './engine';
import { presets, rotate } from './shapes';
import { loadGraph } from './osm';
export type Job = { shape: P[]; center: P; radius: number; mode: Mode; closed: boolean; pull: number; auto?: boolean; discover?: boolean };

onmessage = async ({ data: { shape, center, radius: size, mode, closed, pull, auto, discover } }: MessageEvent<Job>) => {
  try {
    const base = meters(shape, size);
    const radius = (auto ? size * 1.7 : size) + 300;
    const graph = await loadGraph(center, radius, mode);
    postMessage({ status: 'Optimisation du tracé…' });
    if (discover) {
      const found: Result[] = [], names = Object.keys(presets);
      for (const [n, name] of names.entries()) {
        postMessage({ status: `Essai ${n + 1}/${names.length} : ${name}…` });
        let best: Result | undefined;
        for (const angle of [0, -30, 30]) {
          const turned = rotate([...presets[name], presets[name][0]], angle), target = place(turned, meters(turned, size) * 0.93);
          try {
            const r = solve(graph, target, true, 70, pull);
            if (!best || r.score > best.score) best = { name, angle, scale: 0.93, score: r.score, km: length(r.path) / 1000, uturns: r.uturns, crossings: r.crossings, rough: r.rough, quality: r.quality,
              path: r.path.map(p => toLL(p, center)), target: target.map(p => toLL(p, center)), gaps: weak(target, r.path).map(g => g.map(p => toLL(p, center))) };
          } catch { /* cette orientation ne passe pas par les rues */ }
        }
        if (best) found.push(best);
      }
      if (!found.length) throw new Error('Aucun dessin réalisable ici. Agrandissez le rayon ou déplacez la zone.');
      postMessage({ results: found.sort((a, b) => b.score - a.score).slice(0, 5) });
      return;
    }
    const results: Result[] = [];
    let failure: unknown;
    const offsets = [-0.6, 0, 0.6];
    const list = auto
      ? spots(graph, offsets.flatMap(dx => offsets.flatMap(dy => [-30, 0, 30].map(angle => {
          const shift: P = [dx * size, dy * size];
          return { scale: 0.93, angle, shift, target: place(rotate(shape, angle), meters(rotate(shape, angle), size) * 0.93).map(([x, y]): P => [x + shift[0], y + shift[1]]) };
        }))))
      : [[0.93, pull], [1, pull], [0.85, pull], [0.93, 15], [0.93, 100]].map(([scale, bias]) => ({ scale, bias, angle: 0, shift: [0, 0] as P, target: place(shape, base * scale) }));
    for (const item of list) {
      const { scale, angle, shift, target } = item;
      try {
        const r = solve(graph, target, closed, 70, 'bias' in item ? item.bias as number : pull);
        const km = length(r.path) / 1000;
        if (results.some(v => v.score === r.score && Math.abs(v.km - km) < 0.02)) continue;
        results.push({ scale, angle, center: auto ? toLL(shift, center) : undefined, score: r.score, km, uturns: r.uturns, crossings: r.crossings, rough: r.rough, quality: r.quality, path: r.path.map(p => toLL(p, center)),
          target: target.map(p => toLL(p, center)), gaps: weak(target, r.path).map(g => g.map(p => toLL(p, center))) });
      } catch (e) { failure = e; }
    }
    if (!results.length) throw failure;
    postMessage({ results: results.sort((a, b) => b.score - a.score) });
  } catch (e) { postMessage({ error: (e as Error).message }); }
};
