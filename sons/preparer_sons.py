"""Préparation des sons du jeu : fichiers fournis par Camille -> jeu/sons/*.mp3 + jeu/donnees/sons.js.

Usage : python3 sons/preparer_sons.py <dossier des sons fournis> [<autre dossier>...]

Les fichiers d'origine ne sont jamais versionnés (comme les images de référence) : seuls les mp3 produits le sont.
Pour chaque son : silence de tête et de queue retiré (seuil -50 dB), découpe éventuelle, fondu de sortie,
niveau ramené à une valeur commune (bruitages : RMS -18 dB, crête -1 dB ; musiques : loudnorm -18 LUFS),
puis encodage mp3 (bruitages mono 96 kb/s, musiques stéréo 128 kb/s).
« fight hurts » est découpé sur ses silences en une seule planche sonore (aie.mp3) dont les morceaux sont
listés dans jeu/donnees/sons.js (début, durée) et tirés au hasard par le jeu.
Nécessite ffmpeg et ffprobe.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "jeu", "sons")
DONNEES = os.path.join(RACINE, "jeu", "donnees", "sons.js")

# nom produit : (fichier fourni sans extension, options)
#   debut, fin : découpe (s, après retrait du silence de tête) ; fondu : fondu de sortie (s) ;
#   gain : correction (dB) après normalisation ; tete=False : garder le silence de tête
BRUITAGES = {
    "pet1": ("pet 1", {}), "pet2": ("pet 2", {}), "pet3": ("pet 3", {}), "pet4": ("pet 4", {}),
    "headshot": ("headshot", {}),
    "clic": ("click-sound", {"fin": 0.3, "gain": -4}),
    "chasse_eau": ("toilet_flush", {"fondu": 0.6, "gain": -2}),
    "ding": ("Ding", {}),
    "faux": ("wrong", {}),
    "chien_pleure": ("dog-whine", {"gain": -3}),
    "chien_ouaf": ("dog-woof-woof", {}),
    "chien_grogne": ("dog-growl", {}),
    "chien_aboie": ("dog-barking-extremely-loud", {"fin": 4.0, "fondu": 0.25}),
    "etoile": ("super mario étoile", {"musique": True}),
    "photo": ("photo-click-click", {"fin": 0.42}),
    "jambe1": ("jambe bionique 1", {"gain": -3}),
    "jambe2": ("jambe bionique 2", {"gain": -3}),
    "erreur_windows": ("erreur windows", {}),
    "bsod": ("BSOD", {}),
    "alerte": ("alerte", {"gain": -3}),
    "windows95": ("microsoft-windows-95-startup-sound", {}),
    "laser": ("laser", {"gain": -3}),
    "nokia": ("nokia-ringtone", {"fin": 3.0, "fondu": 0.05}),
    "sonnerie": ("old-phone-ring", {"gain": -3}),
    "klaxon": ("old-car-horn", {"gain": -2}),
    "dixie": ("dixie-horn", {"gain": -2}),
    "depart_course": ("mariostart", {}),
    "fin_course": ("mario kart fin course", {}),
    "lancer": ("cartoon-throw", {}),
    "derapage": ("car-crash-1", {"fondu": 0.5}),
    "glissade": ("goofy-slip", {}),
    "chute": ("cartoon-slip-crash", {}),
    "cabosse": ("cabosse voiture", {"fondu": 0.4}),
    "fouet": ("fouet", {}),
    "peur1": ("peur 1", {}), "peur2": ("peur 2", {}), "peur3": ("peur 3", {}),
    "adelson_grogne": ("adelson grogne", {}),
    "adelson_transforme": ("adelson se transforme", {}),
    "adelson_retrecit": ("adelson rétrécit", {}),
    "tremblement": ("batiment tremble", {"fondu": 0.6}),
    "coup": ("punch", {"fin": 0.6}),
    "hadouken": ("haduken-street-fighter", {}),
    "finish_him": ("finish-him", {}),
    "cri_arnaud": ("aaaaah arnaud", {}),
    "boss_mort": ("boss final mort", {}),
}
MUSIQUES = {
    "theme_jeu": "thème du jeu",
    "theme_accueil": "theme ecran accueil",
    "theme_final": "theme final",
    "theme_adelson": "thème adelson grand",
    "theme_combat": "theme fight arnaud et marc",
    "theme_coeur": "theme chrystelle et marc",
    "theme_minijeu": "theme mini jeu",
    "theme_souvenirs": "theme florent et sebastien",
    "theme_agents": ("theme michel jean michel", 145),    # 2 min 25 du début seulement (niveau 8)
    "theme_route": "ammitmusics the path free game music 551202",     # course de 2CV (niveau 7)
}
PLANCHE_AIE = "fight hurts"


def cle(nom):
    """Nom comparable : sans accent, sans casse, « #U00e8 » (zip) ramené au caractère, tirets et soulignés = espaces."""
    nom = re.sub(r"#U([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), nom)
    nom = unicodedata.normalize("NFD", nom)
    nom = "".join(c for c in nom if unicodedata.category(c) != "Mn").lower()
    nom = re.sub(r"^[0-9a-f]{8}-", "", nom)            # préfixe ajouté au téléversement
    return re.sub(r"[\s_\-]+", " ", nom).strip()


def trouver(dossiers):
    table = {}
    for d in dossiers:
        for f in os.listdir(d):
            if f.lower().endswith((".mp3", ".wav", ".ogg", ".m4a")):
                table[cle(os.path.splitext(f)[0])] = os.path.join(d, f)
    return table


def ff(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-2000:])
    return r.stderr


def duree(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def niveaux(f):
    """(RMS moyen, crête) en dB."""
    e = ff("-i", f, "-af", "volumedetect", "-f", "null", "-")
    moy = float(re.search(r"mean_volume: (-?[\d.]+) dB", e).group(1))
    crete = float(re.search(r"max_volume: (-?[\d.]+) dB", e).group(1))
    return moy, crete


def bruitage(src, dst, o, tmp):
    filtres = []
    if o.get("tete", True):
        filtres.append("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.01")
    if "debut" in o or "fin" in o:
        filtres.append(f"atrim=start={o.get('debut', 0)}" + (f":end={o['fin']}" if "fin" in o else ""))
        filtres.append("asetpts=PTS-STARTPTS")
    # silence de queue : on retourne, on retire le silence de tête, on retourne
    filtres += ["areverse", "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02", "areverse"]
    mono = not o.get("musique")
    brut = os.path.join(tmp, "brut.wav")
    ff("-i", src, "-af", ",".join(filtres), "-ac", "1" if mono else "2", "-ar", "44100", brut)
    d = duree(brut)
    post = []
    if o.get("fondu"):
        post.append(f"afade=t=out:st={max(0, d - o['fondu']):.3f}:d={o['fondu']}")
    moy, crete = niveaux(brut)
    gain = min(-18 - moy, -1 - crete) + o.get("gain", 0)
    post.append(f"volume={gain:.2f}dB")
    ff("-i", brut, "-af", ",".join(post), "-c:a", "libmp3lame", "-b:a", "128k" if not mono else "96k", dst)
    return duree(dst)


def musique(src, dst, fin=None):
    coupe = f"atrim=end={fin},afade=t=out:st={fin - 2.5}:d=2.5," if fin else ""
    ff("-i", src, "-af", coupe + "loudnorm=I=-18:TP=-1.5:LRA=11", "-ac", "2", "-ar", "44100",
       "-c:a", "libmp3lame", "-b:a", "128k", dst)
    return duree(dst)


def planche_aie(src, dst, tmp):
    """Découpe sur les silences, garde les cris de 0,15 à 1,2 s, les remet bout à bout séparés de 0,25 s de silence."""
    e = ff("-i", src, "-af", "silencedetect=noise=-40dB:d=0.25", "-f", "null", "-")
    debuts = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", e)]
    fins = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", e)]
    total = duree(src)
    morceaux = []
    for a in debuts:
        b = min([f for f in fins if f > a] or [total])
        if 0.15 <= b - a <= 1.2:
            morceaux.append((max(0, a - 0.02), b + 0.03))
    parts, liste, t = [], [], 0.0
    for i, (a, b) in enumerate(morceaux):
        p = os.path.join(tmp, f"aie{i:02d}.wav")
        ff("-i", src, "-af", f"atrim=start={a}:end={b},asetpts=PTS-STARTPTS,afade=t=out:st={b - a - 0.03:.3f}:d=0.03",
           "-ac", "1", "-ar", "44100", p)
        d = duree(p)
        liste.append([round(t, 3), round(d, 3)])
        parts.append(p)
        t += d + 0.25
    silence = os.path.join(tmp, "silence.wav")
    ff("-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.25", silence)
    concat = os.path.join(tmp, "liste.txt")
    with open(concat, "w") as fl:
        for p in parts:
            fl.write(f"file '{p}'\nfile '{silence}'\n")
    brut = os.path.join(tmp, "aie.wav")
    ff("-f", "concat", "-safe", "0", "-i", concat, "-c", "copy", brut)
    moy, crete = niveaux(brut)
    ff("-i", brut, "-af", f"volume={min(-16 - moy, -1 - crete):.2f}dB", "-c:a", "libmp3lame", "-b:a", "96k", dst)
    return liste


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    table = trouver(sys.argv[1:])
    os.makedirs(SORTIE, exist_ok=True)
    durees, manquants = {}, []
    with tempfile.TemporaryDirectory() as tmp:
        for nom, (src, o) in BRUITAGES.items():
            f = table.get(cle(src))
            if not f:
                manquants.append(src)
                continue
            durees[nom] = round(bruitage(f, os.path.join(SORTIE, nom + ".mp3"), o, tmp), 3)
            print(f"{nom:20s} {durees[nom]:6.2f} s")
        for nom, src in MUSIQUES.items():
            src, fin = src if isinstance(src, tuple) else (src, None)
            f = table.get(cle(src))
            if not f:
                manquants.append(src)
                continue
            durees[nom] = round(musique(f, os.path.join(SORTIE, nom + ".mp3"), fin), 3)
            print(f"{nom:20s} {durees[nom]:6.2f} s")
        aie = []
        f = table.get(cle(PLANCHE_AIE))
        if f:
            aie = planche_aie(f, os.path.join(SORTIE, "aie.mp3"), tmp)
            print(f"aie                  {len(aie)} cris")
        else:
            manquants.append(PLANCHE_AIE)
    if manquants:
        print("Manquants :", ", ".join(manquants))
    # les sons générés (generer_sons.py) gardent leur durée s'ils existent déjà
    ancien = {}
    if os.path.exists(DONNEES):
        m = re.search(r"window\.SONS_DONNEES = (\{.*\});", open(DONNEES, encoding="utf-8").read(), re.S)
        if m:
            ancien = json.loads(m.group(1))
    d = ancien.get("durees", {})
    d.update(durees)
    donnees = {"durees": dict(sorted(d.items())), "planches": {**ancien.get("planches", {})}}
    if aie:
        donnees["planches"]["aie"] = aie
    ecrire(donnees)


def ecrire(donnees):
    with open(DONNEES, "w", encoding="utf-8") as fl:
        fl.write("// Généré par sons/preparer_sons.py et sons/generer_sons.py : ne pas modifier à la main.\n"
                 "// durees : durée de chaque son (s) ; planches : morceaux [début, durée] d'un fichier qui en regroupe plusieurs.\n")
        fl.write("window.SONS_DONNEES = " + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
