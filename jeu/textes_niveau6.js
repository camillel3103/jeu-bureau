/*
 * Textes du niveau 6 (11h00, Alexandre : « Les Mesures Impossibles »). Données séparées du moteur
 * (niveau6.js) pour la relecture et la validation par les collègues concernés (trame et textes validés
 * par Camille le 2026-12-17 dans le document de conception du niveau, avec ses retouches).
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Alexandre,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie, dormir).
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste.
 */
window.TEXTES_NIVEAU6 = {
  heure: [11, 0],
  titre: "Niveau 6 : Les Mesures Impossibles",
  aide: "ZQSD / flèches : bouger · E : agir",
  aide_jeu: "ZQSD / flèches : bouger · E : mesurer · C : chanter · clic : secouer Adelson",

  // ouverture : Alexandre seul à son bureau (étage 15.9)
  ouverture: [
    { qui: "joueur", expr: "neutre", texte: "11h00. Bon. Ce diagnostic…" },
    { qui: "joueur", expr: "peur", texte: "Deux mois qu'il traîne. Le client a relancé trois fois." },
    { qui: "joueur", expr: "colere", texte: "Et sans les jours MM, je ne vais pas pouvoir le faire en douce pendant mes congés." },
    { qui: "joueur", expr: "neutre", texte: "Il faut que j'aille prendre les mesures sur place. Et passer le Ferroscan." },
    { qui: "joueur", expr: "surprise", texte: "Mais tout seul, impossible : il faut quelqu'un pour noter les cotes." },
    { qui: "joueur", expr: "joie", texte: "Il me faut un projeteur !" },
  ],

  // bulles automatiques des projeteurs (Alexandre à moins de 3 m) : question puis réponse
  projeteurs: {
    5: ["Héléna, tu m'accompagnes sur chantier ?", "Impossible, ma jambe bionique est en charge. Encore 3 heures."],
    11: ["Jérémie, ça te dit un petit chantier ?", "Pas possible, j'ai un rendez-vous important. Aux toilettes."],
    4: ["Florent, tu viens prendre des cotes ?", "Mon PC remarche ! J'ai deux heures de retard à rattraper."],
  },
  adelson_dort: "Zzz…",
  adelson_cible: "Il dort… Parfait, il ne pourra pas dire non.",

  // réveil d'Adelson (étage 9.7), après les trois refus
  reveil: [
    { qui: "joueur", expr: "neutre", texte: "Adelson ? … ADELSON !" },
    { qui: "pnj", expr: "dormir", texte: "Zzz… Hein ?" },
    { qui: "pnj", expr: "surprise", texte: "Je dormais pas ! Je réfléchissais à une descente de charges." },
    { qui: "joueur", expr: "joie", texte: "Parfait, tu es bien réveillé alors. Tu viens avec moi sur chantier : je prends les cotes, tu les notes. Et on passe le Ferroscan." },
    { qui: "pnj", expr: "peur", texte: "Le Ferroscan… le truc qui fait bip pendant trois heures ?" },
    { qui: "joueur", expr: "neutre", texte: "Une heure. Grand maximum. Prends un papier et un crayon." },
    { qui: "pnj", expr: "pleurs", texte: "D'accord… Mais je dors dans la voiture." },
    { qui: "joueur", expr: "neutre", texte: "Avant de partir, il me faut tout le nécessaire." },
  ],
  // Adelson suit Alexandre, à moitié endormi
  adelson_chemin: ["Zzz…", "On est arrivés ?", "Je suis là, je suis là."],
  adelson_endormi_chemin: "Zzz…",

  // préparatifs
  mallette: "Le Ferroscan. Mon dos me remercie déjà.",
  sac: "Ah tiens, le mètre laser est dans le sac, pour une fois.",
  cles_demande: "Christina, les clés de la Mégane, s'il te plaît.",
  cles_christina: "Tiens. Et tu notes les kilomètres, je ne courrai pas après tes notes de frais.",
  plan: "Garée derrière l'église. Évidemment, Camille ne pouvait pas la garer plus loin.",
  // porte d'entrée : il manque quelque chose (seule la première bulle, dans cet ordre)
  manque: {
    cles: "Je ne vais pas aller loin sans voiture.",
    sac: "Il me manque mes outils.",
    plan: "Je ne sais pas où est garée la voiture.",
    mallette: "J'ai failli oublier le Ferroscan.",
  },
  sans_adelson: "Et Adelson ? Il s'est rendormi en route…",
  depart: "Réveille-moi quand on est arrivés.",
  carton: ["Chantier, 11h15", "Diagnostic structure : relevé et Ferroscan"],

  // arrivée sur chantier
  arrivee: [
    { qui: "joueur", expr: "neutre", texte: "Bon. Je mesure, tu notes. Il nous faut toutes les cotes." },
    { qui: "pnj", expr: "dormir", texte: "Mmh… toutes…" },
    { qui: "joueur", expr: "colere", texte: "Adelson ! Reste avec moi !" },
  ],
  consigne_jeu: "Prends un maximum de cotes en 1 minute. Touche Adelson s'il s'endort !",

  // mètre laser
  note: (m) => `${m}… noté.`,                       // la cote réelle du tir, ex. « 9,59… noté. »
  baille: "Haaaaa…",
  tir_dort: "Tu l'as notée ? … Adelson ?!",
  tir_dort_adelson: "Zzz…",
  secoue: ["Je suis là ! Je suis là !", "Hein ? Quoi ? 4 mètres quoi ?", "J'avais les yeux fermés pour mieux me concentrer."],
  chant: ["Libérée, délivrée…", "Ce rêve bleuuuuu…", "Il en faut peu pour être heureux lalalala…",
    "Un jouuuur, mon prince viendraaaa…", "Hakuna Matata !"],
  chant_adelson: "C'est bon c'est bon, je suis réveillé, arrête par pitié !",
  temps_ecoule: "Temps écoulé !",
  bilan: (n) => `${n} cote${n > 1 ? "s" : ""}. Écrite${n > 1 ? "s" : ""}. Lisible${n > 1 ? "s" : ""}… à peu près.`,
  bilan_alexandre: "C'est un 1 ou un 7, là ?",

  // Ferroscan
  ferroscan: [
    { qui: "joueur", expr: "neutre", texte: "Maintenant, le Ferroscan. On scotche la grille sur le voile et je passe bien droit." },
    { qui: "pnj", expr: "dormir", texte: "Je tiens la grille. Enfin… le mur tient la grille. Moi je tiens le mur." },
  ],
  consigne_grille: "Va à la grille du Ferroscan",
  consigne_ferroscan: "Passe le Ferroscan sur les 8 lignes, d'un bord à l'autre, lentement (3 s au moins) et le plus droit possible.",
  ligne: (k) => `Ligne ${k} / 8`,
  incomplete: "D'un bord à l'autre de la grille !",
  trop_vite: "Trop vite ! Le Ferroscan n'a rien lu.",
  verdicts: [[0.85, "Pile au centre !"], [0.6, "Propre."], [0.3, "Bof."], [-1, "On dirait un électrocardiogramme…"]],
  fin_scan: [
    { qui: "joueur", expr: "neutre", texte: "Des HA 10 tous les 15… je crois." },
    { qui: "pnj", expr: "dormir", texte: "C'est le moment où on rentre ?" },
  ],
  carton_retour: ["Retour au bureau, 11h25", ""],

  // retour au bureau
  bonne_nuit: "Bonne nuit.",
  retour: "Bon, plus qu'à rédiger le diag.",
  depot_sac: "Le mètre laser reste dans le sac. On ne sait jamais.",
  depot_cles: "Et le plein, il est fait ?",
  depot_cles_alexandre: "…",
  depot_plan: "J'enlève la punaise. Je garde sa position secrète, c'est MA voiture !",
  depot_mallette: "Et le Ferroscan à sa place.",
  // assis trop tôt (CA -1) : bulle selon le premier oubli, dans cet ordre
  oubli: {
    cles: "Les clés ! Christina va me tuer.",
    sac: "J'ai encore le sac sur le dos.",
    plan: "J'ai pas noté où est garée la Mégane.",
    mallette: "J'ai encore le Ferroscan dans les mains.",
  },
  // chute finale : gros plan sur l'écran d'Alexandre
  document: "DIAG_v1_FINAL_def.docx",
  cafe: [{ qui: "joueur", expr: "neutre", texte: "… Bon. Un café d'abord." }],

  // collègues (bulle au hasard) ; trop loin
  froid: "Brrr… Il fait toujours aussi froid ici !",   // bureau de Guillaume
  collegues: ["Je travaille, là.", "Pas maintenant, je suis sur un truc.", "Hmm ? Plus tard."],
  christina: "Il me reste 837 factures à imprimer…",
  trop_loin: "Trop loin",
  fin: "Fin du niveau 6",
};
