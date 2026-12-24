import { Component, type ReactNode } from 'react';

export class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="landing" role="alert"><h1>Un problème est survenu.</h1><p>Vos parcours enregistrés sont conservés.</p>
      <button onClick={() => { location.hash = ''; location.reload(); }}>Revenir à l’accueil</button></div>;
  }
}
