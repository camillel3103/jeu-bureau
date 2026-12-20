/* Partie : bouton pause, écran de fin de niveau (code de sauvegarde, Copier, Niveau suivant) et enchaînement des pages.
 * Module partagé, chargé après sauvegarde.js et avant le script du niveau. Le niveau est lu sur <body data-niveau="N">
 * (0 = introduction, 1 à 11 = niveaux, 12 = scène finale).
 *
 * Côté niveau :
 *   - la boucle multiplie son pas de temps par PARTIE.pas() (0 en pause) : tout ce qui suit le temps du jeu s'arrête ;
 *   - scores de départ : PARTIE.depart.ca / .amb (?code= de la page précédente, sinon ?ca=&amb=, sinon 10) ;
 *   - à l'affichage de l'écran de fin : PARTIE.fin(ca, amb) écrit le code du niveau suivant et le garde dans le
 *     navigateur (bouton « Continuer » de l'accueil).
 * Pause : bouton ❚❚ en haut à gauche, Échap ou P ; pendant la pause, les touches et les touchers n'atteignent pas le jeu
 * (les relâchements passent, pour qu'aucune touche ne reste enfoncée).
 */
(() => {
  "use strict";
  const S = window.SAUVEGARDE;
  const params = new URLSearchParams(location.search);
  const NIVEAU = Number(document.body.dataset.niveau || 0);
  const CLE = "ecb-une-journee-ordinaire.code";
  const depart = S.depart(params);

  const jeu = document.getElementById("jeu") || document.body;
  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };

  // ---------------- mémoire du navigateur (peut manquer : navigation privée, page intégrée) ----------------
  function garder(code) { try { localStorage.setItem(CLE, code); } catch (e) { /* rien */ } }
  function lireGarde() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }

  // ---------------- copier dans le presse-papiers ----------------
  async function copier(texte, bouton) {
    let ok = false;
    try { await navigator.clipboard.writeText(texte); ok = true; } catch (e) {
      const t = document.createElement("textarea");
      t.value = texte; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      t.remove();
    }
    if (!bouton) return;
    const avant = bouton.dataset.texte || bouton.textContent;
    bouton.dataset.texte = avant;
    bouton.textContent = ok ? "Copié ✓" : "Sélectionne le code";
    clearTimeout(bouton._m);
    bouton._m = setTimeout(() => { bouton.textContent = avant; }, 1600);
  }

  // ---------------- navigation ----------------
  function aller(url) {
    const v = params.get("vite");
    if (v && !/vite=/.test(url)) url += (url.includes("?") ? "&" : "?") + "vite=" + encodeURIComponent(v);
    location.href = url;
  }
  const codeDepart = () => S.coder(Math.max(1, NIVEAU), depart.ca, depart.amb);
  function recommencer() {
    if (NIVEAU === 0) aller("intro.html");
    else aller(S.lien(NIVEAU, depart.ca, depart.amb));
  }
  const accueil = () => aller("index.html");

  // ---------------- pause ----------------
  let enPause = false, termine = false;
  const bouton = el('<button id="bouton-pause" aria-label="Pause (Échap)" title="Pause (Échap)"><span></span><span></span></button>');
  const menu = el(`<div id="menu-pause" hidden><div class="cadre">
      <p class="titre">Pause</p>
      <button data-a="reprendre" class="principal">Reprendre ▶</button>
      <button data-a="recommencer">${NIVEAU === 0 ? "Revoir l'introduction ↺" : NIVEAU === 12 ? "Revoir la scène ↺" : "Recommencer ↺"}</button>
      <button data-a="accueil">Écran d'accueil</button>
      <div class="reglages-son">
        <button data-a="musique" class="petit"></button>
        <button data-a="bruitages" class="petit"></button>
      </div>
      ${NIVEAU >= 1 ? `<div class="code-pause"><span>Code de ce niveau</span><b class="code"></b><button data-a="copier" class="petit">Copier</button></div>` : ""}
    </div></div>`);
  jeu.appendChild(bouton);
  jeu.appendChild(menu);
  const codePause = menu.querySelector(".code");
  if (codePause) codePause.textContent = codeDepart();
  // réglages du son (sons.js) : musique et bruitages, gardés dans le navigateur
  function majSon() {
    const r = window.SONS ? window.SONS.reglages : { musique: true, bruitages: true };
    menu.querySelector('[data-a="musique"]').textContent = `Musique : ${r.musique ? "oui" : "non"}`;
    menu.querySelector('[data-a="bruitages"]').textContent = `Bruitages : ${r.bruitages ? "oui" : "non"}`;
  }
  majSon();

  function pause(oui) {
    if (termine && oui) return;
    enPause = oui;
    menu.hidden = !oui;
    document.body.classList.toggle("en-pause", oui);
    if (window.SONS) window.SONS.pause(oui);
    if (oui) menu.querySelector(".principal").focus({ preventScroll: true });
  }
  bouton.addEventListener("pointerdown", (e) => e.stopPropagation());
  bouton.addEventListener("click", (e) => { e.stopPropagation(); pause(!enPause); });
  for (const t of ["pointerdown", "pointerup", "click", "mousedown", "touchstart"]) {
    menu.addEventListener(t, (e) => e.stopPropagation());
  }
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const a = b.dataset.a;
    if (a === "reprendre") pause(false);
    else if (a === "recommencer") recommencer();
    else if (a === "accueil") accueil();
    else if (a === "copier") copier(codePause.textContent, b);
    else if ((a === "musique" || a === "bruitages") && window.SONS) { window.SONS.regler(a, !window.SONS.reglages[a]); majSon(); }
  });
  // en pause, le jeu ne reçoit ni touches ni touchers (les relâchements passent)
  addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat && !termine) {
      e.stopImmediatePropagation(); e.preventDefault();
      pause(!enPause);
      return;
    }
    if (enPause) {
      if (e.code === "Enter" || e.code === "Space" || e.code === "Tab" || e.code.startsWith("Arrow")) {
        // navigation au clavier dans le menu
        if (e.code === "ArrowDown" || e.code === "ArrowUp") {
          const bs = [...menu.querySelectorAll("button")];
          const i = bs.indexOf(document.activeElement);
          bs[(i + (e.code === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus();
          e.preventDefault();
        }
        e.stopImmediatePropagation();
        return;
      }
      e.stopImmediatePropagation(); e.preventDefault();
    }
  }, true);
  for (const t of ["pointerdown", "pointermove", "mousedown", "touchstart", "click", "wheel"]) {
    addEventListener(t, (e) => {
      if (enPause && !menu.contains(e.target)) { e.stopImmediatePropagation(); if (t !== "pointermove" && e.cancelable) e.preventDefault(); }
    }, { capture: true, passive: false });
  }
  // onglet caché : pause automatique pendant une partie
  document.addEventListener("visibilitychange", () => { if (document.hidden && !termine && NIVEAU >= 1 && NIVEAU <= 11) pause(true); });

  // ---------------- fin de niveau ----------------
  function fin(ca, amb) {
    if (termine) return;
    termine = true;
    pause(false);
    bouton.hidden = true;
    const suivant = NIVEAU + 1;
    const code = S.coder(suivant, ca, amb);
    garder(code);
    const panneau = document.getElementById("fin-niveau");
    if (!panneau) return code;
    const rejouer = document.getElementById("rejouer");
    const bloc = el(`<div class="code-sauvegarde">
        <span>Code de sauvegarde</span>
        <b class="code" tabindex="0"></b>
        <button class="petit copier">Copier</button>
      </div>`);
    bloc.querySelector(".code").textContent = code;
    bloc.querySelector(".copier").addEventListener("click", (e) => copier(code, e.currentTarget));
    const btSuivant = el(`<button id="suivant">${suivant >= S.DERNIER ? "Scène finale ▶" : `Niveau ${suivant} ▶`}</button>`);
    btSuivant.addEventListener("click", () => aller(S.lien(suivant, ca, amb)));
    if (rejouer) {
      panneau.insertBefore(bloc, rejouer);
      panneau.insertBefore(btSuivant, rejouer);
    } else {
      panneau.appendChild(bloc);
      panneau.appendChild(btSuivant);
    }
    setTimeout(() => btSuivant.focus({ preventScroll: true }), 50);
    return code;
  }
  // « Rejouer » : recommence le niveau avec ses scores de départ (le code d'origine)
  addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest("#rejouer")) { e.stopImmediatePropagation(); recommencer(); }
  }, true);

  // ---------------- carte d'explication d'un mini-jeu (titre, texte, « Compris ▶ ») ----------------
  // le jeu attend la promesse ; touchers arrêtés, Entrée ou Espace ferment la carte
  function explication(titre, texte) {
    return new Promise((ok) => {
      const c = el(`<div id="explication"><div class="cadre"><p class="titre"></p><p class="texte"></p>
          <button class="principal">Compris ▶</button></div></div>`);
      c.querySelector(".titre").textContent = titre;
      c.querySelector(".texte").innerHTML = texte;
      for (const t of ["pointerdown", "pointerup", "mousedown", "touchstart"]) c.addEventListener(t, (e) => e.stopPropagation());
      jeu.appendChild(c);
      const b = c.querySelector("button");
      setTimeout(() => b.focus({ preventScroll: true }), 50);
      const fermer = () => { c.remove(); removeEventListener("keydown", clavier, true); ok(); };
      const clavier = (e) => {
        if (enPause) return;
        if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); e.stopImmediatePropagation(); if (window.SONS) SONS.clic(); fermer(); }
      };
      b.addEventListener("click", (e) => { e.stopPropagation(); fermer(); });
      addEventListener("keydown", clavier, true);
    });
  }

  window.PARTIE = {
    explication,
    NIVEAU, depart, fin, aller, recommencer, accueil, copier, garder, lireGarde,
    pas: () => (enPause ? 0 : 1),
    get enPause() { return enPause; },
    pause,
    cacherPause(oui) { bouton.hidden = !!oui; },
  };
})();
