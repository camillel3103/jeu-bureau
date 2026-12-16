/*
 * Textes du niveau 3 (9h30, Chrystelle : « Une aide inattendue »). Données séparées du moteur
 * (niveau3.js) pour la relecture et la validation par les collègues concernés (textes validés par
 * Camille le 2026-12-16).
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Chrystelle,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie ; Lyra a en plus
 * « attaque »). Lyra n'a que des onomatopées, sauf à la fin (bulles).
 * Bulles : une phrase tirée au hasard dans la liste.
 */
window.TEXTES_NIVEAU3 = {
  heure: [9, 30],
  titre: "Niveau 3 : Une aide inattendue",

  // trois appels à la suite (écran d'appel entrant, puis dialogue)
  appel: "Appel entrant",
  sonnerie: "Driiing !",
  appels: [
    {
      qui: 6,   // Marc
      repliques: [
        { qui: "pnj", expr: "joie", texte: "Chrystelle, tu pourrais me taper le compte-rendu de la réunion du Rosais ?" },
        { qui: "joueur", expr: "neutre", texte: "Bien sûr Marc. Tu m'envoies tes notes ?" },
        { qui: "pnj", expr: "neutre", texte: "Elles sont déjà sur ton bureau." },
        { qui: "pnj", expr: "joie", texte: "C'est pour la diffusion de 10h. T'es la meilleure !" },
        { qui: "joueur", expr: "surprise", texte: "10h ?! Mais il est 9h30… Marc ? Allô ?" },
      ],
    },
    {
      qui: 14,  // Camille
      repliques: [
        { qui: "pnj", expr: "peur", texte: "Chrystelle, petit souci. On rend un concours ce soir." },
        { qui: "joueur", expr: "surprise", texte: "Un concours ? Ce soir ? Première nouvelle !" },
        { qui: "pnj", expr: "peur", texte: "Oui… J'ai oublié de te transférer le mail. Il date d'il y a trois semaines." },
        { qui: "joueur", expr: "colere", texte: "Trois semaines ?!" },
        { qui: "pnj", expr: "neutre", texte: "Il faut le DC1, le DC2, les attestations, les CV, 25 références minimum et le mémoire technique. Dépôt sur la plateforme avant minuit." },
        { qui: "pnj", expr: "joie", texte: "Je savais que je pouvais compter sur toi !" },
      ],
    },
    {
      qui: 12,  // Guillaume
      repliques: [
        { qui: "pnj", expr: "neutre", texte: "Une proposition d'étude structure, rédiger tu dois." },
        { qui: "joueur", expr: "neutre", texte: "D'accord Guillaume. C'est pour quel projet ?" },
        { qui: "pnj", expr: "neutre", texte: "Un bâtiment c'est. Des murs il a. Un toit aussi, je crois." },
        { qui: "joueur", expr: "surprise", texte: "Et l'adresse ? Le client ? Les délais ?" },
        { qui: "pnj", expr: "neutre", texte: "Flou est l'avenir. Ta propre voie trouver tu dois." },
        { qui: "joueur", expr: "colere", texte: "Guillaume ? Allô ?… Il a raccroché." },
      ],
    },
  ],

  // panique, puis idée (Chrystelle seule)
  panique: [
    { qui: "joueur", expr: "peur", texte: "Un compte-rendu pour dans une demi-heure, un concours pour ce soir et une proposition sans la moindre info…" },
    { qui: "joueur", expr: "pleurs", texte: "Et si les autres s'y mettent aussi, je ne m'en sortirai jamais !" },
    { qui: "joueur", expr: "surprise", texte: "Attends… J'ai une idée !" },
  ],
  cri: "LYRAAA !",
  arrivee: "Wouf wouf !",

  // Chrystelle et Lyra (pnj)
  gaga: [
    { qui: "joueur", expr: "joie", texte: "Mais qui voilà ? C'est ma Lyra ! C'est ma louloute à moi !" },
    { qui: "joueur", expr: "joie", texte: "Qui c'est qui a les plus jolies papattes du monde ? C'est qui ? C'est toi ! Oui, c'est toi !" },
    { qui: "pnj", expr: "neutre", texte: "Wouf !" },
    { qui: "joueur", expr: "neutre", texte: "Maman a beaucoup de travail, ma chérie. Tu restes là, sur ma gauche, et tu montes la garde." },
    { qui: "joueur", expr: "colere", texte: "Personne ne s'approche du bureau de maman. Personne !" },
    { qui: "pnj", expr: "colere", texte: "Grrr…" },
    { qui: "joueur", expr: "joie", texte: "Et après, t'auras une petite friandise. Oui oui oui !" },
  ],
  consigne: "Empêche les collègues de déposer leur dossier sur le bureau de Chrystelle !",
  aide: "ZQSD / flèches : bouger Lyra · C : Attaque Lyra !",

  // mini-jeu : bulles des collègues
  approche: [
    "Chrystelle, j'ai juste un petit truc pour toi…",
    "C'est rapide, cinq minutes, promis !",
    "Tu peux me mettre ça en page ?",
    "Juste une petite relecture. 80 pages.",
    "C'est pour hier, mais rien ne presse.",
    "Tu peux envoyer ça au bureau de contrôle ?",
  ],
  peur: [
    "Au secours !",
    "Elle va me bouffer !",
    "Rappelle ton fauve !",
    "Gentil le chien… gentil…",
    "Ça mord, ce truc ?",
  ],
  // peur propre à un collègue (n° -> liste) ; Camille : toujours la même
  peur_perso: {
    14: ["Saleté de serpillière !"],
    12: ["Peur je n'ai pas… Si, un peu.", "Arrière, bête des neiges !"],
  },
  // dossier déposé (n° du collègue -> bulle) : CA -6
  depot: {
    11: "Tu peux appeler l'école d'à côté ? Ils me réclament encore leurs ballons.",
    7: "Mon estimatif, à relier en douze exemplaires. Et commande-moi 100 g de nougat.",
    5: "Les réserves du Rosais à taper. Il n'y en a que 412.",
    4: "Tu peux appeler Anthony ? Mon PC refait des siennes.",
    2: "Mes cotes de chantier à remettre au propre. Adelson les a notées, mais il s'est endormi au milieu.",
    8: "Tu peux appeler le garage pour ma voiture ? Je suis encore à pied.",
    14: "Les annexes du concours, en quatre exemplaires reliés. Et le mail, je te le transfère tout de suite.",
    12: "Ce grimoire, relier tu dois. Le BAEL, en trois exemplaires.",
    3: "Tu pourras me réveiller à 11h ? J'ai une réunion.",
  },
  // super pouvoir
  pouvoir: "Attaque Lyra !",
  crocs: "GRRRAOU !",

  // fin de la minute
  temps_ecoule: "Temps écoulé !",
  termine: "Ça y est, c'est terminé ! Je vais pouvoir donner le fruit de mon travail à mon collègue préféré…",
  // clic sur un collègue retourné à son poste
  rancune: [
    "Tiens ton fauve en laisse !",
    "J'en tremble encore.",
    "Ton dossier, je te le redéposerai plus tard.",
  ],
  christina: "Me regarde pas, j'ai encore 837 factures.",
  lyra_suit: "Wouf !",

  // Marc (scène rose)
  marc: [
    { qui: "joueur", expr: "joie", texte: "Marc, voilà ton compte-rendu du Rosais. Tout beau, tout propre." },
    { qui: "pnj", expr: "surprise", texte: "Déjà ?! Et pile pour 10h !" },
    { qui: "pnj", expr: "joie", texte: "Mise en page impeccable, pas une seule faute, et même les photos sont droites…" },
    { qui: "pnj", expr: "joie", texte: "Chrystelle, t'es une fée. Franchement, t'es ma collègue préférée." },
    { qui: "joueur", expr: "joie", texte: "Oh Marc… Toi aussi, t'es mon collègue préféré." },
  ],

  // Lyra s'en va (bulles, après le fondu du rose)
  jalouse: [
    "Et moi alors ? C'est moi qui ai fait tout le boulot !",
    "Je vois… Je suis de trop.",
  ],
  depart: "Je rentre. Même pas eu ma friandise…",

  fin: "Niveau 3 terminé",
};
