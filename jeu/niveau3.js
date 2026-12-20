/*
 * Niveau 3 (9h30) : Chrystelle, « Une aide inattendue ». Scénario de Camille du 2026-12-16
 * (trame, textes et réglages validés dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 9h30 et titre ; Chrystelle à son bureau (RDC 21.8), scores affichés.
 * 2. Trois appels à la suite (écran d'appel entrant, puis dialogue) : Marc (compte-rendu du Rosais),
 *    Camille (concours de ce soir), Guillaume (proposition sans aucune info).
 * 3. Panique, idée, « LYRAAA ! » : Lyra (sa chienne) entre par la porte d'entrée et court jusqu'à
 *    elle ; dialogue gaga ; Lyra monte la garde à sa gauche (21.7).
 * 4. Mini-jeu, 60 s : on contrôle Lyra. Neuf collègues arrivent par vagues (escalier hélicoïdal,
 *    couloir du pôle chantier, porte d'entrée) pour poser un dossier sur le bureau de Chrystelle.
 *    Lyra proche : le collègue recule (bulle de peur). Chaque fuite l'enhardit : il a peur de moins
 *    loin, fuit moins longtemps et revient plus vite. Super pouvoir « Attaque Lyra ! » (recharge
 *    15 s, ambiance -1) : crocs, tous reculent. CA +3 toutes les 10 s ; dossier déposé : CA -6,
 *    bulle, la pile grossit sur le bureau ; le collègue ne revient plus.
 * 5. Temps écoulé : tous retournent à leur poste ; on reprend Chrystelle, Lyra la suit. Chez Marc
 *    (13.2) : dialogue, la carte vire au rose sauf un cœur qui bat autour d'eux, petits cœurs ;
 *    ambiance +2. Le rose s'efface ; Lyra, jalouse, s'en va par la porte d'entrée (se retourne sur
 *    le seuil, flaque de pipi). Fondu lent sur Chrystelle et Marc, fin du niveau (scores).
 *
 * Textes : textes_niveau3.js. Tests : ?depuis=jeu|libre|marc, ?vite=4, ?debug=1, ?tactile=1 ;
 * ?ca=N&amb=N : scores de départ (10 et 10 par défaut, en attendant les codes).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU3;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.1, parseFloat(params.get("vite")) || 1);
  const DEPUIS = params.get("depuis") || "debut";
  const DEBUG = params.has("debug");

  // ---------------- réglages ----------------
  const SPRITES = "../sprites/";
  const SPR_W = 48, SPR_H = 64, PIED_X = 24, PIED_Y = 61;
  const LY_W = 40, LY_H = 36, LY_PX = 20, LY_PY = 33;   // cadre de Lyra (sprites/lyra.py)
  const DEMI_L = 7, HAUT = 6;          // boîte de collision aux pieds (comme jeu.js)
  const VITESSE = 96;                  // 1,5 m/s
  const M = 64;                        // 1 m en px de carte
  const LIGNES = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const CYCLE = [0, 1, 0, 2];
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie", "attaque"];
  const DUREE_LIGNE = 1.2;
  const ZONE_MORTE = 0.18;
  const PORTEE_PERSO = 80;
  const CHRYSTELLE = 9, MARC = 6, CAMILLE = 14, GUILLAUME = 12, CHRISTINA = 10, LYRA = "lyra";

  // scores : points sans borne ; départ à 10 (ou ?ca=&amb= en attendant les codes de sauvegarde)
  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // mini-jeu (réglages de difficulté)
  const DUREE_JEU = 60;                // s
  const TICK_CA = 10, GAIN_CA = 3, PERTE_DEPOT = 6;
  const DELAI_BULLE_DEPOT = 3, DUREE_BULLE_DEPOT = 3.4;   // bulle du collègue 3 s après son dépôt
  const VITESSE_DEPART_LYRA = 170;           // Lyra file vers la sortie (le chemin est long)
  const TAILLE_COEUR = 1.5;                  // cœur rose autour de Chrystelle et Marc
  const VITESSE_LYRA = 128;            // 2 m/s
  // réglages des collègues (exposés pour les tests de difficulté)
  const R = {
    vitesse: 64, bonusVitesse: 6, vitesseMax: 96,  // px/s : 1 m/s, enhardi à chaque fuite, au plus 1,5 m/s
    rayon: 80, rayonPas: 9, rayonMin: 30,          // px de Lyra où ils prennent peur : 1,25 m, puis moins
    fuite: 1.3, fuitePas: 0.18, fuiteMin: 0.55,    // s de recul
    elan: 0.25, elanPas: 0.1, elanMax: 0.8,        // s sans peur après une fuite (il fonce)
    calme: 2,                                      // le pouvoir leur fait perdre 2 de courage
    impatience: 2.5,                               // s d'hésitation devant Lyra avant de s'enhardir
  };
  const VITESSE_FUITE = 110;
  const RECHARGE_POUVOIR = 15, FUITE_POUVOIR = 2.2, DUREE_CROCS = 1.2;
  const PORTEE_DEPOT = 20;             // px d'une place de dépôt : dossier posé
  // zone de Lyra pendant la garde (pas d'étage, pas de pôle chantier, pas de sortie)
  const ZONE_LYRA = { x0: 0, y0: 1096, x1: 640, y1: 1890 };

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_CHRYSTELLE = [487, 1302];      // RDC 21.8, face à son écran
  const GARDE = [440, 1322];                 // 21.7 : à sa gauche, au bout du comptoir
  // places d'où les collègues posent leur dossier, tout autour de Chrystelle (chacun vise la plus
  // éloignée de Lyra quand il repart à l'assaut)
  const DEPOTS = [[440, 1318], [468, 1346], [512, 1350], [546, 1322]];
  const PILE = [452, 1272];                  // pile de dossiers sur le comptoir
  const ENTREE = [196, 2010];                // trottoir devant la porte d'entrée
  const SEUIL = [196, 1928];                 // seuil de la porte d'entrée (flaque)
  const DEHORS = [196, 2075];
  // arrivées des collègues pendant la garde
  const SOURCES = { esc: [183, 1147], nord: [344, 1052], porte: [196, 1996] };
  // [instant (s), n°, source] ; Arnaud, Marc, Christina, Michel et Jean-Michel ne viennent pas
  const VAGUES = [
    [0.5, 11, "esc"],   // Jérémie
    [3, 7, "nord"],     // Eric
    [8, CAMILLE, "esc"],
    [12, 8, "porte"],   // Alexandre K (encore à pied)
    [16, 5, "esc"],     // Héléna
    [22, 4, "esc"],     // Florent
    [24, GUILLAUME, "esc"],
    [30, 2, "esc"],     // Alexandre
    [35, 3, "esc"],     // Adelson
  ];
  // postes de chacun après la garde (et pour Marc et Christina, tout le niveau)
  const POSTES = {
    8: ["rdc", [120, 520], "bas"], 7: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [GUILLAUME]: ["etage", "9.2", "droite"],
    [CAMILLE]: ["etage", "12.2", "droite"], 4: ["etage", "9.9", "bas"], 3: ["etage", "9.7", "bas"],
    11: ["etage", [521, 668], "haut"], 5: ["etage", "13.9", "bas"], 2: ["etage", "15.9", "haut"],
  };

  // ---------------- canevas ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  let dpr = 1, largeur = 0, hauteur = 0, echelle = 2, vueW = 0, vueH = 0, zoomJeu = false;
  function redimensionner() {
    dpr = window.devicePixelRatio || 1;
    largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    hauteur = innerHeight;
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(hauteur * dpr);
    // ~6 m de large, comme jeu.js ; pendant la garde, vue plus large (jusqu'à toute la largeur de la
    // carte, 10 m) pour voir venir les collègues
    const normale = Math.max(2, Math.round(ecran.width / 384));
    echelle = zoomJeu ? Math.max(1, Math.min(normale, Math.ceil(ecran.width / 640))) : normale;
    vueW = ecran.width / echelle;
    vueH = ecran.height / echelle;
  }
  addEventListener("resize", redimensionner);
  function zoomer(v) { zoomJeu = v; redimensionner(); cam.colle = true; }

  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });
  const num2 = (n) => String(n).padStart(2, "0");
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];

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
  const GOUTTE = sprite([
    "..o..",
    ".obo.",
    ".obo.",
    "owbbo",
    "owbbo",
    "obbbo",
    ".ooo.",
  ], { o: "#2f79b8", b: "#7fd0ff", w: "#ffffff" });
  const COEUR = sprite([
    ".rr.rr.",
    "rRwrRRr",
    "rRRRRRr",
    ".rRRRr.",
    "..rRr..",
    "...r...",
  ], { r: "#b8244e", R: "#ff6f9c", w: "#ffd6e4" });
  // dossiers de la pile (10x4), couleurs de chemises cartonnées
  const DOSSIERS = ["#e2c779", "#7fa6d6", "#d6857f", "#8fc98f", "#c8a2d8", "#f0a65a"].map((c) => sprite([
    ".kkkkkkkkk",
    "kccccccccc",
    "kwwwwwwwwk",
    "kddddddddk",
  ], { k: "#3b3a44", c, w: "#fbfbf6", d: "#6b6672" }));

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
    chrono: $("chrono"), appel: $("appel"), vignette: $("vignette"), aideJeu: $("aide-jeu"),
    joystick: $("joystick"), manette: $("manette"), pouvoir: $("pouvoir"),
    dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
    dlgPrec: $("dlg-prec"), dlgSuiv: $("dlg-suiv"), dlgFin: $("dlg-fin"), dlgNum: $("dlg-num"),
    fin: $("fin-niveau"), rejouer: $("rejouer"),
  };
  ui.aideJeu.textContent = T.aide;
  const corps = document.body.classList;
  function phase(nom) {
    etat.phase = nom;
    for (const c of [...corps]) if (c.startsWith("phase-")) corps.remove(c);
    corps.add("phase-" + nom);
    corps.toggle("controle", nom === "libre" || nom === "jeu");
  }
  function consigne(texte) {
    ui.consigne.textContent = texte || "";
    ui.consigne.classList.toggle("visible", !!texte);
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
  // collisions d'une entité contrôlée : Chrystelle (carte + collègues à leur poste) ou Lyra (carte,
  // boîte plus petite, zone de garde)
  function bloque(ent, x, y) {
    if (ent === lyra) {
      const z = ZONE_LYRA;
      if (x < z.x0 || x > z.x1 || y < z.y0 || y > z.y1) return true;
      return bloqueCarte(niv, x, y, 6, 4);
    }
    if (bloqueCarte(niv, x, y)) return true;
    for (const c of collegues)
      if (c.etat === "poste" && c.niveau === niv.cle && Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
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
    // "debut" (appels, arrivée de Lyra), "garde" (mini-jeu), "retour", "marc" (aller voir Marc),
    // "fin" (scène rose, départ de Lyra)
    etape: "debut",
  };
  const joueur = { num: CHRYSTELLE, x: 0, y: 0, dir: "haut", anim: 0, bouge: false, tremble: 0, haut: PIED_Y, niveau: "rdc" };
  const lyra = { x: 0, y: 0, dir: "droite", anim: 0, bouge: false, haut: 30, niveau: "rdc", visible: false,
    chemin: [], vitesse: VITESSE_LYRA, crocs: 0, pleure: false, alpha: 1 };
  let controle = joueur;               // entité pilotée par le joueur
  let collegues = [];
  const planches = {}, actionsIm = {}, portraits = {};
  let imLyra = null, imLyraCrocs = null;
  const gouttes = [], coeurs = [];
  const rose = { v: 0 };               // calque rose de la scène avec Marc (0 à 1)
  const flaque = { r: 0 };             // flaque de Lyra sur le seuil (0 à 1)
  let emettreCoeurs = false;
  const trace = [];                    // trajet récent de Chrystelle, que Lyra suit

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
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
    if (etat.phase === "jeu" && (e.code === "KeyC" || e.code === "Space" || e.code.startsWith("Shift")) && !e.repeat) {
      attaque(); e.preventDefault(); return;
    }
    if (etat.phase === "libre" && (e.code === "KeyE" || e.code === "Enter" || e.code === "Space") && !e.repeat) {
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
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") activerTactile();
    if (e.target.closest && e.target.closest("button")) return;
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    const a = etat.phase === "libre" && !surCommande(e.clientX, e.clientY) ? cibleSous(e.clientX, e.clientY) : null;
    if (a) { e.preventDefault(); agir(a); return; }
    if (!corps.contains("tactile-actif")) return;
    const z = ecran.getBoundingClientRect();
    if (joy.id === null && e.clientX < z.left + z.width * 0.5 && e.clientY > z.top + z.height * 0.45) {
      joy.id = e.pointerId;
      majManette(e.clientX, e.clientY);
      e.preventDefault();
    }
  }, { passive: false });
  addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) majManette(e.clientX, e.clientY); });
  addEventListener("pointerup", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  addEventListener("pointercancel", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  addEventListener("contextmenu", (e) => e.preventDefault());
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); attaque(); });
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
    qui.elBulle.className = "bulle-perso" + (classe ? " " + classe : "") + (zoomJeu ? " petite" : "");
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
      const present = q === lyra ? lyra.visible : !q.etat || !["attente", "parti"].includes(q.etat);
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
  const PRENOM = (id) => (id === LYRA ? "Lyra" : window.PERSOS[id - 1].prenom);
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
    const kd = zoomJeu ? Math.max(2, Math.round(ecran.width / 384)) : echelle;
    const k = Math.max(1, Math.min(Math.round(2 * kd / dpr), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
    ui.dlgG.classList.toggle("vide", !dlg.pnj);
    if (dlg.pnj) portraitStyle(ui.dlgG, dlg.pnj, exprDe("pnj"), k);
    portraitStyle(ui.dlgD, CHRYSTELLE, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : CHRYSTELLE);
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
  // evite = { x, y, r } : disque à contourner (les collègues évitent Lyra)
  function chemin(c, de, vers, evite) {
    const k = 8, W = Math.ceil(c.d.largeur / k), H = Math.ceil(c.d.hauteur / k);
    const id = (x, y) => Math.round(y / k) * W + Math.round(x / k);
    const horsDisque = (x, y) => !evite || Math.hypot(x - evite.x, y - evite.y) >= evite.r;
    const libreCase = (i) => horsDisque((i % W) * k, Math.floor(i / W) * k) && !bloqueCarte(c, (i % W) * k, Math.floor(i / W) * k);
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
      for (let t = 1; t < n; t++) {
        const x = p[0] + (q[0] - p[0]) * t / n, y = p[1] + (q[1] - p[1]) * t / n;
        if (bloqueCarte(c, x, y) || !horsDisque(x, y)) return false;
      }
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
  function aller(e, vers, niveau = "rdc") {
    const c = cartes[niveau];
    e.chemin = chemin(c, [e.x, e.y], vers) || chemin(c, libre(c, Math.round(e.x), Math.round(e.y)), vers) || [vers];
  }

  // ---------------- collègues ----------------
  function initCollegues() {
    const vagues = new Map(VAGUES.map(([t, n, s]) => [n, [t, s]]));
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      const v = vagues.get(num);
      return { num, niveau: n, x, y, dir, haut: PIED_Y, poste: { niveau: n, x, y, dir }, chemin: [], anim: 0,
        bouge: false, etat: v ? "attente" : "poste", arrivee: v ? v[0] : 0, source: v ? v[1] : null,
        courage: 0, alpha: 1, bulleRecente: -1 };
    });
  }
  const marc = () => collegues.find((c) => c.num === MARC);
  function parlerA(c) {
    if (c.etat !== "poste") return;
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === MARC && etat.etape === "marc") { sceneMarc(); return; }
    if (c.num === CHRISTINA) { dire(c, T.christina); return; }
    let i;
    do i = Math.floor(Math.random() * T.rancune.length); while (T.rancune.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.rancune[i]);
  }

  // ---------------- mini-jeu : la garde ----------------
  const mj = { t: 0, actif: false, ticks: 0, depots: 0, recharge: 0, prochainWouf: 0, fini: false };
  const rayon = (c) => Math.max(R.rayonMin, R.rayon - R.rayonPas * c.courage);
  const dureeFuite = (c) => Math.max(R.fuiteMin, R.fuite - R.fuitePas * c.courage);
  const vitesseDe = (c) => Math.min(R.vitesseMax, R.vitesse + R.bonusVitesse * c.courage) * (c.num === 3 ? 0.85 : 1);

  function apparaitre(c) {
    const [x, y] = libre(cartes.rdc, ...SOURCES[c.source]);
    Object.assign(c, { niveau: "rdc", x, y, etat: "approche", alpha: 0, prochaineBulle: temps + 1 + Math.random() * 3 });
    animer(c, "alpha", 1, 0.4);
    viser(c);
  }
  // place de dépôt la plus éloignée de Lyra (un peu de hasard), et chemin pour y aller en
  // contournant Lyra ; si elle barre le passage, chemin direct mais le collègue hésite (bloque)
  function viser(c, garder) {
    if (!garder || !c.cible) {
      let mieux = DEPOTS[0], score = -1e9;
      for (const d of DEPOTS) {
        const v = Math.hypot(d[0] - lyra.x, d[1] - lyra.y) + Math.random() * 30;
        if (v > score) { score = v; mieux = d; }
      }
      c.cible = mieux;
    }
    c.replan = temps + 0.4;
    const evite = { x: lyra.x, y: lyra.y, r: rayon(c) + 10 };
    const prudent = Math.hypot(c.x - lyra.x, c.y - lyra.y) > evite.r && chemin(cartes.rdc, [c.x, c.y], c.cible, evite);
    c.bloque = !prudent;
    if (prudent) c.chemin = prudent; else aller(c, c.cible);
  }
  function effrayer(c, duree, source) {
    c.etat = "fuite";
    c.finFuite = temps + duree;
    c.fuiteDe = source;
    c.chemin = [];
  }
  // pas plus de 2 bulles de collègues à la fois pendant la garde (sauf dépôts et Camille)
  const bullesCollegues = () => collegues.filter((c) => parleurs.has(c) && temps < c.finBulle).length;
  function peurBulle(c) {
    const camille = c.num === CAMILLE;
    if (temps - (c.dernierePeur || -9) < (camille ? 2 : 3)) return;
    if (!camille && bullesCollegues() >= 2) return;
    c.dernierePeur = temps;
    const l = T.peur_perso[c.num];
    dire(c, l && (camille || Math.random() < 0.6) ? hasard(l) : hasard(T.peur), 1.6);
  }
  // recule en s'éloignant d'un point, en glissant le long des murs
  function fuir(c, dt) {
    const [fx, fy] = c.fuiteDe;
    let ax = c.x - fx, ay = c.y - fy;
    const m = Math.hypot(ax, ay) || 1;
    ax /= m; ay /= m;
    const pas = VITESSE_FUITE * dt;
    for (const ang of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) {
      const vx = ax * Math.cos(ang) - ay * Math.sin(ang), vy = ax * Math.sin(ang) + ay * Math.cos(ang);
      if (!bloqueCarte(cartes.rdc, c.x + vx * pas, c.y + vy * pas)) {
        c.x += vx * pas; c.y += vy * pas;
        c.dir = versDir(-vx, -vy);         // recule en regardant la menace
        c.anim += dt * 9; c.bouge = true;
        return;
      }
    }
    c.bouge = false;
  }
  function attaque() {
    if (etat.phase !== "jeu" || dlg || mj.recharge > 0 || !mj.actif) return;
    mj.recharge = RECHARGE_POUVOIR;
    lyra.crocs = DUREE_CROCS;
    SONS.jouer("chien_aboie");
    dire(joueur, T.pouvoir, 1.6, "cri");
    dire(lyra, T.crocs, 1.4, "cri");
    ui.vignette.classList.add("visible");
    setTimeout(() => ui.vignette.classList.remove("visible"), 1000 / VITE);
    modifier({ amb: -1 });
    for (const c of collegues) {
      if (c.etat !== "approche" && c.etat !== "fuite") continue;
      const loin = dist(c, lyra) > 3 * M;
      effrayer(c, FUITE_POUVOIR, loin ? POSTE_CHRYSTELLE : [lyra.x, lyra.y]);
      c.courage = Math.max(0, c.courage - R.calme);
      c.elan = 0;
      if (dist(c, lyra) < 6 * M) peurBulle(c);
    }
  }
  function majGarde(dt) {
    if (mj.actif) {
      mj.t += dt;
      const reste = Math.max(0, DUREE_JEU - mj.t);
      ui.chrono.textContent = `0:${num2(Math.ceil(reste))}`;
      ui.chrono.classList.toggle("urgent", reste <= 10);
      while (mj.ticks < Math.floor(Math.min(mj.t, DUREE_JEU) / TICK_CA)) { mj.ticks++; modifier({ ca: GAIN_CA }); }
      for (const c of collegues) if (c.etat === "attente" && mj.t >= c.arrivee) apparaitre(c);
      if (mj.t >= DUREE_JEU) finGarde();
    }
    if (mj.recharge > 0) mj.recharge = Math.max(0, mj.recharge - dt);
    if (lyra.crocs > 0) lyra.crocs = Math.max(0, lyra.crocs - dt);
    ui.pouvoir.classList.toggle("recharge", mj.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - mj.recharge / RECHARGE_POUVOIR) * 360)}deg`);

    for (const c of collegues) {
      // bulle du dépôt différée (moins de bulles à l'écran pendant la garde)
      if (c.bulleDepot && temps >= c.bulleDepot) {
        c.bulleDepot = 0;
        if (!mj.fini) dire(c, T.depot[c.num], DUREE_BULLE_DEPOT);
      }
      if (c.etat === "approche") {
        if (mj.actif && temps >= (c.elan || 0) && dist(c, lyra) < rayon(c)) {
          effrayer(c, dureeFuite(c), [lyra.x, lyra.y]);
          c.courage++;
          peurBulle(c);
          if (temps >= mj.prochainWouf && Math.random() < 0.5) {
            mj.prochainWouf = temps + 2.5;
            const wouf = Math.random() < 0.5;
            dire(lyra, wouf ? "Wouf !" : "Grrr !", 1);
            SONS.jouer(wouf ? "chien_ouaf" : "chien_grogne", { volume: 0.8 });
          }
          continue;
        }
        if (!c.chemin.length || temps >= c.replan) viser(c, true);
        if (c.bloque && dist(c, lyra) < rayon(c) + 26) {
          // Lyra barre le passage : il hésite, s'impatiente et finit par s'enhardir
          c.bouge = false; c.anim = 0;
          c.dir = versDir(lyra.x - c.x, lyra.y - c.y);
          c.impatience = (c.impatience || 0) + dt;
          if (c.impatience >= R.impatience) { c.impatience = 0; c.courage++; }
        } else suivre(c, dt, vitesseDe(c));
        if (Math.hypot(c.x - c.cible[0], c.y - c.cible[1]) <= PORTEE_DEPOT) deposer(c);
        else if (mj.actif && temps >= c.prochaineBulle && temps >= (c.finBulle || 0)) {
          c.prochaineBulle = temps + 8 + Math.random() * 6;
          if (bullesCollegues() < 2) dire(c, hasard(T.approche), 2.4);
        }
      } else if (c.etat === "fuite") {
        fuir(c, dt);
        if (temps >= c.finFuite) {          // repart à l'assaut, sans peur le temps de prendre son élan
          c.etat = "approche";
          c.elan = temps + Math.min(R.elanMax, R.elan + R.elanPas * c.courage);
          viser(c);
        }
      } else if (c.etat === "depot") {
        c.bouge = false; c.anim = 0;
        if (temps >= c.finDepot) { c.etat = "retour"; aller(c, SOURCES[c.source]); }
      } else if (c.etat === "retour") {
        // arrivé, il attend la fin de sa bulle de dépôt avant de disparaître
        if (suivre(c, dt, R.vitesse * 1.15) && c.alpha >= 1 && !c.bulleDepot && temps >= (c.finBulle || 0)) {
          animer(c, "alpha", 0, 0.35).then(() => { if (c.etat === "retour") c.etat = "parti"; });
        }
      }
    }
  }
  function deposer(c) {
    c.etat = "depot";
    c.chemin = [];
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    c.geste = temps + 0.6;
    c.finDepot = temps + 1.1;
    mj.depots++;
    modifier({ ca: -PERTE_DEPOT });
    c.bulleDepot = temps + DELAI_BULLE_DEPOT;
    joueur.tremble = 0.7;
  }
  function finGarde() {
    mj.actif = false;
    mj.fini = true;
    ui.chrono.classList.remove("visible", "urgent");
    for (const c of collegues)
      if (["approche", "fuite", "depot"].includes(c.etat)) { c.etat = "retour"; aller(c, SOURCES[c.source]); }
    sceneApresGarde();
  }

  // ---------------- Lyra suit Chrystelle (trace de ses pas) ----------------
  function majSuivi(dt) {
    if (!lyra.visible || lyra.chemin.length || lyra.niveau !== joueur.niveau) return;
    const der = trace[trace.length - 1];
    if (!der || Math.hypot(der[0] - joueur.x, der[1] - joueur.y) > 2) trace.push([joueur.x, joueur.y]);
    if (trace.length > 160) trace.shift();
    // point de la trace à ~34 px derrière Chrystelle
    let cible = trace[0], acc = 0;
    for (let i = trace.length - 1; i > 0; i--) {
      acc += Math.hypot(trace[i][0] - trace[i - 1][0], trace[i][1] - trace[i - 1][1]);
      if (acc >= 34) { cible = trace[i - 1]; break; }
    }
    if (!cible || acc < 34) { lyra.bouge = false; lyra.anim = 0; return; }
    const dx = cible[0] - lyra.x, dy = cible[1] - lyra.y, d = Math.hypot(dx, dy);
    if (d < 1.5) { lyra.bouge = false; lyra.anim = 0; return; }
    const v = Math.min(d * 8, VITESSE * 1.6) * dt;
    lyra.x += dx / d * Math.min(v, d); lyra.y += dy / d * Math.min(v, d);
    lyra.dir = versDir(dx, dy);
    lyra.bouge = true; lyra.anim += dt * 11;
  }
  function placerLyraDerriere() {
    trace.length = 0;
    const [x, y] = libre(niv, joueur.x - 20, joueur.y + 6);
    lyra.x = x; lyra.y = y; lyra.niveau = joueur.niveau;
  }

  // ---------------- actions (personnages : on les touche) ----------------
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
    const l = collegues.filter((c) => c.etat === "poste" && c.niveau === niv.cle)
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
    if (lyra.visible && lyra.niveau === niv.cle)
      l.push(["lyra", "Lyra", lyra.x, lyra.y - 14, lyra.y, () => dire(lyra, T.lyra_suit, 1.2), true, lyra]);
    return l;
  }
  function cibleSous(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    const wx = cam.x + (clientX - z.left) * f, wy = cam.y + (clientY - z.top) * f;
    return personnes().find((a) => {
      const e = a[7], h = e === lyra ? 26 : 60, l = e === lyra ? 16 : 14;
      return Math.abs(wx - e.x) <= l && wy >= e.y - h && wy <= e.y + 3;
    });
  }
  ecran.addEventListener("pointermove", (e) => {
    ecran.style.cursor = etat.phase === "libre" && !surCommande(e.clientX, e.clientY) && cibleSous(e.clientX, e.clientY) ? "pointer" : "";
  });
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > PORTEE_PERSO) { info("Trop loin : approche-toi"); return; }
    joueur.dir = versDir(x - joueur.x, sol - joueur.y);
    effet();
  }
  function agirProche() {
    let mieux = null;
    for (const a of personnes()) if (a[7] !== lyra && (!mieux || distance(a[2], a[4]) < distance(mieux[2], mieux[4]))) mieux = a;
    if (mieux) agir(mieux);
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
    const d = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (d > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || d > e.r * 0.45) return;
    escalierArme = false;
    transition = true;
    (async () => {
      await fondre(1, 0.24);
      const autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      placerLyraDerriere();
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
    })();
  }

  // ---------------- cœurs et larmes ----------------
  function majParticules(dt) {
    if (emettreCoeurs && temps >= (majParticules.prochain || 0)) {
      majParticules.prochain = temps + 0.22;
      const qui = Math.random() < 0.5 ? joueur : marc();
      coeurs.push({ x: qui.x + (Math.random() - 0.5) * 26, y: qui.y - 30 - Math.random() * 26, t: 0,
        vie: 1.6 + Math.random() * 0.6, ph: Math.random() * 6 });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 18 * dt; c.x += Math.sin(c.t * 4 + c.ph) * 10 * dt;
      if (c.t > c.vie) coeurs.splice(i, 1);
    }
    if (lyra.pleure && temps >= (majParticules.larme || 0)) {   // larmes de Lyra
      majParticules.larme = temps + 0.16 + Math.random() * 0.12;
      const cote = Math.random() < 0.5 ? -1 : 1;
      gouttes.push({ x: lyra.x + cote * 5, y: lyra.y - 18, vx: cote * (15 + Math.random() * 20), vy: -40 - Math.random() * 30, vie: 0.7 });
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
    }
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majParticules(dt);
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(controle.x, controle.y);
    if (joueur.tremble > 0) joueur.tremble = Math.max(0, joueur.tremble - dt);
    if (etat.etape === "garde" || etat.etape === "retour") majGarde(dt);
    if (lyra.chemin.length) suivre(lyra, dt, lyra.vitesse);
    for (const c of collegues) if (c.chemin.length && c.etat === "poste") suivre(c, dt, VITESSE);

    const ent = controle;
    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      ent.bouge = m > 0;
      const v = ent === lyra ? VITESSE_LYRA : VITESSE;
      if (ent.bouge) {
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = ent.dir === "gauche" || ent.dir === "droite";
        if (horiz || (!vert && actuelleH)) ent.dir = vx < 0 ? "gauche" : "droite";
        else ent.dir = vy < 0 ? "haut" : "bas";
        deplacer(ent, vx * v * dt, vy * v * dt);
        ent.anim += dt * (ent === lyra ? 11 : 7.5) * Math.min(1, m + 0.25);
      } else ent.anim = 0;
      if (ent === joueur) verifierEscalier();
    } else if (!lyra.chemin.length || ent !== lyra) { ent.bouge = false; ent.anim = 0; }
    if (controle === joueur && etat.phase === "libre") majSuivi(dt);
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") dessinerCarte();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ecranNoir.v > 0) { ctx.fillStyle = `rgba(0,0,0,${ecranNoir.v})`; ctx.fillRect(0, 0, ecran.width, ecran.height); }
  }

  function dessinerHorloge() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#1f2030";
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8 * dpr) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * (1 - y / H)})`;
      ctx.fillRect(0, y, W, 4 * dpr);
    }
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

  // caméra centrée sur sa cible (glissement doux), bornée à la carte
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || controle;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const ox = e.cx !== undefined ? e.cx : e.x, oy = e.cy !== undefined ? e.cy : e.y - (e === lyra ? 14 : 28);
    const tx = borne(ox - vueW / 2, d.largeur, vueW), ty = borne(oy - vueH / 2, d.hauteur, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    cam.x = Math.round(cam.fx * echelle) / echelle;
    cam.y = Math.round(cam.fy * echelle) / echelle;
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    if (DEBUG) dessinerDebug();
    if (niv.cle === "rdc" && flaque.r > 0) {          // flaque de Lyra sur le seuil
      ctx.fillStyle = "rgba(236, 214, 84, .78)";
      ctx.beginPath(); ctx.ellipse(SEUIL[0] + 2, SEUIL[1] + 4, 11 * flaque.r, 4.5 * flaque.r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255, 246, 190, .7)";
      ctx.fillRect(Math.round(SEUIL[0] - 3 * flaque.r), Math.round(SEUIL[1] + 2), Math.max(1, Math.round(3 * flaque.r)), 1);
    }

    // entités triées par profondeur (pieds) ; après chacune, les calques d'objets devant elle
    const ents = [{ y: joueur.y, dessin: dessinerJoueur }];
    if (lyra.visible && lyra.niveau === niv.cle) ents.push({ y: lyra.y, dessin: dessinerLyra });
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "attente" && c.etat !== "parti") ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    if (niv.cle === "rdc" && mj.depots) ents.push({ y: 1290, dessin: dessinerPile });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const [px, py, w, h] = e.dessin();
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    for (const g of gouttes) {
      ctx.globalAlpha = Math.min(1, g.vie / 0.3);
      ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
    }
    ctx.globalAlpha = 1;
    if (rose.v > 0) dessinerRose();
    for (const c of coeurs) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.vie - c.t) / 0.5, c.t / 0.2));
      ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    }
    ctx.globalAlpha = 1;
    if (etat.etape === "garde" && mj.actif) dessinerFleches();
    majBulles();
  }

  function dessinerJoueur() {
    const pl = planches[CHRYSTELLE];
    const dx = joueur.tremble > 0 ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y;
    const col = joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
    ctx.drawImage(pl, col * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerLyra() {
    let x = Math.round(lyra.x) - LY_PX;
    const y = Math.round(lyra.y) - LY_PY;
    ctx.globalAlpha = lyra.alpha;
    if (lyra.crocs > 0) {                 // crocs : gueule ouverte, tremblement
      x += Math.floor(temps * 28) % 2 ? 1 : -1;
      const col = Math.floor(temps * 8) % 2;
      ctx.drawImage(imLyraCrocs, col * LY_W, LIGNES[lyra.dir] * LY_H, LY_W, LY_H, x, y, LY_W, LY_H);
    } else {
      const col = lyra.bouge ? CYCLE[Math.floor(lyra.anim) % 4] : 0;
      SONS.pas(lyra, col, lyra.x, lyra.y, { volume: 0.08 });     // petites pattes
      ctx.drawImage(imLyra, col * LY_W, LIGNES[lyra.dir] * LY_H, LY_W, LY_H, x, y, LY_W, LY_H);
    }
    ctx.globalAlpha = 1;
    return [x, y, LY_W, LY_H];
  }
  function dessinerCollegue(c) {
    let x = Math.round(c.x) - PIED_X;
    const y = Math.round(c.y) - PIED_Y;
    ctx.globalAlpha = c.alpha;
    if (c.etat === "fuite") x += Math.floor(temps * 26) % 2 ? 1 : -1;     // tremble de peur
    if (c.geste && temps < c.geste && actionsIm[c.num])                    // pose le dossier
      ctx.drawImage(actionsIm[c.num], SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    else {
      const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
      if (c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y, { volume: 0.16 });
      ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    }
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  // pile de dossiers sur le comptoir : grossit et penche
  function dessinerPile() {
    const n = mj.depots;
    let haut = PILE[1];
    for (let i = 0; i < n; i++) {
      const pen = Math.round(0.28 * Math.pow(i, 1.35)) * (i % 2 ? 1 : 1);
      ctx.drawImage(DOSSIERS[i % DOSSIERS.length], PILE[0] - 5 + pen + (i % 3 === 1 ? -1 : 0), PILE[1] - i * 3);
      haut = PILE[1] - i * 3;
    }
    return [PILE[0] - 6, haut, 16, PILE[1] - haut + 4];
  }
  // calque rose (70 %) sauf un cœur qui bat autour de Chrystelle et Marc
  function dessinerRose() {
    const m = marc();
    const cx = (joueur.x + m.x) / 2, cy = (joueur.y + m.y) / 2 - 30;
    const s = TAILLE_COEUR * (Math.max(36, Math.hypot(joueur.x - m.x, joueur.y - m.y) / 2 + 34) / 16) * (1 + 0.06 * Math.sin(temps * 2 * Math.PI * 1.1));
    ctx.fillStyle = `rgba(255, 150, 200, ${0.7 * rose.v})`;
    ctx.beginPath();
    ctx.rect(cam.x - 2, cam.y - 2, vueW + 4, vueH + 4);
    for (let i = 0; i <= 64; i++) {
      const t = i / 64 * 2 * Math.PI;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      if (i === 0) ctx.moveTo(cx + hx * s, cy + hy * s); else ctx.lineTo(cx + hx * s, cy + hy * s);
    }
    ctx.closePath();
    ctx.fill("evenodd");
  }
  // flèches au bord de l'écran vers les collègues hors champ
  function dessinerFleches() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = ecran.width, H = ecran.height, mg = 18 * dpr, t = 9 * dpr;
    for (const c of collegues) {
      if (c.etat !== "approche" && c.etat !== "fuite") continue;
      const sx = (c.x - cam.x) * echelle, sy = (c.y - 30 - cam.y) * echelle;
      if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
      const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((W / 2 - mg) / Math.abs(dx || 1e-6), (H / 2 - mg) / Math.abs(dy || 1e-6));
      const px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(a);
      ctx.fillStyle = c.etat === "fuite" ? "rgba(255, 210, 90, .85)" : "rgba(235, 70, 55, .92)";
      ctx.strokeStyle = "rgba(20, 20, 30, .9)"; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(-t, -t * 0.8); ctx.lineTo(-t * 0.5, 0); ctx.lineTo(-t, t * 0.8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    if (etat.etape === "garde") {
      ctx.strokeStyle = "rgba(255,255,0,.6)";
      for (const k of collegues) if (k.etat === "approche") { ctx.beginPath(); ctx.arc(k.x, k.y, rayon(k), 0, 7); ctx.stroke(); }
      ctx.strokeStyle = "rgba(0,255,0,.8)";
      for (const p of DEPOTS) { ctx.beginPath(); ctx.arc(p[0], p[1], PORTEE_DEPOT, 0, 7); ctx.stroke(); }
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

  async function sceneAppels() {
    entrer("rdc", ...POSTE_CHRYSTELLE, "haut");
    etat.plan = "carte";
    cam.colle = true;
    phase("cine");
    await fondre(0, 1.2);
    modifier();                           // scores de départ, qui remontent et disparaissent
    await attendre(DUREE_JAUGES + 0.8);
    for (const a of T.appels) {
      ui.appel.querySelector("small").textContent = T.appel;
      ui.appel.querySelector("b").textContent = PRENOM(a.qui);
      ui.appel.querySelector("em").textContent = T.sonnerie;
      ui.appel.classList.remove("decroche");
      ui.appel.hidden = false;
      joueur.tremble = 0.4;
      const sonnerie = SONS.jouer("sonnerie", { volume: 0.8 });
      await attendre(1.8);
      sonnerie.arreter(0.15);
      ui.appel.classList.add("decroche");
      ui.appel.querySelector("em").textContent = "";
      await ouvrirDialogue(a.repliques, a.qui);
      ui.appel.hidden = true;
      await attendre(0.7);
    }
    await ouvrirDialogue(T.panique, null);
    joueur.dir = "bas";
    await dire(joueur, T.cri, 1.8, "cri");
    await sceneLyra();
  }

  // Lyra arrive de dehors en courant, dialogue gaga, puis la garde
  async function sceneLyra() {
    [lyra.x, lyra.y] = ENTREE;
    lyra.niveau = "rdc"; lyra.visible = true; lyra.alpha = 1;
    lyra.vitesse = VITESSE_LYRA * 1.3;
    cam.cible = lyra;
    aller(lyra, GARDE);
    await quand(() => !lyra.chemin.length);
    lyra.dir = "droite";
    cam.cible = null;
    joueur.dir = "gauche";
    SONS.jouer("chien_ouaf");
    await dire(lyra, T.arrivee, 1.4);
    await ouvrirDialogue(T.gaga, LYRA);
    joueur.dir = "haut";
    await demarrerGarde();
  }

  async function demarrerGarde() {
    etat.etape = "garde";
    SONS.musique("theme_minijeu");
    lyra.visible = true;
    controle = lyra;
    await fondre(1, 0.35);
    zoomer(true);
    await fondre(0, 0.35);
    consigne(T.consigne);
    await attendre(3.2);
    consigne("");
    ui.chrono.textContent = `0:${num2(DUREE_JEU)}`;
    ui.chrono.classList.add("visible");
    mj.actif = true; mj.t = 0;
    phase("jeu");
  }

  async function sceneApresGarde() {
    phase("cine");
    SONS.musique("theme_jeu", { fondu: 2 });
    etat.etape = "retour";
    relacherManette();
    consigne(T.temps_ecoule);
    await Promise.race([attendre(8),
      quand(() => collegues.every((c) => c.etat === "poste" || c.etat === "parti" || c.etat === "attente"))]);
    await attendre(1.2);
    consigne("");
    await fondre(1, 0.5);
    // chacun est retourné à son poste
    for (const c of collegues) Object.assign(c, { etat: "poste", niveau: c.poste.niveau, x: c.poste.x, y: c.poste.y,
      dir: c.poste.dir, alpha: 1, chemin: [], bouge: false, anim: 0 });
    controle = joueur;
    zoomer(false);
    lyra.dir = "droite"; lyra.bouge = false;
    joueur.dir = "gauche";
    await fondre(0, 0.5);
    await dire(joueur, T.termine);
    etat.etape = "marc";
    trace.length = 0;
    trace.push([lyra.x, lyra.y], [joueur.x, joueur.y]);
    phase("libre");
  }

  // dialogue avec Marc dans le rose, puis Lyra s'en va
  async function sceneMarc() {
    if (etat.etape !== "marc" || dlg || etat.phase !== "libre") return;
    etat.etape = "fin";
    phase("cine");
    const m = marc();
    joueur.dir = versDir(m.x - joueur.x, m.y - joueur.y);
    m.dir = versDir(joueur.x - m.x, joueur.y - m.y);
    lyra.dir = versDir(joueur.x - lyra.x, joueur.y - lyra.y);
    lyra.bouge = false;
    emettreCoeurs = true;
    SONS.musique("theme_coeur", { fondu: 0.9, reprise: false });
    animer(rose, "v", 1, 0.9);
    await ouvrirDialogue(T.marc, MARC);
    modifier({ amb: 2 });
    await animer(rose, "v", 0, 1);
    await attendre(0.4);
    // Lyra, jalouse et triste
    lyra.pleure = true;
    SONS.musique("theme_coeur", { volume: 0.35, fondu: 1 });   // la musique baisse : Lyra est jalouse
    lyra.dir = versDir(joueur.x - lyra.x, joueur.y - lyra.y);
    for (const t of T.jalouse) { await dire(lyra, t); await attendre(0.2); }
    lyra.pleure = false;
    cam.cible = lyra;
    lyra.vitesse = VITESSE_DEPART_LYRA;
    SONS.jouer("chien_pleure");
    aller(lyra, SEUIL);
    await quand(() => !lyra.chemin.length);
    lyra.dir = "haut";                    // se retourne une seconde sur le seuil…
    await attendre(1.1);
    await animer(flaque, "r", 1, 1.6);    // … et laisse un souvenir
    lyra.dir = "bas";
    dire(lyra, T.depart, 2.6);
    aller(lyra, DEHORS);
    await quand(() => !lyra.chemin.length);
    await animer(lyra, "alpha", 0, 0.5);
    lyra.visible = false;
    await attendre(0.6);
    // retour sur Chrystelle et Marc, entourés de cœurs ; fondu lent
    await fondre(1, 0.6);
    cam.cible = { cx: (joueur.x + m.x) / 2, cy: (joueur.y + m.y) / 2 - 30 };
    cam.colle = true;
    SONS.musique("theme_coeur", { volume: 1, fondu: 1 });
    await fondre(0, 0.6);
    await attendre(2.2);
    await fondre(1, 2.6);
    await sceneFin();
  }

  async function sceneFin() {
    phase("fin");
    await attendre(0.6);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [CHRYSTELLE, ...Object.keys(POSTES).map(Number)];
    const venants = VAGUES.map((v) => v[1]);
    const [marches, ports, ims, acts, ly] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([CHRYSTELLE, MARC, CAMILLE, GUILLAUME].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))
        .concat([charger(`${SPRITES}lyra_portraits.png`)])),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      Promise.all(venants.map((n) => charger(`${SPRITES}collegue${num2(n)}_action.png`))),
      Promise.all([charger(`${SPRITES}lyra_sheet.png`), charger(`${SPRITES}lyra_attaque.png`)]),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [CHRYSTELLE, MARC, CAMILLE, GUILLAUME, LYRA].forEach((n, i) => { portraits[n] = ports[i]; });
    venants.forEach((n, i) => { actionsIm[n] = acts[i]; });
    [imLyra, imLyraCrocs] = ly;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    // vignette du super pouvoir : portrait « attaque » de Lyra, x2
    const pl = portraits[LYRA];
    Object.assign(ui.vignette.style, { backgroundImage: `url(${pl.src})`, backgroundSize: `${pl.naturalWidth * 2}px ${81 * 2}px`,
      backgroundPosition: `${-EXPR.indexOf("attaque") * 128}px 0`, width: "128px", height: "162px" });
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    [POSTE_CHRYSTELLE[0], POSTE_CHRYSTELLE[1]] = libre(cartes.rdc, ...POSTE_CHRYSTELLE);
    window.__niveau = { etat, joueur, lyra, collegues, jauges, cam, mj, rose, flaque, get niveau() { return niv.cle; },
      get dlg() { return dlg; }, entrer, parlerA, modifier, attaque, chemin, cartes, sceneMarc, rayon,
      set pilote(f) { pilote = f; }, R, DEPOTS, GARDE, SOURCES };   // tests
    SONS.precharger(["sonnerie", "chien_ouaf", "chien_grogne", "chien_aboie", "chien_pleure"]);
    SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneAppels(); return; }
    // départs de test, plus loin dans le niveau
    etat.plan = "carte";
    entrer("rdc", ...POSTE_CHRYSTELLE, "haut");
    [lyra.x, lyra.y] = GARDE; lyra.visible = true; lyra.dir = "droite";
    cam.colle = true;
    if (DEPUIS === "jeu") { ecranNoir.v = 0; await demarrerGarde(); return; }
    // après la garde : chacun à son poste, on va voir Marc
    ecranNoir.v = 0;
    for (const c of collegues) c.etat = "poste";
    etat.etape = "marc";
    if (DEPUIS === "marc") {
      entrer("rdc", 150, 880, "haut");
      placerLyraDerriere();
    }
    trace.push([lyra.x, lyra.y], [joueur.x, joueur.y]);
    phase("libre");
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
