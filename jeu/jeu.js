/*
 * Jeu bureau : prototype de jouabilité.
 *
 * Un collègue (Jean-Michel par défaut, les 15 sont sélectionnables) se déplace en 8 directions
 * sur la carte du RDC et passe à l'étage par l'escalier hélicoïdal. Commandes : clavier (flèches /
 * ZQSD / WASD, Espace ou Maj pour le super pouvoir, P pour changer de collègue) ou tactile
 * (joystick transparent en bas à gauche, bouton en bas à droite). Format portrait.
 *
 * Données (générées par maps/rdc_map.py et maps/etage_map.py, ne pas modifier à la main) :
 *   window.NIVEAUX.<nom> : grille de collision, calques d'objets (profondeur), escalier, départ.
 * Repère : pixels de la carte (64 px = 1 m) ; la position du personnage est celle de ses pieds.
 *
 * Actions : un bouton opaque clignote à l'endroit de chaque action possible (prendre / poser
 * la tasse) ; il n'agit que si le personnage est assez près (PORTEE). Touche E au clavier.
 *
 * Dialogues (textes dans dialogues.js) : bulle courte au-dessus de la tête, qui suit le personnage
 * le temps de la lecture ; dialogue long en pause, bandeau en bas avec les portraits (celui qui
 * parle en couleur), texte écrit au fil, ◀ ▶ pour naviguer, Terminer actif à la dernière réplique.
 * Test : parler à Arnaud (personnage non joueur dans le hall).
 *
 * Paramètres d'URL : ?perso=NN choisit le collègue (01 à 15), ?tactile=1 force l'affichage des
 * commandes tactiles, ?debug=1 montre les collisions et les calques.
 */
(() => {
  "use strict";

  // ---------------- réglages ----------------
  const VITESSE = 96;            // px/s = 1,5 m/s (marche)
  // super pouvoir provisoire : geste « tendre le bras » (planche _action : mi-course, tendu)
  const GESTE = [[0, 0.1], [1, 0.45], [0, 0.1]];   // [colonne, durée en s]
  const DUREE_POUVOIR = GESTE.reduce((a, g) => a + g[1], 0);
  const RECHARGE = 3;            // s (après la fin du geste)
  const DEMI_L = 7, HAUT = 6;    // boîte de collision aux pieds : 15 x 7 px (~23 x 11 cm)
  const SPR_W = 48, SPR_H = 64, PIED_X = 24, PIED_Y = 61;   // planches collegueNN (perso48)
  const PERSOS = window.PERSOS.map((p) => p.prenom);   // donnees/persos.js (export_persos.py)
  const DISQUE = 20;             // diamètre du disque d'action (px de carte, ~30 cm)
  const PORTEE = 48;             // distance pieds -> sol sous l'objet pour agir (px, 75 cm)
  const TASSE = { w: 12, h: 12, ax: 6, ay: 8 };      // vignettes de donnees/tasses.png
  const SPRITES = "../sprites/";
  const EXPR = ["neutre", "peur", "surprise", "colere", "pleurs", "joie"];   // portraits 64x81
  const DUREE_LIGNE = 1.2;       // s pour écrire une ligne du bandeau (demandé : 1 à 1,5 s)
  const DLG = window.DIALOGUES;
  const LIGNES = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const CYCLE = [0, 1, 0, 2];    // neutre, pas A, neutre, pas B
  const ZONE_MORTE = 0.18;       // joystick

  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");

  // ---------------- chargement ----------------
  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });

  function decoderCollisions(n) {
    const bin = atob(n.collisions);
    const g = new Uint8Array(n.colonnes * n.lignes);
    for (let i = 0; i < g.length; i++) g[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return g;
  }

  const NIV = window.NIVEAUX;
  const niveaux = {
    rdc: { nom: "RDC", donnees: NIV.rdc, carte: "../maps/rdc_map.png", objets: "donnees/rdc_objets.png", autre: "etage" },
    etage: { nom: "Étage", donnees: NIV.etage, carte: "../maps/etage_map.png", objets: "donnees/etage_objets.png", autre: "rdc" },
  };

  // ---------------- état ----------------
  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
  const ui = {
    niveau: document.getElementById("niveau"),
    fondu: document.getElementById("fondu"),
    joystick: document.getElementById("joystick"),
    manette: document.getElementById("manette"),
    pouvoir: document.getElementById("pouvoir"),
    perso: document.getElementById("perso"),
    jeu: document.getElementById("jeu"),
    bulle: document.getElementById("bulle"),
    parole: document.getElementById("parole"),
    dlg: document.getElementById("dialogue"),
    dlgTexte: document.getElementById("dlg-texte"),
    dlgNom: document.getElementById("dlg-nom"),
    dlgG: document.getElementById("dlg-gauche"),
    dlgD: document.getElementById("dlg-droite"),
    dlgPrec: document.getElementById("dlg-prec"),
    dlgSuiv: document.getElementById("dlg-suiv"),
    dlgFin: document.getElementById("dlg-fin"),
    dlgNum: document.getElementById("dlg-num"),
  };
  let imTasses = null;

  let niv = null;                // niveau courant
  const planches = [];           // par collègue : { marche, action }
  let choix = 0;                 // indice du collègue incarné
  const perso = {
    x: 0, y: 0, dir: "bas", anim: 0, bouge: false,
    geste: -1,                   // temps écoulé dans le geste « tendre le bras » (s), -1 hors geste
    gesteFin: null,              // action exécutée quand le bras est tendu
    gesteRecharge: false,        // le geste est le super pouvoir (recharge à la fin)
    recharge: 0,                 // temps de recharge restant (s)
  };
  // personnage non joueur pour le test des dialogues : Arnaud dans le hall (Jean-Michel si on
  // incarne Arnaud)
  // parle : { dialogue: clé de DLG.longs } ou { bulle: clé de DLG.bulles } (bulle au-dessus de sa tête)
  const pnj = { niveau: "rdc", x: 300, y: 1230, dir: "bas", parle: { dialogue: "savon_arnaud" } };
  // PNJ de test : Arnaud (ou ?pnj=NN) ; Jean-Michel si le joueur incarne déjà ce collègue
  const PNJ_URL = parseInt(params.get("pnj"), 10);
  const PNJ_BASE = PNJ_URL >= 1 && PNJ_URL <= PERSOS.length ? PNJ_URL - 1 : 14;
  const idPnj = () => (choix === PNJ_BASE ? (PNJ_BASE === 0 ? 14 : 0) : PNJ_BASE);
  let escalierArme = true;       // évite l'aller-retour immédiat entre niveaux
  let transition = false;

  // ---------------- collisions ----------------
  function bloque(x, y) {
    const d = niv.donnees, c = d.case;
    const x0 = Math.floor((x - DEMI_L) / c), x1 = Math.floor((x + DEMI_L) / c);
    const y0 = Math.floor((y - HAUT) / c), y1 = Math.floor(y / c);
    if (x0 < 0 || y0 < 0 || x1 >= d.colonnes || y1 >= d.lignes) return true;
    if (niv.cle === pnj.niveau && Math.abs(x - pnj.x) <= 2 * DEMI_L && Math.abs(y - pnj.y) <= HAUT) return true;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++)
        if (niv.grille[j * d.colonnes + i]) return true;
    return false;
  }

  // Déplacement axe par axe, par petits pas ; glisse autour des coins (aide au passage des portes).
  function deplacer(dx, dy) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 1.5) || 1;
    const sx = dx / n, sy = dy / n;
    for (let k = 0; k < n; k++) {
      if (sx) {
        if (!bloque(perso.x + sx, perso.y)) perso.x += sx;
        else if (Math.abs(sy) < Math.abs(sx) * 0.4) contourner("y", sx);
      }
      if (sy) {
        if (!bloque(perso.x, perso.y + sy)) perso.y += sy;
        else if (Math.abs(sx) < Math.abs(sy) * 0.4) contourner("x", sy);
      }
    }
  }

  function contourner(axe, pas) {
    // le mouvement principal est bloqué : si un léger décalage latéral le libère, on glisse
    for (let off = 1; off <= 7; off++) {
      for (const s of [1, -1]) {
        const ox = axe === "x" ? s * off : pas, oy = axe === "y" ? s * off : pas;
        const lx = axe === "x" ? s * off : 0, ly = axe === "y" ? s * off : 0;
        if (!bloque(perso.x + lx, perso.y + ly) && !bloque(perso.x + ox, perso.y + oy)) {
          perso.x += axe === "x" ? s * Math.min(1, Math.abs(pas)) : 0;
          perso.y += axe === "y" ? s * Math.min(1, Math.abs(pas)) : 0;
          return;
        }
      }
    }
  }

  // ---------------- entrées ----------------
  const touches = new Set();
  const CODES = {
    gauche: ["ArrowLeft", "KeyA", "KeyQ"], droite: ["ArrowRight", "KeyD"],
    haut: ["ArrowUp", "KeyW", "KeyZ"], bas: ["ArrowDown", "KeyS"],
  };
  // e.code donne la touche physique : KeyW = Z en AZERTY, KeyA = Q. On accepte aussi KeyZ / KeyQ.
  addEventListener("keydown", (e) => {
    if (dlg) {                                   // dialogue long : le clavier sert à naviguer
      if (e.repeat) return;
      if (["ArrowRight", "Enter", "Space", "KeyE", "KeyD"].includes(e.code)) dlgSuivant(true);
      else if (["ArrowLeft", "KeyA", "KeyQ"].includes(e.code)) dlgPrecedent();
      e.preventDefault();
      return;
    }
    if (e.code === "Space" || e.code.startsWith("Shift")) { activerPouvoir(); e.preventDefault(); return; }
    if (e.code === "KeyP" && !e.repeat) { changerPerso(1); return; }
    if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { agirProche(); return; }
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

  function relacherManette() {
    joy.id = null; joy.x = joy.y = 0;
    ui.manette.style.transform = "";
  }

  const cam = { x: 0, y: 0 };    // coin haut gauche de la vue (px de carte), pour le toucher des personnages
  // zone de capture élargie : tout le quart inférieur gauche de l'écran
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !document.body.classList.contains("tactile-actif")) activerTactile();
    if (!dlg && !(e.target.closest && e.target.closest("button"))) {   // toucher un personnage : lui parler
      const a = personneSous(e.clientX, e.clientY);
      if (a) { e.preventDefault(); agir(a); return; }
    }
    if (!document.body.classList.contains("tactile-actif")) return;
    if (e.target === ui.pouvoir || ui.pouvoir.contains(e.target) || e.target === ui.perso) return;
    if (e.target.classList && e.target.classList.contains("action")) return;
    if (dlg) return;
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
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); activerPouvoir(); });
  ui.perso.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); changerPerso(1); });
  addEventListener("contextmenu", (e) => e.preventDefault());

  function activerTactile() { document.body.classList.add("tactile-actif"); }
  if (params.get("tactile") === "1" || (matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0))
    activerTactile();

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
    const k = Math.min(1, (m - ZONE_MORTE) / (0.85 - ZONE_MORTE)) / m;   // analogique, plein à 85 %
    return [joy.x * k, joy.y * k];
  }

  // ---------------- super pouvoir (provisoire : tendre le bras) ----------------
  function activerPouvoir() {
    if (perso.geste >= 0 || perso.recharge > 0 || transition) return;
    lancerGeste(null, true);
  }

  function lancerGeste(fin, recharge) {
    perso.geste = 0;
    perso.gesteFin = fin;
    perso.gesteRecharge = recharge;
  }

  // ---------------- objets amovibles et actions ----------------
  // Pour ce test : une tasse, sur un bureau de l'accueil au départ ; on peut la poser sur la table
  // de la salle de pause (ou la remettre à sa place). Points exportés par maps/rdc_map.py.
  let tasse = null;              // { niveau, x, y, sol, couleur, portee: bool }
  let supports = [];             // endroits où poser : { niveau, x, y, sol }
  const boutons = new Map();     // clé d'action -> bouton DOM

  function initObjets() {
    const p = niveaux.rdc.donnees.points;
    tasse = { niveau: "rdc", x: p.tasse.x, y: p.tasse.y, sol: p.tasse.sol, couleur: p.tasse.couleur, portee: false };
    supports = [
      { niveau: "rdc", x: p.table_pause.x, y: p.table_pause.y, sol: p.table_pause.sol },
      { niveau: "rdc", x: p.tasse.x, y: p.tasse.y, sol: p.tasse.sol },
    ];
  }

  // actions possibles sur le niveau courant : [clé, libellé, x, y (bouton), sol, effet]
  function actions() {
    const l = [];
    if (perso.geste >= 0 || transition || dlg) return l;
    if (!tasse.portee && tasse.niveau === niv.cle)
      l.push(["prendre", "Prendre", tasse.x, tasse.y - 3, tasse.sol, () => {
        tasse.portee = true;
        dire(DLG.bulles.prendre_tasse);
      }]);
    if (tasse.portee)
      supports.forEach((s, i) => {
        if (s.niveau === niv.cle)
          l.push(["poser" + i, "Poser", s.x, s.y - 3, s.sol, () => {
            Object.assign(tasse, { portee: false, niveau: s.niveau, x: s.x, y: s.y, sol: s.sol });
            dire(i === 0 ? DLG.bulles.poser_tasse_pause : DLG.bulles.poser_tasse_accueil);
          }]);
      });
    return l;
  }

  // personnages : pas de disque, on touche (ou clique) le personnage lui-même
  function personnes() {
    if (perso.geste >= 0 || transition || dlg || pnj.niveau !== niv.cle) return [];
    return [["parler", "Parler", pnj.x, pnj.y - 34, pnj.y, () => parlerA(pnj), true, pnj]];
  }
  function parlerA(p) {
    p.dir = versDir(perso.x - p.x, perso.y - p.y);                    // se tourne vers le joueur
    if (p.parle.dialogue) ouvrirDialogue(p.parle.dialogue);
    else dire(DLG.bulles[p.parle.bulle], p);
  }
  // personnage sous un point de l'écran (silhouette ~28 x 60 px au-dessus des pieds)
  function personneSous(clientX, clientY) {
    const z = ecran.getBoundingClientRect(), f = ecran.width / z.width / echelle;
    const wx = cam.x + (clientX - z.left) * f, wy = cam.y + (clientY - z.top) * f;
    return personnes().find((a) => Math.abs(wx - a[7].x) <= 14 && wy >= a[7].y - 60 && wy <= a[7].y + 3);
  }
  ecran.addEventListener("pointermove", (e) => { ecran.style.cursor = personneSous(e.clientX, e.clientY) ? "pointer" : ""; });

  const distance = (x, sol) => Math.hypot(perso.x - x, perso.y - sol);

  const versDir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : (dy < 0 ? "haut" : "bas"));

  function agir(a) {
    const [, , x, , sol, effet, sansGeste] = a;
    if (distance(x, sol) > PORTEE) { bulle("Trop loin : approche-toi"); return; }
    perso.dir = versDir(x - perso.x, sol - perso.y);                // se tourner vers l'objet
    if (sansGeste) effet();
    else lancerGeste(effet, false);
  }

  // ---------------- dialogues ----------------
  // bulle courte : suit la tête du personnage, le jeu continue
  let parole = null;             // { texte, reste (s) }
  function dire(texte, qui = perso) {
    parole = { texte, qui, reste: 1.5 + texte.length * 0.05 };
    ui.parole.textContent = texte;
  }

  // dialogue long : jeu en pause, bandeau en bas
  let dlg = null;                // { repliques, i, n (caractères affichés) }
  function ouvrirDialogue(cle) {
    dlg = { repliques: DLG.longs[cle], i: 0, n: 0 };
    pnj.dir = versDir(perso.x - pnj.x, perso.y - pnj.y);             // face à face
    parole = null;
    relacherManette();
    touches.clear();
    document.body.classList.add("dialogue-actif");
    afficherReplique();
  }
  function fermerDialogue() {
    dlg = null;
    document.body.classList.remove("dialogue-actif");
  }
  function dlgSuivant(clavier) {
    const r = dlg.repliques[dlg.i];
    if (dlg.n < r.texte.length) { dlg.n = r.texte.length; majTexte(); return; }   // 1er appui : réplique entière
    if (dlg.i < dlg.repliques.length - 1) { dlg.i++; dlg.n = 0; afficherReplique(); }
    else if (clavier) fermerDialogue();
  }
  function dlgPrecedent() {
    if (dlg.i === 0) return;
    dlg.i--;
    dlg.n = dlg.repliques[dlg.i].texte.length;                        // réplique déjà lue : entière
    afficherReplique();
  }
  const SANS_MIROIR = [11];   // portraits à inscription, jamais retournés (Guillaume : « BAEL »)
  function portraitStyle(el, idPerso, expr, k) {
    el.style.backgroundImage = `url(${SPRITES}collegue${String(idPerso + 1).padStart(2, "0")}_portraits.png)`;
    el.style.backgroundSize = `${384 * k}px ${81 * k}px`;
    el.style.backgroundPosition = `${-EXPR.indexOf(expr) * 64 * k}px 0`;
    el.style.width = `${64 * k}px`;
    el.style.height = `${81 * k}px`;
  }
  function afficherReplique() {
    const r = dlg.repliques[dlg.i], dernier = dlg.i === dlg.repliques.length - 1;
    // portraits x2 par rapport à la carte, réduits si les deux ne tiennent pas côte à côte
    const largeur = document.getElementById("jeu").clientWidth;
    const k = Math.max(1, Math.min(Math.round(2 * echelle / (window.devicePixelRatio || 1)),
                                   Math.floor((largeur - 36) / (2 * 64))));
    // le personnage rencontré à gauche, le collègue incarné à droite ; chacun garde sa dernière expression
    const exprDe = (qui) => {
      for (let j = dlg.i; j >= 0; j--) if (dlg.repliques[j].qui === qui) return dlg.repliques[j].expr;
      return "neutre";
    };
    portraitStyle(ui.dlgG, idPnj(), exprDe("pnj"), k);
    portraitStyle(ui.dlgD, choix, exprDe("joueur"), k);
    ui.dlgD.classList.toggle("sans-miroir", SANS_MIROIR.includes(choix));
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = r.qui === "pnj" ? PERSOS[idPnj()] : PERSOS[choix];
    ui.dlgNom.classList.toggle("droite", r.qui === "joueur");
    ui.dlgNum.textContent = `${dlg.i + 1} / ${dlg.repliques.length}`;
    ui.dlgPrec.disabled = dlg.i === 0;
    ui.dlgSuiv.disabled = dernier;
    ui.dlgFin.disabled = !dernier;
    // vitesse d'écriture : le texte complet est mesuré dans le bandeau -> nombre de lignes
    ui.dlgTexte.textContent = r.texte;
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

  function agirProche() {
    let mieux = null;
    for (const a of [...actions(), ...personnes()]) if (!mieux || distance(a[2], a[4]) < distance(mieux[2], mieux[4])) mieux = a;
    if (mieux) agir(mieux);
  }

  let minuterieBulle = 0;
  function bulle(texte) {
    ui.bulle.textContent = texte;
    ui.bulle.classList.add("visible");
    clearTimeout(minuterieBulle);
    minuterieBulle = setTimeout(() => ui.bulle.classList.remove("visible"), 1300);
  }

  // place les boutons d'action à l'écran (coordonnées carte -> CSS)
  function majBoutons(camX, camY) {
    const dpr = window.devicePixelRatio || 1, k = echelle / dpr;
    const vus = new Set();
    for (const a of actions()) {
      const [cle, libelle, x, y, sol] = a;
      let b = boutons.get(cle);
      if (!b) {
        b = document.createElement("button");
        b.className = "action";
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); agir(b.action); });
        ui.jeu.appendChild(b);
        boutons.set(cle, b);
      }
      b.action = a;
      b.setAttribute("aria-label", libelle);
      b.style.setProperty("--d", `${Math.round(DISQUE * k)}px`);
      b.style.left = `${(x - camX) * k}px`;
      b.style.top = `${(y - camY) * k}px`;
      b.classList.toggle("proche", distance(x, sol) <= PORTEE);
      vus.add(cle);
    }
    for (const [cle, b] of boutons) if (!vus.has(cle)) { b.remove(); boutons.delete(cle); }
  }

  function dessinerJoueur() {
    const px = Math.round(perso.x) - PIED_X, py = Math.round(perso.y) - PIED_Y;
    const pl = planches[choix];
    const [im, col] = perso.geste >= 0 ? [pl.action, colonneGeste(perso.geste)]
      : [pl.marche, perso.bouge ? CYCLE[Math.floor(perso.anim) % 4] : 0];
    ctx.drawImage(im, col * SPR_W, LIGNES[perso.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
    if (tasse.portee && perso.dir !== "haut") dessinerTasse(...main());
    return [px, py];
  }

  function dessinerPnj() {
    const px = pnj.x - PIED_X, py = pnj.y - PIED_Y;
    ctx.drawImage(planches[idPnj()].marche, 0, LIGNES[pnj.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);
    return [px, py];
  }

  function dessinerTasse(x, y) {
    ctx.drawImage(imTasses, tasse.couleur * TASSE.w, 0, TASSE.w, TASSE.h,
      Math.round(x) - TASSE.ax, Math.round(y) - TASSE.ay, TASSE.w, TASSE.h);
  }

  // position de la main : frame du geste en cours, sinon bras à mi-course (porter)
  function main() {
    const m = window.PERSOS[choix].mains[perso.dir];
    const [hx, hy] = m[perso.geste >= 0 ? colonneGeste(perso.geste) : 0];
    return [Math.round(perso.x) - PIED_X + hx, Math.round(perso.y) - PIED_Y + hy + 3];
  }

  function colonneGeste(t) {
    for (const [col, d] of GESTE) { if (t < d) return col; t -= d; }
    return 0;
  }

  function changerPerso(pas) {
    choix = (choix + pas + PERSOS.length) % PERSOS.length;
    ui.perso.textContent = PERSOS[choix] + " ⟳";
  }

  // ---------------- niveaux et escalier ----------------
  function entrer(nom, x, y, dir) {
    niv = niveaux[nom];
    perso.x = x; perso.y = y; perso.dir = dir;
    niv.cle = nom;
    ui.niveau.textContent = niv.nom;
  }

  function verifierEscalier() {
    const e = niv.donnees.escalier;
    const dist = Math.hypot(perso.x - e.x, perso.y - e.y);
    if (dist > e.r * 0.7) escalierArme = true;
    if (!escalierArme || transition || dist > e.r * 0.45) return;
    escalierArme = false;
    transition = true;
    ui.fondu.classList.add("noir");
    setTimeout(() => {
      const autre = niveaux[niv.autre].donnees.escalier;
      entrer(niv.autre, autre.x + autre.r + 14, autre.y, "droite");   // palier à l'est de l'escalier
      ui.fondu.classList.remove("noir");
      setTimeout(() => { transition = false; }, 150);
    }, 240);
  }

  // ---------------- boucle ----------------
  function maj(dt) {
    if (dlg) {                                   // pause : seul le texte avance
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (parole && (parole.reste -= dt) <= 0) parole = null;
    const geste = perso.geste >= 0;
    let [vx, vy] = transition || geste ? [0, 0] : direction();   // immobile pendant le geste
    const m = Math.hypot(vx, vy);
    perso.bouge = m > 0;
    if (geste) {
      perso.geste += dt;
      if (perso.gesteFin && perso.geste >= GESTE[0][1]) { perso.gesteFin(); perso.gesteFin = null; }
      if (perso.geste >= DUREE_POUVOIR) {
        perso.geste = -1;
        if (perso.gesteRecharge) perso.recharge = RECHARGE;
      }
    } else if (perso.recharge > 0) perso.recharge = Math.max(0, perso.recharge - dt);

    if (perso.bouge) {
      // orientation : axe dominant, avec hystérésis pour éviter le clignotement en diagonale
      const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
      const actuelleH = perso.dir === "gauche" || perso.dir === "droite";
      if (horiz || (!vert && actuelleH)) perso.dir = vx < 0 ? "gauche" : "droite";
      else perso.dir = vy < 0 ? "haut" : "bas";
      deplacer(vx * VITESSE * dt, vy * VITESSE * dt);
      perso.anim += dt * 7.5 * Math.min(1, m + 0.25);
    } else {
      perso.anim = 0;
    }
    if (!transition) verifierEscalier();

    // bouton : jauge de recharge
    const b = ui.pouvoir;
    const pouvoir = perso.geste >= 0 && perso.gesteRecharge;
    b.classList.toggle("actif", pouvoir);
    b.classList.toggle("recharge", perso.recharge > 0);
    const charge = pouvoir ? 1 - perso.geste / DUREE_POUVOIR : 1 - perso.recharge / RECHARGE;
    b.style.setProperty("--charge", `${Math.round(charge * 360)}deg`);
  }

  let echelle = 3, vueW = 0, vueH = 0;

  function redimensionner() {
    // format portrait : plein écran sur téléphone, colonne centrée (9:16 au plus large) sur PC
    const dpr = window.devicePixelRatio || 1;
    const largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    ecran.width = Math.round(largeur * dpr);
    ecran.height = Math.round(innerHeight * dpr);
    // échelle entière : environ 6 m de large visibles
    echelle = Math.max(2, Math.round(ecran.width / 384));
    vueW = ecran.width / echelle;
    vueH = ecran.height / echelle;
  }
  addEventListener("resize", redimensionner);

  function dessiner() {
    const d = niv.donnees;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#1c1c22";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    ctx.imageSmoothingEnabled = false;

    // caméra centrée sur le personnage, bornée à la carte
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    let camX = borne(perso.x - vueW / 2, d.largeur, vueW);
    let camY = borne(perso.y - 28 - vueH / 2, d.hauteur, vueH);
    camX = Math.round(camX * echelle) / echelle;
    camY = Math.round(camY * echelle) / echelle;
    ctx.setTransform(echelle, 0, 0, echelle, -camX * echelle, -camY * echelle);
    cam.x = camX; cam.y = camY;

    ctx.drawImage(niv.imCarte, 0, 0);
    if (DEBUG) dessinerDebug();

    // tasse posée derrière le personnage (sol plus haut que ses pieds)
    const tassePosee = !tasse.portee && tasse.niveau === niv.cle;
    if (tassePosee && tasse.sol <= perso.y) dessinerTasse(tasse.x, tasse.y);
    // tasse portée : derrière le corps quand il nous tourne le dos
    if (tasse.portee && perso.dir === "haut") dessinerTasse(...main());

    // personnages triés par profondeur (pieds) ; après chacun, les calques d'objets situés devant
    // lui (clé de profondeur > pieds) qui le recouvrent ; les meubles en volume sont découpés en
    // bandes, chacune avec sa propre profondeur
    const entites = [{ y: perso.y, dessin: dessinerJoueur }];
    if (pnj.niveau === niv.cle) entites.push({ y: pnj.y, dessin: dessinerPnj });
    entites.sort((a, b) => a.y - b.y);
    for (const e of entites) {
      const [px, py] = e.dessin();
      for (const [cle, x, y, w, h, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + SPR_W || x + w < px || y > py + SPR_H || y + h < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, w, h, x, y, w, h);
      }
    }
    // tasse posée devant le personnage : par-dessus les calques (elle est sur le meuble)
    if (tassePosee && tasse.sol > perso.y) dessinerTasse(tasse.x, tasse.y);

    majBoutons(camX, camY);
    // bulle courte au-dessus de la tête (coordonnées carte -> CSS)
    ui.parole.classList.toggle("visible", !!parole);
    if (parole) {
      const k = echelle / (window.devicePixelRatio || 1);
      ui.parole.style.left = `${(parole.qui.x - camX) * k}px`;
      ui.parole.style.top = `${(parole.qui.y - PIED_Y - camY) * k}px`;
    }
  }

  function dessinerDebug() {
    const d = niv.donnees, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.35)";
    for (let j = 0; j < d.lignes; j++)
      for (let i = 0; i < d.colonnes; i++)
        if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    const e = d.escalier;
    ctx.strokeStyle = "#08f";
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.45, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#0f0";
    ctx.strokeRect(perso.x - DEMI_L, perso.y - HAUT, DEMI_L * 2 + 1, HAUT + 1);
  }

  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0);
    avant = t;
    maj(dt);
    dessiner();
    requestAnimationFrame(boucle);
  }

  // ---------------- démarrage ----------------
  async function demarrer() {
    redimensionner();
    const num = (i) => String(i + 1).padStart(2, "0");
    const [persos, ims] = await Promise.all([
      Promise.all(PERSOS.map((_, i) => Promise.all([
        charger(`${SPRITES}collegue${num(i)}_sheet.png`), charger(`${SPRITES}collegue${num(i)}_action.png`),
        charger(`${SPRITES}collegue${num(i)}_portraits.png`)]))),
      Promise.all(Object.values(niveaux).flatMap((n) => [charger(n.carte), charger(n.objets)])),
    ]);
    imTasses = await charger("donnees/tasses.png");
    persos.forEach(([marche, action]) => planches.push({ marche, action }));
    const demande = parseInt(params.get("perso"), 10);
    changerPerso(demande >= 1 && demande <= PERSOS.length ? demande - 1 : 0);
    Object.values(niveaux).forEach((n, i) => {
      n.imCarte = ims[2 * i];
      n.imObjets = ims[2 * i + 1];
      n.grille = decoderCollisions(n.donnees);
    });
    const dep = niveaux.rdc.donnees.depart;
    entrer("rdc", dep.x, dep.y, "bas");
    initObjets();
    window.__jeu = { perso, niveaux, get niveau() { return niv; }, get choix() { return PERSOS[choix]; }, get tasse() { return tasse; }, get dlg() { return dlg; }, get parole() { return parole; }, get cam() { return cam; }, pnj, actions, personnes, agir, activerPouvoir };   // tests
    requestAnimationFrame(boucle);
  }

  demarrer().catch((err) => {
    document.body.insertAdjacentHTML("beforeend",
      `<p style="color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
