export const publisher = {
  name: '[Nom et prénom ou raison sociale]',
  status: '[Statut, SIREN, numéro de TVA le cas échéant]',
  address: '[Adresse postale]',
  phone: '[Téléphone]',
  email: '[Adresse e-mail de contact]',
  director: '[Directeur ou directrice de la publication]',
  mediator: '[Médiateur de la consommation : nom et site]',
};
const p = publisher;
export const legal: Record<string, { title: string; parts: [string, string][] }> = {
  '#mentions-legales': { title: 'Mentions légales', parts: [
    ['Éditeur', `${p.name}. ${p.status}. ${p.address}. Téléphone : ${p.phone}. E-mail : ${p.email}.`],
    ['Publication', p.director],
    ['Hébergeur', 'GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Téléphone : [à compléter].'],
    ['Cartes et données', 'Données cartographiques © contributeurs OpenStreetMap, sous licence ODbL. Affichage avec Leaflet. Altitudes : Open-Meteo. Police Instrument Sans, licence SIL OFL.'],
    ['Sécurité', 'Les parcours sont calculés automatiquement. Vérifiez sur place qu’un itinéraire est praticable et autorisé, et respectez le code de la route.'],
  ] },
  '#confidentialite': { title: 'Confidentialité et cookies', parts: [
    ['Responsable du traitement', `${p.name}, ${p.address}, ${p.email}.`],
    ['Données gardées sur votre appareil', 'Vos parcours (20 au maximum), vos sorties terminées, l’état de la démonstration d’abonnement et les rues mises en cache (réutilisées 7 jours) restent dans votre navigateur. Effacez les données du site pour les supprimer.'],
    ['Services appelés', 'Pour fonctionner, l’application contacte : OpenStreetMap (images de la carte), OpenTopoMap (si vous choisissez la carte du relief), des serveurs Overpass (rues de la zone choisie : overpass-api.de et overpass.private.coffee), Nominatim (adresse que vous cherchez), Open-Meteo (points du parcours, pour l’altitude) et l’hébergeur. Chacun reçoit votre adresse IP. Certains peuvent être situés hors de l’Union européenne.'],
    ['Position et images', 'La position n’est lue que si vous l’autorisez, pour « Ma position » ou le suivi. Elle peut servir à centrer la zone, qui est alors transmise aux services de cartes. Les images importées sont traitées sur votre appareil.'],
    ['Cookies', 'Aucun cookie publicitaire ni outil de mesure d’audience. Le stockage local sert uniquement aux fonctions que vous utilisez.'],
    ['Base légale', 'Fournir le service que vous demandez, et l’intérêt légitime à son bon fonctionnement.'],
    ['Vos droits', `Accès, rectification, effacement, limitation, opposition et portabilité : écrivez à ${p.email}. Vous pouvez aussi saisir la CNIL (cnil.fr).`],
  ] },
  '#conditions': { title: 'Conditions d’utilisation et de vente', parts: [
    ['Objet', 'Tracé crée des parcours GPS à partir d’une forme. L’accès est gratuit et sans compte.'],
    ['Aucune vente à ce jour', 'Les formules et prix présentés sont une démonstration. Aucun paiement n’est encaissé et aucun contrat d’abonnement n’est conclu.'],
    ['Responsabilité', 'Les données cartographiques peuvent être incomplètes. Vous restez responsable de votre sécurité et du respect des lois et des propriétés privées.'],
    ['Vos créations', 'Vous êtes responsable des images et textes que vous importez.'],
    ['Avant l’ouverture des ventes', 'Cette page devra préciser les prix toutes taxes comprises, la durée, le renouvellement, la résiliation en ligne, le droit de rétractation de 14 jours et ses exceptions, les garanties et les réclamations.'],
    ['Litiges', `Droit français. Contact : ${p.email}. Médiation : ${p.mediator}.`],
  ] },
};
