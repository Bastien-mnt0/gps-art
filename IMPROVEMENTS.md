# Améliorations réalisées (numéros de AUDIT.md)
- 1 : `LegalPage.tsx` et imports.
- 2, 15 : `Landing.tsx`, `main.tsx`.
- 3 : `Guard.tsx`.
- 4, 11, 12 : `extras.ts`, `main.tsx`.
- 7 à 10, 13, 14 : `main.tsx`.
- 16 : `RealPricing.tsx` (compilé, non testé : nécessite Supabase).
- 17 : `index.html`.

# Non réalisées
- 5, 30 : informations et décision que seul l’éditeur possède.
- 6 : service à choisir et à payer.
- 18 à 29, et la refonte graphique complète : reportées, cette passe a priorisé les bugs et la fiabilité.

## Version 3
- « Trouve-moi un dessin » : chaque forme est calculée sur les rues de la zone (3 orientations), cinq meilleures affichées (`worker.ts`, `main.tsx`).
- Six nouvelles formes (`shapes.ts`).
- Partage par lien sans serveur, sur confirmation (`extras.ts`, `main.tsx`).

Non réalisé parmi la demande : studio d’affiches, vidéo, navigation virage par virage, communauté, météo, tableau de bord, refonte visuelle, profils de routage.

## Version 4
- Routage : les voies adaptées au mode sont favorisées (`osm.ts`, `engine.ts`).
- Météo actuelle au départ (Open-Meteo).
- Indications de virage pendant le suivi, sans noms de rues.
- Statistiques dans « Parcours ».
- Affiche : titre et quatre thèmes. Vidéo du tracé, sans fond de carte.

Non réalisé : communauté, profils et classements (serveur nécessaire), refonte visuelle, fond de carte sur les affiches, vues satellite et 3D.

## Version 5
- Page `#communaute` en maquette (`Community.tsx`) : exemples fictifs, rien n’est envoyé ni conservé.
- Carte du relief OpenTopoMap au choix, mentionnée dans la confidentialité.

## Version 6
- Page Communauté redessinée (cartes, filtre, « Essayer ce dessin », défi, podium), toujours en maquette.
- « Ouvrir l’éditeur » mis en bouton principal.

## Version 7
- Barre de navigation commune (`Nav.tsx`) et accès Accueil, Communauté, Tarifs depuis l’éditeur.
- Le dessin en cours est conservé quand on change de page (sans rechargement).
- Corrigé : « Comparer » et « FAQ » passés en orange par erreur en version 6.

## Version 8
- Serveurs de rues : second essai après 502/503/504, zone alignée sur une grille pour réutiliser le cache, cache ancien en secours, demande moins lourde, message clair.
- `VITE_OVERPASS_URL` réglable dans les variables du dépôt GitHub.
- Boutons de fond de carte et de zoom en thème sombre.

## Version 9
- Une valeur `VITE_OVERPASS_URL` invalide est ignorée au lieu de bloquer ; les serveurs publics restent en secours.

## Version 10
- Fenêtres du navigateur remplacées par des popups maison (`popup.ts`) : suppression, partage, copie du lien.
