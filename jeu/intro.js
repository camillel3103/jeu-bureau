/*
 * Jeu bureau : scène d'introduction (8h00, non jouable).
 *
 * 1. Fondu du noir vers une horloge à 8h00 (« Un beau matin, chez ECB… »).
 * 2. Gros plan sur l'écran d'Arnaud : dossiers, clic sur « Facturation », tableau et graphique
 *    du chiffre d'affaires ; Arnaud (portrait) s'étrangle puis crie « RÉUNION GÉNÉRALE !! ».
 * 3. Vue de dessus (RDC) : Arnaud sort de son bureau et se poste à l'accueil (22.4) ; tout le
 *    monde le rejoint et s'agglutine entre 19.4 et 21.6 (ceux de l'étage descendent l'escalier
 *    hélicoïdal, Jean-Michel et Michel entrent par la porte d'entrée). Savon collectif, sueur.
 * 4. Dispersion : Arnaud part sur chantier, chacun retourne à son bureau, Adelson reste endormi
 *    debout, Jérémie file aux toilettes de droite, Jean-Michel et Michel (autre agence) repartent par la porte d'entrée.
 *    La caméra reste sur l'accueil. Fondu au noir.
 *
 * Textes : textes_intro.js. Bureaux de chacun : BUREAUX ci-dessous (cases « ligne.colonne » de
 * maps/rdc_grille.png et maps/etage_grille.png, 1 m de côté).
 * Commandes : toucher / clic / Entrée / Espace = réplique suivante ; « Passer » = fin directe ;
 * pause : bouton ❚❚ en haut à gauche, Échap ou P (partie.js). À la fin, la page enchaîne sur le niveau 1.
 * Paramètres d'URL (tests) : ?vite=4 accélère tout ; ?depuis=ecran|carte|reunion|depart|fin.
 */
(() => {
  "use strict";

  const T = window.TEXTES_INTRO;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.1, parseFloat(params.get("vite")) || 1);
  const DEPUIS = params.get("depuis") || "debut";

  const SPRITES = "../sprites/";
  const SPR_W = 48, SPR_H = 64, PIED_X = 24, PIED_Y = 61;
  const DEMI_L = 7, HAUT = 6;        // boîte de collision aux pieds (comme jeu.js)
  const VITESSE = 96;                // 1,5 m/s
  const LIGNES = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const CYCLE = [0, 1, 0, 2];
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie", "dormir"];
  const DUREE_LIGNE = 1.2;           // s pour écrire une ligne du bandeau (comme jeu.js)
  const M = 64;                      // 1 m en px de carte

  // ---------------- bureaux (case « ligne.colonne », niveau) ----------------
  // Collègue n° -> [niveau, case]. Jean-Michel et Michel ne sont pas dans ces bureaux : venus d'une
  // autre agence pour la réunion, ils arrivent et repartent par la porte d'entrée.
  const BUREAUX = {
    8: ["rdc", "9.2"],     // Alexandre K
    7: ["rdc", "9.6"],     // Eric
    6: ["rdc", "13.2"],    // Marc
    15: ["rdc", "16.2"],   // Arnaud
    10: ["rdc", "18.8"],   // Christina
    9: ["rdc", "21.8"],    // Chrystelle
    12: ["etage", "9.2"],  // Guillaume
    14: ["etage", "12.2"], // Camille
    3: ["etage", "9.7"],   // Adelson
    4: ["etage", "9.9"],   // Florent
    11: ["etage", "11.9"], // Jérémie
    5: ["etage", "13.9"],  // Héléna
    2: ["etage", "15.9"],  // Alexandre
  };
  // place debout à son poste, au RDC (devant la chaise) ; à défaut, point libre près de la case
  const POSTES = { 8: [120, 520], 7: [320, 520], 6: [124, 842], 15: [96, 992], 10: [490, 1140], 9: [487, 1302] };
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };

  // Rassemblement entre 19.4 et 21.6 (x 192-384, y 1152-1344), tout le monde de face ;
  // Arnaud en 22.4, de dos. Trois rangs serrés, les plus petits devant.
  const RANGS = [
    [1216, [8, 12, 7, 6]],              // fond : Alexandre K, Guillaume, Eric, Marc
    [1262, [10, 11, 1, 13, 2]],         // milieu : Christina, Jérémie, Jean-Michel, Michel, Alexandre
    [1308, [3, 5, 9, 4, 14]],           // devant : Adelson, Héléna, Chrystelle, Florent, Camille
  ];
  const ARNAUD_REUNION = [244, 1390];  // case 22.4
  const ENTREE = [166, 2010];          // trottoir devant la porte d'entrée
  const WC_DROITE = [561, 1016];       // toilettes de droite (17.9), entrée par le haut (dégagement)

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
    echelle = Math.max(2, Math.round(ecran.width / 384));    // comme jeu.js : ~6 m de large
    // carte de l'intro : un cran plus près si la réunion (~3,5 x 4,3 m) tient au-dessus du bandeau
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
  const attentes = [];             // { cond, ok, ko }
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

  // ---------------- fondu ----------------
  let noir = 1;
  function fondre(vers, duree) {
    const de = noir, t0 = temps;
    anims.push((t) => { const k = Math.min(1, (t - t0) / duree); noir = de + (vers - de) * k; return k < 1; });
    return attendre(duree);
  }
  const anims = [];                // fonctions (temps) -> true tant qu'elles continuent

  let plan = "noir";               // noir | horloge | ecran | carte

  // ---------------- pixel art par texte (horloge, dossier, curseur) ----------------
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

  // horloge murale 48x48 : cadran crème, cerclage bois, aiguilles à 8h00
  function horloge(secondes) {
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
      else px(x, y, r > 18.4 && x + y < 40 ? "#fffdf3" : "#f6efdc");   // reflet en croissant
    }
    for (let h = 0; h < 12; h++) {                    // graduations
      const a = h * Math.PI / 6, long = h % 3 === 0 ? 3 : 1;
      for (let k = 0; k <= long; k++) {
        const r = 18.6 - k;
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
    aiguille(8 * Math.PI / 6, 11, "#22222a", true);   // heures : 8
    aiguille(0, 16, "#22222a", true);                 // minutes : 12
    aiguille(secondes * Math.PI / 30, 17, "#c8322c", false);
    px(23, 23, "#c8322c"); px(24, 24, "#c8322c"); px(23, 24, "#22222a"); px(24, 23, "#22222a");
    return c;
  }

  // ---------------- dialogues (bandeau du jeu, défilement automatique) ----------------
  const ui = {
    dlg: document.getElementById("dialogue"),
    texte: document.getElementById("dlg-texte"),
    nom: document.getElementById("dlg-nom"),
    G: document.getElementById("dlg-gauche"),
    D: document.getElementById("dlg-droite"),
    suiv: document.getElementById("dlg-suiv"),
    parole: document.getElementById("parole"),
    passer: document.getElementById("passer"),
    fin: document.getElementById("fin-intro"),
    revoir: document.getElementById("revoir"),
  };
  let PERSOS = [];                  // prénoms (donnees/persos.js)
  const portraits = [];             // images des portraits, par indice de collègue
  let dlg = null;                   // { r, n, vitesse, lu, suivant }

  function portraitStyle(el, num, expr, k) {
    const im = portraits[num - 1];
    el.style.backgroundImage = `url(${im.src})`;
    el.style.backgroundSize = `${im.naturalWidth * k}px ${81 * k}px`;
    el.style.backgroundPosition = `${-Math.max(0, EXPR.indexOf(expr)) * 64 * k}px 0`;
    el.style.width = `${64 * k}px`;
    el.style.height = `${81 * k}px`;
  }

  let exprDroite = {};              // dernière expression de chaque collègue à droite
  function replique(r) {
    const k = Math.max(1, Math.min(Math.round(2 * echelle / dpr), Math.floor((largeur - 36) / 128)));
    document.body.classList.add("dialogue-actif");
    const arnaud = r.qui === 15, droite = r.tous ? 0 : arnaud ? r.vers || dlgDroite : r.qui;
    portraitStyle(ui.G, 15, arnaud ? r.expr : exprArnaud, k);
    if (arnaud) exprArnaud = r.expr;
    if (!arnaud) exprDroite[r.qui] = r.expr;
    ui.D.classList.toggle("vide", !droite);
    if (droite) {
      portraitStyle(ui.D, droite, exprDroite[droite] || "neutre", k);
      ui.D.classList.toggle("sans-miroir", droite === 12);
      dlgDroite = droite;
    }
    ui.G.classList.toggle("actif", arnaud);
    ui.D.classList.toggle("actif", !arnaud);
    ui.nom.textContent = PERSOS[r.qui - 1];
    ui.nom.classList.toggle("droite", !arnaud);
    ui.texte.classList.toggle("cri", !!r.cri);
    ui.texte.textContent = r.texte;
    // réplique longue : police réduite jusqu'à ce qu'elle tienne dans le bandeau
    ui.texte.style.fontSize = ui.texte.style.lineHeight = "";
    const base = parseFloat(getComputedStyle(ui.texte).fontSize);
    for (let t = base; t > 11 && ui.texte.scrollHeight > ui.texte.clientHeight; t -= 0.5) {
      ui.texte.style.fontSize = t + "px";
      ui.texte.style.lineHeight = (t * 1.32).toFixed(1) + "px";
    }
    ui.texte.style.height = "auto";
    const lignes = Math.max(1, Math.round(ui.texte.offsetHeight / parseFloat(getComputedStyle(ui.texte).lineHeight)));
    ui.texte.style.height = "";
    const lecture = 1.1 + r.texte.length * 0.035;    // temps de lecture après écriture (s)
    return new Promise((ok, ko) => {
      if (saute) { ko(new Saut()); return; }
      dlg = { r, n: 0, vitesse: r.texte.length / (lignes * DUREE_LIGNE), lu: -1, lecture, ok };
      attentes.push({ cond: () => false, ok: () => {}, ko });    // pour le saut
      majTexte();
      if (r.cri) { secousse = 0.6; SONS.jouer("tremblement"); }
    });
  }
  let exprArnaud = "neutre", dlgDroite = 0, secousse = 0;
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
  async function repliques(liste, pendant) {
    for (const r of liste) {
      if (pendant) pendant(r);
      await replique(r);
    }
  }

  ui.suiv.addEventListener("click", (e) => { e.stopPropagation(); suivante(); });
  addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest("button")) return;
    suivante();
  });
  addEventListener("keydown", (e) => {
    if (["Enter", "Space", "ArrowRight", "KeyE"].includes(e.code) && !e.repeat) { suivante(); e.preventDefault(); }
  });

  // bulle courte au-dessus d'un personnage (jeu.css : #parole)
  let parole = null;
  function bulle(texte, qui, duree) {
    parole = { qui, fin: temps + (duree || 1.5 + texte.length * 0.05) };
    ui.parole.textContent = texte;
  }

  // ---------------- carte : collisions, chemins ----------------
  let carte = null;                 // { d, grille, imCarte, imObjets }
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
  // point libre le plus proche (spirale sur la grille de 4 px)
  function libre(x, y) {
    if (!bloque(x, y)) return [x, y];
    for (let r = 4; r < 200; r += 4)
      for (let a = 0; a < 32; a++) {
        const px = Math.round(x + r * Math.cos(a * Math.PI / 16)), py = Math.round(y + r * Math.sin(a * Math.PI / 16));
        if (!bloque(px, py)) return [px, py];
      }
    return [x, y];
  }
  // A* 8-connexe sur les cases de 4 px (pieds au centre des cases), puis lissage en ligne droite
  function chemin(de, vers) {
    const d = carte.d, c = d.case, W = d.colonnes, H = d.lignes;
    const ci = (v) => Math.floor(v / c);
    const s = ci(de[1]) * W + ci(de[0]), b = ci(vers[1]) * W + ci(vers[0]);
    const ok = new Uint8Array(W * H);           // 0 inconnu, 1 libre, 2 bloqué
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
    // lissage : on garde le point le plus loin visible en ligne droite
    const voit = (a, z) => {
      const n = Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / 2);
      for (let k = 1; k < n; k++) if (bloque(a[0] + (z[0] - a[0]) * k / n, a[1] + (z[1] - a[1]) * k / n)) return false;
      return true;
    };
    const lisse = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !voit(pts[i], pts[j])) j--;
      lisse.push(pts[j]);
      i = j;
    }
    return lisse.slice(1);
  }

  // ---------------- acteurs ----------------
  const acteurs = [];               // { num, x, y, dir, chemin, anim, visible, alpha, dodo, tremble }
  const acteur = (num) => acteurs.find((a) => a.num === num);
  const planches = [];              // par collègue : planche de marche
  let imDodo = null, imZz = null, dodoZz = [40, -4];

  function placer(num, x, y, dir, visible = true) {
    let a = acteur(num);
    if (!a) { a = { num, chemin: [], anim: 0, alpha: 1, dodo: false, tremble: 0, fantome: false }; acteurs.push(a); }
    Object.assign(a, { x, y, dir, visible, chemin: [], alpha: 1 });
    return a;
  }
  // marche jusqu'à la cible ; libre = ignore les collisions (escalier) ; résolue à l'arrivée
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
      let reste = VITESSE * dt;
      while (reste > 0 && a.chemin.length) {
        const [cx, cy] = a.chemin[0], dx = cx - a.x, dy = cy - a.y, dist = Math.hypot(dx, dy);
        if (dist > 0.01) a.dir = versDir(dx, dy);
        if (dist <= reste) { a.x = cx; a.y = cy; reste -= dist; a.chemin.shift(); }
        else { a.x += dx / dist * reste; a.y += dy / dist * reste; reste = 0; }
      }
      a.anim += dt * 7.5;
      if (!a.chemin.length && a.dirFin) a.dir = a.dirFin;
    }
  }

  // ---------------- gouttes de sueur ----------------
  const gouttes = [];
  let sueur = false, prochaineGoutte = 0;
  const GOUTTE = sprite([
    "..o..",
    ".obo.",
    ".obo.",
    "owbbo",
    "owbbo",
    "obbbo",
    ".ooo.",
  ], { o: "#2f79b8", b: "#7fd0ff", w: "#ffffff" });
  function majGouttes(dt) {
    if (sueur && temps >= prochaineGoutte) {
      prochaineGoutte = temps + 0.035;
      const foule = acteurs.filter((a) => a.num !== 15 && a.visible && !a.dodo && a.place);
      if (foule.length) {
        const a = foule[Math.floor(Math.random() * foule.length)];
        const cote = Math.random() < 0.5 ? -1 : 1;
        gouttes.push({ x: a.x + cote * (6 + Math.random() * 5), y: a.y - 52 - Math.random() * 6,
          vx: cote * (30 + Math.random() * 35), vy: -70 - Math.random() * 50, vie: 0.8 });
        a.tremble = 0.3;
      }
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
    }
  }

  // ---------------- caméra ----------------
  const cam = { x: 0, y: 0, suit: null, cible: null };   // cible : [x, y] point à cadrer
  function majCamera(dt) {
    const k = echelleCarte / dpr;                          // px CSS par px de carte
    const vueW = largeur / k, vueH = hauteur / k;
    let tx, ty;
    if (cam.suit) { tx = cam.suit.x - vueW / 2; ty = cam.suit.y - 28 - vueH / 2; }
    else {
      // cadrage de la réunion : de 1140 (têtes du fond) à 1400 (pieds d'Arnaud), au-dessus du bandeau
      const utile = Math.max(120, (hauteur - (dlg || document.body.classList.contains("dialogue-actif") ? 370 : 0)) / k);
      tx = cam.cible[0] - vueW / 2;
      ty = cam.cible[1] - Math.min(utile, vueH) / 2;
    }
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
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
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (noir > 0) { ctx.fillStyle = `rgba(0,0,0,${noir})`; ctx.fillRect(0, 0, ecran.width, ecran.height); }
  }

  let texteHorloge = 0;            // opacité du texte sous l'horloge
  function dessinerHorloge() {
    const W = ecran.width, H = ecran.height;
    ctx.fillStyle = "#1f2030";
    ctx.fillRect(0, 0, W, H);
    // mur : léger dégradé par bandes (pixel)
    for (let y = 0; y < H; y += 8 * dpr) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * (1 - y / H)})`;
      ctx.fillRect(0, y, W, 4 * dpr);
    }
    const k = Math.max(2, Math.floor(Math.min(W * 0.55, H * 0.4) / 48));
    const im = horloge(Math.floor(temps) % 60);
    const x = Math.round((W - 48 * k) / 2), y = Math.round(H * 0.38 - 24 * k);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(x + 26 * k, y + 27 * k, 23 * k, 23 * k, 0, 0, 7); ctx.fill();
    ctx.drawImage(im, x, y, 48 * k, 48 * k);
    ctx.globalAlpha = texteHorloge;
    ctx.fillStyle = "#f4ecd6";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `700 ${Math.round(22 * dpr)}px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillText(T.horloge, W / 2, y + 48 * k + 28 * dpr);
    ctx.globalAlpha = 1;
  }

  // écran d'ordinateur : état de l'animation
  const pc = { curseur: [0.85, 0.9], clic: 0, choisi: false, fenetre: 0, lignes: 0, courbe: 0 };
  function dessinerEcran() {
    ctx.setTransform(dpr, 0, 0, dpr, ctx.getTransform().e, ctx.getTransform().f);
    const W = largeur, H = hauteur;
    // bureau en bois sous l'écran, mur derrière
    ctx.fillStyle = "#2a2c3a"; ctx.fillRect(0, 0, W, H);
    // moniteur : occupe la zone au-dessus du bandeau de dialogue
    const bas = Math.max(300, H - 360);
    const mx = 10, my = 46, mw = W - 20, mh = bas - my - 22;
    ctx.fillStyle = "#16171c"; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.fillStyle = "#2e3038"; ctx.fillRect(mx + 2, my + mh - 16, mw - 4, 14);
    ctx.fillStyle = "#7cf08a"; ctx.fillRect(mx + mw - 18, my + mh - 10, 4, 2);       // voyant
    ctx.fillStyle = "#3a3c46"; ctx.fillRect(W / 2 - 22, my + mh, 44, 14);          // pied
    ctx.fillStyle = "#2e3038"; ctx.fillRect(W / 2 - 50, my + mh + 12, 100, 6);
    // dalle
    const ex = mx + 12, ey = my + 12, ew = mw - 24, eh = mh - 40;
    ctx.save();
    ctx.beginPath(); ctx.rect(ex, ey, ew, eh); ctx.clip();
    ctx.fillStyle = "#2b6f8c"; ctx.fillRect(ex, ey, ew, eh);
    for (let y = ey; y < ey + eh; y += 4) { ctx.fillStyle = "rgba(255,255,255,.025)"; ctx.fillRect(ex, y, ew, 2); }
    // barre des tâches
    ctx.fillStyle = "#c9ccd6"; ctx.fillRect(ex, ey + eh - 18, ew, 18);
    ctx.fillStyle = "#fff"; ctx.fillRect(ex, ey + eh - 18, ew, 1);
    ctx.fillStyle = "#3a7d44"; ctx.fillRect(ex + 3, ey + eh - 15, 34, 12);
    ctx.font = `700 9px "Pixelify Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Menu", ex + 20, ey + eh - 9);
    ctx.fillStyle = "#22242c"; ctx.textAlign = "right";
    ctx.fillText("08:02", ex + ew - 6, ey + eh - 9);
    // dossiers : grille de 3 colonnes
    const cols = 3, cw = ew / cols, icone = 3, ih = 13 * icone, rh = ih + 42;
    const posDossier = [];
    ctx.textBaseline = "top";
    T.dossiers.forEach((nom, i) => {
      const cx = ex + cw * (i % cols) + cw / 2, cy = ey + 12 + rh * Math.floor(i / cols);
      posDossier.push([cx, cy + ih / 2]);
      const choisi = pc.choisi && nom === T.dossierOuvert;
      ctx.drawImage(DOSSIER, Math.round(cx - 8 * icone), cy, 16 * icone, ih);
      ctx.font = `500 11px "Inter Jeu", system-ui, sans-serif`;
      const lignesNom = couper(nom, cw - 8);
      lignesNom.forEach((l, k) => {
        const tw = ctx.measureText(l).width;
        if (choisi) { ctx.fillStyle = "#1d4fd8"; ctx.fillRect(cx - tw / 2 - 3, cy + ih + 4 + k * 13, tw + 6, 13); }
        ctx.fillStyle = choisi ? "#fff" : "rgba(0,0,0,.45)";
        ctx.textAlign = "center";
        if (!choisi) ctx.fillText(l, cx + 1, cy + ih + 5 + k * 13);
        ctx.fillStyle = "#fff";
        ctx.fillText(l, cx, cy + ih + 4 + k * 13);
      });
    });
    pc.posFact = posDossier[T.dossiers.indexOf(T.dossierOuvert)];
    if (pc.fenetre > 0) dessinerFenetre(ex, ey, ew, eh - 18);
    // curseur
    const [px, py] = pc.curseurPx || [ex + ew * pc.curseur[0], ey + eh * pc.curseur[1]];
    const kc = 2;
    ctx.drawImage(CURSEUR, Math.round(px), Math.round(py), 12 * kc, 17 * kc);
    if (pc.clic > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${pc.clic})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 14 * (1.2 - pc.clic), 0, 7); ctx.stroke();
    }
    ctx.restore();
    pc.zone = { ex, ey, ew, eh };
  }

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
    // tableau
    const tx = fx + 6, tw = fw - 12, lh = Math.min(20, Math.max(15, fh * 0.07));
    let y = fy + 24;
    ctx.font = `500 ${lh > 17 ? 11 : 10}px "Inter Jeu", system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    const c2 = tw * 0.7;
    ctx.fillStyle = "#dfe6dc"; ctx.fillRect(tx, y, tw, lh);
    ctx.fillStyle = "#24352a"; ctx.textAlign = "left";
    ctx.font = `700 ${lh > 17 ? 11 : 10}px "Inter Jeu", system-ui, sans-serif`;
    ctx.fillText("Poste", tx + 4, y + lh / 2); ctx.textAlign = "right"; ctx.fillText("Montant", tx + tw - 4, y + lh / 2);
    ctx.font = `500 ${lh > 17 ? 11 : 10}px "Inter Jeu", system-ui, sans-serif`;
    y += lh;
    T.tableau.forEach(([nom, val, coul], i) => {
      if (i >= pc.lignes) return;
      const rouge = coul === "rouge";
      ctx.fillStyle = rouge ? "#fde2e0" : i % 2 ? "#f0f2ee" : "#fff"; ctx.fillRect(tx, y, tw, lh);
      ctx.fillStyle = rouge ? "#c8221c" : "#22262c";
      ctx.textAlign = "left";
      const lignesNom = couper(nom, c2 - 8);
      if (lignesNom.length > 1 && ctx.measureText(nom).width > c2 - 8) {
        ctx.save(); ctx.font = ctx.font.replace(/\d+px/, "9px"); ctx.fillText(nom, tx + 4, y + lh / 2, c2 - 6); ctx.restore();
      } else ctx.fillText(nom, tx + 4, y + lh / 2);
      ctx.textAlign = "right";
      if (rouge) ctx.font = ctx.font.replace("500", "700");
      ctx.fillText(val, tx + tw - 4, y + lh / 2);
      ctx.font = ctx.font.replace("700", "500");
      y += lh;
    });
    ctx.strokeStyle = "#b8c0b4"; ctx.lineWidth = 1;
    ctx.strokeRect(tx + 0.5, fy + 24.5, tw - 1, lh * (1 + Math.min(pc.lignes, T.tableau.length)) - 1);
    ctx.beginPath(); ctx.moveTo(tx + c2 + 0.5, fy + 24); ctx.lineTo(tx + c2 + 0.5, fy + 24 + lh * (1 + Math.min(pc.lignes, T.tableau.length))); ctx.stroke();
    // graphique
    if (pc.lignes < T.tableau.length) { ctx.globalAlpha = 1; return; }
    const gy = y + 10, gh = fy + fh - gy - 8, gx = tx + 22, gw = tw - 28;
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
    ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N"].forEach((m, i) => ctx.fillText(m, gx + gw * (i + 0.5) / 11, py0 + ph + 8));
    // courbe : quelques hauts et bas, puis la dégringolade (sortie par le bas)
    const V = [0.35, 0.3, 0.38, 0.33, 0.4, 0.36, 0.45, 0.55, 0.7, 0.92, 1.25];
    const n = V.length, t = pc.courbe * (n - 1);
    ctx.strokeStyle = "#d42a22"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.save(); ctx.beginPath(); ctx.rect(gx, py0 - 4, gw + 4, ph + 30); ctx.clip();
    ctx.beginPath();
    for (let i = 0; i <= Math.floor(t); i++) {
      const x = gx + gw * (i + 0.5) / n, yy = py0 + ph * V[i];
      if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
    }
    const i0 = Math.floor(t), f = t - i0;
    if (i0 < n - 1) ctx.lineTo(gx + gw * (i0 + 0.5 + f) / n, py0 + ph * (V[i0] + (V[i0 + 1] - V[i0]) * f));
    ctx.stroke(); ctx.restore();
    ctx.globalAlpha = 1;
  }

  function dessinerCarte() {
    const d = carte.d, e = echelleCarte;
    const camX = Math.round(cam.x * e) / e, camY = Math.round(cam.y * e) / e;
    const t = ctx.getTransform();
    ctx.setTransform(e, 0, 0, e, -camX * e + t.e, -camY * e + t.f);
    ctx.drawImage(carte.imCarte, 0, 0);
    const vis = acteurs.filter((a) => a.visible).sort((a, b) => a.y - b.y);
    for (const a of vis) {
      const tr = a.tremble > 0 ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
      const px = Math.round(a.x) - PIED_X + tr, py = Math.round(a.y) - PIED_Y;
      ctx.globalAlpha = a.alpha;
      if (a.dodo) {
        ctx.drawImage(imDodo, (Math.floor(temps / 0.96) % 2) * SPR_W, 0, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
      } else {
        const col = a.chemin.length ? CYCLE[Math.floor(a.anim) % 4] : 0;
        SONS.pas(a, col, a.x, a.y);
        ctx.drawImage(planches[a.num - 1], col * SPR_W, LIGNES[a.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
      }
      ctx.globalAlpha = 1;
      for (const [cle, x, y, w, h, ax, ay] of d.objets) {
        if (cle <= a.y) continue;
        if (x > px + SPR_W || x + w < px || y > py + SPR_H || y + h < py) continue;
        ctx.drawImage(carte.imObjets, ax, ay, w, h, x, y, w, h);
      }
      if (a.dodo) ctx.drawImage(imZz, (Math.floor(temps / 0.32) % 3) * 16, 0, 16, 16, px + dodoZz[0], py + dodoZz[1], 16, 16);
    }
    for (const g of gouttes) ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
    // bulle courte
    const k = e / dpr;
    ui.parole.classList.toggle("visible", !!parole);
    if (parole) {
      ui.parole.style.left = `${(parole.qui.x - camX) * k}px`;
      ui.parole.style.top = `${(parole.qui.y - PIED_Y - camY) * k}px`;
    }
  }

  // ---------------- boucle ----------------
  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE * PARTIE.pas();   // 0 en pause
    avant = t;
    temps += dt;
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i](temps)) anims.splice(i, 1);
    if (secousse > 0) secousse = Math.max(0, secousse - dt);
    if (parole && temps >= parole.fin) parole = null;
    avancerDialogue(dt);
    if (plan === "carte") {
      majActeurs(dt); majGouttes(dt); majCamera(dt);
      const k = echelleCarte / dpr;
      SONS.ecoute(cam.x + largeur / k / 2, cam.y + hauteur / k / 2);   // pas entendus autour du centre de la vue
    }
    verifierAttentes();
    dessiner();
    requestAnimationFrame(boucle);
  }

  // interpolation d'une valeur de pc (écran)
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

  // ---------------- séquences ----------------
  async function sceneHorloge() {
    plan = "horloge"; noir = 1;
    await attendre(0.6);
    await fondre(0, 2.6);
    await animer({ get v() { return texteHorloge; }, set v(x) { texteHorloge = x; } }, "v", 1, 1);
    await attendre(2.4);
    await fondre(1, 1);
  }

  async function sceneEcran() {
    plan = "ecran"; noir = 1;
    Object.assign(pc, { clic: 0, choisi: false, fenetre: 0, lignes: 0, courbe: 0, curseurPx: null });
    dessiner();                                            // calcule pc.zone et pc.posFact
    const z = pc.zone;
    pc.curseurPx = [z.ex + z.ew * 0.8, z.ey + z.eh * 0.75];
    await fondre(0, 0.8);
    await attendre(0.6);
    await animer(pc, "curseurPx", [pc.posFact[0] + 2, pc.posFact[1] + 4], 1.4);
    for (let k = 0; k < 2; k++) {                          // double-clic
      pc.clic = 1; pc.choisi = true;
      await animer(pc, "clic", 0, 0.18, false);
      await attendre(0.06);
    }
    await repliques(T.ecran_avant);
    fermerDialogue();
    await animer(pc, "curseurPx", [z.ex + z.ew * 0.55, z.ey + z.eh - 14], 0.5);   // sur la barre des tâches
    await animer(pc, "fenetre", 1, 0.3);
    for (let i = 1; i <= T.tableau.length; i++) { pc.lignes = i; await attendre(i === T.tableau.length ? 0.9 : 0.45); }
    await animer(pc, "courbe", 1, 2.2, false);
    await attendre(0.6);
    await repliques(T.ecran_apres);
    fermerDialogue();
    await fondre(1, 0.8);
  }

  function initCarte() {
    plan = "carte";
    acteurs.length = 0;
    gouttes.length = 0;
    const esc = carte.d.escalier;
    for (const [num, [niveau, c]] of Object.entries(BUREAUX)) {
      const [x, y] = libre(...(POSTES[num] || centreCase(c)));
      const a = placer(+num, x, y, "bas", niveau === "rdc");
      a.niveau = niveau;
      a.bureau = niveau === "rdc" ? [x, y] : null;
    }
    placer(1, ...ENTREE, "haut", false).niveau = "dehors";
    placer(13, ENTREE[0] + 18, ENTREE[1] + 10, "haut", false).niveau = "dehors";
    acteur(15).dir = "droite";
    acteur(10).dir = "bas";                               // Christina, au poste de l'accueil (face à l'écran)
    acteur(9).dir = "haut";                               // Chrystelle, de l'autre côté du poste
    for (const n of [8, 7]) acteur(n).dir = "bas";
    acteur(6).dir = "haut";
    carte.esc = [esc.x + 10, esc.y + 6];
  }
  const place = (num) => {
    for (const [y, nums] of RANGS) {
      const i = nums.indexOf(num);
      if (i >= 0) { const pas = 38, x0 = 288 - (nums.length - 1) * pas / 2; return libre(x0 + i * pas + (nums.length === 4 ? 0 : 0), y); }
    }
    return null;
  };

  async function venir(a, retard) {
    await attendre(retard);
    if (a.niveau === "etage") {                           // descend l'escalier hélicoïdal
      Object.assign(a, { x: carte.esc[0], y: carte.esc[1], visible: true, alpha: 0 });
      animer(a, "alpha", 1, 0.3);
    } else a.visible = true;
    await marcher(a, place(a.num), { dirFin: "bas" });
    a.place = true;
    if (a.num === 3) a.dodo = true;                       // Adelson s'endort aussitôt arrivé
  }

  async function sceneArrivee() {
    initCarte();
    const arnaud = acteur(15);
    cam.suit = arnaud; cam.saut = true; majCamera(0);
    await fondre(0, 0.8);
    await attendre(0.4);
    bulle("RÉUNION GÉNÉRALE !!", arnaud, 1.6);
    SONS.jouer("tremblement", { volume: 0.8 });
    // tout le monde arrive, par vagues ; Arnaud part de son bureau
    const ordre = { 10: 0.6, 9: 0.9, 6: 1.2, 8: 1.8, 7: 2.1, 12: 2.0, 14: 2.6, 3: 3.2, 4: 3.8, 11: 4.4, 5: 5.0, 2: 5.6, 1: 0.2, 13: 0.5 };
    const venues = Object.entries(ordre).map(([n, r]) => venir(acteur(+n), r));
    await attendre(0.8);
    await marcher(arnaud, libre(...ARNAUD_REUNION), { dirFin: "haut" });
    cam.suit = null; cam.cible = [288, 1270];
    await Promise.all(venues);
    await attendre(0.8);
  }

  function reunionDirecte() {
    initCarte();
    for (const a of acteurs) {
      if (a.num === 15) { const [x, y] = libre(...ARNAUD_REUNION); Object.assign(a, { x, y, dir: "haut" }); }
      else { const [x, y] = place(a.num); Object.assign(a, { x, y, dir: "bas", visible: true, place: true, dodo: a.num === 3 }); }
      a.visible = true;
    }
    cam.suit = null; cam.cible = [288, 1270]; cam.saut = true; majCamera(0);
  }

  async function sceneReunion() {
    await repliques(T.reunion, (r) => {
      sueur = !!r.sueur;
      if (r.qui !== 15) { const a = acteur(r.qui); if (a && !a.dodo) a.tremble = 2.5; }
    });
    sueur = false;
    fermerDialogue();
  }

  async function sceneDepart() {
    const arnaud = acteur(15);
    const fin = [];
    fin.push(marcher(arnaud, ENTREE).then(() => { arnaud.visible = false; }));
    await attendre(1.2);
    for (const a of acteurs) {
      if (a.num === 15 || a.num === 3) continue;          // Adelson reste endormi debout
      a.place = false;
      const r = Math.random() * 0.8;
      fin.push(attendre(r).then(async () => {
        if (a.num === 11) {                               // Jérémie : toilettes de droite
          a.dir = "bas";
          bulle(T.bulle_jeremie, a, 3);
          await attendre(1.2);
          await marcher(a, libre(...WC_DROITE), { dirFin: "bas" });
        } else if (a.niveau === "dehors") {               // autre agence : ressortent par la porte d'entrée
          await attendre(a.num === 13 ? 0.9 : 0.4);
          await marcher(a, ENTREE);
          await animer(a, "alpha", 0, 0.4);
          a.visible = false;
        } else if (a.niveau === "etage") {                // remonte par l'escalier hélicoïdal
          await marcher(a, carte.esc);
          await animer(a, "alpha", 0, 0.3);
          a.visible = false;
        } else await marcher(a, a.bureau, { dirFin: "bas" });
      }));
    }
    await attendre(9);
    await fondre(1, 1.6);
  }

  function afficherFin() {
    plan = "noir"; noir = 1;
    fermerDialogue();
    parole = null; ui.parole.classList.remove("visible");
    ui.passer.hidden = true;
    // enchaînement : le niveau 1 commence (le panneau « Revoir » ne sert que si la page ne peut pas changer)
    PARTIE.cacherPause(true);
    ui.fin.hidden = false;
    PARTIE.aller("niveau1.html");
  }

  function passer() {
    if (saute) return;
    saute = true;
    dlg = null;
    attentes.splice(0).forEach((a) => a.ko(new Saut()));
  }
  ui.passer.addEventListener("click", (e) => { e.stopPropagation(); passer(); });
  ui.revoir.addEventListener("click", () => { location.search = VITE !== 1 ? `?vite=${VITE}` : ""; });

  async function deroule() {
    const etapes = ["debut", "ecran", "carte", "reunion", "depart", "fin"];
    const i = Math.max(0, etapes.indexOf(DEPUIS));
    try {
      if (i <= 0) await sceneHorloge();
      if (i <= 1) await sceneEcran();
      if (i <= 2) await sceneArrivee();
      else if (i <= 4) { reunionDirecte(); await fondre(0, 0.6); }
      if (i <= 3) await sceneReunion();
      if (i <= 4) await sceneDepart();
    } catch (e) {
      if (!(e instanceof Saut)) throw e;
    }
    afficherFin();
  }

  // ---------------- démarrage ----------------
  async function demarrer() {
    redimensionner();
    PERSOS = window.PERSOS.map((p) => p.prenom);
    const num = (i) => String(i + 1).padStart(2, "0");
    window.NIVEAUX.rdc && (carte = { d: window.NIVEAUX.rdc });
    const [marches, ports, imC, imO, dodo, zz, dodoJson] = await Promise.all([
      Promise.all(PERSOS.map((_, i) => charger(`${SPRITES}collegue${num(i)}_sheet.png`))),
      Promise.all(PERSOS.map((_, i) => charger(`${SPRITES}collegue${num(i)}_portraits.png`))),
      charger("../maps/rdc_map.png"), charger("donnees/rdc_objets.png"),
      charger(`${SPRITES}collegue03_dodo.png`), charger(`${SPRITES}effet_zz.png`),
      fetch(`${SPRITES}collegue03_dodo.json`).then((r) => r.json()).catch(() => null),
      document.fonts ? Promise.all([document.fonts.load('500 12px "Inter Jeu"'), document.fonts.load('700 12px "Pixelify Sans"')]).catch(() => null) : null,
    ]);
    planches.push(...marches);
    portraits.push(...ports);
    Object.assign(carte, { imCarte: imC, imObjets: imO, grille: decoderCollisions(carte.d) });
    imDodo = dodo; imZz = zz;
    if (dodoJson && dodoJson.zz) dodoZz = dodoJson.zz;
    window.__intro = { get temps() { return temps; }, acteurs, cam, get plan() { return plan; }, get dlg() { return dlg; }, chemin, bloque, libre, passer };   // tests
    SONS.precharger(["tremblement"]);
    SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);
    deroule();
  }

  demarrer().catch((err) => {
    document.body.insertAdjacentHTML("beforeend",
      `<p style="color:#fff;padding:20px;position:relative">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
