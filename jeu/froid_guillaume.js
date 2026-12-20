/*
 * Bureau de Guillaume (étage 9.2) : froid, comme aux niveaux 1, 2, 5 et 10. Module partagé par les niveaux
 * qui n'avaient pas encore l'effet (4, 6, 7, 9) : flocons en suspension dans le bureau en permanence ;
 * quand le joueur y entre, bulle « Brrr… », il grelotte, et le reste de la carte blanchit en fondu
 * (masque blanc autour du bureau).
 *
 * Utilisation :
 *   const froid = FroidGuillaume.creer();
 *   froid.maj(dt, dedans)            // dedans : pieds du joueur dans le bureau (froid.dans(x, y)) et à l'étage
 *                                    // renvoie true à l'entrée (pour lancer la bulle « Brrr… »)
 *   froid.dessiner(ctx, x, y, w, h)  // après les personnages, sur la carte de l'étage ; x, y, w, h = vue visible
 *   froid.grelotte                   // true tant que le joueur est dans le bureau
 */
window.FroidGuillaume = (() => {
  const CADRE = { x0: 42, y0: 411, x1: 246, y1: 636 };   // non blanchi (murs compris)
  const ZONE = { x0: 56, y0: 462, x1: 236, y1: 630 };    // pieds dans le bureau 02 (9.2)

  function sprite(lignes, couleurs) {
    const c = document.createElement("canvas");
    c.width = lignes[0].length; c.height = lignes.length;
    const g = c.getContext("2d");
    lignes.forEach((l, y) => [...l].forEach((ch, x) => {
      if (couleurs[ch]) { g.fillStyle = couleurs[ch]; g.fillRect(x, y, 1, 1); }
    }));
    return c;
  }
  let FLOCONS = null;
  function images() {
    if (!FLOCONS) FLOCONS = [
      sprite([".w.", "wWw", ".w."], { w: "rgba(255,255,255,.75)", W: "#ffffff" }),
      sprite(["W"], { W: "#ffffff" }),
      sprite(["w.w", ".W.", "w.w"], { w: "rgba(230,244,255,.8)", W: "#ffffff" }),
    ];
    return FLOCONS;
  }

  function creer() {
    const z = CADRE;
    const flocons = [];
    for (let i = 0; i < 46; i++)
      flocons.push({ x: z.x0 + 14 + Math.random() * (z.x1 - z.x0 - 20), y: z.y0 + 40 + Math.random() * (z.y1 - z.y0 - 40),
        vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 7, w: 0.6 + Math.random() * 1.2, t: Math.random() * 9,
        s: Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 0 : 2 });
    const f = {
      froid: 0, grelotte: false, dedans: false,
      dans: (x, y) => x >= ZONE.x0 && x <= ZONE.x1 && y >= ZONE.y0 && y <= ZONE.y1,
      maj(dt, dedans) {
        const entree = dedans && !f.dedans;
        f.dedans = dedans;
        f.grelotte = dedans;
        f.froid = dedans ? Math.min(1, f.froid + dt / 1.6) : Math.max(0, f.froid - dt / 0.8);
        for (const p of flocons) {
          p.t += dt;
          p.x += (p.vx + Math.sin(p.t * p.w) * 6) * dt;
          p.y += p.vy * dt;
          if (p.y > z.y1) { p.y = z.y0 + 40; p.x = z.x0 + Math.random() * (z.x1 - z.x0); }
          if (p.x < z.x0 + 14) p.x = z.x1 - 6; else if (p.x > z.x1 - 6) p.x = z.x0 + 14;
        }
        return entree;
      },
      dessiner(ctx, x, y, w, h) {
        const im = images();
        for (const p of flocons) ctx.drawImage(im[p.s], Math.round(p.x), Math.round(p.y));
        if (f.froid <= 0) return;
        ctx.fillStyle = `rgba(250,252,255,${0.94 * f.froid})`;
        ctx.beginPath();
        ctx.rect(x - 4, y - 4, w + 8, h + 8);
        ctx.rect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0);
        ctx.fill("evenodd");
      },
    };
    return f;
  }
  return { creer, CADRE, ZONE };
})();
