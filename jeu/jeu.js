/*
 * Jeu bureau : prototype de jouabilité.
 *
 * Un personnage (collegue01) se déplace en 8 directions sur la carte du RDC et passe à l'étage
 * par l'escalier hélicoïdal. Commandes : clavier (flèches / ZQSD / WASD, Espace ou Maj pour le
 * super-pouvoir) ou tactile (joystick transparent en bas à gauche, bouton en bas à droite).
 *
 * Données (générées par maps/rdc_map.py et maps/etage_map.py, ne pas modifier à la main) :
 *   window.NIVEAUX.<nom> : grille de collision, calques d'objets (profondeur), escalier, départ.
 * Repère : pixels de la carte (64 px = 1 m) ; la position du personnage est celle de ses pieds.
 *
 * Paramètres d'URL : ?tactile=1 force l'affichage des commandes tactiles, ?debug=1 montre les
 * collisions et les calques.
 */
(() => {
  "use strict";

  // ---------------- réglages ----------------
  const VITESSE = 96;            // px/s = 1,5 m/s (marche)
  const BOOST = 1.8;             // multiplicateur de vitesse du super-pouvoir
  const DUREE_POUVOIR = 2.5;     // s
  const RECHARGE = 5;            // s (après la fin de l'effet)
  const DEMI_L = 6, HAUT = 6;    // boîte de collision aux pieds : 13 x 7 px (~20 x 11 cm)
  const SPR_W = 32, SPR_H = 40, PIED_X = 16, PIED_Y = 37;   // planche collegue01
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
  };

  let niv = null;                // niveau courant
  let planche = null;            // planche du personnage
  const perso = {
    x: 0, y: 0, dir: "bas", anim: 0, bouge: false,
    pouvoir: 0,                  // temps d'effet restant (s)
    recharge: 0,                 // temps de recharge restant (s)
  };
  let escalierArme = true;       // évite l'aller-retour immédiat entre niveaux
  let transition = false;
  const vapeurs = [];            // particules du super-pouvoir

  // ---------------- collisions ----------------
  function bloque(x, y) {
    const d = niv.donnees, c = d.case;
    const x0 = Math.floor((x - DEMI_L) / c), x1 = Math.floor((x + DEMI_L) / c);
    const y0 = Math.floor((y - HAUT) / c), y1 = Math.floor(y / c);
    if (x0 < 0 || y0 < 0 || x1 >= d.colonnes || y1 >= d.lignes) return true;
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
    if (e.code === "Space" || e.code.startsWith("Shift")) { activerPouvoir(); e.preventDefault(); return; }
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

  // zone de capture élargie : tout le quart inférieur gauche de l'écran
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !document.body.classList.contains("tactile-actif")) activerTactile();
    if (!document.body.classList.contains("tactile-actif")) return;
    if (e.target === ui.pouvoir || ui.pouvoir.contains(e.target)) return;
    if (joy.id === null && e.clientX < innerWidth * 0.5 && e.clientY > innerHeight * 0.45) {
      joy.id = e.pointerId;
      majManette(e.clientX, e.clientY);
      e.preventDefault();
    }
  }, { passive: false });
  addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) majManette(e.clientX, e.clientY); });
  addEventListener("pointerup", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  addEventListener("pointercancel", (e) => { if (e.pointerId === joy.id) relacherManette(); });
  ui.pouvoir.addEventListener("pointerdown", (e) => { e.preventDefault(); activerPouvoir(); });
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

  // ---------------- super-pouvoir (provisoire : coup de boost café) ----------------
  function activerPouvoir() {
    if (perso.pouvoir > 0 || perso.recharge > 0 || transition) return;
    perso.pouvoir = DUREE_POUVOIR;
  }

  // ---------------- niveaux et escalier ----------------
  function entrer(nom, x, y, dir) {
    niv = niveaux[nom];
    perso.x = x; perso.y = y; perso.dir = dir;
    ui.niveau.textContent = niv.nom;
    vapeurs.length = 0;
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
    let [vx, vy] = transition ? [0, 0] : direction();
    const m = Math.hypot(vx, vy);
    perso.bouge = m > 0;
    if (perso.pouvoir > 0) {
      perso.pouvoir = Math.max(0, perso.pouvoir - dt);
      if (perso.pouvoir === 0) perso.recharge = RECHARGE;
    } else if (perso.recharge > 0) perso.recharge = Math.max(0, perso.recharge - dt);

    if (perso.bouge) {
      // orientation : axe dominant, avec hystérésis pour éviter le clignotement en diagonale
      const horiz = Math.abs(vx) > Math.abs(vy) * 1.15, vert = Math.abs(vy) > Math.abs(vx) * 1.15;
      const actuelleH = perso.dir === "gauche" || perso.dir === "droite";
      if (horiz || (!vert && actuelleH)) perso.dir = vx < 0 ? "gauche" : "droite";
      else perso.dir = vy < 0 ? "haut" : "bas";
      const v = VITESSE * (perso.pouvoir > 0 ? BOOST : 1);
      deplacer(vx * v * dt, vy * v * dt);
      perso.anim += dt * (perso.pouvoir > 0 ? 12 : 7.5) * Math.min(1, m + 0.25);
      if (perso.pouvoir > 0 && Math.random() < dt * 30)
        vapeurs.push({ x: perso.x + (Math.random() - 0.5) * 10, y: perso.y - 4, t: 0 });
    } else {
      perso.anim = 0;
    }
    for (let i = vapeurs.length - 1; i >= 0; i--) {
      vapeurs[i].t += dt;
      vapeurs[i].y -= dt * 14;
      if (vapeurs[i].t > 0.6) vapeurs.splice(i, 1);
    }
    if (!transition) verifierEscalier();

    // bouton : jauge de recharge
    const b = ui.pouvoir;
    b.classList.toggle("actif", perso.pouvoir > 0);
    b.classList.toggle("recharge", perso.recharge > 0);
    const charge = perso.pouvoir > 0 ? perso.pouvoir / DUREE_POUVOIR : 1 - perso.recharge / RECHARGE;
    b.style.setProperty("--charge", `${Math.round(charge * 360)}deg`);
  }

  let echelle = 3, vueW = 0, vueH = 0;

  function redimensionner() {
    const dpr = window.devicePixelRatio || 1;
    ecran.width = Math.round(innerWidth * dpr);
    ecran.height = Math.round(innerHeight * dpr);
    // échelle entière : on voit environ 7 m x 5 m sur PC, 6 m de large sur téléphone
    echelle = Math.max(1, Math.round(Math.min(ecran.width / 440, ecran.height / 320)));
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
    let camY = borne(perso.y - 16 - vueH / 2, d.hauteur, vueH);
    camX = Math.round(camX * echelle) / echelle;
    camY = Math.round(camY * echelle) / echelle;
    ctx.setTransform(echelle, 0, 0, echelle, -camX * echelle, -camY * echelle);

    ctx.drawImage(niv.imCarte, 0, 0);
    if (DEBUG) dessinerDebug();

    // personnage
    const px = Math.round(perso.x) - PIED_X, py = Math.round(perso.y) - PIED_Y;
    const col = perso.bouge ? CYCLE[Math.floor(perso.anim) % 4] : 0;
    ctx.drawImage(planche, col * SPR_W, LIGNES[perso.dir] * SPR_H, SPR_W, SPR_H, px, py, SPR_W, SPR_H);

    // calques d'objets situés devant le personnage (clé de profondeur > pieds)
    for (const [cle, x, y, w, h, ax, ay] of d.objets) {
      if (cle <= perso.y) continue;
      if (x > px + SPR_W || x + w < px || y > py + SPR_H || y + h < py) continue;
      ctx.drawImage(niv.imObjets, ax, ay, w, h, x, y, w, h);
    }

    // vapeur du super-pouvoir
    for (const v of vapeurs) {
      ctx.globalAlpha = 0.7 * (1 - v.t / 0.6);
      ctx.fillStyle = "#f4efe6";
      const r = 1 + v.t * 4;
      ctx.fillRect(Math.round(v.x - r / 2), Math.round(v.y - r / 2), Math.ceil(r), Math.ceil(r));
    }
    ctx.globalAlpha = 1;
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
    const [p, ...ims] = await Promise.all([
      charger("../sprites/collegue01_sheet.png"),
      ...Object.values(niveaux).flatMap((n) => [charger(n.carte), charger(n.objets)]),
    ]);
    planche = p;
    Object.values(niveaux).forEach((n, i) => {
      n.imCarte = ims[2 * i];
      n.imObjets = ims[2 * i + 1];
      n.grille = decoderCollisions(n.donnees);
    });
    const dep = niveaux.rdc.donnees.depart;
    entrer("rdc", dep.x, dep.y, "bas");
    window.__jeu = { perso, niveaux, get niveau() { return niv; }, activerPouvoir };   // tests
    requestAnimationFrame(boucle);
  }

  demarrer().catch((err) => {
    document.body.insertAdjacentHTML("beforeend",
      `<p style="color:#fff;padding:20px">Erreur de chargement : ${err.message}<br>` +
      `Ouvrir le jeu depuis la racine du dépôt (voir jeu/LISEZMOI.md).</p>`);
  });
})();
