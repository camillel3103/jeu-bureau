/*
 * Niveau 5 (10h30) : Florent, « L'Homme et la Machine ». Scénario de Camille du 2026-12-16
 * (trame, textes et réglages validés dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 10h30 et titre.
 * 2. Gros plan sur l'écran de Florent : Revit, un clic dans la maquette, cinq erreurs Revit ;
 *    « Quel logiciel pourri ! » ; chaque erreur fermée fait surgir une erreur Windows, puis l'écran
 *    bleu (avec sa minuscule croix en haut à droite, que personne ne voit).
 * 3. Tournée des collègues (étage 9.9, puis tout le bureau) : compteur « Collègues : 11 · Restants » ;
 *    on touche un collègue : bulle de Florent, puis refus ; Camille refuse trois fois. Bureau de
 *    Guillaume glacé (comme aux niveaux 1 et 2) ; Marc est chez Chrystelle (petits cœurs).
 * 4. Tous ont refusé : retour au poste, disque sur le téléphone : appel de Sébastien (ancien
 *    collègue, portraits sprites/ancien02_portraits.py), qui lui rappelle sa voix d'ange.
 * 5. Mini-jeu, 44 s (une phrase du monologue toutes les 4 s) : le bouton du pouvoir (mégaphone,
 *    Espace / C / E) monte la jauge « Volume », qui redescend toute seule ; les bulles de Florent
 *    grossissent, les collègues râlent, l'écran tremble au-dessus de 85 %. Sébastien en vignette.
 *    Score : CA et ambiance + arrondi(10 x volume final).
 * 6. Camille craque, vient au poste de Florent : gros plan, un clic sur la croix de l'écran bleu.
 * 7. Fin : « Bon. Au boulot. », pensée pour Sébastien, défilé de souvenirs en gros pixels
 *    (sprites/souvenirs.py), « FLOB + SEB 4 LIFE » en dernier ; fondu au noir, fin (scores).
 *
 * Textes : textes_niveau5.js. Tests : ?depuis=libre|appel|jeu|camille|souvenirs, ?vite=4, ?debug=1,
 * ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut, en attendant les codes).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU5;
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
  const FLORENT = 4, CAMILLE = 14, MARC = 6, CHRYSTELLE = 9, CHRISTINA = 10, ERIC = 7, SEB = "seb";

  // scores : points sans borne ; départ à 10 (ou ?ca=&amb= en attendant les codes de sauvegarde)
  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // mini-jeu de la voix d'ange (jauge comme celle des toilettes du niveau 1)
  const DUREE_PHRASE = 4;              // s par bulle du monologue (11 bulles : 44 s)
  const VOL_APPUI = 0.025;             // +2,5 % par appui
  // se vide de 4,8 %/s + 12 %/s x volume (difficulté +20 % le 2026-12-16 : ~6,7 appuis/s pour tenir 100 %)
  const VOL_FUITE = 0.048, VOL_FUITE2 = 0.12;
  const VOL_MAJ = 0.7;                 // majuscules au-dessus de 70 %
  const VOL_TREMBLE = 0.85;            // l'écran (et les vitres) tremblent au-dessus de 85 %
  const GAIN_MAX = 10;                 // CA et ambiance + arrondi(10 x volume final)
  const SEB_BULLE = 9;                 // s entre deux bulles de Sébastien

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_FLORENT = centreCase("9.9");                           // étage, face à son écran (bas)
  const TELEPHONE = { x: 506, y: 574, sol: 548, portee: 64 };        // sur le bureau de Florent
  const PRES_FLORENT = [500, 548];                                    // où Camille s'arrête
  const ZONE_GUILLAUME = { x0: 56, y0: 462, x1: 236, y1: 630 };      // pieds dans le bureau 02 (9.2)
  const CADRE_GUILLAUME = { x0: 42, y0: 411, x1: 246, y1: 636 };     // non blanchi (murs compris)
  const SEUIL = [196, 1928];                                         // flaque de Lyra (niveau 3)
  const VIDE = { x0: 258, x1: 592, y: 1017, face: 18 };              // garde-corps vitré du vide (étage)
  const COEURS_MC = { x: 463, y: 1316, niveau: "rdc" };              // Marc et Chrystelle
  // collègues : niveau, position (case ou [x, y]), orientation ; Arnaud est sur chantier,
  // Jean-Michel et Michel sont hors carte ; Marc est resté chez Chrystelle (fin du niveau 4)
  const POSTES = {
    8: ["rdc", [120, 520], "bas"], [ERIC]: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [440, 1330], "droite"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "gauche"],
    12: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], 5: ["etage", "13.9", "bas"],
    3: ["etage", "9.7", "bas"], 11: ["etage", [521, 668], "haut"], 2: ["etage", "15.9", "haut"],
  };
  const A_DEMANDER = Object.keys(POSTES).length;                     // 11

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
    // ~6 m de large, comme jeu.js ; pendant le monologue, vue élargie (toute la largeur de l'étage)
    const normale = Math.max(2, Math.round(ecran.width / 384));
    echelle = zoomJeu ? Math.max(1, Math.min(normale, Math.round(ecran.width / 600))) : normale;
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
  // anime une valeur (nombre, ou tableau de nombres)
  function animer(obj, cle, vers, duree) {
    const de = obj[cle], t0 = temps;
    anims.push(() => {
      const k = Math.min(1, (temps - t0) / duree);
      obj[cle] = Array.isArray(vers) ? vers.map((v, i) => de[i] + (v - de[i]) * k) : de + (vers - de) * k;
      return k < 1;
    });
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
  // téléphone de bureau (posé) et combiné à l'oreille de Florent
  const TELEPHONE_IM = sprite([
    ".kkkkkkkk.",
    "kggkkkkggk",
    "kgk....kgk",
    "kkwwwwwwkk",
    "kgwbwbwbgk",
    "kgwbwbwbgk",
    "kggggggggk",
    ".kkkkkkkk.",
  ], { k: "#22242c", g: "#4a4e5a", w: "#9aa0ac", b: "#d8dce4" });
  const COMBINE = sprite([
    ".kk",
    "kgk",
    "kg.",
    "kg.",
    "kg.",
    "kgk",
    ".kk",
  ], { k: "#22242c", g: "#4a4e5a" });
  const CURSEUR = sprite([
    "K...........",
    "KK..........",
    "KwK.........",
    "KwwK........",
    "KwwwK.......",
    "KwwwwK......",
    "KwwwwwK.....",
    "KwwwwwwK....",
    "KwwwwwwwK...",
    "KwwwwwwwwK..",
    "KwwwwwKKKKK.",
    "KwwKwwK.....",
    "KwK.KwwK....",
    "KK..KwwK....",
    "K....KwwK...",
    ".....KwwK...",
    "......KK....",
  ], { K: "#15151b", w: "#ffffff" });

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
    chrono: $("chrono"), compteur: $("compteur"), aideJeu: $("aide-jeu"), appel: $("appel"),
    vignette: $("vignette-seb"), volume: $("jauge-volume"),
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
  function plan(nom) {
    etat.plan = nom;
    corps.toggle("plan-pc", nom === "pc");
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
  // collisions de Florent : carte + collègues à leur poste
  function bloque(ent, x, y) {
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
    // "ecran" (gros plan), "tournee" (demander de l'aide), "poste" (retour au téléphone),
    // "jeu" (monologue), "camille" (Camille craque), "fin"
    etape: "ecran",
    dansBureauG: false, froid: 0,
    camille: 0,                        // nombre de refus de Camille (3 au plus)
    occupe: false,                     // une demande en cours (bulle de Florent, puis refus)
  };
  const sollicites = new Set();
  const joueur = { num: FLORENT, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, tremble: 0, grelotte: false,
    haut: PIED_Y, niveau: "etage", combine: false };
  let collegues = [];
  const planches = {}, portraits = {};
  let imSouvenirs = null;
  const coeurs = [], flocons = [];
  let emetteurCoeurs = null;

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
    if (etat.phase === "jeu" && ["KeyC", "Space", "KeyE", "Enter"].includes(e.code)) {
      if (!e.repeat) voix();
      e.preventDefault(); return;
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

  const cam = { x: 0, y: 0, cible: null, colle: true, secousse: 0 };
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
    if (dlg || etat.phase !== "libre") return;
    const a = !surCommande(e.clientX, e.clientY) ? cibleSous(e.clientX, e.clientY) : null;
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
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); voix(); });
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
    qui.elBulle.style.fontSize = "";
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
      const visible = vu && temps < q.finBulle && (q.niveau || "etage") === niv.cle && !dlg && etat.plan === "carte";
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const cx = (q.x - cam.x) * k, w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, cx));
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${Math.max(q.elBulle.offsetHeight + 50, (q.y - q.haut - cam.y) * k)}px`;
      q.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + cx - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((p) => { p.finBulle = 0; });

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  const PRENOM = (id) => (id === SEB ? "Sébastien" : window.PERSOS[id - 1].prenom);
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
    portraitStyle(ui.dlgD, FLORENT, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : FLORENT);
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
    // départ collé à un meuble (grille de 8 px trop grossière) : premier pas vers toute case libre
    // à moins de 2 cases
    const ax = a % W, ay = Math.floor(a / W);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = ax + dx, y = ay + dy, j = y * W + x;
      if ((dx || dy) && x >= 0 && x < W && y >= 0 && y < H && prec[j] < 0 && libreCase(j)
        && !bloqueCarte(c, de[0] + (x * k - de[0]) / 2, de[1] + (y * k - de[1]) / 2)) { prec[j] = a; file.push(j); }
    }
    // arrivée collée à un meuble : on y va depuis toute case libre à moins de 2 cases, en ligne droite
    const arrivee = new Set(), bx = b % W, by = Math.floor(b / W);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = bx + dx, y = by + dy, j = y * W + x;
      if ((dx || dy) && x >= 0 && x < W && y >= 0 && y < H && libreCase(j)
        && !bloqueCarte(c, vers[0] + (x * k - vers[0]) / 2, vers[1] + (y * k - vers[1]) / 2)) arrivee.add(j);
    }
    for (let n = 0; n < file.length && prec[b] < 0; n++) {
      const i = file[n], x = i % W, y = Math.floor(i / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const j = (y + dy) * W + x + dx;
        if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H || prec[j] >= 0) continue;
        if (!libreCase(j) && j !== b) continue;
        if (dx && dy && (!libreCase(y * W + x + dx) || !libreCase((y + dy) * W + x))) continue;
        prec[j] = i; file.push(j);
        if (prec[b] < 0 && arrivee.has(j)) prec[b] = j;   // dernier pas direct vers une arrivée collée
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
    e.chemin = chemin(c, [e.x, e.y], vers) || chemin(c, libre(c, Math.round(e.x), Math.round(e.y)), vers) || [vers];
  }

  // ---------------- collègues et tournée ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: PIED_Y, poste: { niveau: n, x, y, dir }, chemin: [], anim: 0,
        bouge: false, etat: "poste", alpha: 1 };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  // Christina et Eric, au rez-de-chaussée, répondent d'en bas, depuis le vide sur l'accueil
  const EN_BAS = {
    [CHRISTINA]: { x: 490, y: 1140, haut: 50, niveau: "etage" },
    [ERIC]: { x: 330, y: 1160, haut: 10, niveau: "etage" },
  };
  function majCompteur(plus) {
    ui.compteur.innerHTML = `${T.compteur[0]}${A_DEMANDER}${T.compteur[1]}<b>${A_DEMANDER - sollicites.size}</b>`;
    ui.compteur.classList.add("visible");
    if (plus) {
      ui.compteur.classList.add("plus");
      setTimeout(() => ui.compteur.classList.remove("plus"), 700);
    }
  }
  // on touche un collègue : Florent demande, le collègue refuse ; Camille ne compte qu'au 3e refus
  async function parlerA(c) {
    if (c.etat !== "poste" || etat.occupe || dlg) return;
    etat.occupe = true;
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    joueur.dir = versDir(c.x - joueur.x, c.y - joueur.y);
    const tournee = etat.etape === "tournee";
    if (tournee) await dire(joueur, hasard(T.demandes), 1.8);
    let texte;
    if (c.num === CAMILLE) {
      if (tournee && etat.camille < 3) etat.camille++;
      texte = T.refus_camille[Math.max(0, etat.camille - 1)];
    } else texte = T.refus[c.num];
    await dire(c, texte);
    c.dir = c.poste.dir;
    etat.occupe = false;
    if (!tournee || etat.etape !== "tournee") return;
    if (c.num === CAMILLE && etat.camille < 3) { consigne(T.consigne_camille[etat.camille - 1], 4); return; }
    if (!sollicites.has(c.num)) { sollicites.add(c.num); majCompteur(true); }
    if (sollicites.size >= A_DEMANDER) finTournee();
  }
  async function finTournee() {
    etat.etape = "fin-tournee";
    phase("cine");
    relacherManette();
    joueur.bouge = false; joueur.anim = 0;
    await attendre(0.6);
    await dire(joueur, T.personne[0], 2.2, "pensee");
    await dire(joueur, T.personne[1], 1.8);
    etat.etape = "poste";
    consigne(T.consigne_poste, 4);
    phase("libre");
  }

  // ---------------- bureau de Guillaume : froid (comme aux niveaux 1 et 2) ----------------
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

  // ---------------- mini-jeu : la voix d'ange ----------------
  const mj = { actif: false, t: 0, v: 0, phrase: -1, texte: "", rales: new Set(), seb: 0, sebN: 0, final: 0 };
  const DUREE_JEU = DUREE_PHRASE * T.monologue.length;   // 44 s
  function voix() {
    if (etat.phase !== "jeu" || !mj.actif) return;
    mj.v = Math.min(1, mj.v + VOL_APPUI);
    ui.pouvoir.classList.add("appui");
    clearTimeout(voix.m);
    voix.m = setTimeout(() => ui.pouvoir.classList.remove("appui"), 80);
  }
  function exprSeb(v) { return v < 0.35 ? "joie" : v < 0.7 ? "surprise" : "pleurs"; }
  function majJeu(dt) {
    if (!mj.actif) return;
    mj.t += dt;
    mj.v = Math.max(0, mj.v - (VOL_FUITE + VOL_FUITE2 * mj.v) * dt);
    const v = mj.v;
    SONS.saturation(v);                                     // plus Florent crie, plus la bande son sature
    ui.volume.firstElementChild.style.height = `${v * 100}%`;
    // monologue : une phrase toutes les 4 s ; la bulle grossit avec le volume
    const i = Math.min(T.monologue.length - 1, Math.floor(mj.t / DUREE_PHRASE));
    if (i !== mj.phrase) {
      mj.phrase = i;
      dire(joueur, T.monologue[i], DUREE_PHRASE - 0.15, "voix");
    }
    if (joueur.elBulle && temps < joueur.finBulle) {
      const fort = v >= VOL_MAJ, txt = fort ? T.monologue[i].toUpperCase() : T.monologue[i];
      if (joueur.elBulle.textContent !== txt) joueur.elBulle.textContent = txt;
      joueur.elBulle.classList.toggle("fort", fort);
      joueur.elBulle.style.fontSize = `${Math.round(12 + 16 * v)}px`;
      joueur.elBulle.style.maxWidth = `${Math.round(Math.min(largeur - 16, 190 + 170 * v))}px`;
    }
    // les collègues râlent (une fois chacun, au fil du volume)
    T.rales.forEach(([seuil, num, texte], k) => {
      if (mj.rales.has(k) || v < seuil) return;
      mj.rales.add(k);
      const c = perso(num);
      const q = c && c.niveau === "etage" ? c : EN_BAS[num];
      if (c && q === c) c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
      if (q) dire(q, texte, 2.8, "petite");
    });
    // Sébastien, en vignette
    const vig = ui.vignette.firstElementChild;
    portraitStyle(vig, SEB, exprSeb(v), 1);
    if (mj.t >= mj.seb) {
      mj.seb = mj.t + SEB_BULLE;
      if (mj.t > 1) {
        const p = ui.vignette.lastElementChild;
        p.textContent = v > 0.6 ? T.seb_bulles[2] : T.seb_bulles[mj.sebN++ % 2];
        p.classList.add("visible");
        setTimeout(() => p.classList.remove("visible"), 2600 / VITE);
      }
    }
    // l'écran tremble, les vitres du garde-corps vibrent
    cam.secousse = v > VOL_TREMBLE ? (v - VOL_TREMBLE) / (1 - VOL_TREMBLE) * 3 : 0;
    joueur.tremble = v > VOL_MAJ ? 0.1 : joueur.tremble;
    const reste = Math.max(0, Math.ceil(DUREE_JEU - mj.t));
    ui.chrono.textContent = `0:${num2(reste)}`;
    ui.chrono.classList.toggle("urgent", reste <= 5);
    if (mj.t >= DUREE_JEU) finJeu();
  }
  function finJeu() {
    mj.actif = false;
    SONS.saturation(0);
    mj.final = mj.v;
    cam.secousse = 0;
    sceneCamille();
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (etat.phase !== "libre" || dlg) return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (niv.cle === "etage" && etat.etape === "poste") disque("telephone", "Téléphone", TELEPHONE, sceneAppel);
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg || etat.occupe) return [];
    return collegues.filter((c) => c.etat === "poste" && c.niveau === niv.cle)
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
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

  // ---------------- particules : cœurs de Marc et Chrystelle ----------------
  function majParticules(dt) {
    if (emetteurCoeurs && temps >= (majParticules.coeur || 0)) {
      majParticules.coeur = temps + 0.35;
      const q = emetteurCoeurs;
      coeurs.push({ x: q.x + (Math.random() - 0.5) * 40, y: q.y - 34 - Math.random() * 24, t: 0,
        vie: 1.6 + Math.random() * 0.6, ph: Math.random() * 6, niveau: q.niveau });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 18 * dt; c.x += Math.sin(c.t * 4 + c.ph) * 10 * dt;
      if (c.t > c.vie) coeurs.splice(i, 1);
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
    if (pc.clic > 0) pc.clic = Math.max(0, pc.clic - dt * 3);
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    if (joueur.tremble > 0) joueur.tremble = Math.max(0, joueur.tremble - dt);
    if (etat.etape === "jeu") majJeu(dt);
    majFroid(dt);
    for (const c of collegues) if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    if (joueur.chemin && joueur.chemin.length) { suivre(joueur, dt, VITESSE); return; }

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
      verifierLieux();
    } else { joueur.bouge = false; joueur.anim = 0; }
  }
  // flaque de Lyra sur le seuil (niveau 3)
  function verifierLieux() {
    if (niv.cle === "rdc" && !etat.flaqueVue && distance(SEUIL[0], SEUIL[1]) < 40) {
      etat.flaqueVue = true;
      dire(joueur, T.flaque, 2.2);
    }
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "pc") dessinerPC();
    else if (etat.plan === "carte") dessinerCarte();
    else if (etat.plan === "souvenirs") dessinerSouvenirs();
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

  // ---------------- gros plan sur l'écran de Florent (px CSS) ----------------
  // curseur en fractions de la dalle ; revit = erreurs Revit ouvertes (pile) ; win = erreurs Windows ;
  // bleu = écran bleu (0-1) ; ferme = l'écran bleu se replie vers sa croix (0-1) ; choix = poutre sélectionnée
  const pc = { curseur: [0.62, 0.7], clic: 0, revit: 0, win: 0, bleu: 0, ferme: 0, choix: false, zone: null };
  const police = (poids, taille) => `${poids} ${taille}px "Inter Jeu", system-ui, sans-serif`;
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
    // moniteur : occupe la zone au-dessus du bandeau de dialogue (comme intro.js)
    const bas = Math.max(300, H - 360);
    const mx = 10, my = 46, mw = W - 20, mh = bas - my - 22;
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 16, mw - 4, 14);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 10, 4, 2);       // voyant
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 14);          // pied
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 12, 100, 6);
    const ex = mx + 12, ey = my + 12, ew = mw - 24, eh = mh - 40;
    pc.zone = { ex, ey, ew, eh };
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    dessinerRevit(ex, ey, ew, eh);
    for (let k = 0; k < pc.revit; k++) dessinerErreurRevit(k);
    for (let k = 0; k < pc.win; k++) dessinerErreurWin(k);
    if (pc.bleu > 0) dessinerEcranBleu(ex, ey, ew, eh);
    // curseur
    const px = ex + ew * pc.curseur[0], py = ey + eh * pc.curseur[1];
    ctx.drawImage(CURSEUR, Math.round(px), Math.round(py), 24, 34);
    if (pc.clic > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${pc.clic})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 14 * (1.2 - pc.clic), 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(30,30,40,${pc.clic * 0.6})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, py, 14 * (1.2 - pc.clic) + 2, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }

  // Revit : barre de titre, ruban, panneaux de gauche, vue 3D d'un bâtiment (dalles, poteaux, poutres)
  function dessinerRevit(ex, ey, ew, eh) {
    ctx.fillStyle = "#f0f1f3"; ctx.fillRect(ex, ey, ew, eh);
    // barre de titre
    ctx.fillStyle = "#23293a"; ctx.fillRect(ex, ey, ew, 15);
    ctx.fillStyle = "#1d6fd0"; ctx.fillRect(ex + 3, ey + 2, 11, 11);
    ctx.fillStyle = "#fff"; ctx.font = `700 9px "Pixelify Sans", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("R", ex + 8.5, ey + 8);
    ctx.font = police(500, 8); ctx.textAlign = "left"; ctx.fillStyle = "#d8dde8";
    ctx.fillText(T.revit_titre, ex + 18, ey + 8, ew - 60);
    ctx.fillStyle = "#c8ccd8"; ctx.textAlign = "right"; ctx.fillText("—  ▢  ✕", ex + ew - 4, ey + 8);
    // onglets du ruban
    let y = ey + 15;
    ctx.fillStyle = "#e1e4ea"; ctx.fillRect(ex, y, ew, 13);
    ctx.font = police(500, 7.5); ctx.textAlign = "left";
    let x = ex + 4;
    for (const o of T.revit_onglets) {
      const w = ctx.measureText(o).width + 8;
      if (x + w > ex + ew) break;
      if (o === "Structure") { ctx.fillStyle = "#fff"; ctx.fillRect(x, y + 1, w, 12); }
      ctx.fillStyle = o === "Structure" ? "#1d4f9a" : "#3a404c";
      ctx.fillText(o, x + 4, y + 7.5);
      x += w;
    }
    // icônes du ruban (poutre, poteau, mur, dalle, fondation, armature…)
    y += 13;
    ctx.fillStyle = "#fff"; ctx.fillRect(ex, y, ew, 26);
    ctx.fillStyle = "#c9cdd6"; ctx.fillRect(ex, y + 25, ew, 1);
    const ico = ["#7b8794", "#b06a3b", "#9aa3ad", "#5b8fd6", "#8a7c6a", "#c0392b", "#4a9a5a", "#d6a23a"];
    for (let i = 0, ix = ex + 6; ix + 14 < ex + ew; i++, ix += 20) {
      if (i % 4 === 3) { ctx.fillStyle = "#d8dbe2"; ctx.fillRect(ix - 3, y + 3, 1, 19); ix += 4; }
      ctx.fillStyle = ico[i % ico.length]; ctx.fillRect(ix, y + 4, 12, 10);
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(ix + 1, y + 5, 10, 3);
      ctx.fillStyle = "#b5bac4"; ctx.fillRect(ix - 1, y + 17, 14, 2);
    }
    y += 26;
    const bas = ey + eh - 12;
    // panneaux de gauche : Propriétés, Arborescence du projet
    const lp = Math.round(Math.min(110, ew * 0.3));
    ctx.fillStyle = "#f7f8fa"; ctx.fillRect(ex, y, lp, bas - y);
    ctx.fillStyle = "#c9cdd6"; ctx.fillRect(ex + lp, y, 1, bas - y);
    const panneau = (titre, y0, y1) => {
      ctx.fillStyle = "#dfe3ea"; ctx.fillRect(ex, y0, lp, 11);
      ctx.fillStyle = "#2c3340"; ctx.font = police(700, 7); ctx.textAlign = "left";
      ctx.fillText(titre, ex + 3, y0 + 6, lp - 6);
      for (let yy = y0 + 15, n = 0; yy + 6 < y1; yy += 9, n++) {
        ctx.fillStyle = "#b9bfca"; ctx.fillRect(ex + 4 + (n % 3 ? 6 : 0), yy, lp * (0.3 + (n * 37 % 30) / 100), 3);
        ctx.fillStyle = "#d3d7de"; ctx.fillRect(ex + lp * 0.6, yy, lp * 0.32, 3);
      }
    };
    const mil = Math.round(y + (bas - y) * 0.45);
    panneau("Propriétés", y, mil);
    panneau("Arborescence du projet", mil, bas);
    // vue 3D
    const vx = ex + lp + 1, vw = ew - lp - 1, vh = bas - y;
    const g = ctx.createLinearGradient(0, y, 0, bas);
    g.addColorStop(0, "#d9e2ec"); g.addColorStop(1, "#f6f7f9");
    ctx.fillStyle = g; ctx.fillRect(vx, y, vw, vh);
    dessinerMaquette(vx, y, vw, vh);
    // cube de navigation
    const cx = vx + vw - 22, cy = y + 16;
    ctx.fillStyle = "#e8eaee"; ctx.fillRect(cx - 9, cy - 5, 14, 12);
    ctx.fillStyle = "#cfd3da"; ctx.beginPath(); ctx.moveTo(cx + 5, cy - 5); ctx.lineTo(cx + 10, cy - 9); ctx.lineTo(cx + 10, cy + 3); ctx.lineTo(cx + 5, cy + 7); ctx.fill();
    ctx.fillStyle = "#f6f7f9"; ctx.beginPath(); ctx.moveTo(cx - 9, cy - 5); ctx.lineTo(cx - 4, cy - 9); ctx.lineTo(cx + 10, cy - 9); ctx.lineTo(cx + 5, cy - 5); ctx.fill();
    ctx.strokeStyle = "#8a909c"; ctx.lineWidth = 1; ctx.strokeRect(cx - 8.5, cy - 4.5, 13, 11);
    // barre d'état
    ctx.fillStyle = "#e1e4ea"; ctx.fillRect(ex, bas, ew, 12);
    ctx.fillStyle = "#4a505c"; ctx.font = police(500, 7); ctx.textAlign = "left";
    ctx.fillText(T.revit_etat, ex + 4, bas + 6.5, ew - 8);
  }
  // bâtiment de 3 niveaux en perspective isométrique
  function dessinerMaquette(vx, vy, vw, vh) {
    const L = 6, P = 4, HN = 1.5, N = 3;
    const s = Math.min(vw / ((L + P) * 0.87 + 1.5), vh / ((L + P) * 0.5 + N * HN + 1.8));
    const ox = vx + vw / 2 - (L - P) * 0.87 * s / 2, oy = vy + vh / 2 - ((L + P) * 0.5 - N * HN) * s / 2 + 4;
    const pt = (X, Y, Z) => [ox + (X - Y) * 0.87 * s, oy + (X + Y) * 0.5 * s - Z * s];
    const poly = (pts, rempl, trait) => {
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
      if (rempl) { ctx.fillStyle = rempl; ctx.fill(); }
      if (trait) { ctx.strokeStyle = trait; ctx.stroke(); }
    };
    ctx.lineWidth = 1;
    const ep = 0.22;                                  // épaisseur de dalle
    for (let n = 0; n <= N; n++) {
      const z = n * HN;
      // poteaux du niveau inférieur (arrière, puis avant)
      if (n > 0) {
        for (let X = 0; X <= L; X += 2) for (let Y = 0; Y <= P; Y += 2) {
          const a = pt(X, Y, z - HN), b = pt(X, Y, z - ep);
          ctx.fillStyle = "#9aa1ab"; ctx.fillRect(a[0] - 1.5, b[1], 3, a[1] - b[1]);
          ctx.fillStyle = "#c3c8cf"; ctx.fillRect(a[0] - 1.5, b[1], 1, a[1] - b[1]);
        }
      }
      // dalle : faces avant, puis dessus
      poly([pt(0, P, z - ep), pt(L, P, z - ep), pt(L, P, z), pt(0, P, z)], "#a9b0b9", "#5c6470");
      poly([pt(L, 0, z - ep), pt(L, P, z - ep), pt(L, P, z), pt(L, 0, z)], "#8f97a2", "#5c6470");
      poly([pt(0, 0, z), pt(L, 0, z), pt(L, P, z), pt(0, P, z)], n === N ? "#c9ced5" : "#d6dadf", "#5c6470");
      // poutre sélectionnée (en bleu) au 2e niveau
      if (pc.choix && n === 2) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#1e88e5";
        ctx.beginPath(); ctx.moveTo(...pt(2, P, z - ep / 2)); ctx.lineTo(...pt(4, P, z - ep / 2)); ctx.stroke();
        ctx.lineWidth = 1;
      }
    }
    // acrotère
    poly([pt(0, P, N * HN), pt(L, P, N * HN), pt(L, P, N * HN + 0.25), pt(0, P, N * HN + 0.25)], "#b7bdc5", "#5c6470");
    poly([pt(L, 0, N * HN), pt(L, P, N * HN), pt(L, P, N * HN + 0.25), pt(L, 0, N * HN + 0.25)], "#9ea6b0", "#5c6470");
    pc.cible = pt(3, P, 2 * HN - ep / 2);             // la poutre sur laquelle Florent clique
  }
  // fenêtre d'erreur Revit k (pile en cascade)
  function boiteRevit(k) {
    const { ex, ey, ew, eh } = pc.zone;
    const w = Math.min(ew - 20, 236), h = 84;
    const x = ex + Math.max(4, (ew - w) / 2 - 24 + k * 12), y = ey + eh * 0.18 + k * 16;
    return { x, y, w, h, ok: [x + w - 60, y + h - 15] };
  }
  function dessinerErreurRevit(k) {
    const b = boiteRevit(k);
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(b.x + 4, b.y + 4, b.w, b.h);
    ctx.fillStyle = "#fbfbfc"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = "#7d8696"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.fillStyle = "#e6e9ef"; ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, 14);
    ctx.fillStyle = "#2c3340"; ctx.font = police(600, 8); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(T.revit_fenetre, b.x + 6, b.y + 8, b.w - 30);
    ctx.textAlign = "right"; ctx.fillText("✕", b.x + b.w - 6, b.y + 8);
    // icône d'erreur
    ctx.fillStyle = "#d0312d"; ctx.beginPath(); ctx.arc(b.x + 18, b.y + 32, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `700 12px system-ui, sans-serif`; ctx.textAlign = "center";
    ctx.fillText("!", b.x + 18, b.y + 33);
    ctx.fillStyle = "#1f2430"; ctx.font = police(500, 9); ctx.textAlign = "left";
    couper(T.erreurs_revit[k], b.w - 44).slice(0, 2).forEach((l, i) => ctx.fillText(l, b.x + 34, b.y + 27 + i * 12));
    // boutons
    const bouton = (bx, texte, actif) => {
      ctx.fillStyle = actif ? "#e5f0fc" : "#f0f1f3"; ctx.fillRect(bx, b.y + b.h - 22, 48, 15);
      ctx.strokeStyle = actif ? "#2b79d6" : "#a0a7b3"; ctx.strokeRect(bx + 0.5, b.y + b.h - 21.5, 47, 14);
      ctx.fillStyle = "#1f2430"; ctx.font = police(500, 8); ctx.textAlign = "center";
      ctx.fillText(texte, bx + 24, b.y + b.h - 14);
    };
    bouton(b.x + b.w - 112, "Annuler", false);
    bouton(b.x + b.w - 60, "OK", true);
  }
  // erreurs Windows, éparpillées
  const POS_WIN = [[0.04, 0.1], [0.3, 0.52], [0.08, 0.66], [0.24, 0.3]];
  function dessinerErreurWin(k) {
    const { ex, ey, ew, eh } = pc.zone;
    const [titre, msg] = T.erreurs_windows[k];
    const w = Math.min(ew - 16, 214), h = 70;
    const x = ex + Math.min(ew - w - 4, ew * POS_WIN[k][0]), y = ey + Math.min(eh - h - 16, eh * POS_WIN[k][1]);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(x + 5, y + 5, w, h);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#5a6b80"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = "#1f2430"; ctx.font = police(500, 8); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(titre, x + 7, y + 9);
    ctx.fillStyle = "#e81123"; ctx.fillRect(x + w - 22, y + 1, 21, 15);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("✕", x + w - 11.5, y + 9);
    ctx.fillStyle = "#e81123"; ctx.beginPath(); ctx.arc(x + 18, y + 33, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 14.5, y + 29.5); ctx.lineTo(x + 21.5, y + 36.5); ctx.moveTo(x + 21.5, y + 29.5); ctx.lineTo(x + 14.5, y + 36.5); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = "#1f2430"; ctx.font = police(k === 3 ? 700 : 500, k === 3 ? 8 : 9); ctx.textAlign = "left";
    couper(msg, w - 42).slice(0, 2).forEach((l, i) => ctx.fillText(l, x + 33, y + 28 + i * 12, w - 40));
    ctx.fillStyle = "#e1e1e1"; ctx.fillRect(x + w - 52, y + h - 19, 44, 14);
    ctx.strokeStyle = "#0067c0"; ctx.strokeRect(x + w - 51.5, y + h - 18.5, 43, 13);
    ctx.fillStyle = "#1f2430"; ctx.font = police(500, 8); ctx.textAlign = "center";
    ctx.fillText("OK", x + w - 30, y + h - 11.5);
  }
  // écran bleu : en fait une fenêtre plein écran, avec une minuscule croix en haut à droite
  function croixBleu() { const { ex, ey, ew } = pc.zone; return [ex + ew - 6, ey + 5]; }
  function dessinerEcranBleu(ex, ey, ew, eh) {
    const s = 1 - pc.ferme;
    if (s <= 0.01) return;
    const w = ew * s, h = eh * s, x = ex + ew - w, y = ey;          // se replie vers la croix
    ctx.globalAlpha = Math.min(1, pc.bleu);
    ctx.fillStyle = "#0a64c8"; ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    const m = Math.round(ew * 0.1);
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.font = `300 ${Math.round(Math.min(64, ew * 0.22))}px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText(T.ecran_bleu[0], m, eh * 0.12);
    let yy = eh * 0.12 + Math.min(64, ew * 0.22) * 1.25;
    ctx.font = police(400, Math.max(10, Math.min(15, ew * 0.045)));
    for (const l of couper(T.ecran_bleu[1], ew - 2 * m)) { ctx.fillText(l, m, yy); yy += Math.min(15, ew * 0.045) * 1.35; }
    yy += 8;
    ctx.fillText(T.ecran_bleu[2], m, yy);
    yy += 26;
    // code QR (motif fixe)
    const q = Math.max(2, Math.round(ew * 0.012));
    ctx.fillStyle = "#fff"; ctx.fillRect(m, yy, 21 * q, 21 * q);
    ctx.fillStyle = "#0a64c8";
    for (let j = 0; j < 19; j++) for (let i = 0; i < 19; i++)
      if (((i * 7 + j * 13 + i * j) % 5 < 2) && !((i < 6 && j < 6) || (i > 12 && j < 6) || (i < 6 && j > 12))) ctx.fillRect(m + (i + 1) * q, yy + (j + 1) * q, q, q);
    for (const [a, b] of [[1, 1], [14, 1], [1, 14]]) {
      ctx.fillRect(m + a * q, yy + b * q, 6 * q, 6 * q);
      ctx.fillStyle = "#fff"; ctx.fillRect(m + (a + 1) * q, yy + (b + 1) * q, 4 * q, 4 * q);
      ctx.fillStyle = "#0a64c8"; ctx.fillRect(m + (a + 2) * q, yy + (b + 2) * q, 2 * q, 2 * q);
    }
    ctx.fillStyle = "#fff";
    ctx.font = police(400, Math.max(8, Math.min(11, ew * 0.032)));
    couper(T.ecran_bleu[3], ew - 3 * m - 21 * q).forEach((l, i) => ctx.fillText(l, m + 21 * q + 10, yy + 4 + i * 14));
    ctx.restore();
    // la croix (3 px, à peine plus claire que le fond)
    const [cx, cy] = [x + w - 6, y + 5];
    ctx.strokeStyle = "#3d8fe6"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 1.5, cy - 1.5); ctx.lineTo(cx + 1.5, cy + 1.5); ctx.moveTo(cx + 1.5, cy - 1.5); ctx.lineTo(cx - 1.5, cy + 1.5); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // déplace le curseur vers un point de l'écran (px CSS) et clique
  async function curseurVers(px, py, duree = 0.6, clic = true) {
    const { ex, ey, ew, eh } = pc.zone;
    await animer(pc, "curseur", [(px - ex) / ew, (py - ey) / eh], duree);
    if (clic) { await attendre(0.12); pc.clic = 1; SONS.clic(); await attendre(0.15); }
  }

  // ---------------- carte ----------------
  // caméra centrée sur sa cible (glissement doux), bornée à la carte ; secousse au-delà de 85 %
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const tx = borne(e.x - vueW / 2, d.largeur, vueW), ty = borne(e.y - 28 - vueH / 2, d.hauteur, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    const sx = cam.secousse ? (Math.random() - 0.5) * 2 * cam.secousse : 0;
    const sy = cam.secousse ? (Math.random() - 0.5) * 2 * cam.secousse : 0;
    cam.x = Math.round((cam.fx + sx) * echelle) / echelle;
    cam.y = Math.round((cam.fy + sy) * echelle) / echelle;
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    if (DEBUG) dessinerDebug();
    if (niv.cle === "rdc") {                          // flaque de Lyra (niveau 3), toujours sur le seuil
      ctx.fillStyle = "rgba(236, 214, 84, .78)";
      ctx.beginPath(); ctx.ellipse(SEUIL[0] + 2, SEUIL[1] + 4, 11, 4.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255, 246, 190, .7)";
      ctx.fillRect(SEUIL[0] - 3, SEUIL[1] + 2, 3, 1);
    }
    if (niv.cle === "etage") {
      // collègues du rez-de-chaussée vus d'en haut, dans le vide sur l'accueil (estompés)
      ctx.globalAlpha = 0.5;
      for (const c of collegues)
        if (c.niveau === "rdc" && c.x > VIDE.x0 + 10 && c.x < VIDE.x1 - 10 && c.y > VIDE.y + 60 && c.y < VIDE.y + 200) dessinerCollegue(c);
      ctx.globalAlpha = 1;
    }

    // entités triées par profondeur (pieds) ; après chacune, les calques d'objets devant elle
    const ents = [{ y: joueur.y, dessin: dessinerJoueur }];
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti") ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const [px, py, w, h] = e.dessin();
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    if (niv.cle === "etage") dessinerTelephone();    // posé sur le bureau (devant son calque)
    if (joueur.combine && niv.cle === "etage") {     // combiné à l'oreille
      const dx = joueur.dir === "gauche" ? -12 : 8;
      ctx.drawImage(COMBINE, Math.round(joueur.x) + dx, Math.round(joueur.y) - 50);
    }
    for (const c of coeurs) {
      if (c.niveau !== niv.cle) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.vie - c.t) / 0.5, c.t / 0.2));
      ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    }
    ctx.globalAlpha = 1;
    if (niv.cle === "etage") {
      dessinerFroid();
      // vitres du garde-corps qui vibrent (reflets qui clignotent)
      if (cam.secousse > 0) {
        ctx.fillStyle = "rgba(255,255,255,.85)";
        for (let i = 0; i < 6; i++) {
          const x = VIDE.x0 + 6 + Math.random() * (VIDE.x1 - VIDE.x0 - 20), y = VIDE.y + 4 + Math.random() * 10;
          ctx.fillRect(Math.round(x), Math.round(y), 1, 4);
          ctx.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 4);
        }
      }
    }
    majBulles();
    majBoutons();
  }
  function dessinerFroid() {
    const z = CADRE_GUILLAUME;
    for (const f of flocons) ctx.drawImage(FLOCONS[f.s], Math.round(f.x), Math.round(f.y));
    if (etat.froid <= 0) return;
    ctx.fillStyle = `rgba(250,252,255,${0.94 * etat.froid})`;
    ctx.beginPath();
    ctx.rect(cam.x - 4, cam.y - 4, vueW + 8, vueH + 8);
    ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
    ctx.fill("evenodd");
  }
  // téléphone sur le bureau de Florent (sans son combiné pendant l'appel)
  function dessinerTelephone() {
    const x = TELEPHONE.x - 5, y = TELEPHONE.y - 4;
    if (joueur.combine) ctx.drawImage(TELEPHONE_IM, 0, 3, 10, 5, x, y + 3, 10, 5);
    else ctx.drawImage(TELEPHONE_IM, x, y);
    return [x, y, 10, 8];
  }
  function dessinerJoueur() {
    const dx = joueur.tremble > 0 || joueur.grelotte ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y;
    const col = joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, { joueur: true });
    ctx.drawImage(planches[FLORENT], col * SPR_W, LIGNES[joueur.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerCollegue(c) {
    const x = Math.round(c.x) - PIED_X, y = Math.round(c.y) - PIED_Y;
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * c.alpha;
    const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y);
    ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    ctx.globalAlpha = a;
    return [x, y, SPR_W, SPR_H];
  }
  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "#0ff";
    ctx.strokeRect(TELEPHONE.x - TELEPHONE.portee, TELEPHONE.sol - TELEPHONE.portee, 2 * TELEPHONE.portee, 2 * TELEPHONE.portee);
  }

  // ---------------- souvenirs : défilé en fondu (sprites/souvenirs.py) ----------------
  const sv = { cur: -1, prec: -1, a: 1 };
  function dessinerSouvenirs() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#0b0a0c"; ctx.fillRect(0, 0, W, H);
    const photo = (i, alpha) => {
      if (i < 0 || alpha <= 0) return;
      const s = window.SOUVENIRS[i];
      const k = Math.max(1, Math.floor(Math.min(W * 0.88 / (s.w + 8), H * 0.66 / (s.h + 16))));
      const w = (s.w + 8) * k, h = (s.h + 16) * k;
      const x = Math.round((W - w) / 2), y = Math.round((H - h) / 2 - H * 0.03);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(x + 2 * k, y + 2 * k, w, h);
      ctx.fillStyle = "#ece6d6"; ctx.fillRect(x, y, w, h);                     // cadre façon Polaroid
      ctx.drawImage(imSouvenirs, s.x, s.y, s.w, s.h, x + 4 * k, y + 4 * k, s.w * k, s.h * k);
      ctx.globalAlpha = 1;
    };
    photo(sv.prec, 1);
    photo(sv.cur, sv.a);
    // vignettage (souvenir)
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.65)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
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
    plan("horloge");
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // gros plan : Revit, cinq erreurs, puis les erreurs Windows et l'écran bleu
  async function sceneEcran() {
    phase("cine");
    plan("pc");
    Object.assign(pc, { curseur: [0.78, 0.86], clic: 0, revit: 0, win: 0, bleu: 0, ferme: 0, choix: false });
    await fondre(0, 0.8);
    await quand(() => pc.zone && pc.cible);
    await attendre(0.5);
    await curseurVers(...pc.cible, 0.9);
    pc.choix = true;
    await attendre(0.4);
    for (let k = 1; k <= T.erreurs_revit.length; k++) { pc.revit = k; SONS.jouer("erreur_windows", { vitesse: 1 + 0.04 * k }); await attendre(0.35); }
    await attendre(0.6);
    await ouvrirDialogue(T.logiciel, null);
    // chaque erreur fermée laisse place à une erreur Windows ; la dernière, à l'écran bleu
    for (let k = T.erreurs_revit.length - 1; k >= 0; k--) {
      await curseurVers(...boiteRevit(k).ok, 0.35);
      pc.revit = k;
      if (k > 0) { pc.win = T.erreurs_revit.length - k; SONS.jouer("erreur_windows"); }
      else { pc.bleu = 1; SONS.jouer("bsod"); }
      await attendre(k > 0 ? 0.4 : 1.4);
    }
    await ouvrirDialogue(T.plantage, null);
    await fondre(1, 0.6);
    await debutTournee();
  }

  async function debutTournee() {
    plan("carte");
    entrer("etage", ...POSTE_FLORENT, "bas");
    cam.colle = true;
    etat.etape = "tournee";
    majCompteur(false);
    await fondre(0, 0.6);
    modifier();                           // scores de départ, qui remontent et disparaissent
    consigne(T.consigne_tournee, 4);
    phase("libre");
  }

  // retour au poste : appel de Sébastien
  async function sceneAppel() {
    if (etat.etape !== "poste") return;
    etat.etape = "appel";
    phase("cine");
    relacherManette();
    ui.compteur.classList.remove("visible");
    aller(joueur, POSTE_FLORENT);
    await quand(() => !joueur.chemin.length);
    joueur.dir = "bas";
    joueur.combine = true;
    ui.appel.querySelector("small").textContent = T.appel;
    ui.appel.querySelector("b").textContent = T.seb;
    const em = ui.appel.querySelector("em");
    em.textContent = T.tonalite;
    ui.appel.classList.remove("decroche");
    ui.appel.hidden = false;
    const sonnerie = SONS.jouer("sonnerie", { volume: 0.7 });
    await attendre(2.4);
    sonnerie.arreter(0.15);
    ui.appel.classList.add("decroche");
    em.textContent = "0:01";
    await attendre(0.8);
    ui.appel.hidden = true;
    await ouvrirDialogue(T.sebastien, SEB);
    await demarrerJeu();
  }

  // vue élargie sur l'étage : Florent en haut, le vide sur l'accueil en bas si la hauteur le permet
  const CIBLE_JEU = {
    get x() { return Math.max(320 - vueW / 2, POSTE_FLORENT[0] + 64 - vueW) + vueW / 2; },
    get y() {
      const tete = POSTE_FLORENT[1] - PIED_Y;
      let haut = tete - 0.32 * vueH;
      if (haut + vueH < VIDE.y + 195) haut = Math.min(VIDE.y + 195 - vueH, tete - 0.2 * vueH);
      return haut + 28 + vueH / 2;
    },
  };
  async function demarrerJeu() {
    etat.etape = "jeu";
    phase("cine");
    joueur.combine = true;
    joueur.dir = "bas";
    zoomer(true);
    cam.cible = CIBLE_JEU;
    cam.colle = cam.fx === undefined;     // glisse vers la vue élargie (sauf au départ de test)
    consigne(T.consigne_jeu);
    await attendre(2.4);
    consigne("");
    Object.assign(mj, { actif: true, t: 0, v: 0, phrase: -1, seb: 0, sebN: 0 });
    mj.rales.clear();
    ui.chrono.textContent = `0:${num2(DUREE_JEU)}`;
    ui.chrono.classList.add("visible");
    phase("jeu");
    ui.volume.style.setProperty("--plein", `${ui.volume.clientHeight}px`);
  }

  // Camille craque : elle vient cliquer sur la croix
  async function sceneCamille() {
    etat.etape = "camille";
    phase("cine");
    const gain = Math.round(GAIN_MAX * mj.final);
    ui.chrono.classList.remove("visible", "urgent");
    cacherBulles();
    const c = perso(CAMILLE);
    await attendre(0.5);
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    await dire(c, T.camille_leve, 1.8);
    c.etat = "marche";
    aller(c, libre(cartes.etage, ...PRES_FLORENT));
    await Promise.race([quand(() => !c.chemin.length), attendre(15)]);
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    await attendre(0.4);
    await fondre(1, 0.4);
    plan("pc");
    Object.assign(pc, { revit: 0, win: 0, bleu: 1, ferme: 0, clic: 0, curseur: [0.45, 0.6] });
    await fondre(0, 0.4);
    await attendre(0.6);
    await curseurVers(...croixBleu(), 1.1);
    await animer(pc, "ferme", 1, 0.35);
    pc.bleu = 0;
    SONS.jouer("windows95");
    await attendre(0.5);
    await ouvrirDialogue(T.camille, CAMILLE);
    await fondre(1, 0.4);
    plan("carte");
    zoomer(false);
    cam.cible = null;
    joueur.combine = false;
    joueur.dir = "bas";
    await fondre(0, 0.4);
    aller(c, [c.poste.x, c.poste.y]);
    dire(c, T.camille_repart, 3.4);
    modifier({ ca: gain, amb: gain });
    await attendre(1.8);
    await dire(joueur, T.au_boulot, 1.8);
    await attendre(0.4);
    await dire(joueur, T.pensee, 3.8, "pensee");
    await fondre(1, 1.2);
    cacherBulles();
    await sceneSouvenirs();
    await sceneFin();
  }

  // pensée nostalgique : défilé des souvenirs en fondu, « FLOB + SEB 4 LIFE » en dernier
  async function sceneSouvenirs() {
    plan("souvenirs");
    SONS.musique("theme_souvenirs", { fondu: 1.5, reprise: false });
    Object.assign(sv, { cur: 0, prec: -1, a: 1 });
    await fondre(0, 1.2);
    await attendre(2.4);
    const n = window.SOUVENIRS.length;
    for (let i = 1; i < n; i++) {
      Object.assign(sv, { prec: sv.cur, cur: i, a: 0 });
      await animer(sv, "a", 1, 0.9);
      sv.prec = -1;
      await attendre(i === n - 1 ? 4 : 2.4);
    }
    await fondre(1, 1.8);
  }

  async function sceneFin() {
    phase("fin");
    await attendre(0.6);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `${T.volume_final}${Math.round(mj.final * 100)} %<br>Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [FLORENT, ...Object.keys(POSTES).map(Number)];
    const [marches, ports, seb, ims, souv] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([FLORENT, CAMILLE].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      charger(`${SPRITES}ancien02_portraits.png`),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}souvenirs.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [FLORENT, CAMILLE].forEach((n, i) => { portraits[n] = ports[i]; });
    portraits[SEB] = seb;
    imSouvenirs = souv;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    initFlocons();
    [POSTE_FLORENT[0], POSTE_FLORENT[1]] = libre(cartes.etage, ...POSTE_FLORENT);
    emetteurCoeurs = COEURS_MC;
    niv = cartes.etage;
    window.__niveau = { etat, joueur, collegues, jauges, cam, mj, pc, sollicites, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, entrer, parlerA, modifier, voix, chemin, cartes, sceneAppel, perso,
      set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["erreur_windows", "bsod", "windows95", "sonnerie"]);
    if (DEPUIS !== "souvenirs") SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneEcran(); return; }
    // départs de test, plus loin dans le niveau
    if (DEPUIS === "libre") { await debutTournee(); return; }
    ecranNoir.v = 0;
    plan("carte");
    entrer("etage", ...POSTE_FLORENT, "bas");
    cam.colle = true;
    if (DEPUIS === "appel") {             // tous ont refusé : retourner au téléphone
      for (const n of Object.keys(POSTES)) sollicites.add(Number(n));
      etat.camille = 3;
      entrer("etage", 300, 760, "haut");
      etat.etape = "poste";
      phase("libre");
    } else if (DEPUIS === "jeu") {
      await demarrerJeu();
    } else if (DEPUIS === "camille") {    // fin du mini-jeu (?vol=0.8 : volume final)
      mj.final = Math.min(1, Math.max(0, parseFloat(params.get("vol")) || 0.8));
      joueur.combine = true;
      zoomer(true);
      cam.cible = CIBLE_JEU;
      await sceneCamille();
    } else if (DEPUIS === "souvenirs") {
      mj.final = 0.8;
      ecranNoir.v = 1;
      await sceneSouvenirs();
      await sceneFin();
    }
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
