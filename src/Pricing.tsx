import { Nav } from './Nav';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useAccount, type Demo } from './billing';
import { LegalLinks } from './LegalPage';
import { comparison, euro, faq, plans, saving, type Plan } from './plans';

type Period = 'month' | 'year';
const states = { active: 'Actif', past_due: 'Paiement échoué', canceling: 'Résiliation programmée', expired: 'Expiré' };
const later = (p: Period) => { const d = new Date(); if (p === 'month') d.setMonth(d.getMonth() + 1); else d.setFullYear(d.getFullYear() + 1); return d.toISOString(); };
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function Pricing() {
  const { demo, setDemo } = useAccount();
  const [period, setPeriod] = useState<Period>('month');
  const [signed, setSigned] = useState(false);
  const [flow, setFlow] = useState<{ plan: Plan; step: number; failed?: boolean }>();
  const [toast, setToast] = useState('');
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [column, setColumn] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current!; if (flow && !d.open) d.showModal(); if (!flow && d.open) d.close(); }, [flow]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const current: Plan = !demo || demo.status === 'expired' ? 'free' : demo.plan;
  const paid = demo && demo.plan !== 'free' ? demo : null;
  const price = (id: Plan, p: Period = period) => plans.find(x => x.id === id)![p];
  const name = (id: Plan) => plans.find(x => x.id === id)!.name;
  const unit = period === 'month' ? 'par mois' : 'par an';
  const update = (next: Demo, message: string) => { setDemo(next); setToast(message); };
  const choose = (id: Plan) => {
    if (id === 'free') return paid ? setFlow({ plan: 'free', step: 0 }) : void (location.hash = 'app');
    setFlow({ plan: id, step: 1 });
  };
  const finish = (ok: boolean) => {
    if (!ok) { setFlow({ ...flow!, step: 4, failed: true }); return setToast('Paiement simulé refusé'); }
    update({ plan: flow!.plan, interval: period, end: later(period), status: 'active' }, `Abonnement ${name(flow!.plan)} simulé`);
    setFlow({ ...flow!, step: 4, failed: false });
  };
  const toggle = <div className="segmented" role="group" aria-label="Facturation">{(['month', 'year'] as const).map(k =>
    <button key={k} aria-pressed={period === k} onClick={() => setPeriod(k)}>{k === 'month' ? 'Mensuel' : 'Annuel'}</button>)}</div>;

  return <div className="landing pricing">
    <div className="ribbon">Mode démonstration : aucun paiement réel</div>
    <Nav current="#tarifs"><span className="links"><button onClick={() => go('compare')}>Comparer</button><button onClick={() => go('faq')}>FAQ</button>
        <button className="account" onClick={() => { setSigned(!signed); setToast(signed ? 'Déconnecté (démo)' : 'Connecté (démo)'); }} aria-label={signed ? 'Se déconnecter (démo)' : 'Se connecter (démo)'}>{signed ? 'DM' : 'Connexion'}</button></span></Nav>

    <header className="lead">
      <h1>Le bon équipement pour chaque parcours.</h1>
      <p>Commencez gratuitement. Passez à la vitesse supérieure quand vos créations prennent de l’ampleur.</p>
      {toggle}
      <p className="gain">{period === 'year' ? `Jusqu’à ${Math.round(Math.max(...plans.slice(1).map(p => saving(p) / (p.month * 12))) * 100)} % d’économie sur l’année` : 'Sans engagement. Résiliation à tout moment.'}</p>
    </header>

    <div className="tiers">{plans.map(p => <section key={p.id} className={p.id}>
      <h2>{p.name}{p.id === 'plus' && <em>Recommandé</em>}{current === p.id && demo && <em>Formule actuelle</em>}</h2>
      <p>{p.pitch}</p>
      <div className="price" key={period}><strong>{euro(p[period])}</strong><span>{p.month ? unit : 'pour toujours'}</span></div>
      <small>{period === 'year' && p.year ? `Soit ${euro(p.year / 12)} par mois, ${euro(saving(p))} économisés` : p.terms}</small>
      <button className={p.id === 'plus' ? 'primary' : ''} disabled={current === p.id && !!paid && paid.interval === period} onClick={() => choose(p.id)}>{current === p.id && paid?.interval === period ? 'Votre formule' : p.id === 'free' && paid ? 'Revenir à Free' : p.cta}</button>
      <ul>{p.lines.map(l => <li key={l}>{l}</li>)}{p.soon.map(l => <li key={l} className="soon">{l}<i>Prévu</i></li>)}</ul>
    </section>)}</div>

    {paid && <section className="mine">
      <h2>Mon abonnement simulé</h2>
      <p>{name(paid.plan)}, {euro(price(paid.plan, paid.interval))} {paid.interval === 'month' ? 'par mois' : 'par an'}. {states[paid.status ?? 'active']}.
        {paid.status !== 'expired' && ` ${paid.status === 'canceling' ? 'Accès jusqu’au' : 'Prochaine échéance fictive le'} ${new Date(paid.end!).toLocaleDateString('fr-FR')}.`}</p>
      <div className="chips">
        <label>État simulé <select value={paid.status ?? 'active'} onChange={e => update({ ...paid, status: e.target.value as keyof typeof states }, 'État simulé modifié')}>{Object.entries(states).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {paid.status === 'canceling' ? <button onClick={() => update({ ...paid, status: 'active' }, 'Résiliation annulée')}>Reprendre l’abonnement</button>
          : <button onClick={() => setFlow({ plan: 'free', step: 0 })}>Résilier</button>}
      </div>
    </section>}
    {demo && <button className="reset" onClick={() => update(null, 'Simulation réinitialisée')}>Réinitialiser la démo</button>}

    <h2 id="compare">Comparer en détail</h2>
    <label className="switch">Afficher seulement les différences<input type="checkbox" role="switch" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} /></label>
    <div className="segmented pick">{plans.map((p, i) => <button key={p.id} aria-pressed={column === i} onClick={() => setColumn(i)}>{p.name}</button>)}</div>
    <table data-column={column}>
      <thead><tr><th>Fonction</th>{plans.map(p => <th key={p.id}>{p.name}</th>)}</tr></thead>
      <tbody>{comparison.map(([group, rows]) => <Fragment key={group}>
        <tr className="group"><th colSpan={4}>{group}</th></tr>
        {rows.filter(r => !onlyDiff || new Set(r.slice(1)).size > 1).map(([label, ...cells]) => <tr key={label}><th>{label}</th>{cells.map((c, i) =>
          <td key={i}>{c === true ? <span className="yes" aria-label="Inclus">✓</span> : c === false ? <span aria-label="Non inclus">–</span> : <i>{c}</i>}</td>)}</tr>)}
      </Fragment>)}</tbody>
    </table>

    <h2>Gratuit, et plus tard financé avec discrétion</h2>
    <p className="note">Le modèle prévu place une annonce hors de la carte en version Free, et aucune avec Plus ou Pro. Aucune publicité n’est diffusée aujourd’hui.</p>
    <div className="ads">{['Free', 'Plus et Pro'].map((t, i) => <figure key={t}><div><b />{i === 0 && <span>Emplacement publicitaire</span>}</div><figcaption>{t}</figcaption></figure>)}</div>

    <h2 id="faq">Questions fréquentes</h2>
    <div className="faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    <footer>Maquette : aucun compte, paiement ou abonnement réel. Prix indicatifs.<LegalLinks /></footer>

    <dialog ref={dialog} onClose={() => setFlow(undefined)}>{flow && <>
      <small>Mode démonstration : aucun paiement réel</small>
      {flow.step === 0 && <><h2>Résilier la formule ?</h2><p>Vous gardez l’accès jusqu’à la fin de la période. Vos parcours restent enregistrés.</p>
        <button className="primary" onClick={() => { if (paid) update({ ...paid, status: 'canceling' }, 'Résiliation programmée'); setFlow(undefined); }}>Confirmer la résiliation</button></>}
      {flow.step === 1 && <><h2>1. Votre formule</h2>{toggle}<div className="segmented">{(['plus', 'pro'] as const).map(id => <button key={id} aria-pressed={flow.plan === id} onClick={() => setFlow({ plan: id, step: 1 })}>{name(id)}</button>)}</div>
        <button className="primary" onClick={() => setFlow({ ...flow, step: 2 })}>Voir le récapitulatif</button></>}
      {flow.step === 2 && <><h2>2. Récapitulatif</h2><p>{paid ? `${name(paid.plan)} vers ${name(flow.plan)}` : `Formule ${name(flow.plan)}`}</p><div className="price"><strong>{euro(price(flow.plan))}</strong><span>{unit}</span></div>
        <button className="primary" onClick={() => setFlow({ ...flow, step: 3 })}>Continuer vers le paiement fictif</button></>}
      {flow.step === 3 && <><h2>3. Paiement fictif</h2><div className="card">Carte de démonstration<b>0000 0000 0000 0000</b></div><p>Aucune saisie nécessaire. Choisissez le résultat à simuler.</p>
        <button className="primary" onClick={() => finish(true)}>Simuler un succès</button><button onClick={() => finish(false)}>Simuler un refus</button></>}
      {flow.step === 4 && <><h2>{flow.failed ? 'Paiement refusé' : 'Vous êtes sur ' + name(flow.plan)}</h2><p>{flow.failed ? 'Votre formule n’a pas changé.' : 'L’abonnement simulé est actif sur ce navigateur.'}</p>
        <button className="primary" onClick={() => flow.failed ? setFlow({ ...flow, step: 3 }) : setFlow(undefined)}>{flow.failed ? 'Réessayer' : 'Terminer'}</button></>}
      <button className="quiet" onClick={() => setFlow(undefined)}>Fermer</button>
    </>}</dialog>
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
