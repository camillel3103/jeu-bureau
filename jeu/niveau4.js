/*
 * Niveau 4 (10h00) : Héléna, « Les Progrès de la Médecine ». Scénario de Camille du 2026-12-16
 * (trame, textes et réglages validés dans le document de conception du niveau).
 *
 * 1. Fondu sur l'horloge à 10h00 et titre ; Héléna à son bureau (étage 13.9), scores affichés.
 * 2. Marc monte par l'escalier hélicoïdal : il ne s'en sort pas avec le Rosais, Héléna fera les OPR,
 *    « pas pour tout de suite » : dans dix minutes. Il redescend (400 mails). Héléna seule : le
 *    dossier de Jean-Michel. On va voir Camille (12.2) : le mettre en dessous de la pile.
 * 3. Disque sur le bureau d'Héléna : le dossier de Jean-Michel passe sous la pile (ambiance -1).
 *    Disque sur la porte d'entrée (la flaque de Lyra du niveau 3 est toujours sur le seuil) :
 *    carton « Résidence Le Rosais ».
 * 4. Mini-jeu, 60 s, carte des appartements (maps/rosais_map.py) : en s'approchant d'une réserve,
 *    Héléna la photographie (bras tendu, flash), compteur +1, gommette fluo sur la réserve ;
 *    CA +1 toutes les 2 réserves. Super pouvoir « jambe bionique » (bouton, touche C) : vitesse x2
 *    pendant 8 s, clignotement jaune, une fois toutes les 20 s. Fin : ambiance +4 si au moins
 *    3 appartements sont complets.
 * 5. Retour sur le seuil de la porte d'entrée : à 2 m de Chrystelle, Héléna se fige et tremble,
 *    Chrystelle se retourne (émojis de colère), Héléna ira voir Marc. Marc la remercie et part chez
 *    Chrystelle en semant des cœurs ; la caméra reste sur Héléna ; fondu, fin du niveau (scores).
 *
 * Textes : textes_niveau4.js. Tests : ?depuis=libre|porte|jeu|retour|marc, ?vite=4, ?debug=1,
 * ?tactile=1 ; ?ca=N&amb=N : scores de départ (10 et 10 par défaut, en attendant les codes).
 */
(() => {
  "use strict";
  const T = window.TEXTES_NIVEAU4;
  const AP = window.APPAREIL;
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
  const HELENA = 5, MARC = 6, CAMILLE = 14, CHRYSTELLE = 9, CHRISTINA = 10;

  // scores : points sans borne ; départ à 10 (ou ?ca=&amb= en attendant les codes de sauvegarde)
  const entier = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const DEPART_CA = PARTIE.depart.ca, DEPART_AMB = PARTIE.depart.amb;   // ?code=, sinon ?ca=&amb=, sinon 10
  const DUREE_JAUGES = 3;

  // mini-jeu
  const DUREE_JEU = 60;                // s
  const PORTEE_PHOTO = 48;             // 75 cm du point photo d'une réserve
  const PAR_POINT = 2;                 // CA +1 toutes les 2 réserves
  const POSE_PHOTO = 0.3;              // s figée, bras tendu, au moment du flash
  const ESPACE_PHOTOS = 0.35;          // s entre deux photos
  const JAMBE_DUREE = 8, JAMBE_RECHARGE = 20, JAMBE_X = 2, PHRASE_JAMBE = 10;
  const APPARTS_BONUS = 3, BONUS_AMB = 4;   // ambiance +4 si au moins 3 appartements complets
  const PERTE_PILE = 1;                // ambiance -1 : dossier de Jean-Michel sous la pile
  const PEUR_CHRYSTELLE = 2 * M;       // Héléna se fige à 2 m de Chrystelle

  // lieux (px de carte ; cases « ligne.colonne » de maps/rdc_grille.png et etage_grille.png)
  const centreCase = (c) => { const [l, k] = c.split(".").map(Number); return [(k - 0.5) * M, (l - 0.5) * M]; };
  const POSTE_HELENA = centreCase("13.9");                          // étage, face à son bureau (bas)
  const BUREAU_HELENA = { x: 552, y: 818, sol: 800, portee: 64 };   // pile de dossiers sur le bureau
  const PILE = [552, 822];
  const PRES_HELENA = [474, 806];                                   // où Marc s'arrête pour lui parler
  const PORTE = { x: 196, y: 1902, sol: 1908, portee: 56 };         // porte d'entrée (RDC), côté intérieur
  const SEUIL = [196, 1928];                                        // flaque de Lyra (niveau 3)
  const RETOUR = [196, 1896];                                       // retour du Rosais
  const PRES_CHRYSTELLE = [440, 1330];                              // Marc s'arrête à sa gauche
  // collègues à leur poste : niveau, position (case ou [x, y]), orientation ; Arnaud est sur
  // chantier, Jean-Michel et Michel sont partis par l'escalier du sas
  const POSTES = {
    8: ["rdc", [120, 520], "bas"], 7: ["rdc", [320, 520], "haut"], [MARC]: ["rdc", [124, 842], "haut"],
    [CHRISTINA]: ["rdc", [490, 1140], "bas"], [CHRYSTELLE]: ["rdc", [487, 1302], "haut"],
    12: ["etage", "9.2", "droite"], [CAMILLE]: ["etage", "12.2", "droite"], 4: ["etage", "9.9", "bas"],
    3: ["etage", "9.7", "bas"], 11: ["etage", [521, 668], "haut"], 2: ["etage", "15.9", "haut"],
  };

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
    echelle = Math.max(2, Math.round(ecran.width / 384));     // ~6 m de large, comme jeu.js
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
  const flashEcran = { v: 0 };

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
  // gommette fluo collée sur une réserve photographiée (comme sur un vrai chantier)
  const GOMMETTE = sprite([
    ".oo.",
    "oOwo",
    "oOOo",
    ".oo.",
  ], { o: "#d81b8a", O: "#ff4fc0", w: "#ffd0f0" });
  // dossiers de la pile d'Héléna (10x4), couleurs de chemises cartonnées
  const DOSSIERS = ["#e2c779", "#7fa6d6", "#d6857f", "#8fc98f", "#c8a2d8", "#f0a65a"].map((c) => sprite([
    ".kkkkkkkkk",
    "kccccccccc",
    "kwwwwwwwwk",
    "kddddddddk",
  ], { k: "#3b3a44", c, w: "#fbfbf6", d: "#6b6672" }));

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
    chrono: $("chrono"), compteur: $("compteur"), aideJeu: $("aide-jeu"),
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
    rosais: { cle: "rosais", d: NIV.rosais, src: "../maps/rosais_map.png", objets: "donnees/rosais_objets.png" },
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
  // collisions d'Héléna : carte + collègues à leur poste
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
    // "debut" (Marc), "camille" (aller voir Camille), "pile" (dossier sous la pile), "porte" (partir),
    // "jeu" (mini-jeu), "chrystelle" (déposer le rapport), "marc" (le donner à Marc), "fin"
    etape: "debut",
    flaqueVue: false,
  };
  const joueur = { num: HELENA, x: 0, y: 0, dir: "bas", anim: 0, bouge: false, tremble: 0, haut: PIED_Y,
    niveau: "etage", photo: 0, photoDir: "bas" };
  const froid = FroidGuillaume.creer();                              // bureau de Guillaume (froid_guillaume.js)
  let collegues = [];
  const planches = {}, actionsIm = {}, portraits = {};
  let imAppareil = null;
  const gouttes = [], coeurs = [], coleres = [];
  let emetteurCoeurs = null, emetteurColere = null, suer = false;
  let pileJM = false;                  // dossier de Jean-Michel glissé sous la pile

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
    if (etat.phase === "jeu" && (e.code === "KeyC" || e.code === "Space" || e.code.startsWith("Shift")) && !e.repeat) {
      jambe(); e.preventDefault(); return;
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

  const cam = { x: 0, y: 0, cible: null, colle: true };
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
    if (dlg || !(etat.phase === "libre" || etat.phase === "jeu")) return;
    const a = etat.phase === "libre" && !surCommande(e.clientX, e.clientY) ? cibleSous(e.clientX, e.clientY) : null;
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
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); jambe(); });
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
      const present = !q.etat || q.etat !== "parti";
      const visible = vu && present && temps < q.finBulle && (q.niveau || "rdc") === niv.cle && !dlg && etat.plan === "carte";
      q.elBulle.style.display = visible ? "block" : "none";
      if (temps >= q.finBulle) { parleurs.delete(q); q.elBulle.style.display = "none"; continue; }
      if (!visible) continue;
      const cx = (q.x - cam.x) * k, w = q.elBulle.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(largeur - w / 2 - 4, cx));
      q.elBulle.style.left = `${x}px`;
      q.elBulle.style.top = `${(q.y - q.haut - cam.y) * k}px`;
      q.elBulle.style.setProperty("--queue", `${Math.max(8, Math.min(w - 8, w / 2 + cx - x))}px`);
    }
  }
  const cacherBulles = () => parleurs.forEach((p) => { p.finBulle = 0; });

  // ---------------- dialogues longs (bandeau du jeu) ----------------
  const PRENOM = (id) => window.PERSOS[id - 1].prenom;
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
    portraitStyle(ui.dlgD, HELENA, exprDe("joueur"), k);
    ui.dlgG.classList.toggle("actif", r.qui === "pnj");
    ui.dlgD.classList.toggle("actif", r.qui === "joueur");
    ui.dlgNom.textContent = PRENOM(r.qui === "pnj" ? dlg.pnj : HELENA);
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

  // ---------------- collègues ----------------
  function initCollegues() {
    collegues = Object.entries(POSTES).map(([num, [n, pos, dir]]) => {
      num = Number(num);
      const [x, y] = libre(cartes[n], ...(typeof pos === "string" ? centreCase(pos) : pos));
      return { num, niveau: n, x, y, dir, haut: PIED_Y, poste: { niveau: n, x, y, dir }, chemin: [], anim: 0,
        bouge: false, etat: "poste", alpha: 1, bulleRecente: -1 };
    });
  }
  const perso = (n) => collegues.find((c) => c.num === n);
  function parlerA(c) {
    if (c.etat !== "poste") return;
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    if (c.num === CAMILLE && etat.etape === "camille") { sceneCamille(); return; }
    if (c.num === CAMILLE && ["pile", "porte"].includes(etat.etape)) { dire(c, T.camille_apres); return; }
    if (c.num === MARC && etat.etape === "marc") { sceneRapport(); return; }
    if (c.num === CHRISTINA) { dire(c, T.christina); return; }
    let i;
    do i = Math.floor(Math.random() * T.collegues.length); while (T.collegues.length > 1 && i === c.bulleRecente);
    c.bulleRecente = i;
    dire(c, T.collegues[i]);
  }

  // ---------------- mini-jeu : les réserves du Rosais ----------------
  const reserves = (NIV.rosais.points.reserves || []).map((r) => ({ ...r, fait: false }));
  const mj = { t: 0, actif: false, fini: false, n: 0, prochaine: 0, jambe: 0, recharge: 0, jambes: 0,
    phraseJambe: 0, finJambeDite: true };
  const appartsFinis = () => {
    const par = {};
    for (const r of reserves) { par[r.app] = par[r.app] || [0, 0]; par[r.app][0]++; if (r.fait) par[r.app][1]++; }
    return Object.values(par).filter(([n, f]) => f === n).length;
  };
  function jambe() {
    if (etat.phase !== "jeu" || dlg || !mj.actif || mj.recharge > 0) return;
    mj.recharge = JAMBE_RECHARGE;
    mj.jambe = JAMBE_DUREE;
    mj.finJambeDite = false;
    if (++mj.jambes === 1) mj.phraseJambe = temps + PHRASE_JAMBE;
    ui.pouvoir.classList.add("actif");
    dire(joueur, T.pouvoir, 1.8, "cri");
    // musique de l'étoile en boucle, servomoteurs de la jambe (jambe 2, jambe 1, 0,5 s de pause) en boucle
    if (sonJambe.etoile) sonJambe.etoile.arreter();
    sonJambe.etoile = SONS.jouer("etoile", { boucle: true, volume: 0.8 });
    sonJambe.prochain = temps; sonJambe.second = 0;
    SONS.musique("theme_minijeu", { volume: 0.2, fondu: 0.3 });
  }
  const sonJambe = { etoile: null, prochain: 0, second: 0 };
  function majSonJambe() {
    if (mj.jambe > 0) {
      if (temps >= sonJambe.prochain) {
        SONS.jouer("jambe2", { volume: 0.9 });
        sonJambe.second = temps + SONS.duree("jambe2");
        sonJambe.prochain = sonJambe.second + SONS.duree("jambe1") + 0.5;
      }
      if (sonJambe.second && temps >= sonJambe.second) { sonJambe.second = 0; SONS.jouer("jambe1", { volume: 0.9 }); }
    } else if (sonJambe.etoile) {
      sonJambe.etoile.arreter(0.4);
      sonJambe.etoile = null;
      sonJambe.second = 0;
      if (mj.actif) SONS.musique("theme_minijeu", { volume: 1, fondu: 0.8 });
    }
  }
  function photographier(r) {
    r.fait = true;
    mj.n++;
    mj.prochaine = temps + ESPACE_PHOTOS;
    joueur.photo = temps + POSE_PHOTO;
    joueur.photoDir = versDir(r.gx - joueur.x, r.gy - joueur.y);
    joueur.flash = temps + 0.16;
    SONS.jouer("photo");
    flashEcran.v = 0.75;
    animer(flashEcran, "v", 0, 0.14);
    ui.compteur.querySelector("b").textContent = mj.n;
    ui.compteur.classList.add("plus");
    setTimeout(() => ui.compteur.classList.remove("plus"), 400 / VITE);
    if (mj.n % PAR_POINT === 0) modifier({ ca: 1 });
    // bulle : appartement terminé (toujours), sinon de temps en temps (une fois sur deux le type)
    const app = reserves.filter((q) => q.app === r.app);
    if (app.every((q) => q.fait)) { dire(joueur, T.appartement_fini, 1.6); return; }
    if (temps < (joueur.finBulle || 0) || Math.random() < 0.45) return;
    dire(joueur, Math.random() < 0.5 ? T.reserves[r.type] : hasard(T.photo), 1.9);
  }
  function majJeu(dt) {
    if (mj.actif) {
      mj.t += dt;
      const reste = Math.max(0, DUREE_JEU - mj.t);
      ui.chrono.textContent = `0:${num2(Math.ceil(reste))}`;
      ui.chrono.classList.toggle("urgent", reste <= 10);
      if (temps >= mj.prochaine)
        for (const r of reserves)
          if (!r.fait && distance(r.x, r.y) <= PORTEE_PHOTO) { photographier(r); break; }
      if (mj.phraseJambe && temps >= mj.phraseJambe) { mj.phraseJambe = 0; dire(joueur, T.pouvoir_apres, 3); }
      if (mj.t >= DUREE_JEU) finJeu();
    }
    if (mj.recharge > 0) mj.recharge = Math.max(0, mj.recharge - dt);
    if (mj.jambe > 0) {
      mj.jambe = Math.max(0, mj.jambe - dt);
      if (!mj.jambe) ui.pouvoir.classList.remove("actif");
    }
    majSonJambe();
    if (!mj.jambe && !mj.finJambeDite) { mj.finJambeDite = true; if (mj.actif) dire(joueur, T.pouvoir_fin, 1.8); }
    ui.pouvoir.classList.toggle("recharge", mj.recharge > 0);
    ui.pouvoir.style.setProperty("--charge", `${Math.round((1 - mj.recharge / JAMBE_RECHARGE) * 360)}deg`);
  }
  function finJeu() {
    mj.actif = false;
    mj.fini = true;
    mj.jambe = 0;
    mj.phraseJambe = 0;
    ui.pouvoir.classList.remove("actif");
    ui.chrono.classList.remove("urgent");
    sceneApresJeu();
  }

  // ---------------- actions (disques sur les objets) et personnages ----------------
  function actions() {
    const l = [];
    if (etat.phase !== "libre" || dlg) return l;
    const disque = (cle, libelle, o, effet) => l.push([cle, libelle, o.x, o.y, o.sol, effet, false, null, o.portee]);
    if (niv.cle === "etage" && etat.etape === "pile") disque("pile", "Bureau d'Héléna", BUREAU_HELENA, glisserDossier);
    if (niv.cle === "rdc" && etat.etape === "porte") disque("porte", "Porte d'entrée", PORTE, scenePorte);
    return l;
  }
  function personnes() {
    if (etat.phase !== "libre" || dlg) return [];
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

  // ---------------- particules : cœurs, gouttes de sueur, colère ----------------
  function majParticules(dt) {
    if (emetteurCoeurs && temps >= (majParticules.coeur || 0)) {
      majParticules.coeur = temps + 0.2;
      const q = emetteurCoeurs;
      coeurs.push({ x: q.x + (Math.random() - 0.5) * 22, y: q.y - 34 - Math.random() * 24, t: 0,
        vie: 1.6 + Math.random() * 0.6, ph: Math.random() * 6, niveau: q.niveau });
    }
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i];
      c.t += dt; c.y -= 18 * dt; c.x += Math.sin(c.t * 4 + c.ph) * 10 * dt;
      if (c.t > c.vie) coeurs.splice(i, 1);
    }
    if (emetteurColere && temps >= (majParticules.colere || 0)) {
      majParticules.colere = temps + 0.28;
      const q = emetteurColere;
      coleres.push({ x: q.x + (Math.random() - 0.5) * 30, y: q.y - 50 - Math.random() * 14, t: 0, vie: 1.1,
        e: Math.random() < 0.6 ? "💢" : "😠" });
    }
    for (let i = coleres.length - 1; i >= 0; i--) {
      const c = coleres[i];
      c.t += dt; c.y -= 14 * dt;
      if (c.t > c.vie) coleres.splice(i, 1);
    }
    if (suer && temps >= (majParticules.goutte || 0)) {      // sueur d'Héléna
      majParticules.goutte = temps + 0.16 + Math.random() * 0.12;
      const cote = Math.random() < 0.5 ? -1 : 1;
      gouttes.push({ x: joueur.x + cote * 8, y: joueur.y - 52, vx: cote * (15 + Math.random() * 20), vy: -40 - Math.random() * 30, vie: 0.7 });
    }
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i];
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vie -= dt;
      if (g.vie <= 0) gouttes.splice(i, 1);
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
    if (dlg) {
      const r = dlg.repliques[dlg.i];
      if (dlg.n < r.texte.length) { dlg.n = Math.min(r.texte.length, dlg.n + dt * dlg.vitesse); majTexte(); }
      return;
    }
    if (etat.plan !== "carte") return;
    SONS.ecoute(joueur.x, joueur.y);
    if (joueur.tremble > 0) joueur.tremble = Math.max(0, joueur.tremble - dt);
    // bureau de Guillaume : froid, flocons et masque blanc (comme aux niveaux 1, 2 et 5)
    if (froid.maj(dt, niv.cle === "etage" && froid.dans(joueur.x, joueur.y)) && etat.phase === "libre") {
      dire(joueur, T.froid);
      joueur.tremble = Math.max(joueur.tremble, 1.5);
    }
    if (etat.etape === "jeu") majJeu(dt);
    for (const c of collegues) if (c.chemin.length) suivre(c, dt, c.vitesse || VITESSE);

    if ((etat.phase === "libre" || etat.phase === "jeu") && !transition && temps >= joueur.photo) {
      const [vx, vy] = direction();
      const m = Math.hypot(vx, vy);
      joueur.bouge = m > 0;
      const v = VITESSE * (mj.jambe > 0 ? JAMBE_X : 1);
      if (joueur.bouge) {
        const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
        const actuelleH = joueur.dir === "gauche" || joueur.dir === "droite";
        if (horiz || (!vert && actuelleH)) joueur.dir = vx < 0 ? "gauche" : "droite";
        else joueur.dir = vy < 0 ? "haut" : "bas";
        deplacer(joueur, vx * v * dt, vy * v * dt);
        joueur.anim += dt * 7.5 * (v / VITESSE) * Math.min(1, m + 0.25);
      } else joueur.anim = 0;
      if (niv.cle !== "rosais") verifierEscalier();
      verifierLieux();
    } else if (temps < joueur.photo) { joueur.bouge = false; joueur.anim = 0; }
    else if (!joueur.chemin || !joueur.chemin.length) { joueur.bouge = false; joueur.anim = 0; }
  }
  // déclencheurs de lieu : flaque de Lyra, Chrystelle à 2 m
  function verifierLieux() {
    if (niv.cle !== "rdc") return;
    if (!etat.flaqueVue && distance(SEUIL[0], SEUIL[1]) < 40) { etat.flaqueVue = true; dire(joueur, T.flaque, 2.2); }
    const ch = perso(CHRYSTELLE);
    if (etat.etape === "chrystelle" && etat.phase === "libre" && distance(ch.x, ch.y) < PEUR_CHRYSTELLE) scenePeur();
  }

  // ---------------- dessin ----------------
  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ecran.width, ecran.height);
    if (etat.plan === "horloge") dessinerHorloge();
    else if (etat.plan === "carton") dessinerCarton();
    else if (etat.plan === "carte") dessinerCarte();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (flashEcran.v > 0) { ctx.fillStyle = `rgba(255,255,255,${flashEcran.v})`; ctx.fillRect(0, 0, ecran.width, ecran.height); }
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
  // carton du Rosais (deux lignes sur fond sombre)
  function dessinerCarton() {
    const W = ecran.width, H = ecran.height;
    fondDecor();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ligne = (texte, taille, couleur, y) => {
      let t = Math.round(taille * dpr);
      ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      while (t > 12 * dpr && ctx.measureText(texte).width > W * 0.9) {
        t -= dpr; ctx.font = `700 ${t}px "Pixelify Sans", system-ui, sans-serif`;
      }
      ctx.fillStyle = couleur;
      ctx.fillText(texte, W / 2, y);
    };
    ligne(T.carton[0], 26, "#ffd34d", H * 0.45);
    ligne(T.carton[1], 18, "#f4ecd6", H * 0.45 + 40 * dpr);
  }

  // caméra centrée sur sa cible (glissement doux), bornée à la carte
  function cadrer(dt) {
    const d = niv.d, e = cam.cible || joueur;
    const borne = (v, taille, vue) => (vue >= taille ? (taille - vue) / 2 : Math.min(Math.max(v, 0), taille - vue));
    const tx = borne(e.x - vueW / 2, d.largeur, vueW), ty = borne(e.y - 28 - vueH / 2, d.hauteur, vueH);
    if (cam.colle) { cam.fx = tx; cam.fy = ty; cam.colle = false; }
    const k = 1 - Math.exp(-dt * 7);
    cam.fx += (tx - cam.fx) * k; cam.fy += (ty - cam.fy) * k;
    cam.x = Math.round(cam.fx * echelle) / echelle;
    cam.y = Math.round(cam.fy * echelle) / echelle;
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
    if (niv.cle === "rosais")                         // gommettes sur les réserves photographiées
      for (const r of reserves) if (r.fait) ctx.drawImage(GOMMETTE, r.gx - 2, r.gy - 2);

    // entités triées par profondeur (pieds) ; après chacune, les calques d'objets devant elle
    const ents = [{ y: joueur.y, dessin: dessinerJoueur }];
    for (const c of collegues)
      if (c.niveau === niv.cle && c.etat !== "parti") ents.push({ y: c.y, dessin: () => dessinerCollegue(c) });
    if (niv.cle === "etage") ents.push({ y: PILE[1] + 4, dessin: dessinerPile });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const [px, py, w, h] = e.dessin();
      for (const [cle, x, y, ow, oh, ax, ay] of d.objets) {
        if (cle <= e.y) continue;
        if (x > px + w || x + ow < px || y > py + h || y + oh < py) continue;
        ctx.drawImage(niv.imObjets, ax, ay, ow, oh, x, y, ow, oh);
      }
    }
    for (const g of gouttes) {
      ctx.globalAlpha = Math.min(1, g.vie / 0.3);
      ctx.drawImage(GOUTTE, Math.round(g.x) - 2, Math.round(g.y) - 3);
    }
    ctx.globalAlpha = 1;
    for (const c of coeurs) {
      if (c.niveau !== niv.cle) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.vie - c.t) / 0.5, c.t / 0.2));
      ctx.drawImage(COEUR, Math.round(c.x) - 3, Math.round(c.y) - 3);
    }
    if (coleres.length && niv.cle === "rdc") {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "11px system-ui, sans-serif";
      for (const c of coleres) {
        ctx.globalAlpha = Math.max(0, Math.min(1, (c.vie - c.t) / 0.4, c.t / 0.15));
        ctx.fillText(c.e, c.x, c.y);
      }
    }
    ctx.globalAlpha = 1;
    if (niv.cle === "etage") froid.dessiner(ctx, cam.x, cam.y, vueW, vueH);   // bureau de Guillaume
    majBulles();
    majBoutons();
  }

  // Héléna : marche, ou bras tendu au moment d'une photo ; appareil dans la main droite ;
  // clignotement jaune pendant la jambe bionique
  const teinte = document.createElement("canvas");
  teinte.width = SPR_W; teinte.height = SPR_H;
  const gT = teinte.getContext("2d");
  function dessinerJoueur() {
    const dx = joueur.tremble > 0 || froid.grelotte ? (Math.floor(temps * 30) % 2 ? 1 : -1) : 0;
    const x = Math.round(joueur.x) - PIED_X + dx, y = Math.round(joueur.y) - PIED_Y;
    const pose = temps < joueur.photo;
    const dir = pose ? joueur.photoDir : joueur.dir;
    const col = pose ? 1 : joueur.bouge ? CYCLE[Math.floor(joueur.anim) % 4] : 0;
    SONS.pas(joueur, col, joueur.x, joueur.y, mj.jambe > 0 ? { volume: 0.3 } : undefined);
    const im = pose ? actionsIm[HELENA] : planches[HELENA];
    let src = im, sx = col * SPR_W, sy = LIGNES[dir] * SPR_H;
    if (mj.jambe > 0 && Math.floor(temps * 16) % 2 === 0) {       // clignote en jaune (~8 fois/s)
      gT.clearRect(0, 0, SPR_W, SPR_H);
      gT.globalCompositeOperation = "source-over";
      gT.drawImage(im, sx, sy, SPR_W, SPR_H, 0, 0, SPR_W, SPR_H);
      gT.globalCompositeOperation = "source-atop";
      gT.fillStyle = "rgba(255, 224, 40, .62)";
      gT.fillRect(0, 0, SPR_W, SPR_H);
      src = teinte; sx = 0; sy = 0;
    }
    if (joueur.appareil && dir === "haut" && !pose) dessinerAppareil(x, y, dir, col, pose);   // derrière elle
    ctx.drawImage(src, sx, sy, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    if (joueur.appareil && (dir !== "haut" || pose)) dessinerAppareil(x, y, dir, col, pose);
    return [x, y, SPR_W, SPR_H];
  }
  // appareil photo (sprites/appareil_photo.py) tenu par le haut, sous la main ; flash au déclenchement
  function dessinerAppareil(x, y, dir, col, pose) {
    const C = AP.case;
    const [hx, hy] = pose ? AP.tendu[dir][1] : AP.marche[dir][col];
    const vue = dir === "bas" ? 0 : 1;                // de face : objectif visible ; sinon de profil
    const ax = x + hx - 5, ay = y + hy - 4;
    if (dir === "gauche") {                           // profil retourné (objectif à gauche)
      ctx.save(); ctx.translate(ax + C, ay); ctx.scale(-1, 1);
      ctx.drawImage(imAppareil, vue * C, 0, C, C, 0, 0, C, C);
      ctx.restore();
    } else ctx.drawImage(imAppareil, vue * C, 0, C, C, ax, ay, C, C);
    if (temps < (joueur.flash || 0)) ctx.drawImage(imAppareil, 2 * C, 0, C, C, ax + (dir === "gauche" ? -3 : dir === "droite" ? 5 : 0), ay - 1, C, C);
  }
  function dessinerCollegue(c) {
    const x = Math.round(c.x) - PIED_X, y = Math.round(c.y) - PIED_Y;
    ctx.globalAlpha = c.alpha;
    const col = c.bouge ? CYCLE[Math.floor(c.anim) % 4] : 0;
    if (c.niveau === niv.cle) SONS.pas(c, col, c.x, c.y);
    ctx.drawImage(planches[c.num], col * SPR_W, LIGNES[c.dir] * SPR_H, SPR_W, SPR_H, x, y, SPR_W, SPR_H);
    ctx.globalAlpha = 1;
    return [x, y, SPR_W, SPR_H];
  }
  // pile de dossiers sur le bureau d'Héléna (le dossier de Jean-Michel passe dessous)
  function dessinerPile() {
    const n = pileJM ? 6 : 5;
    for (let i = 0; i < n; i++)
      ctx.drawImage(DOSSIERS[(i + (pileJM ? 0 : 1)) % DOSSIERS.length], PILE[0] - 5 + (i % 3 === 1 ? 1 : 0), PILE[1] - i * 3);
    return [PILE[0] - 6, PILE[1] - n * 3, 16, n * 3 + 6];
  }

  function dessinerDebug() {
    const d = niv.d, c = d.case;
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < d.lignes; j++) for (let i = 0; i < d.colonnes; i++) if (niv.grille[j * d.colonnes + i]) ctx.fillRect(i * c, j * c, c, c);
    if (niv.cle === "rosais") {
      ctx.strokeStyle = "rgba(0,255,0,.8)";
      for (const r of reserves) { ctx.beginPath(); ctx.arc(r.x, r.y, PORTEE_PHOTO, 0, 7); ctx.stroke(); }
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

  // ---------------- déroulé ----------------
  async function sceneTitre() {
    etat.plan = "horloge";
    ecranNoir.v = 1;
    await fondre(0, 1);
    await attendre(3);
    await fondre(1, 0.9);
  }

  // Marc monte par l'escalier hélicoïdal, demande les OPR et redescend ; Héléna seule
  async function sceneMarc() {
    entrer("etage", ...POSTE_HELENA, "bas");
    etat.plan = "carte";
    cam.colle = true;
    phase("cine");
    await fondre(0, 1.2);
    modifier();                           // scores de départ, qui remontent et disparaissent
    await attendre(DUREE_JAUGES + 0.5);
    const m = perso(MARC), esc = cartes.etage.d.escalier;
    Object.assign(m, { niveau: "etage", x: esc.x + esc.r + 14, y: esc.y, etat: "marche", alpha: 0 });
    animer(m, "alpha", 1, 0.3);
    aller(m, libre(cartes.etage, ...PRES_HELENA));
    await attendre(1.2);
    dire(m, T.marc_arrive, 2.2);
    await quand(() => !m.chemin.length);
    m.dir = versDir(joueur.x - m.x, joueur.y - m.y);
    joueur.dir = versDir(m.x - joueur.x, m.y - joueur.y);
    await attendre(0.4);
    await ouvrirDialogue(T.marc, MARC);
    dire(m, T.marc_repart, 2.6);
    aller(m, [esc.x, esc.y]);
    await quand(() => !m.chemin.length);
    await animer(m, "alpha", 0, 0.3);
    Object.assign(m, { niveau: "rdc", x: m.poste.x, y: m.poste.y, dir: m.poste.dir, etat: "poste", alpha: 1, bouge: false, anim: 0 });
    joueur.dir = "bas";
    await attendre(0.5);
    await ouvrirDialogue(T.seule, null);
    etat.etape = "camille";
    consigne(T.consigne_camille, 4);
    phase("libre");
  }

  async function sceneCamille() {
    if (etat.etape !== "camille" || dlg) return;
    phase("cine");
    const c = perso(CAMILLE);
    c.dir = versDir(joueur.x - c.x, joueur.y - c.y);
    joueur.dir = versDir(c.x - joueur.x, c.y - joueur.y);
    await ouvrirDialogue(T.camille, CAMILLE);
    c.dir = c.poste.dir;
    etat.etape = "pile";
    consigne(T.consigne_pile, 4);
    phase("libre");
  }

  async function glisserDossier() {
    if (etat.etape !== "pile") return;
    phase("cine");
    joueur.photo = 0;
    pileJM = true;
    modifier({ amb: -PERTE_PILE });
    await dire(joueur, T.pile, 1.8);
    await attendre(0.3);
    await dire(joueur, T.jambe_rechargee, 2.6);
    etat.etape = "porte";
    consigne(T.consigne_porte, 4);
    phase("libre");
  }

  // porte d'entrée : départ pour le Rosais
  async function scenePorte() {
    if (etat.etape !== "porte") return;
    phase("cine");
    joueur.dir = "bas";
    await dire(joueur, T.depart, 1.8);
    await fondre(1, 0.6);
    cacherBulles();
    etat.plan = "carton";
    await fondre(0, 0.5);
    await attendre(2.6);
    await fondre(1, 0.5);
    await demarrerJeu();
  }

  async function demarrerJeu() {
    etat.etape = "jeu";
    SONS.musique("theme_minijeu");
    etat.plan = "carte";
    joueur.appareil = true;
    entrer("rosais", NIV.rosais.depart.x, NIV.rosais.depart.y, "haut");
    cam.colle = true;
    await fondre(0, 0.5);
    consigne(T.consigne_jeu);
    await attendre(2.6);
    consigne("");
    ui.chrono.textContent = `0:${num2(DUREE_JEU)}`;
    ui.chrono.classList.add("visible");
    ui.compteur.querySelector("b").textContent = mj.n;
    ui.compteur.classList.add("visible");
    mj.actif = true; mj.t = 0;
    phase("jeu");
  }

  async function sceneApresJeu() {
    phase("cine");
    SONS.musique("theme_jeu", { fondu: 2 });
    relacherManette();
    consigne(T.temps_ecoule);
    await attendre(1.6);
    consigne("");
    await dire(joueur, T.boucle, 2);
    await fondre(1, 0.6);
    cacherBulles();
    ui.chrono.classList.remove("visible");
    ui.compteur.classList.remove("visible");
    joueur.appareil = false;
    entrer("rdc", ...RETOUR, "haut");
    etat.flaqueVue = true;
    cam.colle = true;
    await fondre(0, 0.6);
    const finis = appartsFinis();
    if (finis >= APPARTS_BONUS) modifier({ amb: BONUS_AMB });
    await attendre(0.4);
    await dire(joueur, T.retour);
    etat.etape = "chrystelle";
    consigne(T.consigne_chrystelle, 4);
    phase("libre");
  }

  // à 2 m de Chrystelle : Héléna se fige et tremble, Chrystelle se retourne, colère
  async function scenePeur() {
    if (etat.etape !== "chrystelle") return;
    etat.etape = "peur";
    phase("cine");
    relacherManette();
    const ch = perso(CHRYSTELLE);
    joueur.bouge = false; joueur.anim = 0;
    joueur.tremble = 99;
    suer = true;
    await attendre(0.5);
    ch.dir = versDir(joueur.x - ch.x, joueur.y - ch.y);
    emetteurColere = ch;
    await attendre(1);
    emetteurColere = null;
    ch.dir = ch.poste.dir;
    for (const t of T.peur) { await dire(joueur, t, t.length < 3 ? 1.2 : undefined); await attendre(0.15); }
    joueur.tremble = 0;
    suer = false;
    etat.etape = "marc";
    consigne(T.consigne_marc, 4);
    phase("libre");
  }

  // Marc reçoit le rapport et part chez Chrystelle en semant des cœurs ; la caméra reste sur Héléna
  async function sceneRapport() {
    if (etat.etape !== "marc" || dlg || etat.phase !== "libre") return;
    etat.etape = "fin";
    phase("cine");
    const m = perso(MARC);
    m.dir = versDir(joueur.x - m.x, joueur.y - m.y);
    joueur.dir = versDir(m.x - joueur.x, m.y - joueur.y);
    await ouvrirDialogue(T.rapport, MARC);
    m.etat = "marche";
    m.vitesse = VITESSE;
    emetteurCoeurs = m;
    SONS.musique("theme_coeur", { fondu: 1, reprise: false });
    aller(m, libre(cartes.rdc, ...PRES_CHRYSTELLE));
    await attendre(0.6);
    dire(m, T.marc_coeurs, 3);
    await Promise.race([quand(() => !m.chemin.length), attendre(9)]);
    await attendre(1.5);
    await fondre(1, 2.6);
    emetteurCoeurs = null;
    await sceneFin();
  }

  async function sceneFin() {
    phase("fin");
    await attendre(0.6);
    ui.fin.querySelector(".titre").textContent = T.fin;
    ui.fin.querySelector(".score").innerHTML =
      `Réserves photographiées : ${mj.n}<br>Chiffre d'affaires : ${jauges.ca.v}<br>Ambiance : ${jauges.amb.v}`;
    ui.fin.hidden = false;
    PARTIE.fin(jauges.ca.v, jauges.amb.v);   // code du niveau suivant, Copier, Niveau suivant
  }

  async function demarrer() {
    redimensionner();
    const nums = [HELENA, ...Object.keys(POSTES).map(Number)];
    const [marches, ports, ims, act, app] = await Promise.all([
      Promise.all(nums.map((n) => charger(`${SPRITES}collegue${num2(n)}_sheet.png`))),
      Promise.all([HELENA, MARC, CAMILLE].map((n) => charger(`${SPRITES}collegue${num2(n)}_portraits.png`))),
      Promise.all(Object.values(cartes).flatMap((c) => [charger(c.src), charger(c.objets)])),
      charger(`${SPRITES}collegue${num2(HELENA)}_action.png`),
      charger(`${SPRITES}appareil_photo.png`),
    ]);
    nums.forEach((n, i) => { planches[n] = marches[i]; });
    [HELENA, MARC, CAMILLE].forEach((n, i) => { portraits[n] = ports[i]; });
    actionsIm[HELENA] = act;
    imAppareil = app;
    Object.values(cartes).forEach((c, i) => { c.im = ims[2 * i]; c.imObjets = ims[2 * i + 1]; c.grille = decoderCollisions(c.d); });
    afficherJauge(jauges.ca); afficherJauge(jauges.amb);
    initCollegues();
    [POSTE_HELENA[0], POSTE_HELENA[1]] = libre(cartes.etage, ...POSTE_HELENA);
    window.__niveau = { etat, joueur, collegues, jauges, cam, mj, reserves, get niveau() { return niv && niv.cle; },
      get dlg() { return dlg; }, entrer, parlerA, modifier, jambe, chemin, cartes, sceneRapport, scenePorte,
      glisserDossier, set pilote(f) { pilote = f; } };   // tests
    SONS.precharger(["photo", "etoile", "jambe1", "jambe2"]);
    if (DEPUIS !== "jeu") SONS.musique("theme_jeu");
    requestAnimationFrame(boucle);

    if (DEPUIS === "debut") { await sceneTitre(); await sceneMarc(); return; }
    // départs de test, plus loin dans le niveau
    etat.plan = "carte";
    ecranNoir.v = 0;
    cam.colle = true;
    if (DEPUIS === "jeu") { ecranNoir.v = 1; await demarrerJeu(); return; }
    if (DEPUIS === "libre") {               // après Marc : aller voir Camille
      entrer("etage", ...POSTE_HELENA, "bas");
      etat.etape = "camille";
    } else if (DEPUIS === "porte") {        // dossier sous la pile : rejoindre la porte d'entrée
      pileJM = true;
      entrer("rdc", 196, 1700, "bas");
      etat.etape = "porte";
    } else if (DEPUIS === "retour") {       // retour du Rosais
      entrer("rdc", ...RETOUR, "haut");
      etat.flaqueVue = true;
      etat.etape = "chrystelle";
    } else if (DEPUIS === "marc") {         // après la peur de Chrystelle
      entrer("rdc", 150, 900, "haut");
      etat.flaqueVue = true;
      etat.etape = "marc";
    }
    phase("libre");
  }

  demarrer().catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("beforeend",
      `<p style="position:fixed;top:0;color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
