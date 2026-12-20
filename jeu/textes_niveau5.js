/*
 * Textes du niveau 5 (10h30, Florent : « L'Homme et la Machine »). Données séparées du moteur
 * (niveau5.js) pour la relecture et la validation par les collègues concernés (trame, dialogues et
 * suggestions validés par Camille le 2026-12-16, avec ses retouches).
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Florent,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie).
 * Bulles : une phrase tirée au hasard dans la liste.
 */
window.TEXTES_NIVEAU5 = {
  heure: [10, 30],
  titre: "Niveau 5 : L'Homme et la Machine",
  aide: "Espace, C ou E : monter le volume",

  // gros plan sur l'écran de Florent
  revit_titre: "Revit - Projet_bureaux.rvt - Vue 3D : {3D}",
  revit_onglets: ["Architecture", "Structure", "Acier", "Insérer", "Annoter", "Analyser", "Vue", "Gérer"],
  revit_etat: "Cliquez pour sélectionner, TAB pour alterner, CTRL pour ajouter",
  revit_fenetre: "Erreur - impossible d'ignorer",
  erreurs_revit: [
    "Contraintes non satisfaites.",
    "Impossible de créer cet élément dans la vue actuelle.",
    "La référence sélectionnée n'est pas valide.",
    "Impossible de couper la géométrie des éléments sélectionnés.",
    "Les éléments sont en conflit.",
  ],
  erreurs_windows: [
    ["Revit.exe", "Cette application ne répond pas."],
    ["Erreur", "Une erreur inattendue empêche la copie du fichier."],
    ["Erreur système", "Erreur critique : le processus système a échoué."],
    ["Windows", "KERNEL_SECURITY_CHECK_FAILURE"],
  ],
  ecran_bleu: [":(", "Votre PC a rencontré un problème et doit redémarrer.", "0 % effectué",
    "Code d'arrêt : KERNEL_SECURITY_CHECK_FAILURE"],
  logiciel: [
    { qui: "joueur", expr: "colere", texte: "Quel logiciel pourri !" },
  ],
  plantage: [
    { qui: "joueur", expr: "surprise", texte: "Mais… Mais non ! Non non non !" },
    { qui: "joueur", expr: "colere", texte: "Il me faut de l'aide. Tout de suite !" },
  ],
  consigne_tournee: "Demande de l'aide à tes collègues",

  // tournée des collègues : bulle de Florent (au hasard), puis refus du collègue
  demandes: [
    "T'aurais deux minutes ? Mon ordi veut plus.",
    "Tu peux venir voir mon écran ? Il est tout bleu.",
    "Au secours, mon PC fait n'importe quoi !",
    "Je ne comprends pas. Mon ordi a un problème.",
  ],
  // numéro du collègue -> refus
  refus: {
    12: "Occupé je suis. L'écran bleu, contempler tu dois.",          // Guillaume
    3: "Revit ? Hmm… Plus tard, Florent. Beaucoup plus tard.",       // Adelson
    11: "Là je peux pas, j'ai une urgence… aux toilettes.",          // Jérémie
    5: "Je rentre du Rosais, j'ai 12437 réserves à trier !",         // Héléna
    2: "Je pars sur chantier, et j'ai toujours pas retrouvé le mètre laser.",   // Alexandre
    8: "Désolé, là vraiment, j'y connais rien.",                    // Alexandre K
    7: "Va plutôt me préparer un café.",                             // Eric
    10: "Pas maintenant, il me reste 837 factures à imprimer !",     // Christina
    6: "Plus tard Florent, on est en… réunion.",                     // Marc
    9: "Chut, Marc me parle.",                                       // Chrystelle
  },
  refus_camille: [
    "Ah non, là je suis sur un calcul compliqué.",
    "Toujours sur mon calcul compliqué, Florent.",
    "Non. Mais je dirai à Arnaud que mon calcul est en retard à cause de ton PC.",
  ],
  consigne_camille: ["Demande à nouveau à Camille", "Demande une troisième fois à Camille"],
  froid: "Brrr… Il fait toujours aussi froid ici !",
  compteur: ["Collègues : ", " · Restants : "],
  personne: ["Personne veut m'aider…", "Bon, j'appelle un pote."],
  consigne_poste: "Retourne à ton poste",

  // appel de Sébastien
  appel: "Appel sortant",
  seb: "Seb",
  tonalite: "Ça sonne…",
  sebastien: [
    { qui: "pnj", expr: "joie", texte: "Allô ? Mon p'tit Flobi ! Ça fait plaisir !" },
    { qui: "joueur", expr: "joie", texte: "Mon Sebiche ! Ah, ça fait du bien de t'entendre. Tu me manques, au bureau." },
    { qui: "pnj", expr: "neutre", texte: "Toi aussi tu me manques, mon Flob." },
    { qui: "joueur", expr: "pleurs", texte: "Depuis que t'es parti, le chiffre d'affaires dégringole. Arnaud a même supprimé les jours MM." },
    { qui: "pnj", expr: "surprise", texte: "Les jours MM ?! Merde, on risque de se voir moins souvent…" },
    { qui: "joueur", expr: "joie", texte: "Heureusement, il nous reste nos virées du week-end entre potes de sanglier." },
    { qui: "pnj", expr: "joie", texte: "Les potes de sanglier, c'est sacré ! Bon, qu'est-ce qui t'arrive ?" },
    { qui: "joueur", expr: "peur", texte: "C'est mon ordi. Je clique, je clique, et ça veut pas." },
    { qui: "joueur", expr: "peur", texte: "Y a des fenêtres qui viennent toutes seules. Je les enlève, y en a d'autres. Et après c'est tout bleu." },
    { qui: "joueur", expr: "pleurs", texte: "J'ai appuyé sur l'écran. Et sur tous les boutons de mon bureau, même le gros. Ça veut toujours pas." },
    { qui: "pnj", expr: "neutre", texte: "Hmm. Et t'as essayé de bassiner tous les collègues ?" },
    { qui: "joueur", expr: "pleurs", texte: "Oui, tous. Camille, trois fois. Personne veut venir." },
    { qui: "pnj", expr: "neutre", texte: "Alors il te reste une solution, Flob. T'as oublié ton super pouvoir ?" },
    { qui: "joueur", expr: "surprise", texte: "Mon super pouvoir ?" },
    { qui: "pnj", expr: "joie", texte: "Ta puissante voix d'ange ! Sers-t'en. Ils finiront bien par venir." },
    { qui: "joueur", expr: "joie", texte: "Seb, t'es un génie. Merci mon pote !" },
    { qui: "joueur", expr: "joie", texte: "Au fait, je t'ai raconté pour la SAAB ?" },
  ],
  consigne_jeu: "Monte le volume de Florent !",

  // monologue (une bulle toutes les 4 s ; en majuscules au-dessus de 70 % de volume)
  monologue: [
    "Alors samedi, j'ai lavé la SAAB. À la main, à l'éponge, comme il faut.",
    "Trois heures ! Les jantes, je les ai faites au coton-tige.",
    "Et tu te souviens du sanglier ?",
    "Il est sorti de nulle part. BAM ! En plein dans le pare-chocs !",
    "Le sanglier est reparti. Le pare-chocs, lui, est resté par terre.",
    "Depuis, je cherche la pièce. Introuvable ! Ils en font plus !",
    "J'ai trouvé un phare chez un gars en Suède. Trois semaines de livraison !",
    "Bon, et mardi, blind test au bar. Devine qui a gagné ?",
    "MOI ! ENCORE ! TROIS NOTES ET J'AVAIS TROUVÉ !",
    "LE BARMAN VEUT PLUS QUE JE JOUE ! IL DIT QUE JE TRICHE !",
    "ET LA SAAB, ELLE DÉMARRE AU QUART DE TOUR ! AU QUART DE TOUR, SEB !",
  ],
  // bulles des collègues, au fil du volume (une fois chacune) : [seuil, numéro, texte] ;
  // Christina et Eric parlent d'en bas (depuis le vide sur l'accueil)
  rales: [
    [0.2, 5, "Florent, moins fort…"],
    [0.3, 2, "Tu peux baisser le volume ?"],
    [0.4, 12, "Le silence, il faut."],
    [0.5, 3, "Hein ? Quoi ? Qui crie ?"],
    [0.6, 11, "Pire que les gamins dehors !"],
    [0.7, 10, "On t'entend jusqu'à l'accueil !"],
    [0.8, 7, "Tais-toi un peu, on bosse !"],
    [0.9, 14, "Pfff…"],
  ],
  // Sébastien en vignette, au téléphone
  seb_bulles: ["Mmh mmh.", "Ah ouais ?", "Flob, je t'entends sans le téléphone, là."],

  // Camille craque
  camille_leve: "Bon. Ça suffit.",
  camille: [
    { qui: "pnj", expr: "neutre", texte: "Fallait juste cliquer sur la croix, Florent." },
    { qui: "joueur", expr: "surprise", texte: "… C'est tout ?" },
    { qui: "joueur", expr: "joie", texte: "Merci Camille ! Tu vois, quand tu veux !" },
    { qui: "pnj", expr: "colere", texte: "Je retourne à mon calcul compliqué." },
  ],
  camille_repart: "Un ingénieur structure qui fait la hotline…",

  // fin
  au_boulot: "Bon. Au boulot.",
  pensee: "Sacré Seb… Les potes de sanglier, c'est pour la vie.",
  volume_final: "Volume final : ",
  fin: "Niveau 5 terminé",
  flaque: "Toujours pas nettoyée, cette flaque…",
  trop_loin: "Trop loin",
};
