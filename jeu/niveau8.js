/*
 * Niveau 8 (14h00, niveau commun) : Jean-Michel et Michel, « Agents infiltrés ». Scénario de Camille du
 * 2026-12-18 (trame, textes, règles et suggestions validés le 2026-12-18 dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 14h00 et titre. Bandes noires en haut et en bas pendant les cinématiques.
 * 2. Cinématique (caméra fixe sur le garage et l'entrée) : Alexandre K revient du Rosais avec la 2CV d'Arnaud
 *    cabossée, moteur qui fume gris foncé ; il la gare et rentre à son bureau ; une flaque d'huile s'étale.
 * 3. Jean-Michel et Michel arrivent du boulevard (Michel porte un pack de bières), voient la 2CV fumer, et
 *    s'arrêtent dans l'entrée : briefing façon film d'espionnage. Jaquette « Mich et Jean-Mich » (sprites/jaquette1).
 * 4. Accueil : Christina ; Michel part voir la « nouvelle déco » du bureau d'Arnaud ; on prend Jean-Michel.
 * 5. Infiltration à l'étage : chaque collègue (Camille, Alexandre, Héléna, Jérémie, Adelson, Florent) a un cône
 *    de vision de 75° (2,5 m) qui balaie 180° au hasard. À 1,5 m de son bureau, Jean-Michel sort le dossier :
 *    s'il est alors dans le cône de ce collègue, il est vu (ambiance -2, refus définitif) ; sinon, disque sur
 *    le coin du bureau, geste de 1 s, dossier posé (CA +3). Un essai par bureau. Bulles de banalités en
 *    approchant (3 m, réarmées à 4 m). Bureau de Guillaume : on n'entre pas (froid, flocons).
 *    Super pouvoir « Voilà voilà » (🗣️, C), une seule fois : le collègue le plus proche (3 m) s'endort 5 s.
 * 6. Après 3 essais : oreillette. Michel dans le bureau d'Arnaud (sans pouvoir en sortir) : PC verrouillé
 *    (4 + 3 + 7 lettres), tas de post-it à écarter (gros plan) jusqu'à « Mot de passe : miam miam ».
 * 7. Jean-Michel va voir Camille (dialogue), « viennoiseries et vigne » à l'oreillette ; Michel tape
 *    « pain aux raisins » (indices après 3 et 6 erreurs), ouvre « Congés MM », règle les jours (0 à 30) :
 *    CA et ambiance + max(7 - |n - 7|, -5).
 * 8. Fin de l'infiltration ; avant le dernier essai, « J'AI RAMENÉ DES BIÈÈÈÈRES ! » : tout le monde descend,
 *    le dernier dossier est posé sans risque. Salle de pause : Jean-Michel prend une bière, bulles, regard
 *    complice, jaquette « Mission Saint-Malo réussie » (sprites/jaquette2) avec le bilan par-dessus.
 *
 * Textes : textes_niveau8.js. Tests : ?depuis=accueil|libre|jeu|michel|camille|mdp|suite|ruee|pause|fin, ?vite=4, ?debug=1,
 * ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU8;
  const AG = window.AGENTS;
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
  const JM = 1, ALEXANDRE = 2, ADELSON = 3, FLORENT = 4, HELENA = 5, MARC = 6, ERIC = 7, ALEX_K = 8, CHRYSTELLE = 9,
    CHRISTINA = 10, JEREMIE = 11, GUILLAUME = 12, MICHEL = 13, CAMILLE = 14;

  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // infiltration (réglages proposés dans le document du niveau, à ajuster après essai)
  const CONE = 75 * Math.PI / 180;     // ouverture du champ de vision (60° au départ, élargi le 2026-12-19)
  const BALAYAGE = Math.PI / 2;        // ± 90° autour de la direction de l'écran
  const PORTEE_VUE = 2.5 * M;
  const VITESSE_BALAYAGE = [33, 99];   // °/s (+10 % le 2026-12-20)
  const PAUSE_BALAYAGE = [0.3, 1.5];   // s
  const SORTIR_DOSSIER = 1.5 * M;      // à moins de 1,5 m du bureau visé, le dossier est en main
  const GRACE_VU = 0.2;                // s dans le cône avant d'être vu
  const GESTE = 1;                     // s pour poser le dossier
  const CA_DOSSIER = 3, AMB_VU = 2;
  const ESSAIS_APPEL = 3;              // essais avant l'appel de Michel
  const RAYON_BULLE = 3 * M, REARME_BULLE = 4 * M;
  const POUVOIR_RAYON = 3 * M, POUVOIR_DUREE = 5;
  // jours MM
  const MM_MAX = 30;
  const scoreMM = (n) => Math.max(7 - Math.abs(n - 7), -5);

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const CV_RDC = [387, 1652];                                         // coin haut gauche de la 2CV garée
  const GARAGE_VIDE = [384, 1648];
  const PORTE_GARAGE = { x0: 345, x1: 523, y0: 1908, y1: 1943 };
  const SORTIE_CV = [372, 1770];                                      // Alexandre K sort à gauche de la 2CV
  const TROTTOIR = [[640, 1990], [300, 1990], [196, 1975]];          // Jean-Michel et Michel arrivent de l'est
  const ENTREE = { jm: [176, 1872], mi: [214, 1876] };                // où ils s'arrêtent (dans l'entrée)
  const ACCUEIL = { jm: [362, 1190], mi: [366, 1236] };               // devant le comptoir de Christina
  const PORTE_ARNAUD = [284, 1028];                                   // seuil du bureau d'Arnaud (16.2)
  const DANS_ARNAUD = [262, 1028];
  const BLOC_ARNAUD = { x0: 276, x1: 300, y0: 1004, y1: 1052 };       // seuil fermé pendant la mission de Michel
  const PC = { x: 166, y: 944, sol: 962, portee: 64 };                // écran d'Arnaud
  const POSTITS = { x: 172, y: 998, sol: 1006, portee: 64 };          // tas de post-it sur le bureau
  const BLOC_GUILLAUME = { x0: 232, x1: 252, y0: 472, y1: 520 };      // porte du bureau 02 (étage), fermée
  const SEUIL_GUILLAUME = [262, 496];
  const CADRE_GUILLAUME = { x0: 42, y0: 411, x1: 246, y1: 636 };      // flocons en suspension
  const TABLE = { x: 506, y: 700, sol: 714, portee: 60 };              // bout de la table de la salle de pause
  const BIERES = [[478, 540], [500, 556], [482, 590], [504, 612], [480, 640], [500, 666], [486, 686]];
  const PACK_TABLE = [484, 600];
  // autour de la table (salle de pause) : [num, x, y, dir]
  const AUTOUR = [
    [ALEX_K, 424, 548, "droite"], [ERIC, 424, 588, "droite"], [MARC, 424, 628, "droite"], [CHRYSTELLE, 424, 668, "droite"],
    [CHRISTINA, 424, 708, "droite"], [GUILLAUME, 566, 548, "gauche"], [FLORENT, 566, 588, "gauche"],
    [ADELSON, 566, 628, "gauche"], [HELENA, 566, 668, "gauche"], [JEREMIE, 566, 708, "gauche"],
    [CAMILLE, 456, 478, "bas"], [ALEXANDRE, 526, 478, "bas"], [MICHEL, 452, 756, "haut"],
  ];
  const POSTES = {
    [ALEX_K]: ["rdc", [120, 520], "bas"], [ERIC]: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "haut"],
    [GUILLAUME]: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], [FLORENT]: ["etage", "9.9", "bas"],
    [ADELSON]: ["etage", "9.7", "bas"], [JEREMIE]: ["etage", [521, 668], "haut"], [HELENA]: ["etage", "13.9", "bas"],
    [ALEXANDRE]: ["etage", "15.9", "haut"],
  };
  // cibles : coin du bureau où poser le dossier (x, y = disque ; sol = point d'approche) et pièce qui borne le cône
  const POLE = { x0: 248, y0: 470, x1: 604, y1: 1000 };
  const CIBLES = {
    [CAMILLE]: { x: 136, y: 764, sol: 784, zone: { x0: 56, y0: 662, x1: 240, y1: 834 } },
    [ADELSON]: { x: 340, y: 562, sol: 570, zone: POLE },
    [FLORENT]: { x: 470, y: 556, sol: 544, zone: POLE },
    [JEREMIE]: { x: 470, y: 634, sol: 654, zone: POLE },
    [HELENA]: { x: 466, y: 820, sol: 818, zone: POLE },
    [ALEXANDRE]: { x: 470, y: 890, sol: 904, zone: POLE },
  };
  const ORDRE_CIBLES = [CAMILLE, ALEXANDRE, HELENA, JEREMIE, ADELSON, FLORENT];
  const ANGLE_DIR = { droite: 0, bas: Math.PI / 2, gauche: Math.PI, haut: -Math.PI / 2 };

  // ---------------- canevas ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  let dpr = 1, largeur = 0, hauteur = 0, echelle = 2, vueW = 0, vueH = 0;
  function redimensionner() {
    dpr = window.devicePixelRatio || 1;
    largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    hauteur = innerHeight;
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(hauteur * dpr);
    echelle = Math.max(2, Math.round(ecran.width / 384));          // ~6 m de large, comme jeu.js
    vueW = ecran.width / echelle;
    vueH = ecran.height / echelle;
  }
  addEventListener("resize", redimensionner);

  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });
  const num2 = (n) => String(n).padStart(2, "0");
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];
  const entre = ([a, b]) => a + Math.random() * (b - a);
  const angleEcart = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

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
  const COEUR = sprite([
    ".rr.rr.",
    "rRwrRRr",
    "rRRRRRr",
    ".rRRRr.",
    "..rRr..",
    "...r...",
  ], { r: "#b8244e", R: "#ff6f9c", w: "#ffd6e4" });
  const FLOCONS = [
    sprite([".w.", "wWw", ".w."], { w: "rgba(255,255,255,.75)", W: "#ffffff" }),
    sprite(["W"], { W: "#ffffff" }),
    sprite(["w.w", ".W.", "w.w"], { w: "rgba(230,244,255,.8)", W: "#ffffff" }),
  ];
  // « ! » au-dessus du collègue qui voit Jean-Michel
  const EXCLAM = sprite([
    ".kkk.",
    "kRRRk",
    "kRwRk",
    "kRRRk",
    "kRRRk",
    ".kRk.",
    ".kRk.",
    "..k..",
    ".kkk.",
    ".kRk.",
    ".kkk.",
  ], { k: "#3a0a0a", R: "#ff4a3a", w: "#ffd0c8" });
  // éclat sur les lunettes (regard complice)
  const ECLAT = sprite([
    "...w...",
    "...w...",
    "..wWw..",
    "wwWWWww",
    "..wWw..",
    "...w...",
    "...w...",
  ], { w: "rgba(255,255,255,.7)", W: "#ffffff" });
  // icône de dossier du bureau Windows d'Arnaud (comme dans l'intro)
  const ICONE = sprite([
    ".OOOOO..........",
    "OyyyyyO.........",
    "OyyyyyyOOOOOOOO.",
    "OYYYYYYYYYYYYYYO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OyjjjjjjjjjjjjyO",
    "OjJJJJJJJJJJJJjO",
    ".OOOOOOOOOOOOOO.",
  ], { O: "#7a4e12", y: "#ffe08a", Y: "#fff1bf", j: "#f2b93b", J: "#d4951f" });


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
    compteur: $("compteur"), aideJeu: $("aide-jeu"), aide: $("aide"), cri: $("cri"), texteEcran: $("texte-ecran"),
    joystick: $("joystick"), manette: $("manette"), pouvoir: $("pouvoir"),
    dialogue: $("dialogue"), dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
    dlgPrec: $("dlg-prec"), dlgSuiv: $("dlg-suiv"), dlgFin: $("dlg-fin"), dlgNum: $("dlg-num"),
    clavier: $("clavier"), conges: $("conges"), congesVal: $("conges-val"), congesPlus: $("conges-plus"),
    congesMoins: $("conges-moins"), congesOk: $("conges-ok"), retour: $("retour-pc"),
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
    corps.toggle("cinema", nom === "cine" && etat.plan === "carte");     // bandes noires
  }
  let finConsigne = 0;
  function consigne(texte, duree) {
    ui.consigne.textContent = texte || "";
    ui.consigne.classList.toggle("visible", !!texte);
    finConsigne = texte && duree ? temps + duree : 0;
  }
  // texte au bas d'un gros plan (bulle sans personnage), pensée en italique
  function direEcran(texte, classe, duree) {
    ui.texteEcran.className = "bulle-perso visible" + (classe ? " " + classe : "");
    ui.texteEcran.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    const id = (direEcran.id = (direEcran.id || 0) + 1);
    return attendre(d).then(() => { if (direEcran.id === id) ui.texteEcran.className = "bulle-perso"; });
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
  };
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
  function bloque(ent, x, y) {
    if (bloqueCarte(niv, x, y)) return true;
    for (const c of collegues)
      if (c !== ent && c.niveau === niv.cle && c.etat === "poste" &&
        Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
    return false;
  }
  function libre(c, x, y) {
    if (!bloqueCarte(c, x, y)) return [x, y];
    for (let r = 4; r < 200; r += 4)
      for (let a = 0; a < 32; a++) {
        const px = Math.round(x + r * Math.cos(a * Math.PI / 16)), py = Math.round(y + r * Math.sin(a * Math.PI / 16));
        if (!bloqueCarte(c, px, py)) return [px, py];
      }
    return [x, y];
  }
  // fermer ou rouvrir un passage (porte du bureau de Guillaume, seuil du bureau d'Arnaud)
  function murer(c, z, v) {
    const d = c.d, k = d.case;
    for (let j = Math.floor(z.y0 / k); j <= Math.floor(z.y1 / k); j++)
      for (let i = Math.floor(z.x0 / k); i <= Math.floor(z.x1 / k); i++) c.grille[j * d.colonnes + i] = v;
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
    // "intro", "monter" (Jean-Michel libre au RDC), "infiltration", "michel1", "info", "michel2", "suite",
    // "pause" (rejoindre la salle de pause), "fin"
    etape: "intro",
    essais: 0, poses: 0, vus: 0, depots: true, pouvoirUtilise: false, ruee: false, mm: null,
    guillaumeArme: true, sortieArmee: true, bierePrise: false, froid: 0,
  };
  // les deux agents ; « joueur » désigne celui qu'on contrôle
  const mkPerso = (num, niveau) => ({ num, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau,
    etat: "", chemin: [], alpha: 1, tient: null, vitesse: VITESSE });
  const jm = mkPerso(JM, "rdc"), mi = mkPerso(MICHEL, "rdc");
  const alexK = mkPerso(ALEX_K, "rdc");
  let joueur = jm;
  let collegues = [];
  const planches = {}, actionsIm = {}, portraits = {}, lunettesIm = {};
  let lunettes = false;                // regard complice de la fin : portraits à lunettes noires
  let imDodo = null, imZz = null, imRS = null, imAG = null, imGarage = null, imJaq1 = null, imJaq2 = null;
  const cvRdc = { x: CV_RDC[0], y: 2120, visible: false, fume: false };
  const porteGarage = { p: 0 };
  const flaque = { r: 0 };
  const fumees = [], coeurs = [], flocons = [];

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);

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
    if (etat.plan === "pc") { clavierPC(e); return; }
    if (etat.phase === "jeu" && e.code === "KeyC" && !e.repeat) { voilaVoila(); e.preventDefault(); return; }
    if ((etat.phase === "libre" || etat.phase === "jeu") && ["KeyE", "Enter", "Space"].includes(e.code) && !e.repeat) {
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
  function surCommande(x, y) {
    if (!corps.contains("tactile-actif") || !corps.contains("controle")) return false;
    return [[ui.joystick, 24], [ui.pouvoir, 16]].some(([el, m]) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
    });
  }
  function versCarte(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    return [cam.x + (clientX - z.left) * f, cam.y + (clientY - z.top) * f];
  }
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") activerTactile();
    if (e.target.closest && e.target.closest("button")) return;
    if (etat.plan === "postits") { postitPrendre(e); return; }
    if (etat.plan === "pc") { pcClic(e); return; }
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    if (!surCommande(e.clientX, e.clientY)) {
      const a = cibleSous(e.clientX, e.clientY);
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
    if (e.pointerId === joy.id) majManette(e.clientX, e.clientY);
    if (etat.plan === "postits") postitBouger(e);
  });
  addEventListener("pointerup", (e) => { if (e.pointerId === joy.id) relacherManette(); if (etat.plan === "postits") postitLacher(e); });
  addEventListener("pointercancel", (e) => { if (e.pointerId === joy.id) relacherManette(); if (etat.plan === "postits") postitLacher(e); });
  addEventListener("contextmenu", (e) => e.preventDefault());
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); voilaVoila(); });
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
  function info(texte) {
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
      const bx = q.x + (q.decalBulle || 0);
      const ex = (bx - cam.x) * k, ey = (q.y - cam.y) * k;
      const vu = ex > -12 && ex < largeur + 12 && ey > 0 && ey < hauteur + 80;
      const present = q.etat !== "parti" && q.etat !== "absent";
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg &&
        (etat.plan === "carte" || etat.plan === "route");
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, ex));
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${Math.max(q.elBulle.offsetHeight + 16, (q.y - q.haut - cam.y) * k)}px`;
      q.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + ex - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((p) => { p.finBulle = 0; });

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  // repliques : { qui: numéro, expr, texte } ; gauche : numéro placé à gauche (les autres à droite) ;
  // distant : numéro de celui qui parle à l'oreillette (plaque « (oreillette) », grésillement)
  const PRENOM = (id) => window.PERSOS[id - 1].prenom;
  let dlg = null;
  function ouvrirDialogue(repliques, gauche, distant = null) {
    return new Promise((fin) => {
      dlg = { repliques, i: 0, n: 0, gauche, distant, fin };
      relacherManette();
      touches.clear();
      corps.add("dialogue-actif");
      ui.dialogue.classList.toggle("radio", !!distant);
      afficherReplique();
    });
  }
  function fermerDialogue() {
    const f = dlg.fin;
    dlg = null;
    corps.remove("dialogue-actif");
    ui.dialogue.classList.remove("radio");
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
  // étoile qui scintille sur les lunettes noires (x, y dans la case 64x81 du portrait)
  const ETOILE_LUNETTES = { [JM]: [44, 41], [MICHEL]: [44, 35] };
  function portraitStyle(el, id, expr, k) {
    const lu = lunettes && lunettesIm[id];
    const im = lu || portraits[id];
    let et = el.querySelector(".etoile");
    if (lu && !et) { et = document.createElement("i"); et.className = "etoile"; el.appendChild(et); }
    if (et) {
      et.hidden = !lu;
      if (lu) {
        const [ex, ey] = ETOILE_LUNETTES[id];
        Object.assign(et.style, { left: `${(ex - 3.5) * k}px`, top: `${(ey - 3.5) * k}px`, width: `${7 * k}px`, height: `${7 * k}px`,
          animationDelay: id === JM ? "0.7s" : "0s" });
      }
    }
    el.style.backgroundImage = `url(${im.src})`;
    el.style.backgroundSize = `${im.naturalWidth * k}px ${81 * k}px`;
    el.style.backgroundPosition = `${-Math.max(0, EXPR.indexOf(expr)) * 64 * k}px 0`;
    el.style.width = `${64 * k}px`;
    el.style.height = `${81 * k}px`;
  }
  function afficherReplique() {
    const r = dlg.repliques[dlg.i], dernier = dlg.i === dlg.repliques.length - 1;
    const kv = etat.plan === "carte" ? echelle / dpr : 2;
    const k = Math.max(1, Math.min(Math.round(2 * kv), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    // expression courante de chacun : sa dernière réplique (ou sa première à venir)
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
    // à droite : celui qui parle s'il n'est pas à gauche, sinon le dernier qui a parlé à droite
    let droite = null;
    for (let j = dlg.i; j >= 0 && droite === null; j--) if (dlg.repliques[j].qui !== dlg.gauche) droite = dlg.repliques[j].qui;
    if (droite === null) droite = (dlg.repliques.find((rr) => rr.qui !== dlg.gauche) || {}).qui;
    ui.dlgG.classList.toggle("vide", !dlg.gauche);
    if (dlg.gauche) portraitStyle(ui.dlgG, dlg.gauche, exprDe(dlg.gauche), k);
    ui.dlgD.classList.toggle("vide", !droite);
    if (droite) portraitStyle(ui.dlgD, droite, exprDe(droite), k);
    const aGauche = r.qui === dlg.gauche;
    ui.dlgG.classList.toggle("actif", aGauche);
    ui.dlgD.classList.toggle("actif", !aGauche);
    ui.dlgG.classList.toggle("distant", dlg.gauche === dlg.distant);
    ui.dlgD.classList.toggle("distant", droite === dlg.distant);
    ui.dlgNom.textContent = PRENOM(r.qui) + (r.qui === dlg.distant ? " (oreillette)" : "");
    ui.dlgNom.classList.toggle("droite", !aGauche);
    ui.dlgNum.textContent = `${dlg.i + 1} / ${dlg.repliques.length}`;
    ui.dlgPrec.disabled = dlg.i === 0;
    ui.dlgSuiv.disabled = dernier;
    ui.dlgFin.disabled = !dernier;
    ui.dlgTexte.textContent = r.texte;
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
    if (prec[b] < 0) return null;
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
  // chemin qui tolère un départ ou une arrivée collés à un meuble (cases de 8 px) : on essaie les points voisins
  function cheminSouple(c, de, vers) {
    const autour = [[0, 0], [0, -8], [0, 8], [-8, 0], [8, 0], [-8, -8], [8, -8], [-8, 8], [8, 8], [0, -16], [0, 16], [-16, 0], [16, 0]];
    for (const [dx, dy] of autour) {
      const d2 = [de[0] + dx, de[1] + dy];
      if ((dx || dy) && bloqueCarte(c, ...d2)) continue;
      for (const [ex, ey] of autour) {
        const v2 = [vers[0] + ex, vers[1] + ey];
        if ((ex || ey) && bloqueCarte(c, ...v2)) continue;
        const ch = chemin(c, d2, v2);
        if (ch) {
          if (dx || dy) ch.unshift(d2);
          if (ex || ey) ch.push([...vers]);
          return ch;
        }
      }
    }
    return null;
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
  // parcourt une liste de points (scènes), à la vitesse v ; résout à l'arrivée
  function parcourir(e, pts, v) {
    e.chemin = pts.map((p) => [...p]);
    e.vitesse = v;
    return quand(() => !e.chemin.length);
  }

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      const c = { num, niveau: n, x, y, dir, haut: num === ADELSON ? 58 : PIED_Y, poste: { niveau: n, x, y, dir },
        chemin: [], anim: 0, bouge: false, etat: "poste", alpha: 1, bulleRecente: -1, dodo: false, vitesse: VITESSE,
        essai: null, dort: 0, vuT: 0, exclam: 0, banalArme: true };
      if (CIBLES[num]) {
        const face = ANGLE_DIR[dir];
        c.cone = { face, a: face + entre([-BALAYAGE, BALAYAGE]), cible: face, v: 1, pause: entre(PAUSE_BALAYAGE) };
      }
      return c;
    });
    perso(ALEX_K).etat = "absent";                 // il est encore sur la route du Rosais
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  const cibles = () => ORDRE_CIBLES.map(perso);
  const restantes = () => cibles().filter((c) => !c.essai);
  function parlerA(c) {
    if (c.etat !== "poste") return;
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === CAMILLE && etat.etape === "info") { sceneCamille(c); return; }
    if (c.num === CHRISTINA && etat.etape !== "intro") { dire(c, T.christina_apres, 1.6); return; }
    if (CIBLES[c.num] && temps < c.dort) { dire(c, "Zzz…", 1.2); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
    if (CIBLES[c.num] && !c.essai) attendre(1.2).then(() => { c.dir = c.poste.dir; });
  }

  // ---------------- infiltration : champs de vision, dossiers ----------------
  const coneActif = (c) => CIBLES[c.num] && !c.essai && c.etat === "poste" && temps >= c.dort && !etat.ruee &&
    ["infiltration", "info", "suite"].includes(etat.etape);
  function majCones(dt) {
    for (const c of cibles()) {
      if (!coneActif(c)) continue;
      const k = c.cone;
      if (k.pause > 0) {
        k.pause -= dt;
        if (k.pause <= 0) { k.cible = k.face + entre([-BALAYAGE, BALAYAGE]); k.v = entre(VITESSE_BALAYAGE) * Math.PI / 180; }
      } else {
        const d = angleEcart(k.cible, k.a), pas = k.v * dt;
        if (Math.abs(d) <= pas) { k.a = k.cible; k.pause = entre(PAUSE_BALAYAGE); } else k.a += Math.sign(d) * pas;
      }
      // le collègue tourne la tête : sa direction suit le regard (sans quitter son poste)
      const dx = Math.cos(k.a), dy = Math.sin(k.a);
      c.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas");
      if (c.num !== CAMILLE && c.dir === "haut" && c.poste.dir === "bas") c.dir = c.poste.dir;
      if (c.num !== CAMILLE && c.dir === "bas" && c.poste.dir === "haut") c.dir = c.poste.dir;
    }
  }
  const oeil = (c) => [c.x, c.y - 10];
  function dansCone(c, x, y) {
    if (!coneActif(c)) return false;
    const z = CIBLES[c.num].zone;
    if (x < z.x0 || x > z.x1 || y < z.y0 || y > z.y1) return false;
    const [ox, oy] = oeil(c), dx = x - ox, dy = y - oy;
    if (Math.hypot(dx, dy) > PORTEE_VUE) return false;
    return Math.abs(angleEcart(Math.atan2(dy, dx), c.cone.a)) <= CONE / 2;
  }
  // bureau visé : la cible pas encore essayée dont le coin de bureau est à moins de 1,5 m
  function cibleProche() {
    if (!etat.depots || joueur !== jm || niv.cle !== "etage") return null;
    let mieux = null, dm = SORTIR_DOSSIER;
    for (const c of cibles()) {
      if (c.essai) continue;
      const p = CIBLES[c.num], d = Math.hypot(jm.x - p.x, jm.y - p.sol);
      if (d <= dm) { dm = d; mieux = c; }
    }
    return mieux;
  }
  function majInfiltration(dt) {
    if (etat.phase !== "jeu" || joueur !== jm || niv.cle !== "etage") return;
    majCones(dt);
    const t = cibleProche();
    jm.tient = t || jm.geste ? "dossier" : null;
    for (const c of cibles()) {
      if (c !== t) { c.vuT = 0; continue; }
      if (dansCone(c, jm.x, jm.y)) { c.vuT += dt; if (c.vuT >= GRACE_VU) vu(c); } else c.vuT = 0;
    }
    verifierBanal();
  }
  async function vu(c) {
    if (c.essai) return;
    c.essai = "vu";
    etat.vus++;
    c.exclam = temps + 1.8;
    SONS.jouer("alerte");
    c.dir = versDir(jm.x - c.x, jm.y - c.y);
    jm.geste = 0;
    jm.tient = null;
    modifier({ amb: -AMB_VU });
    finEssai();
    await dire(c, T.vu[c.num], 2.4);
    // il le renvoie avec son dossier : un pas en arrière, loin du bureau
    const p = CIBLES[c.num], d = Math.hypot(jm.x - p.x, jm.y - p.sol) || 1;
    deplacer(jm, (jm.x - p.x) / d * 20, (jm.y - p.sol) / d * 20);
    dire(jm, T.penaud, 1.6);
    c.dir = c.poste.dir;
  }
  async function poser(c) {
    if (jm.geste || c.essai || !etat.depots) return;
    const p = CIBLES[c.num];
    jm.dir = versDir(p.x - jm.x, p.y - jm.y);
    jm.geste = temps;
    jm.gesteDir = jm.dir;
    await quand(() => temps >= jm.geste + GESTE || c.essai || !jm.geste);
    if (c.essai || !jm.geste) return;
    jm.geste = 0;
    c.essai = "pose";
    etat.poses++;
    modifier({ ca: CA_DOSSIER });
    finEssai();
    dire(jm, hasard(T.pose), 1.8, "chuchote");
  }
  function majCompteur() {
    ui.compteur.innerHTML = `${T.compteur}<b>${etat.poses}</b> / 6`;
    ui.compteur.classList.add("visible");
  }
  function finEssai() {
    etat.essais++;
    majCompteur();
    if (etat.etape === "infiltration" && etat.essais === ESSAIS_APPEL) { etat.depots = false; attendre(3).then(sceneAppel1); }
    else if (etat.etape === "suite" && !etat.ruee && restantes().length === 1) attendre(2.6).then(sceneRuee);
    else if (etat.etape === "suite" && !restantes().length) attendre(1.8).then(sceneChampLibre);
  }
  // bulles de banalités en approchant (3 m), réarmées à 4 m
  function verifierBanal() {
    if (dlg) return;
    for (const c of cibles()) {
      if (c.etat !== "poste" || c.niveau !== niv.cle) continue;
      const d = distance(c.x, c.y);
      if (d > REARME_BULLE) c.banalArme = true;
      if (!c.banalArme || d > RAYON_BULLE || temps < jm.finBulle || temps < c.finBulle) continue;
      c.banalArme = false;
      dire(jm, hasard(T.banal_jm), 1.8);
      attendre(1.5).then(() => { if (!c.essai || c.essai === "pose") dire(c, temps < c.dort ? "Zzz…" : T.banal[c.num], 2.4); });
      break;
    }
  }
  // super pouvoir « Voilà voilà » : une seule fois, le collègue le plus proche s'endort 5 s
  function voilaVoila() {
    if (etat.phase !== "jeu" || etat.pouvoirUtilise || joueur !== jm || dlg) return;
    let mieux = null, dm = POUVOIR_RAYON;
    for (const c of cibles()) {
      if (!coneActif(c) || c.niveau !== niv.cle) continue;
      const d = distance(c.x, c.y);
      if (d <= dm) { dm = d; mieux = c; }
    }
    if (!mieux) { dire(jm, T.pouvoir_personne, 1.8); return; }
    etat.pouvoirUtilise = true;
    ui.pouvoir.classList.add("utilise");
    mieux.dort = temps + POUVOIR_DUREE;
    mieux.dir = mieux.poste.dir;
    dire(jm, T.pouvoir, 3);
  }

  // ---------------- bureau de Guillaume : on n'entre pas (froid, flocons en suspension) ----------------
  function verifierGuillaume() {
    if (niv.cle !== "etage" || joueur !== jm) return;
    const d = distance(...SEUIL_GUILLAUME);
    if (d > 2 * M) etat.guillaumeArme = true;
    if (!etat.guillaumeArme || d > 34) return;
    etat.guillaumeArme = false;
    jm.grelotte = temps + 1.6;
    dire(jm, T.froid, 2.4);
  }
  function majFlocons(dt) {
    for (const f of flocons) {
      f.t += dt;
      f.x += (f.vx + Math.sin(f.t * f.w) * 6) * dt;
      f.y += f.vy * dt;
      const z = CADRE_GUILLAUME;
      if (f.y > z.y1) { f.y = z.y0 + 40; f.x = z.x0 + Math.random() * (z.x1 - z.x0); }
      if (f.x < z.x0 + 14) f.x = z.x1 - 6; else if (f.x > z.x1 - 6) f.x = z.x0 + 14;
    }
  }
  function initFlocons() {
    const z = CADRE_GUILLAUME;
    for (let i = 0; i < 46; i++)
      flocons.push({ x: z.x0 + 14 + Math.random() * (z.x1 - z.x0 - 20), y: z.y0 + 40 + Math.random() * (z.y1 - z.y0 - 40),
        vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 7, w: 0.6 + Math.random() * 1.2, t: Math.random() * 9,
        s: Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 0 : 2 });
  }
  // Michel ne sort pas du bureau d'Arnaud
  function verifierSortie() {
    if (joueur !== mi || niv.cle !== "rdc") return;
    if (mi.x < 252) etat.sortieArmee = true;
    if (!etat.sortieArmee || mi.x < 268) return;
    etat.sortieArmee = false;
    dire(mi, T.sortir, 2);
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu") || jm.geste) return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (etat.phase === "jeu" && joueur === jm && niv.cle === "etage" && etat.depots)
      for (const c of cibles()) if (!c.essai) disque("cible" + c.num, "Bureau de " + PRENOM(c.num), CIBLES[c.num], () => poser(c));
    if (joueur === mi && etat.etape === "michel1") {
      if (!etat.pcVu) disque("pc", "PC d'Arnaud", PC, scenePC);
      else if (!etat.postitTrouve) disque("postits", "Post-it", POSTITS, scenePostits);
    }
    if (etat.etape === "pause" && niv.cle === "rdc" && !etat.bierePrise) disque("biere", "Bière", TABLE, prendreBiere);
    return l;
  }
  function personnes() {
    if (!(etat.phase === "libre" || etat.phase === "jeu") || dlg || joueur !== jm || jm.geste) return [];
    return collegues.filter((c) => c.niveau === niv.cle && c.etat === "poste")
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  function cibleSous(clientX, clientY) {
    const [wx, wy] = versCarte(clientX, clientY);
    const a = actions().find((o) => Math.hypot(wx - o[2], wy - o[3]) <= 14);
    if (a) return a;
    return personnes().find((o) => Math.abs(wx - o[7].x) <= 14 && wy >= o[7].y - 60 && wy <= o[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    const sur = (etat.phase === "libre" || etat.phase === "jeu") && etat.plan === "carte" && cibleSous(e.clientX, e.clientY);
    ecran.style.cursor = !surCommande(e.clientX, e.clientY) && sur ? "pointer" : "";
  });
  const portee = (a) => a[8] || (a[6] ? PORTEE_PERSO : PORTEE);
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > portee(a)) { info("Trop loin"); return; }
    joueur.dir = versDir(x - joueur.x, sol - joueur.y);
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
    for (const a of (etat.plan === "carte" ? actions() : [])) {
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
      b.hidden = surCommande(z.left + (x - cam.x) * k, z.top + (y - cam.y) * k);
      b.classList.toggle("proche", distance(x, sol) <= portee(a));
      vus.add(cle);
    }
    for (const [cle, b] of boutons) if (!vus.has(cle)) { b.remove(); boutons.delete(cle); }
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
    if (!e || !niv.autre || joueur !== jm) return;
    const d = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (d > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || d > e.r * 0.45) return;
    escalierArme = false;
    transition = true;
    (async () => {
      await fondre(1, 0.24);
      const autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
      if (niv.cle === "etage" && etat.etape === "monter") debutInfiltration();
    })();
  }

  // ---------------- particules : fumée de la 2CV, cœurs de Marc et Chrystelle ----------------
  function majParticules(dt) {
    for (let i = fumees.length - 1; i >= 0; i--) {
      const f = fumees[i];
      f.t += dt; f.r += 10 * dt; f.y -= 14 * dt; f.x += f.vx * dt;
      if (f.t > f.vie) fumees.splice(i, 1);
    }
    if (cvRdc.fume && temps >= (cvRdc.prochaineFumee || 0) && etat.plan === "carte") {
      cvRdc.prochaineFumee = temps + 0.12;
      fumees.push({ x: cvRdc.x + 30 + Math.random() * 34, y: cvRdc.y + 20 + Math.random() * 40, r: 5, t: 0,
        vie: 1.6 + Math.random() * 0.8, vx: (Math.random() - 0.5) * 10 });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 16 * dt; c.x += Math.sin(c.t * 4) * 0.3;
      if (c.t > 1.8) coeurs.splice(i, 1);
    }
  }


  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majParticules(dt);
    majFlocons(dt);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (flaque.croit) flaque.r = Math.min(1, flaque.r + dt / 9);
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan === "postits") { majPostits(dt); return; }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    for (const c of collegues) if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    for (const p of [jm, mi, alexK]) if (p !== joueur || !(etat.phase === "libre" || etat.phase === "jeu")) {
      if (p.chemin.length) suivre(p, dt, p.vitesse || VITESSE);
      else { p.bouge = false; p.anim = 0; }
    }
    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition && !jm.geste) {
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
      verifierEscalier();
      verifierGuillaume();
      verifierSortie();
    } else if (jm.geste) { jm.bouge = false; jm.anim = 0; }
    majInfiltration(dt);
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "jaquette") dessinerJaquette();
    else if (etat.plan === "pc") dessinerPC();
    else if (etat.plan === "postits") dessinerPostits();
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
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const [l1, l2] = T.titre.split(" : ");
    ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#f4ecd6";
    ctx.fillText(l1, W / 2, y - 62 * dpr);
    let t = Math.round(26 * dpr);
    ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
    while (t > 14 * dpr && ctx.measureText(l2).width > W * 0.92) { t -= dpr; ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`; }
    ctx.fillStyle = "#ffd34d";
    ctx.fillText(l2, W / 2, y - 26 * dpr);
    ctx.fillStyle = "#f4ecd6";
    ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(`${T.heure[0]}h${num2(T.heure[1])}`, W / 2, y + 48 * k + 22 * dpr);
  }
  // jaquette : apparaît petite au centre, tourne sur elle-même en grossissant jusqu'au plein écran (comme l'affiche du niveau 7)
  const jaquette = { t0: 0, im: null };
  function dessinerJaquette() {
    const W = ecran.width, H = ecran.height, im = jaquette.im;
    fondDecor();
    const k = Math.min(1, (temps - jaquette.t0) / 1.8), e = 1 - Math.pow(1 - k, 3);
    const plein = Math.min(W / im.width, H / im.height) * 0.96;
    const s = plein * (0.04 + 0.96 * e);
    ctx.setTransform(1, 0, 0, 1, W / 2, H / 2);
    ctx.rotate((1 - e) * 4 * Math.PI);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillRect(-im.width * s / 2 + 6 * dpr, -im.height * s / 2 + 8 * dpr, im.width * s, im.height * s);
    ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s);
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

  // porte de garage sectionnelle : le tablier remonte (p de 0 à 1) et découvre le garage
  function dessinerPorteGarage() {
    const p = porteGarage.p;
    if (p <= 0) return;
    const { x0, x1, y0, y1 } = PORTE_GARAGE, w = x1 - x0 + 1, h = y1 - y0 + 1;
    const ouvert = Math.round(h * p);
    ctx.fillStyle = "#b0aea8";
    ctx.fillRect(x0, y1 + 1 - ouvert, w, ouvert);
    for (let j = 0; j < Math.min(8, ouvert); j++) {
      ctx.fillStyle = `rgba(30,30,36,${0.5 * (1 - j / 8)})`;
      ctx.fillRect(x0, y1 + 1 - ouvert + j, w, 1);
    }
    const reste = h - ouvert;
    if (reste > 0) {
      ctx.fillStyle = "#a6acb2"; ctx.fillRect(x0, y0, w, reste);
      ctx.fillStyle = "#888e94";
      for (let y = y0 + 3; y < y0 + reste; y += 4) ctx.fillRect(x0, y, w, 1);
      ctx.fillStyle = "#50565c"; ctx.fillRect(x0, y0 + reste - 1, w, 1);
    }
  }
  function linteau() {
    const { x0, x1, y0 } = PORTE_GARAGE;
    ctx.drawImage(cartes.rdc.im, x0 - 1, y0, x1 - x0 + 3, 11, x0 - 1, y0, x1 - x0 + 3, 11);
  }
  const rectAG = (nom) => AG.rects[nom];
  function dessinerAG(nom, x, y) {
    const [sx, sy, w, h] = rectAG(nom);
    ctx.drawImage(imAG, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
    return [x, y, w, h];
  }
  // flaque d'huile sous la 2CV : tache sombre irrégulière qui s'étale
  function dessinerFlaque() {
    if (flaque.r <= 0) return;
    const cx = CV_RDC[0] + 22, cy = CV_RDC[1] + 58, r = flaque.r;     // sous le moteur, déborde à gauche de la voiture
    ctx.fillStyle = "rgba(28,22,16,.75)";
    ctx.beginPath(); ctx.ellipse(cx, cy, 12 + 34 * r, 9 + 18 * r, 0, 0, 7); ctx.fill();
    // filet d'huile qui coule vers la porte du garage, le long de la voiture
    ctx.beginPath(); ctx.ellipse(cx - 20 * r, cy + 20 + 70 * r, 3 + 4 * r, 10 + 70 * r, 0.05, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy + 24 + 140 * r, 5 + 9 * r, 4 + 7 * r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(130,120,170,.3)";                        // reflets irisés
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy - 4 * r, 4 + 6 * r, 2 + 3 * r, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy + 22 + 138 * r, 2 + 4 * r, 1 + 2 * r, 0, 0, 7); ctx.fill();
  }
  // champs de vision : cône jaune translucide (rouge quand il attrape Jean-Michel), borné à la pièce du collègue
  function dessinerCones() {
    if (niv.cle !== "etage") return;
    for (const c of cibles()) {
      if (!coneActif(c)) continue;
      const z = CIBLES[c.num].zone, [ox, oy] = oeil(c), a = c.cone.a;
      ctx.save();
      ctx.beginPath(); ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); ctx.clip();
      const rouge = c.vuT > 0;
      const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, PORTEE_VUE);
      g.addColorStop(0, rouge ? "rgba(255,70,50,.5)" : "rgba(255,236,110,.42)");
      g.addColorStop(1, rouge ? "rgba(255,70,50,.12)" : "rgba(255,236,110,.08)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, PORTEE_VUE, a - CONE / 2, a + CONE / 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rouge ? "rgba(255,80,60,.7)" : "rgba(255,240,150,.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }
  function dessinerFroid() {
    for (const f of flocons) ctx.drawImage(FLOCONS[f.s], Math.round(f.x), Math.round(f.y));
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    const rdc = niv.cle === "rdc";
    if (rdc) {
      ctx.drawImage(imGarage, ...GARAGE_VIDE);                    // garage sans la 2CV : elle est dessinée par le jeu
      {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
        ctx.fillStyle = "rgba(236, 214, 84, .78)";
        ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255, 246, 190, .7)";
        ctx.fillRect(193, 1930, 3, 1);
      }
      dessinerFlaque();
      dessinerPorteGarage();
      if (etat.ruee || etat.etape === "pause" || etat.etape === "fin") {   // les bières de Michel sur la table
        for (const [x, y] of BIERES) if (!(etat.bierePrise && x === BIERES[6][0] && y === BIERES[6][1])) dessinerAG("bouteille", x, y);
        dessinerAG("pack", ...PACK_TABLE);
      }
    } else {
      dessinerCones();
      for (const c of cibles()) if (c.essai === "pose") dessinerAG("dossier", CIBLES[c.num].x - 5, CIBLES[c.num].y - 4);
    }
    if (DEBUG) dessinerDebug();

    const ents = [];
    for (const p of [jm, mi, alexK])
      if (p.niveau === niv.cle && p.alpha > 0 && p.etat !== "absent") ents.push({ y: p.y, dessin: () => dessinerPerso(p) });
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti" && c.etat !== "absent") ents.push({ y: c.y, dessin: () => dessinerPerso(c) });
    if (rdc && cvRdc.visible) ents.push({ y: cvRdc.y + 240, dessin: () => dessinerAG("deux_cv_cabossee", cvRdc.x, cvRdc.y) });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const r = e.dessin();
      if (!r) continue;
      const [px, py, w, h] = r;
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (rdc && x === 388 && y === 1652) continue;              // la 2CV de la carte : remplacée
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    if (rdc && porteGarage.p > 0 && cvRdc.y + 245 > PORTE_GARAGE.y0) linteau();
    if (!rdc) dessinerFroid();
    // fumée du moteur (gris foncé)
    for (const f of fumees) {
      ctx.globalAlpha = 0.55 * (1 - f.t / f.vie);
      ctx.fillStyle = "#4a4a50";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const c of coeurs) ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    // « ! », sommeil (pouvoir), éclat sur les lunettes
    for (const c of collegues) {
      if (c.niveau !== niv.cle || c.etat !== "poste") continue;
      if (temps < c.exclam) ctx.drawImage(EXCLAM, Math.round(c.x) - 2, Math.round(c.y - c.haut) - 14);
      if (temps < c.dort) ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, Math.round(c.x) + 10, Math.round(c.y - c.haut) - 8, 16, 16);
    }
    if (temps < (jm.eclat || 0) && jm.niveau === niv.cle) {
      const k = 1 - (jm.eclat - temps) / 1.2;
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k));
      ctx.drawImage(ECLAT, Math.round(jm.x) - 10, Math.round(jm.y) - 50);
      ctx.globalAlpha = 1;
    }
    majBulles();
    majBoutons();
  }

  // personnage (marche, geste « tendre le bras », endormi debout) et objet tenu
  function dessinerPerso(c) {
    const tremble = temps < (c.grelotte || 0) || temps < (c.secousse || 0);
    const dx = tremble ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(c.x) - PIED_X + dx, y = Math.round(c.y) - PIED_Y;
    ctx.globalAlpha = c.alpha === undefined ? 1 : c.alpha;
    if (c.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
      ctx.globalAlpha = 1;
      return [x, y, SPR_W, SPR_H];
    }
    const geste = c === jm && jm.geste;
    const dir = geste ? jm.gesteDir : c.dir;
    const col = geste ? (temps - jm.geste < 0.25 ? 0 : 1) : c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (!geste && (c.niveau || "rdc") === niv.cle) SONS.pas(c, col, c.x, c.y, { joueur: c === joueur });
    const objet = c.tient;
    let main = null;
    if (objet) main = geste ? window.PERSOS[c.num - 1].mains[dir][col] : (AG.mains[c.num] || {})[dir]?.[col];
    if (objet && main && dir === "haut") dessinerObjet(objet, x + main[0], y + main[1]);
    if (geste) ctx.drawImage(actionsIm[c.num], col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    else ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    if (objet && main && dir !== "haut") dessinerObjet(objet, x + main[0], y + main[1]);
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerObjet(nom, hx, hy) {
    const [, , w, h] = rectAG(nom);
    if (nom === "pack") dessinerAG(nom, hx - w / 2, hy - 2);           // tenu par la poignée
    else if (nom === "bouteille") dessinerAG(nom, hx - 1, hy - 6);
    else dessinerAG(nom, hx - w / 2, hy - h + 3);                      // dossier dans la main
  }

  // ---------------- debug ----------------
  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "rgba(0,255,0,.8)";
    for (const a of actions()) { ctx.beginPath(); ctx.arc(a[2], a[4], portee(a), 0, 7); ctx.stroke(); }
    if (niv.cle === "etage") for (const c of cibles()) { const p = CIBLES[c.num]; ctx.beginPath(); ctx.arc(p.x, p.sol, SORTIR_DOSSIER, 0, 7); ctx.stroke(); }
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


  // =====================================================================================
  // ---------------- gros plans : PC d'Arnaud (verrou, bureau, congés) et tas de post-it ----------------
  // =====================================================================================
  const pc = { mode: "verrou", saisie: "", actif: false, erreurs: 0, secoue: 0, rate: 0, icones: [], zone: null, n: 0, b30: false };
  const LETTRES_MDP = T.mdp.replace(/ /g, "");
  const GROUPES = T.mdp.split(" ").map((m) => m.length);              // 4, 3, 7
  const sansAccent = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function couper(texte, max) {
    const mots = texte.split(" "), l = [];
    let cur = "";
    for (const m of mots) {
      const t = cur ? cur + " " + m : m;
      if (ctx.measureText(t).width > max && cur) { l.push(cur); cur = m; } else cur = t;
    }
    if (cur) l.push(cur);
    return l;
  }
  function dessinerPC() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur;
    ctx.fillStyle = "#2a2c3a"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#6b4a2c"; ctx.fillRect(0, H * 0.62, W, H * 0.38);              // bureau en bois
    ctx.fillStyle = "#7c5734"; for (let y = H * 0.62 + 6; y < H; y += 14) ctx.fillRect(0, y, W, 2);
    const mx = 10, my = 118, mw = W - 20, mh = Math.min(H * 0.5, mw * 0.82);
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 16, mw - 4, 14);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 10, 4, 2);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 14);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 12, 100, 6);
    const ex = mx + 12, ey = my + 12, ew = mw - 24, eh = mh - 40;
    pc.zone = { ex, ey, ew, eh };
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    if (pc.mode === "verrou") dessinerVerrou(ex, ey, ew, eh);
    else dessinerBureauPC(ex, ey, ew, eh);
    for (let y = ey; y < ey + eh; y += 4) { ctx.fillStyle = "rgba(255,255,255,.025)"; ctx.fillRect(ex, y, ew, 2); }
    ctx.restore();
    if (pc.mode === "conges") placerConges();
  }
  function dessinerVerrou(ex, ey, ew, eh) {
    const g = ctx.createLinearGradient(0, ey, 0, ey + eh);
    g.addColorStop(0, "#1b3a6b"); g.addColorStop(1, "#2b6f8c");
    ctx.fillStyle = g; ctx.fillRect(ex, ey, ew, eh);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.font = `700 ${Math.round(eh * 0.13)}px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText(pc.heure || "14:31", ex + ew / 2, ey + eh * 0.14);
    // avatar et nom
    const cx = ex + ew / 2, cy = ey + eh * 0.36, r = Math.min(eh * 0.11, 26);
    ctx.fillStyle = "#d9dde6"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#6a7488"; ctx.beginPath(); ctx.arc(cx, cy - r * 0.25, r * 0.38, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.62, r * 0.62, r * 0.4, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `700 15px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText(T.verrou, cx, cy + r + 14);
    ctx.font = `500 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.fillText("Mot de passe", cx, cy + r + 32);
    // cases : 4 + 3 + 7 lettres
    const gap = 2, gg = 10, n = LETTRES_MDP.length;
    const bw = Math.min(17, Math.floor((ew - 24 - gg * (GROUPES.length - 1) - gap * (n - GROUPES.length)) / n));
    const tot = n * bw + gap * (n - GROUPES.length) + gg * (GROUPES.length - 1);
    const sec = temps < pc.secoue ? Math.sin(temps * 60) * 5 : 0;
    let x = cx - tot / 2 + sec, i = 0;
    const by = cy + r + 44, bh = Math.round(bw * 1.3);
    ctx.font = `700 ${Math.round(bw * 0.8)}px "Inter Jeu", system-ui, sans-serif`;
    GROUPES.forEach((lg, gi) => {
      for (let j = 0; j < lg; j++, i++) {
        const courant = pc.actif && i === pc.saisie.length;
        ctx.fillStyle = courant ? "#ffffff" : "rgba(255,255,255,.88)";
        ctx.fillRect(Math.round(x), by, bw, bh);
        ctx.strokeStyle = courant ? "#ffd34d" : "rgba(20,30,60,.6)"; ctx.lineWidth = courant ? 2 : 1;
        ctx.strokeRect(Math.round(x) + 0.5, by + 0.5, bw - 1, bh - 1);
        const c = pc.saisie[i];
        if (c) { ctx.fillStyle = "#14203a"; ctx.fillText(c.toUpperCase(), x + bw / 2, by + bh / 2 + 1); }
        else if (pc.erreurs >= 6 && j === 0) { ctx.fillStyle = "rgba(20,32,58,.32)"; ctx.fillText(LETTRES_MDP[i].toUpperCase(), x + bw / 2, by + bh / 2 + 1); }
        x += bw + (j < lg - 1 ? gap : 0);
      }
      if (gi < GROUPES.length - 1) x += gg;
    });
    if (temps < pc.rate) {
      ctx.fillStyle = "#ffb4ac"; ctx.font = `700 11px "Inter Jeu", system-ui, sans-serif`;
      ctx.fillText("Mot de passe incorrect", cx, by + bh + 14);
    }
  }
  function dessinerBureauPC(ex, ey, ew, eh) {
    ctx.fillStyle = "#2b6f8c"; ctx.fillRect(ex, ey, ew, eh);
    ctx.fillStyle = "#c9ccd6"; ctx.fillRect(ex, ey + eh - 18, ew, 18);
    ctx.fillStyle = "#fff"; ctx.fillRect(ex, ey + eh - 18, ew, 1);
    ctx.fillStyle = "#3a7d44"; ctx.fillRect(ex + 3, ey + eh - 15, 34, 12);
    ctx.font = `700 9px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Menu", ex + 20, ey + eh - 9);
    ctx.fillStyle = "#22242c"; ctx.textAlign = "right";
    ctx.fillText(pc.heure || "14:31", ex + ew - 6, ey + eh - 9);
    const cols = 3, cw = ew / cols, icone = 3, ih = 13 * icone, rh = ih + 46;
    pc.icones = [];
    ctx.textBaseline = "top";
    T.dossiers.forEach((nom, i) => {
      const cx = ex + cw * (i % cols) + cw / 2, cy = ey + 10 + rh * Math.floor(i / cols);
      const choisi = pc.mode === "conges" && nom === T.conges;
      ctx.drawImage(ICONE, Math.round(cx - 8 * icone), cy, 16 * icone, ih);
      pc.icones.push({ nom, x0: cx - cw / 2 + 4, x1: cx + cw / 2 - 4, y0: cy - 4, y1: cy + rh - 6 });
      ctx.font = `500 11px "Inter Jeu", system-ui, sans-serif`;
      couper(nom, cw - 8).forEach((l, k) => {
        const tw = ctx.measureText(l).width;
        if (choisi) { ctx.fillStyle = "#1d4fd8"; ctx.fillRect(cx - tw / 2 - 3, cy + ih + 4 + k * 13, tw + 6, 13); }
        ctx.textAlign = "center";
        if (!choisi) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillText(l, cx + 1, cy + ih + 5 + k * 13); }
        ctx.fillStyle = "#fff";
        ctx.fillText(l, cx, cy + ih + 4 + k * 13);
      });
      if (nom === T.conges && pc.mode === "bureau") {                 // repère discret : le dossier à ouvrir
        ctx.strokeStyle = `rgba(255,211,77,${0.35 + 0.35 * Math.sin(temps * 5)})`; ctx.lineWidth = 2;
        ctx.strokeRect(cx - cw / 2 + 6, cy - 4, cw - 12, rh - 4);
      }
    });
  }
  // fenêtre « Congés MM » (HTML), posée sur la dalle
  function placerConges() {
    const z = pc.zone;
    ui.conges.style.left = `${z.ex + z.ew / 2}px`;
    ui.conges.style.top = `${z.ey + z.eh / 2}px`;
    ui.conges.style.width = `${Math.min(z.ew - 20, 300)}px`;
  }
  // clavier (à l'écran et physique)
  function construireClavier() {
    const rangs = ["azertyuiop", "qsdfghjklm", "wxcvbn"];
    ui.clavier.innerHTML = "";
    rangs.forEach((r, i) => {
      const l = document.createElement("div");
      l.className = "rang";
      for (const c of r) l.appendChild(touche(c.toUpperCase(), () => taper(c)));
      if (i === 2) {
        l.appendChild(touche("⌫", effacer, "large"));
        l.appendChild(touche("OK", validerMdp, "large ok"));
      }
      ui.clavier.appendChild(l);
    });
  }
  function touche(txt, f, cls) {
    const b = document.createElement("button");
    b.className = "touche" + (cls ? " " + cls : "");
    b.dataset.sansClic = "";               // le clic est joué par l'action (clavier physique aussi)
    b.textContent = txt;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); f(); });
    return b;
  }
  function taper(c) { if (pc.actif && pc.saisie.length < LETTRES_MDP.length) { pc.saisie += c; SONS.clic(); } }
  function effacer() { if (pc.actif) { pc.saisie = pc.saisie.slice(0, -1); SONS.clic(); } }
  function clavierPC(e) {
    if (e.repeat && e.key !== "Backspace") return;
    if (pc.mode === "verrou" && pc.actif) {
      const k = sansAccent(e.key || "");
      if (/^[a-z]$/.test(k)) { taper(k); e.preventDefault(); }
      else if (e.key === "Backspace") { effacer(); e.preventDefault(); }
      else if (e.key === "Enter") { validerMdp(); e.preventDefault(); }
    } else if (pc.mode === "conges") {
      if (e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "+") { changerJours(1); e.preventDefault(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "-") { changerJours(-1); e.preventDefault(); }
      else if (e.key === "Enter") { validerConges(); e.preventDefault(); }
    }
  }
  function validerMdp() {
    if (!pc.actif || !pc.saisie) return;
    SONS.clic();
    if (pc.saisie === LETTRES_MDP) { pc.actif = false; pc.ok = true; return; }
    pc.erreurs++;
    pc.secoue = temps + 0.45;
    pc.rate = temps + 1.6;
    pc.saisie = "";
    if (pc.erreurs === 3) direEcran(T.mdp_indice, "pensee", 3.2);
    else direEcran(hasard(T.mdp_rate), "", 1.8);
  }
  function pcClic(e) {
    if (pc.mode !== "bureau" || !pc.ouvrable) return;
    const z = ecran.getBoundingClientRect(), x = e.clientX - z.left, y = e.clientY - z.top;
    const ic = pc.icones.find((i) => x >= i.x0 && x <= i.x1 && y >= i.y0 && y <= i.y1);
    if (!ic) return;
    SONS.clic();
    if (ic.nom === T.conges) { pc.mode = "conges"; afficherConges(); }
    else direEcran(ic.nom === "Facturation" ? "Pas le temps de regarder ça." : "Pas ce dossier-là.", "", 1.6);
  }
  function afficherConges() {
    pc.n = 0;
    ui.congesVal.textContent = "0";
    ui.conges.hidden = false;
    consigne("");
    direEcran(T.conges_pensee, "pensee", 2.6);
  }
  function changerJours(d) {
    if (pc.mode !== "conges" || pc.valide) return;
    SONS.clic();
    pc.n = Math.max(0, Math.min(MM_MAX, pc.n + d));
    ui.congesVal.textContent = String(pc.n);
    if (pc.n === MM_MAX && !pc.b30) { pc.b30 = true; direEcran(T.conges_30, "", 2); }
  }
  function validerConges() {
    if (pc.mode !== "conges" || pc.valide) return;
    SONS.clic();
    pc.valide = true;
    etat.mm = pc.n;
  }
  for (const b of [ui.congesPlus, ui.congesMoins, ui.congesOk]) b.dataset.sansClic = "";
  ui.congesPlus.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); changerJours(1); });
  ui.congesMoins.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); changerJours(-1); });
  ui.congesOk.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); validerConges(); });

  // ---------------- le tas de post-it (on les écarte au doigt ou à la souris) ----------------
  const pi = { liste: [], prise: null, trouve: false, s: 100 };
  const COULEURS_POSTIT = ["#fff27a", "#ffb3c7", "#9fe3ff", "#b6f59a", "#ffc77a", "#fff6a8"];
  function initPostits() {
    const W = largeur, H = hauteur, s = Math.round(Math.min(W * 0.36, 128)), cx = W / 2, cy = H * 0.5;
    pi.s = s;
    const autres = T.postits.slice(0, -1).sort(() => Math.random() - 0.5);
    const cible = T.postits[T.postits.length - 1];
    const n = T.postits.length;
    pi.liste = [];
    for (let z = 0; z < n; z++) {
      const estCible = z === 1;                                   // vers le bas du tas
      const texte = estCible ? cible : autres.pop();
      const r = estCible ? s * 0.12 : s * (0.25 + 0.55 * Math.random());
      const a = Math.random() * Math.PI * 2;
      pi.liste.push({ texte, cible: estCible, z, x: cx + Math.cos(a) * r * 1.1, y: cy + Math.sin(a) * r,
        a: (Math.random() - 0.5) * 0.6, c: COULEURS_POSTIT[z % COULEURS_POSTIT.length], vol: null });
    }
  }
  function postitSous(x, y) {
    const s = pi.s;
    let mieux = null;
    for (const p of pi.liste) {
      if (p.vol) continue;
      const dx = x - p.x, dy = y - p.y, c = Math.cos(-p.a), si = Math.sin(-p.a);
      const lx = dx * c - dy * si, ly = dx * si + dy * c;
      if (Math.abs(lx) <= s / 2 && Math.abs(ly) <= s / 2 && (!mieux || p.z > mieux.z)) mieux = p;
    }
    return mieux;
  }
  const posEcran = (e) => { const z = ecran.getBoundingClientRect(); return [e.clientX - z.left, e.clientY - z.top]; };
  function postitPrendre(e) {
    if (etat.phase !== "ecran" || pi.trouve) return;
    const [x, y] = posEcran(e), p = postitSous(x, y);
    if (!p) return;
    e.preventDefault();
    pi.prise = { p, id: e.pointerId, dx: x - p.x, dy: y - p.y, x0: p.x, y0: p.y };
    p.z = Math.max(...pi.liste.map((q) => q.z)) + 1;              // remonte sur le dessus pendant qu'on le tient
  }
  function postitBouger(e) {
    const pr = pi.prise;
    if (!pr || e.pointerId !== pr.id) return;
    const [x, y] = posEcran(e);
    pr.p.x = x - pr.dx; pr.p.y = y - pr.dy;
  }
  function postitLacher(e) {
    const pr = pi.prise;
    if (!pr || e.pointerId !== pr.id) return;
    pi.prise = null;
    const p = pr.p, d = Math.hypot(p.x - pr.x0, p.y - pr.y0);
    if (p.cible) { p.z = -1; return; }                              // l'indice ne s'envole pas
    if (d > 18) {                                                   // il s'envole sur le côté
      const sx = p.x < largeur / 2 ? -1 : 1;
      p.vol = { vx: sx * 900, vy: (p.y - pr.y0) * 2, va: sx * 6 };
    }
  }
  function majPostits(dt) {
    for (const p of pi.liste) {
      if (!p.vol) continue;
      p.x += p.vol.vx * dt; p.y += p.vol.vy * dt; p.a += p.vol.va * dt;
    }
    pi.liste = pi.liste.filter((p) => !p.vol || (p.x > -pi.s && p.x < largeur + pi.s));
    if (pi.trouve) return;
    // l'indice est trouvé quand plus aucun post-it ne le recouvre
    const c = pi.liste.find((p) => p.cible);
    const couvert = pi.liste.some((p) => !p.cible && !p.vol && p.z > c.z && Math.hypot(p.x - c.x, p.y - c.y) < pi.s * 0.9);
    if (!couvert) { pi.trouve = true; etat.postitTrouve = true; }
  }
  function dessinerPostits() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur, s = pi.s;
    ctx.fillStyle = "#b98a55"; ctx.fillRect(0, 0, W, H);                 // dessus du bureau d'Arnaud
    for (let y = 0; y < H; y += 18) { ctx.fillStyle = "rgba(90,56,24,.13)"; ctx.fillRect(0, y, W, 3); }
    for (const p of [...pi.liste].sort((a, b) => a.z - b.z)) {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = "rgba(40,24,8,.28)"; ctx.fillRect(-s / 2 + 3, -s / 2 + 4, s, s);
      ctx.fillStyle = p.c; ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = "rgba(0,0,0,.06)"; ctx.fillRect(-s / 2, -s / 2, s, s * 0.16);
      if (p.cible && pi.trouve) { ctx.strokeStyle = `rgba(255,80,60,${0.6 + 0.4 * Math.sin(temps * 6)})`; ctx.lineWidth = 3; ctx.strokeRect(-s / 2, -s / 2, s, s); }
      ctx.fillStyle = "#2a2430";
      const f = Math.max(10, Math.round(s * 0.115));
      ctx.font = `600 ${f}px "Inter Jeu", system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const l = couper(p.texte, s * 0.84);
      l.forEach((t, i) => ctx.fillText(t, 0, (i - (l.length - 1) / 2) * f * 1.2 + s * 0.05));
      ctx.restore();
    }
  }


  // =====================================================================================
  // ---------------- déroulé ----------------
  // =====================================================================================
  function plan(nom) {
    etat.plan = nom;
    for (const c of [...corps]) if (c.startsWith("plan-")) corps.remove(c);
    corps.add("plan-" + nom);
    corps.toggle("cinema", etat.phase === "cine" && nom === "carte");
  }
  // jaquette : on peut passer une fois qu'elle a fini de tourner
  const passerJaquette = () => { if (etat.plan === "jaquette" && temps > jaquette.t0 + 1.8) jaquette.passer = true; };
  addEventListener("keydown", passerJaquette);
  addEventListener("pointerdown", passerJaquette);
  async function montrerJaquette(im, tenue) {
    jaquette.im = im;
    jaquette.passer = false;
    SONS.musique("theme_agents", { fondu: 0.6, reprise: false });   // thème de Mich et Jean-Mich dès la 1re jaquette
    plan("jaquette");
    jaquette.t0 = temps;
    await fondre(0, 0.3);
    await attendre(1.8);
    await Promise.race([attendre(tenue), quand(() => jaquette.passer)]);
  }
  // fondu au noir, changement de plan, retour
  async function enchainer(f, d = 0.4) {
    await fondre(1, d);
    await f();
    await fondre(0, d);
  }
  const vers = (p, pt, v) => {
    const ch = cheminSouple(cartes[p.niveau], [p.x, p.y], pt);
    if (!ch) console.warn("Pas de chemin pour", PRENOM(p.num), [p.x, p.y], "->", pt);
    return parcourir(p, ch || [pt], v || VITESSE);
  };
  const qui = (num) => (num === JM ? jm : num === MICHEL ? mi : perso(num));

  async function sceneTitre() {
    plan("horloge");
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // la 2CV cabossée rentre au garage, Alexandre K file à son bureau, l'huile s'étale
  async function sceneGarage() {
    entrer("rdc", ...ENTREE.jm, "gauche");
    jm.etat = mi.etat = "absent";
    cam.cible = { x: 320, y: 1860 };
    cam.colle = true;
    plan("carte");
    phase("cine");
    await fondre(0, 1.2);
    modifier();
    await attendre(1);
    await animer(porteGarage, "p", 1, 1.1);
    cvRdc.visible = true;
    cvRdc.fume = true;
    await animer(cvRdc, "y", CV_RDC[1], 4.2);
    await attendre(0.6);
    animer(porteGarage, "p", 0, 1.1);
    flaque.croit = true;
    // Alexandre K sort côté gauche, sans un mot, et rentre à son bureau
    Object.assign(alexK, { niveau: "rdc", x: SORTIE_CV[0], y: SORTIE_CV[1], dir: "haut", etat: "", alpha: 0 });
    await animer(alexK, "alpha", 1, 0.3);
    (async () => {
      // son bureau (RDC 9.2) : approche par le couloir au-dessus du bureau, puis sa place
      const pk = perso(ALEX_K).poste;
      await vers(alexK, [pk.x, pk.y - 22], 1.3 * VITESSE);
      await parcourir(alexK, [[pk.x, pk.y]], VITESSE);
      alexK.etat = "absent";
      perso(ALEX_K).etat = "poste";
    })();
    await attendre(2.2);
    await sceneArrivee();
  }

  // Jean-Michel et Michel arrivent du boulevard (Michel porte le pack de bières)
  async function sceneArrivee() {
    Object.assign(jm, { niveau: "rdc", x: 700, y: TROTTOIR[0][1], dir: "gauche", etat: "" });
    Object.assign(mi, { niveau: "rdc", x: 744, y: TROTTOIR[0][1] + 6, dir: "gauche", etat: "", tient: "pack" });
    const a = parcourir(jm, [...TROTTOIR.slice(1), ENTREE.jm], VITESSE);
    const b = parcourir(mi, [[340, 1996], [236, 1982], ENTREE.mi], VITESSE);
    await quand(() => jm.x < 470);
    for (const [num, texte] of T.garage) await dire(qui(num), texte, 1.4 + texte.length * 0.045);
    cvRdc.fume = false;
    await Promise.all([a, b]);
    jm.dir = "droite"; mi.dir = "gauche";
    await attendre(0.4);
    await ouvrirDialogue(T.briefing, MICHEL);
    await fondre(1, 0.5);
    await montrerJaquette(imJaq1, 4.5);
    await fondre(1, 0.5);
    await sceneAccueil();
  }

  // accueil : Christina ; Michel part voir la « nouvelle déco », on prend Jean-Michel
  async function sceneAccueil() {
    plan("carte");
    cam.cible = null;
    phase("cine");
    Object.assign(jm, { niveau: "rdc", x: ENTREE.jm[0], y: ENTREE.jm[1] - 40, dir: "haut", etat: "" });
    Object.assign(mi, { niveau: "rdc", x: ENTREE.mi[0], y: ENTREE.mi[1] - 34, dir: "haut", etat: "", tient: "pack" });
    entrer("rdc", jm.x, jm.y, "haut");
    cam.colle = true;
    await fondre(0, 0.5);
    await Promise.all([vers(jm, ACCUEIL.jm), attendre(0.3).then(() => vers(mi, ACCUEIL.mi))]);
    const c = perso(CHRISTINA);
    jm.dir = mi.dir = "droite";
    c.dir = "gauche";
    await attendre(0.3);
    await ouvrirDialogue(T.christina, CHRISTINA);
    c.dir = c.poste.dir;
    phase("libre");
    etat.etape = "monter";
    consigne(T.consigne_monter, 5);
    await vers(mi, DANS_ARNAUD);
    mi.dir = "gauche";
    murer(cartes.rdc, BLOC_ARNAUD, 1);
  }

  function debutInfiltration() {
    etat.etape = "infiltration";
    phase("jeu");
    majCompteur();
    consigne(T.consigne, 5);
  }

  // 1er appel de Michel (après 3 essais) : on passe dans le bureau d'Arnaud
  async function sceneAppel1() {
    await quand(() => !dlg && !jm.geste && !transition && etat.plan === "carte");
    phase("cine");
    await attendre(0.5);
    await ouvrirDialogue(T.appel1, MICHEL, MICHEL);
    await fondre(1, 0.6);
    await sceneMichel1();
  }
  function prendre(p) {
    joueur = p;
    entrer(p.niveau, p.x, p.y, p.dir);
    cam.cible = null;
    cam.colle = true;
  }
  async function sceneMichel1() {
    etat.etape = "michel1";
    ui.compteur.classList.remove("visible");
    Object.assign(mi, { niveau: "rdc", x: DANS_ARNAUD[0], y: DANS_ARNAUD[1], dir: "gauche", etat: "", tient: null });
    murer(cartes.rdc, BLOC_ARNAUD, 1);
    prendre(mi);
    plan("carte");
    phase("cine");
    await fondre(0, 0.6);
    await dire(mi, T.deco, 2);
    phase("libre");
    consigne(T.consigne_michel, 5);
  }

  // le PC d'Arnaud : verrouillé
  async function scenePC() {
    if (etat.pcVu) return;
    etat.pcVu = true;
    phase("ecran");
    await enchainer(() => { pc.mode = "verrou"; pc.actif = false; plan("pc"); }, 0.3);
    await direEcran(T.pc, "", 2);
    await direEcran(T.pc_pensee, "pensee", 2.6);
    await enchainer(() => plan("carte"), 0.3);
    await dire(mi, T.postit_pensee, 3, "pensee");
    phase("libre");
  }

  // le tas de post-it (gros plan) : on les écarte jusqu'à l'indice
  async function scenePostits() {
    if (etat.postitTrouve || etat.plan !== "carte") return;
    phase("ecran");
    await enchainer(() => { initPostits(); plan("postits"); }, 0.3);
    consigne(T.consigne_postit);
    await quand(() => etat.postitTrouve);
    consigne("");
    await attendre(0.4);
    await direEcran(T.postit_trouve[0], "", 2.2);
    await direEcran(T.postit_trouve[1], "pensee", 2);
    await enchainer(() => plan("carte"), 0.3);
    phase("cine");
    await ouvrirDialogue(T.appel2, JM, JM);
    await fondre(1, 0.6);
    await sceneInfo();
  }

  // Jean-Michel cherche ce qu'Arnaud aime manger
  async function sceneInfo() {
    etat.etape = "info";
    etat.depots = false;
    prendre(jm);
    plan("carte");
    phase("jeu");
    majCompteur();
    await fondre(0, 0.6);
    consigne(T.consigne_info, 5);
    dire(jm, T.pense_camille, 2.6, "pensee");
  }
  async function sceneCamille(c) {
    if (etat.etape !== "info" || dlg) return;
    etat.etape = "info2";
    phase("cine");
    consigne("");
    jm.dir = versDir(c.x - jm.x, c.y - jm.y);
    c.dir = versDir(jm.x - c.x, jm.y - c.y);
    await ouvrirDialogue(T.camille, CAMILLE);
    c.dir = c.poste.dir;
    await attendre(0.4);
    await ouvrirDialogue(T.appel3, MICHEL, MICHEL);
    await fondre(1, 0.6);
    await sceneMdp();
  }

  // Michel tape le mot de passe, puis règle les jours MM
  async function sceneMdp() {
    etat.etape = "michel2";
    ui.compteur.classList.remove("visible");
    prendre(mi);
    phase("ecran");
    Object.assign(pc, { mode: "verrou", actif: true, saisie: "", ok: false, valide: false });
    plan("pc");
    corps.add("saisie");
    await fondre(0, 0.5);
    consigne(T.consigne_mdp);
    direEcran(T.mdp_pensee, "pensee", 3);
    await quand(() => pc.ok);
    corps.remove("saisie");
    consigne("");
    await direEcran(T.mdp_trouve, "", 2);
    pc.mode = "bureau";
    pc.ouvrable = true;
    consigne(T.consigne_conges);
    await quand(() => etat.mm !== null);
    pc.ouvrable = false;
    const n = etat.mm, s = scoreMM(n);
    modifier({ ca: s, amb: s });
    await direEcran(n === 7 ? T.conges_7 : n < 7 ? T.conges_moins : n <= 12 ? T.conges_8_12 : T.conges_13, "", 2.6);
    ui.conges.hidden = true;
    pc.mode = "bureau";
    await enchainer(() => plan("carte"), 0.4);
    phase("cine");
    await ouvrirDialogue(T.appel4, JM, JM);
    await fondre(1, 0.6);
    await sceneSuite();
  }

  // retour à Jean-Michel pour les derniers dossiers ; Michel disparaît jusqu'à la salle de pause
  async function sceneSuite() {
    etat.etape = "suite";
    etat.depots = true;
    mi.etat = "absent";
    murer(cartes.rdc, BLOC_ARNAUD, 0);
    prendre(jm);
    plan("carte");
    phase("jeu");
    majCompteur();
    await fondre(0, 0.6);
    consigne(T.consigne, 4);
    if (restantes().length === 1) attendre(2).then(sceneRuee);
    else if (!restantes().length) attendre(1).then(sceneChampLibre);
  }

  // « J'AI RAMENÉ DES BIÈÈÈÈRES ! » : tout l'étage descend, le dernier bureau est libre
  async function sceneRuee() {
    if (etat.ruee) return;
    await quand(() => !dlg && !jm.geste && !transition && etat.plan === "carte");
    etat.ruee = true;
    phase("cine");
    jm.secousse = temps + 1.6;
    ui.cri.textContent = T.cri;
    ui.cri.classList.add("visible");
    await attendre(2.4);
    ui.cri.classList.remove("visible");
    const esc = cartes.etage.d.escalier, bas = [esc.x + esc.r + 14, esc.y];
    murer(cartes.etage, BLOC_GUILLAUME, 0);
    const partants = collegues.filter((c) => c.niveau === "etage" && c.etat === "poste");
    const chemins = new Map(partants.map((c) => [c, cheminSouple(cartes.etage, [c.x, c.y], bas)]));
    for (const [c, ch] of chemins) if (!ch) console.warn("Pas de chemin vers l'escalier pour", PRENOM(c.num));
    murer(cartes.etage, BLOC_GUILLAUME, 1);
    partants.forEach((c, i) => {
      attendre(i * 0.25).then(async () => {
        if (T.ruee[c.num]) dire(c, T.ruee[c.num], 2);
        c.etat = "court";
        await parcourir(c, chemins.get(c) || [bas], 2.2 * VITESSE);
        c.etat = "parti";
      });
    });
    await attendre(1.2);
    phase("jeu");
    consigne(T.consigne_dernier, 4);
    if (!restantes().length) attendre(1).then(sceneChampLibre);
  }

  // dernier dossier posé : direction la salle de pause
  async function sceneChampLibre() {
    if (etat.etape === "pause") return;
    etat.etape = "pause";
    etat.ruee = true;
    ui.compteur.classList.remove("visible");
    phase("cine");
    await dire(jm, T.champ_libre, 2);
    await dire(jm, T.biere, 2.6);
    installerPause();
    phase("libre");
    consigne(T.consigne_pause, 5);
  }
  function installerPause() {
    for (const [num, x, y, dir] of AUTOUR) {
      const c = qui(num);
      Object.assign(c, { niveau: "rdc", x, y, dir, chemin: [], bouge: false, etat: num === MICHEL ? "" : "poste" });
      if (num === MICHEL) c.tient = null;
      else c.poste = { niveau: "rdc", x, y, dir };
    }
  }
  function prendreBiere() {
    if (etat.bierePrise) return;
    etat.bierePrise = true;
    jm.tient = "bouteille";
    scenePause();
  }
  async function scenePause() {
    phase("cine");
    consigne("");
    await dire(jm, T.prendre, 1.8);
    const marc = perso(MARC), chrys = perso(CHRYSTELLE);
    for (let i = 0; i < 6; i++)
      attendre(i * 0.5).then(() => coeurs.push({ x: (marc.x + chrys.x) / 2 - 12 + Math.random() * 8, y: (marc.y + chrys.y) / 2 - 50, t: 0 }));
    for (const [num, texte] of T.pause) await dire(qui(num), texte, 1.6 + texte.length * 0.045, "petite");
    await attendre(0.3);
    const tous = [jm, mi, ...collegues.filter((c) => c.niveau === "rdc" && c.etat === "poste")];
    tous.forEach((q, i) => attendre(i * 0.08).then(() => dire(q, T.sante, 2, "petite")));
    await attendre(2.6);
    // regard complice
    jm.dir = versDir(mi.x - jm.x, mi.y - jm.y);
    mi.dir = versDir(jm.x - mi.x, jm.y - mi.y);
    await attendre(0.5);
    jm.eclat = temps + 1.2;
    await attendre(1.4);
    lunettes = true;
    await ouvrirDialogue(T.complices, MICHEL);
    lunettes = false;
    await fondre(1, 1);
    await sceneFin();
  }

  async function sceneFin() {
    etat.etape = "fin";
    cacherBulles();
    consigne("");
    await montrerJaquette(imJaq2, 6);
    phase("fin");
    corps.add("fin-jaquette");
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Dossiers posés : ${etat.poses} / 6<br>Fois vu : ${etat.vus}<br>` +
      `Jours MM : ${etat.mm === null ? "–" : etat.mm}<br>` +
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  // ---------------- raccourcis de test (?depuis=) ----------------
  function apresGarage() {
    cvRdc.visible = true;
    cvRdc.y = CV_RDC[1];
    flaque.r = 1;
    alexK.etat = "absent";
    perso(ALEX_K).etat = "poste";
  }
  // essais déjà faits : [num, "pose" | "vu"]
  function essaisFaits(l) {
    for (const [num, r] of l) {
      perso(num).essai = r;
      etat.essais++;
      if (r === "pose") { etat.poses++; jauges.ca.v += CA_DOSSIER; } else { etat.vus++; jauges.amb.v -= AMB_VU; }
    }
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
  }
  const ARRIVEE_ETAGE = () => { const e = cartes.etage.d.escalier; return [e.x + e.r + 14, e.y]; };
  const TROIS = [[CAMILLE, "pose"], [ALEXANDRE, "vu"], [HELENA, "pose"]];

  async function demarrer() {
    redimensionner();
    const nums = [JM, ALEXANDRE, ADELSON, FLORENT, HELENA, MARC, ERIC, ALEX_K, CHRYSTELLE, CHRISTINA, JEREMIE, GUILLAUME, MICHEL, CAMILLE];
    const PORTRAITS = [JM, MICHEL, CHRISTINA, CAMILLE];
    const [marches, ports, ims, action, dodo, zz, ag, j1, j2, garage, lu] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all(PORTRAITS.map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue01_action.png`),
      charger(`${SPRITES}collegue03_dodo.png`),
      charger(`${SPRITES}effet_zz.png`),
      charger(`${SPRITES}agents_sprites.png`),
      charger(`${SPRITES}jaquette1.png`),
      charger(`${SPRITES}jaquette2.png`),
      charger("donnees/rdc_garage_vide.png"),
      Promise.all([JM, MICHEL].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits_lunettes.png`))),
    ]);
    lunettesIm[JM] = lu[0]; lunettesIm[MICHEL] = lu[1];
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    PORTRAITS.forEach((n, i) => { portraits[n] = ports[i]; });
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    actionsIm[JM] = action;
    imDodo = dodo; imZz = zz; imAG = ag; imJaq1 = j1; imJaq2 = j2; imGarage = garage;
    murer(cartes.etage, BLOC_GUILLAUME, 1);
    initFlocons();
    construireClavier();
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    window.__niveau = { etat, jm, mi, collegues, jauges, cam, pc, pi, cvRdc, get joueur() { return joueur; },
      get niveau() { return niv && niv.cle; }, get dlg() { return dlg; }, entrer, parlerA, modifier, chemin, cartes, actions,
      agirProche, cibles, poser, voilaVoila, prendreBiere, dansCone, CIBLES, set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["alerte"]);
    // thème normal jusqu'à la première jaquette, puis celui de Mich et Jean-Mich jusqu'à la fin
    SONS.musique(DEPUIS === "debut" ? "theme_jeu" : "theme_agents");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneGarage(); return; }
    apresGarage();
    plan("carte");
    ecranNoir.v = 1;
    if (DEPUIS === "accueil") { await sceneAccueil(); return; }
    if (DEPUIS === "fin") { essaisFaits([...TROIS, [JEREMIE, "pose"], [ADELSON, "pose"], [FLORENT, "pose"]]); etat.mm = 7; await sceneFin(); return; }
    // Michel dans le bureau d'Arnaud
    Object.assign(mi, { niveau: "rdc", x: DANS_ARNAUD[0], y: DANS_ARNAUD[1], dir: "gauche", etat: "" });
    murer(cartes.rdc, BLOC_ARNAUD, 1);
    if (DEPUIS === "libre") {
      etat.etape = "monter";
      entrer("rdc", ...ACCUEIL.jm, "haut");
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
      return;
    }
    Object.assign(jm, { niveau: "etage", x: ARRIVEE_ETAGE()[0], y: ARRIVEE_ETAGE()[1], dir: "droite" });
    if (DEPUIS === "jeu") { entrer("etage", jm.x, jm.y, "droite"); cam.colle = true; debutInfiltration(); await fondre(0, 0.4); return; }
    essaisFaits(TROIS);
    if (DEPUIS === "michel") { await sceneMichel1(); return; }
    etat.pcVu = etat.postitTrouve = true;
    Object.assign(jm, { x: 212, y: 872, dir: "haut" });
    if (DEPUIS === "camille") { await sceneInfo(); return; }
    if (DEPUIS === "mdp") { await sceneMdp(); return; }
    etat.mm = 7;
    if (DEPUIS === "suite") { Object.assign(jm, { x: 330, y: 760 }); await sceneSuite(); return; }
    if (DEPUIS === "ruee") { essaisFaits([[JEREMIE, "pose"], [ADELSON, "pose"]]); Object.assign(jm, { x: 400, y: 640 }); await sceneSuite(); return; }
    if (DEPUIS === "pause") {
      essaisFaits([[JEREMIE, "pose"], [ADELSON, "pose"], [FLORENT, "pose"]]);
      for (const c of collegues) if (c.niveau === "etage") c.etat = "parti";
      etat.ruee = true;
      entrer("rdc", ...libre(cartes.rdc, ...ARRIVEE_ETAGE()), "droite");
      cam.colle = true;
      phase("cine");
      await fondre(0, 0.4);
      etat.etape = "suite";
      await sceneChampLibre();
    }
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
