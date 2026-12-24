import { Nav } from './Nav';
import type { P } from './engine';
import { LegalLinks } from './LegalPage';
import { euro, plans, saving } from './plans';
import { history, type Saved } from './extras';
import { fit, presets } from './shapes';

const Art = ({ shape, closed = true }: { shape: P[]; closed?: boolean }) =>
  <svg viewBox="-50 -50 100 100" aria-hidden="true"><path pathLength={1} d={`M${shape.join('L')}${closed ? 'Z' : ''}`} /></svg>;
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
  ['Découverte', '« Trouve-moi un dessin » essaie les formes sur vos rues.'],
  ['Lien', 'Partagez un tracé sans compte ni serveur.'],
  ['Suivi', 'Distance restante, alerte d’écart et arrivée.'],
  ['Partage', 'Affiches carrée, verticale et horizontale.'],
  ['Fichiers', 'Export GPX et GeoJSON, import GPX.'],
];

export function Landing({ start }: { start: (shape?: P[], saved?: Saved) => void }) {
  const mine = history().slice(0, 6);
  return <div className="landing">
    <Nav current="#" />
    <header className="hero">
      <div>
        <h1>Dessinez avec vos foulées.</h1>
        <p>Une forme, un quartier, et Tracé cherche les rues qui la dessinent. À pied ou à vélo.</p>
        <button className="cta" onClick={() => start()}>Créer mon parcours</button>
        <p className="from"><a href="#tarifs"><b>Gratuit</b> pour créer. <b>Plus à {euro(plans[1].month)}</b> par mois.</a></p>
        <small>Sans compte. Vos images restent sur votre appareil.</small>
      </div>
      <div className="sheet"><Art shape={presets['Cœur']} /></div>
    </header>
    <section className="prices" aria-labelledby="prix">
      <h2 id="prix">Des prix clairs</h2>
      <p>Démonstration : aucun paiement réel. Les fonctions marquées « prévu » n’existent pas encore.</p>
      <div>{plans.map(p => <article key={p.id} className={p.id}>
        <h3>{p.name}</h3>
        <strong>{euro(p.month)}</strong><span>{p.month ? 'par mois' : 'pour toujours'}</span>
        <small>{p.year ? `ou ${euro(p.year)} par an, ${euro(saving(p))} économisés` : p.terms}</small>
        <ul>{[...p.lines, ...p.soon.slice(0, 2).map(s => `${s} (prévu)`)].map(x => <li key={x}>{x}</li>)}</ul>
        <a className={p.id === 'plus' ? 'cta' : 'ghost'} href={p.month ? '#tarifs' : '#app'}>{p.month ? `Découvrir ${p.name}` : 'Commencer'}</a>
      </article>)}</div>
    </section>
    {mine.length > 0 && <><h2>Vos parcours</h2><div className="gallery">{mine.map((h, i) => <div key={i}><button aria-label={`Ouvrir ${h.name ?? 'le parcours'} de ${h.km.toFixed(1)} km`} onClick={() => start(undefined, h)}><Art shape={drawing(h.path)} closed={false} /></button><div>{h.km.toFixed(1)} km</div></div>)}</div></>}
    <h2>Du dessin à la sortie</h2>
    <ol className="steps">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
    <h2>Ce que fait l’éditeur</h2>
    <dl className="features">{features.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    <h2>Partir d’une forme</h2>
    <div className="gallery">{Object.entries(presets).map(([n, s]) => <button key={n} onClick={() => start(s)}><Art shape={s} />{n}</button>)}</div>
    <footer>Données © contributeurs OpenStreetMap. Vérifiez un parcours sur place avant de partir.<LegalLinks /></footer>
  </div>;
}
