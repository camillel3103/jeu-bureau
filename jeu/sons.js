/* Sons et musiques : module partagé, chargé après donnees/sons.js et avant partie.js et le script de la page.
 * Fichiers : jeu/sons/*.mp3, produits par sons/preparer_sons.py (sons fournis) et sons/generer_sons.py (Ferroscan, pas).
 *
 *   SONS.jouer(nom, { volume, vitesse, debut, duree, boucle, x, y })   -> poignée { arreter(fondu), volume(v), vitesse(v) }
 *   SONS.hasard(["pet1", "pet2"], options)      un des sons au hasard
 *   SONS.morceau("aie", options)                un morceau au hasard d'une planche (fichier qui regroupe plusieurs sons)
 *   SONS.musique("theme_jeu", { fondu, volume, reprise })   change de musique en fondu ; SONS.musique(null) l'arrête
 *   SONS.pas(objet, colonne, x, y, { gros, volume, joueur })   bruit de pas quand la colonne de marche passe au pas A ou B
 *                                     (joueur : personnage joué ; les autres marchent moitié moins fort)
 *   SONS.ecoute(x, y)                            position de l'auditeur (px de carte) pour les sons placés (x, y)
 *   SONS.precharger([...])                       décode d'avance les bruitages de la page
 *   SONS.saturation(v)                           v de 0 à 1 : toute la bande son grésille et sature (niveau 5)
 *   SONS.autorise()                              -> Promise<booléen> : le son peut-il partir sans geste ?
 *
 * Web Audio quand la page est servie en http(s) ; en file:// (pas de fetch), repli sur des éléments <audio>.
 * Les navigateurs n'autorisent le son qu'après un geste : tout se débloque au premier toucher ou à la première touche.
 * Réglages Musique / Bruitages gardés dans le navigateur (menu pause, bouton de l'écran d'accueil).
 * La musique en cours et sa position sont gardées d'une page à l'autre (sessionStorage) : le thème du jeu reprend
 * où il en était au niveau suivant.
 */
(() => {
  "use strict";
  const DOSSIER = "sons/";
  const D = window.SONS_DONNEES || { durees: {}, planches: {} };
  const CLE = "ecb-une-journee-ordinaire.sons", CLE_MUS = "ecb-une-journee-ordinaire.musique";
  const VOL_MUSIQUE = 0.5, M = 64;

  // ---------------- réglages ----------------
  let reglages = { musique: true, bruitages: true };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE) || "{}")); } catch (e) { /* rien */ }
  const garderReglages = () => { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch (e) { /* rien */ } };

  // ---------------- contexte audio ----------------
  const AC = window.AudioContext || window.webkitAudioContext;
  const web = !!AC && location.protocol !== "file:";
  let ctx = null, maitre = null, busBruit = null, busMusique = null;
  if (web) {
    try {
      ctx = new AC();
      maitre = ctx.createGain(); maitre.connect(ctx.destination);
      busBruit = ctx.createGain(); busBruit.connect(maitre);
      busMusique = ctx.createGain(); busMusique.connect(maitre);
      busBruit.gain.value = reglages.bruitages ? 1 : 0;
    } catch (e) { ctx = null; }
  }
  let debloque = false;
  const attente = [];                 // actions qui attendent le premier geste
  function debloquer() {
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    if (!debloque) {
      debloque = true;
      while (attente.length) attente.shift()();
    }
    if (mus.courant && mus.courant.voulu && mus.courant.el.paused) mus.courant.el.play().catch(() => {});
  }
  for (const t of ["pointerdown", "keydown", "touchend", "mousedown"]) addEventListener(t, debloquer, { capture: true, passive: true });

  // ---------------- bruitages ----------------
  const tampons = new Map();          // nom -> Promise<AudioBuffer|null>
  function charger(nom) {
    if (!ctx) return Promise.resolve(null);
    if (!tampons.has(nom)) {
      tampons.set(nom, fetch(DOSSIER + nom + ".mp3")
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(nom))))
        .then((b) => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)))
        .catch(() => null));
    }
    return tampons.get(nom);
  }
  const precharger = (noms) => { for (const n of noms) charger(n); };

  // auditeur pour les sons placés
  const auditeur = { x: null, y: null };
  function attenuation(o) {
    if (o.x == null || auditeur.x == null) return 1;
    const d = Math.hypot(o.x - auditeur.x, o.y - auditeur.y) / M;
    return Math.max(0, Math.min(1, 1 - (d - (o.proche ?? 2)) / (o.portee ?? 8)));
  }

  const actifs = new Set();           // poignées en cours (pour la pause et l'arrêt général)
  function jouer(nom, o = {}) {
    const vol = (o.volume ?? 1) * attenuation(o);
    const p = { nom, fini: false, boucle: !!o.boucle, arreter() {}, volume() {}, vitesse() {} };
    if (!nom || vol <= 0.001 || !reglages.bruitages) { p.fini = true; return p; }
    const demande = performance.now();
    if (ctx) {
      const g = ctx.createGain();
      g.gain.value = vol;
      g.connect(busBruit);
      let src = null, arrete = false;
      p.arreter = (fondu = 0.05) => {
        arrete = true; p.fini = true; actifs.delete(p);
        if (!src) return;
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + fondu);
        try { src.stop(t + fondu + 0.02); } catch (e) { /* déjà arrêté */ }
      };
      p.volume = (v) => {
        p._vol = v;                                        // gardé pour la reprise après la pause
        if (!(pause.active && o.boucle)) g.gain.setTargetAtTime(v, ctx.currentTime, 0.03);
      };
      p.vitesse = (v) => { if (src) src.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.08); };
      p._g = g; p._vol = vol;
      actifs.add(p);
      const lancer = (buf) => {
        if (arrete || !buf) { p.fini = true; actifs.delete(p); return; }
        // trop tard (chargement lent) : un bruitage ponctuel n'a plus de sens après 0,6 s
        if (!o.boucle && performance.now() - demande > 600) { p.fini = true; actifs.delete(p); return; }
        src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = o.vitesse ?? 1;
        src.connect(g);
        const debut = o.debut ?? 0;
        if (o.boucle) {
          src.loop = true;
          if (o.duree != null) { src.loopStart = debut; src.loopEnd = debut + o.duree; }
          src.start(0, debut);
        } else if (o.duree != null) src.start(0, debut, o.duree);
        else src.start(0, debut);
        src.onended = () => { p.fini = true; actifs.delete(p); };
        if (pause.active && o.boucle) g.gain.value = 0;
      };
      const b = charger(nom);
      b.then(lancer);
      return p;
    }
    // repli : élément <audio>
    const el = new Audio(DOSSIER + nom + ".mp3");
    el.volume = Math.min(1, vol);
    el.playbackRate = o.vitesse ?? 1;
    el.loop = !!o.boucle && o.duree == null;
    const debut = o.debut ?? 0;
    let fin = null;
    if (debut) el.currentTime = debut;
    if (o.duree != null) {
      fin = setInterval(() => {
        if (el.currentTime >= debut + o.duree) {
          if (o.boucle) el.currentTime = debut; else { el.pause(); clearInterval(fin); p.fini = true; }
        }
      }, 20);
    }
    el.addEventListener("ended", () => { p.fini = true; actifs.delete(p); });
    p.arreter = () => { el.pause(); clearInterval(fin); p.fini = true; actifs.delete(p); };
    p.volume = (v) => { el.volume = Math.max(0, Math.min(1, v)); };
    p.vitesse = (v) => { el.playbackRate = v; };
    p._el = el; p._vol = vol;
    actifs.add(p);
    el.play().catch(() => { p.fini = true; actifs.delete(p); });
    return p;
  }
  const hasard = (noms, o) => jouer(noms[Math.floor(Math.random() * noms.length)], o);
  function morceau(planche, o = {}) {
    const l = D.planches[planche];
    if (!l || !l.length) return jouer(planche, o);
    let i = Math.floor(Math.random() * l.length);
    if (l.length > 1 && i === morceau.dernier[planche]) i = (i + 1) % l.length;   // pas deux fois le même
    morceau.dernier[planche] = i;
    const [debut, duree] = l[i];
    return jouer(planche, { ...o, debut, duree });
  }
  morceau.dernier = {};
  function arreterTout() { for (const p of [...actifs]) p.arreter(0.1); }

  // ---------------- saturation de toute la bande son (Florent qui crie au téléphone, niveau 5) ----------------
  // s de 0 à 1 : le son direct baisse, une copie poussée dans un écrêteur (tanh) monte, et des craquements
  // (souffle et petits claquements) s'ajoutent. Chaîne créée au premier appel ; sans Web Audio : rien.
  let sat = null;
  function creerSaturation() {
    const sortie = ctx.createGain();
    maitre.disconnect();
    maitre.connect(sortie); sortie.connect(ctx.destination);
    const pousse = ctx.createGain(), ecreteur = ctx.createWaveShaper(), sale = ctx.createGain();
    const n = 2048, courbe = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; courbe[i] = Math.tanh(4 * x) * 0.8; }
    ecreteur.curve = courbe; ecreteur.oversample = "2x";
    sale.gain.value = 0; pousse.gain.value = 1;
    maitre.connect(pousse); pousse.connect(ecreteur); ecreteur.connect(sale); sale.connect(ctx.destination);
    // craquements : 2 s de souffle léger et de claquements au hasard, en boucle
    const duree = 2, sr = ctx.sampleRate, buf = ctx.createBuffer(1, duree * sr, sr), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.08;
    for (let k = 0; k < 90; k++) {
      const i0 = Math.floor(Math.random() * (d.length - 400)), a = 0.4 + Math.random() * 0.6, l = 40 + Math.random() * 300;
      for (let j = 0; j < l; j++) d[i0 + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / (l / 4));
    }
    const grain = ctx.createBufferSource(), craque = ctx.createGain();
    grain.buffer = buf; grain.loop = true; craque.gain.value = 0;
    grain.connect(craque); craque.connect(ctx.destination); grain.start();
    sat = { sortie, pousse, sale, craque, s: 0 };
  }
  function saturation(v) {
    if (!ctx || !maitre) return;
    const s = Math.max(0, Math.min(1, (v - 0.15) / 0.85));
    if (!sat) { if (s <= 0) return; creerSaturation(); }
    if (Math.abs(s - sat.s) < 0.01 && s > 0) return;
    sat.s = s;
    const t = ctx.currentTime, audible = reglages.musique || reglages.bruitages ? 1 : 0;
    sat.sortie.gain.setTargetAtTime(1 - 0.7 * s, t, 0.05);
    sat.pousse.gain.setTargetAtTime(1 + 10 * s, t, 0.05);
    sat.sale.gain.setTargetAtTime(0.75 * s, t, 0.05);
    sat.craque.gain.setTargetAtTime(audible * 0.5 * Math.pow(s, 1.4), t, 0.05);
  }

  // ---------------- bruits de pas ----------------
  // appelé à chaque dessin d'un personnage qui marche : un pas quand la colonne passe au pas A (1) ou B (2)
  function pas(obj, col, x, y, o = {}) {
    if (!obj) return;
    const avant = obj._colPas;
    obj._colPas = col;
    if (col === avant || (col !== 1 && col !== 2)) return;
    if (pause.active) return;
    // personnage joué plus fort que les autres (qui baissent en plus avec la distance)
    const v = (o.volume ?? (o.gros ? 0.9 : 0.22)) * (o.joueur ? 1 : 0.5);
    morceau(o.gros ? "gros_pas" : "pas", { volume: v, vitesse: (o.gros ? 0.9 : 0.92) + Math.random() * 0.16, x, y, proche: 1.5, portee: 7 });
  }
  function ecoute(x, y) { auditeur.x = x; auditeur.y = y; }

  // ---------------- musique ----------------
  const mus = { courant: null, sortants: [] };
  function creerPiste(nom) {
    const el = new Audio();
    el.preload = "auto";
    el.loop = true;
    el.src = DOSSIER + nom + ".mp3";
    const piste = { nom, el, gain: null, voulu: true, vol: 0 };
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(el);
        piste.gain = ctx.createGain();
        piste.gain.gain.value = 0;
        src.connect(piste.gain);
        piste.gain.connect(busMusique);
      } catch (e) { piste.gain = null; }
    }
    if (!piste.gain) el.volume = 0;
    return piste;
  }
  // volume d'une piste, en fondu (s)
  function volumePiste(piste, v, fondu) {
    piste.vol = v;
    const reel = reglages.musique ? v : 0;
    if (piste.gain) {
      const t = ctx.currentTime;
      piste.gain.gain.cancelScheduledValues(t);
      piste.gain.gain.setValueAtTime(piste.gain.gain.value, t);
      piste.gain.gain.linearRampToValueAtTime(reel * (pause.active ? 0.35 : 1), t + Math.max(0.01, fondu));
      return;
    }
    clearInterval(piste._fondu);
    const v0 = piste.el.volume, debut = performance.now();
    const cible = reel * (pause.active ? 0.35 : 1);
    piste._fondu = setInterval(() => {
      const u = Math.min(1, (performance.now() - debut) / (1000 * Math.max(0.01, fondu)));
      piste.el.volume = Math.max(0, Math.min(1, v0 + (cible - v0) * u));
      if (u >= 1) clearInterval(piste._fondu);
    }, 40);
  }
  function lirePosition() {
    try { return JSON.parse(sessionStorage.getItem(CLE_MUS) || "null"); } catch (e) { return null; }
  }
  function musique(nom, o = {}) {
    const fondu = o.fondu ?? 1.2, vol = (o.volume ?? 1) * VOL_MUSIQUE;
    if (mus.courant && mus.courant.nom === nom) { volumePiste(mus.courant, vol, fondu); return; }
    if (mus.courant) {
      const s = mus.courant;
      s.voulu = false;
      volumePiste(s, 0, fondu);
      setTimeout(() => { if (!s.voulu) s.el.pause(); }, fondu * 1000 + 100);
    }
    mus.courant = null;
    if (!nom) return;
    const p = creerPiste(nom);
    mus.courant = p;
    // reprise là où la page précédente s'était arrêtée (même musique, il y a moins de 30 s)
    const g = lirePosition();
    if (o.reprise !== false && g && g.nom === nom && Date.now() - g.quand < 30000) {
      p.el.addEventListener("loadedmetadata", () => { try { p.el.currentTime = (g.t || 0) % (p.el.duration || 1e9); } catch (e) { /* rien */ } }, { once: true });
    } else if (o.depuis) p.el.addEventListener("loadedmetadata", () => { p.el.currentTime = o.depuis; }, { once: true });
    const partir = () => {
      if (!p.voulu) return;
      p.el.play().then(() => volumePiste(p, vol, o.fondu ?? 1.2)).catch(() => {});
    };
    volumePiste(p, vol, 0.01);
    partir();
  }
  const musiqueCourante = () => (mus.courant ? mus.courant.nom : null);
  addEventListener("pagehide", () => {
    const p = mus.courant;
    try {
      if (p) sessionStorage.setItem(CLE_MUS, JSON.stringify({ nom: p.nom, t: p.el.currentTime, quand: Date.now() }));
      else sessionStorage.removeItem(CLE_MUS);
    } catch (e) { /* rien */ }
  });

  // ---------------- pause du jeu (menu pause) ----------------
  // la musique baisse, les boucles (étoile…) se taisent ; les bruitages courts finissent
  const pause = { active: false };
  function enPause(oui) {
    pause.active = !!oui;
    if (mus.courant) volumePiste(mus.courant, mus.courant.vol, 0.3);
    for (const p of actifs) if (p.boucle) {
      if (p._g) p._g.gain.setTargetAtTime(oui ? 0 : p._vol, ctx.currentTime, 0.05);
      else if (p._el) (oui ? p._el.pause() : p._el.play().catch(() => {}));
    }
  }

  function regler(cle, oui) {
    reglages[cle] = !!oui;
    garderReglages();
    if (cle === "bruitages") {
      if (busBruit) busBruit.gain.setTargetAtTime(oui ? 1 : 0, ctx.currentTime, 0.03);
      if (!oui) arreterTout();
    }
    if (cle === "musique" && mus.courant) volumePiste(mus.courant, mus.courant.vol, 0.3);
  }

  // ---------------- clic des boutons de menu ----------------
  // boutons d'interface (menus, dialogues, écran de fin) ; pas les commandes du jeu (pouvoir, boutons d'action)
  const SANS_CLIC = "#pouvoir, .tactile, .action, [data-sans-clic]";
  addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest("button, .bouton-menu");
    if (!b || b.disabled || b.matches(SANS_CLIC)) return;
    jouer("clic", { volume: 0.8 });
  }, true);

  precharger(["clic", "pas"]);

  // le navigateur laisse-t-il jouer du son sans geste ? (vrai en arrivant d'une autre page du jeu par un clic,
  // faux à la toute première ouverture). Répond en 0,3 s au plus.
  async function autorise() {
    if (ctx) {
      if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 300))]);
      if (ctx.state === "running") { debloquer(); return true; }
      return false;
    }
    if (navigator.getAutoplayPolicy) return navigator.getAutoplayPolicy("mediaelement") === "allowed";
    try {
      const a = new Audio(DOSSIER + "clic.mp3");
      a.volume = 0;
      await Promise.race([a.play(), new Promise((ok, ko) => setTimeout(() => ko(new Error("délai")), 300))]);
      a.pause();
      return true;
    } catch (e) { return false; }
  }

  window.SONS = {
    jouer, hasard, morceau, musique, musiqueCourante, pas, ecoute, precharger, arreterTout, saturation, autorise,
    pause: enPause, regler,
    get reglages() { return { ...reglages }; },
    get debloque() { return debloque; },
    duree: (nom) => D.durees[nom] || 0,
    clic: () => jouer("clic", { volume: 0.8 }),
  };
})();
