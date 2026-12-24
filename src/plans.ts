export type Plan = 'free' | 'plus' | 'pro';
export type Feature = 'auto_placement' | 'wide_posters';
export const rights: Record<Plan, Feature[]> = { free: [], plus: ['auto_placement', 'wide_posters'], pro: ['auto_placement', 'wide_posters'] };

export const plans = [
  { id: 'free' as Plan, name: 'Free', month: 0, year: 0, pitch: 'Pour découvrir et tracer vos premiers dessins.', cta: 'Commencer gratuitement', terms: 'Sans carte bancaire',
    lines: ['Création et génération de parcours', 'Export GPX et GeoJSON', 'Éditeur et suivi en direct', 'Affiche carrée'], soon: ['Quotas de génération et d’historique', 'Publicités discrètes'] },
  { id: 'plus' as Plan, name: 'Plus', month: 3.99, year: 29.99, pitch: 'Pour ceux qui dessinent chaque semaine.', cta: 'Passer à Plus', terms: 'Sans engagement, résiliable à tout moment',
    lines: ['Tout Free', 'Placement automatique', 'Affiches 9:16 et 16:9'], soon: ['Aucune publicité', 'Davantage de générations', 'Historique et statistiques étendus', 'Formes supplémentaires'] },
  { id: 'pro' as Plan, name: 'Pro', month: 7.99, year: 59.99, pitch: 'Pour faire du GPS art un projet à part entière.', cta: 'Essayer Pro', terms: 'Offre en préparation',
    lines: ['Tout Plus'], soon: ['Personnalisation avancée', 'Gestion des créations', 'Statistiques supplémentaires', 'Accès anticipé'] },
];

type Cell = boolean | string;
export const comparison: [string, [string, Cell, Cell, Cell][]][] = [
  ['Création', [['Parcours et formes classiques', true, true, true], ['Import d’images', true, true, true], ['Placement automatique', false, true, true], ['Personnalisation avancée', false, false, 'Prévu'], ['Quota de générations', 'Prévu', 'Prévu', 'Prévu']]],
  ['Export', [['GPX et GeoJSON', true, true, true], ['Affiche carrée', true, true, true], ['Affiches 9:16 et 16:9', false, true, true]]],
  ['Analyse', [['Distance et dénivelé', true, true, true], ['Historique local', true, true, true], ['Statistiques avancées', false, 'Prévu', 'Prévu']]],
  ['Expérience', [['Sans publicité', false, 'Prévu', 'Prévu'], ['Sauvegarde en ligne', false, 'Prévu', 'Prévu'], ['Accès anticipé', false, false, 'Prévu']]],
];

export const faq = [
  ['Puis-je utiliser Tracé gratuitement ?', 'Oui. La création, la génération et l’export GPX sont ouverts sans compte.'],
  ['Quelle différence entre Free et Plus ?', 'Plus ajoute le placement automatique et les affiches 9:16 et 16:9. Les autres avantages sont indiqués comme prévus.'],
  ['Puis-je annuler mon abonnement ?', 'Oui, à tout moment. L’accès reste ouvert jusqu’à la fin de la période payée.'],
  ['Que se passe-t-il quand je résilie ?', 'Vous revenez à Free à l’échéance. Rien de ce que vous avez créé n’est supprimé.'],
  ['Mes parcours sont-ils conservés ?', 'Ils sont enregistrés dans votre navigateur, quelle que soit la formule. Effacer ses données les supprime.'],
  ['Puis-je changer de formule ?', 'Oui. Dans cette démo, le changement est immédiat et aucun montant n’est calculé au prorata.'],
  ['Comment fonctionne la facturation annuelle ?', 'Un seul paiement couvre douze mois, à un prix inférieur à douze mensualités.'],
  ['Plus supprimera-t-il les publicités ?', 'Oui, c’est prévu. L’application n’affiche aucune publicité aujourd’hui.'],
];

export const euro = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 });
export const saving = (p: { month: number; year: number }) => p.month * 12 - p.year;
export const offers = plans.slice(0, 2).map(p => ({ ...p, month: p.month ? `${euro(p.month)} par mois` : '0 €', year: p.year ? `${euro(p.year)} par an` : '0 €' }));
