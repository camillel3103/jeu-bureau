/*
 * Niveau 7 (11h30) : Alexandre K, « Un travail d'équipe ». Scénario de Camille du 2026-12-17
 * (trame, textes, règles et suggestions validés le 2026-12-17 dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 11h30 et titre ; Alexandre K à son bureau (RDC), scores affichés.
 * 2. L'appel : sonnerie, puis les bulles d'Alexandre K seulement (une avalanche de problèmes au Rosais,
 *    lot par lot) ; sueur et petits sauts ; toucher l'écran (ou une touche) passe à la bulle suivante.
 *    Il raccroche : sa voiture est au garage, il pense à la Mégane.
 * 3. Christina (dialogue) donne les clés et l'envoie au plan de la porte du local rangement : pas de
 *    punaise. Il faut deviner d'aller voir Alexandre (étage 15.9) ; pensée de secours après 60 s.
 *    Alexandre, de mauvaise foi, garde la voiture. Guillaume, à son bureau, donne un indice.
 * 4. La 2CV d'Arnaud (garage, disque à gauche de la voiture) : simple bulle avant le refus d'Alexandre,
 *    dialogue après. Porte d'entrée sans voiture : « À pied ? Pas possible. »
 * 5. Départ : la porte de garage remonte (dessinée par le jeu), la 2CV recule sur le trottoir, Guillaume
 *    sort par la porte d'entrée en courant et saute sur le toit ; dialogue.
 * 6. Affiche « Super Urgence : Le Rosais » (sprites/affiche.png) qui tourne en grossissant, puis la route.
 * 7. Mini-jeu de 60 s sur la route qui boucle (maps/route_map.py), vue sur toute la largeur de la rue :
 *    joystick gauche-droite, haut-bas sur la moitié basse (accélérer, freiner) ; voitures de la ville
 *    (tracteur, voiturette, toupie béton), dépassements (bulles), chocs (CA -2, clignotement 2,7 s),
 *    banane de Guillaume (🍌, C, Espace : recharge 10 s, ambiance +2, peau qui reste sur la route),
 *    feu du carrefour qui passe au rouge, goulet des travaux.
 * 8. Arrivée : la carte du chantier (arrivee_map) se raccorde en haut de la bande ; la 2CV se gare,
 *    Alexandre K file dans le hall (CA +10). Guillaume repart en trottinette (deux chutes, chapeau
 *    envolé et ramené d'un geste du bâton), voix du hall, fin du niveau (scores et bilan de la course).
 *
 * Textes : textes_niveau7.js. Tests : ?depuis=libre|plan|alexandre|voiture|depart|affiche|jeu|arrivee,
 * ?vite=4, ?debug=1, ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU7;
  const RS = window.ROUTE_SPRITES;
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
  const ALEXANDRE = 2, ADELSON = 3, FLORENT = 4, HELENA = 5, MARC = 6, ERIC = 7, ALEX_K = 8, CHRYSTELLE = 9,
    CHRISTINA = 10, JEREMIE = 11, GUILLAUME = 12, CAMILLE = 14;

  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // bureau
  const APPEL_MIN = 2.5;               // s par bulle de l'appel (plus pour les longues)
  const INDICE_SECOURS = 60;           // s après le plan sans trouver Alexandre
  const RAYON_BULLE = 3 * M, REARME_BULLE = 4 * M;
  const PORTE_PROCHE = 40, PORTE_REARME = 2 * M;

  // route (mini-jeu)
  const DUREE_JEU = 60;
  const L = 4096;                      // hauteur de la bande qui boucle
  const XG = 80, XD = 560;             // immeubles : x < XG, x >= XD
  const VOIES = [232, 408];
  const TRAVAUX = { x0: 326, y0: 3330, x1: 559, y1: 3800 };
  const DEFILE = [5 * M, 8 * M];       // défilement : 5 m/s au départ, 8 m/s à la fin
  const LATERAL = 4.7 * M, AVANCE = 3 * M;   // 2CV : de côté, et haut/bas sur la moitié basse
  // 2CV à l'échelle de la route (x 0,72, comme les autres véhicules) : caisse et demi-boîte de choc (rentrée)
  const MCV = RS.meta.deux_cv_p;
  const ZOOM_TROTTINETTE = 1.8;
  const CV = { l: MCV.l, h: MCV.h, dl: Math.round(MCV.l / 2 - 8), dh: Math.round(MCV.h / 2 - 10) };
  const APPARITION = [2.0, 1.25];      // s entre deux voitures, au départ et à la fin
  const COTE_A_COTE = 0.15;            // proba. d'accepter deux voitures côte à côte (2e moitié)
  const CLIGNO = 0.6, CHANGE_VOIE = 1.2 * M;
  const CHOC_CA = 2, CHOC_CLIGNE = 2.7, CHOC_FREIN = 0.8, CHOC_RALENTI = 0.3;
  const BANANE_RECHARGE = 10, BANANE_PORTEE = 6 * M, BANANE_VOL = 0.5, BANANE_AMB = 2;
  const TOUPIE = 1.2, GLISSE = 1;
  const ARRIVEE_CA = 10;
  const FEUX = [[72, 1677], [567, 1677]], LIGNE_ARRET = 1753;   // carrefour (bande), têtes vers le sud

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_K = [120, 520];                                          // RDC, son bureau
  const PLAN = { x: 525, y: 1387, sol: 1399, portee: 60 };            // porte du local rangement
  const PORTE_LOCAL = { x0: 497, x1: 553, y0: 1375, y1: 1398 };
  const PORTE = [196, 1902];                                          // porte d'entrée (RDC), côté intérieur
  const DEUX_CV = { x: 372, y: 1740, sol: 1770, portee: 60 };         // à gauche de la 2CV (garage)
  const CV_RDC = [387, 1652];                                         // coin haut gauche de la 2CV garée
  const CV_RECUL = 190;                                               // recul sur le trottoir
  const GARAGE_VIDE = [384, 1648];
  const PORTE_GARAGE = { x0: 345, x1: 523, y0: 1908, y1: 1943 };
  const POSTES = {
    7: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "haut"],
    [GUILLAUME]: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], [FLORENT]: ["etage", "9.9", "bas"],
    [ADELSON]: ["etage", "9.7", "bas"], [JEREMIE]: ["etage", [521, 668], "haut"], [HELENA]: ["etage", "13.9", "bas"],
    [ALEXANDRE]: ["etage", "15.9", "haut"],
  };

  // ---------------- canevas ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  let dpr = 1, largeur = 0, hauteur = 0, echelle = 2, vueW = 0, vueH = 0, vueRoute = false, zoomRoute = 1;
  function redimensionner() {
    dpr = window.devicePixelRatio || 1;
    largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    hauteur = innerHeight;
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(hauteur * dpr);
    // bureau : ~6 m de large, comme jeu.js ; route : toute la largeur de la rue (10 m)
    // (zoomRoute > 1 : gros plan sur Guillaume en trottinette, à l'arrivée)
    echelle = vueRoute ? ecran.width / 640 * zoomRoute : Math.max(2, Math.round(ecran.width / 384));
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
  const mod = (a, n) => ((a % n) + n) % n;
  const chrono = (s) => `${Math.floor(s / 60)}:${num2(s % 60)}`;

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
  // plan du stationnement sur la porte du local (8x7) : la punaise a disparu (fin du niveau 6)
  const IM_PLAN = sprite([
    "kkkkkkkk",
    "kwwwwwwk",
    "kwbbwgwk",
    "kwwbwgwk",
    "kwbbbbwk",
    "kwwwwwwk",
    "kkkkkkkk",
  ], { k: "#6b6a70", w: "#fbfaf4", b: "#7fa6d6", g: "#8fc98f" });
  // piéton vu de dessus (carrefour) : épaules, tête
  const IM_PIETON = sprite([
    "....hhhh....",
    "...hhHHhh...",
    "...hHHHHh...",
    ".kkkhhhhkkk.",
    "kcccccccccck",
    "kcCCCCCCCCck",
    "kcCCCCCCCCck",
    ".kcccccccck.",
    "..kkkkkkkk..",
  ], { h: "#3a2a20", H: "#5a4030", k: "#283048", c: "#3c5a8c", C: "#5a7cb4" });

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
    chrono: $("chrono"), aideJeu: $("aide-jeu"), aide: $("aide"),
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
    route: { cle: "route", d: NIV.route, src: "../maps/route_map.png", objets: "donnees/route_objets.png" },
    arrivee: { cle: "arrivee", d: NIV.arrivee, src: "../maps/arrivee_map.png", objets: "donnees/arrivee_objets.png" },
  };
  const PTS = NIV.arrivee.points;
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
      if (c.niveau === niv.cle && c.etat === "poste" &&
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
    // "appel", "megane" (aller voir Christina), "plan" (lire le plan), "alexandre" (le trouver),
    // "voiture" (prendre la 2CV), "depart", "route", "arrivee", "fin"
    etape: "appel",
    alexandreVu: false, indiceGuillaume: false, porteArmee: true, arme: {},
  };
  const joueur = { num: ALEX_K, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y,
    niveau: "rdc", alpha: 1, saut: -1 };
  const froid = FroidGuillaume.creer();                              // bureau de Guillaume (froid_guillaume.js)
  let collegues = [];
  const planches = {}, portraits = {};
  let imDodo = null, imZz = null, imRS = null, imAffiche = null, imGarage = null, imTeaser = null;
  const gouttes = [];
  // la 2CV d'Arnaud dans le garage (coin haut gauche), puis Guillaume qui court et saute sur le toit
  const cvRdc = { x: CV_RDC[0], y: CV_RDC[1], recul: false };
  const porteGarage = { p: 0 };
  const guil = { num: GUILLAUME, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau: "rdc",
    etat: "absent", chemin: [], saut: null };

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);

  // ---------------- entrées ----------------
  const touches = new Set();
  const CODES = {
    gauche: ["ArrowLeft", "KeyA", "KeyQ"], droite: ["ArrowRight", "KeyD"],
    haut: ["ArrowUp", "KeyW", "KeyZ"], bas: ["ArrowDown", "KeyS"],
  };
  const appel = { passer: false };
  addEventListener("keydown", (e) => {
    if (dlg) {
      if (e.repeat) return;
      if (["ArrowRight", "Enter", "Space", "KeyE", "KeyD"].includes(e.code)) dlgSuivant(true);
      else if (["ArrowLeft", "KeyA", "KeyQ"].includes(e.code)) dlgPrecedent();
      e.preventDefault();
      return;
    }
    if (etat.phase === "appel" && !e.repeat) { appel.passer = true; e.preventDefault(); return; }
    if (etat.phase === "jeu" && (e.code === "KeyC" || e.code === "Space") && !e.repeat) {
      lancerBanane(); e.preventDefault(); return;
    }
    if (etat.phase === "libre" && ["KeyE", "Enter", "Space"].includes(e.code) && !e.repeat) {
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
    if (etat.phase === "appel") { appel.passer = true; e.preventDefault(); return; }
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    if (!surCommande(e.clientX, e.clientY) && etat.phase === "libre") {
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
  addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) majManette(e.clientX, e.clientY); });
  addEventListener("pointerup", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  addEventListener("pointercancel", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  addEventListener("contextmenu", (e) => e.preventDefault());
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); lancerBanane(); });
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
  const PRENOM = (id) => window.PERSOS[id - 1].prenom;
  let dlg = null;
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
    const kv = vueRoute ? 2 : echelle / dpr;
    const k = Math.max(1, Math.min(Math.round(2 * kv), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
    ui.dlgG.classList.toggle("vide", !dlg.pnj);
    if (dlg.pnj) portraitStyle(ui.dlgG, dlg.pnj, exprDe("pnj"), k);
    portraitStyle(ui.dlgD, ALEX_K, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : ALEX_K);
    ui.dlgNom.classList.toggle("droite", r.qui === "joueur");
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
      return { num, niveau: n, x, y, dir, haut: num === ADELSON ? 58 : PIED_Y, poste: { niveau: n, x, y, dir },
        chemin: [], anim: 0, bouge: false, etat: "poste", alpha: 1, bulleRecente: -1, dodo: num === ADELSON };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  const apresRefus = () => ["voiture", "depart"].includes(etat.etape);
  function parlerA(c) {
    if (c.etat !== "poste") return;
    if (c.num === ADELSON) { dire(c, T.adelson, 1.4); return; }
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === CHRISTINA) { parlerChristina(c); return; }
    if (c.num === ALEXANDRE) { parlerAlexandre(c); return; }
    if (c.num === GUILLAUME && apresRefus()) { etat.indiceGuillaume = true; dire(c, T.guillaume_indice, 3.2); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
  }
  function parlerChristina(c) {
    if (etat.etape === "megane") { sceneChristina(c); return; }
    if (etat.etape !== "appel") { dire(c, T.christina_apres, 1.6); return; }
    dire(c, hasard(T.collegues));
  }
  function parlerAlexandre(c) {
    if (etat.etape === "alexandre") { sceneAlexandre(c); return; }
    if (apresRefus()) { dire(c, T.alexandre_apres, 2); return; }
    dire(c, hasard(T.collegues));
  }
  // Guillaume, à son bureau, après le refus d'Alexandre : indice à moins de 3 m (une fois)
  function verifierIndice() {
    if (etat.phase !== "libre" || dlg || !apresRefus() || etat.indiceGuillaume) return;
    const g = perso(GUILLAUME);
    if (!g || g.niveau !== niv.cle || g.etat !== "poste") return;
    if (distance(g.x, g.y) <= RAYON_BULLE) {
      etat.indiceGuillaume = true;
      g.dir = versDir(joueur.x - g.x, joueur.y - g.y);
      dire(g, T.guillaume_indice, 3.2);
    }
  }
  // porte d'entrée sans voiture : « À pied ? Pas possible. » (réarmée à 2 m)
  function verifierPorte() {
    if (niv.cle !== "rdc" || etat.phase !== "libre") return;
    const d = distance(...PORTE);
    if (d > PORTE_REARME) etat.porteArmee = true;
    if (d > PORTE_PROCHE || !etat.porteArmee) return;
    etat.porteArmee = false;
    dire(joueur, T.a_pied, 2);
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (dlg || etat.phase !== "libre") return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (niv.cle === "rdc" && etat.etape === "plan") disque("plan", "Plan du stationnement", PLAN, lirePlan);
    if (niv.cle === "rdc" && etat.etape !== "appel") disque("deux_cv", "2CV d'Arnaud", DEUX_CV, toucherDeuxCV);
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
    return collegues.filter((c) => c.niveau === niv.cle && c.etat === "poste")
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  function cibleSous(clientX, clientY) {
    const [wx, wy] = versCarte(clientX, clientY);
    return personnes().find((a) => Math.abs(wx - a[7].x) <= 14 && wy >= a[7].y - 60 && wy <= a[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    const sur = etat.phase === "libre" && cibleSous(e.clientX, e.clientY);
    ecran.style.cursor = !surCommande(e.clientX, e.clientY) && sur ? "pointer" : "";
  });
  const portee = (a) => a[8] || (a[6] ? PORTEE_PERSO : PORTEE);
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > portee(a)) { info(T.trop_loin); return; }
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

  // ---------------- le plan, la 2CV ----------------
  async function lirePlan() {
    if (etat.etape !== "plan") return;
    etat.etape = "alexandre";
    phase("cine");
    joueur.dir = "haut";
    await dire(joueur, T.plan, 2.6);
    dire(joueur, T.plan_pensee, 2.6, "pensee");
    phase("libre");
    attendre(INDICE_SECOURS).then(() => {
      if (etat.etape === "alexandre" && !dlg) dire(joueur, T.indice_secours, 3, "pensee");
    });
  }
  function toucherDeuxCV() {
    if (etat.etape !== "voiture") { dire(joueur, T.deux_cv_avant, 2.2); return; }
    sceneDeuxCV();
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
      const autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
    })();
  }

  // ---------------- particules : sueur pendant l'appel, fumée des voitures en toupie ----------------
  const fumees = [];
  function majParticules(dt) {
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.t += dt; g.vy += 220 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
      if (g.t > 0.7) gouttes.splice(i, 1);
    }
    for (let i = fumees.length - 1; i >= 0; i--) {
      const f = fumees[i];
      f.t += dt; f.r += 18 * dt;
      if (f.t > f.vie) fumees.splice(i, 1);
    }
  }
  // ---------------- 2CV : moteur et fumée du pot d'échappement (ceux du teaser) ----------------
  // bouffées : sprites « fumee » de sprites/teaser_sprites.png, qui grossissent et s'effacent (cf. teaser.js)
  const TS = window.TEASER_DONNEES.sprites, TAILLES_FUMEE = [3, 5, 7, 9, 13, 17];
  const bouffees = [];
  const VOL_RALENTI = 0.4, VOL_ROUTE = 0.28;            // sous la musique (la boucle dure 1 min)
  const moteur = { mode: null, son: null, prochaine: 0, t0: 0 };
  function bouffee(x, y, vx, vy, r0, r1, vie, a = 0.8) { bouffees.push({ x, y, vx, vy, r0, r1, vie, a, t: 0 }); }
  // état du moteur : démarrage puis ralenti au garage (cvRdc.demarre), ralenti pendant le jingle de départ, route, garé
  function modeMoteur() {
    if (etat.plan === "carte") return cvRdc.demarre === undefined ? null : temps < cvRdc.demarre + 1.8 ? "demarre" : "ralenti";
    if (etat.plan !== "route") return null;
    if (cv.gare) return temps < cv.gare + 0.4 ? "ralenti" : null;
    return route.actif || cv.auto ? "route" : "ralenti";
  }
  // régime en route (1 = 3000 tr/min) : la première, passage de la deuxième à 2,4 s, puis il monte avec la vitesse ;
  // un peu plus haut quand on avance, plus bas après un choc
  function regime() {
    if (cv.auto) return 0.45 + 0.5 * Math.min(1, cv.v / DEFILE[1]);
    const t = temps - moteur.t0;
    if (t < 2.4) return 0.5 + 0.75 * t / 2.4;
    const [, vy] = etat.phase === "jeu" ? direction() : [0, 0];
    return 0.8 + 0.22 * Math.min(1, route.t / DUREE_JEU) - 0.12 * vy - (temps < cv.frein ? 0.2 : 0);
  }
  function majMoteur(dt) {
    const mode = modeMoteur();
    if (mode !== moteur.mode) {
      if (moteur.son) moteur.son.arreter(0.35);
      Object.assign(moteur, { mode, son: null, t0: temps, prochaine: temps + (mode === "demarre" ? 0.9 : 0) });
      if (mode === "demarre") moteur.son = SONS.jouer("moteur_2cv", { volume: VOL_RALENTI, duree: 2.4 });
    }
    // boucles : lancées ici, et relancées si les bruitages ont été coupés puis remis
    if ((mode === "ralenti" || mode === "route") && (!moteur.son || moteur.son.fini) && SONS.reglages.bruitages)
      moteur.son = SONS.morceau("moteur_" + mode, { volume: mode === "route" ? VOL_ROUTE : VOL_RALENTI, boucle: true });
    if (moteur.son && mode === "route") moteur.son.vitesse(regime());
    if (moteur.son && mode === "ralenti") moteur.son.vitesse(cvRdc.recul && etat.plan === "carte" ? 1.25 : 1);

    for (let i = bouffees.length - 1; i >= 0; i--) {
      const f = bouffees[i];
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.t > f.vie) bouffees.splice(i, 1);
    }
    if (!mode || dt <= 0 || temps < moteur.prochaine) return;
    const h = Math.random;
    if (etat.plan === "carte") {                          // garage, 64 px/m ; pot à l'arrière droit
      const m = RS.meta.deux_cv, x = cvRdc.x + m.l * 0.74, y = cvRdc.y + m.h;
      if (mode === "demarre") {                            // il part : grosses bouffées, une seule fois
        for (let i = 0; i < 7; i++) bouffee(x + (h() - 0.5) * 50, y - 4 + h() * 16, (h() - 0.5) * 28, 8 + h() * 26, 7, 17, 2, 0.55);
        moteur.prochaine = Infinity;
        return;
      }
      bouffee(x + h() * 6, y + h() * 6, 8 + h() * 10, 26, 5, 14, 1.3);
      moteur.prochaine = temps + 0.25;
    } else {                                              // route : la bouffée reste derrière, un peu entraînée
      const px = CV.l * 0.24, py = CV.h / 2 - 2, c = Math.cos(cv.angle), s = Math.sin(cv.angle);
      const x = cv.x + px * c - py * s, y = cv.y + px * s + py * c;
      const v = mode === "route" ? (cv.auto ? cv.v : route.defile) : 0;
      bouffee(x + (h() - 0.5) * 3, y, (h() - 0.3) * 14, v ? -0.45 * v : 20, 3, v ? 10 : 9, v ? 1.1 : 1.3);
      moteur.prochaine = temps + (v > 60 ? 0.07 : 0.25);
    }
  }
  function dessinerBouffees() {
    for (const f of bouffees) {
      const p = f.t / f.vie, r = f.r0 + (f.r1 - f.r0) * Math.sqrt(p);
      const k = TAILLES_FUMEE.find((v) => v >= r) || 17, [sx, sy, w, h] = TS["fumee" + k];
      ctx.globalAlpha = Math.max(0, (1 - p) * f.a);
      ctx.drawImage(imTeaser, sx, sy, w, h, Math.round(f.x) - k, Math.round(f.y) - k, w, h);
    }
    ctx.globalAlpha = 1;
  }

  function suer() {
    const s = Math.random() < 0.5 ? -1 : 1;
    gouttes.push({ x: joueur.x + s * 9, y: joueur.y - 50, vx: s * (20 + Math.random() * 30), vy: -60 - Math.random() * 40, t: 0 });
  }

  // =====================================================================================
  // ---------------- route : la 2CV, le trafic, les bananes ----------------
  // =====================================================================================
  const cv = { x: VOIES[0], y: 0, ecran: 0, angle: 0, cligne: 0, frein: 0, pousse: 0, pousseV: 0, glisse: 0, glisseV: 0,
    auto: false, v: 0 };
  const route = { t: 0, actif: false, fini: false, defile: DEFILE[0], prochaine: 0, voitures: [], peaux: [],
    banane: null, recharge: 0, pasPrete: 0, depasses: 0, bananes: 0, chocs: 0, presque: false,
    B: null, OY: 0, feux: {}, glissades: 0, poseLance: 0 };
  const VEH = Object.keys(RS.meta).filter((n) => RS.meta[n].poids);
  const pieton = { x: 112, y: 0, haut: 14, niveau: "route", etat: "", k: null };
  // Guillaume sur le toit (route) : sert de « parleur » pour les bulles
  const guilToit = { x: 0, y: 0, haut: 100, niveau: "route", decalBulle: 32 };

  const vitesseDefile = () => DEFILE[0] + (DEFILE[1] - DEFILE[0]) * Math.min(1, route.t / DUREE_JEU);
  // décor de la route : immeubles, travaux, cônes, poteaux (grille de la bande, y modulo L)
  function decor(x, y) {
    if (x < XG || x >= XD) return true;
    const d = cartes.route.d, k = d.case;
    const j = Math.floor(mod(y, L) / k), i = Math.floor(x / k);
    return !!cartes.route.grille[j * d.colonnes + i];
  }
  function cvDansDecor(x, y) {
    for (let dy = -CV.dh; dy <= CV.dh; dy += 6)        // pas de 6 px : un lampadaire ne passe pas entre deux tests
      if (decor(x - CV.dl, y + dy) || decor(x + CV.dl, y + dy)) return true;
    for (let dx = -CV.dl + 6; dx < CV.dl; dx += 6)
      if (decor(x + dx, y - CV.dh) || decor(x + dx, y + CV.dh)) return true;
    return false;
  }
  // abscisse libre la plus proche (repousse la 2CV vers la rue)
  function xLibre(y) {
    for (let d = 2; d < 400; d += 2)
      for (const s of [Math.sign(320 - cv.x) || 1, -(Math.sign(320 - cv.x) || 1)])
        if (!cvDansDecor(cv.x + s * d, y)) return cv.x + s * d;
    return 320;
  }
  // distance (vers le haut) d'un point à la zone des travaux ; 0 dedans
  function versTravaux(y) {
    const m = mod(y, L);
    if (m >= TRAVAUX.y0 && m <= TRAVAUX.y1) return 0;
    return mod(m - TRAVAUX.y1, L);
  }
  const voieDe = (x) => (Math.abs(x - VOIES[0]) < Math.abs(x - VOIES[1]) ? 0 : 1);
  function voieLibre(voie, y0, y1, sauf) {
    return !route.voitures.some((v) => v !== sauf && v.etat === "roule" && Math.abs(v.x - VOIES[voie]) < 110 &&
      v.y + v.h / 2 > y0 && v.y - v.h / 2 < y1);
  }
  function tirerType() {
    const total = VEH.reduce((s, n) => s + RS.meta[n].poids, 0);
    let r = Math.random() * total;
    for (const n of VEH) { r -= RS.meta[n].poids; if (r < 0) return n; }
    return VEH[0];
  }
  function nouvelleVoiture() {
    const type = tirerType(), m = RS.meta[type];
    const y = cam.y - m.h / 2 - 30;
    const voies = Math.random() < 0.5 ? [0, 1] : [1, 0];
    const deuxiemeMoitie = route.t > DUREE_JEU / 2;
    for (const voie of voies) {
      // voie de droite fermée aux travaux : on n'y fait pas apparaître de voiture à l'approche
      if (voie === 1 && (versTravaux(y + m.h / 2) < 900 || versTravaux(y - m.h / 2) === 0)) continue;
      if (!voieLibre(voie, y - m.h / 2 - 260, y + m.h / 2 + 260)) continue;
      // jamais plus de 2 côte à côte : il reste toujours un passage (trottoirs praticables)
      const cote = !voieLibre(1 - voie, y - m.h / 2 - 40, y + m.h / 2 + 40);
      if (cote && !(deuxiemeMoitie && Math.random() < COTE_A_COTE)) continue;
      const v = { type, l: m.l, h: m.h, x: VOIES[voie], y, v: entre(m.vit) * M, etat: "roule", angle: 0,
        depasse: false, haut: m.h / 2, niveau: "route", alpha: 1, cligno: null, vers: null,
        changement: deuxiemeMoitie && Math.random() < 0.35 ? temps + entre([0.8, 3]) : 0 };
      route.voitures.push(v);
      return;
    }
  }
  function majVoitures(dt) {
    for (let i = route.voitures.length - 1; i >= 0; i--) {
      const v = route.voitures[i];
      if (v.etat === "roule") {
        v.y -= v.v * dt;
        // se rabattre à gauche avant les travaux
        if (v.vers === null && voieDe(v.x) === 1 && versTravaux(v.y - v.h / 2) < 520) { v.vers = 0; v.cligno = temps; }
        // changement de voie (2e moitié), clignotant 0,6 s avant
        if (v.changement && temps >= v.changement && v.vers === null) {
          v.changement = 0;
          const autre = 1 - voieDe(v.x);
          if (!(autre === 1 && versTravaux(v.y - v.h / 2) < 900) && voieLibre(autre, v.y - v.h / 2 - 120, v.y + v.h / 2 + 120, v)) {
            v.vers = autre; v.cligno = temps;
          }
        }
        if (v.vers !== null && temps >= v.cligno + CLIGNO) {
          const cx = VOIES[v.vers], d = cx - v.x;
          v.x += Math.sign(d) * Math.min(Math.abs(d), CHANGE_VOIE * dt);
          if (Math.abs(cx - v.x) < 0.5) { v.x = cx; v.vers = null; v.cligno = null; }
        }
        // dépassement : quand l'avant de la 2CV passe l'avant de la voiture
        if (!v.depasse && route.actif && cv.y - CV.h / 2 < v.y - v.h / 2) {
          v.depasse = true;
          route.depasses++;
          if (v.type === "tracteur") dire(v, T.tracteur, 2, "petite");
          else if (v.type === "toupie") dire(v, T.toupie_beton, 2, "petite");
          else if (Math.random() < 0.5) dire(v, hasard(T.depasse), 1.8, "petite");
        }
      } else if (v.etat === "toupie") {
        const k = Math.min(1, (temps - v.t0) / TOUPIE);
        v.angle = v.a0 + k * k * (2 - k) * 4 * Math.PI * v.sens;    // 2 tours, freinés
        v.x = v.x0 + (v.xf - v.x0) * (1 - (1 - k) * (1 - k));
        v.y -= v.v * (1 - k) * dt;
        if (temps >= (v.prochaineFumee || 0)) {
          v.prochaineFumee = temps + 0.08;
          fumees.push({ x: v.x + (Math.random() - 0.5) * 30, y: v.y + (Math.random() - 0.5) * 60, r: 8, t: 0, vie: 0.7 });
        }
        if (k >= 1) v.etat = "epave";
      }
      if (route.B !== null && v.y - v.h / 2 < route.B + 260) v.alpha = Math.max(0, v.alpha - dt * 2);
      if (v.y - v.h / 2 > cam.y + vueH + 200 || v.alpha <= 0) route.voitures.splice(i, 1);
    }
  }
  // cible de la banane : la voiture la plus proche devant, à moins de 6 m, sur notre voie ou la voisine
  function cibleBanane() {
    let mieux = null, dm = Infinity;
    for (const v of route.voitures) {
      if (v.etat !== "roule" || v.alpha < 1) continue;
      const d = (cv.y - CV.h / 2) - (v.y + v.h / 2);
      if (d < -40 || d > BANANE_PORTEE || Math.abs(v.x - cv.x) > 230) continue;
      if (d < dm) { dm = d; mieux = v; }
    }
    return mieux;
  }
  function lancerBanane() {
    if (etat.phase !== "jeu" || !route.actif || route.banane) return;
    if (route.recharge > 0) {
      if (temps >= route.pasPrete) { route.pasPrete = temps + 3; dire(guilToit, T.pas_prete, 1.8, "petite"); }
      return;
    }
    const c = cibleBanane();
    if (!c) return;
    route.recharge = BANANE_RECHARGE;
    route.bananes++;
    route.poseLance = temps + 0.4;
    route.banane = { cible: c, t0: temps, x0: cv.x + MCV.lance[0], y0: cv.y + MCV.lance[1] };
    SONS.jouer("lancer");
    dire(guilToit, hasard(T.banane), 1.8, "petite");
  }
  function majBanane() {
    const b = route.banane;
    if (!b) return;
    const k = Math.min(1, (temps - b.t0) / BANANE_VOL), c = b.cible;
    b.x = b.x0 + (c.x - b.x0) * k;
    b.y = b.y0 + (c.y - b.y0) * k;
    b.k = k;
    if (k < 1) return;
    route.banane = null;
    if (c.etat !== "roule") return;
    // la voiture part en toupie vers le bord le plus proche, et finit dans le décor
    const gauche = c.x < 320;
    Object.assign(c, { etat: "toupie", t0: temps, a0: c.angle, x0: c.x, sens: gauche ? -1 : 1,
      xf: gauche ? XG + 6 : XD - 6, vers: null, cligno: null });
    route.peaux.push({ x: c.x + (Math.random() - 0.5) * 30, y: c.y + c.h / 2 - 20, a: Math.random() * 6, prise: false });
    SONS.jouer("derapage", { volume: 0.8 });
    modifier({ amb: BANANE_AMB });
    dire(c, hasard(T.toupie), 1.6, "petite");
  }
  function majBoutonBanane() {
    const pret = route.actif && route.recharge <= 0 && !route.banane;
    const cible = pret && cibleBanane();
    ui.pouvoir.classList.toggle("eteint", !cible);
    ui.pouvoir.classList.toggle("recharge", route.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - route.recharge / BANANE_RECHARGE) * 360)}deg`);
  }
  // choc (voiture ou décor) : CA -2, bulles, clignotement sans nouveau malus, ralenti
  function choc() {
    if (temps < cv.cligne) return false;
    cv.cligne = temps + CHOC_CLIGNE;
    cv.frein = temps + CHOC_FREIN;
    route.chocs++;
    SONS.jouer("cabosse", { volume: 0.9 });
    modifier({ ca: -CHOC_CA });
    dire(joueur, hasard(T.choc), 1.8, "petite");
    if (route.chocs % 2 === 1) attendre(0.9).then(() => dire(guilToit, hasard(T.choc_guillaume), 1.8, "petite"));
    return true;
  }
  function majFeux() {
    // le feu du carrefour passe au rouge quand on arrive (deux premières fois), un piéton râle
    const k = Math.floor((cv.y - LIGNE_ARRET) / L);           // carrefour juste devant
    const ligne = k * L + LIGNE_ARRET;
    const n = Object.keys(route.feux).length;
    if (!route.feux[k] && n < 2 && route.actif && cv.y - ligne < 900 && cv.y - ligne > 300) route.feux[k] = { rouge: true, grille: false };
    const f = route.feux[k];
    if (f && f.rouge && !f.grille && cv.y - CV.h / 2 < ligne) {
      f.grille = true;
      Object.assign(pieton, { y: ligne - 40, k });
      dire(pieton, T.feu_grille, 2.2, "petite");
    }
  }
  function majRoute(dt) {
    if (route.actif) {
      route.t += dt;
      const reste = Math.max(0, DUREE_JEU - route.t);
      ui.chrono.textContent = chrono(Math.ceil(reste));
      ui.chrono.classList.toggle("urgent", reste <= 10);
      if (!route.presque && reste <= 10) { route.presque = true; dire(joueur, T.presque, 2, "petite"); }
      if (temps >= route.prochaine) {
        const k = Math.min(1, route.t / DUREE_JEU);
        route.prochaine = temps + APPARITION[0] + (APPARITION[1] - APPARITION[0]) * k;
        nouvelleVoiture();
      }
      if (route.t >= DUREE_JEU) finRoute();
      // klaxons de temps en temps
      if (temps >= (route.klaxon || 0)) {
        if (route.klaxon) SONS.hasard(["klaxon", "dixie"], { volume: 0.55 + Math.random() * 0.3 });
        route.klaxon = temps + 4 + Math.random() * 5;
      }
    }
    if (route.recharge > 0) route.recharge = Math.max(0, route.recharge - dt);
    // défilement : la caméra monte à vitesse croissante ; à l'arrivée, elle s'arrête sur la carte du chantier
    let v = route.actif ? vitesseDefile() : route.defile;
    if (route.cameraLibre) v = 0;                            // gros plan de l'arrivée : la caméra suit Guillaume
    else if (route.B !== null) {
      const reste = cam.y - route.OY;
      if (reste > 2600) v = Math.max(v, reste / 4);            // ne pas faire attendre trop longtemps
      v = Math.min(v, Math.max(0, reste) * 3);
    }
    route.defile = v;
    cam.y -= v * dt;
    // la 2CV
    if (cv.auto) majAuto(dt, v);
    else {
      let [vx, vy] = etat.phase === "jeu" ? direction() : [0, 0];
      if (temps < cv.glisse) { vx = 0; vy = 0; }
      cv.ecran += vy * AVANCE * dt;
      if (temps < cv.frein) cv.ecran += CHOC_RALENTI * v * dt;
      cv.ecran = Math.max(vueH * 0.5 + 40, Math.min(vueH - CV.h / 2 - 12, cv.ecran));
      let dx = vx * LATERAL * dt;
      if (temps < cv.pousse) dx += cv.pousseV * dt;
      if (temps < cv.glisse) dx += cv.glisseV * dt;
      cv.x += dx;
      cv.angle += ((vx * 0.1 + (temps < cv.glisse ? 0.25 * Math.sign(cv.glisseV) : 0)) - cv.angle) * Math.min(1, dt * 10);
      cv.y = cam.y + cv.ecran;
      // décor : repoussée vers la rue (choc, sauf pendant le clignotement)
      if (cvDansDecor(cv.x, cv.y)) {
        if (route.actif) choc();
        cv.x = xLibre(cv.y);
        cv.pousse = 0;
      }
      // voitures
      if (route.actif && temps >= cv.cligne)
        for (const o of route.voitures) {
          if (o.etat !== "roule" || o.alpha < 1) continue;
          if (Math.abs(o.x - cv.x) < CV.dl + o.l / 2 - 7 && Math.abs(o.y - cv.y) < CV.dh + o.h / 2 - 6) {
            choc();
            let s = Math.sign(cv.x - o.x) || (Math.random() < 0.5 ? -1 : 1);
            if (cvDansDecor(cv.x + s * 60, cv.y)) s = -s;
            cv.pousse = temps + 0.45; cv.pousseV = s * 260;
            break;
          }
        }
      // peaux de banane : glissade de côté 1 s
      for (const p of route.peaux) {
        if (p.prise || !route.actif) continue;
        if (Math.abs(p.x - cv.x) < CV.dl + 6 && Math.abs(p.y - cv.y) < CV.dh) {
          p.prise = true;
          cv.glisse = temps + GLISSE;
          cv.glisseV = (cv.x < 320 ? 1 : -1) * 180;
          SONS.jouer("glissade");
          route.glissades++;
          if (route.glissades === 1 || Math.random() < 0.5) dire(guilToit, T.peau, 2.4, "petite");
        }
      }
    }
    joueur.x = cv.x; joueur.y = cv.y; joueur.haut = 40; joueur.decalBulle = -36;
    guilToit.x = cv.x; guilToit.y = cv.y;
    majVoitures(dt);
    majBanane();
    majFeux();
    majBoutonBanane();
  }

  // ---------------- arrivée : pilote automatique jusqu'à la place de la 2CV ----------------
  function majAuto(dt, v) {
    const cible = route.OY + PTS.arret.y;
    const enChantier = cv.y < route.OY + 1088 + 300;
    cv.x += (PTS.arret.x - cv.x) * Math.min(1, dt * 2.2);
    cv.angle += (((PTS.arret.x - cv.x) * 0.004) - cv.angle) * Math.min(1, dt * 6);
    if (!enChantier) { cv.y = cam.y + cv.ecran; cv.v = v; return; }
    const d = cv.y - cible;
    cv.v = Math.max(0, Math.min(cv.v, Math.sqrt(Math.max(0, d)) * 18));
    cv.y -= cv.v * dt;
    cv.ecran = cv.y - cam.y;
    if (d <= 1) { cv.y = cible; cv.v = 0; cv.gare = cv.gare || temps; }
  }
  function finRoute() {
    route.actif = false;
    route.fini = true;
    // la carte d'arrivée se pose sur la prochaine ligne 0 de la bande, au-dessus de l'écran
    route.B = Math.floor((cam.y - 60) / L) * L;
    route.OY = route.B - cartes.arrivee.d.hauteur;
    cv.auto = true;
    cv.v = route.defile;
    sceneArrivee();
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majParticules(dt);
    majMoteur(dt);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan === "route") { SONS.ecoute(cv.x, cv.y); majRoute(dt); majArrivee(dt); return; }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    // bureau de Guillaume : froid, flocons et masque blanc (comme aux niveaux 1, 2 et 5)
    if (froid.maj(dt, niv.cle === "etage" && froid.dans(joueur.x, joueur.y)) && etat.phase === "libre") dire(joueur, T.froid);
    for (const c of collegues) if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    if (guil.chemin.length) suivre(guil, dt, guil.vitesse || VITESSE);
    if (etat.phase === "libre" && !transition) {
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
      verifierIndice();
      verifierPorte();
    } else if (!joueur.chemin || !joueur.chemin.length) { joueur.bouge = false; joueur.anim = 0; }
    else suivre(joueur, dt, joueur.vitesse || VITESSE);
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "affiche") dessinerAffiche();
    else if (etat.plan === "route") dessinerRoute();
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
  // l'affiche : apparaît petite au centre, tourne sur elle-même en grossissant jusqu'au plein écran
  const affiche = { t0: 0 };
  function dessinerAffiche() {
    const W = ecran.width, H = ecran.height;
    fondDecor();
    const k = Math.min(1, (temps - affiche.t0) / 1.8), e = 1 - Math.pow(1 - k, 3);
    const plein = Math.min(W / imAffiche.width, H / imAffiche.height) * 0.96;
    const s = plein * (0.04 + 0.96 * e);
    ctx.setTransform(1, 0, 0, 1, W / 2, H / 2);
    ctx.rotate((1 - e) * 4 * Math.PI);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillRect(-imAffiche.width * s / 2 + 6 * dpr, -imAffiche.height * s / 2 + 8 * dpr, imAffiche.width * s, imAffiche.height * s);
    ctx.drawImage(imAffiche, -imAffiche.width * s / 2, -imAffiche.height * s / 2, imAffiche.width * s, imAffiche.height * s);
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

  // porte (fermée) du local rangement, qui porte le plan du stationnement (comme au niveau 6)
  function dessinerPorteLocal() {
    const { x0, x1, y0, y1 } = PORTE_LOCAL, w = x1 - x0 + 1;
    const r = (c, x, y, l, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, l, h); };
    r("#605a52", x0, y0, w, 1); r("#faf9f5", x0, y0 + 1, w, 1); r("#eceae4", x0, y0 + 2, w, 3); r("#605a52", x0, y0 + 5, w, 1);
    r("#d6d2ca", x0, y0 + 6, w, y1 - y0 - 5);
    r("#6e5434", x0 + 2, y0 + 6, w - 4, y1 - y0 - 5);
    for (let y = y0 + 7; y <= y1; y++) {
      const k = (y - y0 - 7) / (y1 - y0 - 7);
      r(`rgb(${Math.round(206 - 30 * k)},${Math.round(168 - 28 * k)},${Math.round(112 - 24 * k)})`, x0 + 3, y, w - 6, 1);
    }
    r("#4a4a52", x1 - 9, y0 + 14, 4, 1); r("#4a4a52", x1 - 9, y0 + 15, 1, 1);
  }
  function fermerPorteLocal() {
    const c = cartes.rdc, d = c.d, k = d.case, { x0, x1, y0, y1 } = PORTE_LOCAL;
    for (let j = Math.floor(y0 / k); j <= Math.floor(y1 / k); j++)
      for (let i = Math.floor(x0 / k); i <= Math.floor(x1 / k); i++) c.grille[j * d.colonnes + i] = 1;
  }
  // porte de garage sectionnelle : le tablier remonte (p de 0 à 1) et découvre le garage
  function dessinerPorteGarage() {
    const p = porteGarage.p;
    if (p <= 0) return;
    const { x0, x1, y0, y1 } = PORTE_GARAGE, w = x1 - x0 + 1, h = y1 - y0 + 1;
    const ouvert = Math.round(h * p);
    ctx.fillStyle = "#b0aea8";                                     // sol du garage, vu par l'ouverture
    ctx.fillRect(x0, y1 + 1 - ouvert, w, ouvert);
    for (let j = 0; j < Math.min(8, ouvert); j++) {               // ombre sous le linteau
      ctx.fillStyle = `rgba(30,30,36,${0.5 * (1 - j / 8)})`;
      ctx.fillRect(x0, y1 + 1 - ouvert + j, w, 1);
    }
    const reste = h - ouvert;                                      // tablier restant, lames tassées en haut
    if (reste > 0) {
      ctx.fillStyle = "#a6acb2"; ctx.fillRect(x0, y0, w, reste);
      ctx.fillStyle = "#888e94";
      for (let y = y0 + 3; y < y0 + reste; y += 4) ctx.fillRect(x0, y, w, 1);
      ctx.fillStyle = "#50565c"; ctx.fillRect(x0, y0 + reste - 1, w, 1);
    }
  }
  function linteau() {                                             // redessiné devant la 2CV qui passe dessous
    const { x0, x1, y0 } = PORTE_GARAGE;
    ctx.drawImage(cartes.rdc.im, x0 - 1, y0, x1 - x0 + 3, 11, x0 - 1, y0, x1 - x0 + 3, 11);
  }
  const imRect = (nom) => RS.rects[nom];
  function dessinerRS(nom, x, y) {
    const [sx, sy, w, h] = imRect(nom);
    ctx.drawImage(imRS, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
    return [x, y, w, h];
  }
  // Guillaume couché sur le toit (vue de dessus), posé sur la 2CV dont le coin haut gauche est (x, y) ;
  // route = true : 2CV et Guillaume à l'échelle de la route (suffixe « _p »)
  function dessinerGuillaumeToit(x, y, route_ = false) {
    const p = route_ ? "_p" : "", [ox, oy] = route_ ? MCV.toit : [15, 84];
    const nom = temps < route.poseLance ? `guillaume_lance${p}` : `guillaume_toit${p}_${Math.floor(temps / 0.15) % 2}`;
    dessinerRS(nom, x + ox, y + oy);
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
      dessinerPorteGarage();
      dessinerPorteLocal();
      ctx.drawImage(IM_PLAN, PLAN.x - 4, PLAN.y - 4);
    }
    if (DEBUG) dessinerDebug();

    const ents = [];
    if (joueur.alpha > 0) ents.push({ y: joueur.y, dessin: dessinerJoueur });
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti") ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    if (rdc) {
      ents.push({ y: cvRdc.y + 240, dessin: () => {
        const r = dessinerRS(cvRdc.recul ? "deux_cv_recul" : "deux_cv", cvRdc.x, cvRdc.y);
        if (guil.etat === "toit") dessinerGuillaumeToit(cvRdc.x, cvRdc.y);
        return r;
      } });
      if (guil.etat === "court" || guil.etat === "saute") ents.push({ y: guil.etat === "saute" ? 9999 : guil.y, dessin: () => dessinerCollegue(guil) });
    }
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
    if (rdc) dessinerBouffees();
    if (rdc && porteGarage.p > 0 && cvRdc.y + 245 > PORTE_GARAGE.y0) linteau();
    if (gouttes.length) {
      ctx.fillStyle = "#7fc4ff";
      for (const g of gouttes) { ctx.globalAlpha = Math.max(0, 1 - g.t / 0.7); ctx.fillRect(Math.round(g.x), Math.round(g.y), 2, 3); }
      ctx.globalAlpha = 1;
    }
    if (niv.cle === "etage") froid.dessiner(ctx, cam.x, cam.y, vueW, vueH);   // bureau de Guillaume
    majBulles();
    majBoutons();
  }

  function dessinerJoueur() {
    const saut = joueur.saut >= 0 && temps - joueur.saut < 0.3 ? Math.round(Math.sin((temps - joueur.saut) / 0.3 * Math.PI) * 6) : 0;
    const dx = temps < (joueur.secousse || 0) || froid.grelotte ? (Math.floor(temps * 34) % 2 ? 1 : -1) : 0;
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y - saut;
    const col = joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
    ctx.globalAlpha = joueur.alpha;
    ctx.drawImage(planches[ALEX_K], col * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerCollegue(c) {
    const dx = temps < (c.secousse || 0) ? (Math.floor(temps * 34) % 2 ? 2 : -2) : 0;
    const dy = c.dy || 0;
    const x = Math.round(c.x) - PIED_X + dx, y = Math.round(c.y) - PIED_Y - Math.round(dy);
    ctx.globalAlpha = c.alpha === undefined ? 1 : c.alpha;
    if (c.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
    } else {
      const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
      SONS.pas(c, col, c.x, c.y);
      ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    }
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }

  // ---------------- dessin de la route (et de l'arrivée, posée au-dessus de la ligne B) ----------------
  function calques(c, oy, r, ybas) {
    const [px, py, w, h] = r;
    for (const [cle, x, y, ow, oh, ax, ay] of c.d.objets) {
      if (cle + oy <= ybas) continue;
      if (x > px + w || x + ow < px || y + oy > py + h || y + oy + oh < py) continue;
      ctx.drawImage(c.imObjets, ax, ay, ow, oh, x, y + oy, ow, oh);
    }
  }
  function copiesRoute() {                                       // décalages des copies de la bande visibles
    const l = [];
    for (let k = Math.floor(cam.y / L); k * L < cam.y + vueH; k++)
      if (route.B === null || k * L >= route.B) l.push(k * L);
    return l;
  }
  function dessinerVoiture(v) {
    const [sx, sy, w, h] = imRect(v.type === "toupie" && Math.floor(temps / 0.25) % 2 ? "toupie_2" : v.type);
    ctx.save();
    ctx.globalAlpha = v.alpha;
    ctx.translate(v.x, v.y);
    if (v.angle) ctx.rotate(v.angle);
    ctx.drawImage(imRS, sx, sy, w, h, -v.l / 2, -v.h / 2, w, h);
    // clignotant (avant et arrière, du côté où elle va)
    if (v.cligno !== null && v.vers !== null && Math.floor((temps - v.cligno) * 3) % 2 === 0) {
      const s = VOIES[v.vers] < v.x ? -1 : 1;
      ctx.fillStyle = "#ffa020";
      ctx.fillRect(s * (v.l / 2 - 5) - 3, -v.h / 2 + 1, 6, 5);
      ctx.fillRect(s * (v.l / 2 - 5) - 3, v.h / 2 - 7, 6, 5);
    }
    ctx.restore();
    return [v.x - v.l / 2 - 20, v.y - v.h / 2 - 20, v.l + 40, v.h + 40];
  }
  function dessinerCV() {
    const boite = [cv.x - CV.l / 2 - 10, cv.y - CV.h / 2 - 10, CV.l + 20, CV.h + 20];
    if (temps < cv.cligne && Math.floor(temps * 10) % 2 === 0) return boite;
    ctx.save();
    ctx.translate(cv.x, cv.y);
    ctx.rotate(cv.angle);
    const [sx, sy, w, h] = imRect("deux_cv_p");
    ctx.drawImage(imRS, sx, sy, w, h, -CV.l / 2, -CV.h / 2, w, h);
    if (!route.sansGuillaume) dessinerGuillaumeToit(-CV.l / 2, -CV.h / 2, true);
    ctx.restore();
    return boite;
  }
  function dessinerFeux() {
    for (const [k, f] of Object.entries(route.feux)) {
      if (!f.rouge) continue;
      for (const [x, y] of FEUX) {
        const yy = Number(k) * L + y;
        ctx.fillStyle = "#1e3a26"; ctx.fillRect(x - 3, yy - 40, 7, 6);     // vert éteint
        ctx.fillStyle = "#ff3a30"; ctx.fillRect(x - 3, yy - 54, 7, 6);     // rouge allumé
        ctx.fillStyle = "rgba(255,80,60,.35)"; ctx.fillRect(x - 5, yy - 56, 11, 10);
      }
    }
  }
  function dessinerRoute() {
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -Math.round(cam.y * echelle));
    const copies = copiesRoute();
    for (const oy of copies) ctx.drawImage(cartes.route.im, 0, oy);
    if (route.B !== null && route.OY + 1088 > cam.y) ctx.drawImage(cartes.arrivee.im, 0, route.OY);
    dessinerFeux();
    for (const p of route.peaux) {
      const [sx, sy, w, h] = imRect("peau");
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.drawImage(imRS, sx, sy, w, h, -w / 2 * 1.4, -h / 2 * 1.4, w * 1.4, h * 1.4);
      ctx.restore();
    }
    if (pieton.k !== null && Math.abs(pieton.y - cam.y - vueH / 2) < vueH) ctx.drawImage(IM_PIETON, pieton.x - 6, pieton.y - 4);
    // entités triées par profondeur, puis les calques des objets devant elles
    const ents = route.voitures.map((v) => ({ y: v.y + v.h / 2, dessin: () => dessinerVoiture(v) }));
    if (!cv.cachee) ents.push({ y: cv.y + CV.h / 2, dessin: dessinerCV });
    for (const e of arr.ents) ents.push(e);
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const r = e.dessin();
      if (!r) continue;
      for (const oy of copies) calques(cartes.route, oy, r, e.y);
      if (route.B !== null) calques(cartes.arrivee, route.OY, r, e.y);
    }
    dessinerBouffees();
    // fumée des voitures en toupie
    for (const f of fumees) {
      ctx.globalAlpha = 0.5 * (1 - f.t / f.vie);
      ctx.fillStyle = "#d8d8d4";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // banane en cloche
    const b = route.banane;
    if (b && b.x !== undefined) {
      const [sx, sy, w, h] = imRect("banane"), s = 1.6 * (1 + 0.7 * Math.sin(Math.PI * b.k));
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(temps * 14);
      ctx.drawImage(imRS, sx, sy, w, h, -w * s / 2, -h * s / 2, w * s, h * s);
      ctx.restore();
    }
    if (DEBUG) {
      ctx.strokeStyle = "rgba(0,255,0,.8)"; ctx.lineWidth = 2;
      ctx.strokeRect(cv.x - CV.dl, cv.y - CV.dh, 2 * CV.dl, 2 * CV.dh);
      for (const v of route.voitures) ctx.strokeRect(v.x - v.l / 2 + 10, v.y - v.h / 2 + 8, v.l - 20, v.h - 16);
    }
    majBulles();
  }

  // ---------------- arrivée : Alexandre K file dans le hall, Guillaume et la trottinette ----------------
  const arr = { ents: [], k: null, g: null, chapeau: null, zoom: { v: 1 }, suivi: null };
  const persoArrivee = (num) => ({ num, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau: "route",
    etat: "", chemin: [], alpha: 1, vitesse: VITESSE });
  function majArrivee(dt) {
    for (const p of [arr.k, arr.g]) if (p && p.chemin.length) suivre(p, dt, p.vitesse);
    if (arr.zoom.v !== zoomRoute) { zoomRoute = arr.zoom.v; redimensionner(); }
    if (arr.suivi) {             // caméra sur Guillaume, bornée à la carte du chantier (et au début de la rue)
      const e = arr.suivi, OY = route.OY, k = 1 - Math.exp(-dt * 5);
      const tx = Math.max(0, Math.min(e.x - vueW / 2, 640 - vueW));
      const ty = Math.max(OY, Math.min(e.y - 30 - vueH / 2, OY + 1288 - vueH));
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    }
    const c = arr.chapeau;
    if (c) {
      const k = Math.min(1, (temps - c.t0) / c.duree);
      c.x = c.x0 + (c.x1 - c.x0) * k;
      c.y = c.y0 + (c.y1 - c.y0) * k - Math.sin(Math.PI * k) * c.haut;
      c.a = c.a0 + (c.a1 - c.a0) * k;
    }
  }
  // trottinette de profil : regard du côté où il roule (sprites « _g » = miroir, vers la gauche)
  const TROT = RS.meta.trot, CHUTE = RS.meta.chute;
  function coteTrottinette(g) {
    if (g.chemin.length) {
      const dx = g.chemin[0][0] - g.x;
      if (Math.abs(dx) > 1) g.cote = dx > 0 ? "" : "_g";
    }
    return g.cote || "";
  }
  function piedsTrottinette(g) {
    const s = coteTrottinette(g);
    return [s ? TROT.l - TROT.px : TROT.px, TROT.py, s];
  }
  function dessinerTrottinette(g) {
    const x = Math.round(g.x), y = Math.round(g.y);
    if (g.pose === "chute" || g.pose === "chute_nu") {
      const s = coteTrottinette(g), cx = x - CHUTE.l / 2, cy = y - CHUTE.h + 3;
      dessinerRS(g.pose + s, cx, cy);
      return [cx, cy, CHUTE.l, CHUTE.h];
    }
    const [px, py, s] = piedsTrottinette(g);
    const bob = g.bouge ? Math.round(Math.abs(Math.sin(temps * 9))) : 0;
    dessinerRS(g.pose + s, x - px, y - py - bob);
    return [x - px, y - py, TROT.l, TROT.h];
  }
  function dessinerChapeau() {
    const c = arr.chapeau;
    if (!c) return null;
    const [sx, sy, w, h] = imRect(c.nom || "chapeau");
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    ctx.drawImage(imRS, sx, sy, w, h, -w / 2, -h / 2, w, h);
    ctx.restore();
    return null;
  }

  // ---------------- debug ----------------
  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "rgba(0,255,0,.8)";
    for (const o of niv.cle === "rdc" ? [PLAN, DEUX_CV] : []) { ctx.beginPath(); ctx.arc(o.x, o.sol, o.portee, 0, 7); ctx.stroke(); }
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
  // ---------------- déroulé ----------------
  // =====================================================================================
  async function sceneTitre() {
    etat.plan = "horloge";
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  async function sceneOuverture() {
    entrer("rdc", ...POSTE_K, "bas");
    etat.plan = "carte";
    cam.colle = true;
    phase("cine");
    await fondre(0, 1.2);
    modifier();
    await attendre(DUREE_JAUGES + 0.3);
    await sceneAppel();
  }

  // l'appel : une bulle à la fois (toucher pour passer), sueur, petits sauts, le téléphone vibre entre deux
  async function sceneAppel() {
    phase("cine");
    joueur.secousse = temps + 1.2;
    // sonnerie Nokia, une fois, puis il décroche
    SONS.jouer("nokia");
    dire(joueur, T.sonnerie, 3, "cri");
    await attendre(Math.max(1.4, SONS.duree("nokia") || 3));
    joueur.finBulle = 0;
    phase("appel");
    for (const [i, texte] of T.appel.entries()) {
      appel.passer = false;
      joueur.saut = temps;
      if (i >= 3) for (let n = 0; n < 3; n++) attendre(n * 0.25).then(suer);
      const d = Math.max(APPEL_MIN, 1 + texte.length * 0.04);
      dire(joueur, texte, d + 1, i === T.appel.length - 1 ? "cri" : "");
      await Promise.race([attendre(d), quand(() => appel.passer)]);
      appel.passer = false;
      if (i < T.appel.length - 1) {
        joueur.finBulle = 0;
        joueur.secousse = temps + 0.3;
        await Promise.race([attendre(0.3), quand(() => appel.passer)]);
      }
    }
    phase("cine");
    await attendre(0.4);
    joueur.finBulle = 0;
    await dire(joueur, T.apres_appel[0], 2.4);
    await dire(joueur, T.apres_appel[1], 2.4);
    await dire(joueur, T.pense_megane, 2.6, "pensee");
    etat.etape = "megane";
    phase("libre");
  }

  async function sceneChristina(c) {
    if (etat.etape !== "megane" || dlg) return;
    phase("cine");
    await ouvrirDialogue(T.christina, CHRISTINA);
    c.dir = c.poste.dir;
    etat.etape = "plan";
    phase("libre");
  }

  async function sceneAlexandre(a) {
    if (etat.etape !== "alexandre" || dlg) return;
    phase("cine");
    await ouvrirDialogue(T.alexandre, ALEXANDRE);
    etat.etape = "voiture";
    a.dir = "haut";
    await dire(a, T.alexandre_pensee, 2.2, "pensee");
    await dire(joueur, T.alexandre_k_apres, 2.6);
    phase("libre");
  }

  // la 2CV : dialogue avec lui-même, puis le départ
  async function sceneDeuxCV() {
    if (etat.etape !== "voiture" || dlg) return;
    etat.etape = "depart";
    phase("cine");
    joueur.dir = "droite";
    await ouvrirDialogue(T.deux_cv, null);
    await sceneDepart();
  }

  async function sceneDepart() {
    etat.etape = "depart";
    phase("cine");
    const g = perso(GUILLAUME);
    if (g) g.etat = "parti";
    // Alexandre K monte : il disparaît derrière la portière
    await animer(joueur, "alpha", 0, 0.35);
    cvRdc.demarre = temps;                                // démarreur, puis ralenti (majMoteur)
    cam.cible = { x: cvRdc.x + 47, y: cvRdc.y + 150 };
    await attendre(0.4);
    await animer(porteGarage, "p", 1, 1.4);
    cvRdc.recul = true;
    await attendre(0.3);
    // marche arrière sur le trottoir
    const y0 = cvRdc.y;
    await new Promise((ok) => {
      const t0 = temps;
      anims.push(() => {
        const k = Math.min(1, (temps - t0) / 2);
        cvRdc.y = y0 + CV_RECUL * (k * k * (3 - 2 * k));
        cam.cible.y = cvRdc.y + 160;
        if (k >= 1) ok();
        return k < 1;
      });
    });
    cvRdc.recul = false;
    // Guillaume sort en courant par la porte d'entrée et saute sur le toit
    Object.assign(guil, { x: PORTE[0], y: PORTE[1], dir: "bas", etat: "court", alpha: 1, dy: 0 });
    cam.cible = guil;
    const bord = cvRdc.x - 20, ytoit = cvRdc.y + 150;
    await parcourir(guil, [[PORTE[0], 1966], [bord, 1966]], 2.6 * M);
    guil.dir = "droite";
    await attendre(0.15);
    guil.etat = "saute";
    const sx = guil.x, sy = guil.y, cx = cvRdc.x + 47, t0 = temps;
    await new Promise((ok) => anims.push(() => {
      const k = Math.min(1, (temps - t0) / 0.45);
      guil.x = sx + (cx - sx) * k;
      guil.y = sy + (ytoit - sy) * k;
      guil.dy = Math.sin(Math.PI * k) * 36 + k * 14;
      if (k >= 1) ok();
      return k < 1;
    }));
    guil.etat = "toit";
    cam.cible = { x: cvRdc.x + 47, y: cvRdc.y + 150 };
    await attendre(0.8);
    await ouvrirDialogue(T.toit, GUILLAUME);
    await attendre(0.3);
    await fondre(1, 0.6);
    cacherBulles();
    await sceneAffiche();
  }

  async function sceneAffiche() {
    etat.plan = "affiche";
    affiche.t0 = temps;
    ecranNoir.v = 0;
    SONS.musique("theme_route", { reprise: false, fondu: 0.4 });  // de l'affiche à l'arrivée sur le chantier
    await attendre(1.8 + 4.5);                                  // affiche laissée 3 s de plus (retouche)
    await fondre(1, 0.6);
    await demarrerRoute();
  }

  function placerRoute() {
    vueRoute = true;
    bouffees.length = 0;
    redimensionner();
    niv = cartes.route;
    etat.plan = "route";
    etat.etape = "route";
    cam.x = 0;
    cam.y = 2 * L + 2900 - vueH * 0.72;                          // pavillons, puis le carrefour
    cv.ecran = vueH * 0.72;
    cv.x = VOIES[0];
    cv.y = cam.y + cv.ecran;
    guil.etat = "absent";
    joueur.niveau = "route";
    joueur.etat = "";
  }
  async function demarrerRoute() {
    placerRoute();
    phase("cine");
    route.defile = 0;
    await fondre(0, 0.6);
    consigne(T.consigne_jeu);
    SONS.musique("theme_route", { reprise: false, volume: 0.3, fondu: 0.5 });   // la musique continue, plus bas, sous le jingle
    SONS.jouer("depart_course");                                // départ façon course de karts
    await attendre(Math.max(3, SONS.duree("depart_course") - 0.3));
    SONS.musique("theme_route", { fondu: 0.5 });
    consigne("");
    ui.chrono.textContent = chrono(DUREE_JEU);
    ui.chrono.classList.add("visible");
    Object.assign(route, { actif: true, t: 0, prochaine: temps + 0.6 });
    phase("jeu");
  }

  // fin du chrono : plus de voitures ; la carte du chantier arrive, la 2CV se gare toute seule
  async function sceneArrivee() {
    phase("cine");
    relacherManette();
    SONS.musique(null, { fondu: 0.4 });
    SONS.jouer("fin_course");
    attendre(SONS.duree("fin_course") || 6).then(() => SONS.musique("theme_jeu", { fondu: 2 }));
    ui.chrono.classList.remove("visible");
    ui.pouvoir.classList.remove("eteint", "recharge");
    await quand(() => cv.gare);
    const OY = route.OY, ax = PTS.arret.x, ay = OY + PTS.arret.y;
    await attendre(0.5);
    // Alexandre K sort (portière gauche) et file dans le hall de la résidence
    const k = arr.k = persoArrivee(ALEX_K);
    Object.assign(k, { x: ax - CV.l / 2 - 11, y: ay - 6, dir: "gauche" });
    arr.ents.push({ get y() { return k.y; }, dessin: () => (k.alpha > 0 ? dessinerCollegue(k) : null) });
    modifier({ ca: ARRIVEE_CA });
    await dire(k, T.sortie, 2.4);
    await parcourir(k, [[ax - CV.l / 2 - 11, OY + PTS.porte.y + 40], [PTS.porte.x, OY + PTS.porte.y + 10]], 2.2 * M);
    await animer(k, "alpha", 0, 0.3);
    // Guillaume descend du toit
    const g = arr.g = persoArrivee(GUILLAUME);
    route.sansGuillaume = true;
    Object.assign(g, { x: ax + CV.l / 2 + 11, y: ay + 20, dir: "bas", pose: null });
    arr.ents.push({ get y() { return g.y; }, dessin: () => (g.cache ? null : g.pose ? dessinerTrottinette(g) : dessinerCollegue(g)) });
    await dire(g, T.descend, 2.2);
    // le coffre
    await parcourir(g, [[ax + CV.l / 2 + 11, ay + CV.h / 2 + 30], [PTS.trottinette[0].x, OY + PTS.trottinette[0].y]], VITESSE);
    g.dir = "haut";
    // gros plan sur Guillaume pour la trottinette (vue de la route : 10 m de large, trop petit sur téléphone)
    route.cameraLibre = true;
    arr.suivi = g;
    animer(arr.zoom, "v", ZOOM_TROTTINETTE, 1);
    await attendre(0.4);
    await dire(g, T.coffre, 3);
    g.pose = "trot"; g.dir = "bas";
    // trottinette : deux chutes (nid-de-poule, planche), chapeau envolé à la 2e
    const P = PTS.trottinette.map((p) => [p.x, OY + p.y]);
    await parcourir(g, [P[1]], 1.6 * M);
    g.pose = "chute";
    SONS.jouer("chute");
    await dire(g, T.chute1, 2.2);
    g.pose = "trot";
    await parcourir(g, [P[2]], 1.6 * M);
    g.pose = "chute_nu";
    SONS.jouer("chute");
    const ch = RS.meta.chapeau, sens = g.cote ? -1 : 1;                 // le chapeau part vers l'avant
    arr.chapeau = { x0: g.x + sens * 30, y0: g.y - 30, x1: g.x + sens * 90, y1: g.y - 120, haut: 30, a0: sens * 1.6,
      a1: sens * 2.6, t0: temps, duree: 0.8, x: g.x, y: g.y, a: 0, nom: "chapeau" + (g.cote || "") };
    arr.ents.push({ y: 1e9, dessin: dessinerChapeau });
    await dire(g, T.chute2, 2.4);
    g.pose = "trot_nu";
    await attendre(0.3);
    // d'un geste du bâton, le chapeau revient sur sa tête
    const [, , cw, chh] = imRect("chapeau");
    const [tpx, tpy] = piedsTrottinette(g);
    Object.assign(arr.chapeau, { x0: arr.chapeau.x, y0: arr.chapeau.y, x1: g.x - tpx + (g.cote ? ch.xg : ch.x) + cw / 2,
      y1: g.y - tpy + ch.y + chh / 2, haut: 24, a0: arr.chapeau.a, a1: 0, t0: temps, duree: 0.7 });
    await attendre(0.7);
    arr.chapeau = null;
    g.pose = "trot";
    dire(g, T.repart, 2.4);
    await parcourir(g, P.slice(3, -1), 1.8 * M);
    // il continue en zigzag sur la route jusqu'à sortir de l'écran (par le bas), sans s'arrêter
    const suite = [];
    for (let i = 0, y = P[P.length - 2][1]; i < 40; i++) suite.push([i % 2 ? 384 : 256, (y += 96)]);
    parcourir(g, suite, 1.8 * M);
    await animer(arr.zoom, "v", 1, 1.2);                       // retour à la vue entière
    await quand(() => g.y - TROT.h > cam.y + vueH);
    g.chemin = [];
    g.cache = true;
    // voix du hall, puis fin
    const hall = { x: PTS.porte.x, y: OY + PTS.porte.y, haut: 40, niveau: "route" };
    await dire(hall, T.hall, 2.8, "cri");
    await attendre(0.4);
    await fondre(1, 1.4);
    await sceneFin();
  }

  async function sceneFin() {
    phase("fin");
    cacherBulles();
    await attendre(0.6);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Voitures dépassées : ${route.depasses}<br>Bananes lancées : ${route.bananes}<br>Chocs : ${route.chocs}<br>` +
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [ALEX_K, ...Object.keys(POSTES).map(Number)];
    const PORTRAITS = [ALEX_K, CHRISTINA, ALEXANDRE, GUILLAUME];
    const [marches, ports, ims, dodo, zz, rs, aff, garage, teaser] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all(PORTRAITS.map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue03_dodo.png`),
      charger(`${SPRITES}effet_zz.png`),
      charger(`${SPRITES}route_sprites.png`),
      charger(`${SPRITES}affiche.png`),
      charger("donnees/rdc_garage_vide.png"),
      charger(`${SPRITES}teaser_sprites.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    PORTRAITS.forEach((n, i) => { portraits[n] = ports[i]; });
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    imDodo = dodo; imZz = zz; imRS = rs; imAffiche = aff; imGarage = garage; imTeaser = teaser;
    fermerPorteLocal();
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    window.__niveau = { etat, joueur, collegues, jauges, cam, route, cv, guil, cvRdc, arr, moteur, bouffees, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, get vueH() { return vueH; }, entrer, parlerA, modifier, lancerBanane, cibleBanane, chemin,
      cartes, actions, agirProche, lirePlan, toucherDeuxCV, cvDansDecor, versTravaux, nouvelleVoiture, finRoute,
      set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["nokia", "depart_course", "fin_course", "klaxon", "dixie", "lancer", "derapage", "cabosse", "glissade", "chute", "moteur_2cv", "moteur_ralenti", "moteur_route"]);
    if (!["affiche", "jeu", "arrivee"].includes(DEPUIS)) SONS.musique("theme_jeu");
    else if (DEPUIS === "arrivee") SONS.musique("theme_route", { reprise: false });
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneOuverture(); return; }
    etat.plan = "carte";
    ecranNoir.v = 0;
    cam.colle = true;
    if (DEPUIS === "affiche") { ecranNoir.v = 1; await sceneAffiche(); return; }
    if (DEPUIS === "jeu") { ecranNoir.v = 1; await demarrerRoute(); return; }
    if (DEPUIS === "arrivee") {
      ecranNoir.v = 1;
      placerRoute();
      route.t = DUREE_JEU - 3;
      await fondre(0, 0.3);
      Object.assign(route, { actif: true, prochaine: temps + 0.5 });
      phase("jeu");
      return;
    }
    const etapes = { libre: "megane", plan: "plan", alexandre: "alexandre", voiture: "voiture", depart: "voiture" };
    etat.etape = etapes[DEPUIS] || "megane";
    if (DEPUIS === "alexandre") entrer("etage", ...libre(cartes.etage, ...centreCase("14.9")), "haut");
    else if (DEPUIS === "voiture" || DEPUIS === "depart") entrer("rdc", DEUX_CV.x - 10, DEUX_CV.sol, "droite");
    else entrer("rdc", ...POSTE_K, "bas");
    if (DEPUIS === "depart") { await sceneDeuxCV(); return; }
    phase("libre");
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
