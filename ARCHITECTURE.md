# Architecture

React, TypeScript, Vite, Leaflet. Routes par ancre : accueil, `#app`, `#tarifs`.

- `engine.ts` : correspondance dessin et rues, métriques ; exécuté dans `worker.ts`.
- `osm.ts` : Overpass avec serveurs de secours et cache de 7 jours.
- `main.tsx`, `Editor.tsx` : éditeur ; `shapes.ts`, `extras.ts` : formes, fichiers, historique.
- `Pricing.tsx`, `plans.ts` : démonstration (`localStorage`, clé `trace-demo`).
- `billing.ts`, `RealPricing.tsx`, `supabase/` : socle réel, inactif sans variables d’environnement, jamais testé avec Stripe. Voir `MONETIZATION.md`.

Données dans le navigateur uniquement. La zone recherchée est envoyée aux services cartographiques.

- `Guard.tsx` : écran de secours en cas d’erreur de rendu.
- `LegalPage.tsx` : pages et liens légaux (`legal.ts` contient les textes).
