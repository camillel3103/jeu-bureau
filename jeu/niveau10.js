/*
 * Niveau 10 (15h30, niveau commun) : Adelson et Camille, « Les Bricoleurs du Dimanche ». Scénario de Camille du
 * 2026-12-19 (trame, textes, règles et suggestions validés le 2026-12-19 dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 15h30 et titre. Gros plan de l'écran de Camille : le calcul compliqué ne converge pas.
 * 2. Camille à son bureau (étage 12.2), dialogue seul ; premier tremblement : tout l'étage tremble 2 s, puis toutes
 *    les 8 s jusqu'à la fin de l'étaiement (bulle d'un collègue proche à chaque fois). Vignette « vue en coupe » de
 *    la charpente en haut à droite : elle fléchit un peu plus à chaque tremblement, le tas d'archives y monte.
 * 3. Milieu de l'étage (centre du pôle structure, entre 12.6 et 13.7) : la vignette s'ouvre en grand, dialogue.
 * 4. Logiciel de calcul (gros plan dessiné au canevas) : glisser 2 appuis, 6 charges (G, neige, vent sur les deux
 *    arbalétriers) et la section, puis Calculer. Calculer trop tôt : message d'erreur détaillé, CA -1 ; après
 *    2 erreurs, les cibles vides clignotent. Résultat : taux de travail 637 %, déformée exagérée.
 * 5. Guillaume (bureau 02 glacé : flocons, masque blanc autour quand Camille y entre) : la « nouvelle ressource » et le breuvage approprié.
 * 6. Salle de pause (RDC) : post-it sur la machine à café, Camille prend un café (il déteste ça) ; Adelson !
 * 7. Bureau d'Adelson (9.7) : il dort ; Camille pose le café ; GLOU GLOU GLOU, éclair vert, colosse 2 fois plus
 *    grand ; GRAAAAH ! ; dialogue. Fondu, on prend le colosse.
 * 8. On prend le colosse (6 m/s, empreinte 1,5 fois, vue élargie) : 5 allers-retours entre les rayonnages du garage
 *    (qui se vident) et le tas au milieu de l'étage (5 stades, collision). Chargé, il ralentit pendant les
 *    tremblements. Il bouscule les collègues sur son chemin (ambiance -1, une fois par collègue et par trajet) ;
 *    Florent le suit avec ses questions Revit. Super pouvoir « GRAAAH ! » (💪, C ou Espace) : les collègues à moins
 *    de 3 m s'écartent et se figent 2 s, recharge 8 s. Au 4e dépôt, Alexandre et la charge d'exploitation.
 * 9. 5e dépôt : la charpente tient, plus de tremblement ; Adelson se dégonfle, retourne dormir à son bureau ;
 *    Camille retourne à son poste. Bilan (erreurs du modèle, temps des allers-retours, collègues bousculés).
 *
 * Textes : textes_niveau10.js. Tests : ?depuis=libre|calcul|logiciel|guillaume|pause|cafe|reveil|archives|depot4|depot5|retour|fin,
 * ?vite=4, ?debug=1, ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU10;
  const AG = window.AGENTS;
  const AR = window.ARCHIVES;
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
  const COLOSSE = 103;                 // Adelson en colosse (portrait à part)

  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // tremblements de l'étage (règle de Camille : 2 s toutes les 8 s)
  const TREMBLE_PERIODE = 8, TREMBLE_DUREE = 2;
  const FLEXION_PAS = 0.08;            // la vignette fléchit un peu plus à chaque tremblement
  // colosse (règles de Camille : 2 fois plus grand, 4 fois plus rapide ; empreinte 1,5 fois proposée par Claude)
  const COL = { w: 96, h: 128, px: AR.colosse.pied[0], py: AR.colosse.pied[1], demiL: 10, haut: 9, vitesse: 4 * VITESSE };
  const ALLERS = 5;
  const GESTE_ARCHIVES = 0.6;          // s pour prendre ou jeter une brassée
  const SEUILS_TEMPS = [[65, 6], [80, 3]];   // 5 allers-retours en 65 s : CA +6 ; en 80 s : CA +3 (meilleur temps mesuré ~55 s)
  const CA_SAUVEE = 10, AMB_SAUVEE = 10;
  const POUVOIR_RAYON = 3 * M, POUVOIR_FIGE = 2, POUVOIR_RECHARGE = 8;
  const RAYON_PASSE = 3.5 * M;         // bulle d'un collègue quand le colosse passe (première fois)
  const SUIVI_FLORENT = 0.4;           // s entre deux recalculs du chemin de Florent

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const TAS = { x: 384, y: 768 };                                     // centre du pôle structure (entre 12.6 et 13.7)
  const ECRAN_CAMILLE = { x: 140, y: 694, sol: 736, portee: 64 };      // écran de Camille (bureau 01, 12.2)
  const MACHINE = { x: 508, y: 806, sol: 862, portee: 72 };            // machine à café (kitchenette, RDC)
  const POSTIT_MACHINE = [504, 811];
  const SALLE_PAUSE = { x0: 400, x1: 600, y0: 460, y1: 900 };
  const COIN_ADELSON = { x: 340, y: 562, sol: 570, portee: 64 };       // coin du bureau d'Adelson (9.7)
  const TASSE_POSEE = [340, 562];
  const RECUL_CAMILLE = [300, 600];
  const DEPART_COLOSSE = [400, 500];
  const CAMILLE_TAS = [468, 728];                                     // Camille encourage, à côté du tas
  const ALEXANDRE_TAS = [470, 808];
  const ATTENTE_FLORENT = [218, 1122];                                // en haut de l'escalier, en plein passage
  const CV_RDC = [387, 1652];                                         // 2CV cabossée (niveau 8), garée au garage
  const GARAGE_VIDE = [384, 1648];
  const ZONE_GUILLAUME = { x0: 56, y0: 462, x1: 236, y1: 630 };      // pieds dans le bureau 02 (étage 9.2), comme aux niveaux 1-2
  const CADRE_GUILLAUME = { x0: 42, y0: 411, x1: 246, y1: 636 };      // flocons en suspension ; seul cadre non blanchi par le froid
  const TASSE = { w: 12, h: 12, ax: 6, ay: 9, couleur: 2 };           // vignettes de donnees/tasses.png (blanche)
  const POSTES = {
    [ALEX_K]: ["rdc", [120, 520], "bas"], [ERIC]: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "haut"],
    [GUILLAUME]: ["etage", "9.2", "droite"], [FLORENT]: ["etage", "9.9", "bas"],
    [JEREMIE]: ["etage", [521, 668], "haut"], [HELENA]: ["etage", "13.9", "bas"],
    [ALEXANDRE]: ["etage", "15.9", "haut"], [JM]: ["etage", [416, 668], "haut"],   // Jean-Michel : poste provisoire 11.7
  };
  const POSTE_CAMILLE = { x: 96, y: 736, dir: "droite" };
  const POSTE_ADELSON = ["etage", "9.7", "bas"];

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
    // ~6 m de large, comme jeu.js ; vue élargie (~9 m) pendant les allers-retours du colosse
    echelle = etat.large ? Math.max(1, Math.round(ecran.width / 576)) : Math.max(2, Math.round(ecran.width / 384));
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
  const alea = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const mmss = (s) => `${Math.floor(s / 60)}:${num2(Math.floor(s % 60))}`;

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
  // post-it jaune collé sur la machine à café
  const POSTIT = sprite([
    "jjjjj",
    "jkkkj",
    "jjjjj",
    "jkkjj",
    "jjjjj",
  ], { j: "#ffe95c", k: "#8a7a30" });
  // gravats tombés de la charpente
  const GRAVAT = sprite([".gg.", "gGGg", "gGgg"], { g: "#8f8a80", G: "#c9c3b6" });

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
    // pas de bandes noires pendant les cinématiques de ce niveau (retouche du 2026-12-20)
  }
  function plan(nom) {
    etat.plan = nom;
    for (const c of [...corps]) if (c.startsWith("plan-")) corps.remove(c);
    corps.add("plan-" + nom);
  }
  let finConsigne = 0;
  function consigne(texte, duree) {
    ui.consigne.textContent = texte || "";
    ui.consigne.classList.toggle("visible", !!texte);
    finConsigne = texte && duree ? temps + duree : 0;
  }
  // texte au bas d'un gros plan (bulle sans personnage)
  function direEcran(texte, classe, duree) {
    ui.texteEcran.className = "bulle-perso visible" + (classe ? " " + classe : "");
    ui.texteEcran.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    const id = (direEcran.id = (direEcran.id || 0) + 1);
    return attendre(d).then(() => { if (direEcran.id === id) ui.texteEcran.className = "bulle-perso"; });
  }
  // GLOU GLOU GLOU, GRAAAAH ! (énorme, qui tremble)
  async function crier(texte, classe, duree) {
    ui.cri.textContent = texte;
    ui.cri.className = "visible " + classe;
    await attendre(duree);
    ui.cri.className = "";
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
  const RAYONNAGES = NIV.rdc.points.rayonnages;                        // [l, t, r, b, h] : face avant des rayonnages du garage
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
    if (ent.colosse) return bloqueCarte(niv, x, y, COL.demiL, COL.haut);   // il passe à travers les collègues (et les bouscule)
    if (bloqueCarte(niv, x, y)) return true;
    for (const c of collegues)
      if (c !== ent && c.niveau === niv.cle && c.etat === "poste" &&
        Math.abs(x - c.x) <= 2 * DEMI_L && Math.abs(y - c.y) <= HAUT) return true;
    if (ad.dodo && ad.niveau === niv.cle && Math.abs(x - ad.x) <= 2 * DEMI_L && Math.abs(y - ad.y) <= HAUT) return true;
    return false;
  }
  function libre(c, x, y, dl = DEMI_L, h = HAUT) {
    if (!bloqueCarte(c, x, y, dl, h)) return [x, y];
    for (let r = 4; r < 200; r += 4)
      for (let a = 0; a < 32; a++) {
        const px = Math.round(x + r * Math.cos(a * Math.PI / 16)), py = Math.round(y + r * Math.sin(a * Math.PI / 16));
        if (!bloqueCarte(c, px, py, dl, h)) return [px, py];
      }
    return [x, y];
  }
  function murer(c, z, v) {
    const d = c.d, k = d.case;
    for (let j = Math.floor(z.y0 / k); j <= Math.floor(z.y1 / k); j++)
      for (let i = Math.floor(z.x0 / k); i <= Math.floor(z.x1 / k); i++) c.grille[j * d.colonnes + i] = v;
  }
  // le tas d'archives bloque le passage : ellipse de son empreinte (un peu réduite) dans la grille de l'étage
  function murerTas(stade) {
    if (!stade) return;
    const c = cartes.etage, d = c.d, k = d.case, [rx, ry] = AR.rayons["tas_" + stade];
    for (let j = Math.floor((TAS.y - ry) / k); j <= Math.ceil((TAS.y + ry) / k); j++)
      for (let i = Math.floor((TAS.x - rx) / k); i <= Math.ceil((TAS.x + rx) / k); i++) {
        const dx = (i * k + k / 2 - TAS.x) / (rx - 3), dy = (j * k + k / 2 - TAS.y) / (ry - 3);
        if (dx * dx + dy * dy <= 1) c.grille[j * d.colonnes + i] = 1;
      }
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
    const max = ent.colosse ? 10 : 7;
    for (let off = 1; off <= max; off++)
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
    phase: "noir", plan: "noir", large: false,
    // "intro", "milieu", "calcul", "guillaume", "pause", "cafe" (Camille porte le café), "reveil", "archives",
    // "retour" (Camille retourne à son poste), "fin"
    etape: "intro",
    tremble: false, prochainTremblement: 0, finTremblement: 0, secoue: 0,
    pauseVue: false, dansBureauG: false, colosseBureauG: false, froid: 0, escalierVu: false, voitureVue: false,
    prises: 0, depots: 0, trajet: 0, chrono: 0, bousculades: 0, erreurs: 0, pouvoirPret: 0, eclair: 0,
  };
  // vignette « vue en coupe » : visible, ouverture en grand (0 à 1), flexion (0 à 1), stade du tas (0 à 5), diagonale flambée
  const coupe = { visible: false, grand: 0, flexion: 0, tas: 0, flambe: false };
  const mkPerso = (num, niveau) => ({ num, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, haut: PIED_Y, niveau,
    etat: "", chemin: [], alpha: 1, tient: null, vitesse: VITESSE });
  const ca = mkPerso(CAMILLE, "etage");
  // Adelson : endormi debout (dodo), puis colosse (morph de 0 à 1 pendant la transformation), puis de nouveau normal
  const ad = Object.assign(mkPerso(ADELSON, "etage"), { dodo: true, morph: 0, colosse: false, porte: false, geste: 0, haut: 58 });
  let joueur = ca;
  let collegues = [];
  const planches = {}, portraits = {};
  let imDodo = null, imZz = null, imAG = null, imGarage = null, imColosse = null, imPorte = null, imArchives = null, imTasses = null;
  const flocons = [], vapeurs = [], poussieres = [], gravats = [];
  const tassePosee = { visible: false };

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  const distance = (x, sol) => Math.hypot(joueur.x - x, joueur.y - sol);
  const tremblementActif = () => temps < etat.finTremblement;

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
    if (etat.plan === "logiciel") { clavierLogiciel(e); return; }
    if (etat.phase === "jeu" && ["KeyC", "Space"].includes(e.code) && !e.repeat) { graaah(); e.preventDefault(); return; }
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
    if (etat.plan === "logiciel") { logicielDown(e); return; }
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
    if (etat.plan === "logiciel") logicielMove(e);
  });
  addEventListener("pointerup", (e) => { if (e.pointerId === joy.id) relacherManette(); if (etat.plan === "logiciel") logicielUp(e); });
  addEventListener("pointercancel", (e) => { if (e.pointerId === joy.id) relacherManette(); if (etat.plan === "logiciel") logicielUp(e, true); });
  addEventListener("contextmenu", (e) => e.preventDefault());
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); graaah(); });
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
    // pendant les allers-retours du colosse, bulles en petit format
    const petite = etat.etape === "archives" && !/cri|pensee/.test(classe || "") ? " petite" : "";
    qui.elBulle.className = "bulle-perso" + (classe ? " " + classe : "") + petite;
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
      const present = q.etat !== "parti" && q.etat !== "absent";
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg && etat.plan === "carte";
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, ex));
      const haut = q === ad && ad.morph > 0 ? (ad.porte ? 200 : 64 + 58 * ad.morph) : q.haut;
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${Math.max(q.elBulle.offsetHeight + 16, (q.y - haut - cam.y) * k)}px`;
      q.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + ex - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((p) => { p.finBulle = 0; });

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  // repliques : { qui: numéro, expr, texte } ; gauche : numéro placé à gauche (les autres à droite)
  const PRENOM = (id) => window.PERSOS[(id === COLOSSE ? ADELSON : id) - 1].prenom;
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
  // portrait du colosse : une seule case (colere), 1,25 fois plus grand, il déborde du bandeau
  function portraitStyle(el, id, expr, k) {
    const im = portraits[id], f = id === COLOSSE ? 1.25 : 1, kk = k * f;
    el.classList.toggle("colosse", id === COLOSSE);
    el.style.backgroundImage = `url(${im.src})`;
    el.style.backgroundSize = `${im.naturalWidth * kk}px ${81 * kk}px`;
    el.style.backgroundPosition = `${id === COLOSSE ? 0 : -Math.max(0, EXPR.indexOf(expr)) * 64 * kk}px 0`;
    el.style.width = `${64 * kk}px`;
    el.style.height = `${81 * kk}px`;
  }
  function afficherReplique() {
    const r = dlg.repliques[dlg.i], dernier = dlg.i === dlg.repliques.length - 1;
    const kv = etat.plan === "carte" ? Math.max(2, Math.round(ecran.width / 384)) / dpr : 2;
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
    ui.dlgD.classList.toggle("sans-miroir", droite === GUILLAUME);       // « BAEL » sur le grimoire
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
  // dl, h : boîte de collision (celle du colosse pour les tests de parcours)
  function chemin(c, de, vers, dl = DEMI_L, h = HAUT) {
    const k = 8, W = Math.ceil(c.d.largeur / k), H = Math.ceil(c.d.hauteur / k);
    const id = (x, y) => Math.round(y / k) * W + Math.round(x / k);
    const libreCase = (i) => !bloqueCarte(c, (i % W) * k, Math.floor(i / W) * k, dl, h);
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
        if (bloqueCarte(c, p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n, dl, h)) return false;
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
      if (d > 0.01 && !e.recule) e.dir = versDir(dx, dy);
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
    if (!ch) console.warn("Pas de chemin pour", PRENOM(p.num), [p.x, p.y], "->", pt);
    return parcourir(p, ch || [pt], v || VITESSE);
  };

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: PIED_Y, poste: { niveau: n, x, y, dir },
        chemin: [], anim: 0, bouge: false, etat: "poste", alpha: 1, bulleRecente: -1, vitesse: VITESSE,
        fige: 0, bouscule: 0, dernierTrajet: -1, passeVu: false, prochainSuivi: 0, recule: false };
    });
    const [n, pos, dir] = POSTE_ADELSON;
    const [x, y] = libre(cartes[n], ...centreCase(pos));
    Object.assign(ad, { niveau: n, x, y, dir, poste: { niveau: n, x, y, dir } });
    Object.assign(ca, { niveau: "etage", x: POSTE_CAMILLE.x, y: POSTE_CAMILLE.y, dir: POSTE_CAMILLE.dir });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  function parlerA(c) {
    if (c.etat !== "poste" || joueur !== ca) return;
    if (c.num === GUILLAUME && etat.etape === "guillaume") { sceneGuillaume(); return; }
    c.dir = versDir(ca.x - c.x, ca.y - c.y);
    if (ca.tient === "tasse") dire(c, c.niveau === "etage" ? T.cafe_etage : T.cafe[c.num] || T.cafe_etage, 2.2);
    else if (c.niveau === "etage" && T.etage[c.num]) dire(c, T.etage[c.num], 2.4);
    else {
      let i;
      do i = Math.floor(Math.random() * T.tremblement.length); while (i === c.bulleRecente);
      c.bulleRecente = i;
      dire(c, T.tremblement[i], 2);
    }
    attendre(2).then(() => { if (c.etat === "poste") c.dir = c.poste.dir; });
  }

  // ---------------- tremblements ----------------
  function demarrerTremblements() {
    etat.tremble = true;
    etat.prochainTremblement = temps + TREMBLE_PERIODE;
  }
  function declencherTremblement() {
    SONS.jouer("tremblement", { volume: 0.9 });
    etat.finTremblement = temps + TREMBLE_DUREE;
    etat.prochainTremblement = temps + TREMBLE_PERIODE;
    if (coupe.visible) coupe.flexion = Math.min(1, coupe.flexion + FLEXION_PAS);
    // bulle d'un collègue proche (6 m), au hasard
    if (dlg || etat.plan !== "carte" || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    const proches = collegues.filter((c) => c.niveau === niv.cle && c.etat === "poste" && distance(c.x, c.y) < 6 * M &&
      temps >= (c.finBulle || 0));
    if (proches.length) {
      const c = hasard(proches);
      dire(c, hasard(T.tremblement), 1.8);
    }
    if (etat.etape === "archives" && ca.niveau === niv.cle && Math.random() < 0.5) dire(ca, T.vite, 1.6);
  }
  function majTremblements(dt) {
    if (etat.tremble && temps >= etat.prochainTremblement) declencherTremblement();
    // poussière qui tombe de la charpente, au milieu de l'étage
    if (tremblementActif() && coupe.visible && Math.random() < dt * 30)
      poussieres.push({ x: TAS.x + (Math.random() - 0.5) * 140, y: TAS.y - 110 - Math.random() * 40, sol: TAS.y + (Math.random() - 0.5) * 50,
        vy: 30 + Math.random() * 40, t: 0 });
    for (let i = poussieres.length - 1; i >= 0; i--) {
      const p = poussieres[i];
      p.t += dt; p.y += p.vy * dt; p.vy += 60 * dt;
      if (p.y >= p.sol || p.t > 3) poussieres.splice(i, 1);
    }
  }

  // ---------------- bureau de Guillaume : froid (masque blanc autour du bureau, comme aux niveaux 1-2), flocons ----------------
  const dansZone = (z, x, y) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1;
  function majFlocons(dt) {
    // Camille grelotte dans le bureau et l'écran blanchit autour ; le colosse, lui, n'a pas froid
    const dedans = joueur === ca && niv && niv.cle === "etage" && ca.niveau === "etage" && dansZone(ZONE_GUILLAUME, ca.x, ca.y);
    if (dedans) ca.grelotte = temps + 0.15;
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
  // déclencheurs de lieu pour Camille : milieu de l'étage, seuil de Guillaume, salle de pause
  function verifierLieux() {
    if (joueur !== ca || etat.phase !== "libre") return;
    if (niv.cle === "etage") {
      if (etat.etape === "milieu" && distance(TAS.x, TAS.y) < 80) { sceneMilieu(); return; }
      const dedans = dansZone(ZONE_GUILLAUME, ca.x, ca.y);
      if (dedans && !etat.dansBureauG && etat.etape !== "guillaume") { dire(ca, T.froid, 2.4); ca.secousse = temps + 1.5; }
      etat.dansBureauG = dedans;
      // la scène se lance près de Guillaume (ou en le touchant, cf. parlerA)
      const g = perso(GUILLAUME);
      if (dedans && etat.etape === "guillaume" && Math.hypot(g.x - ca.x, g.y - ca.y) < 1.6 * M) { sceneGuillaume(); return; }
    } else if (etat.etape === "pause" && !etat.pauseVue) {
      const z = SALLE_PAUSE;
      if (ca.x > z.x0 && ca.x < z.x1 && ca.y > z.y0 && ca.y < z.y1) { etat.pauseVue = true; dire(ca, T.pause_entree, 3.4, "pensee"); }
    }
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function rayonnageAction(r, i) {
    const [l, , rr, b] = r;
    return { x: (l + rr) / 2, y: b - 12, sol: b + 8, portee: 72, i };
  }
  function tasAction() {
    const st = Math.max(1, etat.depots), [rx] = AR.rayons["tas_" + st];
    return { x: TAS.x, y: TAS.y - 10, sol: TAS.y, portee: rx + 60 };
  }
  function actions() {
    const l = [];
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu") || ad.geste) return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (joueur === ca) {
      if (etat.etape === "calcul" && niv.cle === "etage") disque("ecran", "Écran de Camille", ECRAN_CAMILLE, sceneLogiciel);
      if (etat.etape === "pause" && niv.cle === "rdc") disque("machine", "Machine à café", MACHINE, prendreCafe);
      if (etat.etape === "cafe" && niv.cle === "etage") disque("adelson", "Bureau d'Adelson", COIN_ADELSON, sceneReveil);
      if (etat.etape === "retour" && niv.cle === "etage") disque("bureau", "Bureau de Camille", ECRAN_CAMILLE, sceneFin);
    } else if (joueur === ad && etat.etape === "archives") {
      if (!ad.porte && niv.cle === "rdc")
        RAYONNAGES.forEach((r, i) => disque("rayon" + i, "Rayonnage d'archives", rayonnageAction(r, i), () => prendreArchives(i)));
      if (ad.porte && niv.cle === "etage") disque("tas", "Tas d'archives", tasAction(), deposer);
    }
    return l;
  }
  function personnes() {
    if (!(etat.phase === "libre") || dlg || joueur !== ca || etat.etape === "retour") return [];
    const l = collegues.filter((c) => c.niveau === niv.cle && c.etat === "poste")
      .map((c) => ["parler", "Parler", c.x, c.y - 34, c.y, () => parlerA(c), true, c]);
    if (ad.dodo && ad.niveau === niv.cle && etat.etape !== "cafe")
      l.push(["parler", "Parler", ad.x, ad.y - 34, ad.y, () => dire(ad, T.etage[ADELSON], 1.4), true, ad]);
    return l;
  }
  function cibleSous(clientX, clientY) {
    const [wx, wy] = versCarte(clientX, clientY);
    const a = actions().find((o) => Math.hypot(wx - o[2], wy - o[3]) <= 14);
    if (a) return a;
    return personnes().find((o) => Math.abs(wx - o[7].x) <= 14 && wy >= o[7].y - 60 && wy <= o[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => {
    const sur = (etat.phase === "libre" || etat.phase === "jeu") && etat.plan === "carte" && cibleSous(e.clientX, e.clientY);
    if (etat.plan !== "logiciel") ecran.style.cursor = !surCommande(e.clientX, e.clientY) && sur ? "pointer" : "";
  });
  const portee = (a) => a[8] || (a[6] ? PORTEE_PERSO : PORTEE);
  function agir(a) {
    const [, , x, , sol, effet] = a;
    if (distance(x, sol) > portee(a)) { info("Trop loin"); return; }
    if (!ad.geste) joueur.dir = versDir(x - joueur.x, sol - joueur.y);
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
  const ARRIVEE = (nom) => { const e = cartes[nom].d.escalier; return [e.x + e.r + 14, e.y]; };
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
      const autre = niv.autre;
      entrer(autre, ...ARRIVEE(autre), "droite");
      cam.colle = true;
      await fondre(0, 0.24);
      transition = false;
      if (joueur === ad && !etat.escalierVu) { etat.escalierVu = true; dire(ad, T.escalier, 1.6); }
    })();
  }

  // ---------------- le colosse : prises, dépôts, collègues bousculés, GRAAAH ----------------
  function majChrono() {
    ui.chrono.textContent = mmss(etat.chrono);
  }
  function majCompteur() {
    ui.compteur.innerHTML = `${T.compteur}<b>${etat.depots}</b> / ${ALLERS}`;
  }
  async function prendreArchives() {
    if (ad.porte || ad.geste || etat.prises >= ALLERS) return;
    ad.geste = temps;
    await attendre(GESTE_ARCHIVES);
    ad.geste = 0;
    ad.porte = true;
    etat.prises++;
    dire(ad, hasard(T.rayonnage), 1.6);
  }
  async function deposer() {
    if (!ad.porte || ad.geste) return;
    ad.geste = temps;
    ad.dir = versDir(TAS.x - ad.x, TAS.y - ad.y);
    await attendre(GESTE_ARCHIVES);
    ad.geste = 0;
    ad.porte = false;
    etat.depots++;
    etat.trajet++;                     // un trajet = un aller-retour (bousculade comptée une fois par collègue et par trajet)
    coupe.tas = etat.depots;
    murerTas(etat.depots);
    // le tas grandit : si le colosse se retrouve dedans, il recule
    if (bloqueCarte(niv, ad.x, ad.y, COL.demiL, COL.haut)) [ad.x, ad.y] = libre(niv, ad.x, ad.y, COL.demiL, COL.haut);
    if (bloqueCarte(niv, ca.x, ca.y)) [ca.x, ca.y] = libre(niv, ca.x, ca.y);
    majCompteur();
    ui.compteur.classList.add("plus");
    setTimeout(() => ui.compteur.classList.remove("plus"), 600);
    if (etat.depots < 4) {
      dire(ad, hasard(T.tas), 1.4);
      attendre(1).then(() => dire(ca, T.camille_tas[etat.depots - 1], 1.8));
    } else if (etat.depots === 4) sceneAlexandre();
    else sceneSauvee();
  }
  // collègues sur le chemin du colosse : bousculés (une fois par collègue et par trajet pour l'ambiance)
  function majColosse(dt) {
    if (joueur !== ad || etat.etape !== "archives") return;
    if (etat.phase === "jeu" && !dlg) { etat.chrono += dt; majChrono(); }
    const reste = Math.max(0, etat.pouvoirPret - temps) / POUVOIR_RECHARGE;
    ui.pouvoir.style.setProperty("--reste", `${Math.round(reste * 100)}%`);
    ui.pouvoir.classList.toggle("recharge", reste > 0);
    const autres = [...collegues, ca];
    for (const c of autres) {
      if (c.niveau !== ad.niveau || c.etat === "absent") continue;
      const d = Math.hypot(c.x - ad.x, c.y - ad.y);
      // première fois que le colosse passe près d'un collègue
      const rayon = c.num === GUILLAUME ? 7 * M : RAYON_PASSE;
      if (c !== ca && !c.passeVu && d < rayon && T.passe[c.num] && c.num !== FLORENT) {
        c.passeVu = true;
        dire(c, T.passe[c.num], 2.4);
      }
      if (!ad.bouge || c.bouscule || temps < (c.fige || 0)) continue;
      if (Math.abs(c.x - ad.x) <= COL.demiL + DEMI_L + 2 && Math.abs(c.y - ad.y) <= COL.haut + 4) bousculer(c);
    }
    if (ad.niveau === "rdc" && !etat.voitureVue && Math.hypot(ad.x - (CV_RDC[0] + 50), ad.y - (CV_RDC[1] + 120)) < 2.2 * M) {
      etat.voitureVue = true;
      dire(ad, T.voiture, 2);
    }
    // le colosse entre dans le bureau glacé de Guillaume (à chaque entrée)
    const chezG = ad.niveau === "etage" && dansZone(ZONE_GUILLAUME, ad.x, ad.y);
    if (chezG && !etat.colosseBureauG) dire(ad, T.pas_froid, 1.8, "cri");
    etat.colosseBureauG = chezG;
    majFlorent(dt);
  }
  function bousculer(c) {
    c.bouscule = temps;
    c.chemin = [];
    dire(c, hasard(T.bouscule), 1.4);
    if (c.dernierTrajet !== etat.trajet) {
      c.dernierTrajet = etat.trajet;
      etat.bousculades++;
      modifier({ amb: -1 });
    }
  }
  // Florent suit le colosse avec ses questions Revit ; quand le colosse est au RDC, il l'attend en haut de l'escalier
  function majFlorent() {
    const f = perso(FLORENT);
    if (!f || f.etat !== "suit" || f.bouscule || temps < f.fige || temps < f.prochainSuivi) return;
    f.prochainSuivi = temps + SUIVI_FLORENT;
    const cible = ad.niveau === "etage" ? [ad.x, ad.y + 6] : ATTENTE_FLORENT;
    if (Math.hypot(f.x - cible[0], f.y - cible[1]) < 30) { f.chemin = []; f.dir = versDir(ad.x - f.x, ad.y - f.y); return; }
    const ch = cheminSouple(cartes.etage, [f.x, f.y], cible);
    if (ch) { f.chemin = ch; f.vitesse = VITESSE; }
    if (ad.niveau === "etage" && f.trajetQuestion !== etat.trajet && Math.hypot(f.x - ad.x, f.y - ad.y) < 2.5 * M) {
      f.trajetQuestion = etat.trajet;
      dire(f, T.passe[FLORENT], 2);
      attendre(1.2).then(() => dire(ad, T.non, 1.2, "cri"));
    }
  }
  function lancerFlorent() {
    const f = perso(FLORENT);
    if (f.etat !== "poste") return;
    f.etat = "suit";
    f.trajetQuestion = -1;
  }
  // super pouvoir « GRAAAH ! » : les collègues à moins de 3 m s'écartent et se figent 2 s ; recharge 8 s
  function graaah() {
    if (etat.phase !== "jeu" || joueur !== ad || dlg || temps < etat.pouvoirPret) return;
    etat.pouvoirPret = temps + POUVOIR_RECHARGE;
    etat.secoue = temps + 0.5;
    SONS.jouer("adelson_grogne");
    dire(ad, T.pouvoir, 1.2, "cri");
    for (const c of [...collegues, ca]) {
      if (c.niveau !== ad.niveau || c.etat === "absent") continue;
      const dx = c.x - ad.x, dy = c.y - ad.y, d = Math.hypot(dx, dy);
      if (d > POUVOIR_RAYON) continue;
      c.fige = temps + POUVOIR_FIGE;
      c.chemin = [];
      c.dir = versDir(-dx, -dy);
      // un pas de côté (s'il y a la place)
      const n = d || 1, cn = cartes[c.niveau];
      for (let p = 28; p > 0; p -= 4) {
        const x = c.x + dx / n * p, y = c.y + dy / n * p;
        if (!bloqueCarte(cn, x, y)) { animer(c, "x", x, 0.2); animer(c, "y", y, 0.2); break; }
      }
    }
  }

  // ---------------- particules : vapeur du café ----------------
  function majParticules(dt) {
    for (let i = vapeurs.length - 1; i >= 0; i--) {
      const v = vapeurs[i];
      v.t += dt; v.y -= 10 * dt; v.x += Math.sin(v.t * 3 + v.p) * 4 * dt;
      if (v.t > 1.6) vapeurs.splice(i, 1);
    }
    if (tassePosee.vapeur && temps >= (tassePosee.prochaine || 0)) {
      tassePosee.prochaine = temps + 0.18;
      vapeurs.push({ x: TASSE_POSEE[0] - 2 + Math.random() * 4, y: TASSE_POSEE[1] - 12, t: 0, p: Math.random() * 6 });
    }
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i]()) anims.splice(i, 1);
    verifierAttentes();
    majJauges();
    majTremblements(dt);
    majFlocons(dt);
    majParticules(dt);
    if (finConsigne && temps >= finConsigne) consigne("");
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan === "logiciel") { majLogiciel(dt); return; }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    for (const c of collegues) {
      if (c.bouscule && temps - c.bouscule > 1.1) c.bouscule = 0;
      if (c.chemin.length && !c.bouscule && temps >= c.fige) suivre(c, dt, c.vitesse || VITESSE);
      else if (!c.chemin.length) { c.bouge = false; c.anim = 0; }
    }
    if (ca.bouscule && temps - ca.bouscule > 1.1) ca.bouscule = 0;
    for (const p of [ca, ad]) if (p !== joueur || !(etat.phase === "libre" || etat.phase === "jeu")) {
      if (p.chemin.length) suivre(p, dt, p.vitesse || VITESSE);
      else { p.bouge = false; p.anim = 0; }
    }
    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition && !ad.geste) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      joueur.bouge = m > 0;
      if (joueur.bouge) {
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = joueur.dir === "gauche" || joueur.dir === "droite";
        if (horiz || (!vert && actuelleH)) joueur.dir = vx < 0 ? "gauche" : "droite";
        else joueur.dir = vy < 0 ? "haut" : "bas";
        let v = VITESSE;
        if (joueur === ad) v = COL.vitesse * (ad.porte && tremblementActif() ? 0.5 : 1);   // il équilibre sa pile
        deplacer(joueur, vx * v * dt, vy * v * dt);
        joueur.anim += dt * (joueur === ad ? 11 : 7.5) * Math.min(1, m + 0.25);
      } else joueur.anim = 0;
      verifierEscalier();
      verifierLieux();
    } else if (ad.geste) { ad.bouge = false; ad.anim = 0; }
    majColosse(dt);
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carte") { dessinerCarte(); dessinerEclair(); dessinerVignette(); }
    else if (etat.plan === "convergence") dessinerConvergence();
    else if (etat.plan === "logiciel") dessinerLogiciel();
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
  // caméra centrée sur sa cible (glissement doux), bornée à la carte
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const haut = e === ad && ad.colosse ? 60 : 28;
    const tx = borne(e.x - vueW / 2, d.largeur, vueW), ty = borne(e.y - haut - vueH / 2, d.hauteur, vueH);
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
    return [x, y, w, h];
  }
  // flaque d'huile sous la 2CV cabossée (niveau 8), étalée
  function dessinerFlaque() {
    const cx = CV_RDC[0] + 22, cy = CV_RDC[1] + 58, r = 1;
    ctx.fillStyle = "rgba(28,22,16,.75)";
    ctx.beginPath(); ctx.ellipse(cx, cy, 12 + 34 * r, 9 + 18 * r, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 20 * r, cy + 20 + 70 * r, 3 + 4 * r, 10 + 70 * r, 0.05, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy + 24 + 140 * r, 5 + 9 * r, 4 + 7 * r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(130,120,170,.3)";
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy - 4 * r, 4 + 6 * r, 2 + 3 * r, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 24 * r, cy + 22 + 138 * r, 2 + 4 * r, 1 + 2 * r, 0, 0, 7); ctx.fill();
  }
  // rayonnages qui se vident : des cases vides remplacent des boîtes, de plus en plus à chaque prise
  function dessinerRayonnage(r, i) {
    const [l, t, rr, b, h] = r;
    const f = etat.prises / ALLERS * 0.85;
    if (!f) return null;
    let row = 0;
    for (let yy = b - h + 2; yy < b - 2; yy += 7, row++)
      for (let x = l + 2, k = 0; x < rr - 3; x += 7, k++)
        if (alea(i * 100 + row * 20 + k) < f) { ctx.fillStyle = "#4c5058"; ctx.fillRect(x, yy, Math.min(7, rr - 2 - x), 6); }
    for (let x = l + 2, k = 0; x < rr - 3; x += 7, k++)
      if (alea(i * 100 + 90 + k) < f) { ctx.fillStyle = "#9a9ea6"; ctx.fillRect(x, t - h + 2, Math.min(7, rr - 2 - x), b - t - 3); }
    return null;
  }
  function dessinerTas() {
    const st = etat.depots;
    const nom = "tas_" + st, [sx, sy, w, h] = AR.rects[nom], [ax, ay] = AR.ancres[nom], ry = AR.rayons[nom][1];
    const x = TAS.x - ax, y = TAS.y + ry - ay;
    ctx.drawImage(imArchives, sx, sy, w, h, x, y, w, h);
    return [x, y, w, h];
  }
  function dessinerTasse(x, y) {
    ctx.drawImage(imTasses, TASSE.couleur * TASSE.w, 0, TASSE.w, TASSE.h, Math.round(x) - TASSE.ax, Math.round(y) - TASSE.ay, TASSE.w, TASSE.h);
  }
  function dessinerFroid() {
    const z = CADRE_GUILLAUME;
    for (const f of flocons) ctx.drawImage(FLOCONS[f.s], Math.round(f.x), Math.round(f.y));
    if (etat.froid <= 0) return;
    ctx.fillStyle = `rgba(250,252,255,${0.94 * etat.froid})`;
    ctx.beginPath();
    ctx.rect(cam.x - 8, cam.y - 8, vueW + 16, vueH + 16);
    ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
    ctx.fill("evenodd");
  }

  function dessinerCarte() {
    const d = niv.d;
    cadrer(dessinerCarte.dt || 0);
    // la scène tremble (le bandeau de dialogue, lui, reste fixe)
    let sx = 0, sy = 0;
    if (tremblementActif() || temps < etat.secoue) {
      const a = temps < etat.secoue ? 3 : 1.5;
      sx = Math.round((Math.random() - 0.5) * 2 * a * echelle) / echelle;
      sy = Math.round((Math.random() - 0.5) * a * echelle) / echelle;
    }
    ctx.setTransform(echelle, 0, 0, echelle, (-cam.x + sx) * echelle, (-cam.y + sy) * echelle);
    ctx.drawImage(niv.im, 0, 0);
    const rdc = niv.cle === "rdc";
    const ents = [];
    if (rdc) {
      ctx.drawImage(imGarage, ...GARAGE_VIDE);                    // garage sans la 2CV : la cabossée est dessinée par le jeu
      {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
        ctx.fillStyle = "rgba(236, 214, 84, .78)";
        ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255, 246, 190, .7)";
        ctx.fillRect(193, 1930, 3, 1);
      }
      dessinerFlaque();
      ctx.drawImage(POSTIT, ...POSTIT_MACHINE);
      ents.push({ y: CV_RDC[1] + 240, dessin: () => dessinerAG("deux_cv_cabossee", CV_RDC[0], CV_RDC[1]) });
      RAYONNAGES.forEach((r, i) => ents.push({ y: r[3], dessin: () => dessinerRayonnage(r, i) }));
    } else {
      for (const [x, y] of gravats) ctx.drawImage(GRAVAT, x, y);
      if (etat.depots) ents.push({ y: TAS.y + 4, dessin: dessinerTas });
      if (tassePosee.visible) ents.push({ y: 650, dessin: () => { dessinerTasse(...TASSE_POSEE); return null; } });
    }
    if (DEBUG) dessinerDebug();

    for (const p of [ca, ad])
      if (p.niveau === niv.cle && p.alpha > 0 && p.etat !== "absent") ents.push({ y: p.y, dessin: () => dessinerPerso(p) });
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti" && c.etat !== "absent") ents.push({ y: c.y, dessin: () => dessinerPerso(c) });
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
      dessinerFroid();
      ctx.fillStyle = "#cfc8b8";
      for (const p of poussieres) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    for (const v of vapeurs) {
      ctx.globalAlpha = 0.5 * (1 - v.t / 1.6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(v.x), Math.round(v.y), 2, 2);
    }
    ctx.globalAlpha = 1;
    // GRAAAH : collègues figés (petites étoiles au-dessus de la tête)
    for (const c of [...collegues, ca]) {
      if (c.niveau !== niv.cle || temps >= (c.fige || 0)) continue;
      ctx.fillStyle = Math.floor(temps * 8) % 2 ? "#ffd34d" : "#ffffff";
      const x = Math.round(c.x), y = Math.round(c.y - c.haut) - 4;
      ctx.fillRect(x - 6, y, 2, 2); ctx.fillRect(x, y - 3, 2, 2); ctx.fillRect(x + 6, y, 2, 2);
    }
    majBulles();
    majBoutons();
  }

  // personnage : marche, endormi debout (Adelson), colosse (2 fois plus grand), bousculé (tourne puis tombe)
  function dessinerPerso(c) {
    const tremble = temps < (c.grelotte || 0) || temps < (c.secousse || 0);
    const dx = tremble ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(c.x) - PIED_X + dx, y = Math.round(c.y) - PIED_Y;
    ctx.globalAlpha = c.alpha === undefined ? 1 : c.alpha;
    if (c === ad && ad.dodo) {
      ctx.drawImage(imDodo, (Math.floor(temps / 0.9) % 2) * SPR_W, 0, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
      ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, x + 40, y - 4, 16, 16);
      ctx.globalAlpha = 1;
      return [x, y, SPR_W, SPR_H];
    }
    if (c === ad && ad.morph > 0) { const r = dessinerColosse(dx); ctx.globalAlpha = 1; return r; }
    let dir = c.dir, col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (!c.bouscule && c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y, { joueur: c === joueur });
    if (c.bouscule) {
      const t = temps - c.bouscule;
      if (t < 0.5) { dir = ["bas", "gauche", "haut", "droite"][Math.floor(t / 0.07) % 4]; col = 0; }
      else {                                                          // par terre, puis se relève
        ctx.save();
        ctx.translate(Math.round(c.x), Math.round(c.y) - 4);
        ctx.rotate(Math.PI / 2 * (t < 0.95 ? 1 : 0.5));
        ctx.drawImage(planches[c.num], 0, 0, SPR_W, SPR_H, -PIED_X, -PIED_Y + 6, SPR_W, SPR_H);
        ctx.restore();
        ctx.globalAlpha = 1;
        return [x - 30, y, SPR_W + 60, SPR_H];
      }
    }
    // la tasse de Camille : derrière le corps quand elle tourne le dos
    const main = c.tient === "tasse" ? AR.mains[CAMILLE][dir][col] : null;
    if (main && dir === "haut") dessinerTasse(x + main[0], y + main[1]);
    ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    if (main && dir !== "haut") dessinerTasse(x + main[0], y + main[1]);
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  // colosse : planche 96x128 (pieds en bas du cadre) ; pendant la transformation, alternance de l'Adelson normal
  // agrandi et du colosse réduit, l'échelle passant de 1 à 2 (morph de 0 à 1)
  function dessinerColosse(dx) {
    const s = 1 + ad.morph;
    const col = ad.geste ? (temps - ad.geste < GESTE_ARCHIVES / 2 ? 1 : 2) : ad.bouge ? CYCLE[Math.floor(ad.anim) % 4] : 0;
    if (!ad.geste && ad.morph >= 1) SONS.pas(ad, col, ad.x, ad.y, { gros: true, joueur: ad === joueur });
    const ligne = LIGNES[ad.dir];
    const fx = Math.round(ad.x) + dx, fy = Math.round(ad.y);
    if (ad.morph < 1 && Math.floor(temps / 0.08) % 2) {
      const w = SPR_W * s, h = SPR_H * s;
      ctx.drawImage(planches[ADELSON], 0, ligne * SPR_H, SPR_W, SPR_H, Math.round(fx - PIED_X * s), Math.round(fy - PIED_Y * s), w, h);
      return [fx - PIED_X * s, fy - PIED_Y * s, w, h];
    }
    const k = s / 2, im = ad.porte ? imPorte : imColosse;
    const x = Math.round(fx - COL.px * k), y = Math.round(fy - COL.py * k), w = COL.w * k, h = COL.h * k;
    ctx.drawImage(im, col * COL.w, ligne * COL.h, COL.w, COL.h, x, y, w, h);
    if (ad.porte) {                                                   // la brassée sur la tête
      const [bx, by, bw, bh] = AR.rects.brassee;
      const [px, py] = AR.colosse.pile[["face", "gauche", "droite", "dos"][ligne]][col];
      const vx = x + px * k - bw / 2, vy = y + py * k - bh + 6 + (ad.bouge && col ? 1 : 0);
      ctx.drawImage(imArchives, bx, by, bw, bh, Math.round(vx), Math.round(vy), bw, bh);
      return [Math.min(x, vx), vy, Math.max(w, bw), y + h - vy];
    }
    return [x, y, w, h];
  }
  // éclair vert pendant la transformation (clin d'œil, sans rendre Adelson vert)
  function dessinerEclair() {
    if (temps >= etat.eclair) return;
    const flash = Math.floor(temps / 0.09) % 3 === 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (flash) { ctx.fillStyle = "rgba(120,255,80,.28)"; ctx.fillRect(0, 0, ecran.width, ecran.height); }
    ctx.setTransform(echelle, 0, 0, echelle, -cam.x * echelle, -cam.y * echelle);
    ctx.strokeStyle = flash ? "#e8ffd0" : "#7dff4a";
    ctx.lineWidth = 2;
    for (let b = 0; b < 3; b++) {
      let x = ad.x + (alea(Math.floor(temps * 11) + b * 7) - 0.5) * 90, y = ad.y - 150;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (alea(k + b * 13 + Math.floor(temps * 11)) - 0.5) * 24; y += 22; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }

  // ---------------- vignette « vue en coupe » de la charpente (d'après l'élévation fournie par Camille) ----------------
  // coordonnées réduites : u de 0 (file A) à 1 (file C), v vers le haut, 0 = pied des arbalétriers
  const V_SOL = -0.32, V_HAUT = 0.36;
  const NOEUDS = {
    A0: [0, V_SOL], A1: [0, 0], P1: [0.19, 0.129], P2: [0.34, 0.231], B: [0.5, 0.34],
    EA: [0.02, -0.03], Q1: [0.19, 0.02], Q2: [0.34, 0.063], EM: [0.5, 0.11], JA: [0, -0.18],
  };
  for (const [n, [u, v]] of Object.entries({ ...NOEUDS })) if (u < 0.5) NOEUDS[n.replace(/./, (c) => c) + "'"] = [1 - u, v];
  const BARRES = [];
  {
    const g = [["A0", "A1", "poteau"], ["A1", "P1", "arb"], ["P1", "P2", "arb"], ["P2", "B", "arb"], ["EA", "Q1", "entrait"],
      ["Q1", "Q2", "entrait"], ["Q2", "EM", "entrait"], ["P1", "Q1", "montant"], ["P2", "Q2", "montant"], ["P2", "EM", "diag"],
      ["P1", "Q2", "diag"], ["JA", "Q1", "jambe"], ["A1", "EA", "lien"]];
    const prime = (n) => (NOEUDS[n + "'"] ? n + "'" : n);
    for (const [a, b, t] of g) { BARRES.push([a, b, t, "g"]); BARRES.push([prime(a), prime(b), t, "d"]); }
    BARRES.push(["B", "EM", "poincon", "c"]);
  }
  // position d'un nœud (déformé : flèche f, en v) dans un rectangle d'écran
  function repere(x0, y0, w, h) {
    const mx = w * 0.08, hh = h - 8;
    const sx = w - 2 * mx, sy = hh / (V_HAUT - V_SOL);
    return (u, v) => [x0 + mx + u * sx, y0 + 4 + (V_HAUT - v) * sy];
  }
  const fleche = (u, f) => (u > 0.001 && u < 0.999 ? -f * Math.sin(Math.PI * u) : 0);
  function dessinerCharpente(P, f, opts = {}) {
    const pt = (n) => { const [u, v] = NOEUDS[n]; return P(u, v + (n.startsWith("A0") ? 0 : fleche(u, f))); };
    for (const [a, b, t, cote] of BARRES) {
      const [x1, y1] = pt(a), [x2, y2] = pt(b);
      ctx.strokeStyle = (opts.couleur && opts.couleur(t, cote)) || opts.trait || "#cfd6e0";
      ctx.lineWidth = opts.epais ? opts.epais(t) : 1.5;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      // diagonale flambée : courbe en arc
      if (opts.flambe && t === "diag" && a.startsWith("P2")) {
        const nx = -(y2 - y1), ny = x2 - x1, n = Math.hypot(nx, ny) || 1, amp = opts.flambe;
        ctx.quadraticCurveTo((x1 + x2) / 2 + nx / n * amp, (y1 + y2) / 2 + ny / n * amp, x2, y2);
      } else ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    return pt;
  }
  function dessinerVignette() {
    if (!coupe.visible) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur, g = coupe.grand;
    // petite en haut à droite, ou en grand au centre de l'écran
    const pw = 112, ph = 78, gw = W - 28, gh = gw * 0.72;
    const w = pw + (gw - pw) * g, h = ph + (gh - ph) * g;
    const y0 = corps.contains("cinema") ? H * 0.09 + 6 : 8;            // sous la bande noire des cinématiques
    const x = (W - 8 - pw) + ((W - gw) / 2 - (W - 8 - pw)) * g, y = y0 + (H * 0.3 - gh / 2 - y0) * g;
    const tr = tremblementActif() ? (Math.random() - 0.5) * 2 : 0;
    ctx.save();
    ctx.translate(tr, 0);
    ctx.fillStyle = "rgba(16,20,32,.88)"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#a8b2c8"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.clip();
    const P = repere(x, y + h * 0.06, w, h * 0.94);
    // plancher de l'étage
    const [sx0, sy] = P(-0.1, V_SOL), [sx1] = P(1.1, V_SOL);
    ctx.fillStyle = "#56607a"; ctx.fillRect(sx0, sy, sx1 - sx0, 3);
    // le tas d'archives monte vers l'entrait
    const f = 0.13 * coupe.flexion;
    if (coupe.tas) {
      const vEnt = NOEUDS.EM[1] - f;
      const top = V_SOL + (vEnt - V_SOL) * coupe.tas / ALLERS;
      const [cx, cy] = P(0.5, top), [, by] = P(0.5, V_SOL), [lx] = P(0.5 - 0.035 - 0.05 * coupe.tas / ALLERS, 0);
      ctx.fillStyle = "#c49a5c";
      ctx.beginPath(); ctx.moveTo(lx, by); ctx.lineTo(cx - (cx - lx) * 0.35, cy); ctx.lineTo(cx + (cx - lx) * 0.35, cy);
      ctx.lineTo(2 * cx - lx, by); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#8c6a3a";
      for (let yy = cy + 4; yy < by; yy += 5) ctx.fillRect(lx + (cx - lx) * 0.4 * (by - yy) / (by - cy), yy, 2 * (cx - lx) * (1 - 0.4 * (by - yy) / (by - cy)), 1);
    }
    // poussière qui tombe de la charpente pendant les tremblements
    if (tremblementActif()) {
      ctx.fillStyle = "#d8cfb8";
      for (let i = 0; i < 14; i++) {
        const u = 0.2 + 0.6 * alea(i * 5.3), ph = (temps * (0.6 + alea(i) * 0.5) + alea(i * 9.1)) % 1;
        const [px, py] = P(u, 0.25 - (0.25 - V_SOL) * ph);
        ctx.fillRect(px, py, g > 0.5 ? 2 : 1, g > 0.5 ? 2 : 1);
      }
    }
    const rouge = coupe.flexion > 0.5 && !coupe.sauvee;
    dessinerCharpente(P, f, {
      trait: rouge ? "#ff8a7a" : "#cfd6e0",
      flambe: coupe.flambe ? 2 + 4 * coupe.flexion * (w / pw) * 0.5 : 0,
      epais: () => (g > 0.5 ? 2 : 1.25),
    });
    ctx.restore();
    ctx.fillStyle = "#a8b2c8";
    ctx.font = `600 ${g > 0.5 ? 13 : 9}px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("Coupe", x + 4, y + 3);
  }

  // ---------------- gros plans : écran de Camille (convergence) et logiciel de calcul ----------------
  function fenetre(titre, x, y, w, h) {
    ctx.fillStyle = "#1a1c22"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#2b2f3a"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#3c4252"; ctx.fillRect(x, y, w, 22);
    ctx.fillStyle = "#e9edf5";
    ctx.font = `600 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    let t = titre;
    while (ctx.measureText(t).width > w - 74 && t.length > 8) t = t.slice(0, -2);
    if (t !== titre) t = t.slice(0, -1) + "…";
    ctx.fillText(t, x + 8, y + 11);
    ctx.fillText("—  ☐  ✕", x + w - 52, y + 11);
    ctx.fillStyle = "#333846"; ctx.fillRect(x, y + 22, w, 16);
    ctx.fillStyle = "#b8c0d0"; ctx.font = `500 10px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText("Fichier  Édition  Affichage  Structure  Chargements  Analyse  Résultats", x + 6, y + 30);
  }
  function tremblementEcran() {
    if (!tremblementActif()) return [0, 0];
    return [(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3];
  }
  function dessinerConvergence() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur;
    ctx.fillStyle = "#15161c"; ctx.fillRect(0, 0, W, H);
    const x = 8, y = 70, w = W - 16, h = Math.min(H - 200, w * 1.25);
    fenetre("Robot Structural Analysis - Calcul_complique_v47.rtd", x, y, w, h);
    const zx = x + 6, zy = y + 44, zw = w - 12, zh = h * 0.55;
    ctx.fillStyle = "#101218"; ctx.fillRect(zx, zy, zw, zh);
    // maillage éléments finis touffu (déterministe)
    ctx.strokeStyle = "rgba(120,200,255,.5)"; ctx.lineWidth = 0.6;
    const n = 14;
    const pt = (i, j) => [zx + 10 + (zw - 20) * (i + (alea(i * 31 + j) - 0.5) * 0.5) / n,
      zy + 10 + (zh - 20) * (j + (alea(j * 17 + i * 3) - 0.5) * 0.5) / n];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1);
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); ctx.lineTo(...c); ctx.closePath(); ctx.moveTo(...a); ctx.lineTo(...d); ctx.stroke();
    }
    // résidu qui oscille sans converger
    const gx = zx, gy = zy + zh + 10, gw = zw, gh = h - (gy - y) - 34;
    ctx.fillStyle = "#101218"; ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = "#3b4256"; ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * k / 4); ctx.lineTo(gx + gw, gy + gh * k / 4); ctx.stroke(); }
    ctx.strokeStyle = "#ffb347"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= gw; i += 2) {
      const t = i / gw * 30 + temps * 4;
      const v = 0.5 + 0.32 * Math.sin(t) * Math.cos(t * 0.37) + 0.1 * Math.sin(t * 3.1);
      i ? ctx.lineTo(gx + i, gy + gh * v) : ctx.moveTo(gx + i, gy + gh * v);
    }
    ctx.stroke();
    ctx.fillStyle = "#8f98ab"; ctx.font = `500 10px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("Résidu", gx + 4, gy + 3);
    ctx.fillStyle = "#ff6b5e"; ctx.font = `700 12px "Inter Jeu", system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(`Itération ${4237 + Math.floor(temps * 3) % 3}… Non convergence.`, x + 8, y + h - 14);
  }

  // logiciel de calcul : glisser les outils de la barre (à droite) sur l'élévation de la charpente, puis Calculer
  const OUTILS = ["appui", "G", "S", "W", "section", "calculer"];
  const lg = {
    appuis: { A: false, C: false }, charges: { G: { g: false, d: false }, S: { g: false, d: false }, W: { g: false, d: false } },
    section: false, erreurs: 0, mode: "modele", message: "", drag: null, survol: null, geo: null, t0: 0, fin: null,
  };
  const nbAppuis = () => +lg.appuis.A + +lg.appuis.C;
  const nbCharges = () => Object.values(lg.charges).reduce((s, c) => s + +c.g + +c.d, 0);
  const complet = () => nbAppuis() === 2 && nbCharges() === 6 && lg.section;
  function geoLogiciel() {
    const W = largeur, H = hauteur;
    const x = 6, y = 64, w = W - 12, h = Math.min(H - 84, Math.max(420, w * 1.3));
    const barre = 58, zx = x + 4, zy = y + 42, zw = w - barre - 12, zh = h - 42 - 26;
    const P = repere(zx + 4, zy + zh * 0.22, zw - 8, Math.min(zh * 0.62, (zw - 8) * 0.62));
    const btn = OUTILS.map((o, i) => {
      const bh = Math.min(50, (zh - 12) / 6 - 6);
      const by = o === "calculer" ? zy + zh - bh - 4 : zy + 6 + i * (bh + 6);
      return { o, x: x + w - barre - 2, y: by, w: barre - 4, h: bh };
    });
    return { x, y, w, h, zx, zy, zw, zh, P, btn };
  }
  const nPos = (P, n) => P(...NOEUDS[n]);
  // cible valide sous le pointeur pour l'outil tenu : { type, cle }
  function cibleLogiciel(outil, px, py) {
    const P = lg.geo.P;
    const distSeg = (a, b) => {
      const [x1, y1] = nPos(P, a), [x2, y2] = nPos(P, b), dx = x2 - x1, dy = y2 - y1;
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
    };
    if (outil === "appui") {
      for (const [cle, n] of [["A", "A0"], ["C", "A0'"]]) {
        const [x, y] = nPos(P, n);
        if (!lg.appuis[cle] && Math.hypot(px - x, py - y - 8) < 26) return { type: "appui", cle };
      }
      return null;
    }
    if (outil === "G" || outil === "S" || outil === "W") {
      for (const [cle, a] of [["g", "A1"], ["d", "A1'"]])
        if (!lg.charges[outil][cle] && distSeg(a, "B") < 22) return { type: outil, cle };
      return null;
    }
    if (outil === "section") {
      if (lg.section) return null;
      for (const [a, b] of BARRES) if (distSeg(a, b) < 14) return { type: "section" };
      return null;
    }
    return null;
  }
  const posLogiciel = (e) => { const z = ecran.getBoundingClientRect(); return [e.clientX - z.left, e.clientY - z.top]; };
  const dans = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  function logicielDown(e) {
    if (etat.phase !== "ecran" || !lg.geo) return;
    const [x, y] = posLogiciel(e);
    e.preventDefault();
    if (lg.mode === "erreur" || lg.mode === "resultat") {
      if (lg.bouton && dans(lg.bouton, x, y)) { SONS.clic(); fermerFenetreLogiciel(); }
      return;
    }
    if (lg.mode !== "modele") return;
    const b = lg.geo.btn.find((r) => dans(r, x, y));
    if (!b) return;
    SONS.clic();
    if (b.o === "calculer") { calculer(); return; }
    lg.drag = { o: b.o, x, y, id: e.pointerId };
    ecran.style.cursor = "grabbing";
  }
  function logicielMove(e) {
    const [x, y] = posLogiciel(e);
    if (lg.drag && e.pointerId === lg.drag.id) {
      lg.drag.x = x; lg.drag.y = y;
      lg.survol = cibleLogiciel(lg.drag.o, x, y);
    } else if (lg.geo && etat.phase === "ecran") {
      const surBouton = (lg.mode === "modele" && lg.geo.btn.some((r) => dans(r, x, y))) || (lg.bouton && dans(lg.bouton, x, y));
      ecran.style.cursor = surBouton ? "pointer" : "";
    }
  }
  function logicielUp(e, annule) {
    const d = lg.drag;
    if (!d || e.pointerId !== d.id) return;
    lg.drag = null;
    lg.survol = null;
    ecran.style.cursor = "";
    if (annule) return;
    const c = cibleLogiciel(d.o, ...posLogiciel(e));
    if (!c) return;                                                   // lâchée ailleurs : l'icône revient dans la barre
    SONS.clic();
    if (c.type === "appui") lg.appuis[c.cle] = true;
    else if (c.type === "section") lg.section = true;
    else lg.charges[c.type][c.cle] = true;
  }
  function clavierLogiciel(e) {
    if (["Enter", "Space", "KeyE", "Escape"].includes(e.code) && (lg.mode === "erreur" || lg.mode === "resultat")) {
      e.preventDefault();
      fermerFenetreLogiciel();
    }
  }
  function calculer() {
    if (lg.mode !== "modele") return;
    if (!complet()) {
      const L = T.logiciel;
      lg.message = nbAppuis() < 2 ? L.instable : nbCharges() === 0 ? L.sans_charge : nbCharges() < 6 ? L.charges_incompletes : L.sans_section;
      lg.mode = "erreur";
      SONS.jouer("erreur_windows");
      lg.erreurs++;
      etat.erreurs++;
      modifier({ ca: -1 });
      return;
    }
    lg.mode = "calcul";
    lg.t0 = temps;
  }
  function fermerFenetreLogiciel() {
    if (lg.mode === "erreur") { lg.mode = "modele"; lg.bouton = null; return; }
    if (lg.mode === "resultat" && lg.fin) { const f = lg.fin; lg.fin = null; lg.bouton = null; lg.mode = "fini"; f(); }
  }
  function majLogiciel() {
    if (lg.mode === "calcul" && temps - lg.t0 >= 2) { lg.mode = "resultat"; SONS.jouer("erreur_windows"); }   // 637 % : mauvais
  }
  function dessinerLogiciel() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = largeur, H = hauteur, L = T.logiciel;
    ctx.fillStyle = "#15161c"; ctx.fillRect(0, 0, W, H);
    const g = lg.geo = geoLogiciel();
    const [tx, ty] = tremblementEcran();
    ctx.save();
    ctx.translate(tx, ty);
    fenetre(L.titre, g.x, g.y, g.w, g.h);
    ctx.fillStyle = "#101218"; ctx.fillRect(g.zx, g.zy, g.zw, g.zh);
    ctx.fillStyle = "#ffd34d"; ctx.font = `600 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    lignesTexte(L.consigne, g.zx + 6, g.zy + 6, g.zw - 12, 14);
    const P = g.P, clign = lg.erreurs >= 2 && Math.floor(temps * 3) % 2 === 0;
    const res = lg.mode === "resultat" || lg.mode === "fini";
    // aide après 2 erreurs : les cibles encore vides clignotent
    dessinerCharpente(P, 0, {
      epais: () => (lg.section ? 3 : 1.5),
      couleur: (t) => {
        if (res && t === "arb") return "#ff4a3a";
        if (lg.drag && lg.drag.o === "section" && lg.survol) return "#ffd34d";
        if (clign && !lg.section) return "#ffd34d";
        if (t === "arb" && lg.drag && lg.survol && lg.survol.type === lg.drag.o) return null;
        return null;
      },
      trait: "#9fd0ff",
    });
    // arbalétrier survolé ou à compléter
    for (const [cle, a] of [["g", "A1"], ["d", "A1'"]]) {
      const surv = lg.survol && lg.survol.cle === cle && ["G", "S", "W"].includes(lg.survol.type);
      const vide = clign && ["G", "S", "W"].some((o) => !lg.charges[o][cle]);
      if (!surv && !vide) continue;
      ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(...nPos(P, a)); ctx.lineTo(...nPos(P, "B")); ctx.stroke();
    }
    // nœuds
    ctx.fillStyle = "#e9edf5";
    for (const n of Object.keys(NOEUDS)) { const [x, y] = nPos(P, n); ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
    // appuis
    for (const [cle, n] of [["A", "A0"], ["C", "A0'"]]) {
      const [x, y] = nPos(P, n);
      const surv = lg.survol && lg.survol.type === "appui" && lg.survol.cle === cle;
      if (lg.appuis[cle]) dessinerAppui(x, y, "#7dff9a");
      else if (surv || (clign)) dessinerAppui(x, y, "#ffd34d", true);
    }
    // charges
    for (const cle of ["g", "d"]) {
      const a = cle === "g" ? "A1" : "A1'";
      if (lg.charges.G[cle]) dessinerCharge(P, a, "G");
      if (lg.charges.S[cle]) dessinerCharge(P, a, "S");
      if (lg.charges.W[cle]) dessinerCharge(P, a, "W");
    }
    if (lg.section) {
      const [x, y] = P(0.13, 0.16);
      ctx.fillStyle = "#ffd34d"; ctx.font = `700 11px "Inter Jeu", system-ui, sans-serif`;
      ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText(L.section, x, y);
    }
    // résultat : déformée exagérée par-dessus
    if (res) {
      ctx.setLineDash([4, 3]);
      dessinerCharpente(P, 0.12 + 0.01 * Math.sin(temps * 6), { trait: "#ffb347", epais: () => 1.5, flambe: 6 });
      ctx.setLineDash([]);
    }
    // barre d'outils
    for (const b of g.btn) dessinerOutil(b, lg.drag && lg.drag.o === b.o);
    // barre d'état : compteur
    ctx.fillStyle = "#333846"; ctx.fillRect(g.x, g.y + g.h - 22, g.w, 22);
    ctx.fillStyle = "#d8dde8"; ctx.font = `600 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(L.compteur(nbAppuis(), nbCharges(), +lg.section), g.x + 8, g.y + g.h - 11);
    ctx.restore();
    // icône tenue (elle tremble avec l'écran)
    if (lg.drag) {
      const b = { o: lg.drag.o, x: lg.drag.x - 24 + tx, y: lg.drag.y - 22 + ty, w: 48, h: 44 };
      ctx.globalAlpha = 0.85; dessinerOutil(b, false, true); ctx.globalAlpha = 1;
    }
    if (lg.mode === "erreur") boiteLogiciel([lg.message], L.ok, "#ff6b5e");
    else if (lg.mode === "calcul") progressionLogiciel();
    else if (lg.mode === "resultat") boiteLogiciel(L.resultat, L.fermer, null);
  }
  function lignesTexte(texte, x, y, max, pas) {
    const mots = texte.split(" ");
    let cur = "", n = 0;
    for (const m of mots) {
      const t = cur ? cur + " " + m : m;
      if (ctx.measureText(t).width > max && cur) { ctx.fillText(cur, x, y + n * pas); n++; cur = m; } else cur = t;
    }
    if (cur) ctx.fillText(cur, x, y + n * pas);
  }
  function dessinerAppui(x, y, coul, contour) {
    ctx.strokeStyle = coul; ctx.fillStyle = contour ? "rgba(255,211,77,.15)" : "rgba(125,255,154,.25)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 12); ctx.lineTo(x + 9, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (let k = -10; k <= 8; k += 4) { ctx.moveTo(x + k, y + 17); ctx.lineTo(x + k + 4, y + 13); }
    ctx.moveTo(x - 11, y + 13); ctx.lineTo(x + 11, y + 13);
    ctx.stroke();
  }
  // charges réparties sur un arbalétrier : G (gris, vers le bas), neige (bleu clair, flocons), vent (cyan, perpendiculaire)
  function dessinerCharge(P, a, type) {
    const [x1, y1] = nPos(P, a), [x2, y2] = nPos(P, "B");
    const coul = { G: "#b8bcc6", S: "#bfe6ff", W: "#4ee6ff" }[type];
    ctx.strokeStyle = coul; ctx.fillStyle = coul; ctx.lineWidth = 1.2;
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy);
    let nx = -dy / n, ny = dx / n;                                    // normale vers l'extérieur (le haut)
    if (ny > 0) { nx = -nx; ny = -ny; }
    const decal = { G: 0.08, S: 0.14, W: 0.11 }[type];
    for (let k = 0; k < 5; k++) {
      const t = decal + k * 0.19, bx = x1 + dx * t, by = y1 + dy * t;
      let ax, ay;
      if (type === "W") { ax = bx + nx * 16; ay = by + ny * 16; }
      else { const l = type === "G" ? 14 : 12, off = type === "S" ? 16 : 0; ax = bx; ay = by - l - off; ctx.beginPath(); }
      const ex = type === "S" ? bx : bx, ey = type === "S" ? by - 16 : by;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
      const ang = Math.atan2(ey - ay, ex - ax);
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 5 * Math.cos(ang - 0.45), ey - 5 * Math.sin(ang - 0.45));
      ctx.lineTo(ex - 5 * Math.cos(ang + 0.45), ey - 5 * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
      if (type === "S") { ctx.font = `700 9px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText("❄", ax, ay - 1); }
    }
    if (type === "G") {
      ctx.beginPath(); ctx.moveTo(x1 + dx * 0.08, y1 + dy * 0.08 - 14); ctx.lineTo(x1 + dx * 0.84, y1 + dy * 0.84 - 14); ctx.stroke();
    }
  }
  // icônes de la barre d'outils
  function dessinerOutil(b, tenu, volant) {
    const L = T.logiciel;
    const calc = b.o === "calculer";
    ctx.fillStyle = tenu ? "#2a2e38" : calc ? "#3f6f3a" : "#454b5c";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = volant ? "#ffd34d" : "#1a1c22"; ctx.lineWidth = volant ? 2 : 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    if (tenu) return;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 5;
    ctx.save();
    if (b.o === "appui") dessinerAppui(cx, cy - 7, "#e9edf5", true);
    else if (b.o === "G" || b.o === "S") {
      ctx.strokeStyle = ctx.fillStyle = b.o === "G" ? "#c8ccd6" : "#bfe6ff"; ctx.lineWidth = 1.5;
      for (const k of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(cx + k, cy - 9); ctx.lineTo(cx + k, cy + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + k, cy + 7); ctx.lineTo(cx + k - 3, cy + 2); ctx.lineTo(cx + k + 3, cy + 2); ctx.fill();
      }
      ctx.font = `700 10px "Inter Jeu", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "top";
      if (b.o === "S") ctx.fillText("❄", cx + 12, cy - 13);
    } else if (b.o === "W") {
      ctx.strokeStyle = ctx.fillStyle = "#4ee6ff"; ctx.lineWidth = 1.5;
      for (const k of [-6, 2]) {
        ctx.beginPath(); ctx.moveTo(cx - 11, cy + k); ctx.lineTo(cx + 7, cy + k); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 11, cy + k); ctx.lineTo(cx + 6, cy + k - 3); ctx.lineTo(cx + 6, cy + k + 3); ctx.fill();
      }
    } else if (b.o === "section") {                                  // cornière L
      ctx.fillStyle = "#e9edf5";
      ctx.fillRect(cx - 8, cy - 9, 4, 17); ctx.fillRect(cx - 8, cy + 4, 16, 4);
    } else if (calc) {                                               // calculatrice
      ctx.fillStyle = "#e9edf5"; ctx.fillRect(cx - 8, cy - 10, 16, 20);
      ctx.fillStyle = "#3f6f3a"; ctx.fillRect(cx - 6, cy - 8, 12, 5);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(cx - 6 + i * 4.5, cy - 1 + j * 5, 3, 3);
    }
    ctx.restore();
    ctx.fillStyle = "#e9edf5"; ctx.font = `600 8px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const nom = { appui: "Appui", G: "G", S: "Neige", W: "Vent", section: "Section", calculer: L.outils.calculer }[b.o];
    ctx.fillText(nom, cx, b.y + b.h - 2);
  }
  // fenêtres (erreur, calcul, résultat) sous la charpente, pour voir la déformée
  const yBoite = (h) => Math.min(hauteur - h - 8, lg.geo.y + lg.geo.h * 0.82 - h / 2);
  function boiteLogiciel(lignes, bouton, couleurDerniere) {
    const W = largeur, H = hauteur;
    const w = Math.min(W - 40, 300), h = 52 + lignes.length * 20 + 36, x = (W - w) / 2, y = yBoite(h);
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(x + 5, y + 6, w, h);
    ctx.fillStyle = "#eef0f4"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#3c4252"; ctx.fillRect(x, y, w, 22);
    ctx.strokeStyle = "#1a1c24"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#e9edf5"; ctx.font = `600 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("Robot Structural Analysis", x + 8, y + 11);
    lignes.forEach((l, i) => {
      const der = i === lignes.length - 1 && lignes.length > 1;
      ctx.fillStyle = couleurDerniere || (der ? "#d0201a" : "#22242c");
      ctx.font = `${der ? 800 : 600} ${der ? 17 : 13}px "Inter Jeu", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(l, x + w / 2, y + 40 + i * 22);
    });
    const bw = 90, bh = 26, bx = x + (w - bw) / 2, by = y + h - bh - 10;
    lg.bouton = { x: bx, y: by, w: bw, h: bh };
    ctx.fillStyle = "#ffd34d"; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#1a1c24"; ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = "#22242c"; ctx.font = `700 13px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.fillText(bouton, bx + bw / 2, by + bh / 2);
  }
  function progressionLogiciel() {
    const W = largeur, H = hauteur, L = T.logiciel, k = Math.min(1, (temps - lg.t0) / 2);
    const w = Math.min(W - 40, 300), h = 76, x = (W - w) / 2, y = yBoite(h);
    ctx.fillStyle = "#eef0f4"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#1a1c24"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#22242c"; ctx.font = `600 12px "Inter Jeu", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(L.progression[Math.min(2, Math.floor(k * 3))], x + w / 2, y + 24);
    ctx.fillStyle = "#c8ccd6"; ctx.fillRect(x + 16, y + 44, w - 32, 14);
    ctx.fillStyle = "#3f9f4a"; ctx.fillRect(x + 16, y + 44, (w - 32) * k, 14);
  }

  // ---------------- debug ----------------
  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    ctx.strokeStyle = "rgba(0,255,0,.8)";
    for (const a of actions()) { ctx.beginPath(); ctx.arc(a[2], a[4], portee(a), 0, 7); ctx.stroke(); }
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
  function prendre(p) {
    joueur = p;
    entrer(p.niveau, p.x, p.y, p.dir);
    cam.cible = null;
    cam.colle = true;
  }
  const libreJeu = () => !dlg && !transition && etat.plan === "carte" && !ad.geste;

  async function sceneTitre() {
    plan("horloge");
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // gros plan de l'écran : le calcul compliqué ne converge pas ; puis Camille seul à son bureau
  async function sceneOuverture() {
    plan("convergence");
    phase("ecran");
    await fondre(0, 0.6);
    await direEcran(T.convergence, "", 3.2);
    await fondre(1, 0.5);
    prendre(ca);
    Object.assign(ca, { x: POSTE_CAMILLE.x, y: POSTE_CAMILLE.y, dir: "droite" });
    plan("carte");
    phase("cine");
    await fondre(0, 0.6);
    await ouvrirDialogue(T.ouverture1, CAMILLE);
    declencherTremblement();
    demarrerTremblements();
    ca.secousse = temps + 1.5;
    await attendre(TREMBLE_DUREE + 0.3);
    await ouvrirDialogue(T.ouverture2, CAMILLE);
    coupe.visible = true;
    etat.etape = "milieu";
    phase("libre");
    consigne(T.consigne_milieu, 5);
  }

  // milieu de l'étage : la charpente (vignette en grand), panique, « un ingénieur vérifie »
  async function sceneMilieu() {
    if (etat.etape !== "milieu") return;
    etat.etape = "milieu_vu";
    phase("cine");
    consigne("");
    ca.dir = "haut";
    coupe.flambe = true;
    coupe.flexion = Math.max(coupe.flexion, 0.5);
    for (let i = 0; i < 9; i++) gravats.push([TAS.x - 50 + Math.round(alea(i * 3.1) * 100), TAS.y - 28 + Math.round(alea(i * 7.7) * 56)]);
    await animer(coupe, "grand", 1, 0.6);
    declencherTremblement();
    await attendre(1.2);
    await ouvrirDialogue(T.milieu, CAMILLE);
    await animer(coupe, "grand", 0, 0.5);
    etat.etape = "calcul";
    phase("libre");
    consigne(T.consigne_calcul, 5);
  }

  // logiciel de calcul (mini-jeu 1)
  async function sceneLogiciel() {
    if (etat.etape !== "calcul") return;
    etat.etape = "logiciel";
    Object.assign(ca, { x: POSTE_CAMILLE.x, y: POSTE_CAMILLE.y, dir: "droite" });
    consigne("");
    await fondre(1, 0.35);
    plan("logiciel");
    phase("ecran");
    lg.mode = "modele";
    await fondre(0, 0.35);
    await new Promise((ok) => { lg.fin = ok; });
    await ouvrirDialogue(T.apres_calcul, CAMILLE);
    await fondre(1, 0.35);
    plan("carte");
    cam.colle = true;
    phase("libre");
    await fondre(0, 0.35);
    etat.etape = "guillaume";
    consigne(T.consigne_guillaume, 5);
  }

  // bureau de Guillaume : la nouvelle ressource, le breuvage approprié
  async function sceneGuillaume() {
    etat.etape = "guillaume_vu";
    phase("cine");
    consigne("");
    const g = perso(GUILLAUME);
    ca.dir = versDir(g.x - ca.x, g.y - ca.y);
    g.dir = versDir(ca.x - g.x, ca.y - g.y);
    cam.cible = { x: (g.x + ca.x) / 2, y: (g.y + ca.y) / 2 };
    await attendre(0.5);
    await ouvrirDialogue(T.guillaume, CAMILLE);
    cam.cible = null;
    etat.etape = "pause";
    phase("libre");
    consigne(T.consigne_pause, 5);
  }

  // salle de pause : le café (Camille déteste le café), le post-it d'Arnaud, l'idée
  async function prendreCafe() {
    if (etat.etape !== "pause") return;
    etat.etape = "cafe_pris";
    phase("cine");
    ca.dir = "bas";
    await attendre(0.4);
    ca.tient = "tasse";
    await dire(ca, T.prise_cafe, 2);
    await dire(ca, T.pense_cafe, 3.2, "pensee");
    await direEcran(T.postit, "postit", 3);
    await dire(ca, T.pense_adelson, 3.4, "pensee");
    etat.etape = "cafe";
    phase("libre");
    consigne(T.consigne_cafe, 5);
  }

  // réveil d'Adelson : café, GLOU GLOU GLOU, éclair vert, colosse, GRAAAAH !
  async function sceneReveil() {
    if (etat.etape !== "cafe" && etat.etape !== "reveil_direct") return;
    etat.etape = "reveil";
    phase("cine");
    consigne("");
    ca.dir = versDir(TASSE_POSEE[0] - ca.x, TASSE_POSEE[1] - ca.y);
    cam.cible = { x: (ad.x + RECUL_CAMILLE[0]) / 2, y: ad.y + 20 };
    await attendre(0.3);
    ca.tient = null;
    tassePosee.visible = true;
    tassePosee.vapeur = true;
    await vers(ca, RECUL_CAMILLE, VITESSE * 0.8);
    ca.dir = versDir(ad.x - ca.x, ad.y - ca.y);
    await attendre(1.8);
    ad.dodo = false;                                                  // il renifle, ouvre un œil
    ad.dir = "bas";
    await attendre(0.8);
    tassePosee.visible = tassePosee.vapeur = false;
    await crier(T.glou, "glou", 1.8);
    ad.secousse = temps + 1.8;
    ad.colosse = true;
    SONS.jouer("adelson_transforme");
    etat.eclair = temps + 2;
    await animer(ad, "morph", 1, 1.8);
    ad.secousse = 0;
    etat.secoue = temps + 1.4;
    ca.dir = versDir(ad.x - ca.x, ad.y - ca.y);
    SONS.jouer("adelson_grogne");
    await crier(T.graaah, "graaah", 1.6);
    await ouvrirDialogue(T.reveil1, COLOSSE);
    declencherTremblement();
    await attendre(TREMBLE_DUREE + 0.2);
    await ouvrirDialogue(T.reveil2, COLOSSE);
    await debutArchives();
  }

  // fondu au noir, puis on prend le colosse (sans carton intermédiaire)
  async function debutArchives() {
    await fondre(1, 0.5);
    phase("cine");
    Object.assign(ad, { niveau: "etage", x: DEPART_COLOSSE[0], y: DEPART_COLOSSE[1], dir: "bas", morph: 1, colosse: true, dodo: false });
    Object.assign(ca, { niveau: "etage", x: CAMILLE_TAS[0], y: CAMILLE_TAS[1], dir: "droite", chemin: [], tient: null });
    perso(FLORENT).fige = 0;
    await attendre(0.3);
    etat.large = true;
    redimensionner();
    prendre(ad);
    plan("carte");
    etat.etape = "archives";
    SONS.musique("theme_adelson", { reprise: false });
    etat.trajet = 0;
    majCompteur(); majChrono();
    ui.compteur.classList.add("visible");
    ui.chrono.classList.add("visible");
    phase("jeu");
    await fondre(0, 0.4);
    consigne(T.consigne_archives, 5);
    lancerFlorent();
  }

  // 4e dépôt : Alexandre et la charge d'exploitation
  async function sceneAlexandre() {
    phase("cine");
    const a = perso(ALEXANDRE);
    dire(ad, hasard(T.tas), 1.4);
    a.etat = "vient";
    await vers(a, ALEXANDRE_TAS, 1.4 * VITESSE);
    a.dir = "gauche";
    ad.dir = versDir(a.x - ad.x, a.y - ad.y);
    await ouvrirDialogue(T.alexandre, ALEXANDRE);
    // il rentre à reculons, en regardant le tas
    a.recule = true;
    vers(a, [a.poste.x, a.poste.y], 0.8 * VITESSE).then(() => { a.recule = false; a.dir = a.poste.dir; a.etat = "poste"; });
    a.dir = "gauche";
    dire(ca, T.pense_charges, 3.6, "pensee");
    phase("jeu");
  }

  // 5e dépôt : la charpente tient ; Adelson se dégonfle et retourne dormir
  async function sceneSauvee() {
    phase("cine");
    etat.tremble = false;
    etat.finTremblement = 0;
    ui.compteur.classList.remove("visible");
    ui.chrono.classList.remove("visible");
    const f = perso(FLORENT);
    if (f.etat === "suit") { f.etat = "rentre"; vers(f, [f.poste.x, f.poste.y]).then(() => { f.etat = "poste"; f.dir = f.poste.dir; }); }
    cam.cible = { x: TAS.x, y: TAS.y + 20 };
    await animer(coupe, "grand", 1, 0.6);
    await attendre(0.4);
    coupe.sauvee = true;
    coupe.flambe = false;
    await animer(coupe, "flexion", 0.35, 1.4);
    await attendre(0.6);
    await animer(coupe, "grand", 0, 0.5);
    ad.dir = versDir(ca.x - ad.x, ca.y - ad.y);
    ca.dir = versDir(ad.x - ca.x, ad.y - ca.y);
    SONS.musique("theme_jeu", { fondu: 2 });
    await ouvrirDialogue(T.sauvee1, COLOSSE);
    SONS.jouer("adelson_retrecit");
    await animer(ad, "morph", 0, 1.4);
    ad.colosse = false;
    await ouvrirDialogue(T.sauvee2, ADELSON);
    modifier({ ca: CA_SAUVEE, amb: AMB_SAUVEE });
    const bonus = SEUILS_TEMPS.find(([s]) => etat.chrono <= s);
    if (bonus) attendre(DUREE_JAUGES + 0.4).then(() => modifier({ ca: bonus[1] }));
    // Adelson retourne à son bureau en traînant les pieds, bâille et se rendort
    etat.large = false;
    redimensionner();
    (async () => {
      await vers(ad, [ad.poste.x, ad.poste.y], 0.6 * VITESSE);
      ad.dir = ad.poste.dir;
      await dire(ad, T.baille, 1.6);
      ad.dodo = true;
      dire(ad, T.zzz, 2);
    })();
    prendre(ca);
    etat.etape = "retour";
    phase("libre");
    consigne(T.consigne_retour, 5);
  }

  // Camille retourne à son poste : fin
  async function sceneFin() {
    if (etat.etape !== "retour") return;
    etat.etape = "fin";
    phase("cine");
    consigne("");
    await vers(ca, [POSTE_CAMILLE.x, POSTE_CAMILLE.y]);
    ca.dir = "droite";
    await dire(ca, T.fin_camille[0], 2.2);
    await dire(ca, T.fin_camille[1], 3.2);
    await fondre(1, 1);
    bilan();
  }
  function bilan() {
    cacherBulles();
    coupe.visible = false;
    phase("fin");
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Erreurs du modèle : ${etat.erreurs}<br>Temps des allers-retours : ${mmss(etat.chrono)}<br>` +
      `Collègues bousculés : ${etat.bousculades}<br>` +
      `Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  // ---------------- raccourcis de test (?depuis=) ----------------
  function logicielFait() {
    lg.appuis = { A: true, C: true };
    for (const c of Object.values(lg.charges)) c.g = c.d = true;
    lg.section = true;
    lg.mode = "resultat";
  }
  function depotsFaits(n) {
    for (let i = 1; i <= n; i++) murerTas(i);
    etat.depots = etat.prises = coupe.tas = n;
    etat.trajet = n;
  }

  async function demarrer() {
    redimensionner();
    const nums = [JM, ALEXANDRE, ADELSON, FLORENT, HELENA, MARC, ERIC, ALEX_K, CHRYSTELLE, CHRISTINA, JEREMIE, GUILLAUME, CAMILLE];
    const PORTRAITS = [CAMILLE, GUILLAUME, ALEXANDRE, ADELSON];
    const [marches, ports, ims, dodo, zz, ag, garage, colosse, porte, portColosse, archives, tasses] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all(PORTRAITS.map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue03_dodo.png`),
      charger(`${SPRITES}effet_zz.png`),
      charger(`${SPRITES}agents_sprites.png`),
      charger("donnees/rdc_garage_vide.png"),
      charger(`${SPRITES}colosse03_sheet.png`),
      charger(`${SPRITES}colosse03_porte.png`),
      charger(`${SPRITES}colosse03_portraits.png`),
      charger(`${SPRITES}archives_sprites.png`),
      charger("donnees/tasses.png"),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    PORTRAITS.forEach((n, i) => { portraits[n] = ports[i]; });
    portraits[COLOSSE] = portColosse;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    imDodo = dodo; imZz = zz; imAG = ag; imGarage = garage; imColosse = colosse; imPorte = porte; imArchives = archives; imTasses = tasses;
    initFlocons();
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    window.__niveau = { etat, ca, ad, collegues, jauges, cam, lg, coupe, cartes, actions, agirProche, entrer, chemin, cheminSouple,
      prendreArchives, deposer, graaah, modifier, RAYONNAGES, TAS, COL, tasAction, rayonnageAction, perso, get joueur() { return joueur; },
      get niveau() { return niv && niv.cle; }, get dlg() { return dlg; }, set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["tremblement", "adelson_grogne", "adelson_transforme", "adelson_retrecit", "gros_pas", "erreur_windows"]);
    SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneOuverture(); return; }
    // après l'ouverture : tremblements en route, vignette affichée
    prendre(ca);
    plan("carte");
    ecranNoir.v = 1;
    coupe.visible = true;
    demarrerTremblements();
    const ouvrir = async (etape, pos, nom = "etage") => {
      etat.etape = etape;
      Object.assign(ca, { niveau: nom, x: pos[0], y: pos[1] });
      entrer(nom, pos[0], pos[1], ca.dir);
      cam.colle = true;
      phase("libre");
      await fondre(0, 0.4);
    };
    if (DEPUIS === "libre") { await ouvrir("milieu", [POSTE_CAMILLE.x, POSTE_CAMILLE.y]); return; }
    coupe.flambe = true;
    coupe.flexion = 0.4;
    for (let i = 0; i < 9; i++) gravats.push([TAS.x - 50 + Math.round(alea(i * 3.1) * 100), TAS.y - 28 + Math.round(alea(i * 7.7) * 56)]);
    if (DEPUIS === "calcul") { await ouvrir("calcul", [POSTE_CAMILLE.x, POSTE_CAMILLE.y]); return; }
    if (DEPUIS === "logiciel") { etat.etape = "calcul"; entrer("etage", POSTE_CAMILLE.x, POSTE_CAMILLE.y, "droite"); await sceneLogiciel(); return; }
    if (DEPUIS === "guillaume") { await ouvrir("guillaume", [300, 500]); return; }
    if (DEPUIS === "pause") { await ouvrir("pause", libre(cartes.rdc, 430, 620), "rdc"); return; }
    if (DEPUIS === "cafe") { ca.tient = "tasse"; await ouvrir("cafe", [300, 600]); return; }
    if (DEPUIS === "reveil") {
      Object.assign(ca, { x: 300, y: 600, dir: "haut" });
      entrer("etage", ca.x, ca.y, "haut");
      cam.colle = true;
      plan("carte"); phase("cine");
      await fondre(0, 0.4);
      etat.etape = "reveil_direct";
      await sceneReveil();
      return;
    }
    // allers-retours du colosse
    Object.assign(ad, { niveau: "etage", x: DEPART_COLOSSE[0], y: DEPART_COLOSSE[1], dir: "bas", morph: 1, colosse: true, dodo: false });
    Object.assign(ca, { niveau: "etage", x: CAMILLE_TAS[0], y: CAMILLE_TAS[1], dir: "droite" });
    if (DEPUIS === "retour" || DEPUIS === "fin") {
      depotsFaits(5);
      Object.assign(ad, { x: ad.poste.x, y: ad.poste.y, dir: "bas", morph: 0, colosse: false, dodo: true });
      etat.tremble = false;
      coupe.flexion = 0.35; coupe.flambe = false; coupe.sauvee = true;
      etat.chrono = 52;
      if (DEPUIS === "fin") { ecranNoir.v = 1; etat.erreurs = 1; etat.bousculades = 2; bilan(); return; }
      await ouvrir("retour", CAMILLE_TAS);
      return;
    }
    const n = DEPUIS === "depot4" ? 3 : DEPUIS === "depot5" ? 4 : 0;
    depotsFaits(n);
    if (n) { Object.assign(ad, { x: TAS.x, y: TAS.y + 120, dir: "haut", porte: true }); etat.prises = n + 1; }
    etat.large = true;
    redimensionner();
    prendre(ad);
    etat.etape = "archives";
    SONS.musique("theme_adelson", { reprise: false });
    majCompteur(); majChrono();
    ui.compteur.classList.add("visible");
    ui.chrono.classList.add("visible");
    phase("jeu");
    await fondre(0, 0.4);
    lancerFlorent();
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
