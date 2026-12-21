/*
 * Niveau 11 (16h30) : Marc et Arnaud, « Imposer le Respect » (dernier niveau jouable). Scénario de Camille du
 * 2026-12-19 (trame, dialogues, bulles, règles et suggestions validés le 2026-12-19 dans le document de
 * conception du niveau).
 *
 * 1. Fondu sur l'horloge à 16h30 et titre.
 * 2. Bureau de Marc (RDC 13.2) : appel d'Arnaud paniqué (chantier de Saint-Aaron, les équipes se rebellent) ;
 *    Marc refuse (le Rosais), puis « fort, charismatique, beau » le convainc.
 * 3. Rez-de-chaussée libre : bulles de Marc en marchant (« Fort. », « Charismatique. », « Beau. »), des collègues
 *    du bas à 3 m, de la 2CV cabossée ; l'escalier est refusé. Porte d'entrée sans avoir vu Chrystelle :
 *    « Je n'ai même pas dit un mot à Chrystelle… » (réarmé à 2 m).
 * 4. Chrystelle (accueil) : dialogue, la carte vire au rose sauf un cœur qui bat autour d'eux, petits cœurs
 *    (comme au niveau 3), ambiance +2. Marc part par la porte d'entrée, Chrystelle le suit du regard.
 * 5. Carton « Chantier de Saint-Aaron, 16h50 » ; écran noir, onomatopées de bagarre, dialogue Marc et Arnaud.
 * 6. Affiche « Mortal Chantier : St Aaron » qui tourne en grossissant (comme au niveau 7), avant de voir le chantier.
 *    Arnaud remet le courant : la lumière revient sur 8 ouvriers qui les attendent.
 * 7. Bagarre, 100 s, plateau de Saint-Aaron (maps/saint_aaron_map.py), vue élargie : relais toutes les 20 s
 *    (Arnaud, Marc, Arnaud, Marc, Arnaud ; celui qu'on reprend clignote 1 s) ;
 *    frapper (Espace, bouton 👊), super pouvoir une fois par relais
 *    (C, bouton au-dessus) ; salves de 8 ouvriers ; 2 coups par ouvrier, un mis au tapis sur 3 reste couché ;
 *    +2 CA et +2 ambiance par ouvrier maté par le personnage joué, -1 et -1 par coup reçu. L'autre personnage
 *    se bat seul, sans marquer ni perdre de points. Marc : coup de gueule (3 ouvriers au travail) ; Arnaud :
 *    menaces (un coup à 4 ouvriers au plus ; Christina passe avec son fouet ; le néon du sous-sol s'éteint).
 *    Un ouvrier maté va à un poste de travail (2 au plus par poste) ; plateau plein, il part par l'escalier
 *    du noyau ou la trémie du sous-sol.
 * 8. Boss : l'intérimaire de chez CRD (taille du colosse), 40 coups, barre de vie, relais toutes les 10 s ;
 *    garde après chaque série de 5 coups, puis il frappe le sol (cercle de 2 m) ; assommé : CA +10, ambiance +10.
 * 9. Fin : lumière de fin de journée, dialogue, Marc et Arnaud repartent côte à côte ; bilan.
 *
 * Textes : textes_niveau11.js. Tests : ?depuis=libre|chrystelle|chantier|affiche|jeu|boss|fin, ?vite=4, ?debug=1,
 * ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU11;
  const AG = window.AGENTS;
  const F = window.FOUET;
  const OUV = window.OUVRIERS;
  const BOSS = window.BOSS_CRD;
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
  const PORTEE_PERSO = 80;
  const MARC = 6, ERIC = 7, ALEX_K = 8, CHRYSTELLE = 9, CHRISTINA = 10, ARNAUD = 15;

  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // bagarre : règles de Camille (100 s, relais 20 s puis 10 s au boss, salves de 8, 2 coups, 1 sur 3 couché,
  // +2/+2 par ouvrier, -1/-1 par coup reçu, 40 coups au boss) ; le reste proposé par Claude (doc validé)
  const R = {
    duree: 100, relais: 20, relaisBoss: 10, ordre: [ARNAUD, MARC],
    salve: 8, maxHostiles: 16, salveSiReste: 2, salveAuPlus: 20, salveStop: 5,
    coupsOuvrier: 2, koTous: 3,
    caOuvrier: 2, ambOuvrier: 2, caTouche: 1, ambTouche: 1, caBoss: 10, ambBoss: 10,
    cadence: 0.35, portee: 0.95 * M, angle: 55 * Math.PI / 180,        // coup de poing
    invuln: 1,                                                          // après un coup reçu
    vOuvrier: 1.25 * M, vTravail: 1.3 * M, parPoste: 2, distCombat: 0.72 * M, prepare: 0.42, porteeOuvrier: 0.85 * M,
    attente: [1.0, 1.7],                                                // entre deux attaques d'un ouvrier
    cadenceIA: 1.0, vIA: 1.35 * M,                                      // personnage non joué
    gueule: 3, menace: 4,                                               // super pouvoirs
    pvBoss: 40, vBoss: 1 * M, porteeBoss: 1.15 * M, prepareBoss: 0.8, attenteBoss: 1.0, serie: 5, garde: 2,
    saut: 1, rayonSaut: 2 * M, pouvoirBoss: 3, etourdi: 2, cadenceIABoss: 1.1,
  };

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png)
  const CV_RDC = [387, 1652];                                         // 2CV cabossée garée (niveau 8)
  const GARAGE_VIDE = [384, 1648];
  const PORTE = [196, 1902], DEHORS = [196, 2075];                    // porte d'entrée (RDC), côté intérieur
  const POSTES = {
    [ALEX_K]: [[120, 520], "bas"], [ERIC]: [[320, 520], "haut"], [MARC]: [[124, 842], "haut"],
    [CHRYSTELLE]: [[487, 1302], "haut"], [CHRISTINA]: [[490, 1140], "bas"],
  };
  const RAYON_RDC = 3 * M, RAYON_CHRYSTELLE = 1.5 * M;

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
    echelle = zoomJeu ? Math.max(1, Math.min(normale, Math.ceil(ecran.width / 640))) : normale;   // vue élargie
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
  // « ! » au-dessus d'un ouvrier qui prépare son coup
  const EXCLAM = sprite([
    ".kkk.", "kRRRk", "kRwRk", "kRRRk", "kRRRk", ".kRk.", ".kRk.", "..k..", ".kkk.", ".kRk.", ".kkk.",
  ], { k: "#3a0a0a", R: "#ff4a3a", w: "#ffd0c8" });
  // éclat d'un coup qui porte, et du fouet de Christina
  const ECLAT = sprite([
    "w...w", ".wYw.", ".YWY.", ".wYw.", "w...w",
  ], { w: "rgba(255,255,255,.8)", Y: "#ffe27a", W: "#ffffff" });
  const IMPACT = sprite([
    "...Y...", ".Y.Y.Y.", "..YWY..", "YYWWWYY", "..YWY..", ".Y.Y.Y.", "...Y...",
  ], { Y: "#ffd34d", W: "#ffffff" });
  // étoiles qui tournent au-dessus des assommés
  const ETOILE = sprite([".Y.", "YWY", ".Y."], { Y: "#ffd34d", W: "#fff8d0" });
  const COEUR = sprite([
    ".rr.rr.", "rRwrRRr", "rRRRRRr", ".rRRRr.", "..rRr..", "...r...",
  ], { r: "#b8244e", R: "#ff6f9c", w: "#ffd6e4" });
  const TAILLE_COEUR = 1.5;                  // cœur rose autour de Marc et Chrystelle (comme au niveau 3)

  // silhouette blanche d'une image (éclair quand un coup porte)
  function blanchir(im) {
    const c = document.createElement("canvas");
    c.width = im.width; c.height = im.height;
    const g = c.getContext("2d");
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    return c;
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
    jeu: $("jeu"), jauges: $("jauges"), bulle: $("bulle"), bulles: $("bulles"), consigne: $("consigne"),
    chrono: $("chrono"), tour: $("tour"), vie: $("vie"), combo: $("combo"), aideJeu: $("aide-jeu"), aide: $("aide"),
    cri: $("cri"), relais: $("relais"), appel: $("appel"), joystick: $("joystick"), manette: $("manette"),
    pouvoir: $("pouvoir"), pouvoirIcone: $("pouvoir-icone"), frapper: $("frapper"),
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
  function crier(el, texte, duree, classe) {
    el.textContent = texte;
    el.className = "visible" + (classe ? " " + classe : "");
    const id = (el.idCri = (el.idCri || 0) + 1);
    return attendre(duree).then(() => { if (el.idCri === id) el.className = ""; });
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
  // pendant la bagarre, les points arrivent par paquets (un affichage toutes les 0,4 s au plus)
  const enAttente = { ca: 0, amb: 0, t: 0 };
  function ajouter(ca, amb) {
    enAttente.ca += ca; enAttente.amb += amb;
    if (!enAttente.t) enAttente.t = temps + 0.4;
  }
  function viderPoints() {
    if (enAttente.t && temps >= enAttente.t) {
      modifier({ ca: enAttente.ca, amb: enAttente.amb });
      enAttente.ca = enAttente.amb = enAttente.t = 0;
    }
  }
  function majJauges() {
    viderPoints();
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
    rdc: { cle: "rdc", d: NIV.rdc, src: "../maps/rdc_map.png", objets: "donnees/rdc_objets.png" },
    aaron: { cle: "aaron", d: NIV.saint_aaron, src: "../maps/saint_aaron_map.png", objets: "donnees/saint_aaron_objets.png" },
  };
  const PTS = NIV.saint_aaron.points;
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
    if (niv.cle !== "rdc") return false;
    for (const c of collegues)
      if (c !== ent && Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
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
    // "intro", "libre" (aller voir Chrystelle), "partir", "depart", "chantier", "jeu", "boss", "fin"
    etape: "intro",
    chrystelleVue: false, porteArmee: true, escalierArme: true, dejaVus: new Set(), deuxCvVue: false,
    marche: 0, prochaineMarche: 0,
  };
  const mkPerso = (num, niveau) => ({ num, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau,
    etat: "", chemin: [], alpha: 1, vitesse: VITESSE, angle: Math.PI / 2, geste: 0, cd: 0, invuln: 0, flash: 0,
    mates: 0, coupsRecus: 0, coupsDonnes: 0, ia: { cd: 0 } });
  const marc = mkPerso(MARC, "rdc"), arnaud = mkPerso(ARNAUD, "aaron");
  const heros = { [MARC]: marc, [ARNAUD]: arnaud };
  let joueur = marc;
  let collegues = [];
  const planches = {}, actions = {}, portraits = {}, blancs = {};
  let imZz = null, imAG = null, imGarage = null, imFouet = null, imAffiche = null;
  let imOuv = null, imOuvBlanc = null, imKo = null, imBoss = null, imBossBlanc = null, imBossKo = null;
  const coeurs = [];
  const rose = { v: 0 };
  let emettreCoeurs = false;

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const autre = (h) => (h === marc ? arnaud : marc);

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
    if (etat.phase === "jeu" && ["Space", "KeyE", "Enter", "KeyX"].includes(e.code)) {
      if (!e.repeat) frapper();
      e.preventDefault(); return;
    }
    if (etat.phase === "jeu" && e.code === "KeyC") {
      if (!e.repeat) pouvoir();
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
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, Rr = r.width / 2;
    let vx = (px - cx) / Rr, vy = (py - cy) / Rr;
    const m = Math.hypot(vx, vy);
    if (m > 1) { vx /= m; vy /= m; }
    joy.x = vx; joy.y = vy;
    ui.manette.style.transform = `translate(${vx * Rr}px, ${vy * Rr}px)`;
  }
  function relacherManette() { joy.id = null; joy.x = joy.y = 0; ui.manette.style.transform = ""; }

  function activerTactile() { corps.add("tactile-actif"); }
  if (params.get("tactile") === "1" || (matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0))
    activerTactile();

  const cam = { x: 0, y: 0, cible: null, colle: true, secousse: 0 };
  function surCommande(x, y) {
    if (!corps.contains("tactile-actif") || !corps.contains("controle")) return false;
    return [[ui.joystick, 24], [ui.pouvoir, 16], [ui.frapper, 16]].some(([el, m]) => {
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
  ui.frapper.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); frapper(); });
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); pouvoir(); });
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
  const enBagarre = () => etat.etape === "jeu" || etat.etape === "boss";
  function dire(qui, texte, duree, classe) {
    if (!qui.elBulle) {
      qui.elBulle = document.createElement("div");
      ui.bulles.appendChild(qui.elBulle);
    }
    qui.elBulle.className = "bulle-perso" + (classe ? " " + classe : "") + (enBagarre() ? " petite" : "");
    qui.elBulle.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    qui.finBulle = temps + d;
    parleurs.add(qui);
    return attendre(d);
  }
  // pendant la bagarre : 3 bulles au plus à la fois (sauf les importantes)
  function direPeut(qui, texte, duree, classe) {
    let n = 0;
    for (const p of parleurs) if (temps < p.finBulle) n++;
    if (n >= 3 && !(qui.finBulle > temps)) return;
    dire(qui, texte, duree, classe);
  }
  function majBulles() {
    const k = echelle / dpr;
    for (const q of parleurs) {
      const ex = (q.x - cam.x) * k, ey = (q.y - cam.y) * k;
      const vu = ex > -12 && ex < largeur + 12 && ey > 0 && ey < hauteur + 80;
      const present = q.etat !== "absent" && q.alpha !== 0;
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg && etat.plan === "carte";
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, ex));
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${Math.max(q.elBulle.offsetHeight + 16, (q.y - q.haut - (q.dy || 0) - cam.y) * k)}px`;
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
    const k = Math.max(1, Math.min(Math.round(2 * Math.max(kv, 1)), Math.floor((ui.jeu.clientWidth - 36) / 128)));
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
  const vers = (p, pt, v) => {
    const ch = cheminSouple(cartes[p.niveau], [p.x, p.y], pt);
    if (!ch) console.warn("Pas de chemin pour", p.num, [p.x, p.y], "->", pt);
    return parcourir(p, ch || [pt], v || VITESSE);
  };

  // ---------------- rez-de-chaussée : collègues ----------------
  function initCollegues() {
    collegues = [ALEX_K, ERIC, CHRYSTELLE, CHRISTINA].map((num) => {
      const [pos, dir] = POSTES[num];
      const [x, y] = libre(cartes.rdc, ...pos);
      return { num, niveau: "rdc", x, y, dir, haut: PIED_Y, poste: { x, y, dir }, chemin: [], anim: 0, bouge: false,
        etat: "poste", alpha: 1, vitesse: VITESSE };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  function parlerA(c) {
    if (c.num === CHRYSTELLE) {
      if (!etat.chrystelleVue) sceneChrystelle();
      else { c.dir = versDir(joueur.x - c.x, joueur.y - c.y); dire(c, T.chrystelle_apres, 2); }
      return;
    }
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    dire(c, T.touche[c.num], 2.2);
    setTimeout(() => { if (c.etat === "poste") c.dir = c.poste.dir; }, 2600);
  }
  // bulles automatiques au rez-de-chaussée (collègues à 3 m, 2CV, escalier, porte, marche de Marc)
  function verifierRdc() {
    if (niv.cle !== "rdc" || dlg || etat.phase !== "libre") return;
    for (const c of collegues) {
      if (!T.rdc[c.num] || etat.dejaVus.has(c.num) || distance(c.x, c.y) > RAYON_RDC) continue;
      etat.dejaVus.add(c.num);
      c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
      dire(c, T.rdc[c.num], 2.6);
      setTimeout(() => { if (c.etat === "poste") c.dir = c.poste.dir; }, 3000);
    }
    const ch = perso(CHRYSTELLE);
    if (!etat.chrystelleVue && distance(ch.x, ch.y) < RAYON_CHRYSTELLE) { sceneChrystelle(); return; }
    if (!etat.deuxCvVue && distance(CV_RDC[0] + 50, CV_RDC[1] + 130) < 2.2 * M) {
      etat.deuxCvVue = true;
      dire(marc, T.deux_cv, 2);
    }
    const e = niv.d.escalier;
    const de = Math.hypot(joueur.x - e.x, joueur.y - e.y);
    if (de > e.r * 1.6) etat.escalierArme = true;
    if (etat.escalierArme && de < e.r * 1.05) { etat.escalierArme = false; dire(marc, T.escalier, 2); }
    const dp = distance(...PORTE);
    if (dp > 2 * M) etat.porteArmee = true;
    if (dp < 34 && etat.porteArmee) {
      etat.porteArmee = false;
      if (!etat.chrystelleVue) dire(marc, T.porte_sans_chrystelle, 2.6);
      else sceneDepart();
    }
    // « Fort. » « Charismatique. » « Beau. » en marchant
    if (etat.marche < T.marche.length && joueur.bouge && temps >= etat.prochaineMarche && !(marc.finBulle > temps)) {
      dire(marc, T.marche[etat.marche++], 1.6);
      etat.prochaineMarche = temps + 6;
    }
  }

  // ---------------- actions (personnages qu'on touche) ----------------
  function personnes() {
    if (etat.phase !== "libre" || dlg || niv.cle !== "rdc") return [];
    return collegues.filter((c) => c.etat === "poste").map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
  }
  function cibleSous(clientX, clientY) {
    const [wx, wy] = versCarte(clientX, clientY);
    return personnes().find((o) => Math.abs(wx - o[7].x) <= 14 && wy >= o[7].y - 60 && wy <= o[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    const sur = etat.phase === "libre" && etat.plan === "carte" && cibleSous(e.clientX, e.clientY);
    ecran.style.cursor = !surCommande(e.clientX, e.clientY) && sur ? "pointer" : "";
  });
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > PORTEE_PERSO) { info("Trop loin"); return; }
    joueur.dir = versDir(x - joueur.x, sol - joueur.y);
    effet();
  }
  function agirProche() {
    let mieux = null;
    for (const a of personnes()) if (!mieux || distance(a[2], a[4]) < distance(mieux[2], mieux[4])) mieux = a;
    if (mieux) agir(mieux);
  }

  // ---------------- cœurs (scène rose avec Chrystelle) ----------------
  function majCoeurs(dt) {
    if (emettreCoeurs && temps >= (majCoeurs.prochain || 0)) {
      majCoeurs.prochain = temps + 0.22;
      const qui = Math.random() < 0.5 ? marc : perso(CHRYSTELLE);
      coeurs.push({ x: qui.x + (Math.random() - 0.5) * 26, y: qui.y - 30 - Math.random() * 26, t: 0,
        vie: 1.6 + Math.random() * 0.6, ph: Math.random() * 6 });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 18 * dt; c.x += Math.sin(c.t * 4 + c.ph) * 10 * dt;
      if (c.t > c.vie) coeurs.splice(i, 1);
    }
  }

  // =====================================================================================
  // ---------------- bagarre ----------------
  // =====================================================================================
  const bag = {
    actif: false, t0: 0, relais: -1, salves: 0, derniereSalve: 0, aSpawn: [], pouvoirDispo: true, menace: 0,
    matesCoup: 0, combo: 0, finCombo: 0, meilleurCombo: 0, assommes: 0, coupsRecus: 0, neon: 1, neonEteint: 0,
    prochainEncouragement: 0, finRelais: 0,
  };
  let ouvriers = [];
  let boss = null;
  const etincelles = [], ondes = [];
  let christina = null;                // passage de Christina (menace 2)
  let idOuv = 0;
  const HOSTILES = new Set(["arrive", "attend", "approche", "combat", "prepare", "coup", "recul"]);
  const hostiles = () => ouvriers.filter((o) => HOSTILES.has(o.etat));

  function mkOuvrier(type, x, y, dir) {
    return { id: ++idOuv, type, x, y, dir, anim: 0, bouge: false, haut: 60, niveau: "aaron", etat: "attend", coups: 0,
      cible: arnaud, t: 0, cd: entre([0.4, 1.4]), flash: 0, chemin: [], vitesse: R.vOuvrier, angleSlot: Math.random() * 7,
      phase: Math.random() * 2 };
  }
  // 8 ouvriers qui attendent Marc et Arnaud quand la lumière revient, en arc de cercle autour d'eux
  function placerAccueil() {
    const cx = (marc.x + arnaud.x) / 2, cy = (marc.y + arnaud.y) / 2;
    for (let i = 0; i < R.salve; i++) {
      const a = -Math.PI / 2 + (i - (R.salve - 1) / 2) * 0.42 + (i % 2 ? Math.PI : 0);
      const [x, y] = libre(niv, Math.round(cx + Math.cos(a) * 2.6 * M), Math.round(cy + Math.sin(a) * 2.2 * M));
      const o = mkOuvrier(i % 3, x, y, versDir(cx - x, cy - y));
      o.cible = i % 3 === 2 ? marc : arnaud;
      ouvriers.push(o);
    }
    bag.salves = 1;
  }
  // une salve : 8 ouvriers qui sortent du noyau et montent du sous-sol, un toutes les 0,3 s
  function lancerSalve() {
    bag.salves++;
    bag.derniereSalve = temps;
    for (let i = 0; i < R.salve; i++) bag.aSpawn.push({ t: temps + i * 0.3, porte: PTS.arrivees[i % 2] });
    crier(ui.relais, `${T.salve} ${bag.salves}`, 1, "boss");
  }
  function majSpawns() {
    for (let i = bag.aSpawn.length - 1; i >= 0; i--) {
      const s = bag.aSpawn[i];
      if (temps < s.t) continue;
      bag.aSpawn.splice(i, 1);
      const p = s.porte;
      const o = mkOuvrier(Math.floor(Math.random() * 3), p.x, p.y, p.dir);
      o.etat = "arrive";
      o.cible = Math.random() < 2 / 3 ? joueur : autre(joueur);
      const entree = p.dir === "bas" ? [p.x + (Math.random() - 0.5) * 50, p.y + 60] : [p.x + 60, p.y + (Math.random() - 0.5) * 50];
      o.chemin = [libre(niv, Math.round(entree[0]), Math.round(entree[1]))];
      ouvriers.push(o);
      if (Math.random() < 0.5) direPeut(o, hasard(T.ouvrier_arrive), 1.6);
    }
  }
  // point d'approche autour de la cible (chaque ouvrier a sa place en cercle, pour ne pas s'empiler)
  function pointApproche(o) {
    const h = o.cible;
    const a = o.angleSlot + temps * 0.15;
    return [h.x + Math.cos(a) * R.distCombat * 0.85, h.y + Math.sin(a) * R.distCombat * 0.6];
  }
  function allerVers(e, x, y, v, dt) {
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy);
    if (d < 2) { e.bouge = false; e.anim = 0; return true; }
    const pas = Math.min(d, v * dt);
    deplacer(e, dx / d * pas, dy / d * pas);
    e.dir = versDir(dx, dy);
    e.bouge = true;
    e.anim += dt * (v / VITESSE) * 7.5;
    return false;
  }
  function majOuvriers(dt) {
    if (ouvriers.some((o) => o.etat === "parti")) ouvriers = ouvriers.filter((o) => o.etat !== "parti");
    for (const o of ouvriers) {
      o.t -= dt;
      o.cd -= dt;
      switch (o.etat) {
        case "arrive":
          if (suivre(o, dt, R.vOuvrier)) o.etat = "approche";
          break;
        case "attend":
          o.bouge = false;
          o.dir = versDir(o.cible.x - o.x, o.cible.y - o.y);
          break;
        case "approche": {
          const [px, py] = pointApproche(o);
          allerVers(o, px, py, R.vOuvrier, dt);
          if (dist(o, o.cible) <= R.distCombat) o.etat = "combat";
          break;
        }
        case "combat":
          o.bouge = false; o.anim = 0;
          o.dir = versDir(o.cible.x - o.x, o.cible.y - o.y);
          if (dist(o, o.cible) > R.distCombat * 1.35) { o.etat = "approche"; break; }
          if (o.cd <= 0) { o.etat = "prepare"; o.t = R.prepare; }
          break;
        case "prepare":
          o.dir = versDir(o.cible.x - o.x, o.cible.y - o.y);
          if (o.t <= 0) {
            o.etat = "coup"; o.t = 0.22;
            if (dist(o, o.cible) <= R.porteeOuvrier) toucherHeros(o.cible, o);
          }
          break;
        case "coup":
          if (o.t <= 0) {
            o.etat = "recul"; o.t = 0.45; o.cd = entre(R.attente);
            o.cible = Math.random() < 2 / 3 ? joueur : autre(joueur);
          }
          break;
        case "recul": {
          const dx = o.x - o.cible.x, dy = o.y - o.cible.y, d = Math.hypot(dx, dy) || 1;
          if (o.pousse) { deplacer(o, o.pousse[0] * dt, o.pousse[1] * dt); o.pousse[0] *= 0.82; o.pousse[1] *= 0.82; }
          else deplacer(o, dx / d * 20 * dt, dy / d * 20 * dt);
          o.bouge = false;
          if (o.t <= 0) { o.pousse = null; o.etat = "approche"; }
          break;
        }
        case "va_travail":
          if (suivre(o, dt, R.vTravail)) { o.etat = "travail"; o.dir = o.poste.dir; }
          break;
        case "travail":
          o.bouge = false;
          break;
        case "va_partir":
          if (suivre(o, dt, R.vTravail)) o.etat = "parti";
          break;
        default:
          break;
      }
    }
    // les ouvriers en colère s'écartent un peu les uns des autres
    const h = hostiles();
    for (let i = 0; i < h.length; i++)
      for (let j = i + 1; j < h.length; j++) {
        const a = h[i], b = h[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < 20) {
          const k = (20 - d) / 2 / d;
          deplacer(a, -dx * k, -dy * k); deplacer(b, dx * k, dy * k);
        }
      }
  }
  // poste de travail libre le plus proche (plusieurs ouvriers par poste, décalés)
  function choisirPoste(o) {
    const occ = new Map();
    for (const p of ouvriers) if (p.poste) occ.set(p.poste.i, (occ.get(p.poste.i) || 0) + 1);
    let mieux = null, dm = Infinity;
    PTS.postes.forEach((p, i) => {
      if ((occ.get(i) || 0) >= R.parPoste) return;
      const d = Math.hypot(p.x - o.x, p.y - o.y) + (occ.get(i) || 0) * 3 * M;
      if (d < dm) { dm = d; mieux = i; }
    });
    if (mieux === null) return null;   // plateau plein : il part travailler ailleurs
    const p = PTS.postes[mieux], n = occ.get(mieux) || 0;
    const [x, y] = libre(niv, p.x + (n % 2 ? 12 : -12) * Math.ceil(n / 2), p.y + (n % 3) * 4);
    return { i: mieux, x, y, dir: p.dir };
  }
  function auTravail(o) {
    o.poste = choisirPoste(o);
    if (!o.poste) {   // vers la sortie la plus proche (escalier du noyau ou trémie du sous-sol), puis disparaît
      const a = PTS.arrivees.reduce((m, q) => (Math.hypot(q.x - o.x, q.y - o.y) < Math.hypot(m.x - o.x, m.y - o.y) ? q : m));
      const ch = cheminSouple(niv, libre(niv, Math.round(o.x), Math.round(o.y)), [a.x, a.y]);
      o.chemin = ch || [[a.x, a.y]];
      o.etat = "va_partir";
      return;
    }
    const ch = cheminSouple(niv, libre(niv, Math.round(o.x), Math.round(o.y)), [o.poste.x, o.poste.y]);
    o.chemin = ch || [[o.poste.x, o.poste.y]];
    o.etat = "va_travail";
  }
  // ouvrier maté (cause : "coup", "pouvoir") par le héros h ; points si h est le personnage joué
  function mater(o, h, cause) {
    if (cause === "coup" && ++bag.matesCoup % R.koTous === 0) {
      o.etat = "ko"; o.bouge = false; o.chemin = [];
      bag.assommes++;
    } else {
      auTravail(o);
      if (Math.random() < 0.6) direPeut(o, hasard(T.ouvrier_mate), 1.8);
    }
    if (h === joueur && bag.actif) {
      ajouter(R.caOuvrier, R.ambOuvrier);
      h.mates++;
    }
  }
  // un coup porte sur un ouvrier (k : nombre de coups)
  function frapperOuvrier(o, h, k = 1, cause = "coup") {
    o.coups += k;
    o.flash = temps + 0.12;
    const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (o.coups >= R.coupsOuvrier) { mater(o, h, cause); return; }
    o.etat = "recul"; o.t = 0.35; o.pousse = [dx / d * 140, dy / d * 140];
    o.cd = Math.max(o.cd, 0.6);
    if (Math.random() < 0.4) direPeut(o, hasard(T.ouvrier_aie), 0.9);
  }
  // un ouvrier (ou le boss) touche un héros
  function toucherHeros(h, par, fort) {
    if (temps < h.invuln) return;
    h.invuln = temps + R.invuln;
    SONS.morceau("aie", { volume: h === joueur ? 1 : 0.7 });
    h.flash = temps + 0.12;
    const dx = h.x - par.x, dy = h.y - par.y, d = Math.hypot(dx, dy) || 1;
    h.pousse = [dx / d * (fort ? 260 : 150), dy / d * (fort ? 260 : 150)];
    etincelles.push({ x: (h.x + par.x) / 2, y: (h.y + par.y) / 2 - 30, t: temps });
    if (h === joueur && (bag.actif || boss)) {
      ajouter(-R.caTouche, -R.ambTouche);
      h.coupsRecus++;
      bag.coupsRecus++;
      if (Math.random() < 0.45) direPeut(h, hasard(T.touche_heros[h.num]), 1.2, "heros");
    } else if (Math.random() < 0.2) direPeut(h, hasard(T.touche_heros[h.num]), 1.2, "heros");
    if (h === joueur) { bag.combo = 0; cam.secousse = temps + 0.15; }
  }

  // bruit d'un coup de poing qui porte ; « Hadouken ! » une fois sur dix
  function sonCoup() {
    SONS.jouer("coup", { vitesse: 0.92 + Math.random() * 0.16 });
    if (Math.random() < 0.1) SONS.jouer("hadouken");
  }
  // ---------------- coups de poing ----------------
  const ANGLE_DIR = { droite: 0, bas: Math.PI / 2, gauche: Math.PI, haut: -Math.PI / 2 };
  function frapper() {
    if (etat.phase !== "jeu" || dlg || joueur.cd > 0 || !(bag.actif || (boss && boss.etat !== "ko"))) return;
    coupDe(joueur);
  }
  function coupDe(h) {
    h.geste = temps;
    h.cd = h === joueur ? R.cadence : R.cadenceIA;
    h.coupsDonnes++;
    const a = h.angle;
    // le boss
    if (boss && boss.etat !== "ko" && boss.etat !== "entree") {
      const dx = boss.x - h.x, dy = (boss.y - 10) - h.y, d = Math.hypot(dx, dy);
      if (d < 1.25 * M && (d < 0.5 * M || Math.abs(angleEcart(Math.atan2(dy, dx), a)) <= R.angle + 0.2)) {
        h.dir = versDir(dx, dy);
        sonCoup();
        toucherBoss(h, 1);
        return;
      }
    }
    // l'ouvrier en colère le plus proche dans le cône
    let cible = null, dm = Infinity;
    for (const o of hostiles()) {
      if (o.etat === "arrive") continue;
      const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy);
      if (d > R.portee) continue;
      if (d > 14 && Math.abs(angleEcart(Math.atan2(dy, dx), a)) > R.angle) continue;
      if (d < dm) { dm = d; cible = o; }
    }
    if (!cible) return;
    etincelles.push({ x: (h.x + cible.x) / 2, y: (h.y + cible.y) / 2 - 32, t: temps });
    sonCoup();
    frapperOuvrier(cible, h, 1);
    if (h === joueur) {
      bag.combo = temps < bag.finCombo ? bag.combo + 1 : 1;
      bag.finCombo = temps + 1.5;
      bag.meilleurCombo = Math.max(bag.meilleurCombo, bag.combo);
      if (bag.combo >= 2) {
        ui.combo.textContent = `${T.combo} x${bag.combo}`;
        ui.combo.classList.remove("visible"); void ui.combo.offsetWidth; ui.combo.classList.add("visible");
      }
      if (Math.random() < 0.25) direPeut(h, hasard(T.frappe[h.num]), 1.3, "heros");
    }
  }

  // ---------------- super pouvoirs (une fois par relais) ----------------
  function pouvoir() {
    if (etat.phase !== "jeu" || dlg || !bag.pouvoirDispo || !(bag.actif || (boss && boss.etat !== "ko" && boss.etat !== "entree"))) return;
    bag.pouvoirDispo = false;
    majBoutonPouvoir();
    const h = joueur;
    h.geste = temps;
    cam.secousse = temps + 0.6;
    ondes.push({ x: h.x, y: h.y - 20, t: temps, coul: h === marc ? "255,150,110" : "120,190,255" });
    const proches = (n) => hostiles().filter((o) => o.etat !== "arrive")
      .sort((a, b) => dist(a, h) - dist(b, h)).slice(0, n);
    if (h === marc) {
      crier(ui.cri, T.gueule, 1.4);
      if (boss && boss.etat !== "ko") { toucherBoss(h, R.pouvoirBoss, true); return; }
      const l = proches(R.gueule);
      l.forEach((o) => { o.flash = temps + 0.15; mater(o, h, "pouvoir"); });
      if (l[0]) dire(l[0], hasard(T.gueule_reponse), 1.6);
    } else {
      const m = T.menaces[bag.menace % 3], num = bag.menace % 3;
      bag.menace++;
      crier(ui.cri, m.cri, 2);
      if (num === 1) passageChristina();
      if (num === 2 && bag.neon) { bag.neon = 0; bag.neonEteint = temps; }
      if (boss && boss.etat !== "ko") { toucherBoss(h, R.pouvoirBoss, true); dire(boss, m.reponse, 1.6); return; }
      const l = proches(R.menace);
      l.forEach((o) => frapperOuvrier(o, h, 1, "pouvoir"));
      if (l[0]) dire(l[0], m.reponse, 1.6);
    }
  }
  function majBoutonPouvoir() {
    ui.pouvoir.classList.toggle("recharge", !bag.pouvoirDispo);
    ui.pouvoirIcone.textContent = joueur === marc ? "📢" : "☝️";
    ui.pouvoir.setAttribute("aria-label", joueur === marc ? "Coup de gueule" : "Menaces");
  }
  // menace 2 : Christina passe au bord de l'écran, fait claquer son fouet et repart
  async function passageChristina() {
    const y = Math.round(Math.min(Math.max(joueur.y, cam.y + 80), cam.y + vueH - 30));
    const x0 = cam.x - 30;
    christina = { num: CHRISTINA, x: x0, y, dir: "droite", anim: 0, bouge: true, haut: PIED_Y, niveau: "aaron",
      claque: 0, alpha: 1 };
    await animer(christina, "x", cam.x + 46, 0.5);
    christina.bouge = false;
    await attendre(0.25);
    christina.claque = temps;
    attendre(0.12).then(() => SONS.jouer("fouet"));
    cam.secousse = temps + 0.2;
    await attendre(0.9);
    christina.dir = "gauche"; christina.bouge = true;
    await animer(christina, "x", cam.x - 40, 0.5);
    christina = null;
  }

  // ---------------- personnage non joué : il se bat seul ----------------
  function majIA(h, dt) {
    if (h.pousse) { deplacer(h, h.pousse[0] * dt, h.pousse[1] * dt); h.pousse[0] *= 0.8; h.pousse[1] *= 0.8;
      if (Math.abs(h.pousse[0]) + Math.abs(h.pousse[1]) < 5) h.pousse = null; }
    let cible = null;
    if (boss && boss.etat !== "ko") cible = boss.etat === "entree" ? null : boss;
    else {
      let dm = Infinity;
      for (const o of hostiles()) {
        if (o.etat === "arrive") continue;
        const d = dist(o, h) - (o.cible === h ? 40 : 0);
        if (d < dm) { dm = d; cible = o; }
      }
    }
    if (!cible) {                                   // rien à frapper : il se tient à côté du joueur
      const tx = joueur.x + (h.x < joueur.x ? -1.2 : 1.2) * M, ty = joueur.y;
      if (Math.hypot(tx - h.x, ty - h.y) > 24) allerVers(h, tx, ty, R.vIA, dt);
      else { h.bouge = false; h.anim = 0; }
      return;
    }
    const portee = cible === boss ? 0.9 * M : 0.6 * M;
    let tx = cible.x, ty = cible.y;
    if (cible === boss) {                           // de l'autre côté du boss que le joueur
      const s = joueur.x < boss.x ? 1 : -1;
      tx = boss.x + s * 0.8 * M; ty = boss.y;
    }
    const d = dist(cible, h);
    if (d > portee) allerVers(h, tx, ty, R.vIA, dt);
    else {
      h.bouge = false; h.anim = 0;
      h.dir = versDir(cible.x - h.x, cible.y - h.y);
      h.angle = Math.atan2(cible.y - h.y, cible.x - h.x);
      if (h.cd <= 0) coupDe(h);
    }
  }

  // ---------------- le boss : intérimaire CRD ----------------
  function mkBoss() {
    const p = PTS.noyau;
    return { x: p.x, y: p.y, dir: "bas", anim: 0, bouge: false, haut: 118, niveau: "aaron", etat: "entree", pv: R.pvBoss,
      t: 0, cd: 1, serie: 0, flash: 0, dy: 0, miVie: false, prochaineBulle: 0, bloqueBulle: 0, cible: null };
  }
  function toucherBoss(h, k, pouvoir_) {
    if (!boss || boss.etat === "ko" || boss.etat === "entree") return;
    etincelles.push({ x: boss.x + (h.x - boss.x) * 0.4, y: boss.y - 60, t: temps });
    if (boss.etat === "garde" && !pouvoir_) {
      if (temps > boss.bloqueBulle) { boss.bloqueBulle = temps + 1.2; direPeut(boss, T.bloque, 0.8); }
      return;
    }
    boss.pv = Math.max(0, boss.pv - k);
    boss.flash = temps + 0.12;
    ui.vie.classList.add("touche");
    setTimeout(() => ui.vie.classList.remove("touche"), 120);
    majVie();
    if (h === joueur) {
      bag.combo = temps < bag.finCombo ? bag.combo + 1 : 1;
      bag.finCombo = temps + 1.5;
      bag.meilleurCombo = Math.max(bag.meilleurCombo, bag.combo);
    }
    if (pouvoir_) { boss.etat = "etourdi"; boss.t = R.etourdi; boss.dy = 0; }
    else if (++boss.serie >= R.serie && boss.etat !== "etourdi") { boss.serie = 0; boss.etat = "garde"; boss.t = R.garde; boss.dir = "bas"; }
    if (!boss.miVie && boss.pv <= R.pvBoss / 2) { boss.miVie = true; dire(boss, T.boss_mi_vie, 2); }
    if (!boss.finish && boss.pv > 0 && boss.pv <= 3) { boss.finish = true; SONS.jouer("finish_him"); }
    if (boss.pv <= 0) bossKo();
  }
  function majVie() {
    ui.vie.style.setProperty("--pv", `${100 * boss.pv / R.pvBoss}%`);
  }
  function majBoss(dt) {
    const b = boss;
    if (!b || b.etat === "ko") return;
    b.t -= dt; b.cd -= dt;
    const c = joueur;
    switch (b.etat) {
      case "entree":
        if (suivre(b, dt, R.vBoss)) { b.etat = "marche"; b.bouge = false; }
        break;
      case "marche": {
        const d = dist(b, c);
        if (d > R.porteeBoss) allerVers(b, c.x, c.y, R.vBoss, dt);
        else {
          b.bouge = false; b.anim = 0;
          b.dir = versDir(c.x - b.x, c.y - b.y);
          if (b.cd <= 0) { b.etat = "prepare"; b.t = R.prepareBoss; b.cible = c; }
        }
        break;
      }
      case "prepare":
        b.dir = versDir(b.cible.x - b.x, b.cible.y - b.y);
        if (b.t <= 0) {
          b.etat = "coup"; b.t = 0.3;
          for (const h of [marc, arnaud]) {
            const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy);
            if (d <= R.porteeBoss * 1.2 && Math.abs(angleEcart(Math.atan2(dy, dx), ANGLE_DIR[b.dir])) < 1.2) toucherHeros(h, b, true);
          }
        }
        break;
      case "coup":
        if (b.t <= 0) { b.etat = "marche"; b.cd = R.attenteBoss; }
        break;
      case "garde":
        b.bouge = false; b.dir = "bas";
        if (b.t <= 0) { b.etat = "saut"; b.t = R.saut; b.sx = b.x; b.sy = b.y; }
        break;
      case "saut": {
        const k = 1 - b.t / R.saut;
        b.dy = Math.sin(Math.min(1, k) * Math.PI) * 46;
        if (b.t <= 0) {
          b.dy = 0;
          cam.secousse = temps + 0.5;
          ondes.push({ x: b.x, y: b.y, t: temps, coul: "255,90,60", r: R.rayonSaut, sol: true });
          for (const h of [marc, arnaud]) if (dist(h, b) <= R.rayonSaut) toucherHeros(h, b, true);
          b.etat = "marche"; b.cd = R.attenteBoss;
        }
        break;
      }
      case "etourdi":
        b.bouge = false;
        if (b.t <= 0) { b.etat = "marche"; b.cd = 0.6; }
        break;
      default:
        break;
    }
    if (temps >= b.prochaineBulle && b.etat !== "entree") {
      b.prochaineBulle = temps + entre([5, 8]);
      direPeut(b, hasard(T.boss), 1.8);
    }
  }
  // encouragements des ouvriers au travail pendant le boss
  function majEncouragements() {
    if (temps < bag.prochainEncouragement) return;
    bag.prochainEncouragement = temps + entre([3, 4.5]);
    const l = ouvriers.filter((o) => o.etat === "travail");
    if (!l.length) return;
    let t = hasard(T.encouragements);
    if (t.includes("Marc") && joueur !== marc) t = "Vas-y Arnaud !";
    else if (t.includes("Arnaud") && joueur !== arnaud) t = "Vas-y Marc !";
    direPeut(hasard(l), t, 1.6);
  }

  // ---------------- relais ----------------
  function changerHeros(h, annonce = true) {
    joueur = h;
    h.reprise = temps + 1;   // il clignote 1 s pour qu'on le repère
    cam.cible = null;
    bag.pouvoirDispo = true;
    majBoutonPouvoir();
    h.ia.cd = 0;
    relacherManette();
    ui.tour.className = "visible " + (h === marc ? "marc" : "arnaud");
    ui.tour.querySelector(".nom").textContent = `${T.tour} : ${PRENOM(h.num)}`;
    if (annonce) crier(ui.relais, T.relais[h.num], 1.1, h === marc ? "marc" : "");
  }
  function majRelais() {
    const debut = boss ? boss.t0 : bag.t0, pas = boss ? R.relaisBoss : R.relais;
    const t = temps - debut, i = Math.floor(t / pas);
    if (i !== bag.relais) {
      bag.relais = i;
      const premier = boss ? (bag.premierBoss === ARNAUD ? 0 : 1) : 0;
      changerHeros(heros[R.ordre[(i + premier) % 2]], true);
    }
    ui.tour.querySelector(".jauge-tour b").style.width = `${100 * (1 - (t - i * pas) / pas)}%`;
  }

  // ---------------- boucle de la bagarre ----------------
  function majBagarre(dt) {
    if (!(bag.actif || boss)) return;
    if (bag.actif) {
      const reste = Math.max(0, R.duree - (temps - bag.t0));
      const s = Math.ceil(reste);
      ui.chrono.textContent = `${Math.floor(s / 60)}:${num2(s % 60)}`;
      ui.chrono.classList.toggle("urgent", reste <= 10);
      majSpawns();
      const nH = hostiles().length + bag.aSpawn.length;
      if (reste > R.salveStop && (nH <= R.salveSiReste || temps - bag.derniereSalve >= R.salveAuPlus) && nH + R.salve <= R.maxHostiles)
        lancerSalve();
      if (reste <= 0) { debutBoss(); return; }
    }
    if (etat.phase === "jeu") majRelais();
    for (const h of [marc, arnaud]) { h.cd -= dt; }
    majIA(autre(joueur), dt);
    majOuvriers(dt);
    majBoss(dt);
    if (boss) majEncouragements();
    if (temps > bag.finCombo && ui.combo.classList.contains("visible")) ui.combo.classList.remove("visible");
  }

  // =====================================================================================
  // ---------------- boucle ----------------
  // =====================================================================================
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majCoeurs(dt);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    for (const c of collegues) if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);
    for (const h of [marc, arnaud]) if (h !== joueur || !(etat.phase === "libre" || etat.phase === "jeu")) {
      if (h.chemin.length) suivre(h, dt, h.vitesse || VITESSE);
      else if (!enBagarre() || etat.phase !== "jeu") { h.bouge = false; h.anim = 0; }
    }
    if ((etat.phase === "libre" || etat.phase === "jeu")) {
      const j = joueur;
      if (j.pousse) { deplacer(j, j.pousse[0] * dt, j.pousse[1] * dt); j.pousse[0] *= 0.8; j.pousse[1] *= 0.8;
        if (Math.abs(j.pousse[0]) + Math.abs(j.pousse[1]) < 5) j.pousse = null; }
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      j.bouge = m > 0;
      if (j.bouge) {
        j.angle = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) * (Math.PI / 4);
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = j.dir === "gauche" || j.dir === "droite";
        if (horiz || (!vert && actuelleH)) j.dir = vx < 0 ? "gauche" : "droite";
        else j.dir = vy < 0 ? "haut" : "bas";
        deplacer(j, vx * VITESSE * dt, vy * VITESSE * dt);
        j.anim += dt * 7.5 * Math.min(1, m + 0.25);
      } else j.anim = 0;
      if (etat.phase === "libre") verifierRdc();
    }
    majBagarre(dt);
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
    else if (etat.plan === "noir") dessinerNoir();
    else if (etat.plan === "carton") dessinerCarton();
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
  // carton (« Chantier de Saint-Aaron, 16h50 »)
  const carton = { texte: "" };
  function dessinerCarton() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(22 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#f4ecd6";
    ctx.fillText(carton.texte, W / 2, H * 0.45);
  }
  // écran noir de l'arrivée : onomatopées de bagarre qui clignotent dans le noir
  const ono = { liste: [], prochain: 0 };
  function dessinerNoir() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (!ono.actif) return;
    if (temps >= ono.prochain) {
      ono.prochain = temps + entre([0.35, 0.8]);
      ono.liste.push({ t: hasard(T.onomatopees), x: W * (0.15 + Math.random() * 0.7), y: H * (0.1 + Math.random() * 0.45),
        t0: temps, a: (Math.random() - 0.5) * 0.5, s: 0.8 + Math.random() * 0.7, c: hasard(["#ffd34d", "#ff7a5e", "#f4ecd6"]) });
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = ono.liste.length - 1; i >= 0; i--) {
      const o = ono.liste[i], k = (temps - o.t0) / 0.7;
      if (k > 1) { ono.liste.splice(i, 1); continue; }
      ctx.save();
      ctx.font = `700 ${Math.round(26 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      if (o.w === undefined) {   // garder le mot entier à l'écran
        o.w = ctx.measureText(o.t).width * o.s * 1.1;
        o.s = Math.min(o.s, (W * 0.9) / (o.w / o.s));
        o.w = Math.min(o.w, W * 0.9);
        o.x = Math.max(o.w / 2 + W * 0.04, Math.min(W - o.w / 2 - W * 0.04, o.x));
      }
      ctx.globalAlpha = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
      ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.scale(o.s * (0.8 + 0.3 * k), o.s * (0.8 + 0.3 * k));
      ctx.font = `700 ${Math.round(26 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.lineWidth = 4 * dpr; ctx.strokeStyle = "#3a0a0a"; ctx.strokeText(o.t, 0, 0);
      ctx.fillStyle = o.c; ctx.fillText(o.t, 0, 0);
      ctx.restore();
    }
  }
  // l'affiche : apparaît petite au centre, tourne sur elle-même en grossissant jusqu'au plein écran (niveau 7)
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

  // caméra centrée sur sa cible (glissement doux), bornée à la carte ; secousse
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const ex = e.cx !== undefined ? e.cx : e.x, ey = e.cy !== undefined ? e.cy : e.y;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const tx = borne(ex - vueW / 2, d.largeur, vueW), ty = borne(ey - 28 - vueH / 2, d.hauteur, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    const sec = temps < cam.secousse ? 2.5 : 0;
    cam.x = Math.round((cam.fx + (Math.random() - 0.5) * sec) * echelle) / echelle;
    cam.y = Math.round((cam.fy + (Math.random() - 0.5) * sec) * echelle) / echelle;
  }
  function dessinerAG(nom, x, y) {
    const [sx, sy, w, h] = AG.rects[nom];
    ctx.drawImage(imAG, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
  }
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
  // calque rose (70 %) sauf un cœur qui bat autour de Marc et Chrystelle (niveau 3)
  function dessinerRose() {
    const m = perso(CHRYSTELLE);
    const cx = (marc.x + m.x) / 2, cy = (marc.y + m.y) / 2 - 30;
    const s = TAILLE_COEUR * (Math.max(36, Math.hypot(marc.x - m.x, marc.y - m.y) / 2 + 34) / 16) * (1 + 0.06 * Math.sin(temps * 2 * Math.PI * 1.1));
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
  // néon rose « SOUS-SOL » au-dessus de l'escalier du sous-sol (il s'éteint à la 3e menace d'Arnaud)
  function dessinerNeon() {
    const p = PTS.neon;
    const x = p.x - 22, y = p.y - 40;
    ctx.fillStyle = "#2a2a30"; ctx.fillRect(p.x - 1, y + 12, 2, 28);                  // poteau
    ctx.fillStyle = "#1c1c22"; ctx.fillRect(x - 2, y - 2, 48, 14);
    let allume = bag.neon;
    if (!allume && temps - bag.neonEteint < 0.8) allume = Math.floor(temps * 14) % 2;
    else if (allume) allume = Math.random() < 0.985 ? 1 : 0;                         // grésillement
    ctx.font = "700 9px \"Pixelify Sans\", system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (allume) {
      ctx.fillStyle = "rgba(255,80,190,.25)"; ctx.fillRect(x - 6, y - 6, 56, 22);
      ctx.fillStyle = "#ff7ad6";
    } else ctx.fillStyle = "#5a3a50";
    ctx.fillText("SOUS-SOL", p.x, y + 5);
  }
  // lumière de fin de journée : voile orangé et rayons par les baies
  const soir = { v: 0 }, noirceur = { v: 0 };
  function dessinerSoir() {
    if (soir.v <= 0) return;
    const d = niv.d;
    ctx.fillStyle = `rgba(255,140,50,${0.16 * soir.v})`;
    ctx.fillRect(0, 0, d.largeur, d.hauteur);
    for (const b of PTS.baies) {
      const o = b.cote === "ouest";
      const x0 = o ? 13 : d.largeur - 13, s = o ? 1 : -1;
      ctx.fillStyle = `rgba(255,170,70,${0.22 * soir.v})`;
      ctx.beginPath();
      ctx.moveTo(x0, b.t); ctx.lineTo(x0, b.b); ctx.lineTo(x0 + s * 260, b.b + 90); ctx.lineTo(x0 + s * 260, b.t + 90);
      ctx.closePath(); ctx.fill();
    }
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.drawImage(niv.im, 0, 0);
    const rdc = niv.cle === "rdc";
    if (rdc) {
      ctx.drawImage(imGarage, ...GARAGE_VIDE);
      {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
        ctx.fillStyle = "rgba(236, 214, 84, .78)";
        ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255, 246, 190, .7)";
        ctx.fillRect(193, 1930, 3, 1);
      }
      dessinerFlaque();
    } else {
      dessinerNeon();
      for (const o of ondes) if (o.sol) dessinerOnde(o);
      if (boss && boss.etat === "saut") {                         // zone de l'atterrissage
        const k = 1 - boss.t / R.saut;
        ctx.fillStyle = `rgba(255,40,30,${0.12 + 0.2 * k})`;
        ctx.strokeStyle = "rgba(255,60,40,.85)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(boss.sx, boss.sy, R.rayonSaut, R.rayonSaut * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke();
      }
    }
    if (DEBUG) dessinerDebug();

    const ents = [];
    if (rdc) {
      if (marc.niveau === "rdc" && marc.alpha > 0) ents.push({ y: marc.y, dessin: () => dessinerPerso(marc) });
      for (const c of collegues) ents.push({ y: c.y, dessin: () => dessinerPerso(c) });
      ents.push({ y: CV_RDC[1] + 240, dessin: () => { dessinerAG("deux_cv_cabossee", ...CV_RDC); return null; } });
    } else {
      for (const h of [marc, arnaud]) if (h.alpha > 0) ents.push({ y: h.y, dessin: () => dessinerPerso(h) });
      for (const o of ouvriers) ents.push({ y: o.etat === "ko" ? o.y - 8 : o.y, dessin: () => dessinerOuvrier(o) });
      if (boss) ents.push({ y: boss.y, dessin: () => dessinerBoss(boss) });
      if (christina) ents.push({ y: christina.y, dessin: () => dessinerChristina(christina) });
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
    if (!rdc) {
      for (const o of ondes) if (!o.sol) dessinerOnde(o);
      for (let i = ondes.length - 1; i >= 0; i--) if (temps - ondes[i].t > 0.6) ondes.splice(i, 1);
      for (let i = etincelles.length - 1; i >= 0; i--) {
        const e = etincelles[i];
        if (temps - e.t > 0.14) { etincelles.splice(i, 1); continue; }
        ctx.drawImage(IMPACT, Math.round(e.x) - 3, Math.round(e.y) - 3);
      }
      // « ! » des ouvriers qui préparent leur coup, étoiles des assommés
      for (const o of ouvriers) {
        const hx = Math.round(o.x), hy = Math.round(o.y - 62);
        if (o.etat === "prepare") ctx.drawImage(EXCLAM, hx - 2, hy - 12);
      }
      if (boss && boss.etat === "prepare") ctx.drawImage(EXCLAM, Math.round(boss.x) - 2, Math.round(boss.y - 124 - boss.dy));
      if (boss && boss.etat === "etourdi") etoiles(boss.x, boss.y - 120, 16);
      dessinerSoir();
      dessinerReperes();
    }
    if (rose.v > 0) dessinerRose();
    for (const c of coeurs) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.vie - c.t) / 0.5, c.t / 0.2));
      ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    }
    ctx.globalAlpha = 1;
    if (noirceur.v > 0) {                                           // chantier dans le noir (tableau coupé)
      ctx.fillStyle = `rgba(0,0,0,${noirceur.v})`;
      ctx.fillRect(cam.x - 2, cam.y - 2, vueW + 4, vueH + 4);
    }
    majBulles();
    if (enBagarre()) dessinerFleches();
  }
  // relais : cercles qui se resserrent sur le personnage repris pendant 1 s, pour le trouver d'un coup d'œil
  function dessinerReperes() {
    const h = joueur;
    if (!h || temps >= (h.reprise || 0)) return;
    const k = 1 - (h.reprise - temps);                               // 0 -> 1 pendant la seconde
    const cx = Math.round(h.x), cy = Math.round(h.y - 28);
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const u = k - i * 0.22;                                        // trois cercles décalés
      if (u < 0 || u > 1) continue;
      const r = 14 + (1 - u) * (1 - u) * 110;
      const a = Math.min(1, u * 4) * (u > 0.85 ? (1 - u) / 0.15 : 1);
      ctx.globalAlpha = a;
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,24,38,.7)";
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = h === marc ? "#7fd3ff" : "#ffd34d";
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  function dessinerOnde(o) {
    const k = (temps - o.t) / 0.6, r = (o.r || 2.2 * M) * Math.min(1, k * 1.2);
    ctx.strokeStyle = `rgba(${o.coul},${Math.max(0, 0.8 * (1 - k))})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, r, r * 0.62, 0, 0, 7); ctx.stroke();
  }
  function etoiles(x, y, r) {
    for (let i = 0; i < 3; i++) {
      const a = temps * 4 + i * 2.1;
      ctx.drawImage(ETOILE, Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r * 0.4) - 1);
    }
  }

  // personnage (marche, coup de poing) : collègues du bas, Marc et Arnaud
  function dessinerPerso(c) {
    const x = Math.round(c.x) - PIED_X, y = Math.round(c.y) - PIED_Y;
    const geste = c.geste && temps - c.geste < 0.22;
    const col = geste ? (temps - c.geste < 0.06 ? 0 : 1) : c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (!geste) SONS.pas(c, col, c.x, c.y, { joueur: c === joueur });
    const reprise = temps < (c.reprise || 0) && Math.floor((c.reprise - temps) * 8) % 2 === 1;
    const blanc = temps < (c.flash || 0) || reprise;
    const clignote = temps < (c.invuln || 0) && Math.floor(temps * 12) % 2 === 0;
    ctx.globalAlpha = (c.alpha ?? 1) * (clignote ? 0.45 : 1);
    const im = geste ? (blanc ? blancs["a" + c.num] : actions[c.num]) : (blanc ? blancs["p" + c.num] : planches[c.num]);
    ctx.drawImage(im, col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  // Christina (menace 2) : fouet enroulé à la main, puis claquement vers la droite
  function dessinerChristina(c) {
    const r = dessinerPerso(c);
    const col = c.bouge ? CYCLE[Math.floor(temps * 7.5) % 4] : 0;
    c.anim = temps * 7.5;
    const main = F.mains[c.dir][col];
    const hx = r[0] + main[0], hy = r[1] + main[1];
    const k = temps - c.claque;
    if (c.claque && k < 0.4) {
      const s = c.dir === "droite" ? 1 : -1, ext = Math.min(1, k / 0.15);
      ctx.fillStyle = F.couleurs.meche;
      for (let i = 0; i <= 60 * ext; i++) ctx.fillRect(Math.round(hx + s * i), Math.round(hy - i * 0.35 + Math.sin(i / 6) * 3 * (1 - ext)), 1, 1);
      if (k > 0.12 && k < 0.26) ctx.drawImage(ECLAT, Math.round(hx + s * 60) - 2, Math.round(hy - 23));
    } else {
      const [sx, sy, w, h] = F.rects.enroule, [px, py] = F.prise.enroule;
      ctx.drawImage(imFouet, sx, sy, w, h, Math.round(hx - px), Math.round(hy - py), w, h);
    }
    return r;
  }
  function dessinerOuvrier(o) {
    const [fw, fh] = OUV.cadre, [ax, ay] = OUV.pied, bx = o.type * OUV.bloc[0];
    const blanc = temps < o.flash;
    if (o.etat === "ko") {
      const [kw, kh] = OUV.ko.cadre, [kx, ky] = OUV.ko.ancre;
      const x = Math.round(o.x) - kx, y = Math.round(o.y - 12) - ky;
      ctx.drawImage(imKo, o.type * kw, 0, kw, kh, x, y, kw, kh);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 4, y - 4, 16, 16);
      etoiles(o.x - 22, o.y - 24, 9);
      return [x, y, kw, kh];
    }
    let col;
    if (o.etat === "coup") col = 3;
    else if (o.etat === "travail") col = Math.floor((temps + o.phase) / 0.35) % 2 ? 4 : 0;
    else if (o.bouge) col = [1, 0, 2, 0][Math.floor(o.anim) % 4];
    else col = 0;
    const x = Math.round(o.x) - ax, y = Math.round(o.y) - ay;
    ctx.drawImage(blanc ? imOuvBlanc : imOuv, bx + col * fw, LIGNES[o.dir] * fh, fw, fh, x, y, fw, fh);
    return [x, y, fw, fh];
  }
  function dessinerBoss(b) {
    const [fw, fh] = BOSS.cadre, [ax, ay] = BOSS.pied;
    if (b.etat === "ko") {
      const [kw, kh] = BOSS.ko.cadre, [kx, ky] = BOSS.ko.ancre;
      const x = Math.round(b.x) - kx, y = Math.round(b.y - 24) - ky;
      ctx.drawImage(imBossKo, 0, 0, kw, kh, x, y, kw, kh);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 10, y + 10, 16, 16);
      etoiles(b.x - 40, b.y - 50, 14);
      return [x, y, kw, kh];
    }
    let col;
    if (b.etat === "coup") col = 3;
    else if (b.etat === "garde") col = 4;
    else if (b.bouge) col = [1, 0, 2, 0][Math.floor(b.anim) % 4];
    else col = 0;
    const x = Math.round(b.x) - ax, y = Math.round(b.y - b.dy) - ay;
    if (b.dy > 0) {                                               // ombre au sol pendant le saut
      ctx.fillStyle = "rgba(0,0,0,.3)";
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 26, 6, 0, 0, 7); ctx.fill();
    }
    const tremble = b.etat === "prepare" ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    ctx.drawImage(temps < b.flash ? imBossBlanc : imBoss, col * fw, LIGNES[b.dir] * fh, fw, fh, x + tremble, y, fw, fh);
    return [x, y, fw, fh];
  }
  // flèches au bord de l'écran vers les ouvriers en colère, le partenaire et le boss hors champ
  function dessinerFleches() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = ecran.width, H = ecran.height, mg = 18 * dpr, t = 9 * dpr;
    const cibles = hostiles().filter((o) => o.etat !== "arrive").map((o) => [o, "rgba(255, 120, 90, .9)"]);
    cibles.push([autre(joueur), "rgba(140, 210, 255, .95)"]);
    if (boss && boss.etat !== "ko") cibles.push([boss, "rgba(255, 70, 50, .95)"]);
    for (const [c, coul] of cibles) {
      const sx = (c.x - cam.x) * echelle, sy = (c.y - 30 - cam.y) * echelle;
      if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
      const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((W / 2 - mg) / Math.abs(dx || 1e-6), (H / 2 - mg) / Math.abs(dy || 1e-6));
      const px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(a);
      ctx.fillStyle = coul;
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
    if (enBagarre()) {
      ctx.strokeStyle = "rgba(255,255,0,.7)";
      const j = joueur;
      ctx.beginPath(); ctx.moveTo(j.x, j.y); ctx.arc(j.x, j.y, R.portee, j.angle - R.angle, j.angle + R.angle); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "rgba(0,200,255,.7)";
      for (const p of PTS.postes) ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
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
  function entrer(nom, h, x, y, dir) {
    niv = cartes[nom];
    Object.assign(h, { x, y, dir, niveau: nom });
  }
  const POSTE_MARC = () => POSTES[MARC][0];

  async function sceneTitre() {
    plan("horloge");
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // bureau de Marc : l'appel d'Arnaud
  async function sceneAppel() {
    entrer("rdc", marc, ...POSTE_MARC(), "haut");
    joueur = marc;
    cam.colle = true;
    plan("carte");
    phase("cine");
    await fondre(0, 1);
    modifier();
    await attendre(DUREE_JAUGES * 0.6);
    ui.appel.querySelector("small").textContent = T.appel;
    ui.appel.querySelector("b").textContent = PRENOM(ARNAUD);
    ui.appel.querySelector("em").textContent = T.sonnerie;
    ui.appel.classList.remove("decroche");
    ui.appel.hidden = false;
    // le portable de Marc : une sonnerie Nokia entière, puis il décroche
    SONS.jouer("nokia", { volume: 0.8 });
    await attendre(Math.max(1.8, SONS.duree("nokia") || 3));
    ui.appel.classList.add("decroche");
    ui.appel.querySelector("em").textContent = "";
    await ouvrirDialogue(T.appel_arnaud, ARNAUD);
    ui.appel.hidden = true;
    marc.dir = "bas";
    await dire(marc, T.apres_appel, 2.6);
    debutLibre();
  }
  function debutLibre() {
    etat.etape = "libre";
    etat.prochaineMarche = temps + 4;
    phase("libre");
    consigne(T.consigne, 5);
  }

  // Chrystelle : dialogue dans le rose, cœur qui bat, petits cœurs (niveau 3)
  async function sceneChrystelle() {
    if (etat.chrystelleVue || dlg || etat.phase !== "libre") return;
    etat.chrystelleVue = true;
    phase("cine");
    consigne("");
    const c = perso(CHRYSTELLE);
    marc.bouge = false; marc.anim = 0;
    marc.dir = versDir(c.x - marc.x, c.y - marc.y);
    c.dir = versDir(marc.x - c.x, marc.y - c.y);
    emettreCoeurs = true;
    SONS.musique("theme_coeur", { fondu: 0.9, reprise: false });
    animer(rose, "v", 1, 0.9);
    await ouvrirDialogue(T.chrystelle, CHRYSTELLE);
    modifier({ amb: 2 });
    emettreCoeurs = false;
    SONS.musique("theme_jeu", { fondu: 1.5 });
    await animer(rose, "v", 0, 1);
    c.dir = versDir(PORTE[0] - c.x, PORTE[1] - c.y);         // elle le suit du regard
    etat.etape = "partir";
    phase("libre");
    consigne(T.consigne_partir, 4);
  }

  // départ par la porte d'entrée
  async function sceneDepart() {
    etat.etape = "depart";
    phase("cine");
    consigne("");
    const c = perso(CHRYSTELLE);
    c.dir = versDir(PORTE[0] - c.x, PORTE[1] - c.y);
    marc.vitesse = VITESSE * 1.2;
    await parcourir(marc, [PORTE, DEHORS], VITESSE * 1.2);
    await fondre(1, 0.8);
    cacherBulles();
    await sceneChantier();
  }

  // Saint-Aaron : carton, écran noir et dialogue, la lumière revient
  async function sceneChantier() {
    etat.etape = "chantier";
    phase("cine");
    carton.texte = T.carton;
    plan("carton");
    await fondre(0, 0.6);
    await attendre(2.2);
    await fondre(1, 0.5);
    plan("noir");
    ono.actif = true;
    ecranNoir.v = 0;
    await attendre(1.2);
    // thème du combat dès le dialogue dans le noir, jusqu'à la fin du niveau
    SONS.musique("theme_combat", { reprise: false, fondu: 1.5 });
    await ouvrirDialogue(T.arrivee, ARNAUD);
    ono.actif = false;
    await sceneAffiche();   // l'affiche d'abord : le chantier n'apparaît qu'au retour de la lumière
  }
  function placerChantier() {
    niv = cartes.aaron;
    entrer("aaron", marc, PTS.marc.x, PTS.marc.y, "haut");
    entrer("aaron", arnaud, PTS.arnaud.x, PTS.arnaud.y, "haut");
    marc.alpha = arnaud.alpha = 1;
    joueur = arnaud;
    cam.cible = { cx: (marc.x + arnaud.x) / 2, cy: marc.y + 20 };
    zoomer(true);
    corps.add("bagarre");
  }
  async function sceneLumiere() {
    placerChantier();
    placerAccueil();
    plan("carte");
    noirceur.v = 1;
    ecranNoir.v = 0;
    await attendre(0.7);
    // Arnaud remet le tableau : la lumière grésille puis revient d'un coup
    for (const v of [0.5, 1, 0.3, 1, 0]) { noirceur.v = v; await attendre(0.12); }
    for (const o of ouvriers) o.dir = versDir(arnaud.x - o.x, arnaud.y - o.y);
    await attendre(0.4);
    for (const o of ouvriers.slice(0, 3)) direPeut(o, hasard(T.ouvrier_arrive), 2);
    await attendre(2.2);
    cacherBulles();
    await debutBagarre();
  }
  async function sceneAffiche() {
    plan("affiche");
    affiche.t0 = temps;
    ecranNoir.v = 0;
    await attendre(1.8 + 4.5);
    await fondre(1, 0.6);
    await sceneLumiere();
  }

  // ---------------- la bagarre ----------------
  async function debutBagarre() {
    etat.etape = "jeu";
    cam.cible = null;
    cam.colle = true;
    await fondre(0, 0.5);
    for (const o of ouvriers) if (o.etat === "attend") o.etat = "approche";
    Object.assign(bag, { actif: true, t0: temps, relais: -1, derniereSalve: temps });
    SONS.musique("theme_combat", { reprise: false });   // déjà lancé dans le noir (sauf départ direct)
    phase("jeu");
    ui.chrono.textContent = "1:40";
    ui.chrono.classList.add("visible");
    consigne(T.aide_jeu, 4);
  }

  // fin du compte à rebours : tous retournent travailler, le boss arrive
  async function debutBoss() {
    bag.actif = false;
    bag.aSpawn.length = 0;
    ui.chrono.classList.remove("visible", "urgent");
    phase("cine");
    relacherManette();
    for (const o of ouvriers) if (o.etat !== "va_travail" && o.etat !== "travail" && o.etat !== "va_partir") { o.etat = "fige"; auTravail(o); }
    for (const h of [marc, arnaud]) { h.bouge = false; h.anim = 0; h.pousse = null; }
    await attendre(1.2);
    cam.secousse = temps + 2;
    boss = mkBoss();
    boss.chemin = [[boss.x, boss.y + 60], [boss.x - 30, boss.y + 130]];
    cam.cible = boss;
    await attendre(1.4);
    crier(ui.relais, T.boss_carton, 2.2, "boss");
    await quand(() => boss.etat !== "entree");
    await dire(boss, T.boss_arrivee, 2.2);
    etat.etape = "boss";
    corps.add("boss");
    ui.vie.querySelector("span").textContent = T.boss_nom;
    majVie();
    ui.vie.classList.add("visible");
    cam.cible = null;
    boss.t0 = temps;
    bag.relais = -1;
    bag.premierBoss = joueur === arnaud ? MARC : ARNAUD;      // on continue d'alterner
    boss.prochaineBulle = temps + 4;
    phase("jeu");
  }
  async function bossKo() {
    boss.etat = "ko";
    SONS.jouer("boss_mort");
    boss.dy = 0;
    phase("cine");
    relacherManette();
    cam.secousse = temps + 0.6;
    ajouter(0, 0);
    modifier({ ca: R.caBoss, amb: R.ambBoss });
    bag.tempsBoss = temps - boss.t0;
    ui.tour.classList.remove("visible");
    await attendre(0.6);
    await dire(boss, T.boss_ko, 2.6);
    ui.vie.classList.remove("visible");
    corps.remove("boss");
    await sceneFin();
  }

  // fin : le chantier tourne, lumière de fin de journée, dialogue, ils repartent côte à côte
  async function sceneFin() {
    etat.etape = "fin";
    phase("cine");
    for (const o of ouvriers) if (o.etat !== "va_travail" && o.etat !== "travail" && o.etat !== "va_partir") auTravail(o);
    animer(soir, "v", 1, 2.5);
    const cx = 320, cy = 640;
    vers(marc, [cx - 26, cy], VITESSE);
    await vers(arnaud, [cx + 26, cy], VITESSE);
    await quand(() => !marc.chemin.length);
    marc.dir = "droite"; arnaud.dir = "gauche";
    cam.cible = { cx, cy: cy - 10 };
    await attendre(0.6);
    corps.remove("bagarre");
    await ouvrirDialogue(T.fin_dialogue, ARNAUD);
    vers(marc, [cx - 14, 1050], VITESSE * 0.9);
    vers(arnaud, [cx + 14, 1050], VITESSE * 0.9);
    cam.cible = marc;
    await attendre(2.6);
    await fondre(1, 1.6);
    await sceneBilan();
  }

  async function sceneBilan() {
    cacherBulles();
    consigne("");
    phase("fin");
    zoomer(false);
    const t = bag.tempsBoss ? `${Math.round(bag.tempsBoss)} s` : "—";
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Ouvriers matés : Marc ${marc.mates} · Arnaud ${arnaud.mates}<br>Assommés : ${bag.assommes}` +
      `<br>Coups reçus : ${bag.coupsRecus}<br>Meilleur combo : x${bag.meilleurCombo}<br>Boss assommé en ${t}<br>` +
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  // ---------------- démarrage ----------------
  async function demarrer() {
    redimensionner();
    const nums = [MARC, ERIC, ALEX_K, CHRYSTELLE, CHRISTINA, ARNAUD];
    const [marches, acts, ports, ims, zz, ag, garage, fouet, aff, ouv, ko, bo, bko] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([MARC, ARNAUD].map((n) => charger(`${SPRITES}collegue${num2(n)}_action.png`))),
      Promise.all([MARC, ARNAUD, CHRYSTELLE].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}effet_zz.png`),
      charger(`${SPRITES}agents_sprites.png`),
      charger("donnees/rdc_garage_vide.png"),
      charger(`${SPRITES}fouet_sprites.png`),
      charger(`${SPRITES}affiche_niveau11.png`),
      charger(`${SPRITES}ouvriers.png`),
      charger(`${SPRITES}ouvriers_ko.png`),
      charger(`${SPRITES}boss_crd.png`),
      charger(`${SPRITES}boss_crd_ko.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [MARC, ARNAUD].forEach((n, i) => {
      actions[n] = acts[i];
      blancs["p" + n] = blanchir(planches[n]);
      blancs["a" + n] = blanchir(acts[i]);
    });
    [MARC, ARNAUD, CHRYSTELLE].forEach((n, i) => { portraits[n] = ports[i]; });
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    imZz = zz; imAG = ag; imGarage = garage; imFouet = fouet; imAffiche = aff;
    imOuv = ouv; imOuvBlanc = blanchir(ouv); imKo = ko; imBoss = bo; imBossBlanc = blanchir(bo); imBossKo = bko;
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    niv = cartes.rdc;
    window.__niveau = { etat, bag, R, marc, arnaud, collegues, jauges, cam, get joueur() { return joueur; },
      get ouvriers() { return ouvriers; }, get boss() { return boss; }, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, frapper, pouvoir, coupDe, debutBoss, toucherBoss, mater, changerHeros,
      set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["nokia", "coup", "hadouken", "aie", "finish_him", "boss_mort"]);
    SONS.musique(["affiche", "jeu", "boss", "fin"].includes(DEPUIS) ? "theme_combat" : "theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneAppel(); return; }
    ecranNoir.v = 1;
    if (DEPUIS === "libre" || DEPUIS === "chrystelle") {
      if (DEPUIS === "chrystelle") entrer("rdc", marc, 470, 1400, "haut");
      else entrer("rdc", marc, ...POSTE_MARC(), "bas");
      plan("carte");
      cam.colle = true;
      debutLibre();
      await fondre(0, 0.4);
      return;
    }
    if (DEPUIS === "chantier") { await sceneChantier(); return; }
    if (DEPUIS === "affiche") { await sceneAffiche(); return; }
    placerChantier();
    if (DEPUIS === "jeu") { placerAccueil(); plan("carte"); await debutBagarre(); return; }
    if (DEPUIS === "boss" || DEPUIS === "fin") {
      plan("carte");
      etat.etape = "jeu";
      for (let i = 0; i < 12; i++) {
        const o = mkOuvrier(i % 3, 320, 600);
        ouvriers.push(o);
        if (i % 3 === 2) { o.etat = "ko"; Object.assign(o, { x: 150 + i * 30, y: 700 }); bag.assommes++; }
        else auTravail(o);
      }
      marc.mates = 7; arnaud.mates = 6;
      bag.t0 = temps;
      cam.cible = null;
      await fondre(0, 0.4);
      if (DEPUIS === "boss") { await debutBoss(); return; }
      boss = mkBoss();
      boss.t0 = temps; boss.y = 500; boss.etat = "marche";
      bag.tempsBoss = 38;
      boss.pv = 1;
      toucherBoss(arnaud, 1);
    }
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
