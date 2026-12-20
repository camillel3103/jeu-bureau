"""Sons générés par script (pas de fichier fourni) -> jeu/sons/*.mp3, durées et planches dans jeu/donnees/sons.js.

Usage : python3 sons/generer_sons.py

- ferro_bip : bip du Ferroscan quand le scanner passe sur une armature (2,9 kHz, 70 ms) ;
- ferro_ok : double bip montant (passe validée) ; ferro_rate : bourdonnement grave (passe ratée) ;
- pas : planche de 6 pas (bruit filtré + petit choc grave), tirés au hasard, hauteur variée par le jeu ;
- gros_pas : planche de 3 pas lourds pour Adelson en colosse (choc grave qui descend + grondement) ;
- magie : coup de baguette de Guillaume (arpège montant scintillant + souffle), scène finale.
Nécessite numpy et ffmpeg. Tirage pseudo-aléatoire à graine fixe : le résultat est reproductible.
"""
import json
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "jeu", "sons")
DONNEES = os.path.join(RACINE, "jeu", "donnees", "sons.js")
FE = 44100
rng = np.random.default_rng(31)


def t_(d):
    return np.arange(int(d * FE)) / FE


def passe_bas(x, fc):
    """Filtre passe-bas du 1er ordre (coefficient d'un RC), appliqué deux fois (2e ordre)."""
    a = np.exp(-2 * np.pi * fc / FE)
    for _ in range(2):
        y = np.empty_like(x)
        acc = 0.0
        for i, v in enumerate(x):
            acc = (1 - a) * v + a * acc
            y[i] = acc
        x = y
    return x


def passe_haut(x, fc):
    return x - passe_bas(x, fc)


def enveloppe(n, attaque, chute):
    t = np.arange(n) / FE
    e = np.minimum(1, t / max(attaque, 1e-4)) * np.exp(-np.maximum(0, t - attaque) / chute)
    return e


def bip(f, d, amp=0.6):
    t = t_(d)
    e = np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.012)
    return amp * e * (np.sin(2 * np.pi * f * t) + 0.15 * np.sin(2 * np.pi * 2 * f * t))


def silence(d):
    return np.zeros(int(d * FE))


def pas_doux():
    d = 0.16
    n = int(d * FE)
    bruit = rng.standard_normal(n)
    fc = rng.uniform(900, 1600)
    claque = passe_bas(passe_haut(bruit, 180), fc) * enveloppe(n, 0.002, rng.uniform(0.018, 0.03))
    # frottement de la semelle, un peu après
    frot = passe_bas(passe_haut(rng.standard_normal(n), 600), 3000) * enveloppe(n, 0.02, 0.025) * 0.25
    frot = np.roll(frot, int(0.03 * FE))
    f0 = rng.uniform(80, 115)
    t = t_(d)
    choc = np.sin(2 * np.pi * f0 * t * (1 - 0.3 * t / d)) * enveloppe(n, 0.003, 0.03) * 0.9
    x = claque * 2.2 + frot + choc
    return x / np.max(np.abs(x)) * 0.8


def gros_pas():
    d = 0.75
    n = int(d * FE)
    t = t_(d)
    f = 58 * np.exp(-t / 0.25) + 32                    # fréquence qui descend
    phase = 2 * np.pi * np.cumsum(f) / FE
    choc = np.sin(phase) * enveloppe(n, 0.004, 0.22)
    choc = np.tanh(2.5 * choc)                          # un peu saturé : plus massif
    gron = passe_bas(rng.standard_normal(n), 140) * enveloppe(n, 0.01, 0.3) * 6
    claque = passe_bas(passe_haut(rng.standard_normal(n), 120), 700) * enveloppe(n, 0.002, 0.04) * 1.5
    x = choc + gron + claque
    return x / np.max(np.abs(x)) * 0.9


def magie():
    """Arpège montant (do mi sol do mi sol do) en cloches, avec un souffle aigu et des scintillements."""
    d = 1.6
    n = int(d * FE)
    x = np.zeros(n)
    t = t_(d)
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0, 2093.0]
    for i, f in enumerate(notes):
        a = int(i * 0.07 * FE)
        m = n - a
        tt = np.arange(m) / FE
        e = np.minimum(1, tt / 0.004) * np.exp(-tt / 0.35)
        x[a:] += 0.35 * e * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.76 * f * tt))
    souffle = passe_haut(rng.standard_normal(n), 3000) * np.sin(np.pi * np.minimum(1, t / 0.9)) ** 2 * 0.12
    x += souffle
    for _ in range(14):                                 # scintillements
        a = int(rng.uniform(0.15, 1.2) * FE)
        f = rng.uniform(3500, 6000)
        m = int(0.08 * FE)
        tt = np.arange(m) / FE
        x[a:a + m] += 0.12 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.02)
    x *= np.minimum(1, (d - t) / 0.3)
    return x / np.max(np.abs(x)) * 0.8


def ecrire_wav(x, chemin):
    y = np.clip(x, -1, 1)
    with wave.open(chemin, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(FE)
        w.writeframes((y * 32767).astype("<i2").tobytes())


def mp3(x, nom, tmp):
    w = os.path.join(tmp, nom + ".wav")
    ecrire_wav(x, w)
    dst = os.path.join(SORTIE, nom + ".mp3")
    subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", w, "-c:a", "libmp3lame", "-b:a", "96k", dst],
                   check=True, capture_output=True)
    return round(len(x) / FE, 3)


def planche(sons, ecart=0.15):
    """Sons bout à bout séparés de silence -> (signal, [[début, durée], ...])."""
    parts, liste, t = [], [], 0.0
    for s in sons:
        liste.append([round(t, 3), round(len(s) / FE, 3)])
        parts += [s, silence(ecart)]
        t += len(s) / FE + ecart
    return np.concatenate(parts), liste


def main():
    os.makedirs(SORTIE, exist_ok=True)
    durees, planches = {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        durees["ferro_bip"] = mp3(bip(2900, 0.07, 0.55), "ferro_bip", tmp)
        durees["ferro_ok"] = mp3(np.concatenate([bip(2400, 0.08), silence(0.04), bip(3200, 0.12)]), "ferro_ok", tmp)
        t = t_(0.35)
        buzz = 0.5 * np.sign(np.sin(2 * np.pi * 140 * t)) * np.minimum(1, t / 0.01) * np.minimum(1, (0.35 - t) / 0.03)
        durees["ferro_rate"] = mp3(passe_bas(buzz, 1800), "ferro_rate", tmp)
        durees["magie"] = mp3(magie(), "magie", tmp)
        x, planches["pas"] = planche([pas_doux() for _ in range(6)])
        durees["pas"] = mp3(x, "pas", tmp)
        x, planches["gros_pas"] = planche([gros_pas() for _ in range(3)], 0.2)
        durees["gros_pas"] = mp3(x, "gros_pas", tmp)
    ancien = {}
    if os.path.exists(DONNEES):
        m = re.search(r"window\.SONS_DONNEES = (\{.*\});", open(DONNEES, encoding="utf-8").read(), re.S)
        if m:
            ancien = json.loads(m.group(1))
    d = ancien.get("durees", {})
    d.update(durees)
    p = ancien.get("planches", {})
    p.update(planches)
    with open(DONNEES, "w", encoding="utf-8") as fl:
        fl.write("// Généré par sons/preparer_sons.py et sons/generer_sons.py : ne pas modifier à la main.\n"
                 "// durees : durée de chaque son (s) ; planches : morceaux [début, durée] d'un fichier qui en regroupe plusieurs.\n")
        fl.write("window.SONS_DONNEES = " + json.dumps({"durees": dict(sorted(d.items())), "planches": p},
                                                     ensure_ascii=False, separators=(",", ":")) + ";\n")
    for k, v in durees.items():
        print(f"{k:12s} {v:5.2f} s")


if __name__ == "__main__":
    main()
