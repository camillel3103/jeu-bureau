/*
 * Textes de la scène d'introduction (8h00, non jouable). Données séparées du moteur (intro.js)
 * pour faciliter la relecture et la validation par les collègues concernés.
 *
 * Répliques : qui = numéro du collègue (1 à 15, cf. docs/conception.md § 6), expr = portrait
 * (neutre, peur, surprise, colere, pleurs, joie, dormir), vers = collègue interpellé (portrait de
 * droite pendant la question d'Arnaud), cri = texte crié (gros caractères, écran qui tremble),
 * sueur = les collègues transpirent pendant la réplique, tous = Arnaud s'adresse à tout le monde
 * (pas de portrait à droite).
 */
window.TEXTES_INTRO = {
  horloge: "Un beau matin, chez ECB…",

  // bureau d'Arnaud : dossiers du bureau de l'ordinateur (le 4e est celui qu'on ouvre)
  dossiers: ["Affaires en cours", "Futur licenciement Florent", "Urgent", "Facturation",
             "Sinistres 2026", "Sinistres 2025", "Sinistres 2024"],
  dossierOuvert: "Facturation",
  fichier: "Facturation_mois_dernier.xls",
  tableau: [
    ["Facturation Jean-Michel", "136 €"],
    ["Facturation Guillaume", "En arrêt"],
    ["Facturation Camille", "- 847 €"],
    ["Facturation Alexandre", "- 97 654 €"],
    ["Pains aux raisins, bières et vin rouge", "144 812 €", "rouge"],
  ],
  graphique: "Chiffre d'affaires",

  ecran_avant: [
    { qui: 15, expr: "neutre", texte: "Hum… Voyons ce que ça donne." },
  ],
  ecran_apres: [
    { qui: 15, expr: "surprise", texte: "Quoi ??" },
    { qui: 15, expr: "colere", texte: "Mais quelle bande d'incapables !" },
    { qui: 15, expr: "colere", texte: "RÉUNION GÉNÉRALE !!", cri: true },
  ],

  reunion: [
    { qui: 15, expr: "neutre", texte: "Bon, l'heure est grave…" },
    { qui: 15, expr: "colere", texte: "Je viens de regarder les chiffres du mois passé, ça ne peut pas continuer ainsi." },
    { qui: 15, expr: "neutre", vers: 11, texte: "Jérémie, où en es-tu dans tes dossiers ?" },
    { qui: 11, expr: "peur", texte: "Ben euuuh… J'arrive pas bien à me concentrer avec la cour de récré d'à côté et euuh…" },
    { qui: 15, expr: "neutre", vers: 7, texte: "Eric, tu en es où de ton estimatif ?" },
    { qui: 7, expr: "peur", texte: "Euuuh… c'est en cours mais euuuh c'est pas forcément ma spécialité donc euuuh…" },
    { qui: 15, expr: "neutre", vers: 9, texte: "Chrystelle, mes 4 concours, ils sont préparés ?" },
    { qui: 9, expr: "peur", texte: "Ben c'est à dire que Marc avait besoin de moi sur un truc, et du coup euuuh…" },
    { qui: 15, expr: "neutre", vers: 5, texte: "Héléna, ça en est où ces OPR au Rosais ?" },
    { qui: 5, expr: "peur", texte: "Euuuh… je vais y aller, mais ma jambe bionique est à recharger pour le moment…" },
    { qui: 15, expr: "neutre", vers: 4, texte: "Florent, ça y est ton PC fonctionne ?" },
    { qui: 4, expr: "peur", texte: "Euuuh… ben je clique je clique mais ça veut pas…" },
    { qui: 15, expr: "neutre", vers: 2, texte: "Alexandre, tu as fini tes relevés pour ton diagnostic ?" },
    { qui: 2, expr: "peur", texte: "Ben euuuh… c'est-à-dire que j'ai perdu le mètre laser…" },
    { qui: 15, expr: "neutre", vers: 8, texte: "Alexandre K, tu as réglé ton problème de voiture ?" },
    { qui: 8, expr: "peur", texte: "Euuuh… ben je voulais appeler le garage mais ça captait pas…" },
    { qui: 15, expr: "neutre", vers: 1, texte: "Jean-Michel, tu as enfin délégué tes dossiers ?" },
    { qui: 1, expr: "peur", texte: "Ben euuh, oui oui mais euuh, enfin plutôt non… Voilà voilà." },
    { qui: 15, expr: "neutre", vers: 10, texte: "Christina, la facturation de ce mois-ci, elle est faite ?" },
    { qui: 10, expr: "peur", texte: "Euuuh… ben j'avais un compte-rendu en retard et euuuh…" },
    { qui: 15, expr: "neutre", vers: 14, texte: "Camille, il en est où ce calcul compliqué, là ?" },
    { qui: 14, expr: "peur", texte: "Euuuh c'est en cours mais Florent avait un problème sur son PC et du coup euuuh…" },
    { qui: 15, expr: "neutre", vers: 6, texte: "Marc, tu as fait du tri dans les urgences du Rosais ?" },
    { qui: 6, expr: "peur", texte: "Euuuh ben j'avais une urgence plus urgente que l'urgente urgence d'avant, du coup euuuh…" },
    { qui: 15, expr: "neutre", vers: 13, texte: "Michel, t'as fini les dossiers de Jean-Michel ?" },
    { qui: 13, expr: "peur", texte: "Euuuh… ben il faisait plutôt beau à Lorient du coup j'ai pas trop eu le temps…" },
    { qui: 15, expr: "neutre", vers: 12, texte: "Guillaume, ça avance tes dossiers de copropriétés ?" },
    { qui: 12, expr: "neutre", texte: "Achevés ils seront, quand achevés ils pourront être. Se précipiter il ne faut pas. Laisser entrer les erreurs on ne doit pas." },
    { qui: 15, expr: "neutre", vers: 3, texte: "Adelson, tu as terminé les dossiers de David ?" },
    { qui: 3, expr: "dormir", texte: "Zzz zzz" },
    { qui: 15, expr: "colere", sueur: true, tous: true, texte: "Mais c'est pas possible, rien ne va dans cette boutique ! Il va falloir se remettre sérieusement au boulot !" },
    { qui: 15, expr: "colere", sueur: true, tous: true, texte: "Et les jours MM, maintenant c'est fini !" },
    { qui: 15, expr: "colere", sueur: true, tous: true, texte: "Je ne veux plus vous voir, je pars sur mon chantier. Quand je reviendrai à 17h30, je veux que tout ce bordel soit réglé !" },
    { qui: 15, expr: "colere", sueur: true, tous: true, texte: "Allez, tous à vos postes, et que ça saute !" },
  ],

  // bulle courte pendant la dispersion
  bulle_jeremie: "Bon moi je vais faire caca",
};
