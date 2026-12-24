# Tests du 24 décembre 2026 (Linux, Chromium)
- `npm test` et `npm run build` : réussis.
- `e2e/smoke.py` : 79/79 contrôles réussis (services externes simulés par le script ; inclut axe).
- Contrôles ciblés : réouverture d’un parcours, nom du GPX, suppression refusée puis acceptée, « Tracer » désactivé, stockage abîmé.
- Corrigé pendant les tests : `noscript` mal placé (compilation), rôles d’onglets retirés à tort.

## Non testé
Windows, téléphone réel, Safari, Firefox, vrais serveurs cartographiques, Supabase et Stripe, suivi GPS en extérieur, performances.

## Version 3
`e2e/smoke.py` avec rues simulées : 83/83 contrôles réussis. Non testé sur de vraies rues ni sous Windows ; la qualité des formes proposées reste à juger sur place.

## Version 4
85/85 contrôles (services simulés) et tests unitaires réussis. Virages non essayés en extérieur ; effet du nouveau routage non évalué sur de vraies rues ; affiches à thème et météo sans contrôle visuel.

## Version 5
93/93 contrôles réussis ; page Communauté vérifiée sur capture. Carte du relief non testée avec de vraies tuiles. Avant un usage public, vérifier les conditions d’OpenTopoMap.
