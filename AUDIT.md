# Audit de Tracé
Application React/TypeScript qui transforme un dessin en parcours GPS sur de vraies rues (OpenStreetMap). Priorités : C critique, É élevé, M moyen, F faible.

| # | P | Problème | Pourquoi c’est gênant | Solution |
|--|--|--|--|--|
|1|C|`Legal.tsx` et `legal.ts` confondus sous Windows|Page blanche|Renommer|
|2|É|« Vos parcours » à l’accueil n’ouvre pas le parcours choisi|Fonction cassée|Ouvrir le parcours|
|3|É|Une erreur de rendu vide l’écran|Utilisateur bloqué|Écran de secours|
|4|É|Stockage local abîmé non filtré|Plantage possible|Valider les données|
|5|É|Mentions légales avec champs `[à compléter]`|Non publiable|Informations de l’éditeur|
|6|É|Serveurs publics Overpass et tuiles OSM|Limites d’usage|Services dédiés|
|7|M|Recherche d’adresse sans chargement ni délai|Doubles envois, attente muette|État et délai|
|8|M|Erreur HTTP de Nominatim non vérifiée|Message flou|Vérifier la réponse|
|9|M|Géolocalisation sans délai ni solution proposée|Attente sans fin|Délai et conseil|
|10|M|Suppression d’un parcours sans confirmation|Perte définitive|Confirmer|
|11|M|Export toujours nommé `trace.gpx`|Fichiers confondus|Nom du parcours|
|12|F|URL de téléchargement jamais libérée|Mémoire|Libérer|
|13|F|« Tracer » actif avec un champ vide|Bouton sans effet|Désactiver|
|14|M|Dessin tactile interrompu non géré|Trait qui reste actif|`pointercancel`|
|15|M|Défilement conservé entre les pages|On arrive au milieu|Remonter en haut|
|16|M|Page Tarifs réelle sans liens légaux|Page isolée|Pied de page|
|17|F|Rien sans JavaScript|Page vide|Message|
|18|M|Dessin perdu en passant par l’accueil ou les pages légales|Travail perdu|Conserver le brouillon|
|19|M|Deux pages Tarifs avec du code et des offres séparés|Incohérences, entretien|Unifier|
|20|F|Branches de démo inatteignables dans `RealPricing`|Code mort|Supprimer|
|21|M|`main.tsx` concentre presque tout l’éditeur|Entretien difficile|Découper|
|22|M|Onglets sans flèches clavier ni `tabpanel`|Accessibilité|Motif d’onglets complet|
|23|M|Dessin à main levée impossible au clavier|Accessibilité|Aide explicite vers les formes|
|24|M|Cache du service worker sans limite|Stockage qui grossit|Limiter et versionner|
|25|F|Icône PWA en SVG seulement|Installation inégale|PNG 192 et 512|
|26|F|Pas d’image de partage `og:image`|Lien peu visible|Ajouter une image|
|27|M|Tests de bout en bout absents de la CI|Régressions publiées|Les ajouter|
|28|F|Tests unitaires hors vérification TypeScript|Erreurs de type cachées|Inclure|
|29|M|L’éditeur n’a pas de lien vers l’aide ou les mentions|Navigation|Lien discret|
|30|M|Démo inactive : toutes les fonctions payantes ouvertes|Contredit les tarifs affichés|Décision produit|
