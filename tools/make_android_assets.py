"""
Genera los recursos nativos de Android para Vanguardia Nebular:
  - Iconos de lanzador (mipmap-*): ic_launcher, ic_launcher_round, ic_launcher_foreground
  - Splash (drawable*, drawable-land-*, drawable-port-*)
  - Icono del splash de Android 12+ (drawable/splash_icon.png)
  - Colores (values/ic_launcher_background.xml, values/colors.xml)
Uso: python tools/make_android_assets.py   (después de npx cap add android)
"""
from __future__ import annotations

import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from make_icons import make_master  # noqa: E402

RES = ROOT / "android" / "app" / "src" / "main" / "res"
FONT_CANDIDATES = [
    r"C:\Windows\Fonts\bahnschrift.ttf",
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]

DENSITIES = [
    ("mdpi", 1.0),
    ("hdpi", 1.5),
    ("xhdpi", 2.0),
    ("xxhdpi", 3.0),
    ("xxxhdpi", 4.0),
]

SPLASHES = [
    ("drawable", "splash.png", 480, 320, True),
    ("drawable-land-mdpi", "splash.png", 480, 320, True),
    ("drawable-land-hdpi", "splash.png", 800, 480, True),
    ("drawable-land-xhdpi", "splash.png", 1280, 720, True),
    ("drawable-land-xxhdpi", "splash.png", 1600, 960, True),
    ("drawable-land-xxxhdpi", "splash.png", 1920, 1280, True),
    ("drawable-port-mdpi", "splash.png", 320, 480, False),
    ("drawable-port-hdpi", "splash.png", 480, 800, False),
    ("drawable-port-xhdpi", "splash.png", 720, 1280, False),
    ("drawable-port-xxhdpi", "splash.png", 960, 1600, False),
    ("drawable-port-xxxhdpi", "splash.png", 1280, 1920, False),
]


def load_font(size: int):
    for f in FONT_CANDIDATES:
        if Path(f).exists():
            try:
                font = ImageFont.truetype(f, size)
                try:
                    font.set_variation_by_name("Bold")
                except Exception:
                    pass
                return font
            except Exception:
                continue
    return ImageFont.load_default()


def circle_mask(w: int, h: int) -> Image.Image:
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, w - 1, h - 1), fill=255)
    return mask


def rounded_mask(w: int, h: int, ratio=0.22) -> Image.Image:
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=int(w * ratio), fill=255)
    return mask


def apply_mask(img: Image.Image, mask: Image.Image) -> Image.Image:
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def gradient_bg(w: int, h: int) -> Image.Image:
    # Degradado vertical #0d0a2e -> #04030f (256 px de alto y luego escalado)
    g = Image.new("RGB", (1, 256))
    px = g.load()
    for y in range(256):
        t = y / 255
        px[0, y] = (int(13 + (4 - 13) * t), int(10 + (3 - 10) * t), int(46 + (15 - 46) * t))
    return g.resize((w, h), Image.BICUBIC).convert("RGBA")


def add_nebula_and_stars(img: Image.Image, seed: int, stars: int = 90) -> Image.Image:
    w, h = img.size
    m = min(w, h)
    neb = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neb)
    nd.ellipse((-w * 0.18, -h * 0.25, w * 0.42, h * 0.72), fill=(96, 46, 230, 105))
    nd.ellipse((w * 0.55, h * 0.42, w * 1.18, h * 1.25), fill=(220, 40, 150, 78))
    nd.ellipse((w * 0.52, -h * 0.32, w * 1.02, h * 0.38), fill=(24, 140, 200, 80))
    neb = neb.filter(ImageFilter.GaussianBlur(m * 0.13))
    img.alpha_composite(neb)

    rnd = random.Random(seed)
    st = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(st)
    for _ in range(stars):
        x = rnd.random() * w
        y = rnd.random() * h
        r = rnd.random() * (m * 0.0035) + m * 0.0012
        a = int(80 + rnd.random() * 150)
        col = rnd.choice([(255, 255, 255), (190, 238, 255), (255, 220, 245), (255, 240, 190)])
        sd.ellipse((x - r, y - r, x + r, y + r), fill=col + (a,))
    st = st.filter(ImageFilter.GaussianBlur(0.6))
    img.alpha_composite(st)
    return img


def spaced_text_mask(text: str, font, spacing: float, pad: int = 0) -> tuple[Image.Image, int, int, int]:
    """Devuelve una máscara L con el texto y espaciado extra entre letras.
    El margen 'pad' deja sitio para desenfocar sin recortar el resplandor."""
    dummy = ImageDraw.Draw(Image.new("L", (10, 10)))
    widths = []
    for ch in text:
        bb = dummy.textbbox((0, 0), ch, font=font)
        widths.append(bb[2] - bb[0])
    ascent, descent = font.getmetrics()
    total_w = int(sum(widths) + spacing * (len(text) - 1))
    h = ascent + descent + 4
    mask = Image.new("L", (max(1, total_w + 4 + pad * 2), h + pad * 2), 0)
    md = ImageDraw.Draw(mask)
    x = 2 + pad
    for ch, cw in zip(text, widths):
        md.text((x, 2 + pad), ch, font=font, fill=255)
        x += cw + spacing
    return mask, total_w, h, pad


def dehaze(img: Image.Image, floor: int = 22) -> Image.Image:
    """Elimina el velo de baja opacidad que queda en los bordes del lienzo al recortar un resplandor grande."""
    a = img.getchannel("A").point(lambda v: 0 if v <= floor else int((v - floor) * 255 / (255 - floor)))
    img.putalpha(a)
    return img


def make_splash(w: int, h: int, landscape: bool, seed: int = 3) -> Image.Image:
    img = gradient_bg(w, h)
    add_nebula_and_stars(img, seed, stars=120 if landscape else 90)
    m = min(w, h)

    # Halo de luz detrás de la nave (sobre el fondo del splash, sin bordes)
    cy = int(h * (0.4 if landscape else 0.34))
    halo = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hr = m * 0.42
    hd.ellipse((w / 2 - hr, cy - hr * 0.72, w / 2 + hr, cy + hr * 0.72), fill=(62, 200, 255, 78))
    hd.ellipse((w / 2 - hr * 1.5, cy - hr * 0.62, w / 2 - hr * 0.1, cy + hr * 0.62), fill=(155, 107, 255, 74))
    halo = halo.filter(ImageFilter.GaussianBlur(m * 0.1))
    img.alpha_composite(halo)

    # Nave (arte transparente con margen amplio: nada se recorta en el lienzo)
    art = make_master(0.48, bg=False, canvas=1600, glow=False)
    art_size = int(m * 0.9) if landscape else int(min(m * 1.06, w * 0.99))
    art = art.resize((art_size, art_size), Image.LANCZOS)
    img.alpha_composite(art, (int(w / 2 - art_size / 2), int(cy - art_size / 2)))

    # Título con degradado y resplandor
    title = "VANGUARDIA NEBULAR"
    spacing_em = 0.14
    # tamaño de fuente para que ocupe ~ 84 % del ancho
    fs = int((w * 0.84) / (len(title) * 0.86 + spacing_em * len(title)))
    fs = max(18, min(fs, int(m * 0.11)))
    font = load_font(fs)
    radius = fs * 0.18
    pad = int(radius * 3.2) + 2
    mask, tw, th, pad = spaced_text_mask(title, font, fs * spacing_em, pad)
    ring_r = art_size * 0.434
    ty = int(cy + ring_r + fs * 0.3)
    if landscape:
        ty = int(cy + ring_r + fs * 0.24)

    glow_mask = mask.filter(ImageFilter.GaussianBlur(radius))
    glow = Image.new("RGBA", mask.size, (70, 170, 255, 255))
    glow.putalpha(glow_mask.point(lambda v: int(min(255, v * 1.1))))
    gx = int(w / 2 - mask.width / 2)
    img.alpha_composite(glow, (gx, ty - pad))
    img.alpha_composite(glow, (gx, ty - pad))

    grad = Image.new("RGBA", mask.size)
    gp = grad.load()
    stops = [(0.0, (240, 253, 255)), (0.38, (62, 232, 255)), (0.70, (179, 136, 255)), (1.0, (255, 107, 217))]
    gw = mask.size[0]
    for x in range(gw):
        t = x / max(1, gw - 1)
        for i in range(len(stops) - 1):
            a, ca = stops[i]
            b, cb = stops[i + 1]
            if a <= t <= b:
                k = (t - a) / (b - a)
                col = tuple(int(ca[j] + (cb[j] - ca[j]) * k) for j in range(3))
                break
        else:
            col = stops[-1][1]
        for y in range(mask.size[1]):
            gp[x, y] = col + (255,)
    grad.putalpha(mask)
    img.alpha_composite(grad, (int(w / 2 - tw / 2) - 2 - pad, ty - pad))

    # Subtítulo
    sub = "SHOOTER LATERAL  ·  NEBULOSA PROFUNDA"
    sfs = max(10, int(fs * 0.3))
    sfont = load_font(sfs)
    smask, sw, sh, spad = spaced_text_mask(sub, sfont, sfs * 0.28)
    sgrad = Image.new("RGBA", smask.size, (255, 190, 110, 255))
    sgrad.putalpha(smask)
    sy = int(ty + th + fs * 0.16)
    img.alpha_composite(sgrad, (int(w / 2 - sw / 2) - 2, sy))

    # Línea decorativa inferior
    d = ImageDraw.Draw(img)
    ly = int(h * 0.972)
    lw = int(w * 0.22)
    d.line([(w / 2 - lw, ly), (w / 2 + lw, ly)], fill=(120, 200, 255, 60), width=max(1, int(m * 0.002)))
    return img.convert("RGB")


def main() -> None:
    # ---------------- Iconos de lanzador ----------------
    master = make_master(1.0, bg=True).resize((1024, 1024), Image.LANCZOS)
    round_sq = apply_mask(master, rounded_mask(1024, 1024, 0.22))
    round_ci = apply_mask(master, circle_mask(1024, 1024))
    fg_master = dehaze(make_master(0.62, bg=False)).resize((1024, 1024), Image.LANCZOS)

    for name, d in DENSITIES:
        folder = RES / f"mipmap-{name}"
        folder.mkdir(parents=True, exist_ok=True)
        legacy = int(48 * d)
        fg = int(108 * d)
        round_sq.resize((legacy, legacy), Image.LANCZOS).save(folder / "ic_launcher.png")
        round_ci.resize((legacy, legacy), Image.LANCZOS).save(folder / "ic_launcher_round.png")
        fg_master.resize((fg, fg), Image.LANCZOS).save(folder / "ic_launcher_foreground.png")
        print("icono", name, legacy, fg)

    # ---------------- Splash ----------------
    for folder, fname, w, h, landscape in SPLASHES:
        out = RES / folder
        out.mkdir(parents=True, exist_ok=True)
        make_splash(w, h, landscape, seed=w + h).save(out / fname, optimize=True)
        print("splash", folder, w, h)

    # Icono del splash (Android 12+): arte transparente dentro de zona segura
    splash_icon = dehaze(make_master(0.62, bg=False)).resize((512, 512), Image.LANCZOS)
    drawable = RES / "drawable"
    drawable.mkdir(parents=True, exist_ok=True)
    splash_icon.save(drawable / "splash_icon.png", optimize=True)

    # ---------------- Valores ----------------
    values = RES / "values"
    values.mkdir(parents=True, exist_ok=True)
    (values / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">#0D0A2E</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    (values / "colors.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="colorPrimary">#05030F</color>\n'
        '    <color name="colorPrimaryDark">#05030F</color>\n'
        '    <color name="colorAccent">#3EE8FF</color>\n'
        '    <color name="splashBackground">#05030F</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    print("valores escritos")


if __name__ == "__main__":
    main()
