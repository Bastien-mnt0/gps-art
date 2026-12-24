import type { P } from './engine';
import { history } from './extras';
import { fit, presets } from './shapes';

const Art = ({ shape, closed = true, course }: { shape: P[]; closed?: boolean; course?: boolean }) =>
  <svg viewBox="-50 -50 100 100" aria-hidden="true"><path pathLength={1} d={`M${shape.join('L')}${closed ? 'Z' : ''}`} />
    {course && <>{[12, 24, 36, 48].map(i => <circle key={i} cx={shape[i][0]} cy={shape[i][1]} r="3.2" />)}<polygon points={`${shape[0][0]},${shape[0][1] - 5} ${shape[0][0] + 4.5},${shape[0][1] + 3} ${shape[0][0] - 4.5},${shape[0][1] + 3}`} /></>}
  </svg>;
const drawing = (path: P[]) => fit(path.map(([a, o]): P => [(o - path[0][1]) * 1e5 * Math.cos(path[0][0] * Math.PI / 180), (path[0][0] - a) * 1e5]));
const steps = [
  ['Dessinez', 'À main levée, depuis une image ou avec un prénom.'],
  ['Placez', 'Choisissez un quartier et réglez la taille du cercle.'],
  ['Sortez', 'Comparez les variantes, puis suivez le tracé ou exportez-le.'],
];
const features = [
  ['Placement', 'Recherche la position et l’angle qui suivent le mieux votre forme.'],
  ['Variantes', 'Jusqu’à cinq parcours comparés : fidélité, voies, demi-tours, montée.'],
  ['Retouche', 'Déplacez un passage, verrouillez un segment, annulez.'],
  ['Suivi', 'Distance restante, alerte d’écart et arrivée.'],
  ['Partage', 'Affiches carrée, verticale et horizontale.'],
  ['Fichiers', 'Export GPX et GeoJSON, import GPX.'],
];

export function Landing({ start }: { start: (shape?: P[]) => void }) {
  const mine = history().slice(0, 6);
  return <div className="landing">
    <nav><span className="brand">Tracé</span><button onClick={() => start()}>Ouvrir l’éditeur</button></nav>
    <header className="hero">
      <div>
        <h1>Dessinez avec vos foulées.</h1>
        <p>Une forme, un quartier, et Tracé cherche les rues qui la dessinent. À pied ou à vélo.</p>
        <button className="cta" onClick={() => start()}>Créer mon parcours</button>
        <small>Sans compte. Vos images restent sur votre appareil.</small>
      </div>
      <div className="sheet"><Art shape={presets['Cœur']} course /></div>
    </header>
    {mine.length > 0 && <><h2>Vos parcours</h2><div className="gallery">{mine.map((h, i) => <div key={i}><button onClick={() => start()}><Art shape={drawing(h.path)} closed={false} /></button><div>{h.km.toFixed(1)} km</div></div>)}</div></>}
    <h2>Du dessin à la sortie</h2>
    <ol className="steps">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
    <h2>Ce que fait l’éditeur</h2>
    <dl className="features">{features.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    <h2>Partir d’une forme</h2>
    <div className="gallery">{Object.entries(presets).map(([n, s]) => <button key={n} onClick={() => start(s)}><Art shape={s} />{n}</button>)}</div>
    <footer>Données © contributeurs OpenStreetMap. Vérifiez un parcours sur place avant de partir.</footer>
  </div>;
}
