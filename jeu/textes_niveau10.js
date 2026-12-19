/*
 * Textes du niveau 10 (15h30, Adelson et Camille : « Les Bricoleurs du Dimanche »). Données séparées du moteur
 * (niveau10.js) pour la relecture et la validation par les collègues concernés (trame, textes et suggestions
 * validés par Camille le 2026-12-19 dans le document de conception du niveau).
 *
 * Dialogues longs : qui = numéro du collègue qui parle (14 Camille, 12 Guillaume, 2 Alexandre, 3 Adelson normal,
 * 103 Adelson en colosse) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie ; le colosse n'a que colere).
 * Le moteur place à gauche le personnage indiqué à l'ouverture du dialogue, les autres à droite.
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste. Pensées : nuage arrondi, en italique.
 */
window.TEXTES_NIVEAU10 = {
  heure: [15, 30],
  titre: "Niveau 10 : Les Bricoleurs du Dimanche",
  aide: "ZQSD / flèches : bouger · E : agir",
  aide_jeu: "ZQSD / flèches : bouger · E : agir · C / Espace : GRAAAH !",
  carton: ["16h00", "Adelson prend le relais"],

  // ---------------- ouverture : gros plan de l'écran, puis Camille seul à son bureau ----------------
  convergence: "Itération 4 237… Non convergence.",
  ouverture1: [
    { qui: 14, expr: "colere", texte: "Mais pourquoi ça ne converge pas ?!" },
    { qui: 14, expr: "pleurs", texte: "Trois semaines que je suis sur ce calcul compliqué…" },
    { qui: 14, expr: "colere", texte: "Encore un cheveu arraché et il ne m'en restera plus pour le prochain calcul." },
  ],
  // (le bureau tremble 2 s)
  ouverture2: [
    { qui: 14, expr: "surprise", texte: "Qu'est-ce que c'était que ça ?!" },
    { qui: 14, expr: "peur", texte: "Ça venait du milieu de l'étage…" },
  ],
  consigne_milieu: "Va voir au milieu de l'étage.",

  // ---------------- au milieu de l'étage ----------------
  milieu: [
    { qui: 14, expr: "surprise", texte: "La charpente !" },
    { qui: 14, expr: "peur", texte: "Elle est en train de s'effondrer !" },
    { qui: 14, expr: "peur", texte: "Je le savais. On n'aurait JAMAIS dû confier le calcul des renforts à Alexandre." },
    { qui: 14, expr: "neutre", texte: "Bon. Pas de panique. Un ingénieur ne panique pas. Un ingénieur vérifie." },
    { qui: 14, expr: "peur", texte: "… et ENSUITE il panique." },
  ],
  consigne_calcul: "Vérifie le calcul sur ton ordinateur.",

  // ---------------- logiciel de calcul ----------------
  logiciel: {
    titre: "Robot Structural Analysis - Charpente_renforts_Alexandre.rtd",
    consigne: "Modélise la charpente : appuis, charges, section, puis Calculer.",
    outils: { appui: "Appui", G: "Charge permanente G", S: "Neige S", W: "Vent W", section: "Section", calculer: "Calculer" },
    compteur: (a, c, s) => `Appuis ${a}/2 · Charges ${c}/6 · Section ${s}/1`,
    section: "L 40x40x4",
    // messages d'erreur détaillés (CA -1 à chaque clic sur Calculer trop tôt)
    instable: "Erreur : modèle instable.",
    sans_charge: "Erreur : aucun cas de charge défini.",
    charges_incompletes: "Erreur : cas de charge incomplets.",
    sans_section: "Erreur : barres sans section.",
    ok: "OK",
    progression: ["Assemblage de la matrice de rigidité…", "Résolution…", "Vérification des barres acier…"],
    resultat: ["Vérification des barres", "Arbalétrier, L 40x40x4", "Taux de travail : 637 %"],
    fermer: "Fermer",
  },
  apres_calcul: [
    { qui: 14, expr: "surprise", texte: "637 % ?!" },
    { qui: 14, expr: "colere", texte: "Pas de renforts d'arbalétriers… Pas de neige, pas de vent…" },
    { qui: 14, expr: "colere", texte: "Alexandre a ENCORE calculé ça avec ses pieds !" },
    { qui: 14, expr: "peur", texte: "Il faut étayer. Tout de suite. Mais avec quoi ? Et avec qui ?" },
    { qui: 14, expr: "neutre", texte: "Guillaume. Lui saura." },
  ],
  consigne_guillaume: "Va voir Guillaume.",
  froid: "Brrr… Il fait toujours aussi froid ici !",

  // ---------------- bureau de Guillaume ----------------
  guillaume: [
    { qui: 14, expr: "peur", texte: "Guillaume ! La charpente s'effondre et le calcul d'Alexandre est à 637 % !" },
    { qui: 12, expr: "neutre", texte: "Au courant je suis. Depuis une heure, trembler mon café fait." },
    { qui: 14, expr: "peur", texte: "Il faut étayer, et vite. Mais tout le monde est débordé !" },
    { qui: 12, expr: "neutre", texte: "Une nouvelle ressource nous avons. Au bureau depuis peu, elle est." },
    { qui: 12, expr: "neutre", texte: "Immense est sa force. Mais endormie, elle demeure." },
    { qui: 14, expr: "surprise", texte: "Une ressource ? Qui ça ?" },
    { qui: 12, expr: "neutre", texte: "La débloquer, seul le breuvage approprié peut." },
    { qui: 12, expr: "neutre", texte: "En salle de pause, tes réponses tu trouveras." },
    { qui: 14, expr: "neutre", texte: "La salle de pause… Bon. Merci Guillaume." },
  ],
  consigne_pause: "Descends en salle de pause.",

  // ---------------- salle de pause ----------------
  pause_entree: "Le breuvage approprié… dans une salle de pause… Non. Pas ça.",
  prise_cafe: "Beurk. Rien que l'odeur…",
  pense_cafe: "Moi, je déteste le café. Mais je connais quelqu'un qui en boit des litres…",
  postit: "« NE PAS DONNER DE CAFÉ À ADELSON. Arnaud »",
  pense_adelson: "Une ressource… au bureau depuis peu… qui dort tout le temps… ADELSON !",
  consigne_cafe: "Porte le café à Adelson.",

  // ---------------- réveil d'Adelson (colosse à gauche, Camille à droite) ----------------
  glou: "GLOU GLOU GLOU",
  graaah: "GRAAAAH !",
  pas_froid: "Adelson pas froid !",               // le colosse entre dans le bureau glacé de Guillaume
  reveil1: [
    { qui: 103, expr: "colere", texte: "GRAAAH ! QUI RÉVEILLER ADELSON ?!" },
    { qui: 14, expr: "peur", texte: "C'est… c'est moi. Je t'ai apporté un café. Bien serré." },
    { qui: 103, expr: "colere", texte: "Café bon. Adelson fort maintenant." },
    { qui: 14, expr: "peur", texte: "Super. Génial. Dis, Adelson… la charpente est en train de s'effondrer. Tu ne pourrais pas faire quelque chose ?" },
  ],
  // (le bureau tremble)
  reveil2: [
    { qui: 103, expr: "colere", texte: "Charpente faible. Calcul Alexandre ?" },
    { qui: 14, expr: "colere", texte: "Calcul Alexandre." },
    { qui: 103, expr: "colere", texte: "Adelson chercher support provisoire." },
    { qui: 103, expr: "colere", texte: "Archives. Garage. BEAUCOUP archives." },
    { qui: 14, expr: "surprise", texte: "Des archives ? Pour étayer une charpente ? C'est pas très réglementaire…" },
    { qui: 103, expr: "colere", texte: "Toi avoir mieux ?" },
    { qui: 14, expr: "peur", texte: "… Non. Vas-y." },
  ],
  consigne_archives: "Ramène des archives du garage jusqu'au milieu de l'étage.",
  compteur: "Archives : ",

  // ---------------- 4e dépôt : Alexandre ----------------
  alexandre: [
    { qui: 2, expr: "peur", texte: "Attention, le plancher n'est pas prévu pour une charge d'exploitation si forte !" },
    { qui: 103, expr: "colere", texte: "Toi mieux calculer charpente la prochaine fois !" },
    { qui: 2, expr: "peur", texte: "… C'était un prédimensionnement." },
  ],
  // pensée de Camille : catégorie B (bureaux) et E1 (stockage) de l'Eurocode 1 (NF EN 1991-1-1)
  pense_charges: "2,5 kN/m² en bureaux… des archives, c'est plutôt 7,5.",

  // ---------------- charpente sauvée ----------------
  sauvee1: [
    { qui: 14, expr: "surprise", texte: "Ça… ça tient ?" },
    { qui: 14, expr: "joie", texte: "Ça tient ! Adelson, tu as sauvé le bâtiment !" },
    { qui: 103, expr: "colere", texte: "Adelson… fatigué." },
  ],
  // (Adelson se dégonfle et redevient normal ; son portrait habituel remplace celui du colosse)
  sauvee2: [
    { qui: 3, expr: "surprise", texte: "Qu'est-ce que… Pourquoi j'ai mal aux bras ?" },
    { qui: 14, expr: "neutre", texte: "Longue histoire. Le café, surtout." },
    { qui: 3, expr: "neutre", texte: "Bon… Je vais faire une petite sieste." },
    { qui: 14, expr: "joie", texte: "Tu l'as bien méritée." },
  ],
  consigne_retour: "Retourne à ton poste.",
  baille: "Hoaaaah…",
  zzz: "Zzz…",
  fin_camille: ["Une urgence de traitée.", "Bon. Ce calcul compliqué ne va pas se finir tout seul."],
  fin: "Charpente sauvée !",

  // ---------------- bulles ----------------
  // à chaque tremblement (un collègue proche, au hasard)
  tremblement: ["Encore ?!", "C'est le camion toupie ?", "Ça, c'est pas dans l'Eurocode 8 !", "Mon écran bouge tout seul !",
    "Mon café se renverse !"],
  // étage, en touchant un collègue (avant le café) ; ailleurs : une bulle de tremblement
  etage: {
    5: "Ma jambe bionique capte des vibrations !",
    4: "Camille, c'est mon PC qui fait trembler le bureau ?",
    11: "C'est pas moi, cette fois !",
    2: "Ça doit être le vent. C'est normal.",
    1: "Voilà voilà… ça bouge.",
    3: "Zzz…",
  },
  // en portant le café (en touchant un collègue)
  cafe: {
    7: "Toi, un café ? T'es malade ?",
    10: "Un café ? Tu fais ta facturation avec, au moins ?",
    6: "Il est pour moi, ce café ?",
    9: "Attention, ça tache, le café.",
    8: "Tu vas réveiller qui, avec ça ?",
  },
  cafe_etage: "Camille… avec un café ?!",
  // Adelson pendant les allers-retours
  rayonnage: ["Adelson prendre TOUT.", "Archives lourdes. Adelson plus lourd.", "Encore."],
  tas: ["Là. Poser.", "Tas grand. Bien."],
  escalier: "Escalier petit.",
  voiture: "Voiture cassée. Pas Adelson.",
  // Camille au tas (1er, 2e, 3e dépôt) et pendant un tremblement
  camille_tas: ["Oui ! Encore !", "Plus haut, Adelson !", "Ça tient… à peu près."],
  vite: "Vite, vite, vite !",
  // le colosse passe (première fois pour chacun)
  passe: {
    10: "Monsieur ? Vous avez rendez-vous ?",
    7: "Il a pris de la protéine, Adelson ?",
    6: "Moi aussi, je veux un café de Camille.",
    9: "Même Lyra n'oserait pas.",
    8: "Il a l'air plus réveillé que d'habitude.",
    5: "Même ma jambe bionique ne va pas aussi vite !",
    4: "Adelson, t'as deux minutes pour Revit ?",
    11: "Je retourne aux toilettes.",
    1: "Voilà… voilà ?!",
    12: "Puissant il est devenu. Hmm.",
  },
  non: "NON.",
  bouscule: ["Aïe !", "Hé !", "Mon café !", "Il a son permis pour ça ?!"],
  pouvoir: "GRAAAH !",
};
