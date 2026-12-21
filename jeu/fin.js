/*
 * Jeu bureau : scène finale « Le Bilan » (17h30, non jouable). Une seule fin, quel que soit le score.
 *
 * 1. Horloge à 17h30. Arnaud revient par la porte d'entrée ; dans l'entrée, il renifle (bulles de pensée :
 *    l'essence de la 2CV cabossée, que la caméra ne montre pas) ; Marc est déjà à son poste.
 * 2. « RÉUNION GÉNÉRALE !! » en 22.4 : tout le monde aux places de l'introduction (ceux de l'étage par
 *    l'escalier hélicoïdal, Michel depuis la salle de pause, Adelson en dernier, en somnambule).
 * 3. Revue : Arnaud interroge chacun (bandeau), chacun se justifie de sa journée (sueur, bulles, frissons,
 *    cœurs de Marc et Chrystelle).
 * 4. Arnaud va voir les chiffres : gros plan sur son écran (« Bilan_17h30.xls »), compteurs du chiffre
 *    d'affaires et de l'ambiance (?ca=N&amb=N), courbe qui remonte ; il est ravi.
 * 5. « RÉUNION GÉNÉRALE… EN SALLE DE PAUSE !! » : ruée, tournée d'Arnaud, le pack de midi est vide, il part
 *    chercher sa réserve au garage : « Ma 2CV ?!?! », puis « AAAAAAAAHHHH !!!! ».
 * 6. Dézoom (donnees/dezoom.js, sprites/dezoom.py) : de la carte du jeu aux 6 captures satellite pixellisées
 *    puis à la Bretagne redessinée (Natural Earth), avec un quart de tour… et demi pour finir nord en haut ;
 *    échos du cri, marqueur clignotant sur le bureau, mention « Images satellite © Google ».
 * 7. Générique sur la Bretagne (titre, crédits, portraits un par un), FIN, puis une dernière scène au garage.
 *
 * Textes : textes_fin.js. Commandes : toucher / clic / Entrée / Espace = réplique suivante ; pas de « Passer » (décision du 2026-12-20) ;
 * pause : bouton ❚❚ en haut à gauche, Échap ou P (partie.js).
 * Paramètres d'URL (tests) : ?vite=4 accélère tout ; ?ca=N&amb=N (scores) ;
 * ?depuis=arrivee|reunion|chiffres|pause|garage|dezoom|generique|apres.
 */
(() => {
  "use strict";

  const T = window.TEXTES_FIN;
  const DZ = window.DEZOOM;
  const AG = window.AGENTS;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.1, parseFloat(params.get("vite")) || 1);
  const DEPUIS = params.get("depuis") || "debut";
  const SCORES = { ca: PARTIE.depart.ca, amb: PARTIE.depart.amb };     // ?code= du niveau 11, sinon ?ca=&amb=, sinon 10

  const SPRITES = "../sprites/";
  const SPR_W = 48, SPR_H = 64, PIED_X = 24, PIED_Y = 61;
  const DEMI_L = 7, HAUT = 6;        // boîte de collision aux pieds (comme jeu.js)
  const VITESSE = 96;                // 1,5 m/s
  const LIGNES = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const CYCLE = [0, 1, 0, 2];
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie", "dormir"];
  const DUREE_LIGNE = 1.2;           // s pour écrire une ligne du bandeau (comme jeu.js)
  const M = 64;                      // 1 m en px de carte
  const ADELSON = 3, GUILLAUME = 12, ARNAUD = 15, CHRYSTELLE = 9;
  const LYRA = 16;                   // Lyra, la chienne de Chrystelle (niveau 3), acteur à part
  const LY_W = 40, LY_H = 36, LY_PX = 20, LY_PY = 33;   // cadre de Lyra (sprites/lyra.py)

  // ---------------- lieux (px de carte RDC ; cases « ligne.colonne » de maps/rdc_grille.png) ----------------
  // Collègue n° -> [niveau, case ou point]. Jean-Michel occupe le poste provisoire de l'étage (11.7) depuis le
  // niveau 9 ; Michel attend en salle de pause depuis les bières du niveau 8.
  const BUREAUX = {
    8: ["rdc", [120, 520]], 7: ["rdc", [320, 520]], 6: ["rdc", [124, 842]], 15: ["rdc", [96, 992]],
    10: ["rdc", [490, 1140]], 9: ["rdc", [487, 1302]], 13: ["rdc", [452, 756]],
    12: ["etage"], 14: ["etage"], 3: ["etage"], 4: ["etage"], 11: ["etage"], 5: ["etage"], 2: ["etage"], 1: ["etage"],
  };
  const RANGS = [                                    // comme l'introduction : trois rangs, de face
    [1216, [8, 12, 7, 6]],
    [1262, [10, 11, 1, 13, 2]],
    [1308, [3, 5, 9, 4, 14]],
  ];
  const ARNAUD_REUNION = [244, 1390];               // case 22.4, de dos
  const LYRA_BUREAU = [420, 1316];                  // à gauche de Chrystelle (21.7), comme au niveau 3
  const LYRA_REUNION = [292, 1338];                 // devant Chrystelle, face à Arnaud
  const LYRA_PAUSE = [446, 690];                    // entre les chaises de Chrystelle et Christina
  const ARNAUD_BUREAU = [96, 992];
  const DEHORS = [166, 2010];                       // trottoir, sous la porte d'entrée
  const DANS_ENTREE = [190, 1880];                  // juste passé la porte : il renifle
  const CAM_REUNION = [288, 1270];
  const DROITE_MAX_ARRIVEE = 384;                   // la caméra ne montre pas la 2CV pendant l'arrivée
  // salle de pause (comme la fin du niveau 8) : [num, x, y, dir]
  const AUTOUR = [
    [8, 424, 548, "droite"], [7, 424, 588, "droite"], [6, 424, 628, "droite"], [9, 424, 668, "droite"],
    [10, 424, 708, "droite"], [12, 566, 548, "gauche"], [4, 566, 588, "gauche"], [3, 566, 628, "gauche"],
    [5, 566, 668, "gauche"], [11, 566, 708, "gauche"], [14, 456, 478, "bas"], [2, 526, 478, "bas"],
    [13, 452, 756, "haut"], [1, 520, 756, "haut"],
  ];
  const ARNAUD_PAUSE = [486, 800];
  const CAM_PAUSE = [495, 640];
  const BIERES = [[478, 540], [500, 556], [482, 590], [504, 612], [480, 640], [500, 666], [486, 686]];
  const PACK_TABLE = [484, 600];
  // garage : 2CV cabossée (niveau 8), sol nu exporté par maps/rdc_map.py, rayonnages vidés (niveau 10)
  const CV_RDC = [387, 1652];
  const GARAGE_VIDE = [384, 1648];
  const DEVANT_2CV = [362, 1726];
  const ENTREE_GARAGE = [300, 1640];
  const G0 = [436, 1770];                           // 2CV : origine du monde du dézoom (mètres)
  const RAYONNAGES = (window.NIVEAUX.rdc.points || {}).rayonnages || [];
  const alea = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

  // ---------------- canevas ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  let dpr = 1, largeur = 0, hauteur = 0, echelle = 2, echelleCarte = 2;

  function redimensionner() {
    dpr = window.devicePixelRatio || 1;
    largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    hauteur = innerHeight;
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(hauteur * dpr);
    echelle = Math.max(2, Math.round(ecran.width / 384));
    echelleCarte = Math.max(echelle, Math.min(echelle + 1,
      Math.floor(Math.min(ecran.width / 250, (hauteur - 370) * dpr / 275))));
  }
  addEventListener("resize", redimensionner);

  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });

  // ---------------- temps, attentes, saut ----------------
  let temps = 0;
  const attentes = [];
  class Saut extends Error {}
  let saute = false;
  function quand(cond) {
    if (saute) return Promise.reject(new Saut());
    return new Promise((ok, ko) => attentes.push({ cond, ok, ko }));
  }
  const attendre = (s) => { const t = temps + s; return quand(() => temps >= t); };
  function verifierAttentes() {
    for (let i = attentes.length - 1; i >= 0; i--)
      if (attentes[i].cond()) { const a = attentes.splice(i, 1)[0]; a.ok(); }
  }
  const anims = [];
  let noir = 1;
  function fondre(vers, duree) {
    const de = noir, t0 = temps;
    anims.push((t) => { const k = Math.min(1, (t - t0) / duree); noir = de + (vers - de) * k; return k < 1; });
    return attendre(duree);
  }
  function animer(obj, cle, vers, duree, lisse = true) {
    const de = obj[cle], t0 = temps;
    anims.push((t) => {
      let k = Math.min(1, (t - t0) / duree);
      if (lisse) k = k * k * (3 - 2 * k);
      obj[cle] = Array.isArray(de) ? de.map((v, i) => v + (vers[i] - v) * k) : de + (vers - de) * k;
      return k < 1;
    });
    return attendre(duree);
  }
  const lisse = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  let plan = "noir";               // noir | horloge | ecran | carte | dezoom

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
  const DOSSIER = sprite([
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
  const TABLEUR = sprite([
    "OOOOOOOOOOO.....",
    "OwwwwwwwwwOO....",
    "OwwwwwwwwwOwO...",
    "OwgggggggwOOOO..",
    "OwgwgwgwgwwwwO..",
    "OwgggggggggggO..",
    "OwgwgwgwgwgwgO..",
    "OwgggggggggggO..",
    "OwgwgwgwgwgwgO..",
    "OwgggggggggggO..",
    "OwwwwwwwwwwwwO..",
    "OGGGGGGGGGGGGO..",
    "OOOOOOOOOOOOOO..",
  ], { O: "#1f5a32", w: "#ffffff", g: "#bfe3c6", G: "#3a9a58" });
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

  // horloge murale 48x48 : cadran crème, cerclage bois (comme l'introduction), aiguilles à 17h30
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
    aiguille(((h % 12) + mn / 60) * Math.PI / 6, 11, "#22222a", true);
    aiguille(mn * Math.PI / 30, 16, "#22222a", true);
    aiguille(secondes * Math.PI / 30, 17, "#c8322c", false);
    px(23, 23, "#c8322c"); px(24, 24, "#c8322c"); px(23, 24, "#22222a"); px(24, 23, "#22222a");
    return c;
  }

  // ---------------- dialogues (bandeau du jeu, défilement automatique) ----------------
  const ui = {
    texte: document.getElementById("dlg-texte"),
    nom: document.getElementById("dlg-nom"),
    G: document.getElementById("dlg-gauche"),
    D: document.getElementById("dlg-droite"),
    suiv: document.getElementById("dlg-suiv"),
    bulles: document.getElementById("bulles"),
    vignette: document.getElementById("vignette"),
    fin: document.getElementById("fin-scene"),
    revoir: document.getElementById("revoir"),
    attribution: document.getElementById("attribution"),
    gen: {
      titre: document.getElementById("gen-titre"),
      ligne: document.getElementById("gen-ligne"),
      carte: document.getElementById("gen-carte"),
      portrait: document.getElementById("gen-portrait"),
      nom: document.getElementById("gen-nom"),
      fin: document.getElementById("gen-fin"),
    },
  };
  ui.attribution.textContent = T.attribution;
  let PERSOS = [];
  const portraits = [];
  let dlg = null;

  function portraitStyle(el, im, col, k) {
    el.style.backgroundImage = `url(${im.src})`;
    el.style.backgroundSize = `${im.naturalWidth * k}px ${81 * k}px`;
    el.style.backgroundPosition = `${-col * 64 * k}px 0`;
    el.style.width = `${64 * k}px`;
    el.style.height = `${81 * k}px`;
  }
  const colExpr = (expr) => Math.max(0, EXPR.indexOf(expr));
  const kPortrait = () => Math.max(1, Math.min(Math.round(2 * echelle / dpr), Math.floor((largeur - 36) / 128)));

  let exprArnaud = "neutre", dlgDroite = 0, secousse = 0;
  const exprDroite = {};
  function replique(r) {
    const k = kPortrait();
    document.body.classList.add("dialogue-actif");
    const arnaud = r.qui === ARNAUD, droite = r.tous ? 0 : arnaud ? r.vers || dlgDroite : r.qui;
    portraitStyle(ui.G, portraits[ARNAUD - 1], colExpr(arnaud ? r.expr : exprArnaud), k);
    if (arnaud) exprArnaud = r.expr;
    else exprDroite[r.qui] = r.expr;
    ui.D.classList.toggle("vide", !droite);
    if (droite) {
      const im = droite === LYRA ? invites[T.invites.findIndex((v) => v.nom === "Lyra")] : portraits[droite - 1];
      portraitStyle(ui.D, im, colExpr(exprDroite[droite] || "neutre"), k);
      ui.D.classList.toggle("sans-miroir", droite === 12);
      dlgDroite = droite;
    }
    ui.G.classList.toggle("actif", arnaud);
    ui.D.classList.toggle("actif", !arnaud);
    ui.nom.textContent = PERSOS[r.qui - 1];
    ui.nom.classList.toggle("droite", !arnaud);
    ui.texte.classList.toggle("cri", !!r.cri);
    ui.texte.textContent = r.texte;
    ui.texte.style.fontSize = ui.texte.style.lineHeight = "";
    const base = parseFloat(getComputedStyle(ui.texte).fontSize);
    for (let t = base; t > 11 && ui.texte.scrollHeight > ui.texte.clientHeight; t -= 0.5) {
      ui.texte.style.fontSize = t + "px";
      ui.texte.style.lineHeight = (t * 1.32).toFixed(1) + "px";
    }
    ui.texte.style.height = "auto";
    const lignes = Math.max(1, Math.round(ui.texte.offsetHeight / parseFloat(getComputedStyle(ui.texte).lineHeight)));
    ui.texte.style.height = "";
    const lecture = 1.1 + r.texte.length * 0.035;
    return new Promise((ok, ko) => {
      if (saute) { ko(new Saut()); return; }
      dlg = { r, n: 0, vitesse: r.texte.length / (lignes * DUREE_LIGNE), lu: -1, lecture, ok };
      attentes.push({ cond: () => false, ok: () => {}, ko });
      majTexte();
      if (r.cri) secousse = 0.6;
    });
  }
  function majTexte() {
    ui.texte.textContent = dlg.r.texte.slice(0, Math.floor(dlg.n));
    ui.texte.classList.toggle("ecrit", dlg.n < dlg.r.texte.length);
  }
  function avancerDialogue(dt) {
    if (!dlg) return;
    const L = dlg.r.texte.length;
    if (dlg.n < L) { dlg.n = Math.min(L, dlg.n + dt * dlg.vitesse); majTexte(); if (dlg.n >= L) dlg.lu = temps; }
    else if (temps - dlg.lu >= dlg.lecture) suivante();
  }
  function suivante() {
    if (!dlg) return;
    if (dlg.n < dlg.r.texte.length) { dlg.n = dlg.r.texte.length; dlg.lu = temps; majTexte(); return; }
    const ok = dlg.ok;
    dlg = null;
    ok();
  }
  function fermerDialogue() { document.body.classList.remove("dialogue-actif"); dlgDroite = 0; }
  async function repliques(liste, avant, apres) {
    for (const r of liste) {
      if (avant) avant(r);
      await replique(r);
      if (apres) apres(r);
      if (r.apres && r.apres.attente) await attendre(r.apres.attente);
    }
  }

  ui.suiv.addEventListener("click", (e) => { e.stopPropagation(); suivante(); });
  addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest("button, a")) return;
    suivante();
  });
  addEventListener("keydown", (e) => {
    if (["Enter", "Space", "ArrowRight", "KeyE"].includes(e.code) && !e.repeat) { suivante(); e.preventDefault(); }
  });

  // ---------------- bulles (plusieurs à la fois, au-dessus des têtes) ----------------
  const parleurs = new Set();
  function dire(a, texte, duree, classe) {
    if (!a.elBulle) { a.elBulle = document.createElement("div"); ui.bulles.appendChild(a.elBulle); }
    a.elBulle.className = "bulle-perso" + (classe ? " " + classe : "");
    a.elBulle.textContent = texte;
    const d = duree || 1.5 + texte.length * 0.05;
    a.finBulle = temps + d;
    parleurs.add(a);
    return attendre(d);
  }
  function majBulles() {
    const k = echelleCarte / dpr;
    for (const a of parleurs) {
      const fini = temps >= a.finBulle;
      const visible = !fini && plan === "carte" && a.visible;
      a.elBulle.style.display = visible ? "block" : "none";
      if (fini) { parleurs.delete(a); continue; }
      if (!visible) continue;
      const ex = (a.x - cam.x) * k, w = a.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, ex));
      a.elBulle.style.left = `${x}px`;
      a.elBulle.style.top = `${Math.max(a.elBulle.offsetHeight + 16, (a.y - (a.tete || 58) - cam.y) * k)}px`;
      a.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + ex - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((a) => { a.finBulle = 0; });

  // ---------------- carte : collisions, chemins ----------------
  let carte = null;
  function decoderCollisions(n) {
    const bin = atob(n.collisions);
    const g = new Uint8Array(n.colonnes * n.lignes);
    for (let i = 0; i < g.length; i++) g[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return g;
  }
  function bloque(x, y) {
    const d = carte.d, c = d.case;
    const x0 = Math.floor((x - DEMI_L) / c), x1 = Math.floor((x + DEMI_L) / c);
    const y0 = Math.floor((y - HAUT) / c), y1 = Math.floor(y / c);
    if (x0 < 0 || y0 < 0 || x1 >= d.colonnes || y1 >= d.lignes) return true;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++)
        if (carte.grille[j * d.colonnes + i]) return true;
    return false;
  }
  function libre(x, y) {
    if (!bloque(x, y)) return [x, y];
    for (let r = 4; r < 200; r += 4)
      for (let a = 0; a < 32; a++) {
        const px = Math.round(x + r * Math.cos(a * Math.PI / 16)), py = Math.round(y + r * Math.sin(a * Math.PI / 16));
        if (!bloque(px, py)) return [px, py];
      }
    return [x, y];
  }
  // A* 8-connexe sur les cases de 4 px, puis lissage en ligne droite (comme l'introduction)
  function chemin(de, vers) {
    const d = carte.d, c = d.case, W = d.colonnes, H = d.lignes;
    const ci = (v) => Math.floor(v / c);
    const s = ci(de[1]) * W + ci(de[0]), b = ci(vers[1]) * W + ci(vers[0]);
    const ok = new Uint8Array(W * H);
    const libreCase = (i) => {
      if (!ok[i]) ok[i] = bloque((i % W) * c + c / 2, Math.floor(i / W) * c + c / 2) ? 2 : 1;
      return ok[i] === 1;
    };
    const g = new Float32Array(W * H).fill(Infinity), de_ = new Int32Array(W * H).fill(-1);
    const ferme = new Uint8Array(W * H);
    const h = (i) => { const dx = Math.abs(i % W - b % W), dy = Math.abs(Math.floor(i / W) - Math.floor(b / W)); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    const tas = [[h(s), s]];
    g[s] = 0;
    const pousser = (e) => { tas.push(e); let i = tas.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
    const tirer = () => { const r = tas[0], f = tas.pop(); if (tas.length) { tas[0] = f; let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let m = i; if (l < tas.length && tas[l][0] < tas[m][0]) m = l; if (rr < tas.length && tas[rr][0] < tas[m][0]) m = rr; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return r; };
    let trouve = false;
    while (tas.length) {
      const [, i] = tirer();
      if (ferme[i]) continue;
      ferme[i] = 1;
      if (i === b) { trouve = true; break; }
      const x = i % W, y = Math.floor(i / W);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (ferme[j] || !(libreCase(j) || j === b)) continue;
        if (dx && dy && !(libreCase(y * W + nx) && libreCase(ny * W + x))) continue;
        const ng = g[i] + (dx && dy ? 1.414 : 1);
        if (ng < g[j]) { g[j] = ng; de_[j] = i; pousser([ng + h(j), j]); }
      }
    }
    if (!trouve) { console.warn("Pas de chemin", de, vers); return [vers]; }
    const pts = [];
    for (let i = b; i !== -1; i = de_[i]) pts.push([(i % W) * c + c / 2, Math.floor(i / W) * c + c / 2]);
    pts.reverse();
    pts[0] = de; pts[pts.length - 1] = vers;
    const voit = (a, z) => {
      const n = Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / 2);
      for (let k = 1; k < n; k++) if (bloque(a[0] + (z[0] - a[0]) * k / n, a[1] + (z[1] - a[1]) * k / n)) return false;
      return true;
    };
    const lisseC = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !voit(pts[i], pts[j])) j--;
      lisseC.push(pts[j]);
      i = j;
    }
    return lisseC.slice(1);
  }

  // ---------------- acteurs ----------------
  const acteurs = [];
  const acteur = (num) => acteurs.find((a) => a.num === num);
  const planches = [];
  let imDodo = null, imZz = null, imAction3 = null, dodoZz = [40, -4];
  let imGarage = null, imAG = null, imDezoom = null, imLyra = null, imLyraCrocs = null;
  const imActions = {};                                              // bras tendu (Guillaume : coup de baguette)
  const invites = [];

  function placer(num, x, y, dir, visible = true) {
    let a = acteur(num);
    if (!a) { a = { num, chemin: [], anim: 0, alpha: 1, dodo: false, tremble: 0, somnambule: false, sueur: 0, vitesse: 1 }; acteurs.push(a); }
    Object.assign(a, { x, y, dir, visible, chemin: [], alpha: 1 });
    return a;
  }
  function marcher(a, cible, { dirFin, libre: sansMur } = {}) {
    a.chemin = sansMur ? [cible] : chemin([a.x, a.y], cible);
    a.dirFin = dirFin;
    return quand(() => a.chemin.length === 0);
  }
  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 1.15 ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));
  function majActeurs(dt) {
    for (const a of acteurs) {
      if (a.tremble > 0) a.tremble = Math.max(0, a.tremble - dt);
      if (!a.chemin.length) { a.anim = 0; continue; }
      let reste = VITESSE * a.vitesse * dt;
      while (reste > 0 && a.chemin.length) {
        const [cx, cy] = a.chemin[0], dx = cx - a.x, dy = cy - a.y, dist = Math.hypot(dx, dy);
        if (dist > 0.01) a.dir = versDir(dx, dy);
        if (dist <= reste) { a.x = cx; a.y = cy; reste -= dist; a.chemin.shift(); }
        else { a.x += dx / dist * reste; a.y += dy / dist * reste; reste = 0; }
      }
      a.anim += dt * 7.5 * a.vitesse;
      if (!a.chemin.length && a.dirFin) a.dir = a.dirFin;
    }
  }

  // ---------------- sueur, cœurs ----------------
  const gouttes = [];
  let prochaineGoutte = 0;
  function majGouttes(dt) {
    if (temps >= prochaineGoutte) {
      prochaineGoutte = temps + 0.06;
      const suants = acteurs.filter((a) => a.visible && !a.dodo && a.sueur > temps);
      if (suants.length) {
        const a = suants[Math.floor(Math.random() * suants.length)];
        const cote = Math.random() < 0.5 ? -1 : 1;
        gouttes.push({ x: a.x + cote * (6 + Math.random() * 5), y: a.y - 52 - Math.random() * 6,
          vx: cote * (30 + Math.random() * 35), vy: -70 - Math.random() * 50, vie: 0.8 });
        a.tremble = Math.max(a.tremble, 0.3);
      }
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
    }
  }
  const coeurs = [];
  let coeursJusqua = 0, coeursDe = [];
  function majCoeurs(dt) {
    if (temps < coeursJusqua && Math.random() < dt * 9) {
      const q = coeursDe[Math.floor(Math.random() * coeursDe.length)];
      if (q) coeurs.push({ x: q.x + (Math.random() - 0.5) * 22, y: q.y - 34 - Math.random() * 24, t: 0, vie: 1.6 + Math.random() * 0.6, ph: Math.random() * 6 });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 18 * dt; c.x += Math.sin(c.ph + c.t * 4) * 8 * dt;
      if (c.t >= c.vie) coeurs.splice(i, 1);
    }
  }

  // ---------------- caméra (carte) ----------------
  const cam = { x: 0, y: 0, suit: null, cible: null, droiteMax: Infinity, saut: false };
  const vue = () => { const k = echelleCarte / dpr; return [largeur / k, hauteur / k]; };
  // point de la carte hors du champ de la caméra (marge en px de carte : le personnage entier est sorti)
  const horsVue = (x, y, marge = 24) => {
    const [vw, vh] = vue();
    return x < cam.x - marge || x > cam.x + vw + marge || y < cam.y - marge || y > cam.y + vh + 2 * marge;
  };
  function majCamera(dt) {
    const k = echelleCarte / dpr;
    const [vueW, vueH] = vue();
    let tx, ty;
    if (cam.suit) { tx = cam.suit.x - vueW / 2; ty = cam.suit.y - 28 - vueH / 2; }
    else {
      const utile = Math.max(120, (hauteur - (document.body.classList.contains("dialogue-actif") ? 370 : 0)) / k);
      tx = cam.cible[0] - vueW / 2;
      ty = cam.cible[1] - Math.min(utile, vueH) / 2;
    }
    tx = Math.min(tx, cam.droiteMax - vueW);
    const borne = (v, taille, v2) => (v2 >= taille ? (taille - v2) / 2 : Math.min(Math.max(v, 0), taille - v2));
    tx = borne(tx, carte.d.largeur, vueW); ty = borne(ty, carte.d.hauteur, vueH);
    if (cam.saut) { cam.x = tx; cam.y = ty; cam.saut = false; }
    else { const f = 1 - Math.exp(-dt * 3); cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f; }
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    let sx = 0, sy = 0;
    if (secousse > 0) { sx = Math.round((Math.random() - 0.5) * 10 * dpr); sy = Math.round((Math.random() - 0.5) * 8 * dpr); }
    ctx.setTransform(1, 0, 0, 1, sx, sy);
    if (plan === "horloge") dessinerHorloge();
    else if (plan === "ecran") dessinerEcran();
    else if (plan === "carte") dessinerCarte();
    else if (plan === "dezoom") dessinerDezoom();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (noir > 0) { ctx.fillStyle = `rgba(0,0,0,${noir})`; ctx.fillRect(0, 0, ecran.width, ecran.height); }
  }

  let texteHorloge = 0;
  function dessinerHorloge() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#1f2030";
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8 * dpr) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * (1 - y / H)})`;
      ctx.fillRect(0, y, W, 4 * dpr);
    }
    const k = Math.max(2, Math.floor(Math.min(W * 0.55, H * 0.4) / 48));
    const im = horloge(17, 30, Math.floor(temps) % 60);
    const x = Math.round((W - 48 * k) / 2), y = Math.round(H * 0.38 - 24 * k);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(x + 26 * k, y + 27 * k, 23 * k, 23 * k, 0, 0, 7); ctx.fill();
    ctx.drawImage(im, x, y, 48 * k, 48 * k);
    ctx.globalAlpha = texteHorloge;
    ctx.fillStyle = "#f4ecd6";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `700 ${Math.round(30 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillText(T.horloge, W / 2, y + 48 * k + 22 * dpr);
    ctx.font = `700 ${Math.round(20 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#ffd34d";
    ctx.fillText(T.sous_titre, W / 2, y + 48 * k + 62 * dpr);
    ctx.globalAlpha = 1;
  }

  // ---------------- écran d'Arnaud : le bilan ----------------
  const pc = { curseurPx: null, clic: 0, choisi: false, fenetre: 0, lignes: 0, ca: 0, amb: 0, courbe: 0, remontee: 0 };
  const ICONES = [["Affaires en cours", DOSSIER], ["Futur licenciement Florent", DOSSIER], ["Urgent", DOSSIER], ["Facturation", DOSSIER],
    ["Sinistres 2026", DOSSIER], [T.fichier, TABLEUR]];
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
  function dessinerEcran() {
    ctx.setTransform(dpr, 0, 0, dpr, ctx.getTransform().e, ctx.getTransform().f);
    const W = largeur, H = hauteur;
    ctx.fillStyle = "#2a2c3a"; ctx.fillRect(0, 0, W, H);
    const bas = Math.max(300, H - 360);
    const mx = 10, my = 46, mw = W - 20, mh = bas - my - 22;
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 16, mw - 4, 14);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 10, 4, 2);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 14);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 12, 100, 6);
    const ex = mx + 12, ey = my + 12, ew = mw - 24, eh = mh - 40;
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    ctx.fillStyle = "#2b6f8c"; ctx.fillRect(ex, ey, ew, eh);
    for (let y = ey; y < ey + eh; y += 4) { ctx.fillStyle = "rgba(255,255,255,.025)"; ctx.fillRect(ex, y, ew, 2); }
    ctx.fillStyle = "#c9ccd6"; ctx.fillRect(ex, ey + eh - 18, ew, 18);
    ctx.fillStyle = "#fff"; ctx.fillRect(ex, ey + eh - 18, ew, 1);
    ctx.fillStyle = "#3a7d44"; ctx.fillRect(ex + 3, ey + eh - 15, 34, 12);
    ctx.font = `700 9px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Menu", ex + 20, ey + eh - 9);
    ctx.fillStyle = "#22242c"; ctx.textAlign = "right";
    ctx.fillText("17:34", ex + ew - 6, ey + eh - 9);
    const cols = 3, cw = ew / cols, icone = 3, ih = 13 * icone, rh = ih + 42;
    ctx.textBaseline = "top";
    ICONES.forEach(([nom, im], i) => {
      const cx = ex + cw * (i % cols) + cw / 2, cy = ey + 12 + rh * Math.floor(i / cols);
      const choisi = pc.choisi && nom === T.fichier;
      if (nom === T.fichier) pc.posFichier = [cx, cy + ih / 2];
      ctx.drawImage(im, Math.round(cx - 8 * icone), cy, 16 * icone, ih);
      ctx.font = `500 11px "Inter Jeu", system-ui, sans-serif`;
      couper(nom, cw - 8).forEach((l, k) => {
        const tw = ctx.measureText(l).width;
        if (choisi) { ctx.fillStyle = "#1d4fd8"; ctx.fillRect(cx - tw / 2 - 3, cy + ih + 4 + k * 13, tw + 6, 13); }
        ctx.textAlign = "center";
        if (!choisi) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillText(l, cx + 1, cy + ih + 5 + k * 13); }
        ctx.fillStyle = "#fff";
        ctx.fillText(l, cx, cy + ih + 4 + k * 13);
      });
    });
    if (pc.fenetre > 0) dessinerFenetre(ex, ey, ew, eh - 18);
    const [px, py] = pc.curseurPx || [ex + ew * 0.8, ey + eh * 0.75];
    ctx.drawImage(CURSEUR, Math.round(px), Math.round(py), 24, 34);
    if (pc.clic > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${pc.clic})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 14 * (1.2 - pc.clic), 0, 7); ctx.stroke();
    }
    ctx.restore();
    pc.zone = { ex, ey, ew, eh };
  }
  function dessinerFenetre(ex, ey, ew, eh) {
    const s = 0.6 + 0.4 * pc.fenetre;
    const fw = (ew - 12) * s, fh = (eh - 12) * s;
    const fx = ex + (ew - fw) / 2, fy = ey + (eh - fh) / 2;
    ctx.globalAlpha = Math.min(1, pc.fenetre * 1.5);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(fx + 4, fy + 4, fw, fh);
    ctx.fillStyle = "#f7f7f4"; ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = "#1f6b3a"; ctx.fillRect(fx, fy, fw, 18);
    ctx.font = `700 10px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(T.fichier, fx + 6, fy + 9);
    ctx.fillStyle = "#d9534f"; ctx.fillRect(fx + fw - 16, fy + 3, 12, 12);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("×", fx + fw - 10, fy + 9);
    if (pc.fenetre < 1) { ctx.globalAlpha = 1; return; }
    // tableau : les deux scores, en compteurs
    const tx = fx + 6, tw = fw - 12, lh = Math.min(26, Math.max(18, fh * 0.09));
    let y = fy + 26;
    const c2 = tw * 0.62;
    ctx.fillStyle = "#dfe6dc"; ctx.fillRect(tx, y, tw, lh);
    ctx.fillStyle = "#24352a"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = `700 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText("Indicateur", tx + 4, y + lh / 2); ctx.textAlign = "right"; ctx.fillText("Points", tx + tw - 4, y + lh / 2);
    y += lh;
    const lignes = [[T.ligne_ca, pc.ca, SCORES.ca], [T.ligne_amb, pc.amb, SCORES.amb]];
    lignes.forEach(([nom, v, cible], i) => {
      if (i >= pc.lignes) return;
      ctx.fillStyle = i % 2 ? "#f0f2ee" : "#fff"; ctx.fillRect(tx, y, tw, lh);
      ctx.fillStyle = "#22262c"; ctx.textAlign = "left";
      ctx.font = `500 ${lh > 22 ? 13 : 11}px "Inter Jeu", system-ui, sans-serif`;
      ctx.fillText(nom, tx + 4, y + lh / 2, c2 - 6);
      ctx.textAlign = "right";
      ctx.font = `700 ${lh > 22 ? 15 : 13}px "Inter Jeu", system-ui, sans-serif`;
      ctx.fillStyle = Math.round(v) === cible ? "#1f8a3a" : "#22262c";
      ctx.fillText(String(Math.round(v)), tx + tw - 4, y + lh / 2);
      y += lh;
    });
    ctx.strokeStyle = "#b8c0b4"; ctx.lineWidth = 1;
    const nl = 1 + Math.min(pc.lignes, 2);
    ctx.strokeRect(tx + 0.5, fy + 26.5, tw - 1, lh * nl - 1);
    ctx.beginPath(); ctx.moveTo(tx + c2 + 0.5, fy + 26); ctx.lineTo(tx + c2 + 0.5, fy + 26 + lh * nl); ctx.stroke();
    if (pc.courbe <= 0) { ctx.globalAlpha = 1; return; }
    // graphique du matin (la dégringolade), puis la remontée en flèche
    const gy = y + 12, gh = fy + fh - gy - 8, gx = tx + 22, gw = tw - 28;
    if (gh < 40) { ctx.globalAlpha = 1; return; }
    ctx.fillStyle = "#22262c"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = `700 11px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText(T.graphique, tx + tw / 2, gy);
    const py0 = gy + 16, ph = gh - 30;
    ctx.fillStyle = "#fff"; ctx.fillRect(gx, py0, gw, ph);
    ctx.strokeStyle = "#e2e5e0";
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(gx, py0 + ph * k / 4 + 0.5); ctx.lineTo(gx + gw, py0 + ph * k / 4 + 0.5); ctx.stroke(); }
    ctx.strokeStyle = "#555"; ctx.beginPath(); ctx.moveTo(gx + 0.5, py0); ctx.lineTo(gx + 0.5, py0 + ph + 0.5); ctx.lineTo(gx + gw, py0 + ph + 0.5); ctx.stroke();
    ctx.font = `500 9px "Inter Jeu", system-ui, sans-serif`; ctx.fillStyle = "#555"; ctx.textBaseline = "middle";
    ctx.textAlign = "right"; ctx.fillText("€", gx - 4, py0 + 6);
    ctx.textAlign = "center";
    const MOIS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
    MOIS.forEach((m, i) => ctx.fillText(m, gx + gw * (i + 0.5) / 12, py0 + ph + 8));
    const V = [0.35, 0.3, 0.38, 0.33, 0.4, 0.36, 0.45, 0.55, 0.7, 0.92, 1.12];
    const n = V.length, t = pc.courbe * (n - 1);
    ctx.save(); ctx.beginPath(); ctx.rect(gx, py0 - 30, gw + 6, ph + 50); ctx.clip();
    ctx.strokeStyle = "#d42a22"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    const X = (i) => gx + gw * (i + 0.5) / 12, Y = (v) => py0 + ph * v;
    for (let i = 0; i <= Math.floor(t); i++) { if (i) ctx.lineTo(X(i), Y(V[i])); else ctx.moveTo(X(i), Y(V[i])); }
    const i0 = Math.floor(t), f = t - i0;
    if (i0 < n - 1) ctx.lineTo(X(i0 + f), Y(V[i0] + (V[i0 + 1] - V[i0]) * f));
    ctx.stroke();
    if (pc.remontee > 0) {
      // décembre : flèche verte qui sort par le haut
      const x0 = X(n - 1), y0 = Y(V[n - 1]), x1 = X(n), y1 = py0 - 24;
      const xa = x0 + (x1 - x0) * pc.remontee, ya = y0 + (y1 - y0) * pc.remontee;
      ctx.strokeStyle = "#1f9a43"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xa, ya); ctx.stroke();
      const ang = Math.atan2(ya - y0, xa - x0);
      ctx.fillStyle = "#1f9a43";
      ctx.beginPath(); ctx.moveTo(xa + Math.cos(ang) * 8, ya + Math.sin(ang) * 8);
      ctx.lineTo(xa + Math.cos(ang + 2.4) * 9, ya + Math.sin(ang + 2.4) * 9);
      ctx.lineTo(xa + Math.cos(ang - 2.4) * 9, ya + Math.sin(ang - 2.4) * 9); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------------- carte ----------------
  let montrerBieres = false;
  // la 2CV remise à neuf par Guillaume (scène après le générique) ; étincelles du coup de baguette
  const deuxCv = { neuve: false, etincelles: [], flash: 0 };
  const rectAG = (nom) => AG.rects[nom];
  function dessinerAG(nom, x, y) {
    const [sx, sy, w, h] = rectAG(nom);
    ctx.drawImage(imAG, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
    return [x, y, w, h];
  }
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
  function dessinerMagie() {
    for (let i = deuxCv.etincelles.length - 1; i >= 0; i--) {
      const e = deuxCv.etincelles[i], k = (temps - e.t0) / e.vie;
      if (k >= 1) { deuxCv.etincelles.splice(i, 1); continue; }
      if (k < 0) continue;
      const x = Math.round(e.x + e.vx * k), y = Math.round(e.y + e.vy * k - 14 * k * k);
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = e.c;
      const r = k < 0.5 ? 2 : 1;
      ctx.fillRect(x - r, y, 2 * r + 1, 1); ctx.fillRect(x, y - r, 1, 2 * r + 1);
    }
    ctx.globalAlpha = 1;
    if (deuxCv.flash > temps) {
      ctx.globalAlpha = Math.min(1, (deuxCv.flash - temps) / 0.3) * 0.8;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(CV_RDC[0] + 48, CV_RDC[1] + 110, 70, 130, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // rayonnages vidés par le colosse du niveau 10 (comme sa fin : 85 % des cases vides)
  function dessinerRayonnage(r, i) {
    const [l, t, rr, b, h] = r, f = 0.85;
    let row = 0;
    for (let yy = b - h + 2; yy < b - 2; yy += 7, row++)
      for (let x = l + 2, k = 0; x < rr - 3; x += 7, k++)
        if (alea(i * 100 + row * 20 + k) < f) { ctx.fillStyle = "#4c5058"; ctx.fillRect(x, yy, Math.min(7, rr - 2 - x), 6); }
    for (let x = l + 2, k = 0; x < rr - 3; x += 7, k++)
      if (alea(i * 100 + 90 + k) < f) { ctx.fillStyle = "#9a9ea6"; ctx.fillRect(x, t - h + 2, Math.min(7, rr - 2 - x), b - t - 3); }
    return null;
  }
  function dessinerLyra(a) {
    const tr = a.crocs > temps ? (Math.floor(temps * 28) % 2 ? 1 : -1) : 0;
    const px = Math.round(a.x) - LY_PX + tr, py = Math.round(a.y) - LY_PY;
    if (a.crocs > temps)                                            // grogne : gueule ouverte
      ctx.drawImage(imLyraCrocs, (Math.floor(temps * 8) % 2) * LY_W, LIGNES[a.dir] * LY_H, LY_W, LY_H, px, py, LY_W, LY_H);
    else {
      const col = a.chemin.length ? CYCLE[Math.floor(a.anim) % 4] : 0;
      ctx.drawImage(imLyra, col * LY_W, LIGNES[a.dir] * LY_H, LY_W, LY_H, px, py, LY_W, LY_H);
    }
    return [px, py, LY_W, LY_H];
  }
  function dessinerActeur(a) {
    if (a.num === LYRA) return dessinerLyra(a);
    const tr = a.tremble > 0 ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const px = Math.round(a.x) - PIED_X + tr, py = Math.round(a.y) - PIED_Y;
    ctx.globalAlpha = a.alpha;
    if (a.dodo) ctx.drawImage(imDodo, (Math.floor(temps / 0.96) % 2) * SPR_W, 0, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
    else if (a.geste && imActions[a.num]) ctx.drawImage(imActions[a.num], SPR_W, LIGNES[a.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
    else if (a.somnambule) {
      const bob = a.chemin.length ? Math.round(Math.sin(a.anim * 1.6)) : 0;
      ctx.drawImage(imAction3, SPR_W, LIGNES[a.dir] * SPR_H, SPR_W, SPR_H, px, py + bob, SPR_W, SPR_H);
    } else {
      const col = a.chemin.length ? CYCLE[Math.floor(a.anim) % 4] : 0;
      ctx.drawImage(planches[a.num - 1], col * SPR_W, LIGNES[a.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
    }
    ctx.globalAlpha = 1;
    if ((a.dodo || a.somnambule) && a.visible) ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, px + dodoZz[0], py + dodoZz[1], 16, 16);
    return [px, py, SPR_W, SPR_H];
  }
  // décor et personnages de la carte du RDC, en px de carte (transformation déjà posée)
  function dessinerMonde(sansBulles) {
    const d = carte.d;
    ctx.drawImage(carte.imCarte, 0, 0);
    if (!deuxCv.neuve) { ctx.drawImage(imGarage, ...GARAGE_VIDE); dessinerFlaque(); }
    {                                            // flaque de Lyra (niveau 3), toujours sur le seuil
      ctx.fillStyle = "rgba(236, 214, 84, .78)";
      ctx.beginPath(); ctx.ellipse(198, 1932, 11, 4.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255, 246, 190, .7)";
      ctx.fillRect(193, 1930, 3, 1);
    }
    if (montrerBieres) {
      for (const [x, y] of BIERES) dessinerAG("bouteille", x, y);
      dessinerAG("pack", ...PACK_TABLE);
    }
    const ents = deuxCv.neuve ? [] : [{ y: CV_RDC[1] + 240, dessin: () => dessinerAG("deux_cv_cabossee", CV_RDC[0], CV_RDC[1]) }];
    RAYONNAGES.forEach((r, i) => ents.push({ y: r[3], dessin: () => dessinerRayonnage(r, i) }));
    for (const a of acteurs) if (a.visible) ents.push({ y: a.y, dessin: () => dessinerActeur(a) });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const r = e.dessin();
      if (!r) continue;
      const [px, py, w, h] = r;
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x === 388 && y === 1652 && !deuxCv.neuve) continue;      // la 2CV de la carte : remplacée (sauf remise à neuf)
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(carte.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    for (const g of gouttes) ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
    dessinerMagie();
    for (const c of coeurs) {
      ctx.globalAlpha = Math.min(1, (c.vie - c.t) * 2);
      ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    }
    ctx.globalAlpha = 1;
    if (!sansBulles) majBulles();
  }
  function dessinerCarte() {
    const e = echelleCarte;
    const camX = Math.round(cam.x * e) / e, camY = Math.round(cam.y * e) / e;
    const t = ctx.getTransform();
    ctx.setTransform(e, 0, 0, e, -camX * e + t.e, -camY * e + t.f);
    dessinerMonde(false);
  }

  // ---------------- dézoom : de la carte à la Bretagne ----------------
  // monde : mètres, x vers l'est, y vers le sud, origine sur la 2CV ; la carte du jeu y est tournée de 180°
  const versMonde = (gx, gy) => [-(gx - G0[0]) / M, -(gy - G0[1]) / M];
  function projeter(lon, lat) {
    const R = 6378137, [lon0, lat0] = DZ.bureau, c = Math.cos(lat0 * Math.PI / 180);
    const merc = (l) => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360));
    return [R * (lon - lon0) * Math.PI / 180 * c, -R * (merc(lat) - merc(lat0)) * c];
  }
  const dz = { actif: false, u: 0, z: 1, phi: Math.PI, c: [0, 0], z0: 1, z1: 1, c0: [0, 0], c1: [0, 0], tete: [0, 0],
    echos: [], prochainEcho: 0, sombre: 0, cri: 0, criAlpha: 1, marqueur: 0, jeu: 1 };
  const DUREE_DEZOOM = 7.5;
  function preparerDezoom(arnaud) {
    const [vueW, vueH] = vue();
    const k = echelleCarte;                                          // px d'écran (appareil) par px de carte
    dz.z0 = k * M;
    dz.c0 = versMonde(cam.x + vueW / 2, cam.y + vueH / 2);
    dz.c1 = projeter(-3.0, 48.15);                                  // milieu de la Bretagne
    // vue finale : 360 km de large, sans sortir de la carte redessinée
    const br = DZ.couches[DZ.couches.length - 1];
    const bx0 = br.coin[0], by0 = br.coin[1], bx1 = bx0 + br.w * br.m_px, by1 = by0 + br.h * br.m_px;
    dz.z1 = Math.max(ecran.width / 360000, ecran.width / (2 * Math.min(dz.c1[0] - bx0, bx1 - dz.c1[0])) * 1.02,
      ecran.height / (2 * Math.min(dz.c1[1] - by0, by1 - dz.c1[1])) * 1.02);
    dz.tete = versMonde(arnaud.x, arnaud.y - 60);
    dz.arnaud = versMonde(arnaud.x, arnaud.y - 30);              // centre des ondes du cri
    Object.assign(dz, { u: 0, z: dz.z0, phi: Math.PI, c: dz.c0.slice(), echos: [], prochainEcho: 0, sombre: 0, cri: 1,
      criAlpha: 1, marqueur: 0, jeu: 1, actif: true });
  }
  function majDezoom(dt) {
    if (!dz.actif) return;
    dz.u = Math.min(1, dz.u + dt / DUREE_DEZOOM);
    const u = dz.u, e = u * u * (3 - 2 * u);
    dz.z = Math.exp(Math.log(dz.z0) + (Math.log(dz.z1) - Math.log(dz.z0)) * e);
    dz.phi = Math.PI * (1 - lisse(0.08, 0.72, u));
    const w = (1 / dz.z - 1 / dz.z0) / (1 / dz.z1 - 1 / dz.z0);
    dz.c = [dz.c0[0] + (dz.c1[0] - dz.c0[0]) * w, dz.c0[1] + (dz.c1[1] - dz.c0[1]) * w];
    dz.jeu = 1 - lisse(1.6, 3.2, dz.z0 / dz.z);
    dz.cri = 1 - 0.55 * lisse(0, 0.8, u);
    dz.criAlpha = 1 - lisse(0.8, 0.96, u);
    dz.marqueur = lisse(0.3, 0.6, 1 - dz.jeu);
    if (u < 0.82 && temps >= dz.prochainEcho) {
      dz.prochainEcho = temps + 0.55;
      dz.echos.push({ t0: temps, n: dz.echos.length });
    }
  }
  function versEcran(p) {
    const dx = p[0] - dz.c[0], dy = p[1] - dz.c[1], c = Math.cos(dz.phi), s = Math.sin(dz.phi);
    return [ecran.width / 2 + dz.z * (c * dx - s * dy), ecran.height / 2 + dz.z * (s * dx + c * dy)];
  }
  // part de l'écran couverte par une couche : distance du centre de la vue au bord de la couche / demi-diagonale
  function couverture(x0, y0, x1, y1) {
    const d = Math.min(dz.c[0] - x0, x1 - dz.c[0], dz.c[1] - y0, y1 - dz.c[1]);
    return Math.max(0, d) * dz.z / (Math.hypot(ecran.width, ecran.height) / 2);
  }
  function dessinerDezoom() {
    const W = ecran.width, H = ecran.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#4a5d98"; ctx.fillRect(0, 0, W, H);
    const pose = () => {
      ctx.setTransform(1, 0, 0, 1, W / 2, H / 2);
      ctx.rotate(dz.phi);
      ctx.scale(dz.z, dz.z);
      ctx.translate(-dz.c[0], -dz.c[1]);
    };
    // couches de la plus large à la plus fine ; une couche fine s'efface quand elle ne couvre plus l'écran
    const C = DZ.couches;
    let google = 0;
    for (let i = C.length - 1; i >= 0; i--) {
      const L = C[i];
      const x0 = L.coin[0], y0 = L.coin[1], x1 = x0 + L.w * L.m_px, y1 = y0 + L.h * L.m_px;
      const a = i === C.length - 1 ? 1 : lisse(0.55, 1.0, couverture(x0, y0, x1, y1));
      if (a <= 0.01) continue;
      if (L.google) google = Math.max(google, a);
      pose();
      ctx.globalAlpha = a;
      ctx.imageSmoothingEnabled = dz.z * L.m_px < 1.5;
      ctx.drawImage(imDezoom, L.x, L.y, L.w, L.h, x0, y0, x1 - x0, y1 - y0);
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    // la carte du jeu (garage, Arnaud) par-dessus, tournée de 180° dans le monde
    if (dz.jeu > 0.01) {
      pose();
      ctx.scale(-1 / M, -1 / M);
      ctx.translate(-G0[0], -G0[1]);
      ctx.globalAlpha = dz.jeu;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, carte.d.largeur, carte.d.hauteur); ctx.clip();
      dessinerMonde(true);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // assombrissement pour le générique
    if (dz.sombre > 0) { ctx.fillStyle = `rgba(8,10,20,${dz.sombre})`; ctx.fillRect(0, 0, W, H); }
    const [bx, by] = versEcran([0, 0]);
    // marqueur clignotant sur le bureau
    if (dz.marqueur > 0 && Math.floor(temps * 3) % 2 === 0) {
      const s = Math.round(4 * dpr);
      ctx.globalAlpha = dz.marqueur;
      ctx.fillStyle = "#fff"; ctx.fillRect(Math.round(bx - s / 2) - dpr, Math.round(by - s / 2) - dpr, s + 2 * dpr, s + 2 * dpr);
      ctx.fillStyle = "#e0262b"; ctx.fillRect(Math.round(bx - s / 2), Math.round(by - s / 2), s, s);
      ctx.globalAlpha = 1;
    }
    // échos du cri : un « AAAH ! » de plus en plus petit qui s'éloigne, avec une onde partie d'Arnaud
    const [ox, oy] = versEcran(dz.arnaud || [0, 0]);
    for (let i = dz.echos.length - 1; i >= 0; i--) {
      const e = dz.echos[i], t = temps - e.t0;
      if (t > 1.4) { dz.echos.splice(i, 1); continue; }
      const al = 1 - t / 1.4, r = (24 + t * 150) * dpr, ang = e.n * 2.4 - 0.6;
      ctx.globalAlpha = al * 0.5;
      ctx.strokeStyle = "#fff2d0"; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.arc(ox, oy, r, 0, 7); ctx.stroke();
      ctx.globalAlpha = al;
      const taille = Math.max(9, 18 - e.n * 0.9) * dpr;
      ctx.font = `700 ${Math.round(taille)}px "Pixelify Sans", system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const x = ox + Math.cos(ang) * r, y = oy + Math.sin(ang) * r;
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "#20140c"; ctx.strokeText(T.echo, x, y);
      ctx.fillStyle = "#fff2d0"; ctx.fillText(T.echo, x, y);
    }
    ctx.globalAlpha = 1;
    // le cri d'Arnaud, en grande bulle accrochée à sa tête
    if (dz.criAlpha > 0.01) {
      const [hx, hy] = versEcran(dz.tete);
      const taille = Math.round(24 * dpr * dz.cri);
      ctx.font = `700 ${taille}px "Pixelify Sans", system-ui, sans-serif`;
      const tw = ctx.measureText(T.aaah).width, pad = 10 * dpr * dz.cri, bw = tw + 2 * pad, bh = taille * 1.5;
      const x = Math.max(6 * dpr, Math.min(W - bw - 6 * dpr, hx - bw / 2)), y = Math.max(50 * dpr, hy - bh - 14 * dpr * dz.cri);
      ctx.globalAlpha = dz.criAlpha;
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x + 3 * dpr, y + 3 * dpr, bw, bh);
      ctx.fillStyle = "#fff2d0"; ctx.fillRect(x, y, bw, bh);
      ctx.strokeStyle = "#20140c"; ctx.lineWidth = 2 * dpr; ctx.strokeRect(x, y, bw, bh);
      const qx = Math.max(x + 10 * dpr, Math.min(x + bw - 10 * dpr, hx));
      ctx.beginPath(); ctx.moveTo(qx - 7 * dpr, y + bh); ctx.lineTo(qx, y + bh + 9 * dpr * dz.cri); ctx.lineTo(qx + 7 * dpr, y + bh);
      ctx.fillStyle = "#20140c"; ctx.fill();
      ctx.fillStyle = "#20140c"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(T.aaah, x + bw / 2, y + bh / 2 + dpr);
      ctx.globalAlpha = 1;
    }
    ui.attribution.classList.toggle("visible", google > 0.15 && dz.actif);
  }

  // ---------------- boucle ----------------
  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE * PARTIE.pas();   // 0 en pause
    avant = t;
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i](temps)) anims.splice(i, 1);
    if (secousse > 0) secousse = Math.max(0, secousse - dt);
    avancerDialogue(dt);
    if (plan === "carte" || plan === "dezoom") { majActeurs(dt); majGouttes(dt); majCoeurs(dt); }
    if (plan === "carte") majCamera(dt);
    if (plan === "dezoom") majDezoom(dt);
    verifierAttentes();
    dessiner();
    requestAnimationFrame(boucle);
  }

  // ---------------- séquences ----------------
  async function sceneHorloge() {
    plan = "horloge"; noir = 1;
    await attendre(0.6);
    await fondre(0, 2.2);
    await animer({ get v() { return texteHorloge; }, set v(x) { texteHorloge = x; } }, "v", 1, 1);
    await attendre(2.2);
    await fondre(1, 1);
  }

  const etageEsc = () => [carte.d.escalier.x + 10, carte.d.escalier.y + 6];
  function initCarte() {
    plan = "carte";
    acteurs.length = 0;
    gouttes.length = 0;
    coeurs.length = 0;
    for (const [num, [niveau, p]] of Object.entries(BUREAUX)) {
      const [x, y] = niveau === "rdc" ? libre(...p) : etageEsc();
      const a = placer(+num, x, y, "bas", niveau === "rdc");
      a.niveau = niveau;
      a.bureau = niveau === "rdc" ? [x, y] : null;
    }
    acteur(7).dir = "haut"; acteur(6).dir = "haut"; acteur(9).dir = "haut"; acteur(13).dir = "haut";
    const ar = acteur(ARNAUD);
    const [dx, dy] = libre(...DEHORS);
    Object.assign(ar, { x: dx, y: dy, dir: "haut", visible: true });
    const ad = acteur(ADELSON);
    Object.assign(ad, { somnambule: true, vitesse: 0.55 });
    const ly = placer(LYRA, ...libre(...LYRA_BUREAU), "droite");
    Object.assign(ly, { niveau: "rdc", tete: 30, crocs: 0 });
  }
  const place = (num) => {
    if (num === LYRA) return libre(...LYRA_REUNION);
    for (const [y, nums] of RANGS) {
      const i = nums.indexOf(num);
      if (i >= 0) { const pas = 38, x0 = 288 - (nums.length - 1) * pas / 2; return libre(x0 + i * pas, y); }
    }
    return null;
  };
  async function venir(a, retard) {
    await attendre(retard);
    if (a.niveau === "etage") {
      Object.assign(a, { x: etageEsc()[0], y: etageEsc()[1], visible: true, alpha: 0 });
      animer(a, "alpha", 1, 0.3);
    } else a.visible = true;
    await marcher(a, place(a.num), { dirFin: "bas" });
    a.place = true;
    if (a.num === ADELSON) Object.assign(a, { somnambule: false, dodo: true });
  }
  function reunionDirecte() {
    initCarte();
    for (const a of acteurs) {
      if (a.num === ARNAUD) { const [x, y] = libre(...ARNAUD_REUNION); Object.assign(a, { x, y, dir: "haut" }); }
      else { const [x, y] = place(a.num); Object.assign(a, { x, y, dir: "bas", place: true }); }
      a.visible = true; a.alpha = 1;
    }
    Object.assign(acteur(ADELSON), { somnambule: false, dodo: true });
    cam.suit = null; cam.cible = CAM_REUNION; cam.droiteMax = Infinity; cam.saut = true; majCamera(0);
  }

  async function sceneArrivee() {
    initCarte();
    const ar = acteur(ARNAUD), ly = acteur(LYRA);
    // Lyra attendait dehors : elle entre sur les talons d'Arnaud, le double et file rejoindre Chrystelle
    Object.assign(ly, { x: DEHORS[0] + 10, y: DEHORS[1] + 16, dir: "haut" });
    cam.suit = ar; cam.droiteMax = DROITE_MAX_ARRIVEE; cam.saut = true; majCamera(0);
    await fondre(0, 0.8);
    const lyra = attendre(0.35).then(() => {
      ly.vitesse = 2.2;
      dire(ly, T.lyra_entre, 1.2);
      return marcher(ly, libre(...LYRA_BUREAU), { dirFin: "droite" });
    }).then(() => { ly.vitesse = 1; });
    await marcher(ar, libre(...DANS_ENTREE), { dirFin: "haut" });
    await attendre(0.2);
    await dire(ar, T.chien, 2.2, "pensee");
    await attendre(0.2);
    ar.dir = "bas";                                   // il se retourne vers la flaque de Lyra, sur le seuil
    await dire(ar, T.flaque, 2.2, "pensee");
    await attendre(0.2);
    ar.dir = "droite";
    await dire(ar, T.odeur[0], 2.4, "pensee");
    ar.dir = "haut";
    await dire(ar, T.odeur[1], 2.2, "pensee");
    await lyra;
    await marcher(ar, libre(...ARNAUD_REUNION), { dirFin: "haut" });
    cam.droiteMax = Infinity;
    secousse = 0.6;
    dire(ar, T.cri_reunion, 1.8, "cri");
    await attendre(0.4);
    cam.suit = null; cam.cible = CAM_REUNION;
    const ordre = { 10: 0.2, 9: 0.4, [LYRA]: 0.55, 6: 0.7, 8: 1.2, 7: 1.4, 13: 1.0, 12: 1.6, 14: 2.1, 1: 2.6, 4: 3.1, 11: 3.6, 5: 4.1, 2: 4.6, 3: 5.4 };
    await Promise.all(Object.entries(ordre).map(([n, r]) => venir(acteur(+n), r)));
    await attendre(0.6);
  }

  function effetsApres(r) {
    const e = r.apres;
    if (!e) return;
    (e.bulles || []).forEach(([n, texte], i) => attendre(i * 0.9).then(() => dire(acteur(n), texte, 2, "petite")).catch(() => {}));
    (e.frissons || []).forEach((n) => { acteur(n).tremble = 1.8; });
    (e.sueur || []).forEach((n) => { acteur(n).sueur = temps + 2.6; });
    if (e.coeurs) { coeursDe = e.coeurs.map(acteur); coeursJusqua = temps + 3.2; }
    if (e.grogne) {                                                 // Lyra grogne, Arnaud prend peur
      const ly = acteur(LYRA), ar = acteur(ARNAUD);
      ly.dir = "bas"; ly.crocs = temps + 2.4;
      exprDroite[LYRA] = "colere";
      dire(ly, e.grogne, 2.4);
      SONS.jouer("chien_grogne");
      attendre(0.5).then(() => { ar.tremble = 1.6; ar.sueur = temps + 2.4; }).catch(() => {});
    }
  }
  async function sceneReunion() {
    await repliques(T.reunion, (r) => {
      if (r.qui !== ARNAUD) {
        const a = acteur(r.qui);
        if (r.sueur) a.sueur = temps + 60;
        if (!a.dodo) a.tremble = r.sueur ? 2.5 : 0;
      }
    }, (r) => {
      if (r.qui !== ARNAUD) acteur(r.qui).sueur = 0;
      effetsApres(r);
    });
    fermerDialogue();
    // Arnaud part voir les chiffres ; soulagement derrière lui
    const ar = acteur(ARNAUD);
    const trajet = marcher(ar, libre(...ARNAUD_BUREAU), { dirFin: "haut" });
    await attendre(1.4);
    for (const [n, texte] of T.soulagement) { dire(acteur(n), texte, 1.8, "petite"); await attendre(0.9); }
    await trajet;
    await attendre(0.4);
    await fondre(1, 0.8);
  }

  async function sceneChiffres() {
    plan = "ecran"; noir = 1;
    cacherBulles();
    Object.assign(pc, { clic: 0, choisi: false, fenetre: 0, lignes: 0, ca: 0, amb: 0, courbe: 0, remontee: 0, curseurPx: null });
    dessiner();
    const z = pc.zone;
    pc.curseurPx = [z.ex + z.ew * 0.8, z.ey + z.eh * 0.75];
    await fondre(0, 0.8);
    await repliques(T.ecran_avant);
    fermerDialogue();
    await animer(pc, "curseurPx", [pc.posFichier[0] + 2, pc.posFichier[1] + 4], 1.2);
    for (let k = 0; k < 2; k++) {
      pc.clic = 1; pc.choisi = true;
      SONS.clic();
      await animer(pc, "clic", 0, 0.18, false);
      await attendre(0.06);
    }
    await animer(pc, "curseurPx", [z.ex + z.ew * 0.55, z.ey + z.eh - 14], 0.5);
    await animer(pc, "fenetre", 1, 0.3);
    pc.lignes = 1;
    await animer(pc, "ca", SCORES.ca, 1.6);
    await attendre(0.4);
    pc.lignes = 2;
    await animer(pc, "amb", SCORES.amb, 1.6);
    await attendre(0.5);
    await animer(pc, "courbe", 1, 1.6, false);
    await animer(pc, "remontee", 1, 0.7);
    await attendre(0.6);
    // « Mais quelle bande de… GÉNIES ! » : le thème final, jusqu'au bout
    await repliques(T.ecran_apres, (r) => { if (r === T.ecran_apres[T.ecran_apres.length - 1]) SONS.musique("theme_final", { fondu: 0.8, reprise: false }); });
    fermerDialogue();
    await fondre(1, 0.8);
  }

  function pauseDirecte() {
    reunionDirecte();
    const ar = acteur(ARNAUD);
    Object.assign(ar, { x: ARNAUD_BUREAU[0], y: ARNAUD_BUREAU[1] });
  }
  async function scenePause() {
    plan = "carte";
    const ar = acteur(ARNAUD);
    cam.suit = ar; cam.saut = true; majCamera(0);
    await fondre(0, 0.8);
    await marcher(ar, libre(...ARNAUD_REUNION), { dirFin: "haut" });
    cam.suit = null; cam.cible = CAM_REUNION;
    secousse = 0.6;
    await dire(ar, T.cri_pause, 2.2, "cri");
    // ruée vers la salle de pause ; Adelson suit en somnambule
    montrerBieres = true;
    const ad = acteur(ADELSON);
    Object.assign(ad, { dodo: false, somnambule: true, vitesse: 0.55 });
    const ruee = AUTOUR.map(([n, x, y, dir], i) => attendre(i * 0.12).then(() => {
      const a = acteur(n);
      a.vitesse = n === ADELSON ? 0.55 : 1.5;
      return marcher(a, libre(x, y), { dirFin: dir }).then(() => {
        a.vitesse = 1;
        if (n === ADELSON) Object.assign(a, { somnambule: false, dodo: true });
      });
    }));
    const ly = acteur(LYRA);
    ruee.push(attendre(0.5).then(() => { ly.vitesse = 1.5; return marcher(ly, libre(...LYRA_PAUSE), { dirFin: "droite" }); })
      .then(() => { ly.vitesse = 1; }));
    await attendre(1.2);
    cam.suit = ar;
    await marcher(ar, libre(...ARNAUD_PAUSE), { dirFin: "haut" });
    await Promise.all(ruee);
    cam.suit = null; cam.cible = CAM_PAUSE;
    await attendre(0.6);
    await repliques(T.tournee);
    fermerDialogue();
    await dire(acteur(T.mm_michel[0]), T.mm_michel[1], 1.8, "pensee");     // il les a déjà rétablis (niveau 8)
    for (const [n, texte] of T.bulles_pause) { dire(acteur(n), texte, 1.6, "petite"); await attendre(0.35); }
    await attendre(1.2);
    for (const [n, texte] of T.trottinette) await dire(acteur(n), texte, n === 11 ? 2.2 : 1.4);   // niveau 7
    await dire(acteur(T.pack_fini[0]), T.pack_fini[1], 2.6);
    ar.dir = "haut";
    await dire(ar, T.reserve, 2.4);
  }

  function garageDirect() {
    pauseDirecte();
    montrerBieres = true;
    for (const [n, x, y, dir] of AUTOUR) {
      const a = acteur(n), [lx, ly] = libre(x, y);
      Object.assign(a, { x: lx, y: ly, dir, visible: true });
    }
    const ar = acteur(ARNAUD), [x, y] = libre(...ARNAUD_PAUSE);
    Object.assign(ar, { x, y, dir: "haut" });
    const ly = acteur(LYRA), [lx, ly2] = libre(...LYRA_PAUSE);
    Object.assign(ly, { x: lx, y: ly2, dir: "droite" });
  }
  async function sceneGarage() {
    plan = "carte";
    const ar = acteur(ARNAUD);
    cam.suit = ar;
    if (noir > 0) { cam.saut = true; majCamera(0); await fondre(0, 0.6); }
    ar.vitesse = 1.4;                                               // pressé d'aller chercher les bières
    const trajet = marcher(ar, libre(...DEVANT_2CV), { dirFin: "droite" }).then(() => { ar.vitesse = 1; });
    await trajet;
    await attendre(0.5);
    // « Ma 2CV ?!?! » : cri, vignette du portrait surpris
    secousse = 0.5;
    ar.tremble = 1.2;
    portraitStyle(ui.vignette, portraits[ARNAUD - 1], colExpr("surprise"), Math.max(1, kPortrait() - 1));
    ui.vignette.hidden = false;
    SONS.jouer("alerte");
    await dire(ar, T.ma_2cv, 2.2, "cri");
    await attendre(0.4);
    ui.vignette.hidden = true;
  }

  function dezoomDirect() {
    garageDirect();
    const ar = acteur(ARNAUD), [x, y] = libre(...DEVANT_2CV);
    Object.assign(ar, { x, y, dir: "droite" });
    cam.suit = ar; cam.saut = true; plan = "carte"; majCamera(0);
  }
  async function sceneDezoom() {
    const ar = acteur(ARNAUD);
    cacherBulles();
    preparerDezoom(ar);
    plan = "dezoom";
    noir = 0;
    secousse = 1.2;
    SONS.jouer("cri_arnaud");
    await quand(() => dz.u >= 1);
    dz.actif = false;
    ui.attribution.classList.remove("visible");
  }

  // ---------------- générique ----------------
  const montrer = (el, oui) => el.classList.toggle("visible", oui);
  function carteGenerique(im, col, nom) {
    // la carte se pose sous le titre (logo + « Une journée ordinaire »), et le portrait rapetisse s'il manque de place
    const cadre = ui.gen.carte.parentElement.getBoundingClientRect();
    const bas = ui.gen.titre.getBoundingClientRect().bottom - cadre.top;
    const haut = Math.max(bas + 22, cadre.height * 0.34);
    ui.gen.carte.style.top = `${Math.round(haut)}px`;
    const place = Math.floor((cadre.height - haut - 64) / 81);
    const k = Math.max(1, Math.min(3, Math.floor((largeur - 60) / 64 / 1.6), place));
    portraitStyle(ui.gen.portrait, im, col, k);
    ui.gen.nom.textContent = nom;
  }
  async function sceneGenerique() {
    plan = "dezoom";
    if (!dz.z1 || dz.u < 1) {                                       // arrivée directe : vue finale
      preparerDezoom(acteur(ARNAUD) || { x: G0[0], y: G0[1] });
      dz.u = 1; dz.actif = true; majDezoom(0); dz.actif = false; dz.echos.length = 0;
      noir = 1; await fondre(0, 0.6);
    }
    await animer(dz, "sombre", 0.6, 1.4);
    const [titre, sous] = T.titre;
    const b = ui.gen.titre.querySelector("b");
    if (logoECB) { b.replaceChildren(logoECB); b.classList.add("logo"); b.setAttribute("aria-label", titre); }
    else b.textContent = titre;
    ui.gen.titre.querySelector("span").textContent = sous;
    montrer(ui.gen.titre, true);
    await attendre(2.4);
    for (const l of T.credits) {
      ui.gen.ligne.textContent = l;
      montrer(ui.gen.ligne, true);
      await attendre(2.2);
      montrer(ui.gen.ligne, false);
      await attendre(0.6);
    }
    const carteSuivante = async (im, col, nom, duree = 1.9) => {
      carteGenerique(im, col, nom);
      montrer(ui.gen.carte, true);
      await attendre(duree);
      montrer(ui.gen.carte, false);
      await attendre(0.5);
    };
    for (const [n, expr] of T.casting) await carteSuivante(portraits[n - 1], colExpr(expr), PERSOS[n - 1]);
    await carteSuivante(portraits[ARNAUD - 1], colExpr("neutre"), T.patron, 2.8);     // le patron, à la fin des collègues
    ui.gen.ligne.textContent = T.participation;
    montrer(ui.gen.ligne, true);
    await attendre(2);
    montrer(ui.gen.ligne, false);
    await attendre(0.6);
    for (const [i, inv] of T.invites.entries()) await carteSuivante(invites[i], inv.expr, inv.nom);
    montrer(ui.gen.titre, false);
    ui.gen.fin.querySelector("b").textContent = T.fin;
    document.getElementById("gen-scores").textContent = T.scores.replace("{ca}", SCORES.ca).replace("{amb}", SCORES.amb);
    document.getElementById("gen-merci").textContent = T.merci;
    montrer(ui.gen.fin, true);
    await attendre(5);
    await fondre(1, 1.2);
    montrer(ui.gen.fin, false);
  }

  // dernière scène : retour au garage ; Guillaume vient, un coup de baguette et la 2CV est comme neuve
  async function sceneApres() {
    if (!acteurs.length) dezoomDirect();
    plan = "carte";
    cacherBulles();
    const ar = acteur(ARNAUD), [x, y] = libre(...DEVANT_2CV);
    Object.assign(ar, { x, y, dir: "droite", visible: true, tremble: 0 });
    for (const a of acteurs) if (a.num !== ARNAUD) { a.visible = false; a.chemin = []; }
    cam.suit = null; cam.cible = [DEVANT_2CV[0] - 20, DEVANT_2CV[1] - 10]; cam.saut = true; majCamera(0);
    // Guillaume descend de son bureau (étage, par l'escalier hélicoïdal) : il entre dans le champ en suivant le
    // chemin depuis l'escalier, et se place sous Arnaud, face à la 2CV
    const poste = libre(DEVANT_2CV[0] + 4, DEVANT_2CV[1] + 78);
    const aller = chemin(etageEsc(), poste);
    let k0 = 0;
    for (let i = 0; i < aller.length; i++) if (horsVue(...aller[i], 28)) k0 = i;
    const [gx, gy] = aller.length ? aller[k0] : poste;
    const g = placer(GUILLAUME, gx, gy, "droite");
    Object.assign(g, { vitesse: 0.8, geste: false, dodo: false, somnambule: false });
    g.chemin = aller.slice(k0 + 1); g.dirFin = "droite";
    await fondre(0, 0.6);
    await quand(() => g.chemin.length === 0);
    ar.dir = "bas";
    await attendre(0.5);
    g.dir = "droite";
    // le coup de baguette : bras tendu, étincelles, éclair, la 2CV redevient neuve
    g.geste = true;
    SONS.jouer("magie");
    const cx = CV_RDC[0] + 48, cy = CV_RDC[1] + 110;
    const couleurs = ["#ffffff", "#bfe8ff", "#ffe680", "#d8c8ff"];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 70;
      deuxCv.etincelles.push({ x: cx + Math.cos(a) * r * 0.6, y: cy + Math.sin(a) * r * 1.2, vx: (Math.random() - 0.5) * 30,
        vy: -10 - Math.random() * 30, t0: temps + Math.random() * 1.1, vie: 0.6 + Math.random() * 0.5, c: couleurs[i % 4] });
    }
    await attendre(0.5);
    for (let i = 0; i < 6; i++) { deuxCv.neuve = !deuxCv.neuve; await attendre(0.09); }   // clignote entre les deux
    deuxCv.neuve = true;
    deuxCv.flash = temps + 0.5;
    await attendre(0.6);
    g.geste = false;
    await attendre(0.4);
    // il repart, content de lui ; Arnaud reste sans voix
    // il remonte vers son bureau : on le suit des yeux jusqu'à ce qu'il sorte du champ
    marcher(g, etageEsc());
    await dire(g, T.comme_neuve, 2.6);
    await quand(() => !g.chemin.length || horsVue(g.x, g.y, 30));
    g.visible = false; g.chemin = [];
    ar.dir = "droite";
    await attendre(0.3);
    await dire(ar, T.sans_voix, 2.2);
    await attendre(0.4);
    noir = 1;
    await attendre(1);
  }

  function afficherFin() {
    plan = "noir"; noir = 1;
    fermerDialogue();
    cacherBulles(); majBulles();
    ui.vignette.hidden = true;
    ui.attribution.classList.remove("visible");
    for (const el of Object.values(ui.gen)) el.classList && el.classList.remove("visible");
    PARTIE.cacherPause(true);
    ui.fin.hidden = false;
  }
  ui.revoir.addEventListener("click", () => PARTIE.recommencer());

  async function deroule() {
    const etapes = ["debut", "arrivee", "reunion", "chiffres", "pause", "garage", "dezoom", "generique", "apres"];
    const i = Math.max(0, etapes.indexOf(DEPUIS));
    try {
      if (i <= 0) await sceneHorloge();
      if (i <= 1) await sceneArrivee();
      else if (i === 2) { reunionDirecte(); await fondre(0, 0.6); }
      if (i <= 2) await sceneReunion();
      if (i <= 3) await sceneChiffres();
      if (i <= 4) { if (i === 4 || i === 3) pauseDirecte(); await scenePause(); }
      if (i === 5) garageDirect();
      if (i <= 5) await sceneGarage();
      if (i === 6) dezoomDirect();
      if (i <= 6) await sceneDezoom();
      if (i === 7) dezoomDirect();
      if (i <= 7) await sceneGenerique();
      if (i === 8) { dezoomDirect(); noir = 1; }
      await sceneApres();
    } catch (e) {
      if (!(e instanceof Saut)) throw e;
    }
    afficherFin();
  }

  // logo ECB intact (sprites/accueil.py : logo entier + B à sa place), x2, pour le titre du générique
  let logoECB = null;
  function composerLogo(im) {
    const L = window.ACCUEIL && window.ACCUEIL.logo;
    if (!L) return;
    const c = document.createElement("canvas");
    c.width = L.taille; c.height = L.taille;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const [sx, sy, w, h] = L.entier, [bx, by, bw, bh] = L.bNet;
    g.drawImage(im, sx, sy, w, h, 0, 0, w, h);
    g.drawImage(im, bx, by, bw, bh, L.bPos[0], L.bPos[1], bw, bh);
    c.className = "logo-ecb";
    logoECB = c;
  }

  // ---------------- démarrage ----------------
  async function demarrer() {
    redimensionner();
    PERSOS = window.PERSOS.map((p) => p.prenom);
    const num = (i) => String(i + 1).padStart(2, "0");
    carte = { d: window.NIVEAUX.rdc };
    const [marches, ports, invs, imC, imO, dodo, zz, dodoJson, action3, garage, ag, dezoom, lySheet, lyCrocs] = await Promise.all([
      Promise.all(PERSOS.map((_, i) => charger(`${SPRITES}collegue${num(i)}_sheet.png`))),
      Promise.all(PERSOS.map((_, i) => charger(`${SPRITES}collegue${num(i)}_portraits.png`))),
      Promise.all(T.invites.map((v) => charger(SPRITES + v.image))),
      charger("../maps/rdc_map.png"), charger("donnees/rdc_objets.png"),
      charger(`${SPRITES}collegue03_dodo.png`), charger(`${SPRITES}effet_zz.png`),
      fetch(`${SPRITES}collegue03_dodo.json`).then((r) => r.json()).catch(() => null),
      charger(`${SPRITES}collegue03_action.png`), charger("donnees/rdc_garage_vide.png"),
      charger(`${SPRITES}agents_sprites.png`), charger(`${SPRITES}dezoom.png`),
      charger(`${SPRITES}lyra_sheet.png`), charger(`${SPRITES}lyra_attaque.png`),
      charger(`${SPRITES}collegue12_action.png`).then((im) => { imActions[GUILLAUME] = im; }),
      charger(`${SPRITES}accueil_logo.png`).then(composerLogo).catch(() => null),
      document.fonts ? Promise.all([document.fonts.load('500 12px "Inter Jeu"'), document.fonts.load('700 12px "Pixelify Sans"')]).catch(() => null) : null,
    ]);
    planches.push(...marches);
    portraits.push(...ports);
    invites.push(...invs);
    Object.assign(carte, { imCarte: imC, imObjets: imO, grille: decoderCollisions(carte.d) });
    imDodo = dodo; imZz = zz; imAction3 = action3; imGarage = garage; imAG = ag; imDezoom = dezoom; imLyra = lySheet; imLyraCrocs = lyCrocs;
    if (dodoJson && dodoJson.zz) dodoZz = dodoJson.zz;
    window.__fin = { get temps() { return temps; }, acteurs, cam, dz, get plan() { return plan; }, get dlg() { return dlg; },
      chemin, bloque, libre, versMonde };
    SONS.precharger(["chien_grogne", "alerte", "cri_arnaud", "magie"]);
    // thème du jeu jusqu'aux chiffres, thème final ensuite (départs de test après les chiffres)
    const apres = ["pause", "garage", "dezoom", "generique", "apres"].includes(DEPUIS);
    SONS.musique(apres ? "theme_final" : "theme_jeu", { reprise: !apres });
    requestAnimationFrame(boucle);
    deroule();
  }

  demarrer().catch((err) => {
    document.body.insertAdjacentHTML("beforeend",
      `<p style="color:#fff;padding:20px;position:relative">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
