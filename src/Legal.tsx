import { legal } from './legal';

export const LegalLinks = () => <p className="legal-links">{Object.entries(legal).map(([href, d]) => <a key={href} href={href}>{d.title}</a>)}</p>;

export function Legal({ page }: { page: string }) {
  const doc = legal[page];
  return <div className="landing legal">
    <nav><a className="brand" href="#">Tracé</a><a href="#app">Ouvrir l’éditeur</a></nav>
    <h1>{doc.title}</h1>
    <p>Mise à jour le 24 décembre 2026.</p>
    {doc.parts.map(([t, text]) => <section key={t}><h2>{t}</h2><p>{text}</p></section>)}
    <footer><LegalLinks /></footer>
  </div>;
}
