import { Nav } from './Nav';
import { useState } from 'react';
import { client, pay, useAccount } from './billing';
import { LegalLinks } from './LegalPage';
import { offers } from './plans';

const labels: Record<string, string> = { active: 'Actif', trialing: 'Essai', past_due: 'Paiement échoué', incomplete: 'Paiement en attente', unpaid: 'Impayé', canceled: 'Expiré' };

export function RealPricing() {
  const { session, row, demo, setDemo } = useAccount();
  const [checkout, setCheckout] = useState(false);
  const [interval, setPeriod] = useState<'month' | 'year'>('month');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const run = (p: Promise<unknown>) => p.catch(e => setMessage(e.message));
  const login = async () => {
    const { error } = await client!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    setMessage(error ? 'Envoi impossible. Vérifiez l’adresse.' : 'Ouvrez le lien reçu par e-mail dans ce navigateur, puis revenez sur Tarifs.');
  };
  return <div className="landing pricing">
    <Nav current="#tarifs" />
    <h1>Tarifs</h1>
    {!client && <p className="demo">Maquette de test : aucun paiement réel, aucune carte demandée.</p>}
    <div className="segmented">{(['month', 'year'] as const).map(k => <button key={k} aria-pressed={interval === k} onClick={() => setPeriod(k)}>{k === 'month' ? 'Mensuel' : 'Annuel'}</button>)}</div>
    <div className="offers">{offers.map(o => <section key={o.id} className={o.id}>
      <h2>{o.name}</h2><strong>{o[interval]}</strong>
      <ul>{o.lines.map(l => <li key={l}>{l}</li>)}</ul>
      {o.id === 'plus' && !client && demo?.plan !== 'plus' && <button className="primary" onClick={() => { setMessage(''); setCheckout(true); }}>Essayer l’abonnement</button>}
      {o.id === 'plus' && session && row?.plan !== 'plus' && <button className="primary" onClick={() => run(pay('checkout', interval))}>Passer à Plus</button>}
    </section>)}</div>
    <h2>Mon abonnement</h2>
    {!client ? <>
      {checkout && <div className="checkout" role="group" aria-label="Paiement simulé">
        <b>Plus, {offers[1][interval]}</b>
        <div className="chips">
          <button className="primary" onClick={() => {
            const end = new Date(); if (interval === 'month') end.setMonth(end.getMonth() + 1); else end.setFullYear(end.getFullYear() + 1);
            setDemo({ plan: 'plus', interval, end: end.toISOString() }); setCheckout(false); setMessage('Paiement simulé réussi.');
          }}>Simuler un paiement réussi</button>
          <button onClick={() => { setDemo({ plan: 'free', interval }); setCheckout(false); setMessage('Paiement simulé refusé. La formule reste Gratuit.'); }}>Simuler un refus</button>
          <button onClick={() => setCheckout(false)}>Annuler</button>
        </div>
      </div>}
      <p>{demo?.plan === 'plus' ? `Formule Plus (démo), ${offers[1][demo.interval]}. Renouvellement fictif le ${new Date(demo.end!).toLocaleDateString('fr-FR')}.` : demo ? 'Formule Gratuit (démo) : placement automatique et formats 9:16 et 16:9 verrouillés.' : 'Démo inactive : toutes les fonctions sont ouvertes.'}</p>
      <div className="chips">
        {demo?.plan === 'plus' && <button onClick={() => { setDemo({ plan: 'free', interval: demo.interval }); setMessage('Abonnement de démo résilié.'); }}>Résilier</button>}
        {demo ? <button onClick={() => { setDemo(null); setCheckout(false); setMessage(''); }}>Quitter la démo</button>
          : <button onClick={() => setDemo({ plan: 'free', interval })}>Voir la version gratuite</button>}
      </div>
    </> : !session
      ? <form onSubmit={e => { e.preventDefault(); run(login()); }}><input type="text" inputMode="email" aria-label="Adresse e-mail" placeholder="Votre adresse e-mail" value={email} onChange={e => setEmail(e.target.value)} /><button>Recevoir un lien</button></form>
      : <>
        <p>{session.user.email}, formule {row?.plan === 'plus' ? 'Plus' : 'Gratuit'}{row && labels[row.status] ? `, ${labels[row.status].toLowerCase()}` : ''}.
          {row?.plan === 'plus' && row.period_end && ` ${row.cancel_at_end ? 'Se termine' : 'Renouvellement'} le ${new Date(row.period_end).toLocaleDateString('fr-FR')}.`}</p>
        <div className="chips">
          {row && <button onClick={() => run(pay('portal'))}>Factures, paiement et résiliation</button>}
          <button onClick={() => client!.auth.signOut()}>Se déconnecter</button>
        </div>
      </>}
    {message && <p role="status">{message}</p>}
    <h2>Questions</h2>
    <p>La résiliation se fait depuis le portail Stripe. Vos parcours enregistrés dans ce navigateur restent accessibles.</p>
    <p>Le paiement est traité par Stripe : Tracé ne reçoit jamais votre numéro de carte.</p>
    <footer><LegalLinks /></footer>
  </div>;
}
