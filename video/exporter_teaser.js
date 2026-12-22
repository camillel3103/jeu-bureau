/* Export vidéo du teaser (jeu/teaser.html) : MP4 H.264 + AAC, portrait, prêt pour WhatsApp.
 *
 * Usage : node video/exporter_teaser.js <sortie.mp4> [--z 2] [--ips 30] [--crf 24]
 *   --z    agrandissement de la vue 360 x 640 (2 : 720 x 1280, 3 : 1080 x 1920)
 *   --ips  images par seconde ; --crf qualité x264 (plus grand = plus léger)
 *
 * Étapes : petit serveur HTTP sur la racine du dépôt -> Chromium (Playwright) ouvre teaser.html?capture=1&z=N ->
 * chaque image est rendue par window.TEASER.dessiner(t) puis copiée du canevas (PNG) dans le flux d'entrée de ffmpeg ;
 * la bande son est mixée par ffmpeg à partir de window.TEASER.sons (mêmes instants, volumes, vitesses et fondus que la
 * page), le tout remonté de 6 dB pour un téléphone. Nécessite Node, Playwright (Chromium) et ffmpeg.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { chromium } = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const opt = (nom, def) => { const i = args.indexOf("--" + nom); return i >= 0 ? Number(args[i + 1]) : def; };
const SORTIE = path.resolve(args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--"))) || "teaser.mp4");
const Z = opt("z", 2), IPS = opt("ips", 30), CRF = opt("crf", 24);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".mp3": "audio/mpeg",
                ".otf": "font/otf", ".ttf": "font/ttf", ".json": "application/json", ".css": "text/css" };

function serveur() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      const p = path.join(RACINE, decodeURIComponent(new URL(req.url, "http://x").pathname));
      if (!p.startsWith(RACINE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
      fs.createReadStream(p).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => ok(s));
  });
}

function executer(cmd, params, entree) {
  return new Promise((ok, ko) => {
    const p = spawn(cmd, params, { stdio: [entree ? "pipe" : "ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => { err += d; if (err.length > 20000) err = err.slice(-10000); });
    p.on("close", (c) => (c === 0 ? ok() : ko(new Error(cmd + " : " + err.slice(-2000)))));
    if (entree) entree(p.stdin);
  });
}

/** Bande son : un filtre ffmpeg par son (coupe, vitesse, volume, fondus, décalage), puis somme. */
async function bandeSon(sons, duree, wav) {
  const entrees = [], filtres = [];
  sons.forEach((c, i) => {
    entrees.push("-i", path.join(RACINE, "jeu", "sons", c.nom + ".mp3"));
    const v = c.vitesse || 1;
    const fin = Math.min(c.fin ?? Infinity, duree);
    let f = `[${i}:a]aformat=sample_rates=44100:channel_layouts=stereo`;
    if (v !== 1) f += `,asetrate=${Math.round(44100 * v)},aresample=44100`;
    const lg = Math.min(c.duree ?? Infinity, fin - c.t);
    if (isFinite(lg)) f += `,atrim=0:${lg.toFixed(3)}`;
    f += `,volume=${c.volume ?? 1}`;
    if (c.entree) f += `,afade=t=in:st=0:d=${c.entree}`;
    if (c.sortie && isFinite(lg)) f += `,afade=t=out:st=${(lg - c.sortie).toFixed(3)}:d=${c.sortie}`;
    const ms = Math.round(c.t * 1000);
    f += `,adelay=${ms}|${ms}[s${i}]`;
    filtres.push(f);
  });
  filtres.push(sons.map((_, i) => `[s${i}]`).join("") +
    `amix=inputs=${sons.length}:normalize=0:dropout_transition=0,atrim=0:${duree},volume=2,alimiter=limit=0.95[sortie]`);
  await executer("ffmpeg", ["-hide_banner", "-nostdin", "-y", ...entrees, "-filter_complex", filtres.join(";"),
                             "-map", "[sortie]", "-c:a", "pcm_s16le", wav]);
}

(async () => {
  const s = await serveur();
  const port = s.address().port;
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  await page.goto(`http://127.0.0.1:${port}/jeu/teaser.html?capture=1&z=${Z}`);
  await page.waitForFunction(() => window.TEASER);
  await page.evaluate(() => window.TEASER.pret);
  const { duree, sons, l, h } = await page.evaluate(() => ({
    duree: window.TEASER.duree, sons: window.TEASER.sons,
    l: document.getElementById("ecran").width, h: document.getElementById("ecran").height }));
  const n = Math.round(duree * IPS);
  console.log(`teaser ${duree} s, ${n} images ${l} x ${h}, ${sons.length} sons`);

  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "teaser-"));
  const wav = path.join(tmp, "son.wav"), muet = path.join(tmp, "image.mp4");
  await bandeSon(sons, duree, wav);

  // images -> ffmpeg (PNG sans perte jusqu'à l'encodeur)
  await executer("ffmpeg", ["-hide_banner", "-nostdin", "-y", "-f", "image2pipe", "-framerate", String(IPS), "-c:v", "png",
                             "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", String(CRF), "-tune", "animation",
                             "-pix_fmt", "yuv420p", muet], async (stdin) => {
    for (let i = 0; i < n; i++) {
      const b64 = await page.evaluate((t) => {
        window.TEASER.dessiner(t);
        return document.getElementById("ecran").toDataURL("image/png").split(",")[1];
      }, i / IPS);
      if (!stdin.write(Buffer.from(b64, "base64"))) await new Promise((r) => stdin.once("drain", r));
      if (i % 300 === 0) console.log(`  image ${i} / ${n}`);
    }
    stdin.end();
  });
  await navigateur.close();
  s.close();

  await executer("ffmpeg", ["-hide_banner", "-nostdin", "-y", "-i", muet, "-i", wav, "-map", "0:v", "-map", "1:a",
                             "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-shortest", SORTIE]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${SORTIE} : ${(fs.statSync(SORTIE).size / 1e6).toFixed(1)} Mo`);
})().catch((e) => { console.error(e); process.exit(1); });
