/* Écran d'accueil « ECB - Une journée ordinaire ».
 *
 * Déroulé (secondes) : fondu depuis le noir ; aurore (ciel de nuit -> matin, étoiles qui s'éteignent, soleil qui
 * se lève derrière le pignon d'ECB, façades qui s'éclairent) ; pendant ce temps les collègues arrivent un par un et
 * entrent par la porte vitrée (demande de Camille du 2026-12-22 : Arnaud d'abord, qui allume la lumière du hall,
 * Jérémie en trottinette, Adelson qui s'endort en route, Guillaume en volant, Camille en retard qui rate la porte) ;
 * une fois tout le monde rentré, le logo tombe en haut de l'écran ; il se fissure, le coin bas gauche tombe sur le
 * trottoir, le B se décroche et pendouille ; le sous-titre s'écrit ; les boutons « Jouer » et « Code de sauvegarde »
 * apparaissent.
 * L'animation se voit toujours en entière (décision de Camille du 2026-12-20). « Continuer » apparaît en premier quand
 * une partie est gardée dans le navigateur (code du dernier niveau fini, par partie.js).
 *
 * Rendu en pixel art sur deux résolutions : ciel, soleil, logo à 192 px de large (12 px/m, agrandis x3 sans lissage) ;
 * rue et collègues à 576 px (36 px/m, comme le teaser), pour que les personnages 48 x 64 y tiennent à leur taille.
 * Logo, fissures : sprites/accueil.py -> sprites/accueil_logo.png, donnees/accueil.js.
 * Rue fine, porte ouverte, trottinette : sprites/accueil_rue.py -> sprites/accueil_decor.png, accueil_rue.png,
 * donnees/accueil_rue.js.
 * Tests : ?vite=4 (tout plus vite), ?fin=1 (directement l'état final), ?t=9.5 (image figée à cet instant).
 */
(() => {
  "use strict";
  const A = window.ACCUEIL;
  const RUE = window.ACCUEIL_RUE;
  const S = window.SAUVEGARDE;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.25, Number(params.get("vite")) || 1);
  const FIGE = params.has("t") ? Number(params.get("t")) : null;     // ?t=9.5 : image figée à cet instant (captures)
  const SPRITES = "../sprites/";
  const L = 192;                                   // largeur du ciel et du logo en pixels d'art (12 px/m)
  const K = RUE.k;                                 // la rue et les collègues sont 3 fois plus fins (36 px/m)
  const F = A.facade, LG = A.logo;

  // ---------------- calendrier ----------------
  // (les arrivées des collègues sont réglées plus bas, section « collègues » ; T_LOGO suit la dernière entrée)
  const T_AUBE = 20;           // durée de l'aurore (0 -> 1)
  const T_LOGO = 23.2;         // le logo tombe, une fois tout le monde rentré
  const T_FISSURE = T_LOGO + 1.8;   // les fissures courent
  const T_COIN = T_LOGO + 2.65;     // le coin se détache
  const T_B = T_LOGO + 3.3;         // le B se décroche
  const T_TITRE = T_LOGO + 4.4;     // sous-titre
  const T_BOUTONS = T_LOGO + 6.0;   // boutons
  const T_FIN = T_LOGO + 6.8;

  // un canevas fin (576 px de large) à l'écran ; ciel et logo dessinés en basse définition puis agrandis
  const ecran = document.getElementById("ecran");
  const ecranCtx = ecran.getContext("2d");
  const basse = () => { const c = document.createElement("canvas"); return [c, c.getContext("2d")]; };
  const [cielCv, cielCtx] = basse(), [logoCv, logoCtx] = basse();
  let ctx = cielCtx;                               // contexte basse définition en cours (ciel, puis logo)
  const ui = {
    titre: document.getElementById("sous-titre"),
    menu: document.getElementById("menu"),
    jouer: document.getElementById("jouer"),
    code: document.getElementById("code"),
    saisie: document.getElementById("saisie"),
    champ: document.getElementById("champ"),
    erreur: document.getElementById("erreur"),
    annuler: document.getElementById("annuler"),
    continuer: document.getElementById("continuer"),
    fondu: document.getElementById("fondu"),
  };

  // partie en cours gardée dans le navigateur (dernier code de fin de niveau)
  let codeGarde = null;
  try { codeGarde = localStorage.getItem("ecb-une-journee-ordinaire.code"); } catch (e) { codeGarde = null; }
  if (!S.lire(codeGarde)) codeGarde = null;
  if (codeGarde) document.getElementById("continuer").hidden = false;

  let Hc = 341, k = 2, img = null;          // hauteur du canevas (px d'art), échelle CSS
  let yFac = 0;                              // ordonnée du haut de l'image de façade
  const LOGO_X = Math.round((L - LG.taille) / 2), LOGO_Y = 12;

  function redimensionner() {
    const largeur = Math.min(innerWidth, Math.round(innerHeight * 9 / 16));
    document.documentElement.style.setProperty("--largeur", largeur + "px");
    k = largeur / L;
    Hc = Math.max(300, Math.round(innerHeight / k));
    ecran.width = L * K; ecran.height = Hc * K;
    for (const c of [cielCv, logoCv]) { c.width = L; c.height = Hc; }
    img = cielCtx.createImageData(L, Hc);
    const st = document.documentElement.style;
    st.setProperty("--st-haut", `${(LOGO_Y + LG.taille + 6) * k}px`);
    st.setProperty("--st-taille", `${Math.round(10.5 * k)}px`);
    st.setProperty("--menu-bas", `${Math.round(6 * k)}px`);
    placerFacade();
    for (const c of [ecranCtx, cielCtx, logoCtx]) c.imageSmoothingEnabled = false;
    if (etoiles.length === 0) creerEtoiles();
  }

  // Le fond est remonté pour que la façade et son trottoir restent au-dessus des boutons (2 ou 3 selon
  // « Continuer ») ; la chaussée est prolongée vers le bas (dessinerFacade). Jamais plus bas que l'image calée en bas.
  const MARGE_MENU = 4;                       // px d'art entre le bas du trottoir et le haut du premier bouton
  const BAS_TROTTOIR = 12;                    // bas du trottoir, bordure comprise, sous F.sol
  const BANDE_ROUTE = 40;                     // les 40 dernières lignes de la façade : asphalte seul
  function placerFacade() {
    const r = ecran.getBoundingClientRect(), m = ui.menu.getBoundingClientRect();
    const hautMenu = r.height > 0 ? (m.top - r.top) * Hc / r.height : Hc;
    yFac = Math.min(Hc - F.h, Math.floor(hautMenu - MARGE_MENU - BAS_TROTTOIR - F.sol));
  }
  // la police des boutons arrive après le premier calcul : on recale une fois chargée
  if (document.fonts) document.fonts.ready.then(() => placerFacade());

  const charger = (src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ko(new Error("Image introuvable : " + src));
    im.src = src;
  });

  // ---------------- outils ----------------
  const lerp = (a, b, t) => a + (b - a) * t;
  const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lisse = (t) => { t = borne(t); return t * t * (3 - 2 * t); };
  const melangeC = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  function aleat(graine) {           // générateur déterministe
    let s = graine >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

  // ---------------- ciel ----------------
  // couleurs du ciel (haut, milieu, horizon) à quatre instants de l'aurore
  const CIELS = [
    { t: 0.00, c: [[8, 10, 30], [20, 20, 54], [44, 34, 80]] },
    { t: 0.35, c: [[22, 26, 74], [92, 58, 120], [214, 104, 92]] },
    { t: 0.62, c: [[52, 78, 150], [196, 120, 150], [255, 172, 108]] },
    { t: 1.00, c: [[86, 138, 206], [160, 190, 226], [255, 214, 170]] },
  ];
  function couleursCiel(a) {
    let i = 0;
    while (i < CIELS.length - 2 && a > CIELS[i + 1].t) i++;
    const c0 = CIELS[i], c1 = CIELS[i + 1];
    const u = lisse((a - c0.t) / (c1.t - c0.t));
    return c0.c.map((c, j) => melangeC(c, c1.c[j], u));
  }

  let etoiles = [];
  function creerEtoiles() {
    const r = aleat(73);
    etoiles = Array.from({ length: 46 }, () => ({ x: Math.floor(r() * L), y: Math.floor(r() * 150), p: r() * 6.28, b: r() }));
  }

  // nuages : ellipses (centre, demi-axes), dérivent lentement
  const NUAGES = [
    { x: 30, y: 60, v: 1.2, e: [[0, 0, 14, 4], [10, -3, 10, 4], [-10, 1, 9, 3], [20, 1, 8, 3]] },
    { x: 150, y: 36, v: 0.8, e: [[0, 0, 12, 3], [-9, 1, 9, 3], [9, -2, 8, 3]] },
    { x: 120, y: 118, v: 1.6, e: [[0, 0, 18, 3], [12, -2, 10, 3], [-14, 1, 8, 2]] },
  ];
  for (const n of NUAGES) {
    n.px = [];
    for (let dy = -8; dy <= 6; dy++) for (let dx = -30; dx <= 32; dx++) {
      if (n.e.some(([cx, cy, rx, ry]) => ((dx - cx) / rx) ** 2 + ((dy - cy) / ry) ** 2 <= 1)) n.px.push([dx, dy]);
    }
    const bas = new Map();
    for (const [dx, dy] of n.px) bas.set(dx, Math.max(bas.get(dx) ?? -99, dy));
    n.bas = bas;
  }

  // ---------------- état ----------------
  let T = 0;
  let fini = false;
  const logo = { y: -LG.taille - 20, vy: 0, pose: false, secousse: 0 };
  const coin = { actif: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, rebonds: 0, pose: false };
  const B = { a: 0, w: 0, libre: false, tendu: false };
  // le B (10 x 13) pend à un fil attaché à son haut, ACCROCHE px de son bord gauche : au repos, son centre est sous le clou
  const BT = LG.bTourne, FIL = -BT.clou[1];
  const B_CIBLE = Math.atan2(5 - BT.clou[0], FIL + 6.5);
  const B_CHUTE = 0.14;                           // le B glisse de FIL px avant que le fil ne se tende
  let debris = [], poussieres = [];
  let secousseEcran = 0;
  let titreFait = false, boutonsFaits = false;
  let sonore = false;                              // bruitages seulement en temps réel (pas pendant ?fin=1, ?t=)

  const SOL_ECRAN = () => yFac + F.sol + 4;        // trottoir

  // pixels de fissure, dans l'ordre, avec leur instant d'apparition (s après T_FISSURE)
  const FISSURES = [];
  (function () {
    const plan = { haut: [0, 0.38], droite: [0.12, 0.34], b: [0.3, 0.46], lien: [0.38, 0.58], coin: [0.52, 0.82] };
    for (const [nom, [t0, t1]] of Object.entries(plan)) {
      const pts = LG.fissures[nom];
      pts.forEach(([x, y], i) => FISSURES.push({ x, y, t: t0 + (t1 - t0) * i / Math.max(1, pts.length - 1), coin: nom === "coin" }));
    }
  })();

  // ---------------- mise à jour ----------------
  function maj(dt) {
    T += dt;
    // logo : chute avec rebonds
    if (T >= T_LOGO && !logo.pose) {
      logo.vy += 900 * dt;
      logo.y += logo.vy * dt;
      if (logo.y >= LOGO_Y) {
        logo.y = LOGO_Y;
        if (logo.vy > 60) { logo.vy *= -0.28; if (logo.vy < -40) { secousseEcran = 0.18; } }
        else { logo.vy = 0; logo.pose = true; }
      }
    }
    // fissures : tremblement du logo
    const tf = T - T_FISSURE;
    if (sonore && tf >= 0 && tf - dt < 0) SONS.jouer("logo_craque");
    logo.secousse = tf > 0 && tf < 0.9 ? 1 : 0;
    if (tf > 0 && tf < 0.9 && Math.random() < dt * 30) {
      const p = FISSURES[Math.floor(Math.random() * FISSURES.length)];
      if (p.t < tf) debris.push(particule(LOGO_X + p.x, LOGO_Y + p.y, Math.random() < 0.7 ? "#7a0006" : "#e8e4dc"));
    }
    // coin qui tombe
    if (T >= T_COIN && !coin.actif && !coin.pose) {
      coin.actif = true;
      const [, , w, h] = LG.coin;
      coin.x = LOGO_X + LG.coinPos[0] + w / 2; coin.y = LOGO_Y + LG.coinPos[1] + h / 2;
      coin.vx = -34; coin.vy = -30; coin.w = -2.6; coin.a = 0;
      if (sonore) SONS.jouer("coin_casse");
      for (let i = 0; i < 10; i++) debris.push(particule(coin.x + 10, coin.y - 6, i % 3 ? "#9a0008" : "#d8d2c6"));
    }
    if (coin.actif) {
      coin.vy += 420 * dt;
      coin.x += coin.vx * dt; coin.y += coin.vy * dt; coin.a += coin.w * dt;
      if (coin.rebonds) coin.a += (-0.12 - coin.a) * Math.min(1, 10 * dt);   // retombe presque à plat
      const sol = SOL_ECRAN() + 3 - LG.coin[3] / 2;          // posé sur le trottoir
      if (coin.y >= sol && coin.vy > 0) {
        coin.y = sol;
        if (coin.rebonds === 0) {
          coin.vy *= -0.3; coin.vx *= 0.5; coin.w *= 0.45; coin.rebonds = 1;
          secousseEcran = 0.25;
          if (sonore) SONS.jouer("coin_sol");
          for (let i = 0; i < 14; i++) poussieres.push(nuagePoussiere(coin.x + (Math.random() - 0.5) * 24, sol + LG.coin[3] / 2));
        } else {
          coin.actif = false; coin.pose = true; coin.vx = coin.vy = coin.w = 0;
          if (sonore) SONS.jouer("coin_sol", { volume: 0.3, vitesse: 1.25 });
          for (let i = 0; i < 5; i++) poussieres.push(nuagePoussiere(coin.x + (Math.random() - 0.5) * 16, sol + LG.coin[3] / 2));
        }
      }
    }
    // B : se décroche (pivot sur le clou en haut à gauche), oscillation amortie
    if (T >= T_B) {
      if (!B.libre) {
        B.libre = true;
        for (let i = 0; i < 4; i++) debris.push(particule(LOGO_X + LG.bPos[0] + 4, LOGO_Y + LG.bPos[1] + 6, "#e8e4dc"));
      }
      if (T >= T_B + B_CHUTE) {
        if (!B.tendu) { B.tendu = true; B.w = 2.6; secousseEcran = Math.max(secousseEcran, 0.08); }
        const acc = -30 * Math.sin(B.a - B_CIBLE) - 0.9 * B.w;
        B.w += acc * dt; B.a += B.w * dt;
      }
    }
    // particules
    for (const p of debris) { p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.v -= dt; }
    debris = debris.filter((p) => p.v > 0 && p.y < Hc);
    for (const p of poussieres) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 0.96; p.r += 6 * dt; p.v -= dt; }
    poussieres = poussieres.filter((p) => p.v > 0);
    secousseEcran = Math.max(0, secousseEcran - dt);

    if (T >= T_TITRE && !titreFait) { titreFait = true; ecrireTitre(); }
    if (T >= T_BOUTONS && !boutonsFaits) { boutonsFaits = true; montrerBoutons(); }
    if (T >= T_FIN) fini = true;
  }

  function particule(x, y, c) {
    return { x, y, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, v: 0.6 + Math.random() * 0.8, c };
  }
  function nuagePoussiere(x, y) {
    return { x, y, vx: (Math.random() - 0.5) * 20, vy: -6 - Math.random() * 10, r: 1 + Math.random() * 2, v: 0.8 + Math.random() * 0.6 };
  }

  // ---------------- dessin ----------------
  let imLogo, facTeinte, decorCtx;                 // facTeinte : la rue composée (décor, vitres, collègues)
  let gens, gensCtx, facCtx;                       // gens : calque des collègues ; facCtx : calque en cours de dessin
  const ombres = {};
  function silhouette([x, y, w, h]) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.drawImage(imLogo, x, y, w, h, 0, 0, w, h);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "rgba(10,10,30,.3)";
    g.fillRect(0, 0, w, h);
    return c;
  }

  function aube() { return lisse(T / T_AUBE) * 0.5 + borne(T / T_AUBE) * 0.5; }

  function soleil(a) {
    // se lève derrière le pignon gauche d'ECB (l'est est à gauche : on regarde une façade nord)
    const x = 66 + a * 6;
    const y = lerp(yFac + F.sol - 50, yFac + 30, lisse((a - 0.15) / 0.85));
    return { x, y, r: lerp(10, 8, a) };
  }

  function dessinerCiel(a) {
    const [haut, milieu, horizon] = couleursCiel(a);
    const sol = yFac + F.sol;
    const sun = soleil(a);
    const halo = lisse((a - 0.12) / 0.5);
    const coulSoleil = melangeC([255, 120, 60], [255, 246, 214], lisse((a - 0.2) / 0.7));
    const d = img.data;
    for (let y = 0; y < Hc; y++) {
      const u = borne(y / sol);
      const c = u < 0.55 ? melangeC(haut, milieu, lisse(u / 0.55)) : melangeC(milieu, horizon, lisse((u - 0.55) / 0.45));
      for (let x = 0; x < L; x++) {
        let r = c[0], g = c[1], b = c[2];
        const dx = x - sun.x, dy = y - sun.y;
        const d2 = dx * dx + dy * dy;
        if (halo > 0) {
          const h = halo * (1 / (1 + d2 / 260)) * 0.85;
          r += (255 - r) * h; g += (200 - g) * h * 0.9; b += (150 - b) * h * 0.6;
        }
        if (d2 <= sun.r * sun.r) { r = coulSoleil[0]; g = coulSoleil[1]; b = coulSoleil[2]; }
        const s = BAYER[(y & 3) * 4 + (x & 3)] * 10;          // tramage par paliers de 10
        const i = (y * L + x) * 4;
        d[i] = Math.round((r + s) / 10) * 10; d[i + 1] = Math.round((g + s) / 10) * 10; d[i + 2] = Math.round((b + s) / 10) * 10;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // étoiles
    const ve = 1 - lisse(a / 0.45);
    if (ve > 0) {
      for (const e of etoiles) {
        const sc = 0.55 + 0.45 * Math.sin(T * 2.2 + e.p);
        ctx.fillStyle = `rgba(255,250,230,${(ve * sc * (0.4 + 0.6 * e.b)).toFixed(3)})`;
        ctx.fillRect(e.x, e.y, 1, 1);
      }
    }
    // nuages : dessus sombre la nuit, dessous éclairé en rose à l'aurore, blanc le matin
    const dessus = melangeC(melangeC([36, 36, 66], [150, 104, 148], lisse(a / 0.5)), [244, 240, 236], lisse((a - 0.5) / 0.5));
    const dessous = melangeC(melangeC([52, 44, 80], [255, 150, 120], lisse(a / 0.45)), [255, 226, 200], lisse((a - 0.55) / 0.45));
    for (const n of NUAGES) {
      const nx = Math.round(n.x + T * n.v);
      for (const [dx, dy] of n.px) {
        const bas = n.bas.get(dx);
        const c = dy >= bas - 1 ? dessous : dessus;
        ctx.fillStyle = `rgb(${c.map(Math.round).join(",")})`;
        ctx.fillRect(nx + dx, n.y + dy, 1, 1);
      }
    }
  }

  // ---------------- collègues qui arrivent (rue fine, 36 px/m) ----------------
  // Chaque collègue suit une piste de clés [t, x, y, dir] (pieds, px fins de la façade) : il marche sur le trottoir
  // jusqu'à la porte vitrée, se tourne, monte dans l'embrasure et s'efface dans la pénombre du hall.
  // Demande de Camille (2026-12-22) : ordre et côtés imposés, environ 1 s d'écart (jamais le même) entre deux arrivées.
  const SOLF = RUE.sol;                            // pied des façades (haut du trottoir)
  const PORTE = RUE.porte;                         // vantail qui s'ouvre [x, y, l, h]
  const XP = PORTE[0] + PORTE[2] / 2;              // milieu du vantail
  const DEDANS = SOLF - 4;                         // pieds dans l'embrasure
  const TROT = SOLF + 12;                          // ligne de marche sur le trottoir
  const RUE_Y = RUE.chaussee + 12;                 // roues de la trottinette sur la chaussée, le long de la bordure
  const CYCLE = [0, 1, 0, 2], LIGNE = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  const PIED = [24, 61];                           // pieds dans un cadre 48 x 64
  const D_GAUCHE = -26, D_DROITE = L * K + 26;     // départs hors champ

  /** Trajet : clés [t, x, y, dir] ajoutées l'une après l'autre. */
  function chemin(t0, x, y, dir) {
    const cles = [[t0, x, y, dir]];
    const fin = () => cles[cles.length - 1];
    const c = {
      cles,
      get t() { return fin()[0]; },
      vers(x2, y2, v, dir2) {
        const [t, x1, y1] = fin();
        const d = dir2 || (x2 < x1 ? "gauche" : x2 > x1 ? "droite" : y2 < y1 ? "haut" : "bas");
        cles.push([t + Math.hypot(x2 - x1, y2 - y1) / v, x2, y2, d]);
        return c;
      },
      attendre(dt, dir2) { const [t, x1, y1, d] = fin(); cles.push([t + dt, x1, y1, dir2 || d]); return c; },
      jusqua(t2, dir2) { return c.attendre(t2 - fin()[0], dir2); },
      versA(x2, y2, t2, dir2) {                     // arriver en (x2, y2) à l'instant t2
        const [t, x1, y1] = fin();
        return c.vers(x2, y2, Math.hypot(x2 - x1, y2 - y1) / (t2 - t), dir2);
      },
      // devant la porte : se tourne, monte dans l'embrasure (puis s'efface : voir collegue())
      entrer(v = 64) { c.attendre(0.05, "haut"); c.vers(XP, DEDANS, v, "haut"); return c; },
    };
    return c;
  }
  /** Position à l'instant t (null avant la première clé). */
  function piste(cles, t) {
    if (t < cles[0][0]) return null;
    for (let i = 0; i < cles.length - 1; i++) {
      const a = cles[i], b = cles[i + 1];
      if (t < b[0]) {
        const u = (t - a[0]) / (b[0] - a[0]);
        const bouge = a[1] !== b[1] || a[2] !== b[2];
        return { x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, dir: bouge ? b[3] : a[3], marche: bouge };
      }
    }
    const z = cles[cles.length - 1];
    return { x: z[1], y: z[2], dir: z[3], marche: false };
  }
  const FONDU = 0.35;                              // durée de l'effacement dans le hall

  /** Un collègue qui arrive à pied : num (planche collegueNN), chemin terminé par entrer(). */
  function collegue(num, ch, o = {}) {
    return { num, cles: ch.cles, pas: o.pas || 0.13, fin: ch.t, dodo: o.dodo, bond: o.bond || 0, ...o };
  }

  // --- le calendrier des arrivées ---
  const ACTEURS = [];
  const PORTE_OUVERTE = [];                        // [début, fin] : vantail ouvert
  function ajouter(a, tPorte) {
    ACTEURS.push(a);
    PORTE_OUVERTE.push([tPorte - 0.25, a.fin + FONDU + 0.1]);
    return a;
  }
  // arrivée simple : depuis un côté jusqu'à la porte, à la vitesse v (px/s), sur la ligne y
  function arrivee(num, t0, cote, v, y = TROT, o = {}) {
    const ch = chemin(t0, cote === "droite" ? D_DROITE : D_GAUCHE, y, cote === "droite" ? "gauche" : "droite").vers(XP, y, v);
    const tPorte = ch.t;
    return ajouter(collegue(num, ch.entrer(), o), tPorte);
  }
  // Arnaud ouvre le bureau : ~2,5 s de marche depuis le bord droit, le soleil encore derrière le pignon
  const ARNAUD = arrivee(15, 2.0, "droite", (D_DROITE - XP) / 2.5, TROT, { pas: 0.12 });
  const T_LUMIERE = ARNAUD.fin + 0.15;             // il allume la lumière du hall (porte vitrée et imposte)
  const LUMIERE_VITRES = 0.34;                     // force de la lumière du hall à travers les vitres
  const T_EXTINCTION = 0.85 * T_AUBE;              // éteinte quand il fait jour
  arrivee(10, ARNAUD.cles[1][0], "droite", 160, TROT + 2);   // Christina : apparaît quand Arnaud est à la porte
  arrivee(7, 5.7, "gauche", 130, TROT - 1);        // Eric
  arrivee(6, 6.6, "gauche", 140, TROT + 1);        // Marc
  arrivee(8, 7.2, "droite", 165, TROT + 3, { pas: 0.12 });   // Alexandre K
  arrivee(9, 7.9, "droite", 135, TROT);            // Chrystelle
  arrivee(5, 8.9, "droite", 145, TROT + 2);        // Héléna

  // Jérémie en trottinette, sur la chaussée depuis la gauche ; monte par le bateau, descend devant la porte
  const JEREMIE = (() => {
    const ch = chemin(11.1, -40, RUE_Y, "droite").vers(150, RUE_Y, 260).vers(XP - 8, TROT, 190).vers(XP, TROT, 50);
    const tPorte = ch.t;
    const tDescend = tPorte + 0.2;
    ch.attendre(0.2).entrer();
    return ajouter({ num: 11, cles: ch.cles, pas: 0.13, fin: ch.t, trottinette: tDescend }, tPorte);
  })();

  // Alexandre et Adelson, ensemble depuis la gauche : Adelson s'endort debout en route, Alexandre se retourne et
  // revient la chercher ; elle se réveille, ils repartent
  const ADELSON_DODO = [13.25, 15.05];
  const ALEXANDRE = (() => {
    const ch = chemin(12.0, D_GAUCHE, TROT + 3, "droite").vers(195, TROT + 3, 130)
      .attendre(0.3).attendre(0.1, "gauche")              // il s'arrête, se retourne : plus personne
      .vers(128, TROT + 3, 280).jusqua(ADELSON_DODO[1] + 0.1)   // revient en courant, attend qu'elle se réveille
      .vers(XP, TROT + 3, 130);
    const tPorte = ch.t;
    return ajouter(collegue(2, ch.entrer()), tPorte);
  })();
  const ADELSON = (() => {
    const ch = chemin(12.15, D_GAUCHE - 8, TROT - 2, "droite").versA(95, TROT - 2, ADELSON_DODO[0])
      .jusqua(ADELSON_DODO[1] + 0.25).vers(XP, TROT - 2, 120);
    const tPorte = ch.t;
    return ajouter(collegue(3, ch.entrer(), { dodo: ADELSON_DODO }), tPorte);
  })();

  // Guillaume arrive de la droite en volant, se pose devant les bureaux dans un souffle glacé, puis entre
  const VOL = { t0: 13.0, t1: 14.9, x0: D_DROITE + 10, x1: 370, h: 190 };
  const GUILLAUME = (() => {
    const ch = chemin(VOL.t1, VOL.x1, TROT + 1, "gauche").attendre(0.5, "bas").attendre(0.7, "gauche")
      .vers(XP, TROT + 1, 125);
    const tPorte = ch.t;
    return ajouter(collegue(12, ch.entrer(), { vol: VOL }), tPorte);
  })();
  arrivee(4, 15.75, "droite", 150, TROT + 1);      // Florent

  // Camille, en retard : arrive en courant de la droite, rate la porte, freine, revient et entre
  const CAMILLE = (() => {
    const ch = chemin(19.55, D_DROITE, TROT, "gauche").vers(118, TROT, 330).vers(92, TROT, 110)
      .attendre(0.25).attendre(0.2, "droite").vers(XP, TROT, 300);
    const tPorte = ch.t;
    return ajouter(collegue(14, ch.entrer(80), { pas: 0.075, course: true, glisse: [ch.cles[1][0], ch.cles[2][0]], oups: [ch.cles[2][0], ch.cles[4][0]] }), tPorte);
  })();
  const T_DERNIER = CAMILLE.fin + FONDU;            // tout le monde est rentré : T_LOGO doit venir juste après
  window.ACCUEIL_PORTES = ACTEURS.map((a) => [a.num, +a.fin.toFixed(2)]);   // (contrôle : instants d'entrée)
  if (T_DERNIER > T_LOGO) console.warn(`accueil : le logo tombe avant que Camille soit rentrée (${T_DERNIER.toFixed(2)} s)`);

  // --- dessin des collègues ---
  const planches = {};                             // num -> image de la planche de marche
  let imRue, imDecor, imDodo, imZz, dodoZz = [40, -4];
  const tmp = document.createElement("canvas"), tmpCtx = tmp.getContext("2d");
  const pseudo = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /** Sprite assombri (pénombre du hall) et/ou translucide, sur la façade fine. */
  function sprite(im, sx, sy, sw, sh, dx, dy, sombre = 0, alpha = 1) {
    if (!im || alpha <= 0) return;
    dx = Math.round(dx); dy = Math.round(dy);
    if (sombre <= 0 && alpha >= 1) { facCtx.drawImage(im, sx, sy, sw, sh, dx, dy, sw, sh); return; }
    tmp.width = sw; tmp.height = sh;
    tmpCtx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    if (sombre > 0) {
      tmpCtx.globalCompositeOperation = "source-atop";
      tmpCtx.fillStyle = `rgba(8,8,12,${sombre.toFixed(3)})`;
      tmpCtx.fillRect(0, 0, sw, sh);
      tmpCtx.globalCompositeOperation = "source-over";
    }
    facCtx.globalAlpha = alpha;
    facCtx.drawImage(tmp, dx, dy);
    facCtx.globalAlpha = 1;
  }
  const atlas = (nom, dx, dy, sombre, alpha) => { const r = RUE.sprites[nom]; sprite(imRue, r[0], r[1], r[2], r[3], dx, dy, sombre, alpha); };
  function ellipsePx(cx, cy, rx, ry, coul) {
    facCtx.fillStyle = coul;
    for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) {
      const l = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      facCtx.fillRect(Math.round(cx) - l, Math.round(cy) + y, 2 * l + 1, 1);
    }
  }

  /** Ce qu'il faut dessiner de chaque collègue à l'instant T : [{ y, dessin }]. */
  function entites() {
    const out = [];
    for (const a of ACTEURS) {
      if (a.vol && T >= a.vol.t0 && T < a.vol.t1) { out.push(vol(a)); continue; }
      const p = piste(a.cles, T);
      if (!p) continue;
      const alpha = 1 - borne((T - a.fin) / FONDU);
      if (alpha <= 0) continue;
      const sombre = 0.6 * borne((SOLF + 2 - p.y) / 10);
      const dedans = p.y < SOLF;
      const dessinClip = (f) => () => {
        if (dedans) { facCtx.save(); facCtx.beginPath(); facCtx.rect(PORTE[0], PORTE[1], PORTE[2], PORTE[3]); facCtx.clip(); }
        f();
        if (dedans) facCtx.restore();
      };
      // Jérémie, encore sur sa trottinette
      if (a.trottinette && T < a.trottinette) {
        const bosse = Math.abs(p.y - (TROT + RUE_Y) / 2) < 5 && p.y > TROT ? -1 : 0;   // la bordure du bateau
        out.push({ y: p.y, dessin: () => atlas("trot_jeremie", p.x - 24, p.y - 66 + bosse) });
        continue;
      }
      let col = 0, dy = 0;
      if (p.marche) {
        const n = Math.floor(T / a.pas);
        col = CYCLE[n % 4];
        if (a.course && col !== 0) dy = -1;                // elle court : petit rebond à chaque foulée
        if (a.glisse && T >= a.glisse[0] && T < a.glisse[1]) { col = 0; dy = 0; }   // elle freine en glissant
      }
      const dort = a.dodo && T >= a.dodo[0] && T < a.dodo[1];
      out.push({ y: p.y, dessin: dessinClip(() => {
        // Jérémie descendu : la trottinette entre avec lui, à côté
        if (a.trottinette) atlas("trot_vide", p.x - 24 + 6, p.y - 66 + 2, sombre, alpha);
        if (dort) {
          sprite(imDodo, (Math.floor(T / 0.96) % 2) * 48, 0, 48, 64, p.x - PIED[0], p.y - PIED[1], sombre, alpha);
          facCtx.drawImage(imZz, (Math.floor(T / 0.32) % 3) * 16, 0, 16, 16,
            Math.round(p.x - PIED[0] + dodoZz[0]), Math.round(p.y - PIED[1] + dodoZz[1]), 16, 16);
        } else {
          sprite(planches[a.num], col * 48, LIGNE[p.dir] * 64, 48, 64, p.x - PIED[0], p.y - PIED[1] + dy, sombre, alpha);
        }
        // « ! » au-dessus de Camille quand elle voit qu'elle a raté la porte
        if (a.oups && T >= a.oups[0] && T < a.oups[1]) exclamation(Math.round(p.x) + 2, Math.round(p.y) - 76);
        // Adelson se réveille en sursaut : « ! » bref
        if (a.dodo && T >= a.dodo[1] && T < a.dodo[1] + 0.35) exclamation(Math.round(p.x) + 2, Math.round(p.y) - 76);
      }) });
    }
    return out;
  }

  /** Guillaume en vol : piqué en arc de la droite vers son point d'atterrissage (pieds à h px du sol). */
  function posVol(v, t) {
    const u = borne((t - v.t0) / (v.t1 - v.t0));
    const x = lerp(v.x0, v.x1, 0.6 * u * (2 - u) + 0.4 * u);          // freine en approchant
    const h = v.h * (1 - lisse(u)) + Math.sin(t * 6) * 3 * (1 - u);     // descend en flottant
    return { x, y: TROT + 1, h: Math.max(0, h) };
  }
  function vol(a) {
    const v = a.vol, p = posVol(v, T);
    return { y: p.y, dessin: () => {
      // traînée de givre : points le long de la trajectoire passée
      for (let i = 1; i <= 14; i++) {
        const tt = T - i * 0.045;
        if (tt < v.t0) break;
        const q = posVol(v, tt);
        const r = pseudo(i + Math.floor(T * 22));
        facCtx.fillStyle = r < 0.5 ? `rgba(200,236,255,${(0.9 - i * 0.06).toFixed(2)})` : `rgba(255,255,255,${(0.8 - i * 0.05).toFixed(2)})`;
        facCtx.fillRect(Math.round(q.x + 6 + (r - 0.5) * 10), Math.round(q.y - q.h - 30 + (pseudo(i * 7 + 3) - 0.5) * 30), 2, 2);
      }
      // ombre au sol, plus petite et plus pâle quand il est haut
      const s = 1 - borne(p.h / v.h) * 0.6;
      ellipsePx(p.x, p.y, 10 * s, 3 * s, `rgba(0,0,0,${(0.28 * s).toFixed(3)})`);
      // la figure sans l'ombre de la planche (lignes 0 à 58), qui flotte
      sprite(planches[12], 0, LIGNE.gauche * 64, 48, 59, p.x - PIED[0], p.y - PIED[1] - p.h);
    } };
  }
  /** Souffle glacé à l'atterrissage (pur : fonction du temps, pour ?t=). */
  function dessinerGivre() {
    const dt = T - VOL.t1;
    if (dt < 0 || dt > 0.9) return;
    for (let i = 0; i < 30; i++) {
      const ang = Math.PI * (pseudo(i) * 1.0 + 0.0) , vit = 40 + pseudo(i + 50) * 70;
      const x = VOL.x1 + Math.cos(ang) * vit * dt * (i % 2 ? 1 : -1);
      const y = TROT + 1 - Math.abs(Math.sin(ang)) * vit * dt * 0.45 - 4;
      const al = (1 - dt / 0.9) * 0.9;
      facCtx.fillStyle = i % 3 ? `rgba(214,240,255,${al.toFixed(3)})` : `rgba(255,255,255,${al.toFixed(3)})`;
      facCtx.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
    }
  }
  /** Poussière quand Camille freine : petits nuages laissés derrière ses pieds pendant la glissade. */
  function dessinerDerapage() {
    const [t0, x0, y0] = CAMILLE.cles[1], [t1, x1] = CAMILLE.cles[2];
    const dt = T - t0;
    if (dt < 0 || dt > 0.9) return;
    for (let i = 0; i < 10; i++) {
      const ti = (t1 - t0) * i / 9;                   // posé à cet instant de la glissade
      if (ti > dt) break;
      const age = dt - ti, vie = 0.6;
      if (age > vie) continue;
      const x = lerp(x0, x1, ti / (t1 - t0)) + 4 + age * 18 * pseudo(i + 9);
      const r = 4 + age * 16 * (0.6 + 0.4 * pseudo(i + 3));
      ellipsePx(x, y0 - 3 - age * 14 * pseudo(i), r, r * 0.6, `rgba(170,160,144,${(0.75 * (1 - age / vie)).toFixed(3)})`);
    }
  }
  /** « ! » en pixels (3 x 10), liseré sombre. */
  function exclamation(x, y) {
    facCtx.fillStyle = "#3a1020";
    facCtx.fillRect(x - 1, y - 1, 5, 9); facCtx.fillRect(x - 1, y + 9, 5, 5);
    facCtx.fillStyle = "#fff6e0";
    facCtx.fillRect(x, y, 3, 7); facCtx.fillRect(x, y + 10, 3, 3);
  }

  /** Teinte de nuit (bleu sombre) puis lumière chaude de l'aurore, sur ce qui est déjà dessiné dans g. */
  function teinter(g, a) {
    g.globalCompositeOperation = "source-atop";
    const nuit = 1 - lisse(a / 0.8);
    if (nuit > 0) { g.fillStyle = `rgba(14,16,46,${(0.72 * nuit).toFixed(3)})`; g.fillRect(0, 0, RUE.l, RUE.h); }
    const chaud = Math.sin(Math.PI * borne((a - 0.2) / 0.8)) * 0.16;
    if (chaud > 0) { g.fillStyle = `rgba(255,140,80,${chaud.toFixed(3)})`; g.fillRect(0, 0, RUE.l, RUE.h); }
    g.globalCompositeOperation = "source-over";
  }

  function dessinerRue(a) {
    // 1. décor et porte ouverte, teintés
    facCtx = decorCtx;
    facCtx.clearRect(0, 0, RUE.l, RUE.h);
    facCtx.drawImage(imDecor, 0, 0);
    const ouverte = PORTE_OUVERTE.some(([d, f]) => T >= d && T < f);
    if (ouverte) atlas("porte", PORTE[0], PORTE[1]);
    teinter(facCtx, a);
    // 2. vitres éclairées : deux voisins la nuit ; la porte vitrée d'ECB et son imposte quand Arnaud allume en arrivant,
    //    jusqu'au jour (demande de Camille ; la fenêtre du haut reste éteinte)
    const hall = borne((T - T_LUMIERE) / 0.12) * (1 - borne((T - T_EXTINCTION) / 0.25));
    for (const v of RUE.vitres) {
      let on;
      if (v.nom === "ecb_porte" || v.nom === "ecb_imposte") {
        if (hall <= 0 || (ouverte && v.nom === "ecb_porte" && v.x === PORTE[0])) continue;   // vantail ouvert : plus bas
        // lumière ajoutée (et non posée par-dessus) : les reflets des vitres restent visibles
        facCtx.globalCompositeOperation = "lighter";
        facCtx.fillStyle = `rgba(255,196,78,${(LUMIERE_VITRES * hall).toFixed(3)})`;
        facCtx.fillRect(v.x, v.y, v.l, v.h);
        facCtx.globalCompositeOperation = "source-over";
        continue;
      }
      if (v.nom === "gauche" || v.nom === "droite") on = 1 - lisse(a / (v.nom === "gauche" ? 0.4 : 0.55));
      else continue;
      if (on <= 0) continue;
      facCtx.fillStyle = `rgba(255,214,130,${(0.85 * on).toFixed(3)})`;
      facCtx.fillRect(v.x, v.y, v.l, v.h);
    }
    // vantail ouvert : on voit directement le hall éclairé, plus vif que derrière les vitres (le chant du vantail reste sombre)
    if (ouverte && hall > 0) {
      facCtx.fillStyle = `rgba(255,222,150,${(0.8 * hall).toFixed(3)})`;
      facCtx.fillRect(PORTE[0], PORTE[1], PORTE[2] - 4, PORTE[3] - 9);
      facCtx.fillStyle = `rgba(214,170,104,${(0.8 * hall).toFixed(3)})`;       // sol du hall
      facCtx.fillRect(PORTE[0], PORTE[1] + PORTE[3] - 9, PORTE[2] - 4, 9);
    }
    // 3. collègues sur leur propre calque, teinté lui aussi, devant les vitres éclairées
    facCtx = gensCtx;
    facCtx.clearRect(0, 0, RUE.l, RUE.h);
    for (const e of entites().sort((p, q) => p.y - q.y)) e.dessin();
    dessinerGivre();
    dessinerDerapage();
    teinter(facCtx, a);
    decorCtx.drawImage(gens, 0, 0);
    const y0 = yFac * K;
    ecranCtx.drawImage(facTeinte, 0, y0);
    // chaussée prolongée sous l'image quand le fond est remonté (bande d'asphalte sans marquage, répétée)
    const bande = BANDE_ROUTE * K, hF = facTeinte.height;
    for (let y = y0 + hF; y < Hc * K; y += bande)
      ecranCtx.drawImage(facTeinte, 0, hF - bande, facTeinte.width, bande, 0, y, facTeinte.width, bande);
  }

  function dessinerLogo() {
    if (T < T_LOGO) return;
    const s = logo.secousse ? Math.round((Math.random() - 0.5) * 2) : 0;
    const lx = LOGO_X + s, ly = Math.round(logo.y);
    const [ex, ey, ew, eh] = coin.actif || coin.pose ? LG.sansCoin : LG.entier;
    // ombre portée du panneau (silhouette, sans le coin une fois tombé)
    ctx.drawImage(coin.actif || coin.pose ? ombres.sansCoin : ombres.entier, lx + 3, ly + 3);
    ctx.drawImage(imLogo, ex, ey, ew, eh, lx, ly, ew, eh);
    // fissures
    const tf = T - T_FISSURE;
    if (tf > 0) {
      for (const p of FISSURES) {
        if (p.t > tf) continue;
        ctx.fillStyle = "#4a0003";
        ctx.fillRect(lx + p.x, ly + p.y, 1, 1);
      }
      ctx.fillStyle = "rgba(255,120,120,.55)";
      for (const p of FISSURES) {
        if (p.t > tf || p.coin) continue;
        ctx.fillRect(lx + p.x + 1, ly + p.y, 1, 1);
      }
    }
    // B : accroché, puis pendouille autour du clou
    const [bx, by, bw, bh] = LG.b;
    const px = lx + LG.bPos[0], py = ly + LG.bPos[1];
    if (!B.tendu) {
      // accroché : sans ombre, comme E et C ; l'ombre apparaît dès qu'il tombe
      const chute = B.libre ? Math.round(FIL * borne((T - T_B) / B_CHUTE) ** 2) : 0;
      const [sx, sy, sw, sh] = B.libre ? [bx, by, bw, bh] : LG.bNet;
      ctx.drawImage(imLogo, sx, sy, sw, sh, px, py + chute, sw, sh);
    } else {
      // images tournées toutes faites (rotation propre en pixel art, fil compris), la plus proche de l'angle
      const vent = fini ? Math.sin(T * 1.6) * 0.07 : 0;
      const i = Math.max(0, Math.min(BT.n - 1, Math.round((B.a + vent - BT.a0) / BT.pas)));
      const nx = px + BT.clou[0], ny = py;          // le clou, au haut d'origine du B
      ctx.drawImage(imLogo, i * BT.l, BT.y, BT.l, BT.h, nx - BT.pivot[0], ny - BT.pivot[1], BT.l, BT.h);
    }
  }

  function dessinerCoin() {
    if (!coin.actif && !coin.pose) return;
    const [cx, cy, cw, ch] = LG.coin;
    ctx.save();
    ctx.translate(Math.round(coin.x), Math.round(coin.y));
    ctx.rotate(coin.a);
    ctx.drawImage(imLogo, cx, cy, cw, ch, -cw / 2, -ch / 2, cw, ch);
    ctx.restore();
  }

  function dessinerParticules() {
    for (const p of poussieres) {
      ctx.fillStyle = `rgba(200,196,186,${(0.5 * borne(p.v)).toFixed(3)})`;
      const r = Math.round(p.r);
      ctx.fillRect(Math.round(p.x - r), Math.round(p.y - r / 2), 2 * r, r);
    }
    for (const p of debris) {
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }

  function dessiner() {
    const a = borne(T / T_AUBE);
    ecranCtx.save();
    if (secousseEcran > 0) ecranCtx.translate(K * Math.round((Math.random() - 0.5) * 3), K * Math.round((Math.random() - 0.5) * 3));
    ctx = cielCtx;
    dessinerCiel(a);
    ecranCtx.drawImage(cielCv, 0, 0, L * K, Hc * K);
    dessinerRue(a);
    if (T >= T_LOGO) {
      ctx = logoCtx;
      ctx.clearRect(0, 0, L, Hc);
      dessinerLogo();
      dessinerCoin();
      dessinerParticules();
      ecranCtx.drawImage(logoCv, 0, 0, L * K, Hc * K);
    }
    ecranCtx.restore();
  }

  // ---------------- textes et boutons ----------------
  const SOUS_TITRE = "Une journée ordinaire";
  let minuterieTitre = null;
  function ecrireTitre(immediat) {
    clearInterval(minuterieTitre);
    if (immediat) { ui.titre.textContent = SOUS_TITRE; return; }
    let n = 0;
    minuterieTitre = setInterval(() => {
      n++;
      ui.titre.textContent = SOUS_TITRE.slice(0, n);
      if (n >= SOUS_TITRE.length) clearInterval(minuterieTitre);
    }, 60 / VITE);
  }
  function montrerBoutons() {
    const bs = [codeGarde ? ui.continuer : null, ui.jouer, ui.code].filter(Boolean);
    bs.forEach((b, i) => setTimeout(() => b.classList.add("visible"), i * 180));
  }

  // état final d'un coup (seulement pour les tests : ?fin=1)
  function accelerer() {
    if (fini) return;
    while (!fini) maj(1 / 60);
    ecrireTitre(true);
    // les débris de la cassure n'ont plus lieu d'être
    debris = []; poussieres = []; secousseEcran = 0;
  }

  function partir(url) {
    ui.fondu.classList.add("noir");
    if (window.SONS) SONS.musique(null, { fondu: 0.8 });
    setTimeout(() => { location.href = url; }, 850);
  }

  // saisie du code
  function ouvrirSaisie() {
    ui.saisie.hidden = false;
    ui.erreur.textContent = "";
    ui.champ.value = "";
    setTimeout(() => ui.champ.focus(), 30);
  }
  function fermerSaisie() { ui.saisie.hidden = true; }
  ui.champ.addEventListener("input", () => {
    // majuscules, tiret ajouté après le 4e caractère
    const brut = S.nettoyer(ui.champ.value).slice(0, 8);
    ui.champ.value = brut.length > 4 ? brut.slice(0, 4) + "-" + brut.slice(4) : brut;
    ui.erreur.textContent = "";
  });
  ui.saisie.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = S.nettoyer(ui.champ.value);
    const s = S.lire(code);
    if (!s) {
      ui.erreur.textContent = code.length < 8 ? "Le code fait 8 caractères." : "Code inconnu. Vérifie chaque caractère.";
      return;
    }
    fermerSaisie();
    partir(`${S.page(s.niveau)}?code=${code}`);
  });
  ui.annuler.addEventListener("click", fermerSaisie);
  ui.jouer.addEventListener("click", (e) => { e.stopPropagation(); partir("intro.html"); });
  ui.code.addEventListener("click", (e) => { e.stopPropagation(); ouvrirSaisie(); });
  ui.continuer.addEventListener("click", (e) => {
    e.stopPropagation();
    const s = S.lire(codeGarde);
    if (s) partir(`${S.page(s.niveau)}?code=${S.nettoyer(codeGarde)}`);
  });
  addEventListener("keydown", (e) => {
    if (!ui.saisie.hidden) { if (e.code === "Escape") fermerSaisie(); return; }
    if (fini && e.code === "Enter" && document.activeElement === document.body) (codeGarde ? ui.continuer : ui.jouer).click();
  });
  addEventListener("resize", redimensionner);

  // ---------------- son : thème de l'accueil, bouton 🔊 (musique et bruitages ensemble) ----------------
  const boutonSon = document.getElementById("son");
  function majBoutonSon() {
    const r = SONS.reglages, oui = r.musique || r.bruitages;
    boutonSon.textContent = oui ? "🔊" : "🔇";
    boutonSon.setAttribute("aria-label", oui ? "Couper le son" : "Remettre le son");
  }
  if (window.SONS && boutonSon) {
    majBoutonSon();
    boutonSon.addEventListener("click", (e) => {
      e.stopPropagation();
      const r = SONS.reglages, oui = !(r.musique || r.bruitages);
      SONS.regler("musique", oui); SONS.regler("bruitages", oui);
      majBoutonSon();
    });
  }

  // ---------------- boucle ----------------
  let avant = 0;
  function boucle(t) {
    const dt = Math.min(0.05, (t - avant) / 1000 || 0) * VITE;
    avant = t;
    if (FIGE === null) maj(dt);
    dessiner();
    requestAnimationFrame(boucle);
  }

  async function demarrer() {
    redimensionner();
    const nums = [...new Set(ACTEURS.map((a) => a.num))];
    let ims, dodoJson;
    [imLogo, imDecor, imRue, imDodo, imZz, dodoJson, ims] = await Promise.all([
      charger(SPRITES + "accueil_logo.png"), charger(SPRITES + "accueil_decor.png"), charger(SPRITES + "accueil_rue.png"),
      charger(SPRITES + "collegue03_dodo.png"), charger(SPRITES + "effet_zz.png"),
      fetch(SPRITES + "collegue03_dodo.json").then((r) => r.json()).catch(() => null),
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${String(n).padStart(2, "0")}_sheet.png`))),
    ]);
    nums.forEach((n, i) => { planches[n] = ims[i]; });
    if (dodoJson && dodoJson.zz) dodoZz = dodoJson.zz;
    facTeinte = document.createElement("canvas");
    facTeinte.width = RUE.l; facTeinte.height = RUE.h;
    decorCtx = facTeinte.getContext("2d");
    gens = document.createElement("canvas");
    gens.width = RUE.l; gens.height = RUE.h;
    gensCtx = gens.getContext("2d");
    ombres.entier = silhouette(LG.entier); ombres.sansCoin = silhouette(LG.sansCoin);
    if (params.get("fin")) { accelerer(); }
    if (FIGE !== null) { while (T < FIGE) maj(1 / 60); if (T >= T_TITRE) ecrireTitre(true); }
    // le son : le navigateur le refuse tant qu'on n'a pas touché la page (à la toute première ouverture). Dans ce cas,
    // l'animation attend un toucher pour partir avec sa musique, comme sur une console.
    if (window.SONS) {
      SONS.precharger(["logo_craque", "coin_casse", "coin_sol"]);
      const r = SONS.reglages;
      if ((r.musique || r.bruitages) && FIGE === null && !params.get("fin") && !(await SONS.autorise())) await attendreToucher();
      SONS.musique("theme_accueil", { reprise: false, fondu: 2 });
      sonore = FIGE === null && !params.get("fin");
    }
    requestAnimationFrame((t) => { avant = t; ui.fondu.classList.remove("noir"); requestAnimationFrame(boucle); });
  }
  function attendreToucher() {
    const invite = document.getElementById("toucher");
    if (!matchMedia("(pointer: coarse)").matches) invite.firstChild.textContent = "Clique ou appuie sur une touche";
    invite.hidden = false;
    return new Promise((ok) => {
      const go = (e) => {
        if (e.type === "keydown" && (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key))) return;
        for (const t of ["pointerdown", "keydown"]) removeEventListener(t, go, true);
        e.preventDefault();
        invite.hidden = true;
        ok();
      };
      for (const t of ["pointerdown", "keydown"]) addEventListener(t, go, true);
    });
  }
  demarrer();
})();
