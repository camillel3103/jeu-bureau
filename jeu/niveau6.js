/*
 * Niveau 6 (11h00) : Alexandre, « Les Mesures Impossibles ». Scénario de Camille du 2026-12-16
 * (trame, textes et réglages validés le 2026-12-17 dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 11h00 et titre ; Alexandre à son bureau (étage 15.9), scores affichés ;
 *    dialogue avec lui-même : le diagnostic traîne depuis deux mois, il lui faut un projeteur.
 * 2. Bulles automatiques des projeteurs à moins de 3 m (question d'Alexandre, réponse 1 s après) :
 *    Héléna (jambe bionique en charge), Jérémie (rendez-vous aux toilettes), Florent (retard à
 *    rattraper). Adelson dort debout à son bureau (9.7) ; on ne peut le réveiller qu'après les trois refus.
 * 3. Dialogue de réveil ; Adelson suit Alexandre à moitié endormi et s'endort parfois en chemin (il
 *    faut revenir le toucher). Préparatifs, dans l'ordre qu'on veut, sans liste à l'écran : mallette
 *    rouge du Ferroscan (étage 15.8), sac à dos (meuble de l'entrée, RDC), clés de la Mégane
 *    (Christina), plan du stationnement (porte du local rangement derrière Chrystelle).
 * 4. Porte d'entrée : s'il manque quelque chose, CA -1 à chaque tentative et la première bulle
 *    seulement ; sinon carton « Chantier, 11h15 ».
 * 5. Mini-jeu 1, 60 s, carte du chantier (maps/chantier_map.py) vue en entier : à 75 cm d'un point de
 *    mesure, le bouton d'action tire au mètre laser (le faisceau traverse la pièce, la cote s'affiche) ;
 *    CA +1 si Adelson la note, CA -2 s'il dort. Il s'endort régulièrement ; clic dessus : secoué, réveillé.
 *    Super pouvoir 🎤 (C, Espace) : 10 s de chanson Disney (Adelson ne dort pas), recharge 25 s,
 *    ambiance -1 par chanson. Les pigeons s'envolent quand Alexandre approche.
 * 6. Alexandre va à la grille du Ferroscan (voile du noyau), Adelson le suit. Mini-jeu 2 en gros plan :
 *    8 passes (4 horizontales puis 4 verticales) à faire glisser au doigt ou à la souris le plus droit
 *    possible au centre des cases ; CA + arrondi(10 x moyenne des passes).
 * 7. Retour au bureau : Adelson part dormir ; déposer le sac, rendre les clés, noter la place de la
 *    voiture, poser le Ferroscan ; s'asseoir avant : CA -1 et une bulle. Gros plan sur le document
 *    vide, « Bon. Un café d'abord. », fin du niveau (scores).
 *
 * Textes : textes_niveau6.js. Tests : ?depuis=libre|prep|porte|jeu|grille|ferroscan|retour, ?vite=4,
 * ?debug=1, ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut, en attendant les codes).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU6;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.1, parseFloat(params.get("vite")) || 1);
  const DEPUIS = params.get("depuis") || "debut";
  const DEBUG = params.has("debug");

  // ---------------- réglages ----------------
  const SPRITES = "../sprites/";
  const SPR_W = 48, SPR_H = 64, PIED_X = 24, PIED_Y = 61;
  const DEMI_L = 7, HAUT = 6;          // boîte de collision aux pieds (comme jeu.js)
  const VITESSE = 96;                  // 1,5 m/s
  const M = 64;                        // 1 m en px de carte
  const LIGNES = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const CYCLE = [0, 1, 0, 2];
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie", "dormir"];
  const DUREE_LIGNE = 1.2;
  const ZONE_MORTE = 0.18;
  const DISQUE = 20, PORTEE = 48, PORTEE_PERSO = 80;
  const ALEXANDRE = 2, ADELSON = 3, FLORENT = 4, HELENA = 5, MARC = 6, CHRYSTELLE = 9, CHRISTINA = 10,
    JEREMIE = 11, CAMILLE = 14;
  const PROJETEURS = [HELENA, JEREMIE, FLORENT];

  // scores : points sans borne ; départ à 10 (ou ?ca=&amb= en attendant les codes de sauvegarde)
  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // bureau
  const RAYON_BULLE = 3 * M;           // bulles automatiques des projeteurs à moins de 3 m
  const REARME_BULLE = 4 * M;          // une bulle revient si Alexandre s'est éloigné de 4 m
  const PORTE_PROCHE = 40, PORTE_REARME = 2 * M;   // porte d'entrée : tentative, puis 2 m pour réessayer
  const SUIVI_LOIN = 76, SUIVI_PRES = 52;          // Adelson suit à ~1 m
  const DODO_CHEMIN = [18, 30];        // s avant qu'Adelson s'endorme en chemin (au hasard)
  const BULLE_CHEMIN = [9, 14];        // s entre deux bulles d'Adelson en chemin

  // mini-jeu 1 : mètre laser
  const DUREE_JEU = 60;                // s
  const PORTEE_MESURE = 48;            // 75 cm d'un point de mesure
  const POSE_TIR = 0.4, DUREE_LASER = 0.6;
  const GAIN_COTE = 1, PERTE_DODO = 2;
  const EVEIL = [5, 9], BAILLE = 1;    // Adelson éveillé 5 à 9 s, bâille 1 s avant de s'endormir
  const CHANT_DUREE = 10, CHANT_RECHARGE = 25, CHANT_PHRASE = 2, CHANT_AMB = 1;
  const PIGEON_FUITE = M, PIGEON_RETOUR = [9, 14];

  // mini-jeu 2 : Ferroscan
  const ECART_NUL = 0.16;              // écart moyen (en cases) qui donne 0 à une passe
  const COUVERTURE_MIN = 31 / 32;      // passe recommencée si la grille n'est pas parcourue d'un bord à l'autre
  const DUREE_MIN_PASSE = 3;           // s : traversée plus rapide = passe ratée (le Ferroscan n'a rien lu)

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_ALEX = centreCase("15.9");                               // étage, face à son bureau (haut)
  const BUREAU_ALEX = { x: 544, y: 890, sol: 930, portee: 60 };       // s'asseoir (retour)
  const MALLETTE = { x: 478, y: 934, sol: 940, portee: 52 };          // au sol à gauche du bureau (15.8)
  const MEUBLE = { x: 58, y: 1546, sol: 1546, portee: 60 };           // meuble de l'entrée, au-dessus du copieur
  const PLAN = { x: 525, y: 1387, sol: 1399, portee: 60 };            // scotché sur la porte du local rangement
  const PORTE_LOCAL = { x0: 497, x1: 553, y0: 1375, y1: 1398 };      // baie du local, derrière Chrystelle (RDC)
  const PORTE = [196, 1902];                                          // porte d'entrée (RDC), côté intérieur
  const RETOUR = [196, 1880];                                         // retour du chantier
  // collègues à leur poste : niveau, position (case ou [x, y]), orientation ; Arnaud est sur
  // chantier, Jean-Michel et Michel sont partis par l'escalier du sas ; Marc est revenu à sa place
  const POSTES = {
    8: ["rdc", [120, 520], "bas"], 7: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "haut"],
    12: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], [FLORENT]: ["etage", "9.9", "bas"],
    [ADELSON]: ["etage", "9.7", "bas"], [JEREMIE]: ["etage", [521, 668], "haut"], [HELENA]: ["etage", "13.9", "bas"],
  };

  // ---------------- canevas ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  let dpr = 1, largeur = 0, hauteur = 0, echelle = 2, vueW = 0, vueH = 0, vueChantier = false;
  function redimensionner() {
    dpr = window.devicePixelRatio || 1;
    largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    hauteur = innerHeight;
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(hauteur * dpr);
    // ~6 m de large, comme jeu.js ; sur le chantier, tout le plateau visible (échelle non entière)
    echelle = vueChantier ? Math.min(ecran.width / 640, ecran.height / 1088) : Math.max(2, Math.round(ecran.width / 384));
    vueW = ecran.width / echelle;
    vueH = ecran.height / echelle;
  }
  addEventListener("resize", redimensionner);
  function vueEntiere(v) { vueChantier = v; redimensionner(); cam.colle = true; }

  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });
  const num2 = (n) => String(n).padStart(2, "0");
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];
  const entre = ([a, b]) => a + Math.random() * (b - a);

  // ---------------- temps et attentes (scènes écrites en async) ----------------
  let temps = 0;
  const attentes = [];
  const quand = (cond) => new Promise((ok) => attentes.push({ cond, ok }));
  const attendre = (s) => { const t = temps + s; return quand(() => temps >= t); };
  function verifierAttentes() {
    for (let i = attentes.length - 1; i >= 0; i--)
      if (attentes[i].cond()) attentes.splice(i, 1)[0].ok();
  }
  const anims = [];
  function animer(obj, cle, vers, duree) {
    const de = obj[cle], t0 = temps;
    anims.push(() => { const k = Math.min(1, (temps - t0) / duree); obj[cle] = de + (vers - de) * k; return k < 1; });
    return attendre(duree);
  }
  const ecranNoir = { v: 1 };
  const fondre = (vers, duree) => animer(ecranNoir, "v", vers, duree);

  // ---------------- pixel art par texte ----------------
  function sprite(lignes, couleurs) {
    const c = document.createElement("canvas");
    c.width = lignes[0].length; c.height = lignes.length;
    const g = c.getContext("2d");
    lignes.forEach((l, y) => [...l].forEach((ch, x) => {
      if (couleurs[ch]) { g.fillStyle = couleurs[ch]; g.fillRect(x, y, 1, 1); }
    }));
    return c;
  }
  // grosse mallette rouge du Ferroscan (14x10), poignée noire, fermoirs
  const IM_MALLETTE = sprite([
    "....kkkkkk....",
    "....k....k....",
    "kkkkkkkkkkkkkk",
    "kRRRRRRRRRRRRk",
    "kRrrrrrrrrrrrk",
    "krrrgrrrrgrrrk",
    "krrrrrrrrrrrrk",
    "kddddddddddddk",
    "kddddddddddddk",
    "kkkkkkkkkkkkkk",
  ], { k: "#3a0d0d", R: "#f05a5a", r: "#d2232a", d: "#9a1418", g: "#d8d8d8" });
  // feuille et crayon d'Adelson (5x6)
  const IM_PAPIER = sprite([
    "kkkkp",
    "kwwkp",
    "kwgkp",
    "kwwk.",
    "kwgk.",
    "kkkk.",
  ], { k: "#8a8478", w: "#fbfaf4", g: "#9aa4b8", p: "#e8b830" });
  // plan du stationnement punaisé sur la porte du local (8x7)
  const IM_PLAN = sprite([
    "kkkkkkkk",
    "kwwwwwwk",
    "kwbbwgwk",
    "kwwbwgwk",
    "kwbbbbwk",
    "kwwwrwwk",
    "kkkkkkkk",
  ], { k: "#6b6a70", w: "#fbfaf4", b: "#7fa6d6", g: "#8fc98f", r: "#e0302a" });
  // pigeons (12x10) : posé (regard à droite) et en vol
  const PIG_C = { k: "#3c3e4c", H: "#6e7490", G: "#4fa88a", B: "#8a90a8", W: "#b8bdd0", e: "#f08030", o: "#d8b890", p: "#d06a58" };
  const IM_PIGEON = [sprite([
    "......kk....",
    ".....kHHk...",
    "....kHHeHo..",
    "..kkkGGHk...",
    ".kBBBBGGk...",
    "kBBBBBBBk...",
    "kWBBBBBBk...",
    ".kkWWBBk....",
    "...kkkk.....",
    "....p.p.....",
  ], PIG_C), sprite([
    "k.........k.",
    "kB.......Bk.",
    ".kB.kk..Bk..",
    "..kBHHBBk...",
    "...kHeHo....",
    "...kGGk.....",
    "..kBBBBk....",
    "..kBBBBk....",
    "...kWWk.....",
    "............",
  ], PIG_C)];

  // Ferroscan stylisé (32x46) d'après la photo : corps rouge, écran, deux rails latéraux portant
  // « HILTI », roues noires aux quatre coins. Orientation de la photo = passes horizontales.
  const IM_FERRO = (() => {
    const c = document.createElement("canvas");
    c.width = 32; c.height = 46;
    const g = c.getContext("2d");
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const OUT = "#4a0c0e", RG = "#d2232a", RC = "#f0505a", RS = "#9a1418";
    for (const x0 of [0, 25]) {                                    // rails latéraux
      r(x0, 4, 7, 38, OUT); r(x0 + 1, 5, 5, 36, RG); r(x0 + 1, 5, 1, 36, RC); r(x0 + 5, 5, 1, 36, RS);
      for (const y0 of [0, 40]) {                                  // roues
        r(x0, y0, 7, 6, "#1d1d20");
        for (let y = y0 + 1; y < y0 + 5; y += 2) r(x0 + 1, y, 5, 1, "#4a4a52");
      }
    }
    r(7, 2, 18, 42, OUT); r(8, 3, 16, 40, RG); r(8, 3, 16, 1, RC); r(8, 42, 16, 1, RS);   // corps
    r(9, 5, 14, 13, "#30343a"); r(10, 6, 12, 11, "#c9cfc8");                             // écran
    r(11, 8, 5, 1, "#5a6058"); r(11, 10, 8, 2, "#5a6058"); r(11, 14, 3, 1, "#5a6058"); r(17, 14, 3, 1, "#5a6058");
    r(10, 20, 5, 5, "#30343a"); r(17, 20, 5, 5, "#30343a");                               // boutons
    r(11, 22, 1, 1, "#fff"); r(12, 23, 1, 1, "#fff"); r(13, 21, 1, 1, "#fff");           // ✓
    r(18, 21, 1, 1, "#fff"); r(20, 21, 1, 1, "#fff"); r(19, 22, 1, 1, "#fff"); r(18, 23, 1, 1, "#fff"); r(20, 23, 1, 1, "#fff");
    for (let y = 28; y < 41; y += 4) r(9, y, 14, 1, RS);                                 // rainures
    const F = { H: ["101", "101", "111", "101", "101"], I: ["111", "010", "010", "010", "111"],
      L: ["100", "100", "100", "100", "111"], T: ["111", "010", "010", "010", "010"] };
    for (const x0 of [2, 27])                                       // « HILTI » sur les rails
      [..."HILTI"].forEach((ch, i) => F[ch].forEach((l, j) => [...l].forEach((v, k) => {
        if (v === "1") r(x0 + k, 11 + i * 6 + j, 1, 1, "#ffffff");
      })));
    return c;
  })();

  // horloge murale 48x48 (comme intro.js), aiguilles à l'heure du niveau
  function horloge(h, mn, secondes) {
    const N = 48, c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d");
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const cx = 23.5, cy = 23.5;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - cx, y - cy);
      if (r > 23.6) continue;
      if (r > 21.4) px(x, y, r > 22.8 ? "#3b2414" : (x + y < 44 ? "#a8743f" : "#7a4f2a"));
      else if (r > 20.4) px(x, y, "#4a2f1a");
      else px(x, y, r > 18.4 && x + y < 40 ? "#fffdf3" : "#f6efdc");
    }
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, long = k % 3 === 0 ? 3 : 1;
      for (let j = 0; j <= long; j++) {
        const r = 18.6 - j;
        px(Math.round(cx + Math.sin(a) * r - 0.5), Math.round(cy - Math.cos(a) * r - 0.5), "#3a3a44");
      }
    }
    const aiguille = (a, l, col, ep) => {
      for (let k = 0; k <= l * 2; k++) {
        const r = k / 2, x = cx + Math.sin(a) * r - 0.5, y = cy - Math.cos(a) * r - 0.5;
        px(Math.round(x), Math.round(y), col);
        if (ep) px(Math.round(x + Math.cos(a) * 0.9), Math.round(y + Math.sin(a) * 0.9), col);
      }
    };
    aiguille((h % 12 + mn / 60) * Math.PI / 6, 11, "#22222a", true);
    aiguille(mn * Math.PI / 30, 16, "#22222a", true);
    aiguille(secondes * Math.PI / 30, 17, "#c8322c", false);
    px(23, 23, "#c8322c"); px(24, 24, "#c8322c"); px(23, 24, "#22222a"); px(24, 23, "#22222a");
    return c;
  }

  // ---------------- interface ----------------
  const $ = (id) => document.getElementById(id);
  const ui = {
    jeu: $("jeu"), jauges: $("jauges"), bulle: $("bulle"), bulles: $("bulles"), consigne: $("consigne"),
    chrono: $("chrono"), compteur: $("compteur"), aideJeu: $("aide-jeu"), aide: $("aide"),
    joystick: $("joystick"), manette: $("manette"), pouvoir: $("pouvoir"),
    dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
    dlgPrec: $("dlg-prec"), dlgSuiv: $("dlg-suiv"), dlgFin: $("dlg-fin"), dlgNum: $("dlg-num"),
    fin: $("fin-niveau"), rejouer: $("rejouer"),
  };
  ui.aideJeu.textContent = T.aide_jeu;
  ui.aide.textContent = T.aide;
  const corps = document.body.classList;
  function phase(nom) {
    etat.phase = nom;
    for (const c of [...corps]) if (c.startsWith("phase-")) corps.remove(c);
    corps.add("phase-" + nom);
    corps.toggle("controle", nom === "libre" || nom === "jeu");
  }
  let finConsigne = 0;
  function consigne(texte, duree) {
    ui.consigne.textContent = texte || "";
    ui.consigne.classList.toggle("visible", !!texte);
    finConsigne = texte && duree ? temps + duree : 0;
  }

  // ---------------- scores ----------------
  const jauges = {
    ca: { v: DEPART_CA, el: $("j-ca") },
    amb: { v: DEPART_AMB, el: $("j-amb") },
    fin: -1,
  };
  function afficherJauge(j) {
    j.el.querySelector(".val").textContent = `${j.v} pts`;
  }
  // montre les scores ; d = { ca: ±n, amb: ±n } : le delta s'affiche, puis la valeur change
  function modifier(d = {}) {
    for (const k of ["ca", "amb"]) {
      const j = jauges[k], delta = j.el.querySelector(".delta");
      const n = d[k] || 0;
      if (!n) { delta.classList.remove("visible"); continue; }
      delta.textContent = (n > 0 ? "+" : "") + n;
      delta.className = "delta visible " + (n > 0 ? "plus" : "moins");
      j.v += n;
      setTimeout(() => afficherJauge(j), 450);
    }
    ui.jauges.classList.add("visible");
    jauges.fin = temps + DUREE_JAUGES;
  }
  function majJauges() {
    if (jauges.fin >= 0 && temps >= jauges.fin) {
      jauges.fin = -1;
      ui.jauges.classList.remove("visible");
      for (const k of ["ca", "amb"]) jauges[k].el.querySelector(".delta").classList.remove("visible");
    }
  }

  // ---------------- cartes et collisions ----------------
  function decoderCollisions(n) {
    const bin = atob(n.collisions);
    const g = new Uint8Array(n.colonnes * n.lignes);
    for (let i = 0; i < g.length; i++) g[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return g;
  }
  const NIV = window.NIVEAUX;
  const cartes = {
    rdc: { cle: "rdc", d: NIV.rdc, src: "../maps/rdc_map.png", objets: "donnees/rdc_objets.png", autre: "etage" },
    etage: { cle: "etage", d: NIV.etage, src: "../maps/etage_map.png", objets: "donnees/etage_objets.png", autre: "rdc" },
    chantier: { cle: "chantier", d: NIV.chantier, src: "../maps/chantier_map.png", objets: "donnees/chantier_objets.png" },
  };
  const PTS = NIV.chantier.points;
  let niv = null;

  function bloqueCarte(c, x, y, dl = DEMI_L, h = HAUT) {
    const d = c.d, k = d.case;
    const x0 = Math.floor((x - dl) / k), x1 = Math.floor((x + dl) / k);
    const y0 = Math.floor((y - h) / k), y1 = Math.floor(y / k);
    if (x0 < 0 || y0 < 0 || x1 >= d.colonnes || y1 >= d.lignes) return true;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++)
        if (c.grille[j * d.colonnes + i]) return true;
    return false;
  }
  // collisions d'Alexandre : carte + collègues immobiles (Adelson qui le suit ne bloque pas)
  function bloque(ent, x, y) {
    if (bloqueCarte(niv, x, y)) return true;
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "suit" && c.etat !== "marche" && c.etat !== "parti" &&
        Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
    return false;
  }
  // point libre le plus proche (spirale)
  function libre(c, x, y) {
    if (!bloqueCarte(c, x, y)) return [x, y];
    for (let r = 4; r < 200; r += 4)
      for (let a = 0; a < 32; a++) {
        const px = Math.round(x + r * Math.cos(a * Math.PI / 16)), py = Math.round(y + r * Math.sin(a * Math.PI / 16));
        if (!bloqueCarte(c, px, py)) return [px, py];
      }
    return [x, y];
  }

  function deplacer(ent, dx, dy) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 1.5) || 1;
    const sx = dx / n, sy = dy / n;
    for (let k = 0; k < n; k++) {
      if (sx) {
        if (!bloque(ent, ent.x + sx, ent.y)) ent.x += sx;
        else if (Math.abs(sy) < Math.abs(sx) * 0.4) contourner(ent, "y", sx);
      }
      if (sy) {
        if (!bloque(ent, ent.x, ent.y + sy)) ent.y += sy;
        else if (Math.abs(sx) < Math.abs(sy) * 0.4) contourner(ent, "x", sy);
      }
    }
  }
  function contourner(ent, axe, pas) {
    for (let off = 1; off <= 7; off++)
      for (const s of [1, -1]) {
        const ox = axe === "x" ? s * off : pas, oy = axe === "y" ? s * off : pas;
        const lx = axe === "x" ? s * off : 0, ly = axe === "y" ? s * off : 0;
        if (!bloque(ent, ent.x + lx, ent.y + ly) && !bloque(ent, ent.x + ox, ent.y + oy)) {
          ent.x += axe === "x" ? s * Math.min(1, Math.abs(pas)) : 0;
          ent.y += axe === "y" ? s * Math.min(1, Math.abs(pas)) : 0;
          return;
        }
      }
  }

  // ---------------- état ----------------
  const etat = {
    phase: "noir", plan: "noir",
    // "projeteur" (chercher un projeteur), "prep" (préparatifs), "jeu" (mètre laser), "grille"
    // (aller à la grille), "ferroscan", "retour" (tout ranger), "fin"
    etape: "projeteur",
    refus: new Set(),                  // projeteurs qui ont refusé
    arme: {},                          // bulles automatiques réarmées (par numéro de collègue)
    adelsonVu: false,                  // bulle « Il dort… Parfait » déjà dite
    items: { mallette: false, sac: false, cles: false, plan: false },
    depots: { mallette: false, sac: false, cles: false, plan: false },
    porteArmee: true, bureauArme: true,
  };
  const joueur = { num: ALEXANDRE, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y,
    niveau: "etage", pose: 0, poseDir: "bas" };
  const froid = FroidGuillaume.creer();                              // bureau de Guillaume (froid_guillaume.js)
  let collegues = [];
  const planches = {}, actionsIm = {}, portraits = {};
  let imDodo = null, imZz = null;
  const notes = [];

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);
  const virgule = (m) => m.toFixed(2).replace(".", ",");

  // ---------------- entrées ----------------
  const touches = new Set();
  const CODES = {
    gauche: ["ArrowLeft", "KeyA", "KeyQ"], droite: ["ArrowRight", "KeyD"],
    haut: ["ArrowUp", "KeyW", "KeyZ"], bas: ["ArrowDown", "KeyS"],
  };
  addEventListener("keydown", (e) => {
    if (dlg) {
      if (e.repeat) return;
      if (["ArrowRight", "Enter", "Space", "KeyE", "KeyD"].includes(e.code)) dlgSuivant(true);
      else if (["ArrowLeft", "KeyA", "KeyQ"].includes(e.code)) dlgPrecedent();
      e.preventDefault();
      return;
    }
    if (etat.phase === "jeu" && (e.code === "KeyC" || e.code === "Space") && !e.repeat) {
      chanter(); e.preventDefault(); return;
    }
    if ((etat.phase === "libre" || etat.phase === "jeu") && (e.code === "KeyE" || e.code === "Enter" ||
      (e.code === "Space" && etat.phase === "libre")) && !e.repeat) {
      agirProche(); e.preventDefault(); return;
    }
    touches.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();
  });
  addEventListener("keyup", (e) => touches.delete(e.code));
  addEventListener("blur", () => touches.clear());

  const joy = { id: null, x: 0, y: 0 };
  function majManette(px, py) {
    const r = ui.joystick.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let vx = (px - cx) / R, vy = (py - cy) / R;
    const m = Math.hypot(vx, vy);
    if (m > 1) { vx /= m; vy /= m; }
    joy.x = vx; joy.y = vy;
    ui.manette.style.transform = `translate(${vx * R}px, ${vy * R}px)`;
  }
  function relacherManette() { joy.id = null; joy.x = joy.y = 0; ui.manette.style.transform = ""; }

  function activerTactile() { corps.add("tactile-actif"); }
  if (params.get("tactile") === "1" || (matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0))
    activerTactile();

  const cam = { x: 0, y: 0, cible: null, colle: true };
  // emprise des commandes tactiles affichées (joystick, bouton du pouvoir), avec une marge : rien
  // n'y est cliquable
  function surCommande(x, y) {
    if (!corps.contains("tactile-actif") || !corps.contains("controle")) return false;
    return [[ui.joystick, 24], [ui.pouvoir, 16]].some(([el, m]) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
    });
  }
  // point de la carte sous un point de l'écran
  function versCarte(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    return [cam.x + (clientX - z.left) * f, cam.y + (clientY - z.top) * f];
  }
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") activerTactile();
    if (e.target.closest && e.target.closest("button")) return;
    if (etat.plan === "ferroscan") { ferroDebut(e); return; }
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    if (!surCommande(e.clientX, e.clientY)) {
      if (etat.phase === "jeu" && surAdelson(e.clientX, e.clientY)) { e.preventDefault(); secouer(); return; }
      const a = etat.phase === "libre" ? cibleSous(e.clientX, e.clientY) : null;
      if (a) { e.preventDefault(); agir(a); return; }
    }
    if (!corps.contains("tactile-actif")) return;
    const z = ecran.getBoundingClientRect();
    if (joy.id === null && e.clientX < z.left + z.width * 0.5 && e.clientY > z.top + z.height * 0.45) {
      joy.id = e.pointerId;
      majManette(e.clientX, e.clientY);
      e.preventDefault();
    }
  }, { passive: false });
  addEventListener("pointermove", (e) => {
    if (etat.plan === "ferroscan") { ferroMouvement(e); return; }
    if (e.pointerId === joy.id) majManette(e.clientX, e.clientY);
  });
  addEventListener("pointerup", (e) => {
    if (etat.plan === "ferroscan") { ferroFin(e); return; }
    if (e.pointerId === joy.id) relacherManette();
  });
  addEventListener("pointercancel", (e) => {
    if (etat.plan === "ferroscan") { ferroFin(e, true); return; }
    if (e.pointerId === joy.id) relacherManette();
  });
  addEventListener("contextmenu", (e) => e.preventDefault());
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); chanter(); });
  ui.rejouer.addEventListener("click", () => {
    const p = new URLSearchParams();
    if (VITE !== 1) p.set("vite", VITE);
    if (params.has("ca")) p.set("ca", DEPART_CA);
    if (params.has("amb")) p.set("amb", DEPART_AMB);
    location.search = p.toString();
  });

  let pilote = null;                   // tests : fonction () => [vx, vy] qui remplace les commandes
  function direction() {
    if (pilote) return pilote();
    let vx = 0, vy = 0;
    const appuye = (k) => CODES[k].some((c) => touches.has(c));
    if (appuye("gauche")) vx -= 1;
    if (appuye("droite")) vx += 1;
    if (appuye("haut")) vy -= 1;
    if (appuye("bas")) vy += 1;
    if (vx || vy) { const m = Math.hypot(vx, vy); return [vx / m, vy / m]; }
    const m = Math.hypot(joy.x, joy.y);
    if (m < ZONE_MORTE) return [0, 0];
    const k = Math.min(1, (m - ZONE_MORTE) / (0.85 - ZONE_MORTE)) / m;
    return [joy.x * k, joy.y * k];
  }

  // ---------------- bulles (plusieurs personnages à la fois) ----------------
  let minuterieBulle = 0;
  function info(texte) {                // message d'interface (« Trop loin »)
    ui.bulle.textContent = texte;
    ui.bulle.classList.add("visible");
    clearTimeout(minuterieBulle);
    minuterieBulle = setTimeout(() => ui.bulle.classList.remove("visible"), 1300);
  }
  const parleurs = new Set();
  function dire(qui, texte, duree, classe) {
    if (!qui.elBulle) {
      qui.elBulle = document.createElement("div");
      ui.bulles.appendChild(qui.elBulle);
    }
    qui.elBulle.className = "bulle-perso" + (classe ? " " + classe : "");
    qui.elBulle.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    qui.finBulle = temps + d;
    parleurs.add(qui);
    return attendre(d);
  }
  function majBulles() {
    const k = echelle / dpr;
    for (const q of parleurs) {
      const ex = (q.x - cam.x) * k, ey = (q.y - cam.y) * k;                // pieds à l'écran
      const vu = ex > -12 && ex < largeur + 12 && ey > 0 && ey < hauteur + 40;
      const present = !q.etat || q.etat !== "parti";
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg && etat.plan === "carte";
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const cx = (q.x - cam.x) * k, w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, cx));
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${(q.y - q.haut - cam.y) * k}px`;
      q.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + cx - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((p) => { p.finBulle = 0; });

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  const PRENOM = (id) => window.PERSOS[id - 1].prenom;
  let dlg = null;                        // { repliques, i, n, pnj, fin }
  function ouvrirDialogue(repliques, pnj) {
    return new Promise((fin) => {
      dlg = { repliques, i: 0, n: 0, pnj, fin };
      relacherManette();
      touches.clear();
      corps.add("dialogue-actif");
      afficherReplique();
    });
  }
  function fermerDialogue() {
    const f = dlg.fin;
    dlg = null;
    corps.remove("dialogue-actif");
    f();
  }
  function dlgSuivant(clavier) {
    const r = dlg.repliques[dlg.i];
    if (dlg.n < r.texte.length) { dlg.n = r.texte.length; majTexte(); return; }
    if (dlg.i < dlg.repliques.length - 1) { dlg.i++; dlg.n = 0; afficherReplique(); }
    else if (clavier) fermerDialogue();
  }
  function dlgPrecedent() {
    if (dlg.i === 0) return;
    dlg.i--;
    dlg.n = dlg.repliques[dlg.i].texte.length;
    afficherReplique();
  }
  function portraitStyle(el, id, expr, k) {
    const im = portraits[id];
    el.style.backgroundImage = `url(${im.src})`;
    el.style.backgroundSize = `${im.naturalWidth * k}px ${81 * k}px`;
    el.style.backgroundPosition = `${-Math.max(0, EXPR.indexOf(expr)) * 64 * k}px 0`;
    el.style.width = `${64 * k}px`;
    el.style.height = `${81 * k}px`;
  }
  function afficherReplique() {
    const r = dlg.repliques[dlg.i], dernier = dlg.i === dlg.repliques.length - 1;
    const kv = vueChantier ? 2 : echelle / dpr;
    const k = Math.max(1, Math.min(Math.round(2 * kv), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
    ui.dlgG.classList.toggle("vide", !dlg.pnj);
    if (dlg.pnj) portraitStyle(ui.dlgG, dlg.pnj, exprDe("pnj"), k);
    portraitStyle(ui.dlgD, ALEXANDRE, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : ALEXANDRE);
    ui.dlgNom.classList.toggle("droite", r.qui === "joueur");
    ui.dlgNum.textContent = `${dlg.i + 1} / ${dlg.repliques.length}`;
    ui.dlgPrec.disabled = dlg.i === 0;
    ui.dlgSuiv.disabled = dernier;
    ui.dlgFin.disabled = !dernier;
    ui.dlgTexte.textContent = r.texte;
    // réplique longue : police réduite jusqu'à ce qu'elle tienne dans le bandeau (comme intro.js)
    ui.dlgTexte.style.fontSize = ui.dlgTexte.style.lineHeight = "";
    const base = parseFloat(getComputedStyle(ui.dlgTexte).fontSize);
    for (let t = base; t > 11 && ui.dlgTexte.scrollHeight > ui.dlgTexte.clientHeight; t -= 0.5) {
      ui.dlgTexte.style.fontSize = t + "px";
      ui.dlgTexte.style.lineHeight = (t * 1.32).toFixed(1) + "px";
    }
    ui.dlgTexte.style.height = "auto";
    const lignes = Math.max(1, Math.round(ui.dlgTexte.offsetHeight / parseFloat(getComputedStyle(ui.dlgTexte).lineHeight)));
    ui.dlgTexte.style.height = "";
    dlg.vitesse = r.texte.length / (lignes * DUREE_LIGNE);
    majTexte();
  }
  function majTexte() {
    const r = dlg.repliques[dlg.i];
    ui.dlgTexte.textContent = r.texte.slice(0, Math.floor(dlg.n));
    ui.dlgTexte.classList.toggle("ecrit", dlg.n < r.texte.length);
  }
  ui.dlgSuiv.addEventListener("click", () => dlg && dlgSuivant(false));
  ui.dlgPrec.addEventListener("click", () => dlg && dlgPrecedent());
  ui.dlgFin.addEventListener("click", () => dlg && fermerDialogue());
  ui.dlgTexte.addEventListener("click", () => dlg && dlgSuivant(false));

  // ---------------- chemins (grille de collision, cases de 8 px, 8 voisins, lissés à vue) ----------------
  function chemin(c, de, vers) {
    const k = 8, W = Math.ceil(c.d.largeur / k), H = Math.ceil(c.d.hauteur / k);
    const id = (x, y) => Math.round(y / k) * W + Math.round(x / k);
    const libreCase = (i) => !bloqueCarte(c, (i % W) * k, Math.floor(i / W) * k);
    const a = id(...de), b = id(...vers);
    const prec = new Int32Array(W * H).fill(-1);
    prec[a] = a;
    const file = [a];
    for (let n = 0; n < file.length && prec[b] < 0; n++) {
      const i = file[n], x = i % W, y = Math.floor(i / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const j = (y + dy) * W + x + dx;
        if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H || prec[j] >= 0) continue;
        if (!libreCase(j) && j !== b) continue;
        if (dx && dy && (!libreCase(y * W + x + dx) || !libreCase((y + dy) * W + x))) continue;
        prec[j] = i; file.push(j);
      }
    }
    if (prec[b] < 0) return null;                 // inaccessible
    const pts = [];
    for (let i = b; i !== a; i = prec[i]) pts.push([(i % W) * k, Math.floor(i / W) * k]);
    pts.reverse();
    if (!pts.length) return [vers];
    pts[pts.length - 1] = vers;
    const vue = (p, q) => {
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
      for (let t = 1; t < n; t++)
        if (bloqueCarte(c, p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n)) return false;
      return true;
    };
    const lisse = [];
    let cur = de;
    for (let i = 0; i < pts.length;) {
      let j = pts.length - 1;
      while (j > i && !vue(cur, pts[j])) j--;
      lisse.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    return lisse;
  }
  // avance une entité le long de son chemin ; renvoie vrai à l'arrivée
  function suivre(e, dt, v) {
    let reste = v * dt;
    while (reste > 0 && e.chemin.length) {
      const [cx, cy] = e.chemin[0], dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy);
      if (d > 0.01) e.dir = versDir(dx, dy);
      if (d <= reste) { e.x = cx; e.y = cy; reste -= d; e.chemin.shift(); }
      else { e.x += dx / d * reste; e.y += dy / d * reste; reste = 0; }
    }
    e.bouge = e.chemin.length > 0;
    if (e.bouge) e.anim += dt * (v / VITESSE) * 7.5;
    else e.anim = 0;
    return !e.chemin.length;
  }
  function aller(e, vers, niveau) {
    const c = cartes[niveau || e.niveau];
    const de = libre(c, Math.round(e.x), Math.round(e.y));
    e.chemin = chemin(c, de, vers) || [vers];
  }

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: num === ADELSON ? 58 : PIED_Y, poste: { niveau: n, x, y, dir },
        chemin: [], anim: 0, bouge: false, etat: "poste", alpha: 1, bulleRecente: -1, dodo: num === ADELSON };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  function parlerA(c) {
    if (c.etat === "parti" || c.etat === "marche") return;
    if (c.num === ADELSON) { parlerAdelson(c); return; }
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (PROJETEURS.includes(c.num) && etat.refus.has(c.num)) { dire(c, T.projeteurs[c.num][1]); return; }
    if (PROJETEURS.includes(c.num) && etat.etape === "projeteur") { bulleProjeteur(c); return; }
    if (c.num === CHRISTINA) { parlerChristina(c); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
  }
  function parlerAdelson(a) {
    if (etat.etape === "projeteur") {
      if (etat.refus.size < PROJETEURS.length) { dire(a, T.adelson_dort, 1.4); return; }
      sceneReveil();
      return;
    }
    if (a.etat === "dodo-chemin") reveillerEnChemin(a);
  }
  function parlerChristina(c) {
    if (etat.etape === "prep" && !etat.items.cles) {
      etat.items.cles = true;
      (async () => { await dire(joueur, T.cles_demande, 2.2); dire(c, T.cles_christina); })();
      return;
    }
    if (etat.etape === "retour" && !etat.depots.cles) {
      etat.depots.cles = true;
      (async () => { await dire(c, T.depot_cles, 1.8); dire(joueur, T.depot_cles_alexandre, 1.4); })();
      return;
    }
    dire(c, T.christina);
  }
  // bulle automatique d'un projeteur : question d'Alexandre, réponse 1 s après
  async function bulleProjeteur(c) {
    const [q, r] = T.projeteurs[c.num];
    etat.arme[c.num] = false;
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    dire(joueur, q, 2);
    await attendre(1);
    await dire(c, r);
    c.dir = c.poste.dir;
    etat.refus.add(c.num);
  }
  // bulles automatiques à moins de 3 m (réarmées à 4 m)
  function verifierProjeteurs() {
    if (etat.phase !== "libre" || dlg) return;
    for (const c of collegues) {
      if (c.niveau !== niv.cle || !(PROJETEURS.includes(c.num) || c.num === ADELSON)) continue;
      const d = distance(c.x, c.y);
      if (d > REARME_BULLE) etat.arme[c.num] = true;
      if (d > RAYON_BULLE || etat.arme[c.num] === false) continue;
      if (c.num === ADELSON) {
        if (etat.etape !== "projeteur") continue;
        etat.arme[c.num] = false;
        if (etat.refus.size < PROJETEURS.length || etat.adelsonVu) dire(c, T.adelson_dort, 1.6);
        else { etat.adelsonVu = true; dire(joueur, T.adelson_cible, 2.6); }
      } else if (etat.etape === "projeteur") bulleProjeteur(c);
      else etat.arme[c.num] = false;
    }
  }

  // ---------------- Adelson qui suit (bureau, chemin de la grille) ----------------
  const adelson = () => perso(ADELSON);
  function suivreAlexandre(a, dt) {
    if (a.etat !== "suit") return;
    if (a.niveau !== niv.cle) { a.chemin = []; return; }
    const d = Math.hypot(a.x - joueur.x, a.y - joueur.y);
    if (temps >= (a.recalcul || 0)) {
      a.recalcul = temps + 0.35;
      if (d > SUIVI_LOIN) {
        const ang = Math.atan2(a.y - joueur.y, a.x - joueur.x);
        const [cx, cy] = libre(niv, Math.round(joueur.x + Math.cos(ang) * 40), Math.round(joueur.y + Math.sin(ang) * 40));
        aller(a, [cx, cy], niv.cle);
      } else if (d < SUIVI_PRES) a.chemin = [];
    }
    suivre(a, dt, VITESSE * (d > 3 * M ? 1.4 : 1.05));
    if (!a.bouge) a.dir = versDir(joueur.x - a.x, joueur.y - a.y);
    // bulles en chemin, et parfois il s'endort debout (pas sur le chantier)
    if (temps >= (a.prochaineBulle || 0)) {
      a.prochaineBulle = temps + entre(BULLE_CHEMIN);
      if (temps > 2) dire(a, hasard(T.adelson_chemin), 1.8);
    }
    const esc = niv.d.escalier;
    const loinEscalier = !esc || Math.hypot(a.x - esc.x, a.y - esc.y) > esc.r + 60;
    if (a.dodoChemin && temps >= a.dodoChemin && loinEscalier && niv.cle !== "chantier") {
      a.etat = "dodo-chemin"; a.dodo = true; a.chemin = []; a.bouge = false; a.anim = 0;
      dire(a, T.adelson_endormi_chemin, 2);
    }
  }
  function reveillerEnChemin(a) {
    a.etat = "suit"; a.dodo = false;
    a.dodoChemin = temps + entre(DODO_CHEMIN);
    a.secousse = temps + 0.5;
    dire(a, hasard(T.secoue), 2);
  }
  function commencerSuivi(a) {
    a.etat = "suit"; a.dodo = false;
    a.dodoChemin = temps + entre(DODO_CHEMIN);
    a.prochaineBulle = temps + entre(BULLE_CHEMIN);
  }

  // ---------------- mini-jeu 1 : mètre laser ----------------
  const mesures = (PTS.mesures || []).map((m, i) => ({ ...m, i, fait: false }));
  const pigeons = (PTS.pigeons || []).map((p) => ({ ...p, x0: p.x, y0: p.y, etat: "pose", t: 0, alpha: 1 }));
  const mj = { t: 0, actif: false, fini: false, n: 0, rates: 0, tir: null, prochainTir: 0,
    chant: 0, recharge: 0, chants: 0, eveille: true, prochainDodo: 0, baille: false };
  function chanter() {
    if (etat.phase !== "jeu" || dlg || !mj.actif || mj.recharge > 0) return;
    mj.recharge = CHANT_RECHARGE;
    mj.chant = CHANT_DUREE;
    mj.chants++;
    ui.pouvoir.classList.add("actif");
    modifier({ amb: -CHANT_AMB });
    const a = adelson();
    if (!mj.eveille) { mj.eveille = true; a.dodo = false; a.secousse = temps + 0.4; }
    mj.baille = false;
    const t0 = temps;
    T.chant.forEach((p, i) => attendre(i * CHANT_PHRASE).then(() => {
      if (mj.chant > 0 && temps - t0 < CHANT_DUREE + 0.1) dire(joueur, p, CHANT_PHRASE - 0.1, "chant");
    }));
    attendre(3.2).then(() => { if (mj.chant > 0) dire(a, T.chant_adelson, 3.4); });
  }
  function secouer() {
    const a = adelson();
    if (!mj.actif || mj.eveille) return;
    mj.eveille = true;
    mj.baille = false;
    mj.prochainDodo = temps + entre(EVEIL);
    a.dodo = false;
    a.secousse = temps + 0.5;
    dire(a, hasard(T.secoue), 1.8);
  }
  function surAdelson(clientX, clientY) {
    const a = adelson();
    if (!a || a.niveau !== niv.cle) return false;
    const [wx, wy] = versCarte(clientX, clientY);
    return Math.abs(wx - a.x) <= 16 && wy >= a.y - 62 && wy <= a.y + 4;
  }
  function mesurer(m) {
    if (!mj.actif || temps < mj.prochainTir || m.fait) return;
    m.fait = true;
    mj.prochainTir = temps + POSE_TIR;
    joueur.pose = temps + POSE_TIR;
    joueur.poseDir = m.dir;
    joueur.dir = m.dir;
    const [hx, hy] = window.PERSOS[ALEXANDRE - 1].mains[m.dir][1];
    const x0 = Math.round(joueur.x) - PIED_X + hx, y0 = Math.round(joueur.y) - PIED_Y + hy;
    const vertical = m.dir === "haut" || m.dir === "bas";
    SONS.jouer("laser");
    mj.tir = { fin: temps + DUREE_LASER, x0, y0, x1: vertical ? x0 : m.x1, y1: vertical ? m.vy : y0, m: m.m };
    const a = adelson();
    if (mj.eveille) {
      mj.n++;
      modifier({ ca: GAIN_COTE });
      dire(a, T.note(virgule(m.m)), 1.6);
      ui.compteur.querySelector("b").textContent = mj.n;
      ui.compteur.classList.add("plus");
      setTimeout(() => ui.compteur.classList.remove("plus"), 400 / VITE);
    } else {
      mj.rates++;
      modifier({ ca: -PERTE_DODO });
      (async () => { await dire(joueur, T.tir_dort, 1.8); if (!mj.eveille) dire(a, T.tir_dort_adelson, 1.2); })();
    }
  }
  function majJeu(dt) {
    const a = adelson();
    if (mj.actif) {
      mj.t += dt;
      const reste = Math.max(0, DUREE_JEU - mj.t);
      ui.chrono.textContent = `0:${num2(Math.ceil(reste))}`;
      ui.chrono.classList.toggle("urgent", reste <= 10);
      // Adelson : s'endort régulièrement (jamais pendant le chant), bâille 1 s avant
      if (mj.chant > 0) mj.prochainDodo = Math.max(mj.prochainDodo, temps + 2);
      else if (mj.eveille) {
        if (!mj.baille && temps >= mj.prochainDodo - BAILLE) { mj.baille = true; dire(a, T.baille, 1.2); }
        if (temps >= mj.prochainDodo) { mj.eveille = false; a.dodo = true; }
      }
      if (mj.t >= DUREE_JEU) finJeu();
    }
    if (mj.recharge > 0) mj.recharge = Math.max(0, mj.recharge - dt);
    if (mj.chant > 0) {
      mj.chant = Math.max(0, mj.chant - dt);
      if (temps >= (majJeu.note || 0)) {                 // notes de musique autour d'Alexandre
        majJeu.note = temps + 0.22;
        notes.push({ x: joueur.x + (Math.random() - 0.5) * 26, y: joueur.y - 46 - Math.random() * 12, t: 0,
          vie: 1.3, e: Math.random() < 0.5 ? "♪" : "♫", ph: Math.random() * 6 });
      }
      if (!mj.chant) ui.pouvoir.classList.remove("actif");
    }
    ui.pouvoir.classList.toggle("recharge", mj.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - mj.recharge / CHANT_RECHARGE) * 360)}deg`);
  }
  function finJeu() {
    mj.actif = false;
    mj.fini = true;
    mj.chant = 0;
    ui.pouvoir.classList.remove("actif");
    ui.chrono.classList.remove("urgent");
    sceneApresMesures();
  }
  function majPigeons(dt) {
    if (niv.cle !== "chantier") return;
    for (const p of pigeons) {
      p.t += dt;
      if (p.etat === "pose" && Math.hypot(joueur.x - p.x, joueur.y - p.y) < PIGEON_FUITE) {
        const s = joueur.x < p.x ? 1 : -1;
        Object.assign(p, { etat: "vol", t: 0, vx: s * 120, vy: -90, regard: s });
      } else if (p.etat === "vol") {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.alpha = Math.max(0, 1 - p.t / 1.6);
        if (p.t > 1.6) Object.assign(p, { etat: "parti", t: 0, retour: entre(PIGEON_RETOUR) });
      } else if (p.etat === "parti" && p.t >= p.retour) {
        Object.assign(p, { etat: "retour", t: 0, x: p.x0 - p.regard * 130, y: p.y0 - 110, alpha: 0 });
      } else if (p.etat === "retour") {
        const k = Math.min(1, p.t / 1.4);
        p.x = p.x0 - p.regard * 130 * (1 - k); p.y = p.y0 - 110 * (1 - k);
        p.alpha = Math.min(1, k * 2);
        if (k >= 1 && Math.hypot(joueur.x - p.x0, joueur.y - p.y0) >= PIGEON_FUITE) Object.assign(p, { etat: "pose", t: 0 });
        else if (k >= 1) Object.assign(p, { etat: "vol", t: 0, vx: -p.regard * 120, vy: -90 });
      }
    }
  }

  // ---------------- mini-jeu 2 : Ferroscan (gros plan) ----------------
  const fs = { ligne: 0, scores: [], traces: [], trace: null, id: null, px: 0, py: 0, verdict: "", finVerdict: 0, fini: false };
  // géométrie de la grille en px d'écran (canevas)
  function grilleFerro() {
    const W = ecran.width, H = ecran.height;
    const G = Math.round(Math.min(W * 0.74, H * 0.46));
    return { G, c: G / 4, l: Math.round((W - G) / 2), t: Math.round(H * 0.46 - G / 2) };
  }
  // ligne cible k (0 à 7) : 0-3 horizontales, 4-7 verticales
  function cible(k) {
    const g = grilleFerro(), h = k < 4, i = k % 4;
    return { h, pos: (h ? g.t : g.l) + (i + 0.5) * g.c, a: h ? g.l : g.t, b: (h ? g.l : g.t) + g.G, g };
  }
  const ptEcran = (e) => {
    const z = ecran.getBoundingClientRect();
    return [(e.clientX - z.left) * ecran.width / z.width, (e.clientY - z.top) * ecran.height / z.height];
  };
  function ferroDebut(e) {
    if (dlg || fs.fini || etat.phase !== "ferroscan" || fs.id !== null) return;
    e.preventDefault();
    fs.id = e.pointerId;
    const [x, y] = ptEcran(e);
    fs.px = x; fs.py = y;
    fs.trace = [[x, y, temps]];
  }
  function ferroMouvement(e) {
    if (e.pointerId !== fs.id || !fs.trace) {
      if (fs.id === null && e.pointerType === "mouse" && etat.phase === "ferroscan") { [fs.px, fs.py] = ptEcran(e); fs.survol = true; }
      return;
    }
    const [x, y] = ptEcran(e);
    // bip quand le scanner passe sur une armature (lignes rouges du gabarit, perpendiculaires à la passe)
    const L = cible(fs.ligne), [px, py] = fs.trace[fs.trace.length - 1];
    const avant = L.h ? px : py, apres = L.h ? x : y, trav = L.h ? y : x;
    if (Math.abs(trav - L.pos) < L.g.c * 0.6)
      for (let i = 0; i <= 4; i++) {
        const b = L.a + i * L.g.c;
        if ((avant - b) * (apres - b) < 0) { SONS.jouer("ferro_bip", { volume: 0.7 }); break; }
      }
    fs.px = x; fs.py = y;
    fs.trace.push([x, y, temps]);
  }
  function ferroFin(e, annule) {
    if (e.pointerId !== fs.id) return;
    fs.id = null;
    const tr = fs.trace;
    fs.trace = null;
    if (annule || !tr || etat.phase !== "ferroscan") return;
    evaluerPasse(tr);
  }
  // passe : écart moyen e (en cases) à la ligne cible et part f de la grille parcourue
  function evaluerPasse(tr) {
    const L = cible(fs.ligne), NB = 32, cases = new Array(NB).fill(false);
    let somme = 0, n = 0, prec = null, t0 = null, t1 = null;
    const caseDe = (le) => Math.min(NB - 1, Math.max(0, Math.floor((le - L.a) / (L.b - L.a) * NB)));
    for (const [x, y, t] of tr) {
      const le = L.h ? x : y, tr_ = L.h ? y : x;
      const dedans = le >= L.a && le <= L.b;
      if (dedans) { if (t0 === null) t0 = t; t1 = t; }
      // cases parcourues entre deux points (un geste rapide saute des cases)
      if (prec !== null && (dedans || (prec >= L.a && prec <= L.b))) {
        const [i, j] = [caseDe(prec), caseDe(le)].sort((u, v) => u - v);
        for (let q = i; q <= j; q++) cases[q] = true;
      }
      prec = le;
      if (!dedans) continue;
      cases[caseDe(le)] = true;
      somme += Math.abs(tr_ - L.pos); n++;
    }
    const f = cases.filter(Boolean).length / NB;
    if (f < COUVERTURE_MIN || !n) { verdict(T.incomplete); SONS.jouer("ferro_rate"); return; }
    const e = somme / n / L.g.c;
    const vite = t1 - t0 < DUREE_MIN_PASSE;     // temps du jeu (s)
    const p = vite ? 0 : f * Math.max(0, 1 - e / ECART_NUL);
    fs.scores.push(p);
    fs.traces.push({ pts: tr, h: L.h });
    verdict(vite ? T.trop_vite : T.verdicts.find(([s]) => p >= s)[1]);
    SONS.jouer(p >= 0.6 ? "ferro_ok" : p < 0.3 ? "ferro_rate" : "ferro_bip");
    fs.ligne++;
    ui.compteur.querySelector("b").textContent = `${Math.min(8, fs.ligne + 1)} / 8`;
    if (fs.ligne >= 8) finFerroscan();
  }
  function verdict(t) { fs.verdict = t; fs.finVerdict = temps + 1.4; }
  const scoreFerro = () => Math.round(10 * fs.scores.reduce((s, p) => s + p, 0) / 8);

  // béton du voile en gros plan (bruit, généré une fois)
  const BETON = (() => {
    const c = document.createElement("canvas");
    c.width = 90; c.height = 160;
    const g = c.getContext("2d");
    let s = 7;
    const alea = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const v = 168 + Math.round((alea() - 0.5) * 14 + Math.sin(x / 9 + y / 23) * 4);
      g.fillStyle = `rgb(${v},${v - 2},${v - 7})`;
      g.fillRect(x, y, 1, 1);
    }
    for (let k = 0; k < 40; k++) {                    // bullage
      g.fillStyle = "rgba(90,88,84,.55)";
      g.fillRect(Math.floor(alea() * c.width), Math.floor(alea() * c.height), 1, 1);
    }
    g.fillStyle = "rgba(120,118,112,.7)";             // trous de banche et reprise
    g.fillRect(12, 20, 2, 2); g.fillRect(74, 20, 2, 2); g.fillRect(12, 136, 2, 2); g.fillRect(74, 136, 2, 2);
    g.fillRect(0, 118, c.width, 1);
    return c;
  })();
  function dessinerFerroscan() {
    const W = ecran.width, H = ecran.height;
    ctx.drawImage(BETON, 0, 0, W, H);
    const { G, c, l, t } = grilleFerro();
    const u = Math.max(1, Math.round(dpr));
    // gabarit papier blanc, cases 4 x 4, scotch aux coins
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(l + 4 * u, t + 5 * u, G, G);
    ctx.fillStyle = "#fbfbf8"; ctx.fillRect(l, t, G, G);
    ctx.fillStyle = "#c8443c";
    for (let i = 0; i <= 4; i++) {
      ctx.fillRect(l + Math.round(i * c) - u, t, 2 * u, G);
      ctx.fillRect(l, t + Math.round(i * c) - u, G, 2 * u);
    }
    ctx.fillStyle = "rgba(230, 214, 150, .85)";
    for (const [x, y] of [[l, t], [l + G, t], [l, t + G], [l + G, t + G]]) ctx.fillRect(x - 9 * u, y - 5 * u, 18 * u, 10 * u);
    // passes déjà faites : trace du scanner
    ctx.lineJoin = ctx.lineCap = "round";
    for (const p of fs.traces) {
      ctx.strokeStyle = "rgba(40, 90, 200, .55)"; ctx.lineWidth = 3 * u;
      ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    // ligne cible en pointillé, flèche au départ
    if (fs.ligne < 8) {
      const L = cible(fs.ligne), ext = c * 0.3;
      ctx.strokeStyle = "#ffcc22"; ctx.lineWidth = 3 * u;
      ctx.setLineDash([8 * u, 6 * u]);
      ctx.beginPath();
      if (L.h) { ctx.moveTo(L.a - ext, L.pos); ctx.lineTo(L.b + ext, L.pos); }
      else { ctx.moveTo(L.pos, L.a - ext); ctx.lineTo(L.pos, L.b + ext); }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffcc22";
      const s = 9 * u;
      ctx.beginPath();
      if (L.h) { ctx.moveTo(L.a - ext - s, L.pos - s); ctx.lineTo(L.a - ext, L.pos); ctx.lineTo(L.a - ext - s, L.pos + s); }
      else { ctx.moveTo(L.pos - s, L.a - ext - s); ctx.lineTo(L.pos, L.a - ext); ctx.lineTo(L.pos + s, L.a - ext - s); }
      ctx.fill();
    }
    // trace en cours
    if (fs.trace && fs.trace.length > 1) {
      ctx.strokeStyle = "rgba(220, 30, 40, .8)"; ctx.lineWidth = 3 * u;
      ctx.beginPath(); fs.trace.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    // le Ferroscan : sous le doigt, sinon au départ de la ligne ; tourné de 90° pour les passes verticales
    let fx = fs.px, fy = fs.py;
    if (!fs.trace && !fs.survol && fs.ligne < 8) { const L = cible(fs.ligne); fx = L.h ? L.a - c * 0.3 : L.pos; fy = L.h ? L.pos : L.a - c * 0.3; }
    const vertical = fs.ligne < 8 ? !cible(fs.ligne).h : true;
    const k = (1.45 * c) / 46;
    const dx = (vertical ? 23 : 16) * k + 4 * u, dy = (vertical ? 16 : 23) * k + 4 * u;   // tout entier à l'écran
    fx = Math.min(W - dx, Math.max(dx, fx)); fy = Math.min(H - dy, Math.max(dy, fy));
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.globalAlpha = 0.35; ctx.fillStyle = "#000";
    ctx.fillRect(-16 * k + 4 * u, -23 * k + 6 * u, 32 * k, 46 * k);
    ctx.globalAlpha = 1;
    ctx.drawImage(IM_FERRO, -16 * k, -23 * k, 32 * k, 46 * k);
    ctx.restore();
    // verdict de la dernière passe
    if (fs.verdict && temps < fs.finVerdict) {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `700 ${Math.round(24 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.lineWidth = 5 * dpr; ctx.strokeStyle = "#1f2030"; ctx.fillStyle = "#ffd34d";
      ctx.strokeText(fs.verdict, W / 2, t + G + 52 * dpr);
      ctx.fillText(fs.verdict, W / 2, t + G + 52 * dpr);
    }
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (dlg) return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (etat.phase === "jeu" && niv.cle === "chantier" && mj.actif) {
      // tous les points de mesure restants restent visibles ; seul celui à portée se déclenche
      for (const m of mesures)
        if (!m.fait) disque("mesure" + m.i, "Mesurer", { x: m.x, y: m.y - 30, sol: m.y, portee: PORTEE_MESURE + 4 }, () => mesurer(m));
      return l;
    }
    if (etat.phase !== "libre") return l;
    const e = etat.etape;
    if (e === "prep") {
      if (niv.cle === "etage" && !etat.items.mallette) disque("mallette", "Mallette du Ferroscan", MALLETTE, prendreMallette);
      if (niv.cle === "rdc" && !etat.items.sac) disque("meuble", "Meuble de l'entrée", MEUBLE, prendreSac);
      if (niv.cle === "rdc" && !etat.items.plan) disque("plan", "Plan du stationnement", PLAN, lirePlan);
    }
    if (e === "grille" && niv.cle === "chantier") {
      const f = PTS.ferroscan;
      disque("grille", "Grille du Ferroscan", { x: f.gx, y: f.gy, sol: f.y, portee: 56 }, sceneFerroscan);
    }
    if (e === "retour") {
      if (niv.cle === "etage" && !etat.depots.mallette) disque("mallette", "Poser le Ferroscan", MALLETTE, poserMallette);
      if (niv.cle === "rdc" && !etat.depots.sac) disque("meuble", "Meuble de l'entrée", MEUBLE, deposerSac);
      if (niv.cle === "rdc" && !etat.depots.plan) disque("plan", "Plan du stationnement", PLAN, noterPlan);
      if (niv.cle === "etage" && etat.bureauArme) disque("bureau", "Bureau d'Alexandre", BUREAU_ALEX, sAsseoir);
    }
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
    return collegues.filter((c) => c.niveau === niv.cle && c.etat !== "parti" && c.etat !== "marche")
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  function cibleSous(clientX, clientY) {
    const [wx, wy] = versCarte(clientX, clientY);
    return personnes().find((a) => Math.abs(wx - a[7].x) <= 14 && wy >= a[7].y - 60 && wy <= a[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    const sur = (etat.phase === "libre" && cibleSous(e.clientX, e.clientY)) || (etat.phase === "jeu" && surAdelson(e.clientX, e.clientY));
    ecran.style.cursor = !surCommande(e.clientX, e.clientY) && sur ? "pointer" : "";
  });
  const portee = (a) => a[8] || (a[6] ? PORTEE_PERSO : PORTEE);
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > portee(a)) { info(T.trop_loin); return; }
    if (etat.phase === "libre") joueur.dir = versDir(x - joueur.x, sol - joueur.y);
    effet();
  }
  function agirProche() {
    let mieux = null;
    for (const a of [...actions(), ...personnes()]) if (!mieux || distance(a[2], a[4]) < distance(mieux[2], mieux[4])) mieux = a;
    if (mieux) agir(mieux);
  }
  const boutons = new Map();
  function majBoutons() {
    const k = echelle / dpr, vus = new Set();
    for (const a of actions()) {
      const [cle, libelle, x, y, sol] = a;
      let b = boutons.get(cle);
      if (!b) {
        b = document.createElement("button");
        b.className = "action";
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); agir(b.action); });
        ui.jeu.insertBefore(b, ui.jauges);
        boutons.set(cle, b);
      }
      b.action = a;
      b.setAttribute("aria-label", libelle);
      b.style.setProperty("--d", `${Math.round(DISQUE * Math.max(k, 1.4))}px`);
      b.style.left = `${(x - cam.x) * k}px`;
      b.style.top = `${(y - cam.y) * k}px`;
      const z = ui.jeu.getBoundingClientRect();
      b.hidden = surCommande(z.left + (x - cam.x) * k, z.top + (y - cam.y) * k);   // sous une commande
      b.classList.toggle("proche", distance(x, sol) <= portee(a));
      vus.add(cle);
    }
    for (const [cle, b] of boutons) if (!vus.has(cle)) { b.remove(); boutons.delete(cle); }
  }

  // ---------------- préparatifs et dépôts ----------------
  function prendreMallette() { etat.items.mallette = true; joueur.mallette = true; dire(joueur, T.mallette, 2.4); }
  function prendreSac() { etat.items.sac = true; dire(joueur, T.sac, 3); }
  function lirePlan() { etat.items.plan = true; dire(joueur, T.plan, 3.6); }
  function poserMallette() { etat.depots.mallette = true; joueur.mallette = false; dire(joueur, T.depot_mallette, 2); }
  function deposerSac() { etat.depots.sac = true; dire(joueur, T.depot_sac, 2.6); }
  function noterPlan() { etat.depots.plan = true; dire(joueur, T.depot_plan, 3.6); }
  const ORDRE = ["cles", "sac", "plan", "mallette"];
  // porte d'entrée : CA -1 à chaque tentative incomplète (première bulle seulement), réarmée à 2 m
  function verifierPorte() {
    if (etat.etape !== "prep" || niv.cle !== "rdc" || etat.phase !== "libre") return;
    const d = distance(...PORTE);
    if (d > PORTE_REARME) etat.porteArmee = true;
    if (d > PORTE_PROCHE || !etat.porteArmee) return;
    etat.porteArmee = false;
    const manque = ORDRE.find((k) => !etat.items[k]);
    if (manque) { modifier({ ca: -1 }); dire(joueur, T.manque[manque], 2.4); return; }
    const a = adelson();
    if (a.etat !== "suit" || a.niveau !== "rdc" || Math.hypot(a.x - joueur.x, a.y - joueur.y) > 3 * M) {
      dire(joueur, T.sans_adelson, 2.6); return;
    }
    sceneDepart();
  }
  // s'asseoir à son bureau : CA -1 et une bulle s'il reste quelque chose à déposer
  function sAsseoir() {
    const manque = ORDRE.find((k) => !etat.depots[k]);
    if (manque) {
      etat.bureauArme = false;
      modifier({ ca: -1 });
      dire(joueur, T.oubli[manque], 2.4);
      quand(() => distance(BUREAU_ALEX.x, BUREAU_ALEX.sol) > 2 * M).then(() => { etat.bureauArme = true; });
      return;
    }
    sceneFinale();
  }

  // ---------------- niveaux et escalier ----------------
  let escalierArme = true, transition = false;
  function entrer(nom, x, y, dir) {
    niv = cartes[nom];
    joueur.x = x; joueur.y = y; joueur.dir = dir;
    joueur.niveau = nom;
  }
  function verifierEscalier() {
    const e = niv.d.escalier;
    if (!e || !niv.autre) return;
    const d = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (d > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || d > e.r * 0.45) return;
    escalierArme = false;
    transition = true;
    (async () => {
      await fondre(1, 0.24);
      const depuis = niv.cle, autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      const a = adelson();                // Adelson suit dans l'escalier (s'il est réveillé et sur le même niveau)
      if (a.etat === "suit" && a.niveau === depuis) {
        Object.assign(a, { niveau: niv.cle, x: autre.x + autre.r + 14, y: autre.y + 30, chemin: [] });
        [a.x, a.y] = libre(niv, Math.round(a.x), Math.round(a.y));
      }
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
    })();
  }

  // ---------------- particules : notes de musique ----------------
  function majParticules(dt) {
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      n.t += dt; n.y -= 22 * dt; n.x += Math.sin(n.t * 5 + n.ph) * 14 * dt;
      if (n.t > n.vie) notes.splice(i, 1);
    }
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majParticules(dt);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    // bureau de Guillaume : froid, flocons et masque blanc (comme aux niveaux 1, 2 et 5)
    if (froid.maj(dt, niv.cle === "etage" && froid.dans(joueur.x, joueur.y)) && etat.phase === "libre") dire(joueur, T.froid);
    if (etat.etape === "jeu") majJeu(dt);
    majPigeons(dt);
    const a = adelson();
    for (const c of collegues) {
      if (c === a && a.etat === "suit") continue;
      if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    }
    if (a && a.etat === "suit") suivreAlexandre(a, dt);

    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition && temps >= joueur.pose) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      joueur.bouge = m > 0;
      if (joueur.bouge) {
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = joueur.dir === "gauche" || joueur.dir === "droite";
        if (horiz || (!vert && actuelleH)) joueur.dir = vx < 0 ? "gauche" : "droite";
        else joueur.dir = vy < 0 ? "haut" : "bas";
        deplacer(joueur, vx * VITESSE * dt, vy * VITESSE * dt);
        joueur.anim += dt * 7.5 * Math.min(1, m + 0.25);
      } else joueur.anim = 0;
      if (niv.cle !== "chantier") verifierEscalier();
      verifierProjeteurs();
      verifierPorte();
    } else if (temps < joueur.pose) { joueur.bouge = false; joueur.anim = 0; }
    else if (!joueur.chemin || !joueur.chemin.length) { joueur.bouge = false; joueur.anim = 0; }
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carton") dessinerCarton();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "ferroscan") dessinerFerroscan();
    else if (etat.plan === "document") dessinerDocument();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ecranNoir.v > 0) { ctx.fillStyle = `rgba(0,0,0,${ecranNoir.v})`; ctx.fillRect(0, 0, ecran.width, ecran.height); }
  }

  function fondDecor() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#1f2030";
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8 * dpr) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * (1 - y / H)})`;
      ctx.fillRect(0, y, W, 4 * dpr);
    }
  }
  function dessinerHorloge() {
    const W = ecran.width, H = ecran.height;
    fondDecor();
    const k = Math.max(2, Math.floor(Math.min(W * 0.55, H * 0.4) / 48));
    const im = horloge(T.heure[0], T.heure[1], Math.floor(temps) % 60);
    const x = Math.round((W - 48 * k) / 2), y = Math.round(H * 0.46 - 24 * k);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(x + 26 * k, y + 27 * k, 23 * k, 23 * k, 0, 0, 7); ctx.fill();
    ctx.drawImage(im, x, y, 48 * k, 48 * k);
    // titre au-dessus de l'horloge (coupé en deux lignes si trop large)
    ctx.fillStyle = "#ffd34d";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const taille = Math.round(26 * dpr);
    ctx.font = `700 ${taille}px "Pixelify Sans", system-ui, sans-serif`;
    const [l1, l2] = T.titre.split(" : ");
    if (ctx.measureText(T.titre).width < W * 0.9) ctx.fillText(T.titre, W / 2, y - 30 * dpr);
    else {
      ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.fillStyle = "#f4ecd6";
      ctx.fillText(l1, W / 2, y - 62 * dpr);
      let t = taille;
      ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      while (t > 14 * dpr && ctx.measureText(l2).width > W * 0.92) {
        t -= dpr; ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      }
      ctx.fillStyle = "#ffd34d";
      ctx.fillText(l2, W / 2, y - 26 * dpr);
    }
    ctx.fillStyle = "#f4ecd6";
    ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(`${T.heure[0]}h${num2(T.heure[1])}`, W / 2, y + 48 * k + 22 * dpr);
  }
  // carton (deux lignes sur fond sombre)
  let carton = T.carton;
  function dessinerCarton() {
    const W = ecran.width, H = ecran.height;
    fondDecor();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ligne = (texte, taille, couleur, y) => {
      let t = Math.round(taille * dpr);
      ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      while (t > 12 * dpr && ctx.measureText(texte).width > W * 0.9) {
        t -= dpr; ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      }
      ctx.fillStyle = couleur;
      ctx.fillText(texte, W / 2, y);
    };
    ligne(carton[0], 26, "#ffd34d", H * 0.45);
    if (carton[1]) ligne(carton[1], 18, "#f4ecd6", H * 0.45 + 40 * dpr);
  }
  // chute finale : l'écran d'Alexandre, document vide, curseur qui clignote
  function dessinerDocument() {
    const W = ecran.width, H = ecran.height, u = dpr;
    ctx.fillStyle = "#2a2c36"; ctx.fillRect(0, 0, W, H);
    const l = Math.round(W * 0.05), t = Math.round(H * 0.12), w = W - 2 * l, h = Math.round(H * 0.6);
    ctx.fillStyle = "#14151a"; ctx.fillRect(l - 10 * u, t - 10 * u, w + 20 * u, h + 20 * u);      // cadre de l'écran
    ctx.fillStyle = "#2b579a"; ctx.fillRect(l, t, w, 26 * u);                                   // barre de titre
    ctx.fillStyle = "#f3f3f3"; ctx.fillRect(l, t + 26 * u, w, 40 * u);                         // ruban
    ctx.fillStyle = "#c8c8c8";
    for (let i = 0; i < 7; i++) ctx.fillRect(l + 10 * u + i * 34 * u, t + 34 * u, 24 * u, 24 * u);
    ctx.fillStyle = "#e6e6e6"; ctx.fillRect(l, t + 66 * u, w, h - 66 * u);                     // fond
    const pl = l + w * 0.12, pt = t + 80 * u;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(pl, pt, w * 0.76, h - 80 * u);                      // page
    if (Math.floor(temps * 1.8) % 2 === 0) { ctx.fillStyle = "#111"; ctx.fillRect(pl + 24 * u, pt + 26 * u, 2 * u, 16 * u); }
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${Math.round(12 * u)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(`${T.document} - Word`, l + w / 2, t + 13 * u);
    ctx.fillStyle = "#3a3d48"; ctx.fillRect(W / 2 - 30 * u, t + h + 10 * u, 60 * u, 30 * u);   // pied
  }

  // caméra centrée sur sa cible (glissement doux), bornée à la carte
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const tx = borne(e.x - vueW / 2, d.largeur, vueW), ty = borne(e.y - 28 - vueH / 2, d.hauteur, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    cam.x = Math.round(cam.fx * echelle) / echelle;
    cam.y = Math.round(cam.fy * echelle) / echelle;
  }

  // porte (fermée) du local rangement : la carte n'a pas de portes intérieures, celle-ci porte le plan
  function dessinerPorteLocal() {
    const { x0, x1, y0, y1 } = PORTE_LOCAL, w = x1 - x0 + 1;
    const r = (c, x, y, l, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, l, h); };
    r("#605a52", x0, y0, w, 1); r("#faf9f5", x0, y0 + 1, w, 1); r("#eceae4", x0, y0 + 2, w, 3); r("#605a52", x0, y0 + 5, w, 1);
    r("#d6d2ca", x0, y0 + 6, w, y1 - y0 - 5);                       // huisserie
    r("#6e5434", x0 + 2, y0 + 6, w - 4, y1 - y0 - 5);                 // vantail : contour
    for (let y = y0 + 7; y <= y1; y++) {                               // bois, plus sombre vers le bas
      const k = (y - y0 - 7) / (y1 - y0 - 7);
      r(`rgb(${Math.round(206 - 30 * k)},${Math.round(168 - 28 * k)},${Math.round(112 - 24 * k)})`, x0 + 3, y, w - 6, 1);
    }
    r("#4a4a52", x1 - 9, y0 + 14, 4, 1); r("#4a4a52", x1 - 9, y0 + 15, 1, 1);   // poignée
  }
  function fermerPorteLocal() {
    const c = cartes.rdc, d = c.d, k = d.case, { x0, x1, y0, y1 } = PORTE_LOCAL;
    for (let j = Math.floor(y0 / k); j <= Math.floor(y1 / k); j++)
      for (let i = Math.floor(x0 / k); i <= Math.floor(x1 / k); i++) c.grille[j * d.colonnes + i] = 1;
  }
  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    if (DEBUG) dessinerDebug();
    if (niv.cle === "rdc") { dessinerPorteLocal(); ctx.drawImage(IM_PLAN, PLAN.x - 4, PLAN.y - 4); }
    if (niv.cle === "rdc") {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
      ctx.fillStyle = "rgba(236, 214, 84, .78)";
      ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255, 246, 190, .7)";
      ctx.fillRect(193, 1930, 3, 1);
    }

    // entités triées par profondeur (pieds) ; après chacune, les calques d'objets devant elle
    const ents = [{ y: joueur.y, dessin: dessinerJoueur }];
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti") ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    if (niv.cle === "etage" && !joueur.mallette && !(etat.items.mallette && !etat.depots.mallette))
      ents.push({ y: MALLETTE.sol, dessin: dessinerMallette });
    if (niv.cle === "chantier")
      for (const p of pigeons) if (p.etat !== "parti") ents.push({ y: p.y0, dessin: () => dessinerPigeon(p) });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const r = e.dessin();
      if (!r) continue;
      const [px, py, w, h] = r;
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    // faisceau du mètre laser et cote
    if (mj.tir && temps < mj.tir.fin && niv.cle === "chantier") {
      const t = mj.tir;
      ctx.globalAlpha = 0.35; ctx.strokeStyle = "#ff3030"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(t.x0 + 0.5, t.y0 + 0.5); ctx.lineTo(t.x1 + 0.5, t.y1 + 0.5); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = "#ff2a2a"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(t.x0 + 0.5, t.y0 + 0.5); ctx.lineTo(t.x1 + 0.5, t.y1 + 0.5); ctx.stroke();
      ctx.fillStyle = "#ff5050"; ctx.fillRect(t.x1 - 1, t.y1 - 1, 3, 3);
      const mx = (t.x0 + t.x1) / 2, my = (t.y0 + t.y1) / 2;
      ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = "#3a0d0d"; ctx.fillStyle = "#ffffff";
      const txt = `${virgule(t.m)} m`;
      ctx.strokeText(txt, mx + (t.x0 === t.x1 ? 22 : 0), my - (t.x0 === t.x1 ? 0 : 8));
      ctx.fillText(txt, mx + (t.x0 === t.x1 ? 22 : 0), my - (t.x0 === t.x1 ? 0 : 8));
    }
    if (notes.length) {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "700 12px system-ui, sans-serif";
      for (const n of notes) {
        ctx.globalAlpha = Math.max(0, Math.min(1, (n.vie - n.t) / 0.4, n.t / 0.15));
        ctx.fillStyle = "#7a2fbf";
        ctx.fillText(n.e, n.x, n.y);
      }
      ctx.globalAlpha = 1;
    }
    if (niv.cle === "etage") froid.dessiner(ctx, cam.x, cam.y, vueW, vueH);   // bureau de Guillaume
    majBulles();
    majBoutons();
  }

  // Alexandre : marche, ou bras tendu (tir au mètre laser) ; mallette dans la main
  function dessinerJoueur() {
    const dx = froid.grelotte ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;     // grelotte chez Guillaume
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y;
    const pose = temps < joueur.pose;
    const dir = pose ? joueur.poseDir : joueur.dir;
    const col = pose ? 1 : joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
    const im = pose ? actionsIm[ALEXANDRE] : planches[ALEXANDRE];
    const mal = joueur.mallette && niv.cle !== "chantier";
    if (mal && dir === "haut") dessinerMalletteMain(x, y, dir);          // derrière lui
    ctx.drawImage(im, col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    if (mal && dir !== "haut") dessinerMalletteMain(x, y, dir);
    if (pose && niv.cle === "chantier") {                                  // mètre laser dans la main
      const [hx, hy] = window.PERSOS[ALEXANDRE - 1].mains[dir][1];
      ctx.fillStyle = "#2b2d33"; ctx.fillRect(x + hx - 2, y + hy - 2, 4, 4);
      ctx.fillStyle = "#e8c020"; ctx.fillRect(x + hx - 1, y + hy - 1, 2, 1);
    }
    return [x, y, SPR_W, SPR_H];
  }
  // mallette tenue à bout de bras (main à mi-course du geste « tendre le bras »)
  function dessinerMalletteMain(x, y, dir) {
    const [hx, hy] = window.PERSOS[ALEXANDRE - 1].mains[dir][0];
    ctx.drawImage(IM_MALLETTE, x + hx - 7, y + hy - 1);
  }
  function dessinerMallette() {
    ctx.drawImage(IM_MALLETTE, MALLETTE.x - 7, MALLETTE.sol - 10);
    return [MALLETTE.x - 7, MALLETTE.sol - 10, 14, 10];
  }
  function dessinerCollegue(c) {
    const dx = temps < (c.secousse || 0) ? (Math.floor(temps * 34) % 2 ? 2 : -2) : 0;
    const x = Math.round(c.x) - PIED_X + dx, y = Math.round(c.y) - PIED_Y;
    ctx.globalAlpha = c.alpha;
    if (c.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
    } else {
      const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
      if (c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y);
      ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      if (c.num === ADELSON && niv.cle === "chantier" && c.dir !== "haut") {     // papier et crayon
        const [hx, hy] = window.PERSOS[ADELSON - 1].mains[c.dir][0];
        ctx.drawImage(IM_PAPIER, x + hx - 2, y + hy - 4);
      }
    }
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerPigeon(p) {
    const vol = p.etat !== "pose", im = IM_PIGEON[vol && Math.floor(temps * 12) % 2 ? 1 : 0];
    ctx.globalAlpha = p.alpha;
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.save();
    ctx.translate(x, y);
    if (p.regard < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -6, -10);
    ctx.restore();
    ctx.globalAlpha = 1;
    return null;
  }

  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "rgba(0,255,0,.8)";
    if (niv.cle === "chantier") for (const m of mesures) { ctx.beginPath(); ctx.arc(m.x, m.y, PORTEE_MESURE, 0, 7); ctx.stroke(); }
    for (const o of niv.cle === "rdc" ? [MEUBLE, PLAN] : niv.cle === "etage" ? [MALLETTE, BUREAU_ALEX] : []) {
      ctx.beginPath(); ctx.arc(o.x, o.sol, o.portee, 0, 7); ctx.stroke();
    }
  }

  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE * PARTIE.pas();   // 0 en pause
    avant = t;
    dessinerCarte.dt = dt;
    maj(dt);
    dessiner();
    requestAnimationFrame(boucle);
  }

  // ---------------- déroulé ----------------
  async function sceneTitre() {
    etat.plan = "horloge";
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  async function sceneOuverture() {
    entrer("etage", ...POSTE_ALEX, "haut");
    etat.plan = "carte";
    cam.colle = true;
    phase("cine");
    await fondre(0, 1.2);
    modifier();                           // scores de départ, qui remontent et disparaissent
    await attendre(DUREE_JAUGES + 0.3);
    joueur.dir = "bas";
    await ouvrirDialogue(T.ouverture, null);
    etat.etape = "projeteur";
    etat.arme[HELENA] = false;            // Héléna est à 2 m : sa bulle vient quand Alexandre s'avance
    attendre(1.2).then(() => { etat.arme[HELENA] = true; });
    phase("libre");
  }

  async function sceneReveil() {
    if (etat.etape !== "projeteur" || dlg) return;
    phase("cine");
    const a = adelson();
    joueur.dir = versDir(a.x - joueur.x, a.y - joueur.y);
    a.secousse = temps + 0.5;
    await attendre(0.5);
    await ouvrirDialogue(T.reveil, ADELSON);
    a.dodo = false;
    a.dir = versDir(joueur.x - a.x, joueur.y - a.y);
    etat.etape = "prep";
    commencerSuivi(a);
    phase("libre");
  }

  // porte d'entrée : départ pour le chantier
  async function sceneDepart() {
    phase("cine");
    const a = adelson();
    joueur.dir = "bas";
    await dire(a, T.depart, 2.4);
    await fondre(1, 0.6);
    cacherBulles();
    carton = T.carton;
    etat.plan = "carton";
    await fondre(0, 0.5);
    await attendre(2.6);
    await fondre(1, 0.5);
    await demarrerChantier();
  }

  // arrivée sur chantier : tout le plateau visible, Adelson au centre
  function placerChantier() {
    const a = adelson();
    entrer("chantier", 320, 862, "haut");
    Object.assign(a, { niveau: "chantier", x: PTS.adelson.x, y: PTS.adelson.y, dir: "bas", etat: "chantier",
      chemin: [], dodo: false, bouge: false, anim: 0 });
    joueur.mallette = false;
    vueEntiere(true);
  }
  async function demarrerChantier() {
    etat.etape = "jeu";
    etat.plan = "carte";
    placerChantier();
    phase("cine");
    await fondre(0, 0.6);
    await ouvrirDialogue(T.arrivee, ADELSON);
    consigne(T.consigne_jeu);
    await attendre(2.8);
    consigne("");
    ui.chrono.textContent = `0:${num2(DUREE_JEU)}`;
    ui.chrono.classList.add("visible");
    ui.compteur.querySelector("span").textContent = "📏";
    ui.compteur.querySelector("b").textContent = mj.n;
    ui.compteur.classList.add("visible");
    SONS.musique("theme_minijeu");
    Object.assign(mj, { actif: true, t: 0, eveille: true, baille: false, prochainDodo: temps + entre(EVEIL) });
    phase("jeu");
  }

  async function sceneApresMesures() {
    phase("cine");
    SONS.musique("theme_jeu", { fondu: 2 });
    relacherManette();
    const a = adelson();
    a.dodo = false;
    consigne(T.temps_ecoule);
    await attendre(1.6);
    consigne("");
    ui.chrono.classList.remove("visible");
    ui.compteur.classList.remove("visible");
    await dire(a, T.bilan(mj.n), 2.6);
    await dire(joueur, T.bilan_alexandre, 2.2);
    await ouvrirDialogue(T.ferroscan, ADELSON);
    etat.etape = "grille";
    commencerSuivi(a);
    a.dodoChemin = 0;                     // sur le chantier, il suit sans s'endormir
    consigne(T.consigne_grille, 3.5);
    phase("libre");
  }

  async function sceneFerroscan() {
    if (etat.etape !== "grille") return;
    etat.etape = "ferroscan";
    phase("cine");
    const a = adelson();
    a.etat = "chantier"; a.chemin = []; a.bouge = false;
    joueur.dir = "haut";
    await fondre(1, 0.4);
    cacherBulles();
    etat.plan = "ferroscan";
    ui.compteur.querySelector("span").textContent = "▦";
    ui.compteur.querySelector("b").textContent = "1 / 8";
    ui.compteur.classList.add("visible");
    await fondre(0, 0.4);
    consigne(T.consigne_ferroscan);
    SONS.musique("theme_minijeu", { volume: 0.6 });
    phase("ferroscan");
    corps.add("ferroscan");
  }
  async function finFerroscan() {
    fs.fini = true;
    phase("cine");
    await attendre(1.5);
    consigne("");
    ui.compteur.classList.remove("visible");
    const n = scoreFerro();
    SONS.musique("theme_jeu", { fondu: 2 });
    modifier({ ca: n });
    await attendre(0.8);
    await ouvrirDialogue(T.fin_scan, ADELSON);
    corps.remove("ferroscan");
    await fondre(1, 0.6);
    carton = T.carton_retour;
    etat.plan = "carton";
    vueEntiere(false);
    await fondre(0, 0.5);
    await attendre(2.2);
    await fondre(1, 0.5);
    await sceneRetour();
  }

  // retour au bureau : Adelson part dormir, Alexandre doit tout ranger
  async function sceneRetour() {
    const a = adelson();
    etat.plan = "carte";
    etat.etape = "retour";
    entrer("rdc", ...RETOUR, "haut");
    joueur.mallette = true;
    Object.assign(a, { niveau: "rdc", etat: "marche", dodo: false, chemin: [], alpha: 1 });
    [a.x, a.y] = libre(cartes.rdc, RETOUR[0] + 30, RETOUR[1] - 6);
    a.dir = "haut";
    phase("cine");
    cam.colle = true;
    await fondre(0, 0.6);
    await dire(a, T.bonne_nuit, 1.6);
    const esc = cartes.rdc.d.escalier;
    aller(a, [esc.x, esc.y]);
    (async () => {
      await Promise.race([quand(() => !a.chemin.length), attendre(12)]);
      await animer(a, "alpha", 0, 0.3);
      Object.assign(a, { niveau: "etage", x: a.poste.x, y: a.poste.y, dir: a.poste.dir, etat: "poste",
        alpha: 1, bouge: false, anim: 0, dodo: true });
    })();
    await attendre(1.2);
    await dire(joueur, T.retour, 2.4);
    phase("libre");
  }

  async function sceneFinale() {
    if (etat.etape !== "retour") return;
    etat.etape = "fin";
    phase("cine");
    joueur.dir = "haut";
    await attendre(0.5);
    await fondre(1, 0.5);
    cacherBulles();
    etat.plan = "document";
    await fondre(0, 0.5);
    await attendre(2.2);
    await ouvrirDialogue(T.cafe, null);
    await attendre(0.6);
    await fondre(1, 1.6);
    await sceneFin();
  }

  async function sceneFin() {
    phase("fin");
    await attendre(0.6);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Cotes notées : ${mj.n}<br>Ferroscan : ${scoreFerro()} / 10<br>Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [ALEXANDRE, ...Object.keys(POSTES).map(Number)];
    const [marches, ports, ims, act, dodo, zz] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([ALEXANDRE, ADELSON].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue${num2(ALEXANDRE)}_action.png`),
      charger(`${SPRITES}collegue03_dodo.png`),
      charger(`${SPRITES}effet_zz.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [ALEXANDRE, ADELSON].forEach((n, i) => { portraits[n] = ports[i]; });
    actionsIm[ALEXANDRE] = act;
    imDodo = dodo; imZz = zz;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    fermerPorteLocal();
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    [POSTE_ALEX[0], POSTE_ALEX[1]] = libre(cartes.etage, ...POSTE_ALEX);
    window.__niveau = { etat, joueur, collegues, jauges, cam, mj, mesures, pigeons, fs, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, entrer, parlerA, modifier, chanter, secouer, mesurer, evaluerPasse, cible, chemin, cartes,
      actions, agirProche, sceneFerroscan, sAsseoir, set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["laser", "ferro_bip", "ferro_ok", "ferro_rate"]);
    if (DEPUIS !== "jeu") SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneOuverture(); return; }
    // départs de test, plus loin dans le niveau
    etat.plan = "carte";
    ecranNoir.v = 0;
    cam.colle = true;
    const a = adelson();
    if (DEPUIS === "jeu") { ecranNoir.v = 1; await demarrerChantier(); return; }
    if (DEPUIS === "grille" || DEPUIS === "ferroscan") {
      ecranNoir.v = 1;
      etat.plan = "carte";
      placerChantier();
      mj.fini = true;
      await fondre(0, 0.3);
      etat.etape = "grille";
      commencerSuivi(a); a.dodoChemin = 0;
      if (DEPUIS === "ferroscan") { [joueur.x, joueur.y] = libre(niv, PTS.ferroscan.x, PTS.ferroscan.y); await sceneFerroscan(); return; }
      phase("libre");
      return;
    }
    if (DEPUIS === "retour") { ecranNoir.v = 1; await sceneRetour(); return; }
    if (DEPUIS === "libre") {               // après l'ouverture : chercher un projeteur
      entrer("etage", ...POSTE_ALEX, "bas");
      etat.etape = "projeteur";
    } else if (DEPUIS === "prep" || DEPUIS === "porte") {   // Adelson réveillé (porte : tout est prêt)
      for (const p of PROJETEURS) etat.refus.add(p);
      etat.etape = "prep";
      if (DEPUIS === "porte") {
        Object.assign(etat.items, { mallette: true, sac: true, cles: true, plan: true });
        joueur.mallette = true;
        entrer("rdc", 196, 1700, "bas");
        Object.assign(a, { niveau: "rdc", x: 230, y: 1680 });
      } else {
        entrer("etage", a.x + 40, a.y + 10, "gauche");
        a.dodo = false;
      }
      commencerSuivi(a);
    }
    phase("libre");
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
