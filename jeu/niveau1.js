/*
 * Niveau 1 (8h30) : Jérémie, « Le prix du silence ». Scénario de Camille du 2026-12-15.
 *
 * 1. Horloge à 8h30 et titre ; ouverture sur Jérémie assis sur les toilettes de droite (de dos) ;
 *    scores CA et ambiance (10 points) affichés en haut, qui remontent et disparaissent.
 * 2. Toilettes : « Gnnn gnnn », tremblements, sueur. Pas de joystick : un bouton rouge à marteler
 *    remplit une jauge (à droite) qui se vide toute seule ; CA -1 toutes les 10 s passées assis.
 * 3. Bureau libre : joystick ; super pouvoir = péter (nuage jaune-vert derrière Jérémie, bulles
 *    des collègues proches ; ambiance +1 tous les 2 pets, CA -1 tous les 3 pets, 10 points au plus
 *    chacun) ; clic sur un collègue = bulle « je travaille » ; disque sur son bureau (étage) =
 *    dialogue avec lui-même, qui débloque le dialogue avec Guillaume.
 * 4. Bureau de Guillaume (étage, 9.2) : le reste de la carte blanchit en fondu, flocons en
 *    suspension, Jérémie grelotte ; dialogue du Mage Glacé ; en sortant, les ballons apparaissent.
 * 5. Jardin : 3 ballons (5.9, 2.8, 3.6) ; clic = Jérémie ramasse le ballon, une flèche balaie de
 *    haut en bas, « Lancer » le jette ; gamin touché : « HEADSHOT ! », CA +3, ambiance +1, projeté
 *    à droite hors de l'écran. Après 3 tirs : retour au bureau, fin du niveau.
 * Scores : chiffre d'affaires et ambiance en points (sans borne), affichés en haut à chaque changement.
 *
 * Textes : textes_niveau1.js. Tests : ?depuis=wc|libre|guillaume|jardin, ?vite=4, ?debug=1,
 * ?tactile=1 (commandes tactiles sur PC).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU1;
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
  const JEREMIE = 11, GUILLAUME = 12, ADELSON = 3;

  // scores : nombres de points à faire monter le plus haut possible (décision du 2026-12-15)
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;              // s d'affichage après un changement
  // toilettes
  const WC_APPUI = 0.06;               // remplissage par appui (environ 6 appuis par seconde pour sortir)
  const WC_FUITE = 0.12;               // vidage par seconde (+ WC_FUITE2 x niveau)
  const WC_FUITE2 = 0.2;
  const WC_PENALITE = 10;              // s entre deux « CA -1 »
  // pets
  const RECHARGE_PET = 1.2;            // s
  const RAYON_PET = 96;                // un collègue à moins de 1,5 m réagit
  const PLAFOND_PET = 10;              // points au plus, sur chaque jauge
  // tir
  const BALAYAGE = 1.3;                // s pour un balayage de haut en bas
  const ANGLE_MAX = 80 * Math.PI / 180;
  const VITESSE_BALLON = 380;          // px/s

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const WC = { x: 563, y: 1069, reservoir: 1057 };     // assis sur les toilettes de droite (17.9)
  const WC_DEBOUT = [563, 1026], WC_SORTIE = [561, 948];
  const BUREAU_JEREMIE = { x: 520, y: 616, sol: 650 }; // poste 11.9 (écran côté chaise)
  const ZONE_GUILLAUME = { x0: 56, y0: 462, x1: 236, y1: 630 };   // pieds dans le bureau 02 (9.2)
  const CADRE_GUILLAUME = { x0: 42, y0: 411, x1: 246, y1: 636 };  // non blanchi (murs compris)
  const ARRIVEE_JARDIN = [470, 430];
  const POSTE_FIN = [521, 668];                        // à sa chaise, face à l'écran
  // collègues présents : n°, niveau, position (case ou [x, y]), orientation ; Arnaud est parti
  // sur chantier, Jean-Michel et Michel ont pris l'escalier du sas, Adelson dort debout à l'accueil
  const COLLEGUES = [
    [8, "rdc", [120, 520], "bas"], [7, "rdc", [320, 520], "bas"], [6, "rdc", [124, 842], "haut"],
    [10, "rdc", [490, 1140], "bas"], [9, "rdc", [487, 1302], "haut"], [ADELSON, "rdc", [212, 1308], "bas"],
    [GUILLAUME, "etage", "9.2", "droite"], [14, "etage", "12.2", "droite"], [4, "etage", "9.9", "bas"],
    [5, "etage", "13.9", "bas"], [2, "etage", "15.9", "haut"],
  ];
  const BALLONS = ["5.9", "2.8", "3.6"];
  const ENFANTS = [["2.10", 0], ["5.10", 1], ["6.10", 2]];
  const X_ENFANTS = 628;               // derrière la clôture du jardin (x ≈ 612)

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
  const BALLON = sprite([
    "..kkkkk..",
    ".kwwKwwk.",
    "kwwKKKwwk",
    "kwwwKwwgk",
    "kKwwwwgKk",
    "kKKwwgKKk",
    "kwKwggKgk",
    ".kwggggk.",
    "..kkkkk..",
  ], { k: "#2a2a30", w: "#fbfbf6", g: "#c9ccd2", K: "#34343c" });
  const FLOCONS = [
    sprite([".w.", "wWw", ".w."], { w: "rgba(255,255,255,.75)", W: "#ffffff" }),
    sprite(["W"], { W: "#ffffff" }),
    sprite(["w.w", ".W.", "w.w"], { w: "rgba(230,244,255,.8)", W: "#ffffff" }),
  ];
  // bouffée de pet : disque pixelisé (bord foncé, cœur clair, reflet en haut à gauche)
  const BOUFFEES = [];
  for (let r = 3; r <= 13; r++) {
    const n = 2 * r + 1, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d");
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - r, y - r);
      if (d > r + 0.3) continue;
      const reflet = Math.hypot(x - r * 0.65, y - r * 0.6) < r * 0.35;
      g.fillStyle = d > r - 1.2 ? "#7d9a2a" : reflet ? "#eef59a" : d > r * 0.6 ? "#b9cf45" : "#d4e35c";
      g.fillRect(x, y, 1, 1);
    }
    BOUFFEES[r] = c;
  }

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
    jeu: $("jeu"), jauges: $("jauges"), consigne: $("consigne"), bulle: $("bulle"), bulles: $("bulles"),
    jaugeWc: $("jauge-wc"), rouge: $("bouton-rouge"), lancer: $("lancer"),
    joystick: $("joystick"), manette: $("manette"), pouvoir: $("pouvoir"),
    dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
    dlgPrec: $("dlg-prec"), dlgSuiv: $("dlg-suiv"), dlgFin: $("dlg-fin"), dlgNum: $("dlg-num"),
    fin: $("fin-niveau"), rejouer: $("rejouer"),
  };
  const corps = document.body.classList;
  function phase(nom) {
    etat.phase = nom;
    for (const c of [...corps]) if (c.startsWith("phase-")) corps.remove(c);
    corps.add("phase-" + nom);
    corps.toggle("controle", nom === "libre" || nom === "visee");
  }
  function consigne(texte) {
    ui.consigne.textContent = texte || "";
    ui.consigne.classList.toggle("visible", !!texte);
  }

  // ---------------- jauges ----------------
  const jauges = {
    ca: { v: DEPART_CA, el: $("j-ca") },
    amb: { v: DEPART_AMB, el: $("j-amb") },
    fin: -1,
  };
  function afficherJauge(j) {
    j.el.querySelector(".val").textContent = `${j.v} pts`;
  }
  // montre les jauges ; d = { ca: ±n, amb: ±n } : le delta s'affiche, puis la valeur change
  function modifier(d = {}) {
    for (const k of ["ca", "amb"]) {
      const j = jauges[k], delta = j.el.querySelector(".delta");
      const n = d[k] || 0;
      const v = j.v + n;
      if (v === j.v) { delta.classList.remove("visible"); continue; }
      delta.textContent = (n > 0 ? "+" : "") + (v - j.v);
      delta.className = "delta visible " + (n > 0 ? "plus" : "moins");
      j.v = v;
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
    wc: 0, wcChrono: 0,                // remplissage de la jauge des toilettes (0 à 1)
    pets: 0, petsAmb: 0, petsCa: 0,
    bureauVu: false, guillaumeParle: false, sortieDite: false,
    dansBureauG: false, froid: 0,
    tirs: 0, vise: null,               // ballon en main : { b, t }
  };
  const joueur = {
    num: JEREMIE, x: 0, y: 0, dir: "haut", anim: 0, bouge: false, assis: false,
    tremble: 0, grelotte: false, recharge: 0, geste: -1, chemin: [], haut: PIED_Y,
  };
  let collegues = [];
  const enfants = [];
  const ballons = [];
  const bouffees = [];
  const gouttes = [];
  const textes = [];                   // « HEADSHOT ! » flottants
  const flocons = [];
  const planches = {}, portraits = {};
  let imEnfants = null, imDodo = null, imZz = null, imAction = null;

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
    const action = e.code === "Space" || e.code === "KeyE" || e.code === "Enter" || e.code.startsWith("Shift");
    if (etat.phase === "wc") { if (action && !e.repeat) pousser(); if (action) e.preventDefault(); return; }
    if (etat.phase === "visee") { if (action && !e.repeat) lancer(); if (action) e.preventDefault(); return; }
    if (etat.phase === "libre") {
      if ((e.code === "Space" || e.code.startsWith("Shift")) && !e.repeat) { peter(); e.preventDefault(); return; }
      if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { agirProche(); return; }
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
  // emprise des commandes tactiles affichées (joystick, bouton du pouvoir), avec une marge : rien
  // n'y est cliquable, pour que les commandes restent accessibles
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
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); peter(); });
  ui.rouge.addEventListener("pointerdown", (e) => {
    e.preventDefault(); pousser();
    ui.rouge.classList.add("appui");
    setTimeout(() => ui.rouge.classList.remove("appui"), 90);
  });
  ui.lancer.addEventListener("pointerdown", (e) => { e.preventDefault(); lancer(); });
  ui.rejouer.addEventListener("click", () => { location.search = VITE !== 1 ? `?vite=${VITE}` : ""; });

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
  function dire(qui, texte, duree) {
    if (!qui.elBulle) {
      qui.elBulle = document.createElement("div");
      qui.elBulle.className = "bulle-perso" + (qui.enfant ? " enfant" : "");
      ui.bulles.appendChild(qui.elBulle);
    }
    qui.elBulle.textContent = texte;
    qui.finBulle = temps + (duree || 1.5 + texte.length * 0.05);
    parleurs.add(qui);
    return attendre(duree || 1.5 + texte.length * 0.05);
  }
  function majBulles() {
    const k = echelle / dpr;
    for (const q of parleurs) {
      const visible = temps < q.finBulle && q.niveau === niv.cle && !dlg && etat.plan === "carte";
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

  // ---------------- dialogues longs (bandeau du jeu) ----------------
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
  function portraitStyle(el, num, expr, k) {
    const im = portraits[num];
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
      return "neutre";
    };
    ui.dlgG.classList.toggle("vide", !dlg.pnj);
    if (dlg.pnj) portraitStyle(ui.dlgG, dlg.pnj, exprDe("pnj"), k);
    portraitStyle(ui.dlgD, JEREMIE, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : JEREMIE);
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
  const PRENOM = (num) => window.PERSOS[num - 1].prenom;

  // ---------------- toilettes ----------------
  function pousser() {
    if (etat.phase !== "wc") return;
    etat.wc = Math.min(1, etat.wc + WC_APPUI);
    joueur.tremble = Math.max(joueur.tremble, 0.25);
  }
  let prochainEffort = 0;
  function majWc(dt) {
    etat.wc = Math.max(0, etat.wc - (WC_FUITE + WC_FUITE2 * etat.wc) * dt);
    ui.jaugeWc.firstElementChild.style.height = `${etat.wc * 100}%`;
    etat.wcChrono += dt;
    if (etat.wcChrono >= WC_PENALITE) { etat.wcChrono -= WC_PENALITE; modifier({ ca: -1 }); }
    if (temps >= prochainEffort) { prochainEffort = temps + 4 + Math.random() * 2; dire(joueur, T.effort, 1.6); joueur.tremble = 1.2; }
  }

  // ---------------- sueur ----------------
  let sueur = false, prochaineGoutte = 0;
  function majGouttes(dt) {
    if (sueur && temps >= prochaineGoutte) {
      prochaineGoutte = temps + 0.12 + Math.random() * 0.15;
      const cote = Math.random() < 0.5 ? -1 : 1;
      gouttes.push({ x: joueur.x + cote * (6 + Math.random() * 5), y: joueur.y - (joueur.assis ? 50 : 54) - Math.random() * 6,
        vx: cote * (30 + Math.random() * 35), vy: -70 - Math.random() * 50, vie: 0.8 });
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
    }
  }

  // ---------------- super pouvoir : péter ----------------
  function peter() {
    if (etat.phase !== "libre" || joueur.recharge > 0 || dlg) return;
    joueur.recharge = RECHARGE_PET;
    SONS.hasard(["pet1", "pet2", "pet3", "pet4"]);
    // nuage derrière Jérémie (côté opposé à son regard), à hauteur des hanches
    const arr = { bas: [0, -6], haut: [0, 6], gauche: [12, 0], droite: [-12, 0] }[joueur.dir];
    for (let i = 0; i < 8; i++)
      bouffees.push({ niveau: niv.cle, x: joueur.x + arr[0] + (Math.random() - 0.5) * 6, y: joueur.y + arr[1] * 0.3,
        h: 14 + Math.random() * 6, vx: arr[0] * 1.6 + (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 14,
        vh: 3 + Math.random() * 8, r: 3, rmax: 6 + Math.random() * 7, t: -i * 0.05, vie: 2.2, devant: joueur.dir === "haut" });
    // collègues proches
    const proches = collegues.filter((c) => c.niveau === niv.cle && Math.hypot(c.x - joueur.x, c.y - joueur.y) < RAYON_PET);
    const repliques = [...T.pets].sort(() => Math.random() - 0.5);
    proches.forEach((c, i) => {
      if (c.dodo) return;
      c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
      dire(c, repliques[i % repliques.length]);
    });
    // scores, seulement si un collègue (éveillé) est assez près pour en profiter :
    // ambiance +1 tous les 2 pets, CA -1 tous les 3 pets (10 points au plus chacun)
    if (!proches.some((c) => !c.dodo)) return;
    etat.pets++;
    const d = {};
    if (etat.pets % 2 === 0 && etat.petsAmb < PLAFOND_PET) { etat.petsAmb++; d.amb = 1; }
    if (etat.pets % 3 === 0 && etat.petsCa < PLAFOND_PET) { etat.petsCa++; d.ca = -1; }
    if (d.amb || d.ca) modifier(d);
  }
  function majBouffees(dt) {
    for (let i = bouffees.length - 1; i >= 0; i--) {
      const b = bouffees[i];
      b.t += dt;
      if (b.t < 0) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt;
      b.vx *= Math.exp(-dt * 1.5);
      b.r = Math.min(b.rmax, 3 + b.t * 14);
      if (b.t > b.vie) bouffees.splice(i, 1);
    }
  }

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = COLLEGUES.map(([num, n, pos, dir]) => {
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, dir0: dir, dodo: num === ADELSON, haut: num === ADELSON ? 58 : PIED_Y, bulleRecente: -1 };
    });
  }
  function parlerA(c) {
    if (c.dodo) { dire(c, T.dodo); return; }
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === GUILLAUME && etat.bureauVu && !etat.guillaumeParle) { dialogueGuillaume(c); return; }
    if (c.num === GUILLAUME && etat.guillaumeParle) { dire(c, T.guillaume_apres); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
  }

  async function dialogueBureau() {
    joueur.dir = "haut";
    await ouvrirDialogue(T.bureau, null);
    etat.bureauVu = true;
  }
  async function dialogueGuillaume(c) {
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    joueur.dir = versDir(c.x - joueur.x, c.y - joueur.y);
    await ouvrirDialogue(T.guillaume, GUILLAUME);
    etat.guillaumeParle = true;
    for (const b of ballons) b.visible = true;
  }

  // ---------------- bureau de Guillaume : froid ----------------
  const dansZone = (z, x, y) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1;
  function majFroid(dt) {
    const dedans = niv.cle === "etage" && dansZone(ZONE_GUILLAUME, joueur.x, joueur.y);
    if (dedans && !etat.dansBureauG && etat.phase === "libre") {
      dire(joueur, T.froid);
      joueur.tremble = 1.5;
    }
    if (!dedans && etat.dansBureauG && etat.guillaumeParle && !etat.sortieDite) {
      etat.sortieDite = true;
      dire(joueur, T.sortie_guillaume);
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

  // ---------------- jardin : ballons et gamins ----------------
  function initJardin() {
    BALLONS.forEach((c) => { const [x, y] = centreCase(c); ballons.push({ niveau: "rdc", x, y, visible: false, pris: false, vol: null }); });
    ENFANTS.forEach(([c, i]) => {
      const [, y] = centreCase(c);
      enfants.push({ enfant: true, i, niveau: "rdc", x: X_ENFANTS, y: y + 10, haut: 46, pose: 0, touche: false,
        vx: 0, vy: 0, rot: 0, parti: false, finBulle: 0 });
    });
  }
  let prochainCri = 0;
  function majEnfants(dt) {
    const dehors = niv.cle === "rdc" && joueur.y < 520 && etat.plan === "carte";
    const restants = enfants.filter((e) => !e.touche);
    if (dehors && restants.length && temps >= prochainCri && etat.phase !== "fin") {
      prochainCri = temps + 1.6 + Math.random() * 1.4;
      const e = hasard(restants.filter((r) => temps >= r.finBulle) .concat([]));
      if (e) dire(e, hasard(T.enfants), 2.4);
    }
    for (const e of enfants) {
      e.pose = !e.touche && temps < e.finBulle ? (Math.floor(temps / 0.25) % 2) : 0;
      if (e.touche && !e.parti) {
        e.vy += 500 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += 9 * dt;
        if (e.x > cam.x + vueW + 60 || e.y > 900) e.parti = true;
      }
    }
  }

  function prendreBallon(b) {
    b.pris = true;
    joueur.dir = "droite";
    etat.vise = { b, t: 0 };
    phase("visee");
    relacherManette(); touches.clear();
    consigne(T.aide_tir);
  }
  const angleVisee = () => {
    const u = (etat.vise.t / BALAYAGE) % 2, tri = u < 1 ? u : 2 - u;   // aller-retour, du haut vers le bas
    return -ANGLE_MAX + 2 * ANGLE_MAX * tri;
  };
  // main de Jérémie (planche _action : 0 = mi-course, 1 = tendu)
  function main(col) {
    const [hx, hy] = window.PERSOS[JEREMIE - 1].mains[joueur.dir][col];
    return [Math.round(joueur.x) - PIED_X + hx, Math.round(joueur.y) - PIED_Y + hy];
  }
  function lancer() {
    if (etat.phase !== "visee" || !etat.vise) return;
    const a = angleVisee(), b = etat.vise.b;
    etat.vise = null;
    consigne("");
    phase("tir");
    joueur.geste = 0;
    const [mx, my] = main(1);
    b.x = mx; b.y = my;
    b.vol = { vx: Math.cos(a) * VITESSE_BALLON, vy: Math.sin(a) * VITESSE_BALLON, d: 0 };
    SONS.jouer("ballon_frappe");
  }
  function majBallons(dt) {
    if (etat.vise) etat.vise.t += dt;
    if (joueur.geste >= 0 && (joueur.geste += dt) > 0.4) joueur.geste = -1;
    for (const b of ballons) {
      if (!b.vol) continue;
      const pas = Math.hypot(b.vol.vx, b.vol.vy) * dt;
      b.x += b.vol.vx * dt; b.y += b.vol.vy * dt; b.vol.d += pas;
      for (const e of enfants) {
        if (e.touche || Math.hypot(b.x - (e.x + 2), b.y - (e.y - 28)) > 16) continue;
        e.touche = true;
        e.vx = 420; e.vy = -260;
        e.finBulle = 0;
        if (e.elBulle) e.elBulle.style.display = "none";
        parleurs.delete(e);
        textes.push({ x: e.x - 10, y: e.y - 50, t: 0 });
        SONS.jouer("ballon_touche");
        SONS.jouer("headshot", { volume: 0.9 });
        modifier({ ca: 3, amb: 1 });
        b.vol = null; b.visible = false;
        finTir();
        return;
      }
      if (b.x < -20 || b.x > 660 || b.y < -20 || b.y > 480 || b.vol.d > 900) {
        b.vol = null; b.visible = false;
        finTir();
      }
    }
  }
  async function finTir() {
    etat.tirs++;
    if (etat.tirs < BALLONS.length) { phase("libre"); return; }
    phase("fin");
    await attendre(1.2);
    // gamins encore debout : ils promettent de se taire
    const restants = enfants.filter((e) => !e.touche);
    if (restants.length) { await dire(restants[Math.floor(restants.length / 2)], T.enfants_calmes, 2.4); await attendre(0.3); }
    await dire(joueur, T.fin_tirs);
    await fondre(1, 1.2);
    // retour au bureau
    entrer("etage", ...POSTE_FIN, "haut");
    parleurs.forEach((p) => { p.finBulle = 0; });
    await fondre(0, 1);
    await attendre(2);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (etat.phase !== "libre" || dlg) return l;
    if (niv.cle === "etage")
      l.push(["bureau", "Mon bureau", BUREAU_JEREMIE.x, BUREAU_JEREMIE.y, BUREAU_JEREMIE.sol, dialogueBureau]);
    ballons.forEach((b, i) => {
      if (b.visible && !b.pris && b.niveau === niv.cle) l.push(["ballon" + i, "Ballon", b.x, b.y - 4, b.y, () => prendreBallon(b)]);
    });
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
    return collegues.filter((c) => c.niveau === niv.cle)
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  // objet ou personnage sous un point de l'écran
  function cibleSous(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    const wx = cam.x + (clientX - z.left) * f, wy = cam.y + (clientY - z.top) * f;
    const b = actions().find((a) => a[0].startsWith("ballon") && Math.hypot(wx - a[2], wy - a[3]) < 10);
    if (b) return b;
    return personnes().find((a) => Math.abs(wx - a[7].x) <= 14 && wy >= a[7].y - 60 && wy <= a[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    ecran.style.cursor = etat.phase === "libre" && !surCommande(e.clientX, e.clientY) && cibleSous(e.clientX, e.clientY) ? "pointer" : "";
  });

  function agir(a) {
    const [, , x, , sol, effet, perso] = a;
    if (distance(x, sol) > (perso ? PORTEE_PERSO : PORTEE)) { info("Trop loin : approche-toi"); return; }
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
      b.classList.toggle("proche", distance(x, sol) <= PORTEE);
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
    decalCam = 0;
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
    if (etat.plan !== "carte") return;
    if (etat.phase === "wc") majWc(dt);
    majGouttes(dt);
    majBouffees(dt);
    majFroid(dt);
    majEnfants(dt);
    majBallons(dt);
    majDecalage(dt);
    for (let i = textes.length - 1; i >= 0; i--) if ((textes[i].t += dt) > 1.4) textes.splice(i, 1);
    if (joueur.tremble > 0) joueur.tremble = Math.max(0, joueur.tremble - dt);
    if (joueur.recharge > 0) joueur.recharge = Math.max(0, joueur.recharge - dt);

    // marche scriptée (sortie des toilettes)
    if (joueur.chemin.length) {
      let reste = VITESSE * dt;
      while (reste > 0 && joueur.chemin.length) {
        const [cx, cy] = joueur.chemin[0], dx = cx - joueur.x, dy = cy - joueur.y, d = Math.hypot(dx, dy);
        if (d > 0.01) joueur.dir = versDir(dx, dy);
        if (d <= reste) { joueur.x = cx; joueur.y = cy; reste -= d; joueur.chemin.shift(); }
        else { joueur.x += dx / d * reste; joueur.y += dy / d * reste; reste = 0; }
      }
      joueur.bouge = true;
      joueur.anim += dt * 7.5;
    } else if (etat.phase === "libre" && !transition) {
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

    // bouton du super pouvoir : jauge de recharge
    ui.pouvoir.classList.toggle("recharge", joueur.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - joueur.recharge / RECHARGE_PET) * 360)}deg`);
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
    let taille = Math.round(26 * dpr);
    ctx.font = `700 ${taille}px "Pixelify Sans", system-ui, sans-serif`;
    const [l1, l2] = T.titre.split(" : ");
    if (ctx.measureText(T.titre).width < W * 0.9) ctx.fillText(T.titre, W / 2, y - 30 * dpr);
    else {
      ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.fillStyle = "#f4ecd6";
      ctx.fillText(l1, W / 2, y - 62 * dpr);
      ctx.font = `700 ${taille}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.fillStyle = "#ffd34d";
      ctx.fillText(l2, W / 2, y - 26 * dpr);
    }
    ctx.fillStyle = "#f4ecd6";
    ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(`${T.heure[0]}h${num2(T.heure[1])}`, W / 2, y + 48 * k + 22 * dpr);
  }

  // caméra centrée sur Jérémie ; au jardin, décalée vers la droite (en douceur) pour garder les
  // gamins de la clôture à l'écran tant que Jérémie reste visible
  let decalCam = 0;
  function majDecalage(dt) {
    let cible = 0;
    if (niv.cle === "rdc" && joueur.y < 470) {
      const marge = etat.vise ? 20 : 48;
      cible = Math.max(0, Math.min(niv.d.largeur - vueW, joueur.x - marge) - (joueur.x - vueW / 2));
    }
    decalCam += (cible - decalCam) * (1 - Math.exp(-dt * 4));
  }
  function cadrer() {
    const d = niv.d;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    let cx = borne(joueur.x - vueW / 2 + decalCam, d.largeur, vueW);
    let cy = borne(joueur.y - 28 - vueH / 2, d.hauteur, vueH);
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
    const ents = [{ y: joueur.y + (joueur.assis ? -100 : 0), dessin: dessinerJoueur, calques: !joueur.assis }];
    for (const c of collegues) if (c.niveau === niv.cle) ents.push({ y: c.y, dessin: () => dessinerCollegue(c), calques: true });
    if (niv.cle === "rdc") {
      for (const e of enfants) if (!e.parti) ents.push({ y: e.touche ? 9999 : e.y, dessin: () => dessinerEnfant(e), calques: false });
      for (const b of ballons) if (b.visible && !b.pris) ents.push({ y: b.y, dessin: () => dessinerBallon(b), calques: true });
    }
    for (const b of bouffees) if (b.niveau === niv.cle && b.t >= 0)
      ents.push({ y: b.devant ? joueur.y + 0.5 : joueur.y - 0.5, dessin: () => dessinerBouffee(b), calques: false });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const box = e.dessin();
      if (!e.calques || !box) continue;
      const [px, py, w, h] = box;
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    // ballon en main et flèche de visée
    for (const b of ballons) if (b.vol) dessinerBallon(b, true);
    if (etat.vise) {
      const [mx, my] = main(0);
      ctx.drawImage(BALLON, mx - 4, my - 4);
      dessinerFleche(mx, my, angleVisee());
    }
    // sueur
    for (const g of gouttes) {
      ctx.globalAlpha = Math.min(1, g.vie / 0.3);
      ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
    }
    ctx.globalAlpha = 1;
    // bureau de Guillaume : flocons, puis le reste de la carte blanchit
    if (niv.cle === "etage") dessinerFroid();

    // textes « HEADSHOT ! » (repère écran)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const t of textes) {
      const k = Math.min(1, t.t / 0.15), a = t.t > 1 ? 1 - (t.t - 1) / 0.4 : 1;
      const sx = (t.x - cam.x) * echelle;
      const sy = Math.max(110 * dpr, (t.y - cam.y - t.t * 18) * echelle);   // sous les jauges
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `700 ${Math.round((14 + 10 * k) * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4 * dpr; ctx.strokeStyle = "#3a0a0a";
      const w = ctx.measureText(T.headshot).width;
      const x = Math.max(w / 2 + 6, Math.min(ecran.width - w / 2 - 6, sx));
      ctx.strokeText(T.headshot, x, sy);
      ctx.fillStyle = "#ffdf3d";
      ctx.fillText(T.headshot, x, sy);
    }
    ctx.globalAlpha = 1;
    majBoutons();
    majBulles();
  }

  function dessinerJoueur() {
    const pl = planches[JEREMIE];
    let dx = 0;
    if (joueur.tremble > 0 || joueur.grelotte || etat.phase === "wc")
      dx = Math.floor(temps * 30) % 2 ? 1 : -1;
    const x = Math.round(joueur.x) - PIED_X + dx;
    if (joueur.assis) {
      // assis sur les toilettes, de dos : le réservoir (devant lui) masque le bas du corps
      const y = WC.y - PIED_Y;
      ctx.drawImage(pl, 0, LIGNES.haut * SPR_H, SPR_W, SPR_H - 14, x, y, SPR_W, SPR_H - 14);
      for (const [cle, ox, oy, ow, oh, ax, ay] of niv.d.objets) {
        if (Math.abs(cle - 1079) > 1 || Math.abs(ox - 549) > 2) continue;     // calque des toilettes de droite
        const coupe = WC.reservoir - oy;
        ctx.drawImage(niv.imObjets, ax, ay + coupe, ow, oh - coupe, ox, oy + coupe, ow, oh - coupe);
      }
      return null;
    }
    const y = Math.round(joueur.y) - PIED_Y;
    if (joueur.geste >= 0 || etat.vise)
      ctx.drawImage(imAction, (joueur.geste >= 0 ? 1 : 0) * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    else {
      const col = joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
      SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
      ctx.drawImage(pl, col * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    }
    return [x, y, SPR_W, SPR_H];
  }

  function dessinerCollegue(c) {
    const x = c.x - PIED_X, y = c.y - PIED_Y;
    if (c.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
    } else ctx.drawImage(planches[c.num], 0, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    return [x, y, SPR_W, SPR_H];
  }

  function dessinerEnfant(e) {
    const x = Math.round(e.x) - PIED_X, y = Math.round(e.y) - PIED_Y;
    if (e.touche) {
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y) - 26);
      ctx.rotate(e.rot);
      ctx.drawImage(imEnfants, 0, e.i * SPR_H, SPR_W, SPR_H, -PIED_X, 26 - PIED_Y, SPR_W, SPR_H);
      ctx.restore();
      return null;
    }
    ctx.drawImage(imEnfants, e.pose * SPR_W, e.i * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    return null;
  }

  function dessinerBallon(b, vol) {
    if (!vol) {
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.fillRect(Math.round(b.x) - 4, Math.round(b.y) + 3, 9, 2);
    }
    ctx.drawImage(BALLON, Math.round(b.x) - 4, Math.round(b.y) - 4);
    return [b.x - 5, b.y - 5, 10, 10];
  }

  function dessinerBouffee(b) {
    const r = Math.round(b.r), im = BOUFFEES[Math.max(3, Math.min(13, r))];
    ctx.globalAlpha = Math.max(0, Math.min(0.85, (b.vie - b.t) / 0.8)) * 0.85;
    ctx.drawImage(im, Math.round(b.x - r), Math.round(b.y - b.h - r));
    ctx.globalAlpha = 1;
    return null;
  }

  // flèche de visée : trait épais (pixels de carte) avec contour sombre et pointe
  function dessinerFleche(x0, y0, a) {
    const L = 64, c = Math.cos(a), s = Math.sin(a);
    const pts = [];
    for (let k = 8; k <= L; k++) pts.push([x0 + c * k, y0 + s * k]);
    for (const sgn of [1, -1]) {
      const b = a + sgn * 2.5;
      for (let k = 1; k <= 11; k++) pts.push([x0 + c * L + Math.cos(b) * k, y0 + s * L + Math.sin(b) * k]);
    }
    ctx.fillStyle = "#3a1d06";
    for (const [x, y] of pts) ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    ctx.fillStyle = "#ffd34d";
    for (const [x, y] of pts) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }

  function dessinerFroid() {
    const z = CADRE_GUILLAUME;
    for (const f of flocons) {
      const im = FLOCONS[f.s];
      ctx.drawImage(im, Math.round(f.x), Math.round(f.y));
    }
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

  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE * PARTIE.pas();   // 0 en pause
    avant = t;
    maj(dt);
    dessiner();
    requestAnimationFrame(boucle);
  }

  // ---------------- déroulé ----------------
  // écran explicatif des commandes (avant le tout début du niveau 1)
  function tutoriel() {
    const t = document.getElementById("tuto"), ok = document.getElementById("tuto-ok");
    t.hidden = false;
    PARTIE.cacherPause(true);
    setTimeout(() => ok.focus({ preventScroll: true }), 50);
    for (const ev of ["pointerdown", "touchstart", "mousedown"]) t.addEventListener(ev, (e) => e.stopPropagation());
    return new Promise((fin) => {
      const fermer = () => { t.hidden = true; PARTIE.cacherPause(false); removeEventListener("keydown", clavier, true); fin(); };
      const clavier = (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); e.stopImmediatePropagation(); SONS.clic(); fermer(); } };
      ok.addEventListener("click", fermer, { once: true });
      addEventListener("keydown", clavier, true);
    });
  }

  async function sceneTitre() {
    etat.plan = "horloge";
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  async function sceneToilettes() {
    entrer("rdc", WC.x, WC.y, "haut");
    joueur.assis = true;
    etat.plan = "carte";
    phase("cine");
    await fondre(0, 1.2);
    modifier();                           // scores à 10, qui remontent et disparaissent
    await attendre(1);
    sueur = true;
    joueur.tremble = 1.5;
    prochainEffort = temps + 4;
    await dire(joueur, T.effort, 1.8);
    phase("wc");
    consigne(T.aide_wc);
    await quand(() => etat.wc >= 1);
    ui.jaugeWc.classList.add("pleine");
    sortirToilettes();
  }

  async function sortirToilettes() {
    phase("cine");
    consigne("");
    sueur = false;
    joueur.tremble = 0;
    await attendre(0.4);
    joueur.assis = false;
    SONS.jouer("chasse_eau");
    [joueur.x, joueur.y] = WC_DEBOUT;
    joueur.chemin = [WC_SORTIE];
    await quand(() => !joueur.chemin.length);
    joueur.dir = "bas";
    phase("libre");
  }

  async function demarrer() {
    redimensionner();
    const nums = [JEREMIE, ...COLLEGUES.map((c) => c[0])];
    const [marches, ports, ims, divers] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([JEREMIE, GUILLAUME].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      Promise.all([charger(`${SPRITES}enfants.png`), charger(`${SPRITES}collegue03_dodo.png`),
        charger(`${SPRITES}effet_zz.png`), charger(`${SPRITES}collegue${num2(JEREMIE)}_action.png`)]),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    portraits[JEREMIE] = ports[0]; portraits[GUILLAUME] = ports[1];
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    [imEnfants, imDodo, imZz, imAction] = divers;
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    initJardin();
    initFlocons();
    window.__niveau = { etat, joueur, collegues, enfants, ballons, jauges, cam, get niveau() { return niv.cle; }, get dlg() { return dlg; },
      entrer, pousser, peter, lancer, agir, actions, personnes, parlerA, modifier };   // tests
    SONS.precharger(["pet1", "pet2", "pet3", "pet4", "headshot", "chasse_eau", "ballon_frappe", "ballon_touche"]);
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") await tutoriel();
    SONS.musique("theme_jeu");
    if (DEPUIS === "debut") { await sceneTitre(); await sceneToilettes(); return; }
    if (DEPUIS === "wc") { await sceneToilettes(); return; }
    // départs de test, plus loin dans le niveau
    etat.plan = "carte";
    ecranNoir.v = 0;
    if (DEPUIS === "libre") entrer("rdc", ...WC_SORTIE, "bas");
    else if (DEPUIS === "guillaume") { etat.bureauVu = true; entrer("etage", 290, 496, "gauche"); }
    else if (DEPUIS === "jardin") {
      etat.bureauVu = etat.guillaumeParle = etat.sortieDite = true;
      for (const b of ballons) b.visible = true;
      entrer("rdc", ...ARRIVEE_JARDIN, "haut");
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
