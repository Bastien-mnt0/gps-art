# Monétisation

Désactivée tant que `VITE_SUPABASE_URL` est absente : tout reste gratuit.

**Hébergement.** GitHub Pages n’est pas prévu pour un SaaS commercial. Publiez le dossier `dist` sur un hébergeur statique qui l’autorise (vérifiez ses conditions), puis désactivez `.github/workflows/deploy.yml`.

## Mise en place (mode test Stripe)
1. Créez un projet Supabase et exécutez `supabase/schema.sql`. Dans Authentication, ajoutez l’adresse du site aux URL de redirection.
2. Dans Stripe (mode test) : un produit « Plus », deux prix (3,99 € par mois, 29,99 € par an), et activez le portail client (résiliation, factures, moyen de paiement).
3. `npx supabase link`, puis `npx supabase secrets set STRIPE_SECRET_KEY=sk_test_… STRIPE_WEBHOOK_SECRET=whsec_… STRIPE_PRICE_PLUS_MONTH=price_… STRIPE_PRICE_PLUS_YEAR=price_… SITE_URL=https://votre-site/`
4. `npx supabase functions deploy stripe`
5. Webhook Stripe vers `https://PROJET.supabase.co/functions/v1/stripe` : `checkout.session.completed`, `customer.subscription.created`, `.updated`, `.deleted`, `invoice.paid`, `invoice.payment_failed`.
6. Côté site, fichier `.env.local` : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (clé publique). Ne mettez jamais une clé secrète dans une variable `VITE_`.

## À tester
Carte `4242 4242 4242 4242` (réussie), `4000 0000 0000 0002` (refusée), résiliation et changement de périodicité via le portail, renouvellement avec une horloge de test.

## Limite
Placement et affiches s’exécutent dans le navigateur : ce verrou est contournable. Seule une fonction exécutée côté serveur peut être réellement réservée.

## Offres
Affichage et droits : `src/plans.ts`. Montants facturés : les prix Stripe.

## Pas encore fait
Plan Pro, publicité, administration, suppression de compte, CGV, politique de confidentialité, consentement.
