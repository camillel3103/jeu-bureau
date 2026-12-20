/*
 * Textes du niveau 4 (10h00, Héléna : « Les Progrès de la Médecine »). Données séparées du moteur
 * (niveau4.js) pour la relecture et la validation par les collègues concernés (textes validés par
 * Camille le 2026-12-16, avec ses retouches).
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Héléna,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie).
 * Bulles : une phrase tirée au hasard dans la liste.
 */
window.TEXTES_NIVEAU4 = {
  heure: [10, 0],
  titre: "Niveau 4 : Les Progrès de la Médecine",
  aide: "ZQSD / flèches : bouger · C : jambe bionique",

  // Marc monte voir Héléna
  marc_arrive: "Héléna ! T'aurais deux minutes ?",
  marc: [
    { qui: "pnj", expr: "peur", texte: "Héléna, j'ai un problème. Je ne m'en sors pas avec le dossier du Rosais." },
    { qui: "joueur", expr: "surprise", texte: "Encore le Rosais ?" },
    { qui: "pnj", expr: "pleurs", texte: "Le compte-rendu, les situations, les mails du maître d'ouvrage… Tu pourrais m'aider pour les opérations de réception ?" },
    { qui: "joueur", expr: "neutre", texte: "Les OPR ? D'accord. C'est pour quand ?" },
    { qui: "pnj", expr: "neutre", texte: "Oh, t'as le temps. C'est pas pour tout de suite." },
    { qui: "pnj", expr: "joie", texte: "Tu peux partir dans dix minutes." },
    { qui: "joueur", expr: "surprise", texte: "Dans dix minutes ?!" },
    { qui: "pnj", expr: "joie", texte: "Prends l'appareil photo, il doit y avoir deux ou trois réserves. Merci Héléna, t'es la meilleure !" },
  ],
  marc_repart: "Bon, j'ai 400 mails qui m'attendent…",

  // Héléna seule
  seule: [
    { qui: "joueur", expr: "peur", texte: "Mais j'ai encore le dossier de Jean-Michel à finir, moi…" },
    { qui: "joueur", expr: "pleurs", texte: "Je ne peux pas faire les deux. Je ne vais jamais y arriver." },
    { qui: "joueur", expr: "neutre", texte: "Camille saura peut-être quoi faire." },
  ],
  consigne_camille: "Va demander conseil à Camille",

  // Camille (étage 12.2)
  camille: [
    { qui: "joueur", expr: "peur", texte: "Camille, j'ai un souci. Marc m'envoie aux OPR du Rosais, et j'ai encore le dossier de Jean-Michel à rendre." },
    { qui: "joueur", expr: "pleurs", texte: "Comment tu fais, toi, avec toute cette surcharge de travail ?" },
    { qui: "pnj", expr: "neutre", texte: "C'est simple. Tu n'as qu'à faire comme moi." },
    { qui: "pnj", expr: "neutre", texte: "Le dossier de Jean-Michel, tu le mets en dessous de la pile." },
    { qui: "joueur", expr: "surprise", texte: "En dessous de la pile ?" },
    { qui: "pnj", expr: "joie", texte: "Et voilà, problème réglé ! Le mien y est depuis 2019, il ne l'a jamais réclamé." },
    { qui: "joueur", expr: "joie", texte: "Mais c'est génial ! Allez, direction le Rosais !" },
  ],
  camille_apres: "En dessous de la pile, je te dis.",
  // dossier de Jean-Michel glissé sous la pile (bureau d'Héléna)
  consigne_pile: "Glisse le dossier de Jean-Michel sous la pile",
  pile: "Et hop, en dessous.",
  jambe_rechargee: "C'est bon, ma jambe bionique est rechargée à 100%",
  consigne_porte: "Rejoins la porte d'entrée des bureaux",

  // porte d'entrée (la flaque de Lyra du niveau 3 est toujours sur le seuil)
  flaque: "Beurk… Qui a fait ça ?",
  depart: "En route pour le Rosais !",
  carton: ["Résidence Le Rosais, 10h15", "Opérations préalables à la réception"],
  consigne_jeu: "Photographie un maximum de réserves !",

  // mini-jeu : bulles d'Héléna après une photo (au hasard, pas à chaque fois)
  photo: [
    "Clic ! Réserve !",
    "Hop, dans la boîte.",
    "Ah oui, quand même.",
    "Ils appellent ça « fini » ?",
    "Encore une pour l'entreprise.",
  ],
  // par type de réserve (à la place de la bulle au hasard, une fois sur deux)
  reserves: {
    carreau: "Il a pris un coup, celui-là.",
    trace: "Qui a peint ça avec les doigts ?",
    evier: "Beurk. Le peintre a fait la vaisselle ici.",
    tache: "C'est de la peinture ou je ne veux pas savoir ?",
    fenetre: "Rayé. Et ça vient d'être posé.",
    meuble: "Le niveau à bulle était en option ?",
  },
  appartement_fini: "Appartement suivant !",
  // super pouvoir : jambe bionique
  pouvoir: "Gogo gadgeto JAMBE !",
  pouvoir_fin: "Aïe, mes ligaments",
  pouvoir_apres: "Incroyable cette jambe, on n'arrête pas le progrès !",   // 10 s après la 1re activation

  // fin de la minute
  temps_ecoule: "Temps écoulé !",
  boucle: "Rapport bouclé. Retour au bureau !",
  retour: "Maintenant, je dépose le rapport à Chrystelle.",
  consigne_chrystelle: "Dépose ton rapport à Chrystelle",

  // à 2 m de Chrystelle : Héléna se fige (souvenir de Lyra, niveau 3)
  peur: ["…", "La dernière fois, elle m'a lâché son fauve…", "Finalement, je vais plutôt donner ça à Marc."],
  consigne_marc: "Dépose ton rapport à Marc",

  // Marc (RDC 13.2)
  rapport: [
    { qui: "joueur", expr: "neutre", texte: "Marc, voilà le rapport des OPR du Rosais. 12437 réserves, photos à l'appui." },
    { qui: "pnj", expr: "surprise", texte: "Déjà ?!" },
    { qui: "pnj", expr: "joie", texte: "Merci Héléna, super boulot !" },
    { qui: "pnj", expr: "joie", texte: "Je vais le donner à Chrystelle pour la mise en forme." },
    { qui: "joueur", expr: "neutre", texte: "Ah d'accord, je te laisse y aller…" },
  ],
  marc_coeurs: "Chrystelle, j'ai un petit quelque chose pour toi…",

  // clic sur un collègue (bulle au-dessus de sa tête)
  collegues: [
    "Je travaille, on est dans la mouise !",
    "Laisse-moi bosser, le patron va pas tarder.",
    "Pas maintenant, j'ai un rendu pour hier !",
    "Chut, je suis en pleine descente de charges.",
    "J'ai pas le temps, Arnaud revient à 17h30 !",
    "Tu veux pas plutôt aller bosser ?",
  ],
  froid: "Brrr… Il fait toujours aussi froid ici !",   // bureau de Guillaume
  christina: "Me regarde pas, j'ai encore 837 factures.",
  trop_loin: "Trop loin : approche-toi",
  fin: "Niveau 4 terminé",
};
