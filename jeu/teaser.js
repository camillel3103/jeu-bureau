/* Teaser du jeu (bande-annonce non jouable, demande de Camille du 2026-12-21).
 *
 * Rue d'ECB au soleil (décor de l'écran d'accueil redessiné plus fin : sprites/teaser.py). Arnaud sort et parle à la
 * caméra, monte dans sa 2CV qui sort du garage et part à droite en fumant ; Eric vérifie que le patron est parti ;
 * bulles depuis les fenêtres ; tremblement ; logo ECB, « Une journée ordinaire », « Bientôt disponible... » ;
 * Lyra sort, laisse une flaque sur le trottoir et s'en va ; fondu au noir.
 *
 * Tout est fonction du temps t (s) : dessiner(t) rend l'image à l'instant t, et les sons sont programmés d'avance
 * (Web Audio) sur la même horloge. Format portrait comme le jeu : la vue fait 360 x 640 px, rendue x3 (1080 x 1920) ;
 * bulles (même style que celles du jeu) et titres sont écrits à la pleine résolution. Les collègues restés à l'intérieur
 * parlent dans des bulles posées au-dessus du bâtiment.
 *   ?t=40        démarre à 40 s
 *   ?capture=1   pas de bouton ni de son : window.TEASER.dessiner(t) pour filmer image par image (export vidéo)
 *   ?z=2         agrandissement de la vue (3 par défaut : 1080 x 1920 ; 2 : 720 x 1280)
 */
(() => {
  "use strict";
  const D = window.TEASER_DONNEES, T = window.TEXTES_TEASER;
  const params = new URLSearchParams(location.search);
  const Z = Math.max(1, Math.min(4, parseInt(params.get("z") || "3", 10) || 3));   // ?z=2 : 720 x 1280 (vidéo WhatsApp)
  const W = D.vue[0], H = D.vue[1], SOL = D.sol, MARGE = D.marge;
  const S = D.sprites;
  const CAPTURE = params.has("capture");
  const DEPART = Math.max(0, parseFloat(params.get("t") || "0") || 0);
  const DUREE = 95.0;
  const CYCLE = [0, 1, 0, 2];
  const LIGNE = { bas: 0, gauche: 1, droite: 2, haut: 3 };
  if (CAPTURE) document.body.classList.add("capture");

  // ---------------------------------------------------------------- toiles
  const ecran = document.getElementById("ecran");
  ecran.width = W * Z; ecran.height = H * Z;
  const ctx = ecran.getContext("2d");
  const scene = document.createElement("canvas");
  scene.width = W; scene.height = H;
  const sc = scene.getContext("2d");
  const tmp = document.createElement("canvas");
  const tc = tmp.getContext("2d");

  // ---------------------------------------------------------------- images
  const IMG = {};
  function charger(nom, src) {
    return new Promise((ok) => {
      const im = new Image();
      im.onload = () => { IMG[nom] = im; ok(); };
      im.onerror = () => { console.warn("image manquante", src); ok(); };
      im.src = src;
    });
  }
  const SPR = "../sprites/";
  const images = Promise.all([
    charger("decor", SPR + "teaser_decor.png"),
    charger("sp", SPR + "teaser_sprites.png"),
    charger("arnaud", SPR + "collegue15_sheet.png"),
    charger("eric", SPR + "collegue07_sheet.png"),
    charger("lyra", SPR + "lyra_sheet.png"),
    charger("logo", SPR + "accueil_logo.png"),
  ]);
  const polices = document.fonts
    ? Promise.all([document.fonts.load(`500 39px "Inter Jeu"`), document.fonts.load(`700 72px "Pixelify Jeu"`),
                   document.fonts.load(`500 45px "Pixelify Jeu"`)]).catch(() => {})
    : Promise.resolve();

  // ---------------------------------------------------------------- outils
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const prog = (t, a, b) => borne((t - a) / (b - a), 0, 1);
  const lisse = (p) => p * p * (3 - 2 * p);
  const dans = (t, a, b) => t >= a && t < b;

  /** Trajet par clés [t, x, y, dir] : position, direction et marche à l'instant t (null avant la 1re clé). */
  function piste(cles, t) {
    if (t < cles[0][0]) return null;
    for (let i = 0; i < cles.length - 1; i++) {
      const a = cles[i], b = cles[i + 1];
      if (t < b[0]) {
        const p = (t - a[0]) / (b[0] - a[0]);
        const bouge = a[1] !== b[1] || a[2] !== b[2];
        return { x: a[1] + (b[1] - a[1]) * p, y: a[2] + (b[2] - a[2]) * p, dir: bouge ? b[3] : a[3], marche: bouge };
      }
    }
    const z = cles[cles.length - 1];
    return { x: z[1], y: z[2], dir: z[3], marche: false };
  }

  /** Sprite de l'atlas ou d'une planche, assombri (dans la pénombre) et/ou translucide. */
  function sprite(img, sx, sy, sw, sh, dx, dy, sombre = 0, alpha = 1) {
    if (!img || alpha <= 0) return;
    dx = Math.round(dx); dy = Math.round(dy);
    if (sombre <= 0 && alpha >= 1) { sc.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh); return; }
    tmp.width = sw; tmp.height = sh;
    tc.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    if (sombre > 0) {
      tc.globalCompositeOperation = "source-atop";
      tc.fillStyle = `rgba(8, 8, 12, ${sombre})`;
      tc.fillRect(0, 0, sw, sh);
      tc.globalCompositeOperation = "source-over";
    }
    sc.globalAlpha = alpha;
    sc.drawImage(tmp, dx, dy);
    sc.globalAlpha = 1;
  }
  const atlas = (nom, dx, dy, sombre, alpha) => { const r = S[nom]; sprite(IMG.sp, r[0], r[1], r[2], r[3], dx, dy, sombre, alpha); };

  /** Ellipse pleine en pixels (sans anticrénelage). */
  function ellipsePx(cx, cy, rx, ry, coul) {
    if (rx <= 0 || ry <= 0) return;
    sc.fillStyle = coul;
    for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) {
      const l = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      sc.fillRect(Math.round(cx) - l, Math.round(cy) + y, 2 * l + 1, 1);
    }
  }

  // ---------------------------------------------------------------- scénario (temps en s)
  const PORTE = D.porte, GARAGE = D.garage;
  const XP = PORTE[0] + PORTE[2] / 2;                    // milieu du vantail qui s'ouvre
  const XG = GARAGE[0] + GARAGE[2] / 2;                  // milieu du garage
  const DEDANS = SOL - 4;                                 // pieds dans l'embrasure de la porte
  const TROTTOIR = SOL + 16;

  const XA = XP + 40;                                    // Arnaud parle à la caméra entre la porte et le garage
  const ARNAUD = [
    [1.4, XP, DEDANS, "bas"], [2.1, XP, SOL + 12, "bas"], [2.9, XA, TROTTOIR, "droite"], [3.0, XA, TROTTOIR, "bas"],
    [15.4, XA, TROTTOIR, "droite"], [16.2, XA, TROTTOIR, "droite"], [18.4, XG + 24, TROTTOIR - 2, "droite"],
    [18.5, XG + 24, TROTTOIR - 2, "haut"], [19.2, XG + 24, SOL - 6, "haut"],
  ];
  const ARNAUD_FIN = [19.2, 19.6];                        // il monte dans la 2CV (disparaît derrière)
  const ERIC = [
    [31.0, XP, DEDANS, "bas"], [31.7, XP, SOL + 12, "bas"], [32.0, XP + 10, TROTTOIR - 2, "droite"],
    [34.0, XP + 10, TROTTOIR - 2, "droite"], [34.2, XP + 10, TROTTOIR - 2, "haut"], [34.6, XP + 10, TROTTOIR - 2, "haut"],
    [35.0, XP, SOL + 6, "haut"], [35.4, XP, DEDANS, "haut"],
  ];
  const ERIC_FIN = [35.3, 35.6];
  const XL = XP - 52;                                    // Lyra s'arrête sur le trottoir, devant la porte
  const LYRA = [
    [86.2, XP, DEDANS, "bas"], [86.9, XP, SOL + 14, "bas"], [87.1, XP - 4, TROTTOIR, "gauche"],
    [88.0, XL, TROTTOIR, "gauche"], [90.0, XL, TROTTOIR, "gauche"], [91.8, -30, TROTTOIR, "gauche"],
  ];
  const FLAQUE = { t0: 88.3, t1: 89.4, x: XL + 9, y: TROTTOIR + 1 };
  const PORTE_OUVERTE = [[1.2, 3.0], [30.8, 35.8], [86.0, 87.4]];

  // garage : ouverture du volet (0 fermé, 1 ouvert)
  function volet(t) {
    if (t < 15.4) return 0;
    if (t < 17.2) return lisse(prog(t, 15.4, 17.2));
    if (t < 28.6) return 1;
    return 1 - lisse(prog(t, 28.6, 30.4));
  }

  // 2CV : de face dans le garage, sort (22 -> 24 s), tourne dans un nuage de fumée (24,35 s), part à droite
  const T_MOTEUR = 20.0, T_PART = 20.9, T_SORT = [22.0, 24.0], T_TOURNE = 24.35, T_ROULE = 24.6, ACCEL = 0.5 * 2 * D.pxParM;
  const BAS_FACE = SOL + 60, BAS_PROFIL = SOL + 64;      // roues sur la chaussée
  function voiture(t) {
    if (t < 15.4) return null;
    if (t < T_TOURNE) {
      const bas = SOL + (BAS_FACE - SOL) * lisse(prog(t, T_SORT[0], T_SORT[1]));
      const ralenti = t > T_PART && Math.floor(t * 20) % 2 === 0 ? -1 : 0;        // la 2CV tremble au ralenti
      return { vue: t < 19.6 ? "face_vide" : "face", x: XG, bas, y: bas + ralenti, sombre: 0.55 * (1 - prog(bas, SOL, SOL + 34)) };
    }
    const d = t < T_ROULE ? 0 : ACCEL * (t - T_ROULE) ** 2;           // px parcourus (ACCEL = a/2, a = 2 m/s²)
    const rebond = Math.floor(t * 8) % 3 === 0 ? -1 : 0;
    return { vue: "profil" + (Math.floor(d / 4) % 2), x: XG + d, bas: BAS_PROFIL, y: BAS_PROFIL + rebond, sombre: 0 };
  }

  // fumées : bouffées calculées d'avance (naissance, position, dérive, rayons, durée de vie, devant la voiture ?)
  const BOUFFEES = [];
  (function preparerFumees() {
    let graine = 7;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    const b = (t0, x, y, vx, vy, r0, r1, vie, devant = false, a = 0.8) => BOUFFEES.push({ t0, x, y, vx, vy, r0, r1, vie, devant, a });
    // démarrage : le garage se remplit de fumée, qui sort devant la voiture (translucide)
    for (let i = 0; i < 7; i++) {
      b(T_PART + i * 0.08, XG - 30 + hasard() * 60, SOL - 8 - hasard() * 40, (hasard() - 0.5) * 16, 6 - hasard() * 16,
        5, 13, 2.0, true, 0.55);
    }
    // ralenti puis sortie : bouffées derrière la voiture (pot à l'arrière droit), visibles sur le côté
    for (let t = T_SORT[0]; t < T_TOURNE; t += 0.25) {
      const v = voiture(t);
      b(t, XG + 30 + hasard() * 6, v.bas - 16 - hasard() * 8, 10, -16, 3, 8, 1.3);
    }
    for (let i = 0; i < 9; i++) {                  // gros nuage qui cache la voiture pendant qu'elle tourne
      const a = (i / 9) * Math.PI * 2;
      b(T_TOURNE - 0.22 + i * 0.015, XG + Math.cos(a) * 22, BAS_FACE - 30 + Math.sin(a) * 18, Math.cos(a) * 8 - 10, -10, 9, 17, 1.2, true, 0.95);
    }
    for (let t = T_ROULE; t < 28.4; t += 0.09) {
      const v = voiture(t);
      b(t, v.x - 80 + D.profil.pot[0] - 2, v.bas - D.profil.sol + D.profil.pot[1], -26, -8, 2, 7, 1.1);
    }
  })();
  const TAILLES_FUMEE = [3, 5, 7, 9, 13, 17];
  function dessinerFumees(t, devant) {
    for (const f of BOUFFEES) {
      const age = t - f.t0;
      if (age < 0 || age > f.vie || f.devant !== devant) continue;
      const p = age / f.vie;
      const r = f.r0 + (f.r1 - f.r0) * Math.sqrt(p);
      const k = TAILLES_FUMEE.find((v) => v >= r) || 17;
      const x = f.x + f.vx * age, y = f.y + f.vy * age;
      atlas("fumee" + k, x - k, y - k, 0, (1 - p) * f.a);
    }
  }

  // bulles : [début, fin, texte, ancre] ; ancre = tête du personnage (fonction du temps), ou abscisse d'une bulle posée
  // au-dessus du bâtiment (collègues restés à l'intérieur : la bulle se pose au-dessus de la rive du pignon)
  const TOIT = D.toit;                                   // rive : bord gauche, faîtage, bord droit (px de la vue)
  function toit(x) {
    const [[x0, y0], [x1, y1], [x2, y2]] = TOIT;
    if (x <= x0 || x >= x2) return Infinity;            // hors du pignon : rien en dessous (voisins plus bas que les bulles)
    return x <= x1 ? y0 + (y1 - y0) * (x - x0) / (x1 - x0) : y1 + (y2 - y1) * (x - x1) / (x2 - x1);
  }
  const XT = TOIT[1][0];
  const SUR_TOIT = { A: XT - 120, B: XT - 66, C: XT, D: XT + 66, E: XT + 124 };
  const teteArnaud = (t) => { const p = piste(ARNAUD, t); return [p.x, p.y - 62]; };
  const teteEric = (t) => { const p = piste(ERIC, Math.min(t, 34.6)); return [p.x, p.y - 62]; };
  const { A, B, C, D: Dd, E } = SUR_TOIT;
  const BULLES = [
    [3.0, 5.0, T.arnaud[0], teteArnaud],
    [5.3, 7.6, T.arnaud[1], teteArnaud],
    [7.9, 12.6, T.arnaud[2], teteArnaud],
    [12.9, 15.3, T.arnaud[3], teteArnaud],
    [34.2, 37.4, T.eric, teteEric],
    [37.8, 40.6, T.moi, B], [38.05, 40.6, T.moi, E], [38.3, 40.6, T.moi, C],
    [38.5, 40.6, T.moi, A], [38.75, 40.6, T.moi, Dd],
    [42.8, 45.6, T.lyra, B],
    [48.8, 51.4, T.revit, Dd],
    [51.9, 54.6, T.facturation, C],
    [56.0, 59.0, T.helena, B],
    [61.0, 63.2, T.jeremie, Dd],
    [63.6, 66.2, T.megane, C],
    [68.0, 70.8, T.cafe, B],
    [73.8, 76.6, T.charpente, Dd],
    [77.0, 80.6, (t) => T.charisme.slice(0, 1 + Math.floor(borne((t - 77.0) / 0.9, 0, 2))).join(" "), C],
  ];
  const T_LOGO = 81.2, T_TITRE = [82.0, 83.4], T_BIENTOT = 84.4, T_NOIR = [92.6, 94.6];

  // sons : [t, nom, volume, options]
  const BRUIT = 0.5;                                     // bruitages moins forts que la musique (retouche de Camille)
  const SONS = [
    { t: 0, nom: "theme_jeu", volume: 0.5, entree: 1.0, fin: T_NOIR[1], sortie: 2.7 },
    { t: T_MOTEUR, nom: "moteur_2cv", volume: 0.55 },
    { t: 41.2, nom: "chien_ouaf", volume: BRUIT },                                   // petit « ouaf ouaf »
    { t: 45.8, nom: "chien_grogne", volume: 0.35, vitesse: 1.35, duree: 1.6, sortie: 0.5 },   // grognement de petit chien
    { t: 55.0, nom: "jambe2", volume: BRUIT },
    { t: 55.7, nom: "jambe1", volume: BRUIT },
    { t: 59.4, nom: "pet3", volume: BRUIT },
    { t: 66.6, nom: "adelson_grogne", volume: BRUIT },
    { t: 71.2, nom: "tremblement", volume: BRUIT },
  ];
  const secousse = (t) => {
    if (!dans(t, 71.2, 74.6)) return [0, 0];
    const a = 3 * (1 - prog(t, 71.2, 74.6)) * Math.min(1, (t - 71.2) / 0.15);
    return [Math.round(Math.sin(t * 61) * a), Math.round(Math.cos(t * 47) * a * 0.6)];
  };

  // ---------------------------------------------------------------- personnages
  function perso(img, cles, t, fin, cadre) {
    const p = piste(cles, t);
    if (!p) return null;
    const alpha = fin ? 1 - prog(t, fin[0], fin[1]) : 1;
    if (alpha <= 0) return null;
    const col = p.marche ? CYCLE[Math.floor(t / (cadre.pas || 0.15)) % 4] : 0;
    // dans l'embrasure (pieds au-dessus du seuil) : dans la pénombre, et découpé par l'ouverture
    const sombre = 0.6 * prog(SOL + 2 - p.y, 0, 10);
    return { y: p.y, p, dessin: () => {
      const dedans = p.y < SOL;
      if (dedans) {
        const o = Math.abs(p.x - XG) < 60 ? GARAGE : PORTE;
        sc.save(); sc.beginPath(); sc.rect(o[0], o[1], o[2], o[3]); sc.clip();
      }
      sprite(img, col * cadre.l, LIGNE[p.dir] * cadre.h, cadre.l, cadre.h, p.x - cadre.px, p.y - cadre.py, sombre, alpha);
      if (dedans) sc.restore();
    } };
  }
  const CADRE_PERSO = { l: 48, h: 64, px: 24, py: 61 };
  const CADRE_LYRA = { l: 40, h: 36, px: 20, py: 33, pas: 0.12 };

  // ---------------------------------------------------------------- rendu
  function ciel(t) {
    const g = sc.createLinearGradient(0, 0, 0, SOL - 120);
    g.addColorStop(0, "#3f8fe0");
    g.addColorStop(1, "#a8d8f6");
    sc.fillStyle = g;
    sc.fillRect(0, 0, W, H);
    atlas("soleil", W - 58, 10);
    const n1 = S.nuage1, n2 = S.nuage2;
    atlas("nuage1", ((60 + t * 3) % (W + n1[2] + 40)) - n1[2] - 20, 40);
    atlas("nuage2", ((250 + t * 2) % (W + n2[2] + 40)) - n2[2] - 20, 104);
  }

  function dessinerScene(t) {
    ciel(t);
    const [ox, oy] = secousse(t);
    sc.save();
    sc.translate(ox, oy);
    if (IMG.decor) sc.drawImage(IMG.decor, -MARGE, -MARGE);

    const v = voiture(t);
    const a = perso(IMG.arnaud, ARNAUD, t, ARNAUD_FIN, CADRE_PERSO);
    const e = perso(IMG.eric, ERIC, t, ERIC_FIN, CADRE_PERSO);
    const l = perso(IMG.lyra, LYRA, t, null, CADRE_LYRA);
    const acteurs = [a, e, l].filter(Boolean);

    // garage : fond, ce qui est dedans (Arnaud derrière la 2CV), puis le volet qui remonte
    const o = volet(t);
    if (o > 0) {
      const [gx, gy, gl, gh] = GARAGE;
      atlas("garage", gx, gy);
      for (const x of acteurs) if (x.y < SOL && Math.abs(x.p.x - XG) < 60) x.dessin();
      if (v && v.bas <= SOL + 1) dessinerVoiture(v);
      const h = Math.round(gh * (1 - o));
      const r = S.volet;
      if (h > 0) sc.drawImage(IMG.sp, r[0], r[1] + gh - h, gl, h, gx, gy, gl, h);
    }
    // porte vitrée ouverte
    if (PORTE_OUVERTE.some(([d, f]) => dans(t, d, f))) atlas("porte", PORTE[0], PORTE[1]);

    // flaque de Lyra
    if (t >= FLAQUE.t0) {
      const p = lisse(prog(t, FLAQUE.t0, FLAQUE.t1));
      ellipsePx(FLAQUE.x, FLAQUE.y, 10 * p, 3.4 * p, "rgba(226, 200, 70, 0.85)");
      if (p > 0.5) { sc.fillStyle = "rgba(255, 246, 190, 0.8)"; sc.fillRect(FLAQUE.x - 5, FLAQUE.y - 1, 3, 1); }
    }

    // dehors : fumées de derrière, personnages et 2CV triés par le bas, fumées de devant
    dessinerFumees(t, false);
    const ents = acteurs.filter((x) => !(x.y < SOL && Math.abs(x.p.x - XG) < 60)).map((x) => ({ y: x.y, dessin: x.dessin }));
    if (v && v.bas > SOL + 1) ents.push({ y: v.bas, dessin: () => dessinerVoiture(v) });
    ents.sort((p, q) => p.y - q.y);
    for (const x of ents) x.dessin();
    dessinerFumees(t, true);
    sc.restore();
  }

  function dessinerVoiture(v) {
    const r = S[v.vue];
    const sol = v.vue.startsWith("face") ? D.face.sol : D.profil.sol;
    sprite(IMG.sp, r[0], r[1], r[2], r[3], v.x - r[2] / 2, v.y - sol, v.sombre);
  }

  // ---------------------------------------------------------------- bulles (pleine résolution)
  const ENCRE = "#281f1a", CREME = "#faf7ee";
  function couper(texte, larg) {
    const mots = texte.split(" "), lignes = [];
    let l = "";
    for (const m of mots) {
      const essai = l ? l + " " + m : m;
      if (l && ctx.measureText(essai).width > larg) { lignes.push(l); l = m; } else l = essai;
    }
    if (l) lignes.push(l);
    return lignes;
  }
  /** Bulle du jeu (.bulle-perso de niveau1.css : Inter 14 px, 230 px de large au plus, bord de 2 px, coins de 3 px, ombre de
   * 2 px, queue de 7 x 9 px), en px de la vue x Z. Au-dessus d'une tête (ancre = [x, y]) : bas de la bulle 12 px au-dessus ;
   * sur le toit (ancre = x seul) : bulle posée au-dessus de la rive, queue vers le bâtiment. */
  function bulle(texte, ancre, age, reste, dx, dy) {
    const s = Z, taille = 14 * s, lh = Math.round(taille * 1.3), padX = 10 * s, padY = 6 * s, bord = 2 * s;
    ctx.font = `500 ${taille}px "Inter Jeu", system-ui, sans-serif`;
    const lignes = couper(texte, (230 - 24) * s);
    const lw = Math.max(...lignes.map((x) => ctx.measureText(x).width));
    const w = Math.ceil(lw + 2 * padX + 2 * bord), h = lignes.length * lh + 2 * padY + 2 * bord;
    const surToit = typeof ancre === "number";
    const ax = (surToit ? ancre : ancre[0]) + dx;
    const bx = borne(ax * s - w / 2, 6 * s, W * s - 6 * s - w);
    let bas;
    if (surToit) {
      let y = Infinity;
      for (let x = bx / s; x <= (bx + w) / s; x += 2) y = Math.min(y, toit(x));
      bas = (Math.min(y, toit(ax) + 4) - 13 + dy) * s;
    } else bas = (ancre[1] - 12 + dy) * s;
    const by = bas - h, X = ax * s;
    const k = age < 0.12 ? 0.55 + 0.45 * (age / 0.12) : 1;
    ctx.save();
    ctx.globalAlpha = reste < 0.15 ? reste / 0.15 : 1;
    ctx.translate(X, bas + 9 * s); ctx.scale(k, k); ctx.translate(-X, -(bas + 9 * s));
    const r = 3 * s;
    ctx.fillStyle = "rgba(0, 0, 0, .35)";
    ctx.beginPath(); ctx.roundRect(bx + 2 * s, by + 2 * s, w, h, r); ctx.fill();
    ctx.fillStyle = ENCRE;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, r); ctx.fill();
    ctx.fillStyle = CREME;
    ctx.beginPath(); ctx.roundRect(bx + bord, by + bord, w - 2 * bord, h - 2 * bord, Math.max(0, r - bord)); ctx.fill();
    const qx = borne(X, bx + 10 * s, bx + w - 10 * s);
    ctx.fillStyle = ENCRE;
    ctx.beginPath();
    ctx.moveTo(qx - 7 * s, bas); ctx.lineTo(qx + 7 * s, bas); ctx.lineTo(qx, bas + 9 * s);
    ctx.closePath(); ctx.fill();
    ctx.textBaseline = "top";
    lignes.forEach((x, i) => ctx.fillText(x, bx + bord + padX, by + bord + padY + i * lh + Math.round(taille * 0.12)));
    ctx.restore();
  }

  function dessinerBulles(t) {
    const [ox, oy] = secousse(t);
    for (const [d, f, texte, ancre] of BULLES) {
      if (!dans(t, d, f)) continue;
      bulle(typeof texte === "function" ? texte(t) : texte, typeof ancre === "function" ? ancre(t) : ancre,
            t - d, f - t, ox, oy);
    }
  }

  // ---------------------------------------------------------------- logo et titres
  function dessinerFin(t) {
    if (t < T_LOGO) return;
    const s = Z;
    // voile en haut de l'image pour la lisibilité
    const pv = prog(t, T_LOGO, T_LOGO + 0.8);
    const g = ctx.createLinearGradient(0, 0, 0, 230 * s);
    g.addColorStop(0, `rgba(8, 10, 22, ${0.62 * pv})`);
    g.addColorStop(0.7, `rgba(8, 10, 22, ${0.45 * pv})`);
    g.addColorStop(1, "rgba(8, 10, 22, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W * s, 230 * s);
    // logo ECB intact : tombe et rebondit un peu
    const L = window.ACCUEIL.logo;
    const p = prog(t, T_LOGO, T_LOGO + 0.7);
    const chute = p < 0.7 ? -40 * (1 - p / 0.7) ** 2 : -4 * Math.sin(((p - 0.7) / 0.3) * Math.PI);
    const lx = W / 2 - 48, ly = 22 + chute;
    if (IMG.logo) {
      ctx.save();
      ctx.globalAlpha = prog(t, T_LOGO, T_LOGO + 0.25);
      ctx.fillStyle = "rgba(0, 0, 0, .45)";
      ctx.fillRect((lx + 3) * s, (ly + 3) * s, 96 * s, 96 * s);
      ctx.drawImage(IMG.logo, L.entier[0], L.entier[1], 96, 96, lx * s, ly * s, 96 * s, 96 * s);
      const b = L.bNet;
      ctx.drawImage(IMG.logo, b[0], b[1], b[2], b[3], (lx + L.bPos[0]) * s, (ly + L.bPos[1]) * s, b[2] * s, b[3] * s);
      ctx.restore();
    }
    // « Une journée ordinaire » qui s'écrit
    if (t >= T_TITRE[0]) {
      const n = Math.round(T.titre.length * prog(t, T_TITRE[0], T_TITRE[1]));
      texte(T.titre.slice(0, n), W / 2, 146, `700 ${24 * s}px "Pixelify Jeu", system-ui, sans-serif`, "#fff6e0", 1, T.titre);
    }
    if (t >= T_BIENTOT) {
      texte(T.bientot, W / 2, 172, `500 ${15 * s}px "Pixelify Jeu", system-ui, sans-serif`, "#ffd34d",
            prog(t, T_BIENTOT, T_BIENTOT + 0.7));
    }
  }
  /** Texte centré (sur la largeur du texte complet quand il s'écrit), contour sombre et ombre portée. */
  function texte(chaine, x, y, police, coul, alpha, complet) {
    const s = Z;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = police;
    ctx.textBaseline = "alphabetic";
    const larg = ctx.measureText(complet || chaine).width;
    const X = x * s - larg / 2, Y = y * s;
    ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(0, 0, 0, .55)";
    ctx.fillText(chaine, X + 2 * s, Y + 2 * s);
    ctx.strokeStyle = "#141018"; ctx.lineWidth = 2 * s;
    ctx.strokeText(chaine, X, Y);
    ctx.fillStyle = coul;
    ctx.fillText(chaine, X, Y);
    ctx.restore();
  }

  function dessiner(t) {
    dessinerScene(t);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scene, 0, 0, W * Z, H * Z);
    dessinerBulles(t);
    dessinerFin(t);
    const noir = t < 1.2 ? 1 - prog(t, 0, 1.2) : prog(t, T_NOIR[0], T_NOIR[1]);
    if (noir > 0) { ctx.fillStyle = `rgba(0, 0, 0, ${noir})`; ctx.fillRect(0, 0, W * Z, H * Z); }
  }

  // ---------------------------------------------------------------- sons (Web Audio, programmés d'avance)
  let ac = null;
  async function preparerSons() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || location.protocol === "file:") return null;
    ac = new AC();
    const noms = [...new Set(SONS.map((x) => x.nom))];
    const tampons = {};
    await Promise.all(noms.map((n) => fetch("sons/" + n + ".mp3")
      .then((r) => r.arrayBuffer()).then((b) => new Promise((ok, ko) => ac.decodeAudioData(b, ok, ko)))
      .then((b) => { tampons[n] = b; }).catch(() => {})));
    return tampons;
  }
  function programmerSons(tampons, t0, depart) {
    const maintenant = ac.currentTime;
    for (const c of SONS) {
      const b = tampons[c.nom];
      if (!b) continue;
      const v0 = c.vitesse || 1;
      const fin = c.t + Math.min(c.duree || b.duration / v0, (c.fin ?? Infinity) - c.t);
      if (fin <= depart) continue;
      let debut = t0 + c.t, decalage = 0;
      if (debut < maintenant) { decalage = maintenant - debut; debut = maintenant; }
      const src = ac.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = v0;
      const g = ac.createGain();
      src.connect(g); g.connect(ac.destination);
      const v = c.volume ?? 1;
      const finAbs = t0 + fin;
      if (c.entree && decalage < c.entree) {
        g.gain.setValueAtTime(v * decalage / c.entree, debut);
        g.gain.linearRampToValueAtTime(v, t0 + c.t + c.entree);
      } else g.gain.setValueAtTime(v, debut);
      if (c.sortie) {
        g.gain.setValueAtTime(v, Math.max(debut, finAbs - c.sortie));
        g.gain.linearRampToValueAtTime(0, finAbs);
      }
      src.start(debut, decalage * v0, (finAbs - debut) * v0);
    }
  }

  // ---------------------------------------------------------------- lecture
  const bouton = document.getElementById("lancer");
  let t0 = 0, horloge = null, fini = false;
  function boucle() {
    const t = horloge();
    dessiner(Math.min(t, DUREE));
    if (t < DUREE) requestAnimationFrame(boucle);
    else {
      fini = true;
      bouton.querySelector("span").textContent = "↻ Revoir le teaser";
      bouton.hidden = false;
    }
  }
  async function lancer() {
    bouton.hidden = true;
    if (ac) { try { await ac.close(); } catch (e) { /* rien */ } ac = null; }
    const tampons = await preparerSons();
    if (ac && tampons) {
      if (ac.state !== "running") await ac.resume().catch(() => {});
      const depart = fini ? 0 : DEPART;
      t0 = ac.currentTime + 0.15 - depart;
      programmerSons(tampons, t0, depart);
      horloge = () => ac.currentTime - t0;
    } else {
      const debut = performance.now() / 1000 - (fini ? 0 : DEPART);
      horloge = () => performance.now() / 1000 - debut;
    }
    fini = false;
    requestAnimationFrame(boucle);
  }

  const pret = Promise.all([images, polices]);
  window.TEASER = { pret, duree: DUREE, dessiner, sons: SONS, vue: [W * Z, H * Z] };
  pret.then(() => {
    dessiner(DEPART);
    if (!CAPTURE) bouton.addEventListener("click", lancer);
  });
})();
