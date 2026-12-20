/* Codes de sauvegarde (module partagé par l'accueil, les niveaux et la scène finale).
 *
 * Un code ne garde que le niveau de départ et les deux scores (décision de Camille du 2026-12-20) :
 *   - niveau de départ : 2 à 11 (niveauN.html), 12 = scène finale (fin.html) ; 4 bits ;
 *   - chiffre d'affaires et ambiance : entiers signés, bornés à ± 1023 ; 11 bits chacun ;
 *   - contrôle : 14 bits (un code tapé au hasard a 1 chance sur 16 384 de passer).
 * Les 26 bits de données sont brouillés par le contrôle (deux scores voisins donnent des codes sans rapport).
 * 40 bits = 8 caractères en base 32 sans caractères ambigus (ni 0/O ni 1/I), affichés « K7P2-QM4X ».
 *
 * Usage :
 *   SAUVEGARDE.coder(niveau, ca, amb)          -> "K7P2-QM4X"
 *   SAUVEGARDE.lire(code)                       -> { niveau, ca, amb } ou null
 *   SAUVEGARDE.page(niveau)                     -> "niveau3.html" / "fin.html"
 *   SAUVEGARDE.depart(params, defCa, defAmb)    -> { ca, amb } : ?code= d'abord, sinon ?ca=&amb=, sinon défaut
 *   SAUVEGARDE.lien(niveau, ca, amb)            -> "niveau3.html?code=K7P2QM4X"
 */
(() => {
  const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const BORNE = 1023;
  const DERNIER = 12;                       // 12 = scène finale

  // petit mélange d'entiers 32 bits (déterministe, sans dépendance)
  function melange(n) {
    n = (n ^ 0x5bd1e995) >>> 0;
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) >>> 0;
    n = Math.imul(n ^ (n >>> 12), 0x297a2d39) >>> 0;
    return (n ^ (n >>> 15)) >>> 0;
  }
  const controle = (donnees) => melange(donnees + 0x45434221) & 0x3fff;      // 14 bits
  const masque = (ctl) => melange(ctl * 7919 + 0x6a6f7572) & 0x3ffffff;       // 26 bits

  const borner = (v) => Math.max(-BORNE, Math.min(BORNE, Math.round(Number(v) || 0)));

  function coder(niveau, ca, amb) {
    const n = Math.max(1, Math.min(DERNIER, niveau | 0));
    const donnees = ((n << 22) | ((borner(ca) + 1024) << 11) | (borner(amb) + 1024)) >>> 0;
    const ctl = controle(donnees);
    const brouille = (donnees ^ masque(ctl)) >>> 0;
    let v = ctl * 2 ** 26 + brouille;                        // 40 bits : au-delà des opérateurs binaires
    let s = "";
    for (let i = 0; i < 8; i++) { s = ALPHABET[v % 32] + s; v = Math.floor(v / 32); }
    return s.slice(0, 4) + "-" + s.slice(4);
  }

  function nettoyer(code) {
    return String(code || "").toUpperCase().replace(/[\s\-_.]/g, "");
  }

  function lire(code) {
    const s = nettoyer(code);
    if (s.length !== 8) return null;
    let v = 0;
    for (const ch of s) {
      const i = ALPHABET.indexOf(ch);
      if (i < 0) return null;
      v = v * 32 + i;
    }
    const ctl = Math.floor(v / 2 ** 26), brouille = v % 2 ** 26;
    const donnees = (brouille ^ masque(ctl)) >>> 0;
    if (controle(donnees) !== ctl) return null;
    const niveau = donnees >>> 22;
    if (niveau < 1 || niveau > DERNIER) return null;
    return { niveau, ca: ((donnees >>> 11) & 0x7ff) - 1024, amb: (donnees & 0x7ff) - 1024 };
  }

  const page = (niveau) => (niveau >= DERNIER ? "fin.html" : `niveau${niveau}.html`);

  function depart(params, defCa = 10, defAmb = 10) {
    const s = lire(params.get("code"));
    if (s) return { ca: s.ca, amb: s.amb };
    const entier = (v, d) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Math.round(Number(v)) : d);
    return { ca: entier(params.get("ca"), defCa), amb: entier(params.get("amb"), defAmb) };
  }

  const lien = (niveau, ca, amb) => `${page(niveau)}?code=${nettoyer(coder(niveau, ca, amb))}`;

  window.SAUVEGARDE = { coder, lire, page, depart, lien, nettoyer, DERNIER };
})();
