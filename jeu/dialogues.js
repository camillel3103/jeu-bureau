/*
 * Textes des dialogues (données, séparées du moteur pour faciliter la relecture et la validation
 * par les collègues concernés). Répliques de démonstration pour le prototype.
 *
 * Bulles courtes : texte affiché au-dessus de la tête, le jeu continue.
 * Dialogues longs : jeu en pause, bandeau en bas. Chaque réplique :
 *   qui  : "pnj" (personnage rencontré) ou "joueur" (collègue incarné)
 *   expr : neutre, peur, surprise, colere, pleurs, joie (portraits de dialogue)
 *   texte
 */
window.DIALOGUES = {
  bulles: {
    prendre_tasse: "Tiens, une tasse qui traîne à l'accueil…",
    poser_tasse_pause: "Voilà, à la salle de pause !",
    poser_tasse_accueil: "Finalement, je la remets là.",
  },
  longs: {
    savon_arnaud: [
      { qui: "pnj", expr: "colere", texte: "Les résultats ne sont pas bons. À partir d'aujourd'hui, les jours MM, c'est terminé !" },
      { qui: "joueur", expr: "surprise", texte: "Même ceux que j'avais posés pour le pont de mai ?" },
      { qui: "pnj", expr: "colere", texte: "Même ceux-là. Vous avez la journée pour tout remettre en ordre. Je pars sur chantier, je reviens à 17h30." },
      { qui: "joueur", expr: "pleurs", texte: "Bon… Je vais commencer par ranger cette tasse." },
    ],
  },
};
