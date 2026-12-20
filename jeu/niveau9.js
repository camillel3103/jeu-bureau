/*
 * Niveau 9 (15h00) : Christina, « Du Beurre dans les Épinards ». Scénario de Camille du 2026-12-19 (trame, textes,
 * règles et suggestions validés le 2026-12-19 dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 15h00 et titre.
 * 2. Gros plan sur l'écran de Christina : « Facturation_mois_dernier.xls », colonne « Ce mois-ci » pleine de « ? ».
 * 3. Accueil (RDC) : dialogue de Christina avec elle-même (un mois de retard, les grands moyens, un outil).
 * 4. Rez-de-chaussée libre : meuble de l'entrée (outils farfelus, puis le fouet, claquement à vide) ; bulles des
 *    collègues du bas, sans puis avec le fouet. La 2CV cabossée et sa flaque d'huile restent au garage (niveau 8).
 * 5. Étage : « ET VOTRE FACTURATION, LES GARS, ALORS ?! » ; Guillaume, Camille, Alexandre et Jean-Michel (poste 11.7,
 *    en face d'Adelson) s'enfuient. Adelson dort, Florent, Jérémie et Héléna restent assis.
 * 6. Mini-jeu, 60 s : fouet (super pouvoir, Espace / E / C / bouton) toutes les 2 s, dans la dernière direction
 *    (8 directions) ; il touche entre 1,20 m et 1,80 m, à ± 30° ; marque de visée au sol à 1,50 m. Touché : CA +7,
 *    ambiance -1, il rentre à son bureau (chemin sur la grille). Petites bulles, flèches vers les fuyards hors champ,
 *    vue élargie. L'escalier est fermé.
 * 7. Fin à 60 s ou au 4e touché : les autres rentrent ; ranger le fouet au meuble, s'asseoir à son bureau :
 *    gros plan, les montants des collègues touchés arrivent ; bulles de satisfaction ; bilan.
 *
 * Textes : textes_niveau9.js. Tests : ?depuis=libre|monter|jeu|ranger|bureau|fin, ?vite=4, ?debug=1, ?tactile=1 ;
 * ?ca=N&amb=N : scores de départ (10 et 10 par défaut).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU9;
  const AG = window.AGENTS;
  const F = window.FOUET;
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
    CHRISTINA = 10, JEREMIE = 11, GUILLAUME = 12, CAMILLE = 14;

  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // mini-jeu (règles de Camille : 60 s, fouet toutes les 2 s, ~1,50 m, CA +7 et ambiance -1 ; le reste proposé par Claude)
  const DUREE_JEU = 60;
  const RECHARGE = 2;
  const PORTEE_MIN = 1.2 * M, PORTEE_MAX = 1.8 * M, PORTEE_FOUET = 1.5 * M;
  const ANGLE_FOUET = 30 * Math.PI / 180;      // ± 30°
  const DUREE_COUP = 0.3, CLAQUE = 0.14;      // durée du coup, instant du claquement
  const CA_TOUCHE = 7, AMB_TOUCHE = 1;
  const PANIQUE = 3.5 * M;                     // en deçà, les fuyards paniquent
  const V_CALME = 0.8 * M, V_RETOUR = 1 * M;
  // Fuyards accélérés de 20 % (demande de Camille) : errance 0,96 m/s, panique 1,38 à 1,68 m/s
  const ACCEL = 1.2, V_ERRE = ACCEL * V_CALME;
  const V_FUITE = { [ALEXANDRE]: ACCEL * 1.4 * M, [CAMILLE]: ACCEL * 1.3 * M, [JM]: ACCEL * 1.2 * M, [GUILLAUME]: ACCEL * 1.15 * M };
  const COURSE_SOUFFLE = [3, 5], DUREE_SOUFFLE = 0.8;
  const BULLE_CHRISTINA = [9, 13], BULLE_FUITE = [8, 14];   // s entre deux bulles (espacées le 2026-12-20)
  const CRI_PEUR = [4, 7];                                   // s entre deux cris de peur des fuyards
  const RAYON_ASSIS = 2 * M;

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const CV_RDC = [387, 1652];                                         // 2CV cabossée garée (niveau 8)
  const GARAGE_VIDE = [384, 1648];
  const MEUBLE = { x: 58, y: 1546, sol: 1546, portee: 60 };           // meuble de l'entrée, au-dessus du copieur (25.1)
  const BUREAU = { x: 490, y: 1112, sol: 1140, portee: 56 };          // bureau de Christina (accueil)
  const POSTES = {
    [ALEX_K]: ["rdc", [120, 520], "bas"], [ERIC]: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRYSTELLE]: ["rdc", [487, 1302], "haut"], [CHRISTINA]: ["rdc", [490, 1140], "bas"],
    [GUILLAUME]: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], [FLORENT]: ["etage", "9.9", "bas"],
    [ADELSON]: ["etage", "9.7", "bas"], [JEREMIE]: ["etage", [521, 668], "haut"], [HELENA]: ["etage", "13.9", "bas"],
    [ALEXANDRE]: ["etage", "15.9", "haut"], [JM]: ["etage", [416, 668], "haut"],
  };
  const FUYARDS = [GUILLAUME, CAMILLE, ALEXANDRE, JM];
  const ORDRE_ECRAN = [JM, GUILLAUME, CAMILLE, ALEXANDRE];             // lignes du tableau de facturation
  const ZONE_ETAGE = { y1: 1236 };                                    // sous la ligne 20 : hors carte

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
    const normale = Math.max(2, Math.round(ecran.width / 384));       // ~6 m de large, comme jeu.js
    echelle = zoomJeu ? Math.max(1, Math.min(normale, Math.ceil(ecran.width / 640))) : normale;   // vue élargie (niveau 3)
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
  // « ! » au-dessus des collègues qui entendent le cri
  const EXCLAM = sprite([
    ".kkk.", "kRRRk", "kRwRk", "kRRRk", "kRRRk", ".kRk.", ".kRk.", "..k..", ".kkk.", ".kRk.", ".kkk.",
  ], { k: "#3a0a0a", R: "#ff4a3a", w: "#ffd0c8" });
  // goutte de sueur (fuyards)
  const GOUTTE = sprite(["..k..", ".kWk.", "kwWBk", "kwBBk", ".kkk."], { k: "#1d4c7a", W: "#ffffff", w: "#bfe6ff", B: "#6cc4ff" });
  // claquement du fouet au bout de la mèche
  const ECLAT = sprite([
    "w...w", ".wYw.", ".YWY.", ".wYw.", "w...w",
  ], { w: "rgba(255,255,255,.8)", Y: "#ffe27a", W: "#ffffff" });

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
    compteur: $("compteur"), chrono: $("chrono"), aideJeu: $("aide-jeu"), aide: $("aide"), cri: $("cri"),
    texteEcran: $("texte-ecran"), joystick: $("joystick"), manette: $("manette"), pouvoir: $("pouvoir"),
    dialogue: $("dialogue"), dlgTexte: $("dlg-texte"), dlgNom: $("dlg-nom"), dlgG: $("dlg-gauche"), dlgD: $("dlg-droite"),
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
  // fermer ou rouvrir un passage (escalier de l'étage pendant le mini-jeu)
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
    // "intro", "meuble" (aller chercher un outil), "monter", "cri", "jeu", "ranger", "bureau", "assise", "fin"
    etape: "intro",
    fouet: false, touches: 0, coups: 0, vides: 0, reste: DUREE_JEU, escalierArme: true, assisDejaVu: new Set(),
  };
  const mkPerso = (num, niveau) => ({ num, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau,
    etat: "", chemin: [], alpha: 1, tient: null, vitesse: VITESSE });
  const chris = mkPerso(CHRISTINA, "rdc");
  const joueur = chris;
  let collegues = [];
  const planches = {}, portraits = {};
  let imAction = null, imDodo = null, imZz = null, imAG = null, imGarage = null, imFouet = null;
  const froid = FroidGuillaume.creer();                              // bureau de Guillaume (froid_guillaume.js)

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);
  const ANGLE_DIR = { droite: 0, bas: Math.PI / 2, gauche: Math.PI, haut: -Math.PI / 2 };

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
    if (etat.phase === "jeu" && ["KeyC", "KeyE", "Space", "Enter"].includes(e.code)) {
      if (!e.repeat) fouetter();
      e.preventDefault(); return;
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
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    if (etat.phase === "libre" && !surCommande(e.clientX, e.clientY)) {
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
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); fouetter(); });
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
  // pendant la poursuite, toutes les bulles sont petites
  function dire(qui, texte, duree, classe) {
    if (!qui.elBulle) {
      qui.elBulle = document.createElement("div");
      ui.bulles.appendChild(qui.elBulle);
    }
    const petite = etat.etape === "jeu" || etat.etape === "cri";
    qui.elBulle.className = "bulle-perso" + (classe ? " " + classe : "") + (petite ? " petite" : "");
    qui.elBulle.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    qui.finBulle = temps + d;
    parleurs.add(qui);
    return attendre(d);
  }
  function majBulles() {
    const k = echelle / dpr;
    for (const q of parleurs) {
      const ex = (q.x - cam.x) * k, ey = (q.y - cam.y) * k;
      const vu = ex > -12 && ex < largeur + 12 && ey > 0 && ey < hauteur + 80;
      const present = q.etat !== "absent";
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg && etat.plan === "carte";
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
  // repliques : { qui: numéro, expr, texte } ; gauche : numéro placé à gauche (les autres à droite)
  const PRENOM = (id) => window.PERSOS[id - 1].prenom;
  let dlg = null;
  function ouvrirDialogue(repliques, gauche) {
    return new Promise((fin) => {
      dlg = { repliques, i: 0, n: 0, gauche, fin };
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
    const kv = etat.plan === "carte" ? echelle / dpr : 2;
    const k = Math.max(1, Math.min(Math.round(2 * kv), Math.floor((ui.jeu.clientWidth - 36) / 128)));
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      for (const rr of dlg.repliques) if (rr.qui === qui) return rr.expr;
      return "neutre";
    };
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
    ui.dlgNom.textContent = PRENOM(r.qui);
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
  function parcourir(e, pts, v) {
    e.chemin = pts.map((p) => [...p]);
    e.vitesse = v;
    return quand(() => !e.chemin.length);
  }

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).filter(([num]) => Number(num) !== CHRISTINA).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: num === ADELSON ? 58 : PIED_Y, poste: { niveau: n, x, y, dir },
        chemin: [], anim: 0, bouge: false, etat: "poste", alpha: 1, dodo: num === ADELSON, vitesse: VITESSE,
        exclam: 0, sueur: 0, saut: 0, touche: false, souffle: 0, course: 0, seuilSouffle: entre(COURSE_SOUFFLE),
        replan: 0, attente: 0, panique: false, prochaineBulle: 0, bulleRecente: -1 };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  const fuyards = () => FUYARDS.map(perso);
  function parlerA(c) {
    if (c.etat !== "poste") return;
    if (c.num !== ADELSON) c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (T.rdc[c.num]) { dire(c, T.rdc[c.num][etat.fouet ? 1 : 0]); return; }
    if (T.assis[c.num]) { dire(c, T.assis[c.num]); return; }
    if (FUYARDS.includes(c.num)) { dire(c, c.touche ? T.touche[c.num] : hasard(T.ouf)); return; }
  }
  // collègues assis de l'étage : une bulle chacun quand Christina passe à moins de 2 m
  function verifierAssis() {
    if (niv.cle !== "etage" || dlg) return;
    for (const c of collegues) {
      if (!T.assis[c.num] || c.niveau !== "etage" || etat.assisDejaVu.has(c.num)) continue;
      if (distance(c.x, c.y) > RAYON_ASSIS) continue;
      etat.assisDejaVu.add(c.num);
      dire(c, T.assis[c.num], 2.4);
    }
  }

  // ---------------- poursuite : fuyards ----------------
  // points où fuir : cases libres de l'étage atteignables depuis le palier (sauf l'escalier et le hors-carte)
  let POINTS = [];
  function calculerPoints() {
    const c = cartes.etage, k = 8, W = Math.ceil(c.d.largeur / k), H = Math.ceil(c.d.hauteur / k);
    const e = c.d.escalier;
    const depart = libre(c, e.x + e.r + 14, e.y);
    const ok = (x, y) => y < ZONE_ETAGE.y1 && Math.hypot(x - e.x, y - e.y) > e.r + 24 && !bloqueCarte(c, x, y, DEMI_L + 2, HAUT + 2);
    const vu = new Uint8Array(W * H);
    const i0 = Math.round(depart[1] / k) * W + Math.round(depart[0] / k);
    const file = [i0];
    vu[i0] = 1;
    const pts = [];
    for (let n = 0; n < file.length; n++) {
      const i = file[n], x = i % W, y = Math.floor(i / W);
      if (ok(x * k, y * k)) pts.push([x * k, y * k]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (y + dy) * W + x + dx;
        if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H || vu[j]) continue;
        if (bloqueCarte(c, (x + dx) * k, (y + dy) * k) || (y + dy) * k >= ZONE_ETAGE.y1) continue;
        vu[j] = 1; file.push(j);
      }
    }
    POINTS = pts;
  }
  // fuite : un point loin de Christina, dans une direction qui ne passe pas par elle
  function planifier(c, panique) {
    const C = [chris.x, chris.y];
    const dC = Math.hypot(C[0] - c.x, C[1] - c.y) || 1;
    const ux = (C[0] - c.x) / dC, uy = (C[1] - c.y) / dC;
    const cands = [];
    for (let i = 0; i < 36; i++) {
      const p = POINTS[Math.floor(Math.random() * POINTS.length)];
      const dp = Math.hypot(p[0] - c.x, p[1] - c.y);
      if (dp < 40) continue;
      const vers = ((p[0] - c.x) * ux + (p[1] - c.y) * uy) / dp;            // cosinus vers Christina
      const loin = Math.hypot(p[0] - C[0], p[1] - C[1]);
      const score = panique ? loin - (vers > 0.2 ? 400 * vers : 0) - 0.15 * dp + Math.random() * 30
        : (loin > 3 * M ? 200 : 0) - 0.3 * dp + Math.random() * 120;
      cands.push([score, p]);
    }
    cands.sort((a, b) => b[0] - a[0]);
    for (const [, p] of cands.slice(0, 5)) {
      const ch = cheminSouple(cartes.etage, [c.x, c.y], p);
      if (!ch || !ch.length) continue;
      // en panique : refuser un premier pas qui fonce sur Christina quand elle est proche
      if (panique && dC < 2.2 * M) {
        const [wx, wy] = ch[0], dw = Math.hypot(wx - c.x, wy - c.y) || 1;
        if (((wx - c.x) * ux + (wy - c.y) * uy) / dw > 0.5) continue;
      }
      c.chemin = ch;
      return true;
    }
    // acculé : il tente de passer quand même (vers le meilleur point)
    for (const [, p] of cands.slice(0, 3)) {
      const ch = cheminSouple(cartes.etage, [c.x, c.y], p);
      if (ch && ch.length) { c.chemin = ch; return true; }
    }
    c.chemin = [];
    return false;
  }
  function majFuyards(dt) {
    for (const c of fuyards()) {
      if (c.etat !== "fuite") continue;
      if (c.souffle > 0) { c.souffle -= dt; c.bouge = false; c.anim = 0; c.sueur = temps + 0.3; continue; }
      const d = Math.hypot(chris.x - c.x, chris.y - c.y);
      const panique = d < PANIQUE;
      if (panique) {
        c.course += dt;
        c.sueur = temps + 0.3;
        if (c.course > c.seuilSouffle) {                   // il s'arrête pour souffler
          c.souffle = DUREE_SOUFFLE; c.course = 0; c.seuilSouffle = entre(COURSE_SOUFFLE); c.chemin = [];
          continue;
        }
      } else c.course = Math.max(0, c.course - dt * 0.5);
      c.replan -= dt;
      if (panique && (!c.panique || c.replan <= 0 || !c.chemin.length)) { planifier(c, true); c.replan = entre([0.5, 0.9]); }
      else if (!panique && !c.chemin.length) {
        if (c.attente > 0) c.attente -= dt;
        else { planifier(c, false); c.attente = entre([0.5, 1.5]); }
      }
      c.panique = panique;
      if (c.chemin.length) suivre(c, dt, panique ? V_FUITE[c.num] : V_ERRE);
      else { c.bouge = false; c.anim = 0; }
      // petites bulles de fuite
      if (temps >= c.prochaineBulle) {
        c.prochaineBulle = temps + entre(BULLE_FUITE);
        const l = T.fuite[c.num];
        let i;
        do i = Math.floor(Math.random() * l.length); while (l.length > 1 && i === c.bulleRecente);
        c.bulleRecente = i;
        dire(c, l[i], 2);
      }
    }
  }

  // ---------------- le fouet ----------------
  const mj = { actif: false, t0: 0, recharge: 0, coup: null, angle: Math.PI / 2, prochaineBulle: 0, bulleRecente: -1 };
  // direction du coup : dernière direction du joystick, ramenée à 8 directions
  function majAngle(vx, vy) {
    if (!vx && !vy) return;
    mj.angle = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) * (Math.PI / 4);
  }
  const dir4 = (a) => versDir(Math.cos(a), Math.sin(a));
  // collègue dans la zone qui touche (entre 1,20 et 1,80 m, à ± 30°) ; le plus proche de 1,50 m
  function cibleFouet() {
    let mieux = null, em = Infinity;
    for (const c of fuyards()) {
      if (c.etat !== "fuite" || c.niveau !== niv.cle) continue;
      const dx = c.x - chris.x, dy = c.y - chris.y, d = Math.hypot(dx, dy);
      if (d < PORTEE_MIN || d > PORTEE_MAX) continue;
      if (Math.abs(angleEcart(Math.atan2(dy, dx), mj.angle)) > ANGLE_FOUET) continue;
      const e = Math.abs(d - PORTEE_FOUET);
      if (e < em) { em = e; mieux = c; }
    }
    return mieux;
  }
  function tropPres() {
    return fuyards().some((c) => {
      if (c.etat !== "fuite") return false;
      const dx = c.x - chris.x, dy = c.y - chris.y, d = Math.hypot(dx, dy);
      return d < PORTEE_MIN && (d < 16 || Math.abs(angleEcart(Math.atan2(dy, dx), mj.angle)) <= ANGLE_FOUET * 1.5);
    });
  }
  // un coup de fouet (sansEffet : le claquement d'essai au meuble)
  function fouetter(sansEffet) {
    if (!sansEffet && (etat.phase !== "jeu" || !mj.actif || mj.recharge > 0 || dlg)) return;
    mj.coup = { t0: temps, a: mj.angle, claque: false, sansEffet: !!sansEffet };
    chris.geste = temps;
    chris.gesteDir = dir4(mj.angle);
    if (sansEffet) return;
    mj.recharge = RECHARGE;
    etat.coups++;
  }
  function majCoup() {
    const k = mj.coup;
    if (!k) return;
    if (!k.claque && temps >= k.t0 + CLAQUE) {
      k.claque = true;
      SONS.jouer("fouet");
      if (!k.sansEffet && mj.actif) {
        const c = cibleFouet();
        if (c) toucher(c);
        else {
          etat.vides++;
          if (tropPres()) dire(chris, T.trop_pres, 1.1);
        }
      }
    }
    if (temps >= k.t0 + DUREE_COUP) { mj.coup = null; chris.geste = 0; }
  }
  async function toucher(c) {
    c.etat = "touche";
    c.touche = true;
    c.chemin = [];
    c.bouge = false;
    c.saut = temps;
    c.sueur = temps + 2;
    c.dir = versDir(chris.x - c.x, chris.y - c.y);
    etat.touches++;
    majCompteur(true);
    modifier({ ca: CA_TOUCHE, amb: -AMB_TOUCHE });
    dire(c, T.aie, 0.8);
    if (etat.touches === FUYARDS.length) attendre(0.6).then(() => finMinijeu("quatre"));
    await attendre(0.8);
    dire(c, T.touche[c.num], 3.2);
    // il rentre à son bureau, dépité, en contournant meubles et cloisons
    const ch = cheminSouple(cartes.etage, libre(cartes.etage, c.x, c.y), [c.poste.x, c.poste.y]);
    if (!ch) console.warn("Pas de chemin vers son bureau pour", PRENOM(c.num));
    c.etat = "retour";
    await parcourir(c, ch || [[c.poste.x, c.poste.y]], V_RETOUR);
    c.etat = "poste";
    c.dir = c.poste.dir;
  }
  function majCompteur(plus) {
    ui.compteur.innerHTML = `${T.compteur}<b>${etat.touches}</b> / 4`;
    ui.compteur.classList.add("visible");
    if (plus) { ui.compteur.classList.add("plus"); setTimeout(() => ui.compteur.classList.remove("plus"), 700); }
  }
  function majMinijeu(dt) {
    if (!mj.actif) return;
    etat.reste = Math.max(0, DUREE_JEU - (temps - mj.t0));
    const s = Math.ceil(etat.reste);
    ui.chrono.textContent = s >= 60 ? "1:00" : `0:${num2(s)}`;
    ui.chrono.classList.toggle("urgent", etat.reste <= 10);
    if (mj.recharge > 0) mj.recharge = Math.max(0, mj.recharge - dt);
    ui.pouvoir.classList.toggle("recharge", mj.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - mj.recharge / RECHARGE) * 360)}deg`);
    majFuyards(dt);
    verifierAssis();
    // cris de peur de temps en temps (un fuyard pas encore touché, de préférence paniqué)
    if (temps >= (mj.prochainePeur || 0)) {
      if (mj.prochainePeur) {
        const l = fuyards().filter((c) => c.etat === "fuite");
        const c = l.find((q) => q.panique) || l[Math.floor(Math.random() * l.length)];
        if (c) SONS.hasard(["peur1", "peur2", "peur3"], { volume: 0.85, x: c.x, y: c.y, portee: 10 });
      }
      mj.prochainePeur = temps + entre(CRI_PEUR);
    }
    if (temps >= mj.prochaineBulle) {
      mj.prochaineBulle = temps + entre(BULLE_CHRISTINA);
      let i;
      do i = Math.floor(Math.random() * T.christina.length); while (i === mj.bulleRecente);
      mj.bulleRecente = i;
      // la 1re fois : « Facturation LB en premier ! »
      dire(chris, mj.premiere ? T.christina[i] : T.christina[0], 2.2);
      mj.premiere = true;
    }
    if (etat.reste <= 0) finMinijeu("temps");
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (dlg || etat.phase !== "libre") return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (niv.cle === "rdc") {
      if (etat.etape === "meuble" || etat.etape === "ranger") disque("meuble", "Meuble de l'entrée", MEUBLE, meuble);
      if (etat.etape === "ranger" || etat.etape === "bureau") disque("bureau", "Bureau de Christina", BUREAU, sAsseoir);
    }
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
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
    const sur = etat.phase === "libre" && etat.plan === "carte" && cibleSous(e.clientX, e.clientY);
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
  const BLOC_ESCALIER = () => { const e = cartes.etage.d.escalier; return { x0: e.x - 40, x1: e.x + 40, y0: e.y - 40, y1: e.y + 40 }; };
  function verifierEscalier() {
    const e = niv.d.escalier;
    if (!e || !niv.autre) return;
    const d = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (etat.etape === "jeu") {                       // escalier fermé pendant le mini-jeu
      if (d > e.r * 1.6) etat.escalierArme = true;
      if (etat.escalierArme && d < e.r * 1.05) { etat.escalierArme = false; dire(chris, T.escalier_ferme, 1.8); }
      return;
    }
    if (d > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || d > e.r * 0.45) return;
    if (etat.etape === "intro" || etat.etape === "meuble") { escalierArme = false; dire(chris, T.consigne_meuble, 2); return; }
    escalierArme = false;
    transition = true;
    (async () => {
      await fondre(1, 0.24);
      const autre = cartes[niv.autre].d.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
      if (niv.cle === "etage" && etat.etape === "monter") sceneCri();
    })();
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    // bureau de Guillaume : flocons, et en y entrant froid et masque blanc (comme aux niveaux 1, 2 et 5)
    const chezGuillaume = etat.plan === "carte" && niv.cle === "etage" && chris.niveau === "etage" && froid.dans(chris.x, chris.y);
    if (froid.maj(dt, chezGuillaume) && (etat.phase === "libre" || etat.phase === "jeu")) dire(chris, T.froid, 2);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(chris.x, chris.y);
    for (const c of collegues) if (c.etat !== "fuite" && c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    if (!(etat.phase === "libre" || etat.phase === "jeu")) {
      if (chris.chemin.length) suivre(chris, dt, chris.vitesse || VITESSE);
      else { chris.bouge = false; chris.anim = 0; }
    }
    majCoup();
    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      joueur.bouge = m > 0;
      if (joueur.bouge) {
        majAngle(vx, vy);
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = joueur.dir === "gauche" || joueur.dir === "droite";
        if (horiz || (!vert && actuelleH)) joueur.dir = vx < 0 ? "gauche" : "droite";
        else joueur.dir = vy < 0 ? "haut" : "bas";
        deplacer(joueur, vx * VITESSE * dt, vy * VITESSE * dt);
        joueur.anim += dt * 7.5 * Math.min(1, m + 0.25);
      } else joueur.anim = 0;
      verifierEscalier();
      if (etat.phase === "libre") verifierAssis();
    }
    majMinijeu(dt);
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "ecran") dessinerEcran();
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

  // gros plan sur l'écran de Christina : le tableau de facturation
  // ligne : ligne sélectionnée (-1 : le titre clignote) ; montants : lignes dont le montant est arrivé
  const tableur = { ligne: 0, col: 1, secoue: 0, montants: [false, false, false, false] };
  function dessinerEcran() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur;
    const sec = temps < tableur.secoue ? Math.sin(temps * 70) * 4 : 0;
    ctx.translate(sec, 0);
    ctx.fillStyle = "#2a2c3a"; ctx.fillRect(-8, 0, W + 16, H);
    ctx.fillStyle = "#6b4a2c"; ctx.fillRect(-8, H * 0.62, W + 16, H * 0.38);              // bureau en bois
    ctx.fillStyle = "#7c5734"; for (let y = H * 0.62 + 6; y < H; y += 14) ctx.fillRect(-8, y, W + 16, 2);
    const mx = 10, my = 118, mw = W - 20, mh = Math.min(H * 0.5, mw * 0.82);
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 16, mw - 4, 14);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 10, 4, 2);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 14);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 12, 100, 6);
    const ex = mx + 12, ey = my + 12, ew = mw - 24, eh = mh - 40;
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    // fenêtre du tableur
    ctx.fillStyle = "#f4f6f2"; ctx.fillRect(ex, ey, ew, eh);
    ctx.fillStyle = "#1e7145"; ctx.fillRect(ex, ey, ew, 20);
    ctx.font = `700 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    const clignote = tableur.ligne === -1 && Math.floor(temps * 4) % 2 === 0;
    ctx.fillStyle = clignote ? "#ffd34d" : "#fff";
    ctx.fillText(T.fichier, ex + 8, ey + 10);
    ctx.fillStyle = "#fff"; ctx.textAlign = "right"; ctx.fillText("✕", ex + ew - 7, ey + 10);
    // grille : en-tête puis 4 lignes
    const cols = [0.36, 0.3, 0.34], gx = ex + 6, gw = ew - 12, gy = ey + 30;
    const rh = Math.min(30, (eh - 44) / 5);
    const xs = [gx]; cols.forEach((c, i) => xs.push(xs[i] + c * gw));
    for (let r = 0; r <= 4; r++) {
      const y = gy + r * rh;
      ctx.fillStyle = r === 0 ? "#dfe7df" : "#ffffff";
      ctx.fillRect(gx, y, gw, rh);
      if (r > 0 && r - 1 === tableur.ligne) {
        ctx.fillStyle = "rgba(30,113,69,.16)"; ctx.fillRect(gx, y, gw, rh);
        const c0 = tableur.col; ctx.strokeStyle = "#1e7145"; ctx.lineWidth = 2; ctx.strokeRect(xs[c0] + 1, y + 1, xs[c0 + 1] - xs[c0] - 2, rh - 2);
      }
      ctx.strokeStyle = "#b8c2b8"; ctx.lineWidth = 1;
      ctx.strokeRect(gx + 0.5, y + 0.5, gw - 1, rh);
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(xs[i] + 0.5, y); ctx.lineTo(xs[i] + 0.5, y + rh); ctx.stroke(); }
      const textes = r === 0 ? T.colonnes : [T.lignes[r - 1][0], T.lignes[r - 1][1], tableur.montants[r - 1] ? T.montants[r - 1] : "?"];
      textes.forEach((tx, i) => {
        const inconnu = r > 0 && i === 2 && !tableur.montants[r - 1];
        ctx.font = `${r === 0 || inconnu ? 700 : 500} ${inconnu ? 15 : 11}px "Inter Jeu", system-ui, sans-serif`;
        ctx.fillStyle = inconnu ? "#c8322c" : r > 0 && i === 2 ? "#1e7145" : "#22242c";
        ctx.textAlign = i === 0 ? "left" : "center";
        let t = tx;
        while (ctx.measureText(t).width > xs[i + 1] - xs[i] - 8 && t.length > 3) t = t.slice(0, -2) + "…";
        ctx.fillText(t, i === 0 ? xs[i] + 5 : (xs[i] + xs[i + 1]) / 2, y + rh / 2 + 1);
      });
    }
    for (let y = ey; y < ey + eh; y += 4) { ctx.fillStyle = "rgba(0,0,0,.025)"; ctx.fillRect(ex, y, ew, 2); }
    ctx.restore();
  }

  // caméra centrée sur sa cible (glissement doux), bornée à la carte
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    // à l'étage, la partie basse (hors carte, damier) n'est pas montrée
    const hMax = niv.cle === "etage" ? ZONE_ETAGE.y1 + 8 : d.hauteur;
    const tx = borne(e.x - vueW / 2, d.largeur, vueW), ty = borne(e.y - 28 - vueH / 2, hMax, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    cam.x = Math.round(cam.fx * echelle) / echelle;
    cam.y = Math.round(cam.fy * echelle) / echelle;
  }
  const rectAG = (nom) => AG.rects[nom];
  function dessinerAG(nom, x, y) {
    const [sx, sy, w, h] = rectAG(nom);
    ctx.drawImage(imAG, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
  }
  // flaque d'huile sous la 2CV cabossée (étalée, comme à la fin du niveau 8)
  function dessinerFlaque() {
    const cx = CV_RDC[0] + 22, cy = CV_RDC[1] + 58;
    ctx.fillStyle = "rgba(28,22,16,.75)";
    ctx.beginPath(); ctx.ellipse(cx, cy, 46, 27, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 20, cy + 90, 7, 80, 0.05, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24, cy + 164, 14, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(130,120,170,.3)";
    ctx.beginPath(); ctx.ellipse(cx - 24, cy - 4, 10, 5, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24, cy + 160, 6, 3, 0, 0, 7); ctx.fill();
  }
  function dessinerFroid() {
    froid.dessiner(ctx, cam.x, cam.y, vueW, vueH);
  }
  // marque de visée : petite croix au sol à 1,50 m dans la direction du coup, verte quand un collègue est dans la zone
  function dessinerVisee() {
    if (!mj.actif || niv.cle !== "etage") return;
    const x = Math.round(chris.x + Math.cos(mj.angle) * PORTEE_FOUET), y = Math.round(chris.y + Math.sin(mj.angle) * PORTEE_FOUET);
    const vert = cibleFouet() && mj.recharge <= 0;
    ctx.globalAlpha = vert ? 1 : 0.7;
    ctx.fillStyle = "rgba(10,20,20,.55)";                      // liseré sombre
    ctx.fillRect(x - 6, y - 1, 13, 3); ctx.fillRect(x - 1, y - 4, 3, 9);
    ctx.fillStyle = vert ? "#58f07a" : "#ffffff";
    ctx.fillRect(x - 5, y, 11, 1); ctx.fillRect(x, y - 3, 1, 7);
    ctx.globalAlpha = 1;
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    const rdc = niv.cle === "rdc";
    if (rdc) {
      ctx.drawImage(imGarage, ...GARAGE_VIDE);                    // garage sans la 2CV d'origine
      {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
        ctx.fillStyle = "rgba(236, 214, 84, .78)";
        ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255, 246, 190, .7)";
        ctx.fillRect(193, 1930, 3, 1);
      }
      dessinerFlaque();
    }
    dessinerVisee();
    if (DEBUG) dessinerDebug();

    const ents = [];
    if (chris.niveau === niv.cle) ents.push({ y: chris.y, dessin: () => dessinerPerso(chris) });
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "absent") ents.push({ y: c.y, dessin: () => dessinerPerso(c) });
    if (rdc) ents.push({ y: CV_RDC[1] + 240, dessin: () => { dessinerAG("deux_cv_cabossee", ...CV_RDC); return null; } });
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
    if (!rdc) dessinerFroid();
    dessinerMeche();
    // « ! » du cri, sueur
    for (const c of collegues) {
      if (c.niveau !== niv.cle) continue;
      const hy = Math.round(c.y - c.haut - sautY(c));
      if (temps < c.exclam) ctx.drawImage(EXCLAM, Math.round(c.x) - 2, hy - 14);
      else if (temps < c.sueur && Math.floor(temps * 6) % 2 === 0) ctx.drawImage(GOUTTE, Math.round(c.x) + 9, hy + 2);
    }
    majBulles();
    majBoutons();
    if (mj.actif) dessinerFleches();
  }
  const sautY = (c) => { const k = (temps - (c.saut || -9)) / 0.35; return k >= 0 && k < 1 ? Math.sin(Math.PI * k) * 7 : 0; };

  // personnage (marche, geste du fouet, endormi debout) et fouet tenu
  function dessinerPerso(c) {
    const souffle = c.souffle > 0 ? (Math.floor(temps * 8) % 2) : 0;          // il souffle : petit balancement
    const tremble = temps < (c.secousse || 0) || (c === chris && froid.grelotte)
      ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;                              // Christina qui crie ou qui grelotte
    const x = Math.round(c.x) - PIED_X + tremble, y = Math.round(c.y) - PIED_Y - Math.round(sautY(c)) + souffle;
    if (c.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
      return [x, y, SPR_W, SPR_H];
    }
    const geste = c === chris && chris.geste;
    const dir = geste ? chris.gesteDir : c.dir;
    const col = geste ? (temps - chris.geste < 0.08 ? 0 : 1) : c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (!geste && (c.niveau || "rdc") === niv.cle) SONS.pas(c, col, c.x, c.y, { joueur: c === joueur });
    let objet = null, main = null;
    if (c === chris && etat.fouet) {
      objet = geste ? "manche" : "enroule";
      main = geste ? window.PERSOS[CHRISTINA - 1].mains[dir][col] : F.mains[dir][col];
    }
    if (objet && dir === "haut") dessinerFouet(objet, x + main[0], y + main[1]);
    if (geste) ctx.drawImage(imAction, col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    else ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    if (objet && dir !== "haut") dessinerFouet(objet, x + main[0], y + main[1]);
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerFouet(nom, hx, hy) {
    const [sx, sy, w, h] = F.rects[nom], [px, py] = F.prise[nom];
    ctx.drawImage(imFouet, sx, sy, w, h, Math.round(hx - px), Math.round(hy - py), w, h);
  }
  // mèche du fouet pendant le coup : part de la main, se déroule en courbe, claque à 1,50 m, revient
  function dessinerMeche() {
    const k = mj.coup;
    if (!k || chris.niveau !== niv.cle) return;
    const t = temps - k.t0, dir = chris.gesteDir, col = t < 0.08 ? 0 : 1;
    const main = window.PERSOS[CHRISTINA - 1].mains[dir][col];
    const hx = Math.round(chris.x) - PIED_X + main[0], hy = Math.round(chris.y) - PIED_Y + main[1];
    // bout de la mèche : au sol à 1,50 m, relevé à mi-hauteur du collègue visé
    const fx = chris.x + Math.cos(k.a) * PORTEE_FOUET, fy = chris.y + Math.sin(k.a) * PORTEE_FOUET - 22;
    let ext;                                                   // 0 -> 1 : déroulé ; puis retour
    if (t < CLAQUE) ext = t / CLAQUE;
    else if (t < CLAQUE + 0.06) ext = 1;
    else ext = Math.max(0, 1 - (t - CLAQUE - 0.06) / (DUREE_COUP - CLAQUE - 0.06));
    const bx = hx + (fx - hx) * ext, by = hy + (fy - hy) * ext;
    // point de contrôle : la mèche fouette (courbe perpendiculaire qui s'efface au claquement)
    const nx = -(fy - hy), ny = fx - hx, nn = Math.hypot(nx, ny) || 1;
    const ondule = (1 - ext) * 26 * (t < CLAQUE ? 1 : -0.4);
    const cx = (hx + bx) / 2 + nx / nn * ondule, cy = (hy + by) / 2 + ny / nn * ondule - 8 * (1 - ext);
    const L = Math.hypot(bx - hx, by - hy) + Math.abs(ondule);
    const n = Math.max(2, Math.ceil(L * 2));
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      const px = Math.round(a * hx + b * cx + c * bx), py = Math.round(a * hy + b * cy + c * by);
      ctx.fillStyle = F.couleurs.contour; ctx.fillRect(px, py + 1, 1, 1);
      ctx.fillStyle = u < 0.5 ? F.couleurs.claire : F.couleurs.meche; ctx.fillRect(px, py, 1, 1);
      if (u < 0.3) { ctx.fillStyle = F.couleurs.meche; ctx.fillRect(px + 1, py, 1, 1); }
    }
    if (t >= CLAQUE && t < CLAQUE + 0.12) ctx.drawImage(ECLAT, Math.round(fx) - 2, Math.round(fy) - 2);
  }
  // flèches au bord de l'écran vers les fuyards hors champ (comme au niveau 3)
  function dessinerFleches() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = ecran.width, H = ecran.height, mg = 18 * dpr, t = 9 * dpr;
    for (const c of fuyards()) {
      if (c.etat !== "fuite") continue;
      const sx = (c.x - cam.x) * echelle, sy = (c.y - 30 - cam.y) * echelle;
      if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
      const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((W / 2 - mg) / Math.abs(dx || 1e-6), (H / 2 - mg) / Math.abs(dy || 1e-6));
      const px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(a);
      ctx.fillStyle = "rgba(255, 210, 90, .9)";
      ctx.strokeStyle = "rgba(20, 20, 30, .9)"; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(-t, -t * 0.8); ctx.lineTo(-t * 0.5, 0); ctx.lineTo(-t, t * 0.8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // ---------------- debug ----------------
  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "rgba(0,255,0,.8)";
    for (const a of actions()) { ctx.beginPath(); ctx.arc(a[2], a[4], portee(a), 0, 7); ctx.stroke(); }
    if (mj.actif) {
      ctx.strokeStyle = "rgba(255,255,0,.7)";
      ctx.beginPath(); ctx.arc(chris.x, chris.y, PORTEE_MIN, mj.angle - ANGLE_FOUET, mj.angle + ANGLE_FOUET);
      ctx.arc(chris.x, chris.y, PORTEE_MAX, mj.angle + ANGLE_FOUET, mj.angle - ANGLE_FOUET, true); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "rgba(0,200,255,.5)";
      for (const p of POINTS) if ((p[0] + p[1]) % 32 === 0) ctx.fillRect(p[0], p[1], 1, 1);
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

  // =====================================================================================
  // ---------------- déroulé ----------------
  // =====================================================================================
  function plan(nom) {
    etat.plan = nom;
    for (const c of [...corps]) if (c.startsWith("plan-")) corps.remove(c);
    corps.add("plan-" + nom);
  }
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
  const POSTE_CHRISTINA = () => POSTES[CHRISTINA][1];

  async function sceneTitre() {
    plan("horloge");
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // gros plan sur l'écran : la facturation du mois dernier
  async function sceneEcran() {
    phase("ecran");
    plan("ecran");
    tableur.ligne = 0;
    await fondre(0, 0.6);
    const lignes = direEcran(T.ecran[0], "", 3.4);
    for (let i = 1; i < 4; i++) { await attendre(0.85); tableur.ligne = i; }
    await lignes;
    await attendre(0.3);
    tableur.ligne = -1;                                // le curseur remonte au nom du fichier
    await direEcran(T.ecran[1], "pensee", 2.8);
    tableur.secoue = temps + 0.7;
    await attendre(0.8);
    await fondre(1, 0.4);
    await sceneOuverture();
  }

  // accueil : Christina à son bureau, dialogue avec elle-même
  async function sceneOuverture() {
    Object.assign(chris, { niveau: "rdc", chemin: [] });
    entrer("rdc", ...POSTE_CHRISTINA(), "bas");
    cam.colle = true;
    plan("carte");
    phase("cine");
    await fondre(0, 0.6);
    modifier();
    await attendre(0.6);
    await ouvrirDialogue(T.ouverture, CHRISTINA);
    etat.etape = "meuble";
    phase("libre");
    consigne(T.consigne_meuble, 5);
  }

  // meuble de l'entrée : prendre le fouet, puis le ranger
  async function meuble() {
    if (etat.etape === "meuble") {
      etat.etape = "fouet";
      phase("cine");
      consigne("");
      joueur.dir = versDir(MEUBLE.x - joueur.x, MEUBLE.sol - joueur.y);
      await dire(chris, T.meuble[0], 3);
      etat.fouet = true;
      await dire(chris, T.meuble[1], 2.4);
      mj.angle = ANGLE_DIR.droite;
      chris.dir = "droite";
      fouetter(true);                                  // claquement à vide, sans effet
      await attendre(0.6);
      etat.etape = "monter";
      phase("libre");
      consigne(T.consigne_monter, 5);
    } else if (etat.etape === "ranger") {
      etat.fouet = false;
      etat.etape = "bureau";
      dire(chris, T.ranger, 2.6);
      consigne(T.consigne_bureau, 4);
    }
  }

  // arrivée à l'étage : le cri, la fuite
  async function sceneCri() {
    etat.etape = "cri";
    phase("cine");
    consigne("");
    calculerPoints();
    murer(cartes.etage, BLOC_ESCALIER(), 1);
    await attendre(0.3);
    chris.dir = "droite";
    ui.cri.textContent = T.cri;
    ui.cri.classList.add("visible");
    chris.secousse = temps + 1.4;
    for (const c of fuyards()) { c.exclam = temps + 1.6; c.saut = temps + Math.random() * 0.3; }
    await attendre(2.4);
    ui.cri.classList.remove("visible");
    debutMinijeu();
  }
  function debutMinijeu() {
    etat.etape = "jeu";
    zoomer(true);
    for (const c of fuyards()) {
      Object.assign(c, { etat: "fuite", chemin: [], replan: 0, panique: false, sueur: temps + 1,
        prochaineBulle: temps + 0.6 + Math.random() * 2.5 });
    }
    Object.assign(mj, { actif: true, t0: temps, recharge: 0, prochaineBulle: temps + 0.5, premiere: false, prochainePeur: temps + 1.5 });
    SONS.musique("theme_minijeu");
    phase("jeu");
    majCompteur();
    ui.chrono.textContent = "1:00";
    ui.chrono.classList.add("visible");
    consigne(T.consigne, 4);
  }

  // fin du mini-jeu : 60 s écoulées ou 4 collègues touchés
  async function finMinijeu(raison) {
    if (!mj.actif) return;
    mj.actif = false;
    SONS.musique("theme_jeu", { fondu: 2 });
    etat.etape = "fin_jeu";
    ui.chrono.classList.remove("visible", "urgent");
    ui.pouvoir.classList.remove("recharge");
    murer(cartes.etage, BLOC_ESCALIER(), 0);
    phase("cine");
    consigne("");
    // les fuyards restants soufflent et rentrent à leur bureau
    for (const c of fuyards()) {
      if (c.etat !== "fuite") continue;
      c.etat = "retour";
      c.chemin = [];
      c.souffle = 0;
      c.bouge = false;
      (async () => {
        await attendre(0.3 + Math.random() * 0.5);
        dire(c, hasard(T.ouf), 2);
        await attendre(0.6);
        await vers(c, [c.poste.x, c.poste.y], V_CALME);
        c.etat = "poste";
        c.dir = c.poste.dir;
      })();
    }
    await attendre(0.5);
    await dire(chris, raison === "quatre" ? T.fin_quatre : T.fin_temps, 2.4);
    zoomer(false);
    ui.compteur.classList.remove("visible");
    etat.etape = "ranger";
    phase("libre");
    consigne(T.consigne_ranger, 6);
  }

  // s'asseoir à son bureau
  function sAsseoir() {
    if (etat.etape === "ranger") { dire(chris, T.fouet_dabord, 1.8); return; }
    if (etat.etape === "bureau") sceneAssise();
  }
  async function sceneAssise() {
    etat.etape = "assise";
    phase("cine");
    consigne("");
    await vers(chris, POSTE_CHRISTINA());
    chris.dir = "bas";
    await attendre(0.4);
    // gros plan : les montants des collègues touchés arrivent
    await enchainer(() => { tableur.ligne = -2; tableur.col = 2; tableur.montants = [false, false, false, false]; plan("ecran"); phase("ecran"); }, 0.4);
    for (let i = 0; i < 4; i++) {
      await attendre(0.7);
      if (perso(ORDRE_ECRAN[i]).touche) { tableur.montants[i] = true; tableur.ligne = i; }
    }
    await attendre(2.4);
    await enchainer(() => { plan("carte"); phase("cine"); }, 0.4);
    const l = etat.touches === 4 ? T.satisfait_4 : T.satisfait;
    await dire(chris, l[0], 2.6);
    await dire(chris, l[1], 2.8);
    await fondre(1, 1);
    await sceneFin();
  }

  async function sceneFin() {
    etat.etape = "fin";
    cacherBulles();
    consigne("");
    phase("fin");
    ui.fin.querySelector(".titre").textContent = T.fin;
    const reste = etat.touches === 4 ? `<br>Temps restant : 0:${num2(Math.floor(etat.reste))}` : "";
    ui.fin.querySelector(".score").innerHTML =
      `Collègues convaincus : ${etat.touches} / 4<br>Coups de fouet : ${etat.coups}` +
      `<br>Coups dans le vide : ${etat.vides}${reste}<br>` +
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  // ---------------- raccourcis de test (?depuis=) ----------------
  // collègues déjà touchés (à leur bureau)
  function dejaTouches(l) {
    for (const num of l) {
      const c = perso(num);
      c.touche = true;
      etat.touches++; etat.coups++;
      jauges.ca.v += CA_TOUCHE; jauges.amb.v -= AMB_TOUCHE;
    }
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
  }
  const ARRIVEE_ETAGE = () => { const e = cartes.etage.d.escalier; return [e.x + e.r + 14, e.y]; };

  async function demarrer() {
    redimensionner();
    const nums = [JM, ALEXANDRE, ADELSON, FLORENT, HELENA, MARC, ERIC, ALEX_K, CHRYSTELLE, CHRISTINA, JEREMIE, GUILLAUME, CAMILLE];
    const [marches, port, ims, action, dodo, zz, ag, garage, fouet] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      charger(`${SPRITES}collegue10_portraits.png`),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue10_action.png`),
      charger(`${SPRITES}collegue03_dodo.png`),
      charger(`${SPRITES}effet_zz.png`),
      charger(`${SPRITES}agents_sprites.png`),
      charger("donnees/rdc_garage_vide.png"),
      charger(`${SPRITES}fouet_sprites.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    portraits[CHRISTINA] = port;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    imAction = action; imDodo = dodo; imZz = zz; imAG = ag; imGarage = garage; imFouet = fouet;
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    window.__niveau = { etat, chris, collegues, jauges, cam, mj, tableur, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, entrer, parlerA, modifier, chemin, cartes, actions, agirProche, fouetter, cibleFouet,
      toucher, finMinijeu, fuyards, perso, get POINTS() { return POINTS; }, set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["fouet", "peur1", "peur2", "peur3"]);
    if (DEPUIS !== "jeu") SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneEcran(); return; }
    plan("carte");
    ecranNoir.v = 1;
    if (DEPUIS === "fin") { dejaTouches([GUILLAUME, CAMILLE, JM]); entrer("rdc", ...POSTE_CHRISTINA(), "bas"); await sceneFin(); await fondre(0, 0.4); return; }
    if (DEPUIS === "libre") {
      entrer("rdc", ...POSTE_CHRISTINA(), "bas");
      etat.etape = "meuble";
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
      consigne(T.consigne_meuble, 5);
      return;
    }
    etat.fouet = true;
    if (DEPUIS === "monter") {
      entrer("rdc", MEUBLE.x + 30, MEUBLE.sol + 30, "droite");
      etat.etape = "monter";
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
      return;
    }
    if (DEPUIS === "jeu") {
      entrer("etage", ...ARRIVEE_ETAGE(), "droite");
      etat.etape = "monter";
      cam.colle = true;
      await fondre(0, 0.4);
      await sceneCri();
      return;
    }
    dejaTouches([CAMILLE, ALEXANDRE]);
    if (DEPUIS === "ranger") {
      entrer("etage", 300, 760, "bas");
      etat.etape = "ranger";
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
      consigne(T.consigne_ranger, 6);
      return;
    }
    if (DEPUIS === "bureau") {
      etat.fouet = false;
      entrer("rdc", MEUBLE.x + 30, MEUBLE.sol + 30, "droite");
      etat.etape = "bureau";
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
      consigne(T.consigne_bureau, 4);
    }
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
