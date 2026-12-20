/*
 * Niveau 2 (9h00) : Eric, « La Visio du dernier recours ». Scénario de Camille du 2026-12-16.
 *
 * 1. Fondu sur l'horloge à 9h00 et titre ; Eric à son bureau (RDC 9.6) ; scores affichés en haut,
 *    qui remontent et disparaissent ; dialogue avec lui-même.
 * 2. Bureau libre : joystick ; clic sur un collègue = bulle « je travaille » (Adelson est retourné à
 *    son bureau, à l'étage, et travaille normalement). Bureau de Guillaume (étage 9.2) : froid et
 *    flocons comme au niveau 1 ; dialogue du Mage Glacé, qui envoie Eric vers Vincent.
 * 3. Retour au bureau : disque sur l'écran d'Eric -> gros plan sur l'écran, appel visio à Vincent
 *    (ancien collègue, portraits sprites/ancien01_portraits.png), dialogue, partage d'écran.
 * 4. Mini-jeu sur l'estimatif partagé : 6 lots ; Vincent donne son estimation et une phrase (boîte
 *    de dialogue sous l'écran) ; une jauge verticale fait des allers-retours entre 0 et 4 fois son
 *    estimation ; STOP pile sur x2 : CA +3 ; sous x1 ou au-dessus de x3 : CA -3 ; paliers entre
 *    les deux (zones de couleur). Super pouvoir (une seule fois) : demander à ChatGPT -> dialogue,
 *    +3 d'office sur le lot en cours.
 * 5. Fin de la visio (nougat), retour sur la carte : Eric veut imprimer l'estimatif et le poser sur
 *    le bureau d'Arnaud. Au copieur (RDC 26.2), Christina photocopie ses factures et l'envoie
 *    promener ; bulles de pensée d'Eric ; disque sur le bureau de Christina (accueil, 19.8) : Eric
 *    lui fait croire qu'Arnaud l'appelle sur son portable ; elle court à son bureau et fouille ses
 *    tiroirs en suant (bulles en boucle). Eric récupère l'estimatif au copieur et le pose sur le
 *    bureau d'Arnaud (16.3) : « mission accomplie », fin du niveau (scores).
 *
 * Textes : textes_niveau2.js. Tests : ?depuis=libre|guillaume|visio|jeu|imprimer, ?vite=4, ?debug=1,
 * ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut, en attendant les codes).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU2;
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
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie"];
  const DUREE_LIGNE = 1.2;
  const ZONE_MORTE = 0.18;
  const DISQUE = 20, PORTEE = 48, PORTEE_PERSO = 80;
  const ERIC = 7, GUILLAUME = 12, ADELSON = 3, JEREMIE = 11, VINCENT = "vincent";

  // scores : points sans borne ; départ à 10 (ou ?ca=&amb= en attendant les codes de sauvegarde)
  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;              // s d'affichage après un changement

  // mini-jeu : écart |r - 2| au double (r = montant / estimation de Vincent) -> points de CA ;
  // au-delà de 1 (sous x1 ou au-dessus de x3) : -3
  const PALIERS = [[0.12, 3], [0.25, 2], [0.4, 1], [0.55, 0], [0.75, -1], [1.0, -2]];
  const COULEURS = { 3: "#2fbf4a", 2: "#8fd14f", 1: "#d6e04a", 0: "#f2c94c", "-1": "#f2994a", "-2": "#e8663d", "-3": "#c8322c" };
  const RATIO_MAX = 4;
  // s pour aller de x0 à x4, par lot : de plus en plus vite (vitesses relevées de 20 % le 2026-12-16)
  const TRAJETS = [2.0, 1.8, 1.55, 1.3, 1.1, 0.9].map((t) => t / 1.2);
  const TRAJET = (i) => TRAJETS[Math.min(i, TRAJETS.length - 1)];
  const points = (r) => { const e = Math.abs(r - 2); for (const [s, p] of PALIERS) if (e <= s) return p; return -3; };

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_ERIC = [320, 520];                       // RDC 9.6, devant sa chaise, face à l'écran
  const BUREAU_ERIC = { x: 320, y: 528, sol: 526 };    // disque sur l'écran (vu de dos)
  // suite après la visio : copieur, bureau de Christina, bureau d'Arnaud (disques avec leur portée)
  const COPIEUR = { x: 96, y: 1600, sol: 1628, portee: 60 };          // copieur, RDC 26.2
  const CHRISTINA_COPIEUR = [136, 1612];                               // à droite du copieur
  const BUREAU_CHRISTINA = { x: 470, y: 1196, sol: 1220, portee: 90 }; // accueil, côté Christina
  const POSTE_CHRISTINA = [490, 1140];
  const FOUILLE_X0 = 432, FOUILLE_X1 = 548;                            // allers-retours devant son bureau
  const BUREAU_ARNAUD = { x: 168, y: 960, sol: 984, portee: 70 };      // bureau du dirigeant, 16.3
  const ZONE_GUILLAUME = { x0: 56, y0: 462, x1: 236, y1: 630 };   // pieds dans le bureau 02 (9.2)
  const CADRE_GUILLAUME = { x0: 42, y0: 411, x1: 246, y1: 636 };  // non blanchi (murs compris)
  // collègues présents : n°, niveau, position (case ou [x, y]), orientation ; Arnaud est sur
  // chantier, Jean-Michel et Michel sont partis par l'escalier du sas ; Adelson est retourné à son
  // bureau et travaille normalement ; Jérémie est à son poste
  const CHRISTINA = 10;
  const COLLEGUES = [
    [8, "rdc", [120, 520], "bas"], [6, "rdc", [124, 842], "haut"],
    [CHRISTINA, "rdc", POSTE_CHRISTINA, "bas"], [9, "rdc", [487, 1302], "haut"],
    [GUILLAUME, "etage", "9.2", "droite"], [14, "etage", "12.2", "droite"], [4, "etage", "9.9", "bas"],
    [ADELSON, "etage", "9.7", "bas"], [JEREMIE, "etage", [521, 668], "haut"],
    [5, "etage", "13.9", "bas"], [2, "etage", "15.9", "haut"],
  ];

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
    echelle = Math.max(2, Math.round(ecran.width / 384));    // ~6 m de large, comme jeu.js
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
  const milliers = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const keur = (n) => `${milliers(n)} k€`;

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
  const FLOCONS = [
    sprite([".w.", "wWw", ".w."], { w: "rgba(255,255,255,.75)", W: "#ffffff" }),
    sprite(["W"], { W: "#ffffff" }),
    sprite(["w.w", ".W.", "w.w"], { w: "rgba(230,244,255,.8)", W: "#ffffff" }),
  ];
  const GOUTTE = sprite([
    "..o..",
    ".obo.",
    ".obo.",
    "owbbo",
    "owbbo",
    "obbbo",
    ".ooo.",
  ], { o: "#2f79b8", b: "#7fd0ff", w: "#ffffff" });
  // estimatif imprimé, posé sur le bureau d'Arnaud (7x9)
  const FEUILLE = sprite([
    "kkkkkk.",
    "kwwwwkk",
    "kwggwwk",
    "kwwwwwk",
    "kwgggwk",
    "kwwwwwk",
    "kwgggwk",
    "kwwwwwk",
    "kkkkkkk",
  ], { k: "#8a8f96", w: "#fbfbf6", g: "#9fa6ae" });
  // icônes de la barre de visio (micro, caméra, raccrocher), 9x9
  const ICONES = {
    micro: sprite([
      "...www...", "..wwwww..", "..wwwww..", "..wwwww..", "w.wwwww.w", "w..www..w", ".w.....w.", "..wwwww..", "....w....",
    ], { w: "#ffffff" }),
    camera: sprite([
      ".........", "wwwwww...", "wwwwww.w.", "wwwwwwww.", "wwwwwwww.", "wwwwww.w.", "wwwwww...", ".........", ".........",
    ], { w: "#ffffff" }),
    raccrocher: sprite([
      ".........", ".........", ".wwwwwww.", "wwwwwwwww", "ww.....ww", "ww.....ww", ".........", ".........", ".........",
    ], { w: "#ffffff" }),
    partage: sprite([
      "wwwwwwwww", "w.......w", "w...w...w", "w..www..w", "w.wwwww.w", "w...w...w", "wwwwwwwww", "...www...", ".wwwwwww.",
    ], { w: "#ffffff" }),
  };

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
    jeu: $("jeu"), jauges: $("jauges"), bulle: $("bulle"), bulles: $("bulles"),
    joystick: $("joystick"), manette: $("manette"),
    vincent: $("vincent"), vPortrait: document.querySelector("#vincent .portrait"),
    vTexte: document.querySelector("#vincent .texte"), stop: $("stop"), chatgpt: $("chatgpt"),
    dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
    dlgPrec: $("dlg-prec"), dlgSuiv: $("dlg-suiv"), dlgFin: $("dlg-fin"), dlgNum: $("dlg-num"),
    fin: $("fin-niveau"), rejouer: $("rejouer"),
  };
  ui.stop.textContent = T.stop;
  const corps = document.body.classList;
  function phase(nom) {
    etat.phase = nom;
    for (const c of [...corps]) if (c.startsWith("phase-")) corps.remove(c);
    corps.add("phase-" + nom);
    corps.toggle("controle", nom === "libre");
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

  function bloqueCarte(c, x, y) {
    const d = c.d, k = d.case;
    const x0 = Math.floor((x - DEMI_L) / k), x1 = Math.floor((x + DEMI_L) / k);
    const y0 = Math.floor((y - HAUT) / k), y1 = Math.floor(y / k);
    if (x0 < 0 || y0 < 0 || x1 >= d.colonnes || y1 >= d.lignes) return true;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++)
        if (c.grille[j * d.colonnes + i]) return true;
    return false;
  }
  function bloque(x, y) {
    if (bloqueCarte(niv, x, y)) return true;
    for (const c of collegues)
      if (c.niveau === niv.cle && Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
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

  function deplacer(dx, dy) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 1.5) || 1;
    const sx = dx / n, sy = dy / n;
    for (let k = 0; k < n; k++) {
      if (sx) {
        if (!bloque(joueur.x + sx, joueur.y)) joueur.x += sx;
        else if (Math.abs(sy) < Math.abs(sx) * 0.4) contourner("y", sx);
      }
      if (sy) {
        if (!bloque(joueur.x, joueur.y + sy)) joueur.y += sy;
        else if (Math.abs(sx) < Math.abs(sy) * 0.4) contourner("x", sy);
      }
    }
  }
  function contourner(axe, pas) {
    for (let off = 1; off <= 7; off++)
      for (const s of [1, -1]) {
        const ox = axe === "x" ? s * off : pas, oy = axe === "y" ? s * off : pas;
        const lx = axe === "x" ? s * off : 0, ly = axe === "y" ? s * off : 0;
        if (!bloque(joueur.x + lx, joueur.y + ly) && !bloque(joueur.x + ox, joueur.y + oy)) {
          joueur.x += axe === "x" ? s * Math.min(1, Math.abs(pas)) : 0;
          joueur.y += axe === "y" ? s * Math.min(1, Math.abs(pas)) : 0;
          return;
        }
      }
  }

  // ---------------- état ----------------
  const etat = {
    phase: "noir", plan: "noir",
    guillaumeParle: false, dansBureauG: false, froid: 0,
    // après la visio : "avant", "imprimer", "chasser" (disque sur le bureau de Christina),
    // "leurre" (Christina part fouiller), "porter" (estimatif en main), "fini"
    etape: "avant", depose: false,
  };
  const joueur = { num: ERIC, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, tremble: 0, grelotte: false, geste: 0, haut: PIED_Y };
  let collegues = [];
  const flocons = [];
  const planches = {}, portraits = {};
  let imActionChristina = null, imActionEric = null;
  const gouttes = [];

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
    if (etat.phase === "jeu") {
      if (e.repeat) return;
      if (["Space", "Enter", "KeyE"].includes(e.code)) { arreter(); e.preventDefault(); }
      else if (e.code === "KeyC" || e.code.startsWith("Shift")) { demanderChatGPT(); e.preventDefault(); }
      return;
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

  const cam = { x: 0, y: 0 };
  // emprise du joystick affiché, avec une marge : rien n'y est cliquable
  function surCommande(x, y) {
    if (!corps.contains("tactile-actif") || !corps.contains("controle")) return false;
    const r = ui.joystick.getBoundingClientRect(), m = 24;
    return r.width > 0 && x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
  }
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") activerTactile();
    if (e.target.closest && e.target.closest("button")) return;
    if (dlg || etat.phase !== "libre") return;
    const a = surCommande(e.clientX, e.clientY) ? null : cibleSous(e.clientX, e.clientY);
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
  ui.stop.addEventListener("pointerdown", (e) => {
    e.preventDefault(); arreter();
    ui.stop.classList.add("appui");
    setTimeout(() => ui.stop.classList.remove("appui"), 110);
  });
  ui.chatgpt.addEventListener("pointerdown", (e) => { e.preventDefault(); demanderChatGPT(); });
  ui.rejouer.addEventListener("click", () => {
    const p = new URLSearchParams();
    if (VITE !== 1) p.set("vite", VITE);
    if (params.has("ca")) p.set("ca", DEPART_CA);
    if (params.has("amb")) p.set("amb", DEPART_AMB);
    location.search = p.toString();
  });

  function direction() {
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
  function dire(qui, texte, duree, pensee) {
    if (!qui.elBulle) {
      qui.elBulle = document.createElement("div");
      ui.bulles.appendChild(qui.elBulle);
    }
    qui.elBulle.className = "bulle-perso" + (pensee ? " pensee" : "");
    qui.elBulle.textContent = texte;
    qui.finBulle = temps + (duree || 1.5 + texte.length * 0.05);
    parleurs.add(qui);
    return attendre(duree || 1.5 + texte.length * 0.05);
  }
  function majBulles() {
    const k = echelle / dpr;
    for (const q of parleurs) {
      const ex = (q.x - cam.x) * k, ey = (q.y - cam.y) * k;                // pieds à l'écran
      const vu = ex > -12 && ex < largeur + 12 && ey > 0 && ey < hauteur + 40;  // personnage à l'écran
      const visible = vu && temps < q.finBulle && (q.niveau || joueur.niveau) === niv.cle && !dlg && etat.plan === "carte";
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
  const penser = (texte) => dire(joueur, texte, 2 + texte.length * 0.055, true);

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  const PRENOM = (id) => (id === VINCENT ? "Vincent" : window.PERSOS[id - 1].prenom);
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
    const k = Math.max(1, Math.min(Math.round(2 * echelle / dpr), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
    ui.dlgG.classList.toggle("vide", !dlg.pnj);
    if (dlg.pnj) portraitStyle(ui.dlgG, dlg.pnj, exprDe("pnj"), k);
    portraitStyle(ui.dlgD, ERIC, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : ERIC);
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

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = COLLEGUES.map(([num, n, pos, dir]) => {
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: PIED_Y, bulleRecente: -1, chemin: [], anim: 0, bouge: false };
    });
  }
  function parlerA(c) {
    if (c.num === CHRISTINA && etat.etape !== "avant") { parlerChristina(c); return; }
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === GUILLAUME && !etat.guillaumeParle) { dialogueGuillaume(c); return; }
    if (c.num === GUILLAUME) { dire(c, T.guillaume_apres); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
  }
  async function dialogueGuillaume(c) {
    joueur.dir = versDir(c.x - joueur.x, c.y - joueur.y);
    await ouvrirDialogue(T.guillaume, GUILLAUME);
    etat.guillaumeParle = true;
  }

  // ---------------- après la visio : copieur, Christina, bureau d'Arnaud ----------------
  const christina = () => collegues.find((c) => c.num === CHRISTINA);

  // chemin sur la grille de collision (cases de 8 px, 8 voisins), lissé à vue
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
    pts.reverse(); pts[pts.length - 1] = vers;
    // lissage : on saute les points visibles en ligne droite
    const vue = (p, q) => {
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
      for (let t = 1; t < n; t++) if (bloqueCarte(c, p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n)) return false;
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

  async function sceneCopieur() {
    if (etat.etape !== "imprimer" || dlg || etat.phase !== "libre") return;
    etat.etape = "dispute";
    phase("cine");
    const c = christina();
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    joueur.dir = versDir(c.x - joueur.x, c.y - joueur.y);
    c.photocopie = false;
    await ouvrirDialogue(T.copieur, CHRISTINA);
    c.dir = "gauche"; c.photocopie = true;
    phase("libre");
    etat.etape = "chasser";
    for (const t of T.pensees_copieur) { await penser(t); await attendre(0.3); }
  }
  function parlerChristina(c) {
    if (etat.etape === "imprimer") { sceneCopieur(); return; }
    if (c.fouille) { dire(c, hasard(T.fouille)); return; }
    if (c.chemin.length) return;
    dire(c, T.christina_copieur);
  }
  async function sceneLeurre() {
    if (etat.etape !== "chasser" || dlg) return;
    etat.etape = "leurre";
    const c = christina();
    await ouvrirDialogue(T.leurre, CHRISTINA);
    c.photocopie = false;
    c.chemin = chemin(cartes.rdc, [c.x, c.y], POSTE_CHRISTINA) || [POSTE_CHRISTINA];
    c.vitesse = VITESSE * 1.5;                   // elle court
    await quand(() => !c.chemin.length);
    c.dir = "bas"; c.fouille = true; c.prochaineBulle = temps;
    // son portable sonne quelque part dans ses tiroirs : 4 sonneries Nokia
    const d = (SONS.duree("nokia") || 3) + 0.35;
    for (let i = 0; i < 4; i++) attendre(i * d).then(() => { if (c.fouille) SONS.jouer("nokia", { volume: 0.75, x: c.x, y: c.y, portee: 14 }); });
    await attendre(6.6);
    await penser(T.pensee_scotch);
  }
  function prendreEstimatif() {
    if (etat.etape !== "leurre") return;
    etat.etape = "porter";
    joueur.geste = 0.4;
    info(T.pris);
  }
  async function deposerEstimatif() {
    if (etat.etape !== "porter") return;
    etat.etape = "fini";
    joueur.geste = 0.4;
    etat.depose = true;
    phase("cine");
    await attendre(0.5);
    await dire(joueur, T.mission);
    await attendre(0.6);
    await sceneFin();
  }
  // arrivé près du copieur : la dispute se lance toute seule
  function majCopieur() {
    if (etat.etape === "imprimer" && etat.phase === "libre" && !dlg && niv.cle === "rdc"
        && distance(COPIEUR.x, COPIEUR.sol) < 70) sceneCopieur();
  }
  // Christina : course vers son bureau, photocopies, fouille des tiroirs (gestes, sueur, bulles)
  function majChristina(dt) {
    const c = christina();
    if (c.chemin.length) {
      let reste = (c.vitesse || VITESSE) * dt;
      while (reste > 0 && c.chemin.length) {
        const [cx, cy] = c.chemin[0], dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy);
        if (d > 0.01) c.dir = versDir(dx, dy);
        if (d <= reste) { c.x = cx; c.y = cy; reste -= d; c.chemin.shift(); }
        else { c.x += dx / d * reste; c.y += dy / d * reste; reste = 0; }
      }
      c.bouge = true; c.anim += dt * 10;
    } else { c.bouge = false; c.anim = 0; }
    if (c.fouille) {
      // allers-retours au hasard devant son bureau, arrêts pour fouiller un tiroir (bras tendu)
      if (!c.chemin.length && temps >= (c.prochainPas || 0)) {
        let x = c.x;
        for (let n = 0; n < 12; n++) {
          const essai = FOUILLE_X0 + Math.random() * (FOUILLE_X1 - FOUILLE_X0);
          if (Math.abs(essai - c.x) > 18 && !bloqueCarte(cartes.rdc, essai, c.y)) { x = essai; break; }
        }
        c.chemin = [[Math.round(x), c.y]];
        c.vitesse = VITESSE * 1.2;
        c.arret = true;
      }
      if (!c.chemin.length && c.arret) {        // arrivée : se tourne vers le bureau et fouille
        c.arret = false;
        c.dir = "bas";
        c.prochainPas = temps + 0.7 + Math.random() * 1.1;
      }
      if (!c.chemin.length && temps >= (c.prochainGeste || 0)) {
        c.prochainGeste = temps + 0.25 + Math.random() * 0.25;
        c.geste = [c.dir, c.geste && c.geste[1] ? 0 : 1];
      }
      if (temps >= c.prochaineBulle && temps >= (c.finBulle || 0) + 0.6) {
        c.iBulle = ((c.iBulle ?? -1) + 1) % T.fouille.length;
        c.prochaineBulle = temps + 3.2;
        dire(c, T.fouille[c.iBulle], 2.6);
      }
      if (temps >= (c.prochaineGoutte || 0)) {
        c.prochaineGoutte = temps + 0.1 + Math.random() * 0.14;
        const cote = Math.random() < 0.5 ? -1 : 1;
        gouttes.push({ x: c.x + cote * (6 + Math.random() * 5), y: c.y - 54 - Math.random() * 6,
          vx: cote * (30 + Math.random() * 35), vy: -70 - Math.random() * 50, vie: 0.8 });
      }
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
    }
    if (joueur.geste > 0) joueur.geste = Math.max(0, joueur.geste - dt);
  }

  // ---------------- bureau de Guillaume : froid (comme au niveau 1) ----------------
  const dansZone = (z, x, y) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1;
  function majFroid(dt) {
    const dedans = niv.cle === "etage" && dansZone(ZONE_GUILLAUME, joueur.x, joueur.y);
    if (dedans && !etat.dansBureauG && etat.phase === "libre") {
      dire(joueur, T.froid);
      joueur.tremble = 1.5;
    }
    etat.dansBureauG = dedans;
    joueur.grelotte = dedans;
    etat.froid = dedans ? Math.min(1, etat.froid + dt / 1.6) : Math.max(0, etat.froid - dt / 0.8);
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

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (etat.phase !== "libre" || dlg) return l;
    if (niv.cle !== "rdc") return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (etat.etape === "avant" && etat.guillaumeParle)
      l.push(["bureau", "Appeler Vincent", BUREAU_ERIC.x, BUREAU_ERIC.y, BUREAU_ERIC.sol, sceneVisio]);
    if (etat.etape === "imprimer") disque("copieur", "Copieur", COPIEUR, sceneCopieur);
    if (etat.etape === "chasser") disque("christina", "Bureau de Christina", BUREAU_CHRISTINA, sceneLeurre);
    if (etat.etape === "leurre" && christina().fouille) disque("copieur", "Prendre l'estimatif", COPIEUR, prendreEstimatif);
    if (etat.etape === "porter") disque("arnaud", "Bureau d'Arnaud", BUREAU_ARNAUD, deposerEstimatif);
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
    return collegues.filter((c) => c.niveau === niv.cle)
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  // personnage sous un point de l'écran
  function cibleSous(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    const wx = cam.x + (clientX - z.left) * f, wy = cam.y + (clientY - z.top) * f;
    return personnes().find((a) => Math.abs(wx - a[7].x) <= 14 && wy >= a[7].y - 60 && wy <= a[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    ecran.style.cursor = etat.phase === "libre" && !surCommande(e.clientX, e.clientY) && cibleSous(e.clientX, e.clientY) ? "pointer" : "";
  });

  const portee = (a) => a[8] || (a[6] ? PORTEE_PERSO : PORTEE);
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > portee(a)) { info("Trop loin : approche-toi"); return; }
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
      b.style.setProperty("--d", `${Math.round(DISQUE * k)}px`);
      b.style.left = `${(x - cam.x) * k}px`;
      b.style.top = `${(y - cam.y) * k}px`;
      const z = ui.jeu.getBoundingClientRect();
      b.hidden = surCommande(z.left + (x - cam.x) * k, z.top + (y - cam.y) * k);   // sous une commande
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
    const dist = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (dist > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || dist > e.r * 0.45) return;
    escalierArme = false;
    transition = true;
    (async () => {
      await fondre(1, 0.24);
      const autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      await fondre(0, 0.24);
      transition = false;
    })();
  }

  // ---------------- écran d'Eric : visio et mini-jeu ----------------
  // mode : "appel" (sonnerie), "visio" (Vincent à l'écran), "partage" (estimatif + jauge)
  const pc = { mode: "appel", t0: 0, partage: 0 };
  // mini-jeu : lot en cours, état ("annonce", "jauge", "resultat", "chat", "fini"), position de la
  // jauge (ratio de 0 à 4), résultats des lots joués, super pouvoir disponible
  const mj = { i: -1, etat: "annonce", t: 0, r: 0, resultats: [], pouvoir: true, flash: 0, texte: null, vincent: { texte: "", n: 0 } };

  function vincentDit(texte, expr) {
    mj.vincent = { texte, n: 0 };
    portraitStyle(ui.vPortrait, VINCENT, expr || "neutre", 1);
    ui.vTexte.textContent = "";
  }
  function majVincent(dt) {
    const v = mj.vincent;
    if (v.n >= v.texte.length) return;
    v.n = Math.min(v.texte.length, v.n + dt * 38);
    ui.vTexte.textContent = v.texte.slice(0, Math.floor(v.n));
  }

  function majJauge(dt) {
    if (mj.etat !== "jauge") return;
    mj.t += dt;
    const trajet = TRAJET(mj.i), u = (mj.t / trajet) % 2;
    mj.r = RATIO_MAX * (u < 1 ? u : 2 - u);
  }
  function majBoutonsJeu() {
    ui.stop.disabled = mj.etat !== "jauge";
    ui.chatgpt.disabled = !mj.pouvoir || !(mj.etat === "jauge" || mj.etat === "annonce");
    ui.chatgpt.classList.toggle("utilise", !mj.pouvoir);
    ui.chatgpt.querySelector("i").textContent = mj.pouvoir ? "1" : "0";
  }
  let finLot = null;                     // résolu quand le lot en cours est joué
  function noterLot(r, pts, chat) {
    const [, v] = T.lots[mj.i];
    mj.r = r;
    mj.resultats[mj.i] = { montant: r * v, pts, chat };
    mj.etat = "resultat";
    mj.flash = 1;
    mj.texte = { pts, r, t: 0 };
    if (pts >= 1) SONS.jouer("ding"); else if (pts <= -1) SONS.jouer("faux");
    modifier({ ca: pts });
    if (finLot) { const f = finLot; finLot = null; f(); }
  }
  function arreter() {
    if (etat.phase !== "jeu" || dlg || mj.etat !== "jauge") return;
    SONS.clic();
    noterLot(mj.r, points(mj.r), false);
  }
  async function demanderChatGPT() {
    if (etat.phase !== "jeu" || dlg || !mj.pouvoir || !(mj.etat === "jauge" || mj.etat === "annonce")) return;
    mj.pouvoir = false;
    SONS.clic();
    mj.etat = "chat";
    await ouvrirDialogue(T.chatgpt, VINCENT);
    noterLot(2, 3, true);
  }

  async function miniJeu() {
    await PARTIE.explication(T.explication_titre, T.explication_carte);
    phase("jeu");
    for (let i = 0; i < T.lots.length; i++) {
      const [, , phrase] = T.lots[i];
      mj.i = i; mj.etat = "annonce"; mj.t = 0; mj.r = 0; mj.texte = null;
      vincentDit(phrase, i % 2 ? "neutre" : "joie");
      const joue = new Promise((ok) => { finLot = ok; });
      await Promise.race([attendre(1.4), joue]);
      if (mj.etat === "annonce") mj.etat = "jauge";
      await joue;
      await attendre(1.7);
    }
    mj.etat = "fini"; mj.i = T.lots.length;
    await attendre(1.6);
    phase("cine");
    await ouvrirDialogue(T.fin_visio, VINCENT);
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan === "pc") {
      majJauge(dt);
      majVincent(dt);
      majBoutonsJeu();
      if (mj.flash > 0) mj.flash = Math.max(0, mj.flash - dt * 1.5);
      if (mj.texte) mj.texte.t += dt;
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    majFroid(dt);
    majChristina(dt);
    majCopieur();
    if (joueur.tremble > 0) joueur.tremble = Math.max(0, joueur.tremble - dt);

    if (etat.phase === "libre" && !transition) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      joueur.bouge = m > 0;
      if (joueur.bouge) {
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = joueur.dir === "gauche" || joueur.dir === "droite";
        if (horiz || (!vert && actuelleH)) joueur.dir = vx < 0 ? "gauche" : "droite";
        else joueur.dir = vy < 0 ? "haut" : "bas";
        deplacer(vx * VITESSE * dt, vy * VITESSE * dt);
        joueur.anim += dt * 7.5 * Math.min(1, m + 0.25);
      } else joueur.anim = 0;
      verifierEscalier();
    } else { joueur.bouge = false; joueur.anim = 0; }
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "pc") dessinerPc();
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

  function cadrer() {
    const d = niv.d;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const cx = borne(joueur.x - vueW / 2, d.largeur, vueW);
    const cy = borne(joueur.y - 28 - vueH / 2, d.hauteur, vueH);
    cam.x = Math.round(cx * echelle) / echelle;
    cam.y = Math.round(cy * echelle) / echelle;
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer();
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    if (DEBUG) dessinerDebug();

    // entités triées par profondeur (pieds) ; après chacune, les calques d'objets devant elle
    const ents = [{ y: joueur.y, dessin: dessinerJoueur }];
    for (const c of collegues) if (c.niveau === niv.cle) ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const [px, py, w, h] = e.dessin();
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    // estimatif posé sur le bureau d'Arnaud ; sueur de Christina
    if (niv.cle === "rdc") {
      if (etat.depose) ctx.drawImage(FEUILLE, BUREAU_ARNAUD.x - 4, BUREAU_ARNAUD.y - 2);
      for (const g of gouttes) {
        ctx.globalAlpha = Math.min(1, g.vie / 0.3);
        ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
      }
      ctx.globalAlpha = 1;
    }
    // bureau de Guillaume : flocons, puis le reste de la carte blanchit
    if (niv.cle === "etage") dessinerFroid();
    majBoutons();
    majBulles();
  }

  function dessinerJoueur() {
    const pl = planches[ERIC];
    const dx = joueur.tremble > 0 || joueur.grelotte ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y;
    if (joueur.geste > 0) {               // prend ou pose l'estimatif : bras tendu
      ctx.drawImage(imActionEric, SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      return [x, y, SPR_W, SPR_H];
    }
    const col = joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
    ctx.drawImage(pl, col * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    return [x, y, SPR_W, SPR_H];
  }

  function dessinerCollegue(c) {
    let x = Math.round(c.x) - PIED_X;
    const y = Math.round(c.y) - PIED_Y;
    if (c.fouille && !c.chemin.length) { // fouille un tiroir : bras tendu par à-coups, tremblement
      x += Math.floor(temps * 24) % 2 ? 1 : -1;
      const [dir, col] = c.geste || ["bas", 0];
      if (col) ctx.drawImage(imActionChristina, SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      else ctx.drawImage(planches[c.num], 0, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    } else if (c.photocopie) {           // au copieur : le bras va et vient
      const col = Math.floor(temps / 0.6) % 2;
      ctx.drawImage(imActionChristina, col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    } else {
      const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
      if (c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y);
      ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    }
    return [x, y, SPR_W, SPR_H];
  }

  function dessinerFroid() {
    const z = CADRE_GUILLAUME;
    for (const f of flocons) ctx.drawImage(FLOCONS[f.s], Math.round(f.x), Math.round(f.y));
    if (etat.froid <= 0) return;
    ctx.fillStyle = `rgba(250,252,255,${0.94 * etat.froid})`;
    ctx.beginPath();
    ctx.rect(cam.x - 2, cam.y - 2, vueW + 4, vueH + 4);
    ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
    ctx.fill("evenodd");
  }

  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.35)";
    for (let j = 0; j < d.lignes; j++)
      for (let i = 0; i < d.colonnes; i++)
        if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "#0ff";
    const z = ZONE_GUILLAUME;
    if (niv.cle === "etage") ctx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
  }

  // ---- gros plan sur l'écran d'Eric (repère : px CSS) ----
  const police = (poids, taille, famille) =>
    `${poids} ${taille}px ${famille === "inter" ? '"Inter Jeu"' : '"Pixelify Sans"'}, system-ui, sans-serif`;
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
  function portraitCanvas(id, expr, x, y, k) {
    ctx.drawImage(portraits[id], Math.max(0, EXPR.indexOf(expr)) * 64, 0, 64, 81, x, y, 64 * k, 81 * k);
  }

  function dessinerPc() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const W = largeur, H = hauteur;
    ctx.fillStyle = "#2a2c3a"; ctx.fillRect(0, 0, W, H);
    // moniteur : au-dessus du bandeau de dialogue (visio) ou de la boîte de Vincent (mini-jeu)
    const bas = Math.max(300, H - (pc.mode === "partage" ? 250 : 360));
    const mx = 8, my = 40, mw = W - 16, mh = bas - my - 18;
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 14, mw - 4, 12);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 9, 4, 2);       // voyant
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 12);          // pied
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 10, 100, 6);
    const ex = mx + 8, ey = my + 8, ew = mw - 16, eh = mh - 30;
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    if (pc.mode === "partage") dessinerPartage(ex, ey, ew, eh);
    else dessinerVisio(ex, ey, ew, eh);
    ctx.restore();
  }

  function dessinerVisio(ex, ey, ew, eh) {
    ctx.fillStyle = "#1d1f26"; ctx.fillRect(ex, ey, ew, eh);
    // barre de titre de l'application
    ctx.fillStyle = "#2b2e38"; ctx.fillRect(ex, ey, ew, 18);
    ctx.font = police(700, 10); ctx.fillStyle = "#c9ccd6"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("Visio · " + (pc.mode === "appel" ? T.appel : "Vincent (" + T.societe + ")"), ex + 6, ey + 9);
    const barre = 34, zone = { x: ex + 6, y: ey + 24, w: ew - 12, h: eh - 24 - barre - 6 };
    ctx.fillStyle = "#30333d"; ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    const cx = zone.x + zone.w / 2, cy = zone.y + zone.h / 2;
    if (pc.mode === "appel") {
      // sonnerie : avatar rond avec l'initiale, ondes qui s'élargissent
      const t = temps - pc.t0;
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.9 + k / 3) % 1);
        ctx.strokeStyle = `rgba(120,200,255,${0.6 * (1 - u)})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 30 + u * 50, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = "#5b6fb0"; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = police(700, 30); ctx.textAlign = "center";
      ctx.fillText("V", cx, cy + 2);
      ctx.font = police(500, 13, "inter"); ctx.fillStyle = "#e6e8ef";
      ctx.fillText(T.appel, cx, cy + 58);
    } else {
      // Vincent en grand (portrait de dialogue, pixels nets), Eric en vignette
      const expr = dlg && dlg.pnj === VINCENT ? exprCourante("pnj") : "neutre";
      const k = Math.max(1, Math.floor(Math.min(zone.w / 64, (zone.h - 4) / 81) * 2) / 2);
      ctx.fillStyle = "#6f8fae"; ctx.fillRect(zone.x, zone.y, zone.w, zone.h);       // fond du bureau de Vincent
      ctx.fillStyle = "#86a5c2"; ctx.fillRect(zone.x, zone.y, zone.w, zone.h * 0.55);
      ctx.fillStyle = "#5c4a3a"; ctx.fillRect(zone.x + zone.w * 0.08, zone.y + zone.h * 0.12, zone.w * 0.22, zone.h * 0.3);
      ctx.fillStyle = "#d8c9a6"; ctx.fillRect(zone.x + zone.w * 0.08 + 3, zone.y + zone.h * 0.12 + 3, zone.w * 0.22 - 6, zone.h * 0.3 - 6);
      portraitCanvas(VINCENT, expr, Math.round(cx - 32 * k), Math.round(zone.y + zone.h - 81 * k), k);
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(zone.x + 4, zone.y + zone.h - 20, 118, 16);
      ctx.fillStyle = "#fff"; ctx.font = police(700, 10); ctx.textAlign = "left";
      ctx.fillText("Vincent · " + T.societe, zone.x + 8, zone.y + zone.h - 12);
      // vignette d'Eric (sa caméra)
      const kv = 1, vw = 64 * kv + 6, vh = 60 * kv;
      const vx = zone.x + zone.w - vw - 4, vy = zone.y + 4;
      ctx.fillStyle = "#111"; ctx.fillRect(vx - 1, vy - 1, vw + 2, vh + 2);
      ctx.fillStyle = "#c8c0ae"; ctx.fillRect(vx, vy, vw, vh);
      ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
      const exprE = dlg ? exprCourante("joueur") : "neutre";
      // Eric regarde son écran : portrait tourné vers la gauche (miroir), comme dans le bandeau
      ctx.translate(vx + vw / 2, 0); ctx.scale(-1, 1);
      portraitCanvas(ERIC, exprE, -32 * kv, vy + vh - 81 * kv + 12, kv);
      ctx.restore();
    }
    // barre de commandes de la visio
    const by = ey + eh - barre;
    ctx.fillStyle = "#2b2e38"; ctx.fillRect(ex, by, ew, barre);
    const boutonsVisio = [["micro", "#4a4f5e"], ["camera", "#4a4f5e"], ["partage", pc.partage ? "#2f8f5b" : "#4a4f5e"], ["raccrocher", "#d23b33"]];
    boutonsVisio.forEach(([nom, coul], i) => {
      const bx = ex + ew / 2 + (i - 1.5) * 34;
      ctx.fillStyle = coul; ctx.beginPath(); ctx.arc(bx, by + barre / 2, 12, 0, 7); ctx.fill();
      ctx.drawImage(ICONES[nom], Math.round(bx - 9), Math.round(by + barre / 2 - 9), 18, 18);
    });
  }
  function exprCourante(qui) {
    for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
    for (const r of dlg.repliques) if (r.qui === qui) return r.expr;
    return "neutre";
  }

  // estimatif partagé : explication en haut, tableau des lots à gauche, jauge à droite
  function dessinerPartage(ex, ey, ew, eh) {
    ctx.fillStyle = "#e9ecef"; ctx.fillRect(ex, ey, ew, eh);
    // bandeau « vous partagez votre écran » (cadre vert)
    ctx.strokeStyle = "#2fbf6a"; ctx.lineWidth = 3; ctx.strokeRect(ex + 1.5, ey + 1.5, ew - 3, eh - 3);
    ctx.font = police(700, 9); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const tw = ctx.measureText(T.partage).width + 14;
    ctx.fillStyle = "#2fbf6a"; ctx.fillRect(ex + ew / 2 - tw / 2, ey, tw, 13);
    ctx.fillStyle = "#fff"; ctx.fillText(T.partage, ex + ew / 2, ey + 7);
    // explication
    let y = ey + 18;
    ctx.font = police(700, 13);
    const lignes = couper(T.explication, ew - 24);
    const hExp = lignes.length * 16 + 10;
    ctx.fillStyle = "#fff4c2"; ctx.fillRect(ex + 6, y, ew - 12, hExp);
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 1; ctx.strokeRect(ex + 6.5, y + 0.5, ew - 13, hExp - 1);
    ctx.fillStyle = "#5a4304"; ctx.textAlign = "center";
    lignes.forEach((l, k) => ctx.fillText(l, ex + ew / 2, y + 13 + k * 16));
    y += hExp + 6;
    const hReste = ey + eh - y - 4;
    // jauge à droite, tableau à gauche
    const gw = Math.max(118, Math.round(ew * 0.36));
    dessinerTableur(ex + 6, y, ew - gw - 16, hReste);
    dessinerJauge(ex + ew - gw - 6, y, gw, hReste);
  }

  function dessinerTableur(x, y, w, h) {
    ctx.fillStyle = "#fff"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#1f6b3a"; ctx.fillRect(x, y, w, 16);
    ctx.font = police(700, 9); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(T.fichier, x + 4, y + 8, w - 8);
    const lh = Math.max(16, Math.min(30, (h - 70) / (T.lots.length + 2)));
    const fs = lh >= 26 ? 12 : lh >= 20 ? 11 : 10;
    const c1 = x + 3, c2 = x + w * 0.66, c3 = x + w - 3;    // lot | Vincent (droite) | Eric (droite)
    let yy = y + 18;
    ctx.fillStyle = "#dfe6dc"; ctx.fillRect(x, yy, w, lh);
    ctx.fillStyle = "#24352a"; ctx.font = police(700, fs, "inter");
    ctx.textAlign = "left"; ctx.fillText("Lot", c1, yy + lh / 2);
    ctx.textAlign = "right"; ctx.fillText("Vincent", c2, yy + lh / 2); ctx.fillText("x2", c3, yy + lh / 2);
    yy += lh;
    const petit = w < 230 && fs > 10;
    T.lots.forEach(([nom, v], i) => {
      const enCours = i === mj.i && mj.etat !== "fini", res = mj.resultats[i];
      ctx.fillStyle = enCours ? "#fff1a8" : i % 2 ? "#f3f5f1" : "#fff";
      ctx.fillRect(x, yy, w, lh);
      if (res) {
        ctx.fillStyle = COULEURS[res.pts] + "55";
        ctx.fillRect(c2 + 2, yy + 1, c3 - c2 + 1, lh - 2);
      }
      ctx.fillStyle = i <= mj.i ? "#22262c" : "#9aa0a8";
      ctx.font = police(enCours ? 700 : 500, petit ? fs - 1 : fs, "inter");
      ctx.textAlign = "left"; ctx.fillText(nom, c1, yy + lh / 2, w * 0.42);
      ctx.textAlign = "right";
      ctx.fillText(i <= mj.i ? keur(v) : "…", c2, yy + lh / 2, w * 0.3);
      if (res) {
        ctx.fillStyle = "#14361f"; ctx.font = police(700, petit ? fs - 1 : fs, "inter");
        ctx.fillText((res.chat ? "🤖 " : "") + keur(res.montant), c3, yy + lh / 2, c3 - c2 - 4);
      }
      ctx.strokeStyle = "#dde1e5"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, yy + lh - 0.5); ctx.lineTo(x + w, yy + lh - 0.5); ctx.stroke();
      yy += lh;
    });
    // total
    const joues = mj.resultats.filter(Boolean);
    ctx.fillStyle = "#e4e9f2"; ctx.fillRect(x, yy, w, lh + 2);
    ctx.fillStyle = "#1c2234"; ctx.font = police(700, petit ? fs - 1 : fs, "inter");
    ctx.textAlign = "left"; ctx.fillText("TOTAL", c1, yy + lh / 2 + 1);
    ctx.textAlign = "right";
    const totV = T.lots.slice(0, Math.max(0, Math.min(mj.i + 1, T.lots.length))).reduce((s, l) => s + l[1], 0);
    ctx.fillText(keur(totV), c2, yy + lh / 2 + 1, w * 0.3);
    if (joues.length) ctx.fillText(keur(joues.reduce((s, r) => s + r.montant, 0)), c3, yy + lh / 2 + 1, c3 - c2 - 4);
    // points du lot en cours (après STOP), au-dessus du tableau
    if (mj.texte && mj.texte.t < 1.6) {
      const a = mj.texte.t > 1.1 ? 1 - (mj.texte.t - 1.1) / 0.5 : 1;
      ctx.globalAlpha = Math.max(0, a);
      const s = (mj.texte.pts > 0 ? "+" : "") + mj.texte.pts + " CA";
      const r = mj.texte.r.toFixed(2).replace(".", ",");
      const ty = Math.min(y + h - 40, yy + lh + 30) - mj.texte.t * 10;
      ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#1c2234"; ctx.lineJoin = "round";
      ctx.font = police(700, 24);
      ctx.strokeText(T.verdicts[mj.texte.pts], x + w / 2, ty);
      ctx.fillStyle = COULEURS[mj.texte.pts]; ctx.fillText(T.verdicts[mj.texte.pts], x + w / 2, ty);
      ctx.font = police(700, 15);
      ctx.strokeText(`x${r} · ${s}`, x + w / 2, ty + 24);
      ctx.fillStyle = "#fff"; ctx.fillText(`x${r} · ${s}`, x + w / 2, ty + 24);
      ctx.globalAlpha = 1;
    }
  }

  function dessinerJauge(x, y, w, h) {
    ctx.fillStyle = "#1c2234"; ctx.fillRect(x, y, w, h);
    const lot = T.lots[Math.min(mj.i, T.lots.length - 1)];
    ctx.font = police(700, 11); ctx.fillStyle = "#ffd34d"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(mj.etat === "fini" ? "Terminé !" : lot ? lot[0] : "", x + w / 2, y + 10, w - 6);
    const by0 = y + 26, by1 = y + h - 10, bh = by1 - by0;       // ratio 4 en haut, 0 en bas
    const bx = x + 26, bw = 22;
    const yDe = (r) => by1 - (r / RATIO_MAX) * bh;
    // zones de couleur, du rouge (loin de x2) au vert (x2)
    for (let py = Math.floor(by0); py < by1; py++) {
      const r = (by1 - py - 0.5) / bh * RATIO_MAX;
      ctx.fillStyle = COULEURS[points(r)];
      ctx.fillRect(bx, py, bw, 1);
    }
    ctx.strokeStyle = "#ece6d6"; ctx.lineWidth = 2; ctx.strokeRect(bx - 1, by0 - 1, bw + 2, bh + 2);
    // graduations x0 à x4
    ctx.font = police(700, 10); ctx.textAlign = "right"; ctx.fillStyle = "#f4ecd6";
    for (let r = 0; r <= RATIO_MAX; r++) {
      const gy = Math.round(yDe(r)) + 0.5;
      ctx.fillText("x" + r, bx - 4, gy);
      ctx.strokeStyle = r === 2 ? "#ffffff" : "rgba(255,255,255,.5)"; ctx.lineWidth = r === 2 ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(bx, gy); ctx.lineTo(bx + bw, gy); ctx.stroke();
    }
    if (mj.etat === "annonce" || mj.etat === "fini" || !lot) return;
    // curseur : trait sur la jauge, flèche et montant à droite
    const cy = Math.round(yDe(mj.r));
    const fl = mj.flash > 0 && Math.floor(mj.flash * 10) % 2 === 0;
    ctx.fillStyle = fl ? "#ffffff" : "#1c1c22";
    ctx.fillRect(bx - 4, cy - 2, bw + 8, 4);
    ctx.fillStyle = fl ? "#ffd34d" : "#ffffff";
    ctx.fillRect(bx - 3, cy - 1, bw + 6, 2);
    ctx.beginPath(); ctx.moveTo(bx + bw + 4, cy); ctx.lineTo(bx + bw + 12, cy - 6); ctx.lineTo(bx + bw + 12, cy + 6); ctx.closePath();
    ctx.fill();
    ctx.font = police(700, 11, "inter"); ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(keur(mj.r * lot[1]), bx + bw + 14, cy, x + w - (bx + bw + 16));
  }

  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE * PARTIE.pas();   // 0 en pause
    avant = t;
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

  async function sceneBureau() {
    entrer("rdc", ...POSTE_ERIC, "bas");
    etat.plan = "carte";
    phase("cine");
    await fondre(0, 1.2);
    modifier();                           // scores de départ, qui remontent et disparaissent
    await attendre(1.4);
    await ouvrirDialogue(T.bureau, null);
    phase("libre");
  }

  // fin de la visio : retour à la carte, Eric veut imprimer ; Christina est déjà au copieur
  async function retourBureau() {
    phase("cine");
    await fondre(1, 1);
    etat.plan = "carte";
    entrer("rdc", ...POSTE_ERIC, "bas");
    placerChristinaCopieur();
    await fondre(0, 1);
    await attendre(0.4);
    await dire(joueur, T.imprimer);
    etat.etape = "imprimer";
    phase("libre");
  }
  function placerChristinaCopieur() {
    const c = christina();
    [c.x, c.y] = libre(cartes.rdc, ...CHRISTINA_COPIEUR);
    c.dir = "gauche"; c.photocopie = true;
  }

  async function sceneVisio() {
    if (etat.phase !== "libre") return;
    SONS.clic();                         // clic sur l'ordinateur d'Eric
    phase("cine");
    joueur.dir = "bas";
    cacherBulles();
    await fondre(1, 0.8);
    etat.plan = "pc";
    pc.mode = "appel"; pc.t0 = temps;
    await fondre(0, 0.6);
    await attendre(2.6);
    pc.mode = "visio";
    await attendre(0.6);
    await ouvrirDialogue(T.visio, VINCENT);
    pc.partage = 1;
    await attendre(0.8);
    await fondre(1, 0.35);
    pc.mode = "partage";
    await fondre(0, 0.35);
    await miniJeu();
    await retourBureau();
  }

  async function sceneFin() {
    phase("fin");
    await attendre(1.2);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [ERIC, ...COLLEGUES.map((c) => c[0])];
    const [marches, ports, ims, actionsIm] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([`collegue${num2(ERIC)}`, `collegue${num2(GUILLAUME)}`, "ancien01", `collegue${num2(CHRISTINA)}`].map((n) => charger(`${SPRITES}${n}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      Promise.all([CHRISTINA, ERIC].map((n) => charger(`${SPRITES}collegue${num2(n)}_action.png`))),
    ]);
    [imActionChristina, imActionEric] = actionsIm;
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [portraits[ERIC], portraits[GUILLAUME], portraits[VINCENT], portraits[CHRISTINA]] = ports;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    initFlocons();
    [POSTE_ERIC[0], POSTE_ERIC[1]] = libre(cartes.rdc, ...POSTE_ERIC);
    window.__niveau = { etat, joueur, collegues, jauges, cam, mj, pc, get niveau() { return niv.cle; }, get dlg() { return dlg; },
      entrer, agir, actions, personnes, parlerA, modifier, arreter, demanderChatGPT, sceneVisio, points, chemin, cartes };   // tests
    SONS.precharger(["ding", "faux", "nokia"]);
    SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneBureau(); return; }
    // départs de test, plus loin dans le niveau
    etat.plan = "carte";
    ecranNoir.v = 0;
    if (DEPUIS === "guillaume") { entrer("etage", 290, 496, "gauche"); phase("libre"); return; }
    entrer("rdc", ...POSTE_ERIC, "bas");
    if (DEPUIS === "visio" || DEPUIS === "jeu" || DEPUIS === "imprimer") etat.guillaumeParle = true;
    if (DEPUIS === "imprimer") { placerChristinaCopieur(); etat.etape = "imprimer"; }
    phase("libre");
    if (DEPUIS === "visio") { sceneVisio(); return; }
    if (DEPUIS === "jeu") {
      phase("cine");
      etat.plan = "pc"; pc.mode = "partage"; pc.partage = 1;
      await miniJeu();
      await retourBureau();
    }
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
