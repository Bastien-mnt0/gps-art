import type { ReactNode } from 'react';

const pages = [['#', 'Accueil'], ['#app', 'Éditeur'], ['#communaute', 'Communauté'], ['#tarifs', 'Tarifs']];

export const Nav = ({ current, children }: { current?: string; children?: ReactNode }) =>
  <nav className="site-nav" aria-label="Navigation principale">
    <a className="brand" href="#">Tracé</a>
    {children}
    <span className="menu">{pages.map(([href, name]) => <a key={href} href={href} aria-current={current === href ? 'page' : undefined}>{name}</a>)}</span>
  </nav>;
