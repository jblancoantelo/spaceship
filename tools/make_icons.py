"""
Genera los iconos de Vanguardia Nebular (PWA y app) con Pillow.
Uso: python tools/make_icons.py
Salida: www/icons/icon-192.png, icon-512.png, icon-180.png, icon-1024.png, favicon-32.png, maskable-512.png
"""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "www" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

S = 1024  # tamaño maestro


def lerp(a, b, t):
    return a + (b - a) * t


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def make_master(scale=1.0, bg=True, canvas=S, glow=True):
    """Dibuja el icono maestro. scale reduce la nave (para maskable/adaptativo).
    bg=False devuelve solo la nave con su brillo sobre fondo transparente.
    canvas permite un lienzo mayor (con margen) y glow=False omite el resplandor de fondo."""
    k = canvas / S
    img = Image.new("RGBA", (canvas, canvas), (5, 3, 15, 255) if bg else (0, 0, 0, 0))
    if bg:
        px = img.load()

        # Fondo degradado vertical con tinte violeta
        for y in range(canvas):
            t = y / (canvas - 1)
            r = int(lerp(13, 4, t))
            g = int(lerp(10, 3, t))
            b = int(lerp(46, 17, t))
            for x in range(0, canvas, 1):
                # pequeño sesgo hacia la izquierda
                kk = x / canvas
                px[x, y] = (
                    int(min(255, r + 6 * (1 - kk) * (1 - t))),
                    int(min(255, g + 2 * (1 - kk))),
                    int(min(255, b + 10 * (1 - kk) * (1 - t))),
                    255,
                )

        # Nebulosas (capa difusa)
        neb = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
        nd = ImageDraw.Draw(neb)
        nd.ellipse((-160 * k, 40 * k, 520 * k, 660 * k), fill=(96, 46, 230, 120))
        nd.ellipse((520 * k, 480 * k, 1220 * k, 1180 * k), fill=(220, 40, 150, 95))
        nd.ellipse((620 * k, -180 * k, 1160 * k, 320 * k), fill=(24, 140, 200, 95))
        neb = neb.filter(ImageFilter.GaussianBlur(150 * k))
        img.alpha_composite(neb)

        # Estrellas
        rnd = random.Random(7)
        stars = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
        sd = ImageDraw.Draw(stars)
        for _ in range(int(110 * k * k)):
            x = rnd.random() * canvas
            y = rnd.random() * canvas
            r = (rnd.random() * 2.6 + 0.8) * k
            a = int(90 + rnd.random() * 150)
            col = rnd.choice([(255, 255, 255), (190, 238, 255), (255, 220, 245), (255, 240, 190)])
            sd.ellipse((x - r, y - r, x + r, y + r), fill=col + (a,))
        stars = stars.filter(ImageFilter.GaussianBlur(0.7 * k))
        img.alpha_composite(stars)

    img = img.convert("RGBA")
    cx, cy = canvas / 2, canvas / 2 + 6 * k
    sc = 12.0 * scale * k

    def pt(x, y, ox=0.0, oy=0.0):
        return (cx + (x + ox) * sc, cy + (y + oy) * sc)

    def poly(draw, pts, fill, outline=None, width=0):
        draw.polygon([pt(x, y) for x, y in pts], fill=fill)
        if outline:
            p = [pt(x, y) for x, y in pts] + [pt(*pts[0])]
            draw.line(p, fill=outline, width=max(1, int(round(width * k))), joint="curve")

    # Resplandor tras la nave
    if glow:
        glow_layer = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow_layer)
        gd.ellipse((cx - 430 * k, cy - 300 * k, cx + 430 * k, cy + 300 * k), fill=(62, 200, 255, 120))
        gd.ellipse((cx - 720 * k, cy - 360 * k, cx - 160 * k, cy + 360 * k), fill=(155, 107, 255, 110))
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(90 * k))
        img.alpha_composite(glow_layer)

    # Anillo de escudo (arcos)
    ring = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    R = 490 * (0.82 + 0.18 * scale) * k
    box = (cx - R, cy - R, cx + R, cy + R)
    for i in range(5):
        a0 = -90 + i * 72 + 8
        a1 = a0 + 72 - 16
        rd.arc(box, a0, a1, fill=(127, 242, 255, 230), width=max(1, int(round(16 * k))))
    ring_glow = ring.filter(ImageFilter.GaussianBlur(16 * k))
    img.alpha_composite(ring_glow)
    img.alpha_composite(ring_glow)
    img.alpha_composite(ring)

    art = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    d = ImageDraw.Draw(art)

    # Llama del motor
    for length, width, col in [
        (62, 9, (155, 107, 255, 140)),
        (48, 7, (62, 232, 255, 220)),
        (30, 4, (255, 255, 255, 245)),
    ]:
        d.polygon(
            [pt(-23, -width), pt(-23 - length, 0), pt(-23, width)],
            fill=col,
        )

    # Alas
    for s in (-1, 1):
        wing = [(-2, s * 7), (-13, s * 21), (-27, s * 21), (-22, s * 7), (-10, s * 4)]
        poly(d, wing, (26, 42, 90, 255), (150, 235, 255, 235), 5)
        # Franja magenta
        d.line([pt(-22, s * 17.5), pt(-12.5, s * 17.5)], fill=(255, 63, 216, 255), width=int(sc * 0.9))
        # Luz de punta de ala
        for ox, oy, rr, col in [(-24, s * 19, 2.6, (255, 63, 216, 130)), (-24, s * 19, 1.4, (255, 190, 240, 255))]:
            X, Y = pt(ox, oy)
            d.ellipse((X - rr * sc, Y - rr * sc, X + rr * sc, Y + rr * sc), fill=col)

    # Casco principal (rosa/cian/blanco)
    hull = [(38, 0), (14, -6), (0, -8), (-10, -11), (-24, -10), (-21, -4), (-21, 4), (-24, 10), (-10, 11), (0, 8), (14, 6)]
    poly(d, hull, (32, 120, 190, 255), (210, 250, 255, 255), 6)

    # Mitad superior iluminada
    top = [(38, 0), (14, -6), (0, -8), (-10, -11), (-24, -10), (-21, -4), (-4, -4)]
    poly(d, top, (62, 205, 240, 235), None)
    # Brillo del morro
    nose = [(38, 0), (14, -6), (16, -1.5), (22, 0), (16, 1.5), (14, 6)]
    poly(d, nose, (232, 252, 255, 255), None)

    # Cabina
    X, Y = pt(7, 0)
    d.ellipse((X - 11.5 * sc / 12 * 10, Y - 4.6 * sc, X + 11.5 * sc, Y + 4.6 * sc), fill=(8, 24, 52, 255))
    d.ellipse((X - 5 * sc, Y - 3.4 * sc, X + 1.5 * sc, Y + 0.2 * sc), fill=(170, 240, 255, 220))

    # Franja magenta central
    poly(d, [(-15, -1.7), (-5.5, -1.7), (-5.5, 1.7), (-15, 1.7)], (255, 63, 216, 255), None)

    # Toberas
    for s in (-1, 1):
        X, Y = pt(-23, s * 7)
        rr = 2.4 * sc
        d.ellipse((X - rr, Y - rr, X + rr, Y + rr), fill=(201, 246, 255, 255))

    # Contorno brillante del casco
    d.line([pt(*p) for p in hull] + [pt(*hull[0])], fill=(225, 252, 255, 255), width=max(1, int(round(5 * k))), joint="curve")

    art_glow = art.filter(ImageFilter.GaussianBlur(9 * k))
    img.alpha_composite(art_glow)
    img.alpha_composite(art)
    return img


def rounded(img, radius_ratio=0.22):
    w, h = img.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=int(w * radius_ratio), fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)
    print("escrito", OUT / name)


def main():
    master = make_master(1.0)
    save(rounded(master), "icon-1024.png", 1024)
    save(rounded(master), "icon-512.png", 512)
    save(rounded(master), "icon-192.png", 192)
    save(rounded(master), "icon-180.png", 180)
    save(rounded(master), "favicon-32.png", 32)

    # Maskable: fondo a sangre y nave algo más pequeña (zona segura)
    mask_master = make_master(0.8)
    save(mask_master, "maskable-512.png", 512)
    save(mask_master, "maskable-192.png", 192)
    # Recurso para Android (icono cuadrado completo)
    save(master, "icon-android-1024.png", 1024)


if __name__ == "__main__":
    main()
