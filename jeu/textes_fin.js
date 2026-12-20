/*
 * Textes de la scène finale « Le Bilan » (17h30, non jouable). Données séparées du moteur (fin.js),
 * pour la relecture et la validation par les collègues concernés. Trame, dialogues et suggestions validés
 * par Camille le 2026-12-19 (document de conception de la scène finale).
 *
 * Répliques : qui = numéro du collègue (1 à 15, cf. docs/conception.md § 6), vers 16 = Lyra (portrait de droite), expr = portrait
 * (neutre, peur, surprise, colere, pleurs, joie, dormir), vers = collègue interpellé (portrait de droite
 * pendant la question d'Arnaud), tous = Arnaud s'adresse à tout le monde (pas de portrait à droite),
 * cri = texte crié (gros caractères, écran qui tremble), sueur = le collègue qui répond transpire,
 * apres = bulles et effets lancés après la réplique (sans arrêter le bandeau).
 * Bulles : [numéro, texte] ; « pensee » = bulle de pensée (nuage, italique).
 */
window.TEXTES_FIN = {
  horloge: "17h30",
  sous_titre: "Le Bilan",

  // Lyra attendait dehors : elle double Arnaud dans l'entrée et rejoint Chrystelle
  lyra_entre: "Wouf !",
  chien: "Un chien ? Qui a laissé entrer un chien ?",
  flaque: "Et qu'est-ce que c'est que ça, par terre ?!",   // la flaque de Lyra (niveau 3), sur le seuil
  // Arnaud entre par la porte d'entrée et renifle (bulles de pensée)
  odeur: ["Tiens… ça sent l'essence, ici.", "Bah. Ça doit venir du boulevard."],
  cri_reunion: "RÉUNION GÉNÉRALE !!",

  reunion: [
    { qui: 15, expr: "neutre", tous: true, texte: "Bon. Il est 17h30. Ce matin, je vous avais demandé de régler tout ce bordel." },
    { qui: 15, expr: "neutre", tous: true, texte: "Voyons voir ça." },
    { qui: 15, expr: "neutre", vers: 11, texte: "Jérémie, tu as pu te concentrer sur tes dossiers ?" },
    { qui: 11, expr: "peur", sueur: true, texte: "Euuuh… oui oui ! J'ai réglé les problèmes d'acoustique. C'est très calme, maintenant, la cour de récré. Très, très calme." },
    { qui: 15, expr: "neutre", vers: 7, texte: "Eric, ça a avancé, ton estimatif ?" },
    { qui: 7, expr: "peur", sueur: true, texte: "Euuuh… oui ! J'ai bien progressé en économie. J'ai appris une règle très simple : on prend un prix, et on fait fois deux." },
    { qui: 15, expr: "neutre", vers: 9, texte: "Chrystelle, mes 4 concours ?" },
    { qui: 9, expr: "peur", sueur: true, texte: "Euuuh… j'ai trouvé un moyen d'améliorer ma concentration ! Plus personne n'ose venir me déranger. Personne.",
      apres: { grogne: "Grrrrrr…", attente: 1.2 } },
    { qui: 15, expr: "peur", vers: 16, texte: "… Gentil, le chien. Gentil." },
    { qui: 15, expr: "neutre", vers: 5, texte: "Héléna, ces OPR au Rosais ?" },
    { qui: 5, expr: "peur", sueur: true, texte: "Euuuh… grâce aux nouvelles technologies, je suis beaucoup plus productive ! Je fais les réserves deux fois plus vite. Mes ligaments, un peu moins." },
    { qui: 15, expr: "neutre", vers: 4, texte: "Florent, ton PC fonctionne ?" },
    { qui: 4, expr: "peur", sueur: true, texte: "Euuuh… oui ! Maintenant, quand je clique, mon ordinateur fait des trucs bien. Surtout quand je clique sur la croix. C'est grâce à mon pote." },
    { qui: 15, expr: "neutre", vers: 2, texte: "Alexandre, ton diagnostic ?" },
    { qui: 2, expr: "peur", sueur: true, texte: "Euuuh… j'ai bien avancé sur mon diagnostic ! J'ai retrouvé le mètre laser. Et un projeteur. Qui a un peu dormi. Mais il a presque tout noté !" },
    { qui: 15, expr: "neutre", vers: 8, texte: "Alexandre K, ton problème de voiture ?" },
    { qui: 8, expr: "peur", sueur: true, texte: "Euuuh… j'ai réglé plein de problèmes au Rosais !" },
    { qui: 15, expr: "neutre", vers: 8, texte: "Et tu y es allé comment, sans voiture ?" },
    { qui: 8, expr: "peur", sueur: true, texte: "… En covoiturage. Voilà. Avec Guillaume." },
    { qui: 15, expr: "neutre", vers: 1, texte: "Jean-Michel, tu as enfin délégué tes dossiers ?" },
    { qui: 1, expr: "peur", sueur: true, texte: "Euuh… oui oui, j'ai délégué mes dossiers, voilà voilà. Les collègues les ont pris avec joie et entrain. Voilà voilà.",
      apres: { bulles: [[14, "Avec joie…"], [2, "Et entrain…"]] } },
    { qui: 15, expr: "neutre", vers: 13, texte: "Michel, et toi ?" },
    { qui: 13, expr: "peur", sueur: true, texte: "Euuuh… j'ai trouvé un moyen d'améliorer la cohésion d'équipe ! Tout le monde s'est retrouvé en salle de pause, c'était très fédérateur." },
    { qui: 15, expr: "neutre", vers: 10, texte: "Christina, la facturation de ce mois-ci ?" },
    { qui: 10, expr: "peur", sueur: true, texte: "Euuuh… j'ai rattrapé mon retard de facturation ! Les collègues ont été très… coopératifs.",
      apres: { frissons: [14, 2, 12, 1] } },
    { qui: 15, expr: "neutre", vers: 12, texte: "Guillaume, tes copropriétés ?" },
    { qui: 12, expr: "neutre", texte: "Guidé les autres, j'ai. Leurs quêtes, accomplies elles sont. Les miennes… attendre elles peuvent." },
    { qui: 15, expr: "neutre", vers: 3, texte: "Adelson, les dossiers de David ?" },
    { qui: 3, expr: "dormir", texte: "Mmmh… tas… archives… tenir charpente… Adelson pas froid… sept virgule cinq… Zzz…" },
    { qui: 15, expr: "surprise", vers: 3, texte: "… Pardon ?" },
    { qui: 15, expr: "neutre", vers: 14, texte: "Camille, il en est où ce calcul compliqué ?" },
    { qui: 14, expr: "peur", sueur: true, texte: "Euuuh… j'ai pas trop avancé sur mon calcul compliqué… Mais j'ai réglé une autre urgence ! Malgré les défaillances de certains collègues. Dont je tairai les noms.",
      apres: { sueur: [2, 4], bulles: [[2, "…"]] } },
    { qui: 15, expr: "neutre", vers: 6, texte: "Marc ?" },
    { qui: 6, expr: "joie", texte: "Je rappelle que je suis beau, fort et charismatique.", apres: { coeurs: [6, 9] } },
    { qui: 15, expr: "neutre", vers: 6, texte: "… Ça, c'est vrai." },
    { qui: 15, expr: "neutre", tous: true, texte: "Hmm… Bon. Bon bon bon." },
    { qui: 15, expr: "neutre", tous: true, texte: "Tout ça me paraît presque trop beau. Je vais voir les chiffres. Personne ne bouge." },
  ],

  // pendant qu'Arnaud va à son bureau
  soulagement: [[11, "Pfiou…"], [7, "Il a rien vu."], [8, "…"]],

  // écran d'Arnaud : fichier, lignes du tableau, graphique
  fichier: "Bilan_17h30.xls",
  ligne_ca: "Chiffre d'affaires",
  ligne_amb: "Ambiance de travail",
  graphique: "Chiffre d'affaires",
  ecran_avant: [
    { qui: 15, expr: "neutre", texte: "Hum… Voyons ce que ça donne." },
  ],
  ecran_apres: [
    { qui: 15, expr: "surprise", texte: "Quoi ??" },
    { qui: 15, expr: "joie", texte: "Je n'ai jamais vu des chiffres pareils !" },
    { qui: 15, expr: "joie", texte: "Mais quelle bande de… de… GÉNIES !" },
  ],

  cri_pause: "RÉUNION GÉNÉRALE… EN SALLE DE PAUSE !!",
  tournee: [
    { qui: 15, expr: "joie", tous: true, texte: "Pour fêter cette journée, c'est moi qui paye ma tournée ! Et je vous rends vos jours MM !" },
  ],
  mm_michel: [13, "Déjà fait."],                     // pensée de Michel (niveau 8)
  bulles_pause: [[7, "Ouaiiis !"], [5, "Santé !"], [11, "Ouaiiis !"], [4, "Santé !"], [10, "Ouaiiis !"]],
  trottinette: [[11, "Quelqu'un a vu ma trottinette ?"], [12, "Hmm."]],   // niveau 7
  pack_fini: [13, "Euh… le pack de ce midi, il est fini."],
  reserve: "Pas de souci, j'ai une réserve au garage !",

  // garage
  ma_2cv: "Ma 2CV ?!?!",
  aaah: "AAAAAAAAHHHH !!!!",
  echo: "AAAH !",
  attribution: "Images satellite © Google",

  // générique sur la carte de la Bretagne
  titre: ["ECB", "Une journée ordinaire"],
  credits: ["Une création originale de Studio Lemoine", "Avec :"],
  // collègues dans l'ordre des niveaux ; Adelson endormi ; Arnaud juste après eux (avant la participation)
  casting: [
    [11, "neutre"], [7, "neutre"], [9, "neutre"], [5, "neutre"], [4, "neutre"], [2, "neutre"], [8, "neutre"],
    [1, "neutre"], [13, "neutre"], [10, "neutre"], [3, "dormir"], [14, "neutre"], [6, "neutre"], [12, "neutre"],
  ],
  participation: "Avec la participation de :",
  invites: [
    { nom: "Vincent", image: "ancien01_portraits.png", expr: 0 },
    { nom: "Sébastien", image: "ancien02_portraits.png", expr: 0 },
    { nom: "Lyra", image: "lyra_portraits.png", expr: 6 },        // portrait enragé (attaque)
  ],
  patron: "Arnaud, alias « Le Boss »",
  fin: "FIN",
  scores: "Chiffre d'affaires : {ca} · Ambiance : {amb}",
  merci: "Merci d'avoir joué",

  // scène après le générique : Guillaume remet la 2CV à neuf
  comme_neuve: "Et voilà, comme neuve elle est.",
  sans_voix: "…",
};
