import type { P } from './engine';
import { presets } from './shapes';

const Art = ({ shape }: { shape: P[] }) =>
  <svg viewBox="-50 -50 100 100" aria-hidden="true"><path pathLength={1} d={`M${shape.join('L')}Z`} /></svg>;
const steps = [
  ['Dessinez', 'Tracez à la main, importez un logo ou écrivez un prénom.'],
  ['Placez', 'Cherchez une adresse, puis ajustez le cercle sur la carte.'],
  ['Courez', 'Comparez les variantes et emportez le fichier GPX sur votre montre.'],
];

const features = [
  ['🧭', 'Placement automatique', 'Essaie plusieurs positions et angles pour trouver les rues qui suivent le mieux votre dessin.'],
  ['⚖️', 'Variantes comparées', 'Jusqu’à 5 parcours, notés sur la fidélité, les chemins, les demi-tours et la montée.'],
  ['✏️', 'Éditeur de tracé', 'Déplacez un passage, verrouillez un segment, annulez à volonté.'],
  ['📍', 'Suivi en direct', 'Distance restante, alerte d’écart et message d’arrivée.'],
  ['🖼️', 'Affiches à partager', 'Formats carré, story et paysage avec vos statistiques.'],
  ['🏅', 'Défis et badges', 'Une forme du jour et des badges gagnés en terminant vos sorties.'],
  ['⛰️', 'Profil d’altitude', 'Repérez les montées directement sur la carte.'],
  ['📤', 'GPX et GeoJSON', 'Exportez vers votre application ou votre montre, ou importez un GPX.'],
];

export function Landing({ start }: { start: (shape?: P[]) => void }) {
  return <div className="landing">
    <nav><b>Tracé</b><button onClick={() => start()}>Ouvrir l’éditeur</button></nav>
    <header className="hero">
      <div>
        <h1>Vos rues deviennent <em>votre toile.</em></h1>
        <p>Transformez une forme en un parcours qui suit de vraies rues, pour courir, marcher ou rouler.</p>
        <button className="cta" onClick={() => start()}>Créer mon parcours</button>
        <small>Sans compte. Vos images restent sur votre appareil.</small>
      </div>
      <Art shape={presets['Cœur']} />
    </header>
    <ol>{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
    <h2>Tout pour passer du dessin à la sortie</h2>
    <ul className="features">{features.map(([i, t, d]) => <li key={t}><span aria-hidden="true">{i}</span><h3>{t}</h3><p>{d}</p></li>)}</ul>
    <h2>Commencez par une forme</h2>
    <div className="gallery">{Object.entries(presets).map(([n, s]) => <button key={n} onClick={() => start(s)}><Art shape={s} />{n}</button>)}</div>
    <footer>Données © contributeurs OpenStreetMap. Vérifiez toujours un parcours sur place avant de partir.</footer>
  </div>;
}
