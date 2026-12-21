"""Sons générés par script (pas de fichier fourni) -> jeu/sons/*.mp3, durées et planches dans jeu/donnees/sons.js.

Usage : python3 sons/generer_sons.py

- ferro_bip : bip du Ferroscan quand le scanner passe sur une armature (2,9 kHz, 70 ms) ;
- ferro_ok : double bip montant (passe validée) ; ferro_rate : bourdonnement grave (passe ratée) ;
- pas : planche de 6 pas (bruit filtré + petit choc grave), tirés au hasard, hauteur variée par le jeu ;
- gros_pas : planche de 3 pas lourds pour Adelson en colosse (choc grave qui descend + grondement) ;
- magie : coup de baguette de Guillaume (arpège montant scintillant + souffle), scène finale ;
- logo_craque : le logo de l'écran d'accueil se fissure (craquements de plus en plus serrés + grincement, 0,9 s) ;
- coin_casse : le coin du logo se détache (claquement sec) ; coin_sol : il tombe sur le trottoir (choc + gravats) ;
- ballon_frappe : Jérémie lance le ballon (« pok » de caoutchouc) ; ballon_touche : le ballon touche un gamin.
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


def craquement(f, amp, chute=0.012):
    """Un craquement : claquement de bruit filtré + petite résonance (le panneau qui vibre)."""
    d = 0.09
    n = int(d * FE)
    t = t_(d)
    clic = passe_haut(rng.standard_normal(n), 900) * enveloppe(n, 0.0005, 0.004)
    res = np.sin(2 * np.pi * f * t) * enveloppe(n, 0.0008, chute) * 0.6
    return amp * (clic + res)


def logo_craque():
    d = 0.95
    n = int(d * FE)
    x = np.zeros(n)
    t = t_(d)
    # instants : de plus en plus serrés, puis un gros craquement final
    instants = np.sort(0.8 * np.sqrt(rng.uniform(0, 1, 34)))
    for i, a in enumerate(instants):
        g = craquement(rng.uniform(1400, 4200), rng.uniform(0.5, 1.0) * (0.5 + 0.5 * a / 0.8))
        k = int(a * FE)
        m = min(len(g), n - k)
        x[k:k + m] += g[:m]
    g = craquement(1100, 1.2, 0.03)
    k = int(0.8 * FE)
    x[k:k + len(g)] += g[:n - k]
    # grincement de fond : dent de scie grave dont la hauteur tremble
    f = 95 + 25 * np.sin(2 * np.pi * 7 * t) + 40 * t
    ph = np.cumsum(f) / FE
    scie = (ph % 1) * 2 - 1
    x += passe_bas(scie, 900) * np.sin(np.pi * np.minimum(1, t / d)) * 0.12
    return x / np.max(np.abs(x)) * 0.85


def coin_casse():
    d = 0.3
    n = int(d * FE)
    x = np.zeros(n)
    x[:len(craquement(900, 1.0, 0.04))] += craquement(900, 1.0, 0.04)
    for a in (0.018, 0.04, 0.07):                       # petits éclats juste après
        g = craquement(rng.uniform(2500, 4500), 0.35)
        k = int(a * FE)
        x[k:k + len(g)] += g[:n - k]
    return x / np.max(np.abs(x)) * 0.85


def coin_sol():
    d = 0.7
    n = int(d * FE)
    t = t_(d)
    f = 120 * np.exp(-t / 0.05) + 55
    choc = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / FE)) * enveloppe(n, 0.002, 0.07)
    claque = passe_bas(passe_haut(rng.standard_normal(n), 300), 4000) * enveloppe(n, 0.001, 0.02) * 1.4
    x = choc + claque
    for _ in range(12):                                 # gravats qui roulent
        a = rng.uniform(0.04, 0.45)
        g = craquement(rng.uniform(1800, 5000), rng.uniform(0.1, 0.35) * (1 - a), 0.006)
        k = int(a * FE)
        x[k:k + len(g)] += g[:n - k]
    x *= np.minimum(1, (d - t) / 0.1)
    return x / np.max(np.abs(x)) * 0.9


def pok(f0, f1, d, souffle=0.4, chute=None):
    """Choc de ballon : sinus qui descend vite (le caoutchouc) + claquement d'air."""
    n = int(d * FE)
    t = t_(d)
    f = f1 + (f0 - f1) * np.exp(-t / 0.02)
    corps = np.sin(2 * np.pi * np.cumsum(f) / FE) * enveloppe(n, 0.001, chute or d / 4)
    air = passe_bas(passe_haut(rng.standard_normal(n), 400), 3500) * enveloppe(n, 0.0005, 0.008) * souffle
    return corps + air


def ballon_frappe():
    x = pok(420, 140, 0.2, 0.9, 0.028)
    return x / np.max(np.abs(x)) * 0.85


def ballon_touche():
    d = 0.32
    x = np.zeros(int(d * FE))
    a = pok(300, 110, 0.18, 0.6, 0.035)
    x[:len(a)] += a
    b = pok(520, 260, 0.12, 0.2) * 0.35                  # le rebond
    k = int(0.15 * FE)
    x[k:k + len(b)] += b[:len(x) - k]
    return x / np.max(np.abs(x)) * 0.85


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
        # ajoutés le 2026-12-21 (après les autres : le tirage des précédents ne change pas)
        durees["logo_craque"] = mp3(logo_craque(), "logo_craque", tmp)
        durees["coin_casse"] = mp3(coin_casse(), "coin_casse", tmp)
        durees["coin_sol"] = mp3(coin_sol(), "coin_sol", tmp)
        durees["ballon_frappe"] = mp3(ballon_frappe(), "ballon_frappe", tmp)
        durees["ballon_touche"] = mp3(ballon_touche(), "ballon_touche", tmp)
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
