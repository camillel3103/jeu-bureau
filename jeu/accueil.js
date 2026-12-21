/* Écran d'accueil « ECB - Une journée ordinaire ».
 *
 * Déroulé (secondes) : fondu depuis le noir ; aurore (ciel de nuit -> matin, étoiles qui s'éteignent, soleil qui
 * se lève derrière le pignon d'ECB, façades qui s'éclairent, lumière du bureau qui s'éteint) ; le logo tombe en
 * haut de l'écran ; il se fissure, le coin bas gauche tombe sur le trottoir, le B se décroche et pendouille ;
 * le sous-titre s'écrit ; les boutons « Jouer » et « Code de sauvegarde » apparaissent.
 * L'animation se voit toujours en entière (décision de Camille du 2026-12-20). « Continuer » apparaît en premier quand
 * une partie est gardée dans le navigateur (code du dernier niveau fini, par partie.js).
 *
 * Rendu en pixel art à 192 px de large (canevas basse définition agrandi par le CSS, sans lissage).
 * Façade, logo, fissures : sprites/accueil.py -> sprites/accueil_facade.png, accueil_logo.png, donnees/accueil.js.
 * Tests : ?vite=4 (tout plus vite), ?fin=1 (directement l'état final), ?t=9.5 (image figée à cet instant).
 */
(() => {
  "use strict";
  const A = window.ACCUEIL;
  const S = window.SAUVEGARDE;
  const params = new URLSearchParams(location.search);
  const VITE = Math.max(0.25, Number(params.get("vite")) || 1);
  const FIGE = params.has("t") ? Number(params.get("t")) : null;     // ?t=9.5 : image figée à cet instant (captures)
  const SPRITES = "../sprites/";
  const L = 192;                                   // largeur du canevas en pixels d'art
  const F = A.facade, LG = A.logo;

  // ---------------- calendrier ----------------
  const T_AUBE = 8.5;          // durée de l'aurore (0 -> 1)
  const T_LOGO = 6.6;          // le logo tombe
  const T_FISSURE = 8.4;       // les fissures courent
  const T_COIN = 9.25;         // le coin se détache
  const T_B = 9.9;             // le B se décroche
  const T_TITRE = 11.0;        // sous-titre
  const T_BOUTONS = 12.6;      // boutons
  const T_FIN = 13.4;
  const LUMIERE_OFF = 5.6;     // le bureau éteint sa lumière

  const ecran = document.getElementById("ecran");
  const ctx = ecran.getContext("2d");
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
    ecran.width = L; ecran.height = Hc;
    img = ctx.createImageData(L, Hc);
    const st = document.documentElement.style;
    st.setProperty("--st-haut", `${(LOGO_Y + LG.taille + 6) * k}px`);
    st.setProperty("--st-taille", `${Math.round(10.5 * k)}px`);
    st.setProperty("--menu-bas", `${Math.round(6 * k)}px`);
    placerFacade();
    ctx.imageSmoothingEnabled = false;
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
  let imFacade, imLogo, facTeinte, facCtx;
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

  function dessinerFacade(a) {
    // teinte de nuit (bleu sombre), puis lumière chaude de l'aurore qui s'estompe
    facCtx.globalCompositeOperation = "source-over";
    facCtx.clearRect(0, 0, F.l, F.h);
    facCtx.drawImage(imFacade, 0, 0);
    facCtx.globalCompositeOperation = "source-atop";
    const nuit = 1 - lisse(a / 0.8);
    if (nuit > 0) { facCtx.fillStyle = `rgba(14,16,46,${(0.72 * nuit).toFixed(3)})`; facCtx.fillRect(0, 0, F.l, F.h); }
    const chaud = Math.sin(Math.PI * borne((a - 0.2) / 0.8)) * 0.16;
    if (chaud > 0) { facCtx.fillStyle = `rgba(255,140,80,${chaud.toFixed(3)})`; facCtx.fillRect(0, 0, F.l, F.h); }
    facCtx.globalCompositeOperation = "source-over";
    // fenêtres éclairées la nuit : le bureau d'ECB (quelqu'un est déjà là…) et deux voisins
    for (const v of A.vitres) {
      let on;
      if (v.nom === "ecb_fenetre") on = T < LUMIERE_OFF ? 1 : 0;
      else if (v.nom === "gauche" || v.nom === "droite") on = 1 - lisse(a / (v.nom === "gauche" ? 0.4 : 0.55));
      else continue;
      if (on <= 0) continue;
      facCtx.fillStyle = `rgba(255,214,130,${(0.85 * on).toFixed(3)})`;
      facCtx.fillRect(v.x, v.y, v.l, v.h);
    }
    ctx.drawImage(facTeinte, 0, yFac);
    // chaussée prolongée sous l'image quand le fond est remonté (bande d'asphalte sans marquage, répétée)
    for (let y = yFac + F.h; y < Hc; y += BANDE_ROUTE)
      ctx.drawImage(facTeinte, 0, F.h - BANDE_ROUTE, F.l, BANDE_ROUTE, 0, y, F.l, BANDE_ROUTE);
    // zZ qui montent de la fenêtre allumée : Adelson a dormi au bureau
    if (T < LUMIERE_OFF + 0.6) {
      const f = A.vitres.find((v) => v.nom === "ecb_fenetre");
      const x0 = f.x + 10, y0 = yFac + f.y;
      for (let i = 0; i < 3; i++) {
        const u = ((T * 0.45 + i / 3) % 1);
        const alpha = Math.sin(Math.PI * u) * (T < LUMIERE_OFF ? 1 : 1 - (T - LUMIERE_OFF) / 0.6);
        if (alpha <= 0) continue;
        const gx = Math.round(x0 + u * 14 + Math.sin(T * 2 + i * 2) * 1.5), gy = Math.round(y0 - 3 - u * 26);
        dessinerZ(gx, gy, u < 0.45 ? 5 : 6, alpha);
      }
    }
  }
  // petit « z » en pixels (5 ou 6 px de côté)
  function dessinerZ(x, y, t, alpha) {
    ctx.fillStyle = `rgba(250,246,236,${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, t, 1);
    ctx.fillRect(x, y + t - 1, t, 1);
    for (let i = 1; i < t - 1; i++) ctx.fillRect(x + t - 1 - i, y + i, 1, 1);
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
    ctx.save();
    if (secousseEcran > 0) ctx.translate(Math.round((Math.random() - 0.5) * 3), Math.round((Math.random() - 0.5) * 3));
    dessinerCiel(a);
    dessinerFacade(a);
    dessinerLogo();
    dessinerCoin();
    dessinerParticules();
    ctx.restore();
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
    [imFacade, imLogo] = await Promise.all([charger(SPRITES + "accueil_facade.png"), charger(SPRITES + "accueil_logo.png")]);
    facTeinte = document.createElement("canvas");
    facTeinte.width = F.l; facTeinte.height = F.h;
    facCtx = facTeinte.getContext("2d");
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
