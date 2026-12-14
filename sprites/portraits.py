"""Rendu des portraits de dialogue : texte -> pixels (pas de contour ajouté : le dessin a le sien).
Un portrait moins haut que HAUTEUR est calé en bas (épaules au bord de la boîte de dialogue).

planche(PAL, EXPRESSIONS, nom) écrit :
  <nom>.png      une ligne de portraits, dans l'ordre du dictionnaire (version 1x pour le moteur)
  <nom>_x4.png   version agrandie sur fond neutre, avec le nom de chaque expression
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent
HAUTEUR = 81     # tous les portraits ont la même boîte : 64x81, calés en bas
FOND = (176, 150, 104, 255)
G = 4


def rendu(rows, pal):
    h, w = max(len(rows), HAUTEUR), max(len(r) for r in rows)
    dy = h - len(rows)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, r in enumerate(rows, dy):
        for x, ch in enumerate(r):
            if ch != ".":
                img.putpixel((x, y), pal[ch] + (255,))
    return img


def planche(pal, expressions, nom):
    imgs = [rendu(r, pal) for r in expressions.values()]
    w, h = imgs[0].size
    p = Image.new("RGBA", (w * len(imgs), h), (0, 0, 0, 0))
    for i, im in enumerate(imgs):
        p.paste(im, (i * w, 0))
    p.save(OUT / f"{nom}.png")

    marge, legende = 4, 14
    big = Image.new("RGBA", ((w + marge) * len(imgs) + marge, h + 2 * marge + legende), FOND)
    for i, im in enumerate(imgs):
        big.alpha_composite(im, (marge + i * (w + marge), marge))
    big = big.resize((big.width * G, big.height * G), Image.NEAREST)
    d = ImageDraw.Draw(big)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
    except OSError:
        font = ImageFont.load_default()
    for i, n in enumerate(expressions):
        x = (marge + i * (w + marge) + w // 2) * G
        d.text((x, (h + marge + legende // 2 + 2) * G), n, fill=(255, 255, 255), font=font,
               anchor="mm", stroke_width=3, stroke_fill=(40, 30, 20))
    big.save(OUT / f"{nom}_x{G}.png")
