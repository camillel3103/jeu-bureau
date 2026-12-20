/*
 * Textes du niveau 11 (16h30, Marc et Arnaud : « Imposer le Respect »). Données séparées du moteur
 * (niveau11.js) pour la relecture (trame, dialogues, bulles et suggestions validés par Camille le 2026-12-19
 * dans le document de conception du niveau).
 *
 * Dialogues longs : qui = numéro du collègue qui parle (6 Marc, 15 Arnaud, 9 Chrystelle) ; expr = portrait
 * (neutre, peur, surprise, colere, pleurs, joie).
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste. Pendant la bagarre, petites bulles.
 */
window.TEXTES_NIVEAU11 = {
  heure: [16, 30],
  titre: "Niveau 11 : Imposer le Respect",
  aide: "ZQSD / flèches : bouger · E : parler",
  aide_jeu: "ZQSD / flèches : bouger · Espace : frapper · C : super pouvoir",

  // 1. l'appel d'Arnaud (bureau de Marc ; Arnaud à gauche)
  appel: "Appel entrant",
  sonnerie: "Driiing !",
  appel_arnaud: [
    { qui: 15, expr: "peur", texte: "Marc ! C'est Arnaud ! Tu m'entends ? Ça capte mal ici…" },
    { qui: 6, expr: "surprise", texte: "Arnaud ? T'as l'air paniqué. Qu'est-ce qui se passe ?" },
    { qui: 15, expr: "peur", texte: "C'est Saint-Aaron. Rien ne va plus. Plus personne ne m'écoute." },
    { qui: 15, expr: "peur", texte: "Les équipes se rebellent. Le grutier fait la sieste, le maçon joue aux cartes, et le ferrailleur a monté un barbecue dans la trémie." },
    { qui: 15, expr: "pleurs", texte: "Plus personne ne veut travailler. C'est la catastrophe ! Il me faut de l'aide, tout de suite !" },
    { qui: 6, expr: "neutre", texte: "Ah non, désolé. J'ai encore le Rosais sur les bras." },
    { qui: 6, expr: "peur", texte: "12437 réserves, 400 mails, et une urgence plus urgente que l'urgente urgence d'avant." },
    { qui: 15, expr: "neutre", texte: "Marc, écoute-moi. Il me faut quelqu'un de fort." },
    { qui: 6, expr: "neutre", texte: "Hmm." },
    { qui: 15, expr: "neutre", texte: "Quelqu'un de charismatique." },
    { qui: 6, expr: "surprise", texte: "…" },
    { qui: 15, expr: "joie", texte: "Quelqu'un de… beau." },
    { qui: 6, expr: "joie", texte: "Bon. Fallait commencer par là. J'arrive." },
    { qui: 15, expr: "joie", texte: "Je savais que je pouvais compter sur toi ! Fais vite !" },
  ],
  apres_appel: "Fort, charismatique, beau… Il a bien dit beau.",
  consigne: "Va rejoindre Arnaud à Saint-Aaron.",
  // en marchant (une toutes les 6 s, dans l'ordre, une seule fois)
  marche: ["Fort.", "Charismatique.", "Beau."],
  escalier: "Pas le temps de monter. On m'attend au front.",
  porte_sans_chrystelle: "Je n'ai même pas dit un mot à Chrystelle…",
  // collègues du rez-de-chaussée, à 3 m (une fois chacun)
  rdc: {
    10: "Tu vas où comme ça, Rambo ?",                     // Christina
    7: "Marc qui part avant 17h ? Il va pleuvoir.",         // Eric
    8: "Si tu prends une voiture, pas la 2CV.",              // Alexandre K
  },
  deux_cv: "Arnaud va adorer.",
  // Marc touche un collègue du bas
  touche: {
    10: "Rambo, file. J'ai des factures.",
    7: "Bon courage, Marc.",
    8: "Pas la 2CV, hein !",
  },

  // 2. Chrystelle (accueil, scène rose ; Chrystelle à gauche)
  chrystelle: [
    { qui: 6, expr: "neutre", texte: "Chrystelle… Je dois partir." },
    { qui: 9, expr: "surprise", texte: "Partir ? Où ça ?" },
    { qui: 6, expr: "neutre", texte: "À Saint-Aaron. Les ouvriers se sont soulevés. Arnaud a besoin de moi." },
    { qui: 6, expr: "joie", texte: "Il lui fallait quelqu'un de fort, de charismatique… et de beau. Alors forcément, il m'a appelé." },
    { qui: 9, expr: "peur", texte: "Oh Marc… C'est dangereux ?" },
    { qui: 6, expr: "pleurs", texte: "Peut-être que je ne reviendrai pas, Chrystelle." },
    { qui: 6, expr: "pleurs", texte: "Si je ne suis pas rentré à 17h30… diffuse le rapport des OPR. Les 12437 réserves." },
    { qui: 6, expr: "pleurs", texte: "Et dis à Lyra que je ne lui en veux pas pour la flaque." },
    { qui: 9, expr: "pleurs", texte: "Sois prudent, Marc." },
    { qui: 6, expr: "joie", texte: "Prudent ? Je fais du suivi de chantier, Chrystelle. Le danger, c'est mon quotidien." },
    { qui: 9, expr: "joie", texte: "Reviens-moi vite." },
  ],
  consigne_partir: "Pars par la porte d'entrée.",
  chrystelle_apres: "Reviens-moi vite…",

  // 3. arrivée à Saint-Aaron (écran noir ; Arnaud à gauche)
  carton: "Chantier de Saint-Aaron, 16h50",
  onomatopees: ["BAM !", "Grève !", "Aïe !", "PAF !", "On bosse plus !", "BOUM !", "Ouille !"],
  arrivee: [
    { qui: 15, expr: "peur", texte: "Marc ! Enfin ! Baisse-toi !" },
    { qui: 6, expr: "surprise", texte: "On n'y voit rien, ici !" },
    { qui: 15, expr: "colere", texte: "Ils ont coupé le tableau de chantier. Et la radio. Et la machine à café." },
    { qui: 15, expr: "colere", texte: "Pause de deux heures, apéro à 15h, et ils veulent être payés double." },
    { qui: 6, expr: "peur", texte: "T'as essayé de leur parler ?" },
    { qui: 15, expr: "pleurs", texte: "J'ai fait une réunion de chantier. Ils ont fait une contre-réunion." },
    { qui: 15, expr: "colere", texte: "Il n'y a plus qu'une seule solution." },
    { qui: 6, expr: "colere", texte: "… Les mater." },
    { qui: 15, expr: "colere", texte: "Les mater." },
  ],
  lumiere: "Je remets le courant…",

  // 4. bagarre (petites bulles)
  relais: { 6: "À toi, Marc !", 15: "À toi, Arnaud !" },
  tour: "Tu joues",
  salve: "Salve",
  ouvrier_arrive: ["On bosse plus !", "Grève générale !", "Pas payé, pas bossé !", "C'est l'heure de la pause !",
    "Viens là, le bureau d'études !", "Les jours MM pour tous !", "Il est où, le café ?"],
  ouvrier_aie: ["Aïe !", "Ouille !", "Hé ho !", "Même pas mal !"],
  ouvrier_mate: ["Bon, je reprends la banche.", "D'accord, d'accord, je coule !", "OK chef !", "J'y vais, j'y vais…",
    "Je retourne ferrailler."],
  frappe: {
    6: ["Pour le Rosais !", "Pour Chrystelle !", "Au boulot !", "Réserve levée !"],
    15: ["Le planning !", "Pénalités de retard !", "Tu crois que je te paie pour quoi ?", "Avenant refusé !"],
  },
  touche_heros: {
    6: ["Aïe, mes lunettes !", "Pas la veste !", "Ouille !"],
    15: ["Ma chemise !", "Aïe !", "Tu vas le regretter !"],
  },
  combo: "Combo",

  // super pouvoirs
  gueule: "AU BOULOT !!!",
  gueule_reponse: ["Oui chef !", "On y va, on y va !"],
  menaces: [
    { cri: "Plus une goutte d'alcool sur le chantier !", reponse: "Pas l'alcool !!" },
    { cri: "J'appelle Christina. Avec son fouet.", reponse: "Pas Christina !!" },
    { cri: "Fini les strip-teaseuses au sous-sol !", reponse: "Pas le sous-sol !!" },
  ],

  // 5. boss
  boss_carton: "INTÉRIMAIRE CRD · 1er jour",
  boss_nom: "Intérimaire CRD",
  boss_arrivee: "C'est qui qui fait du bruit ?",
  boss: ["Intérim CRD. Payé à l'heure, pas au travail.", "J'ai pas signé pour ça !", "Même pas mal.", "BOUM !"],
  boss_mi_vie: "Ça commence à piquer…",
  boss_ko: "… Je finis à 17h, de toute façon.",
  bloque: "Bloqué !",
  encouragements: ["Allez chef !", "Vas-y Marc !", "Vas-y Arnaud !", "Allez, allez !", "Tape-le !"],

  // 6. fin (chantier qui tourne ; Arnaud à gauche)
  fin_dialogue: [
    { qui: 15, expr: "joie", texte: "Regarde-moi ça. Le chantier repart comme sur des roulettes." },
    { qui: 6, expr: "joie", texte: "La bétonnière tourne, les brouettes roulent, et le grutier est remonté dans sa grue." },
    { qui: 15, expr: "joie", texte: "Merci pour le coup de main, Marc. Seul, je n'y serais jamais arrivé." },
    { qui: 6, expr: "joie", texte: "Fort, charismatique, beau. C'est toi qui l'as dit." },
    { qui: 15, expr: "neutre", texte: "N'exagère pas non plus." },
    { qui: 15, expr: "neutre", texte: "Bon, il est 17h passées. On rentre au bureau, c'est la fin de journée." },
    { qui: 15, expr: "joie", texte: "J'ai hâte de voir ce qu'ils ont fait de leur journée. Et de retrouver ma 2CV." },
    { qui: 6, expr: "peur", texte: "Oh… Je suis sûr que tout s'est très bien passé." },
  ],

  fin: "Niveau 11 terminé",
};
