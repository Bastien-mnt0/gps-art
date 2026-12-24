import { Nav } from './Nav';
import { useState } from 'react';
import { LegalLinks } from './LegalPage';
import type { P } from './engine';
import { presets } from './shapes';

const creations = [['Cœur', 'Camille', 6.2, 48, '#ff6848'], ['Étoile', 'Noa', 8.4, 63, '#facc15'], ['Chat', 'Sam', 11.3, 37, '#a78bfa'], ['Infini', 'Lou', 5.1, 29, '#38bdf8'], ['Couronne', 'Alex', 9.7, 54, '#34d399'], ['Lune', 'Charlie', 7.5, 41, '#f472b6']] as const;
const ranking = [['Noa', 14, 112], ['Camille', 11, 86], ['Sam', 8, 74]] as const;
const Art = ({ shape }: { shape: P[] }) => <svg viewBox="-50 -50 100 100" aria-hidden="true"><path d={`M${shape.join('L')}Z`} /></svg>;

export function Community({ start }: { start: (shape: P[]) => void }) {
  const [liked, setLiked] = useState<string[]>([]);
  const [kept, setKept] = useState<string[]>([]);
  const [mine, setMine] = useState(false);
  const [message, setMessage] = useState('');
  const toggle = (list: string[], name: string) => list.includes(name) ? list.filter(n => n !== name) : [...list, name];
  const fake = () => setMessage('Maquette : rien n’est envoyé ni enregistré. Cette action demandera un serveur.');
  const shown = mine ? creations.filter(c => kept.includes(c[0])) : creations;
  return <div className="landing community">
    <Nav current="#communaute" />
    <header className="club">
      <h1>Des dessins qui donnent envie de sortir.</h1>
      <p>Piochez une idée, essayez-la dans votre quartier.</p>
      <p role="note" className="mock"><strong>Maquette.</strong> Personnes, chiffres et classement sont fictifs.</p>
    </header>

    <div className="bar-title"><h2>Galerie</h2>
      <div className="segmented" role="group" aria-label="Filtrer la galerie">
        <button aria-pressed={!mine} onClick={() => setMine(false)}>Tout</button>
        <button aria-pressed={mine} onClick={() => setMine(true)}>Ma collection ({kept.length})</button>
      </div></div>
    {!shown.length && <p className="empty">Votre collection est vide. Ajoutez un dessin avec le signet.</p>}
    <div className="cards">{shown.map(([name, author, km, likes, color]) => <article key={name} style={{ '--tone': color } as React.CSSProperties}>
      <div className="visual"><Art shape={presets[name]} /><span>{km.toLocaleString('fr-FR')} km</span></div>
      <h3>{name}</h3>
      <p><i aria-hidden="true">{author[0]}</i>{author}</p>
      <div className="acts">
        <button className="try" onClick={() => start(presets[name])}>Essayer ce dessin</button>
        <button aria-label={`J’aime ${name}`} aria-pressed={liked.includes(name)} onClick={() => setLiked(toggle(liked, name))}>{liked.includes(name) ? '♥' : '♡'} {likes + (liked.includes(name) ? 1 : 0)}</button>
        <button aria-label={`Garder ${name}`} aria-pressed={kept.includes(name)} onClick={() => setKept(toggle(kept, name))}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h8v12l-4-3-4 3z" /></svg></button>
      </div>
    </article>)}</div>

    <section className="challenge">
      <div><small>Défi de la semaine</small><h2>Une étoile de moins de 10 km</h2>
        <div className="acts"><button className="try" onClick={() => start(presets['Étoile'])}>Relever le défi</button><button onClick={fake}>Publier mon résultat</button></div></div>
      <Art shape={presets['Étoile']} />
    </section>

    <h2>Classement fictif</h2>
    <ol className="podium">{ranking.map(([n, d, km], i) => <li key={n}><b>{i + 1}</b><i aria-hidden="true">{n[0]}</i><strong>{n}</strong><span>{d} dessins · {km} km</span></li>)}</ol>

    <section className="join"><h2>Rejoindre la communauté</h2><p>Profils et publication arriveront avec un serveur.</p>
      <button className="try" onClick={fake}>Créer un profil</button></section>
    {message && <p role="status" className="note-toast">{message}</p>}
    <footer><LegalLinks /></footer>
  </div>;
}
