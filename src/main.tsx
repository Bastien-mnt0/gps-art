import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import './style.css';
import { Editor } from './Editor';
import { awards, fidelity, length, note, weak, progress, turns, meters, place, toLL, toXY, type Mode, type P, type Result } from './engine';
import { Community } from './Community';
import { ask } from './popup';
import { Guard } from './Guard';
import { Landing } from './Landing';
import { Legal } from './LegalPage';
import { legal } from './legal';
import { Pricing } from './Pricing';
import { RealPricing } from './RealPricing';
import { client, useAccount } from './billing';
import { fromImage, fromText, presets, rotate } from './shapes';
import { climb, geojson, history, remember, save, slug, weather, themes, video, toLink, fromLink, edit, startAt, picture, readGpx, outings, finishOuting, badges, daily } from './extras';

const pin = (kind: string) => L.divIcon({ className: `handle ${kind}`, iconSize: [22, 22] });
const modes: [Mode, string, number][] = [['run', 'Course', 6], ['walk', 'Marche', 12], ['bike', 'Vélo', 3.5]];

function App({ initial, open, keep }: { initial: P[]; open?: Result; keep: (shape: P[]) => void }) {
  const { can } = useAccount();
  const [upsell, setUpsell] = useState(false);
  const [shape, setShape] = useState<P[]>(initial);
  useEffect(() => keep(shape), [shape]);
  const [address, setAddress] = useState('');
  const [looking, setLooking] = useState(false);
  const [shared, setShared] = useState('');
  const [sky, setSky] = useState('');
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('Nuit');
  const [filming, setFilming] = useState(false);
  const [status, setStatus] = useState('');
  const [center, setCenter] = useState<P>([43.657, 7.122]);
  const [radius, setRadius] = useState(1200);
  const [mode, setMode] = useState<Mode>('run');
  const [closed, setClosed] = useState(true);
  const [text, setText] = useState('');
  const [results, setResults] = useState<Result[]>(open ? [open] : []);
  const [pick, setPick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [up, setUp] = useState<{ up: number; profile: number[] }>();
  const [follow, setFollow] = useState(false);
  const [where, setWhere] = useState('');
  const [angle, setAngle] = useState(0);
  const [pull, setPull] = useState(40);
  const [, refresh] = useState(0);
  const [editing, setEditing] = useState(false);
  const [compare, setCompare] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paces, setPaces] = useState<Partial<Record<Mode, number>>>({});
  const cursor = useRef<L.CircleMarker>();
  const [tab, setTab] = useState(open ? 'result' : 'zone');
  const [sheet, setSheet] = useState(open ? 'result' : 'shape');
  const shown = useRef(false);
  shown.current = results.length > 0 && tab !== 'zone';
  const el = useRef<HTMLDivElement>(null), drawing = useRef(false), worker = useRef<Worker>();
  const ui = useRef<{ map: L.Map; circle: L.Circle; ghost: L.Polyline; mid: L.Marker; edge: L.Marker; routes: L.LayerGroup }>();
  const line = rotate(closed ? [...shape, shape[0]] : shape, angle);
  const valid = shape.length > 2;
  const estimate = valid ? meters(line, radius) * 1.3 / 1000 : 0;
  const reset = () => { worker.current?.terminate(); setBusy(false); setResults([]); setError(''); setEditing(false); };

  useEffect(() => {
    const map = L.map(el.current!, { zoomControl: false }).setView(center, 14);
    map.attributionControl.setPrefix(false);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    const plain = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    const relief = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)' });
    L.control.layers({ Plan: plain, Relief: relief }, undefined, { position: 'bottomleft' }).addTo(map);
    const circle = L.circle(center, { radius, color: '#ff6848', weight: 1.5, fillOpacity: 0.07, interactive: false }).addTo(map);
    const ghost = L.polyline([], { color: '#ffb199', weight: 2, dashArray: '3 7', interactive: false }).addTo(map);
    const mid = L.marker(center, { icon: pin('mid'), draggable: true, title: 'Déplacer la zone' }).addTo(map);
    const edge = L.marker(center, { icon: pin('edge'), draggable: true, title: 'Changer le rayon' }).addTo(map);
    const fold = () => { if (innerWidth < 900) setSheet('map'); };
    map.on('dragstart', fold);
    el.current!.addEventListener('touchstart', e => { if (e.touches.length > 1) fold(); }, { passive: true });
    const move = (p: L.LatLng) => { reset(); setCenter([p.lat, p.lng]); };
    mid.on('drag', () => move(mid.getLatLng()));
    map.on('click', e => { if (!shown.current) move(e.latlng); });
    edge.on('drag', () => { reset(); setRadius(Math.round(Math.max(300, Math.min(6000, map.distance(mid.getLatLng(), edge.getLatLng()))))); });
    ui.current = { map, circle, ghost, mid, edge, routes: L.layerGroup().addTo(map) };
    return () => { map.remove(); };
  }, []);

  useEffect(() => {
    const u = ui.current!;
    u.circle.addTo(u.map);
    for (const l of [u.mid, u.edge]) if (!results.length || tab === 'zone') l.addTo(u.map); else l.remove();
    u.circle.setLatLng(center).setRadius(radius);
    u.mid.setLatLng(center);
    u.edge.setLatLng(toLL([radius, 0], center));
    u.ghost.setLatLngs(valid && !results.length ? place(line, meters(line, radius)).map(p => toLL(p, center)) : []);
  }, [center, radius, shape, closed, angle, results, tab]);

  useEffect(() => {
    const u = ui.current!, r = results[pick];
    u.routes.clearLayers();
    if (!r || editing) return;
    const colors = ['#60a5fa', '#34d399', '#facc15', '#f472b6', '#a78bfa'];
    results.forEach((v, i) => { if (compare && i !== pick) L.polyline(v.path, { color: colors[i % 5], weight: 3, opacity: 0.6 }).on('click', e => { L.DomEvent.stop(e); setPick(i); }).addTo(u.routes); });
    if (r.target) L.polyline(r.target, { color: '#aaa', weight: 1.5, dashArray: '3 7' }).addTo(u.routes);
    L.polyline(r.path, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(u.routes);
    const route = L.polyline(r.path, { color: '#ff6848', weight: 5 }).addTo(u.routes);
    route.on('click', e => { L.DomEvent.stop(e); if (String(r.path[0]) === String(r.path.at(-1))) setResults(all => all.map((v, i) => i === pick ? { ...v, path: startAt(v.path, [e.latlng.lat, e.latlng.lng]) } : v)); });
    let run = 0, next = 1000;
    r.path.slice(1).forEach((p, i) => {
      run += u.map.distance(r.path[i], p);
      if (run >= next) { L.marker(p, { icon: L.divIcon({ className: 'km', html: String(next / 1000), iconSize: [20, 20] }), interactive: false }).addTo(u.routes); next += 1000; }
    });
    L.marker(r.path[0], { zIndexOffset: 1000, title: 'Départ', alt: 'Départ', keyboard: false, icon: L.divIcon({ className: 'start', iconSize: [18, 18] }) }).bindTooltip('Départ').addTo(u.routes);
    r.gaps?.forEach(g => L.polyline(g, { color: '#ffd166', weight: 5 }).addTo(u.routes));
    const wide = innerWidth >= 900;
    u.map.fitBounds(route.getBounds(), { paddingTopLeft: [wide ? 410 : 30, 40], paddingBottomRight: [wide ? 370 : 40, wide ? 40 : (document.querySelector<HTMLElement>('aside.right')?.offsetHeight ?? 0) + 90] });
    if (r.center) setCenter(r.center);
  }, [results, pick, editing, compare]);

  useEffect(() => {
    const path = results[pick]?.path;
    setUp(undefined); setFailed(false);
    if (!path) return;
    let live = true;
    climb(path).then(v => { if (live) setUp(v); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [results[pick]?.path, attempt]);

  useEffect(() => {
    const path = results[pick]?.path;
    if (!follow || !path) return setWhere('');
    const map = ui.current!.map, me = L.circleMarker(path[0], { radius: 9, color: '#fff', fillColor: '#3b82f6', fillOpacity: 1 });
    setWhere('Recherche de votre position…');
    let index = 0, wasOff = false, arrived = false;
    const flat = path.map(q => toXY(q, path[0])), steps = turns(flat), along = [0];
    flat.slice(1).forEach((q, i) => along.push(along[i] + length([flat[i], q])));
    const lock = navigator.wakeLock?.request('screen').catch(() => undefined);
    const id = navigator.geolocation.watchPosition(({ coords }) => {
      const p: P = [coords.latitude, coords.longitude];
      me.setLatLng(p).addTo(map); map.panTo(p);
      const at = progress(path.map(q => toXY(q, p)), index);
      if (at.arrived && index > path.length * 0.7) {
        if (!arrived) { arrived = true; finishOuting(results[pick].km); navigator.vibrate?.([200, 100, 200]); }
        return setWhere('Arrivée ! Sortie enregistrée.');
      }
      if (at.off < 80) index = at.i;
      const off = at.off > 35;
      if (off && !wasOff) navigator.vibrate?.(300);
      wasOff = off;
      const next = steps.find(s => s.at > along[at.i] + 5);
      setWhere(`${off ? `Hors parcours : ${Math.round(at.off)} m` : 'Sur le parcours'} · reste ${(at.left / 1000).toFixed(2)} km${next && !off ? ` · dans ${Math.round(next.at - along[at.i])} m, à ${next.side}` : ''}`);
    }, () => setWhere('Position indisponible.'), { enableHighAccuracy: true });
    return () => { navigator.geolocation.clearWatch(id); me.remove(); lock?.then(l => l?.release()); };
  }, [follow, results, pick]);

  useEffect(() => {
    if (innerWidth >= 900 || results.length || sheet === 'map') return;
    const timer = setTimeout(() => {
      const cover = [...document.querySelectorAll('aside')].find(a => a.offsetHeight)?.offsetHeight ?? 0;
      ui.current!.map.fitBounds(ui.current!.circle.getBounds(), { paddingTopLeft: [16, 24], paddingBottomRight: [16, cover + 96] });
    }, 350);
    return () => clearTimeout(timer);
  }, [sheet, radius, center, results.length]);

  const load = async (make: () => P[] | Promise<P[]>, loop = true) => {
    try { reset(); setShape(await make()); setClosed(loop); }
    catch (e) { setError((e as Error).message); }
  };
  const point = (e: React.PointerEvent<SVGSVGElement>): P => {
    const m = e.currentTarget.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [p.x, p.y];
  };
  const locate = () => { if (!navigator.geolocation) return setError('Position indisponible sur ce navigateur.'); setError(''); navigator.geolocation.getCurrentPosition(p => {
    const c: P = [p.coords.latitude, p.coords.longitude];
    reset(); setCenter(c); ui.current!.map.setView(c, 14);
  }, () => setError('Position introuvable ou refusée. Saisissez une adresse ou cliquez sur la carte.'), { timeout: 15000 }); };
  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim() || looking) return;
    setLooking(true); setError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error();
      const [hit] = await res.json();
      if (!hit) return setError('Adresse introuvable. Ajoutez la ville.');
      const c: P = [+hit.lat, +hit.lon];
      reset(); setCenter(c); ui.current!.map.setView(c, 14);
    } catch { setError('Recherche d’adresse indisponible. Réessayez.'); }
    finally { setLooking(false); }
  };
  const generate = (auto = false, discover = false) => {
    if (auto && !can('auto_placement')) return setUpsell(true);
    reset(); setBusy(true); setStatus('Chargement des rues…');
    const w = worker.current = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const done = () => { setBusy(false); w.terminate(); };
    w.onmessage = ({ data }) => { if (data.status) return setStatus(data.status);
      if (data.error) setError(data.error); else { setPick(0); setResults(data.results); setTab('result'); setSheet('result'); remember(data.results[0]);
        (async () => {
          for (const [n, v] of (data.results as Result[]).entries()) {
            const x = await climb(v.path).catch(() => undefined);
            if (x) setResults(all => all[n]?.path === v.path ? all.map((o, i) => i === n ? { ...o, up: x.up } : o) : all);
          }
        })(); } done(); };
    w.onerror = () => { setError('Le calcul a échoué. Rechargez la page.'); done(); };
    w.postMessage({ shape: line, center, radius, mode, closed, pull, auto, discover });
  };

  const labels = results.length ? awards(results) : [];
  const finish = (path?: P[]) => {
    setEditing(false);
    if (!path) return;
    const flat = (l: P[]) => l.map(p => toXY(p, path[0]));
    const old = results[pick], target = old.target && flat(old.target);
    const next: Result = { scale: old.scale, name: old.name, target: old.target, path, km: length(flat(path)) / 1000, score: target ? fidelity(target, flat(path)) : old.score,
      gaps: target && weak(target, flat(path)).map(g => g.map(p => toLL(p, path[0]))) };
    setResults(results.map((v, i) => i === pick ? next : v)); remember(next);
  };
  const hover = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), i = Math.max(0, Math.min(99, Math.round((e.clientX - box.left) / box.width * 99)));
    const p = r.path[Math.round(i * (r.path.length - 1) / 99)];
    cursor.current?.remove();
    cursor.current = L.circleMarker(p, { radius: 7, color: '#fff', fillColor: '#facc15', fillOpacity: 1 }).bindTooltip(`${Math.round(up!.profile[i])} m`, { permanent: true }).addTo(ui.current!.map);
  };
  const share = async () => {
    if (!await ask({ title: 'Partager ce parcours ?', text: 'Le lien contient tout le tracé, point de départ compris.', ok: 'Créer le lien' })) return;
    const url = location.origin + location.pathname + toLink(results[pick]);
    try { await navigator.clipboard.writeText(url); setShared('Lien copié.'); } catch { await ask({ title: 'Copiez ce lien', text: 'La copie automatique n’a pas fonctionné.', ok: 'Fermer', copy: url }); }
  };
  useEffect(() => setShared(''), [results, pick]);
  useEffect(() => {
    setSky('');
    const start = results[pick]?.path[0];
    let live = true;
    if (start) weather(start).then(v => { if (live) setSky(v); }, () => {});
    return () => { live = false; };
  }, [results[pick]?.path[0]?.join()]);
  const view = tab === 'result' && !results[pick] ? 'zone' : tab;
  const r = results[pick], pace = paces[mode] ?? modes.find(m => m[0] === mode)![2];
  const minutes = r ? Math.round(r.km * pace) : 0;
  const gpx = () => save(`${slug(r.name)}.gpx`, 'application/gpx+xml', `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Trace" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${(r.name ?? 'GPS Art').replace(/[<>&]/g, '')}</name><trkseg>${r.path.map(([a, o]) => `<trkpt lat="${a.toFixed(6)}" lon="${o.toFixed(6)}"/>`).join('')}</trkseg></trk></gpx>`);

  return <main data-sheet={sheet === 'shape' || sheet === 'map' ? sheet : 'panel'}>
    <div ref={el} className="map" />
    <nav className="editor-nav" aria-label="Pages"><a href="#">Accueil</a><a href="#communaute">Communauté</a><a href="#tarifs">Tarifs</a></nav>
    <aside>
      <header><h1><a className="brand" href="#">Tracé</a></h1><button className="quiet" onClick={locate}>Ma position</button></header>
      <div className="body">
          <p className="hint desk">Dessinez d’un trait, ou partez d’une forme.</p>
          <svg viewBox="-50 -50 100 100" aria-label="Dessinez d’un seul trait"
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; reset(); setShape([point(e)]); }}
            onPointerMove={e => { if (drawing.current) { const p = point(e); setShape(s => Math.hypot(p[0] - s[s.length - 1][0], p[1] - s[s.length - 1][1]) > 1.5 ? [...s, p] : s); } }}
            onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }}>
            <polyline points={line.join(' ')} />
          </svg>
          <div className="chips presets">
            {Object.entries(presets).map(([n, v]) => <button key={n} title={n} aria-label={n} aria-pressed={shape === v} onClick={() => load(() => v)}><svg viewBox="-50 -50 100 100"><polygon points={v.join(' ')} /></svg></button>)}
            <label className="chip">Importer<input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={e => { const f = e.target.files?.[0]; if (f) load(() => fromImage(f)); e.target.value = ''; }} /></label>
          </div>
          <form onSubmit={e => { e.preventDefault(); if (text.trim()) load(() => fromText(text.trim()), false); }}>
            <input aria-label="Texte" placeholder="Ou écrivez un prénom" maxLength={10} value={text} onChange={e => setText(e.target.value)} />
            <button disabled={!text.trim()}>Tracer</button>
          </form>
          <label className="slider">Rotation <span onDoubleClick={() => { reset(); setAngle(0); }}>{angle}°</span><input type="range" min="-180" max="180" step="5" value={angle} onChange={e => { reset(); setAngle(+e.target.value); }} /></label>
              </div>
      {error && <p role="alert">{error}</p>}
      {upsell && !can('auto_placement') && <p className="hint">Cette fonction fait partie de Plus. <a href="#tarifs" target="_blank">Voir les tarifs</a></p>}
      <div className="actions">
        <button className="primary" aria-busy={busy} disabled={!valid} onClick={() => busy ? reset() : generate()}>{busy ? `${status} Annuler` : 'Générer le parcours'}</button>
        {!busy && <button disabled={!valid} title="Trouver le meilleur emplacement" onClick={() => generate(true)}>Auto<span> : meilleur emplacement</span></button>}
      </div>
    </aside>
    <aside className="right">
      <div className="segmented" role="tablist">{[['zone', 'Zone'], ['result', 'Résultat'], ['saved', 'Parcours']].map(([k, n]) =>
        <button key={k} role="tab" aria-selected={view === k} disabled={editing || (k === 'result' && !r)} onClick={() => setTab(k)}>{n}</button>)}</div>
      <div className="body">
        {view === 'zone' && <>
          <form onSubmit={search}>
            <input aria-label="Adresse" placeholder="Ville ou adresse" value={address} onChange={e => setAddress(e.target.value)} />
            <button disabled={looking || !address.trim()}>{looking ? 'Recherche…' : 'Aller'}</button>
          </form>
          <label className="slider">Rayon <span>{(radius / 1000).toFixed(1)} km, parcours ≈ {estimate.toFixed(0)} km</span><input type="range" min="300" max="6000" step="100" value={radius} onChange={e => { reset(); setRadius(+e.target.value); }} /></label>
          <div className="segmented">{modes.map(([k, n]) => <button key={k} aria-pressed={mode === k} onClick={() => { reset(); setMode(k); }}>{n}</button>)}</div>
          <div className="segmented">{[[100, 'Fluide'], [40, 'Équilibré'], [15, 'Fidèle']].map(([v, n]) => <button key={v} aria-pressed={pull === v} onClick={() => { reset(); setPull(v as number); }}>{n}</button>)}</div>
          <label className="switch">Revenir au départ<input type="checkbox" role="switch" checked={closed} onChange={e => { reset(); setClosed(e.target.checked); }} /></label>
          <p className="hint">Cliquez sur la carte pour placer le cercle, ou faites glisser ses points.</p>
          <button disabled={busy} onClick={() => generate(false, true)}>Trouve-moi un dessin</button>
          <p className="hint" role="status">{busy ? status : 'Essaie chaque forme sur les rues de la zone et garde les cinq plus fidèles.'}</p>
          <div className="mobile">
            {error && <p role="alert">{error}</p>}
            <button className="primary" aria-busy={busy} disabled={!valid} onClick={() => busy ? reset() : generate()}>{busy ? `${status} Annuler` : 'Générer le parcours'}</button>
            <button disabled={!valid || busy} onClick={() => generate(true)}>Placement auto</button>
            <button onClick={locate}>Ma position</button>
          </div>
        </>}
        {view === 'result' && r && editing && <Editor map={ui.current!.map} start={r.path} target={r.target} mode={mode} done={finish} />}
        {view === 'result' && r && !editing && <>
          <div className="total">{r.km.toFixed(1)}<span>km</span></div>
          <dl>
            <div><dt>durée</dt><dd>{minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`}</dd></div>
            <div><dt>de montée</dt><dd>{up ? `${up.up} m` : failed ? '–' : '…'}</dd></div>
            <div><dt>note sur 100</dt><dd>{r.score < 0 ? '–' : note({ ...r, up: up?.up })}</dd></div>
          </dl>
          {results.length > 1 && <div className="segmented">{results.map((v, i) => <button key={i} className="choice" aria-pressed={i === pick} onClick={() => setPick(i)}><b>{i + 1}</b><small>{v.name ? `${v.name}, ` : ''}{v.km.toFixed(1)} km</small></button>)}</div>}
          <p className="hint"><b>{results.length > 1 ? [r.name, ...(labels[pick] ?? [])].filter(Boolean).join(', ') || `Variante ${pick + 1}` : r.name ?? 'Votre parcours'}</b></p>
          {([['Fidélité au dessin', r.score < 0 ? undefined : r.score], ['Chemins calmes', r.quality === undefined ? undefined : Math.round(r.quality * 100)], ['Fluidité', r.rough === undefined ? undefined : Math.round(Math.max(0, 100 - r.rough * 5))]] as [string, number | undefined][]).map(([n, v]) =>
            <label className="bar" key={n}><span>{n}</span><span>{v === undefined ? '–' : `${v} %`}</span><meter min={0} max={100} value={v ?? 0} /></label>)}
          <p className="hint">{r.uturns ?? '–'} demi-tours, {r.crossings ?? '–'} croisements</p>
          {up && <>
            <svg className="profile" viewBox="0 0 99 40" preserveAspectRatio="none" role="img" aria-label="Profil d’altitude" onPointerMove={hover} onPointerDown={hover} onPointerLeave={() => cursor.current?.remove()}>
              <polyline points={up.profile.map((h, i) => `${i},${38 - (h - Math.min(...up.profile)) / Math.max(30, Math.max(...up.profile) - Math.min(...up.profile)) * 36}`).join(' ')} />
            </svg>
            <p className="hint">Altitude de {Math.round(Math.min(...up.profile))} à {Math.round(Math.max(...up.profile))} m</p>
          </>}
          {failed && <button onClick={() => setAttempt(a => a + 1)}>Altitude indisponible. Réessayer</button>}
          <label className="slider">Allure <span>{Math.floor(pace)}:{String(Math.round(pace % 1 * 60)).padStart(2, '0')} min/km</span><input type="range" min={mode === 'bike' ? 2 : 3.5} max={mode === 'bike' ? 6 : 15} step="0.25" value={pace} onChange={e => setPaces({ ...paces, [mode]: +e.target.value })} /></label>
          {sky && <p className="hint">Météo au départ, maintenant : {sky}</p>}
          {where && <p className="hint" role="status">{where}</p>}
          <div className="grid">
            <button onClick={() => { setFollow(false); cursor.current?.remove(); setEditing(true); }}>Modifier le tracé</button>
            <button aria-pressed={follow} onClick={() => setFollow(!follow)}>{follow ? 'Arrêter le suivi' : 'Suivre en direct'}</button>
          </div>
          <form onSubmit={e => e.preventDefault()}>
            <input aria-label="Titre de l’affiche" placeholder="Titre de l’affiche" maxLength={40} value={title} onChange={e => setTitle(e.target.value)} />
            <select aria-label="Couleurs" value={theme} onChange={e => setTheme(e.target.value)}>{Object.keys(themes).map(n => <option key={n}>{n}</option>)}</select>
          </form>
          <button disabled={filming} onClick={() => { setFilming(true); video(r.path, themes[theme]).catch(e => setShared(e.message)).finally(() => setFilming(false)); }}>{filming ? 'Vidéo en cours…' : 'Créer une vidéo du tracé'}</button>
          <div className="share"><span>Affiche</span>{([['1:1', 1080, 1080], ['9:16', 1080, 1920], ['16:9', 1920, 1080]] as const).map(([n, w, h]) =>
            <button key={n} onClick={() => w !== h && !can('wide_posters') ? setUpsell(true) : picture(r.path, title.trim() || (r.name ?? 'Mon parcours'), `${r.km.toFixed(1)} km · ${minutes} min${up ? ` · ${up.up} m de montée` : ''}`, [w, h], r.target, themes[theme])}>{n}</button>)}</div>
          {upsell && !can('wide_posters') && <p className="hint">Formats 9:16 et 16:9 avec Plus. <a href="#tarifs" target="_blank">Voir les tarifs</a></p>}
          {shared && <p className="hint" role="status">{shared}</p>}
          <div className="links">
            <button onClick={share}>Partager par lien</button>
            <button onClick={() => save('trace.geojson', 'application/geo+json', geojson(r.path))}>GeoJSON</button>
            {results.length > 1 && <button aria-pressed={compare} onClick={() => setCompare(!compare)}>Comparer</button>}
            {mode !== 'bike' && <button onClick={() => setResults(results.map((v, i) => i === pick ? { ...v, path: [...v.path].reverse() } : v))}>Inverser le sens</button>}
          </div>
        </>}
        {view === 'saved' && <div className="list">
          {error && <p role="alert" className="narrow">{error}</p>}
          <div className="grid">
            <button onClick={() => { const d = daily(Object.keys(presets)); load(() => presets[d.name]); setRadius(d.radius); setTab('zone'); }}>Défi du jour : {daily(Object.keys(presets)).name}</button>
            <button onClick={() => { const all = Object.values(presets); load(() => all[Math.floor(Math.random() * all.length)]); setTab('zone'); }}>Forme au hasard</button>
            <label className="chip">Importer un GPX<input type="file" accept=".gpx" onChange={async e => {
              const f = e.target.files?.[0]; e.target.value = '';
              if (!f) return;
              try {
                const path = readGpx(await f.text()), km = length(path.map(p => toXY(p, path[0]))) / 1000;
                reset(); setPick(0); setResults([{ path, km, score: -1, scale: 1, name: f.name.replace(/\.gpx$/i, '') }]); setTab('result');
              } catch (x) { setError((x as Error).message); }
            }} /></label>
          </div>
          <p className="hint">{history().length} créations ({history().reduce((t, h) => t + h.km, 0).toFixed(1)} km) · {outings().reduce((t, k) => t + k, 0).toFixed(1)} km parcourus · record : {Math.max(0, ...outings()).toFixed(1)} km</p>
          <div className="chips badges">{badges(outings()).map(([n, ok]) => <span key={n} className={ok ? 'won' : ''}>{n}</span>)}</div>
          <p className="hint">{outings().length ? `Sorties terminées avec le suivi : ${outings().length}` : 'Terminez une sortie avec le suivi pour débloquer un badge.'}</p>
          {history().length === 0 && <p className="hint">Vos parcours générés apparaîtront ici.</p>}
          {history().map((h, i) => <div className="row" key={`${h.date}-${i}`}>
            <input aria-label="Nom du parcours" defaultValue={h.name ?? h.date.replace(/:\d\d$/, '')} onBlur={e => { edit(i, e.target.value); refresh(n => n + 1); }} />
            <button onClick={() => { reset(); setPick(0); setResults([h]); setTab('result'); setSheet('result'); }}>{h.km.toFixed(1)} km</button>
            <button aria-label="Supprimer" onClick={async () => { if (await ask({ title: 'Supprimer ce parcours ?', text: `« ${h.name ?? h.date} », ${h.km.toFixed(1)} km. Cette action est définitive.`, ok: 'Supprimer', danger: true })) { edit(i); refresh(n => n + 1); } }}>✕</button>
          </div>)}
        </div>}
      </div>
      {view === 'result' && r && !editing && <button className="primary" onClick={gpx}>Exporter en GPX</button>}
    </aside>
    <nav className="tabbar">{[['shape', 'Forme'], ['zone', 'Zone'], ['result', 'Résultat'], ['saved', 'Parcours']].map(([k, n]) =>
      <button key={k} aria-pressed={sheet === k} disabled={(k === 'result' && !r) || (editing && k !== 'result')}
        onClick={() => { if (sheet === k) return setSheet('map'); setSheet(k); if (k !== 'shape') setTab(k); }}>{n}</button>)}</nav>
  </main>;
}
function Root() {
  const [page, setPage] = useState(location.hash);
  useEffect(() => { document.title = page === '#app' ? 'Éditeur | Tracé' : page === '#tarifs' ? 'Tarifs | Tracé' : page === '#communaute' ? 'Communauté (maquette) | Tracé' : legal[page]?.title ?? 'Tracé, dessinez avec vos foulées'; }, [page]);
  const chosen = useRef<P[]>(presets['Cœur']);
  const opened = useRef<Result>();
  useEffect(() => { scrollTo(0, 0); if (page !== '#app') opened.current = undefined; }, [page]);
  useEffect(() => {
    const change = () => setPage(location.hash);
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    if (!page.startsWith('#p=')) return;
    const route = fromLink(page);
    opened.current = route;
    location.replace(route ? '#app' : '#');
  }, [page]);
  if (page === '#communaute') return <Community start={shape => { chosen.current = shape; opened.current = undefined; location.hash = 'app'; }} />;
  if (page === '#tarifs') return client ? <RealPricing /> : <Pricing />;
  if (Object.hasOwn(legal, page)) return <Legal key={page} page={page} />;
  return page === '#app' ? <App initial={chosen.current} open={opened.current} keep={shape => { chosen.current = shape; }} /> : <Landing start={(s, saved) => { opened.current = saved; if (s) chosen.current = s; location.hash = 'app'; }} />;
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => caches.open('app'))
    .then(c => c.addAll([location.pathname, ...performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin))]))
    .catch(() => {});
}
createRoot(document.getElementById('root')!).render(<Guard><Root /></Guard>);
