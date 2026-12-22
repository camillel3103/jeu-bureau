"""Sons générés par script (pas de fichier fourni) -> jeu/sons/*.mp3, durées et planches dans jeu/donnees/sons.js.

Usage : python3 sons/generer_sons.py

- ferro_bip : bip du Ferroscan quand le scanner passe sur une armature (2,9 kHz, 70 ms) ;
- ferro_ok : double bip montant (passe validée) ; ferro_rate : bourdonnement grave (passe ratée) ;
- pas : planche de 6 pas (bruit filtré + petit choc grave), tirés au hasard, hauteur variée par le jeu ;
- gros_pas : planche de 3 pas lourds pour Adelson en colosse (choc grave qui descend + grondement) ;
- magie : coup de baguette de Guillaume (arpège montant scintillant + souffle), scène finale ;
- logo_craque : le logo de l'écran d'accueil se fissure (craquements de plus en plus serrés + grincement, 0,9 s) ;
- coin_casse : le coin du logo se détache (claquement sec) ; coin_sol : il tombe sur le trottoir (choc + gravats) ;
- ballon_frappe : Jérémie lance le ballon (« pok » de caoutchouc) ; ballon_touche : le ballon touche un gamin ;
- moteur_2cv : la 2CV d'Arnaud dans le teaser (démarreur, ralenti, sortie du garage, coup d'accélérateur, départ en
  première puis en deuxième, qui s'éloigne et se perd au loin), calé sur l'animation de jeu/teaser.js (12 s).
- moteur_2cv : moteur de la 2CV, calé sur le teaser ; moteur_ralenti et moteur_route : le même en boucle (niveau 7).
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


def explosion(r, tt, rpm):
    """Une explosion du bicylindre : claquement de bruit + résonance grave de l'échappement."""
    tau = max(0.004, 0.018 - rpm / 300000)
    amp = 0.8 + 0.4 * r.random()
    if r.random() < 0.05:
        amp *= 0.4                                       # raté d'allumage
    bruit = r.standard_normal(len(tt))
    return amp * np.exp(-tt / tau) * (0.55 * bruit + np.sin(2 * np.pi * (95 + rpm / 40) * tt)
                                      + 0.5 * np.sin(2 * np.pi * 47 * tt))


def moteur_2cv():
    """Bicylindre à plat refroidi par air : une explosion par tour (f = régime / 60), chacune = claquement de bruit
    + résonance grave de l'échappement, irrégulière (vieux moteur) ; démarreur au début ; s'éloigne à la fin.
    Repères (s, depuis le début du son) : 0 démarreur, 0,9 il part, 2 à 4 sortie du garage, 4,2 coup d'accélérateur
    (la voiture tourne), 4,6 départ en première, 7 passage de la deuxième ; elle quitte l'écran vers 8 s."""
    r = np.random.default_rng(2026_12_21)
    d = 12.0
    n = int(d * FE)
    t = np.arange(n) / FE
    # régime (tr/min) par morceaux
    cles = [(0.0, 0), (0.9, 0), (1.05, 1500), (1.8, 900), (2.0, 1000), (4.0, 1100), (4.2, 2600), (4.45, 1300),
            (4.6, 1400), (7.0, 3800), (7.15, 2300), (7.35, 2300), (10.0, 3400), (d, 3600)]
    xs, ys = zip(*cles)
    rpm = np.interp(t, xs, ys)
    x = np.zeros(n)
    # explosions
    phase, k = 0.0, 0
    lg = int(0.06 * FE)
    tt = np.arange(lg) / FE
    while k < n:
        f = rpm[k] / 60.0
        if f < 5:                                        # pas encore lancé
            k += 64
            continue
        coup = explosion(r, tt, rpm[k])
        fin = min(n, k + lg)
        x[k:fin] += coup[:fin - k]
        k += int(FE / f * (0.94 + 0.12 * r.random()))
    x = passe_bas(x, 1400)
    # ventilateur (sifflement léger qui suit le régime) et cliquetis des culbuteurs
    ph = 2 * np.pi * np.cumsum(rpm / 60 * 7.0) / FE
    x += 0.04 * np.sin(ph) * (rpm > 0)
    clic = r.standard_normal(n) * (np.sin(np.pi * np.cumsum(rpm / 60 * 2) / FE) ** 40) * 0.05
    x += passe_haut(clic, 2500) * (rpm > 0)
    # démarreur : moteur électrique + compressions (« rrr-rrr-rrr »)
    m = t < 0.95
    dem = (0.25 * np.sign(np.sin(2 * np.pi * 160 * t)) + 0.2 * r.standard_normal(n)) * (0.55 + 0.45 * np.sin(2 * np.pi * 3.6 * t))
    x += passe_bas(dem * m * np.minimum(1, t / 0.03) * np.clip((0.95 - t) / 0.05, 0, 1), 900) * 1.6
    # éloignement : la voiture part vers la droite à partir de 4,6 s
    pos = np.where(t < 4.6, 0.0, 0.5 * 2.0 * (t - 4.6) ** 2)           # m parcourus
    dist = np.hypot(3.0, pos)
    gain = 3.0 / dist
    # passe-bas qui se ferme avec la distance (l'air absorbe les aigus), fondu final
    fc = np.clip(4000 / (1 + pos / 6), 250, 4000)
    a = np.exp(-2 * np.pi * fc / FE)
    y = np.empty(n)
    acc = acc2 = 0.0
    for i in range(n):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        acc2 = (1 - a[i]) * acc + a[i] * acc2
        y[i] = acc2
    y *= gain * np.clip((d - t) / 2.5, 0, 1)
    return y / np.max(np.abs(y)) * 0.85


MARGE_BOUCLE = 0.3


def moteur_boucle(rpm, tours, graine, modele):
    """Le même moteur que moteur_2cv à régime constant, en boucle sans raccord (niveau 7) : `tours` explosions placées
    sur une période circulaire. Le fichier déborde de MARGE_BOUCLE de chaque côté (le mp3 ajoute un silence au début) :
    le jeu ne boucle que l'intérieur. Niveau RMS = celui du morceau `modele` de moteur_2cv."""
    r = np.random.default_rng(graine)
    n = int(round(tours * 60 / rpm * FE))
    t = np.arange(n) / n                                 # 0 -> 1 sur la période
    ecarts = 0.94 + 0.12 * r.random(tours)
    debuts = np.concatenate([[0], np.cumsum(ecarts)[:-1]]) / np.sum(ecarts) * n
    lg = int(0.06 * FE)
    tt = np.arange(lg) / FE
    x = np.zeros(n)
    for k in debuts.astype(int):
        np.add.at(x, (k + np.arange(lg)) % n, explosion(r, tt, rpm))
    clic = r.standard_normal(n) * (np.sin(np.pi * tours * 2 * t) ** 40) * 0.05

    def circulaire(filtre, y, fc):                       # filtre établi : milieu de 3 périodes
        return filtre(np.tile(y, 3), fc)[n:2 * n]
    x = circulaire(passe_bas, x, 1400) + 0.04 * np.sin(2 * np.pi * 7 * tours * t) + circulaire(passe_haut, clic, 2500)
    x = circulaire(passe_bas, x, 4000)
    x *= np.sqrt(np.mean(modele ** 2) / np.mean(x ** 2))
    m = int(MARGE_BOUCLE * FE)
    return np.concatenate([x[-m:], x, x[:m]]), [[MARGE_BOUCLE, round(n / FE, 4)]]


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
        moteur = moteur_2cv()
        durees["moteur_2cv"] = mp3(moteur, "moteur_2cv", tmp)             # teaser (2026-12-21, graine propre)
        # niveau 7 (2026-12-22, graines propres) : boucles au ralenti et en route
        x, planches["moteur_ralenti"] = moteur_boucle(1000, 60, 71, moteur[int(2.0 * FE):int(4.0 * FE)])
        durees["moteur_ralenti"] = mp3(x, "moteur_ralenti", tmp)
        x, planches["moteur_route"] = moteur_boucle(3000, 200, 72, moteur[int(4.7 * FE):int(5.7 * FE)])
        durees["moteur_route"] = mp3(x, "moteur_route", tmp)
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
