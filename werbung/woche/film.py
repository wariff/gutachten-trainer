"""Werkzeugkasten fuer die Wochenfilme: Fotos, Untertitel im Sprechtakt, Einblendungen. Die Filme selbst stehen in filme.py."""
import json, math, pathlib, functools
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
O = pathlib.Path(__file__).parent; W, H, FPS = 1080, 1920, 30
I, A, R, G, Y, WE = "#1e2130", "#4f46e5", "#e23d2c", "#1c9b5e", "#ffe14d", "#ffffff"
ZT = json.load(open(O / "zeiten.json")); MX = 500  # Textmitte leicht links wegen der TikTok-Knoepfe
cl = lambda x, a=0., b=1.: min(b, max(a, x)); aus = lambda x: 1 - (1 - cl(x)) ** 4
feder = lambda t, w=16, z=.62: 0 if t <= 0 else 1 - math.exp(-z * w * t) * (math.cos(w * math.sqrt(1 - z * z) * t) + z / math.sqrt(1 - z * z) * math.sin(w * math.sqrt(1 - z * z) * t))

@functools.lru_cache(None)
def schrift(g, s="ExtraBold"): return ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{s}.otf", g)
@functools.lru_cache(None)
def emo(z, g):
    f = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109); b = Image.new("RGBA", (136, 128)); ImageDraw.Draw(b).text((0, 0), z, font=f, embedded_color=True)
    return b.resize((g, round(g * 128 / 136)), Image.LANCZOS)
@functools.lru_cache(None)
def foto(n):
    p = O / f"bilder/{n}.jpg" if not str(n).startswith("a") else O / f"../almost/bilder/{n[1:]}.jpg"; return Image.open(p).convert("RGB")
def umbruch(s, g, breite, st="ExtraBold"):
    f = schrift(g, st); z = [[]]
    for teil in s.split("\n"):
        if z[-1]: z.append([])
        for w in teil.split(" "):
            if z[-1] and f.getlength(" ".join(z[-1] + [w])) > breite: z.append([])
            z[-1].append(w)
    return [" ".join(x) for x in z if x]
@functools.lru_cache(800)
def text(s, g=84, farbe=WE, breite=840, rand=True, grund=None, st="ExtraBold", links=False, radius=26, px=34, py=20):
    """Text als Bildchen. grund = Farbe des Kastens dahinter."""
    zl = umbruch(s, g, breite, st); f = schrift(g, st); lh = round(g * 1.16); r = max(5, g // 10) if rand and not grund else 0
    b = round(max(f.getlength(x) for x in zl)); px, py = (px, py) if grund else (r + 4, r + 4)
    o = Image.new("RGBA", (b + 2 * px, lh * len(zl) + 2 * py)); d = ImageDraw.Draw(o)
    if grund: d.rounded_rectangle((0, 0, o.width - 1, o.height - 1), radius, fill=grund)
    for i, x in enumerate(zl): d.text((px if links else o.width / 2, py + lh * (i + .5)), x, font=f, fill=farbe, anchor="lm" if links else "mm", stroke_width=r, stroke_fill="black")
    return o

class Film:
    def __init__(s, n, dauer=None, pausen={}, tempo=1.10, dunkel=0, stil="foto", vor=.0, nach=1.0):
        s.n, s.ev, s.dinge, s.shots, s.dunkel = n, [], [], [], dunkel; s.stimme = []; s.c = []
        t = vor
        if dauer is None:
            l = ZT[str(n)]
            for i, (a, e) in enumerate(l):
                if i: t += min(.30, (a - l[i - 1][1]) / tempo)
                t += pausen.get(i, 0); d = (e - a) / tempo; s.c.append((t, t + d)); s.stimme.append((a, e, t)); t += d
            dauer = t + nach
        s.D, s.tempo = round(dauer, 2), tempo
    # --- Bausteine -----------------------------------------------------------
    def klang(s, t, art, g=1.): s.ev.append((round(t, 3), art, g))
    def shot(s, t, n, cx=.5, cy=.45, z0=1.05, z1=1.15, dunkel=None, ton="wisch", ruck=0):
        s.shots.append((t, n, cx, cy, z0, z1, s.dunkel if dunkel is None else dunkel, ruck))
        if t > .05 and ton: s.klang(t, ton)
    def ding(s, a, b, f): s.dinge.append((a, b, f)); return s
    def bild(s, a, b, im, x=MX, y=900, art="pop", dreh=0, aus_=.0):
        """Bildchen einblenden: pop (Feder), steig (von unten), da (steht schon), schlag (gross nach klein)"""
        def f(o, t):
            u = t - a; k, dy, al = 1, 0, 1
            if art == "pop": k = max(.01, .4 + .6 * feder(u + .03)); al = cl((u + .03) / .06)
            elif art == "steig": dy = 90 * (1 - aus((u + .03) / .28)); al = cl((u + .03) / .1)
            elif art == "schlag": k = 1 + 1.3 * (1 - aus((u + .03) / .16)); al = cl((u + .03) / .07)
            if aus_ and t > b - aus_: al *= (b - t) / aus_
            j = im
            if dreh: j = j.rotate(dreh, expand=True, resample=Image.BICUBIC)
            if abs(k - 1) > .004: j = j.resize((max(1, round(j.width * k)), max(1, round(j.height * k))), Image.BILINEAR)
            m = j.getchannel("A")
            if al < .99: m = m.point(lambda v: int(v * al))
            o.paste(j.convert("RGB"), (round(x - j.width / 2), round(y - j.height / 2 + dy)), m)
        return s.ding(a, b, f)
    def t(s, a, b, inhalt, x=MX, y=900, art="pop", dreh=0, ton=None, **k):
        if ton: s.klang(a, ton)
        return s.bild(a, b, text(inhalt, **k), x, y, art, dreh)
    def unter(s, i, inhalt, y=1270, g=92, farbe=WE, aktiv=Y, x=MX, wort=3, bis=None, breite=820):
        """Untertitel zu Satz i: Gruppen von Woertern, das gerade gesprochene ist farbig"""
        a, e = s.c[i]; w = inhalt.split(); ges = sum(len(q) + 2 for q in w); pos = 0; zt = []
        for q in w: zt.append(a + (e - a) * pos / ges); pos += len(q) + 2
        zt.append(e); gr = []; k = 0
        while k < len(w):
            m = k + 1
            while m < len(w) and m - k < wort and schrift(g).getlength(" ".join(w[k:m + 1])) <= breite * 1.5 and not w[m - 1][-1] in ",.:!?": m += 1
            gr.append((k, m)); k = m
        ende = bis or (s.c[i + 1][0] if i + 1 < len(s.c) else s.D)
        for q, (k, m) in enumerate(gr):
            ta = zt[k]; tb = zt[m] if q < len(gr) - 1 else (s.D if i == len(s.c) - 1 else min(ende, e + .35 if bis is None else bis))
            def f(o, t, k=k, m=m, ta=ta):
                akt = max(j for j in range(k, m) if zt[j] <= t + .04); f_ = schrift(g); zl = [[]]
                for j in range(k, m):
                    if zl[-1] and f_.getlength(" ".join(w[r] for r in zl[-1] + [j])) > breite: zl.append([])
                    zl[-1].append(j)
                p = .82 + .18 * feder(t - ta + .05, 26, .6)
                sp = Image.new("RGBA", (W, round(g * 1.18) * len(zl) + 40)); d = ImageDraw.Draw(sp)
                for zi, l in enumerate(zl):
                    xx = W / 2 - f_.getlength(" ".join(w[r] for r in l)) / 2; yy = 20 + g * 1.18 * (zi + .5)
                    for r in l: d.text((xx, yy), w[r], font=f_, fill=aktiv if r == akt else farbe, anchor="lm", stroke_width=g // 9, stroke_fill="black"); xx += f_.getlength(w[r] + " ")
                if p < .995 or p > 1.005: sp = sp.resize((round(sp.width * p), round(sp.height * p)), Image.BILINEAR)
                o.paste(sp.convert("RGB"), (round(x - sp.width / 2), round(y - sp.height / 2)), sp.getchannel("A"))
            s.ding(ta, tb, f)
    def balken(s, a, b, y=1080, breite=760, farbe=Y, x=MX):
        """Zeitbalken, der ablaeuft, mit Ticken"""
        def f(o, t):
            d = ImageDraw.Draw(o); p = 1 - (t - a) / (b - a); x0 = x - breite / 2
            d.rounded_rectangle((x0 - 6, y - 6, x0 + breite + 6, y + 34), 20, fill="black"); d.rounded_rectangle((x0, y, x0 + max(28, breite * p), y + 28), 14, fill=farbe if p > .33 else R)
        n = max(2, round((b - a) / .5))
        for i in range(n): s.klang(a + (b - a) * i / n, "tick", .7 + .5 * i / n)
        return s.ding(a, b, f)
    def pfeil(s, a, b, y=905):
        """Pfeil auf den Folgen-Knopf (Plus unter dem Profilbild am rechten Rand)"""
        def f(o, t):
            v = 26 * math.sin((t - a) * 11); p = aus((t - a) / .25); x1 = 905 + v; x0 = x1 - 420 * p; d = ImageDraw.Draw(o)
            for br, fa in ((58, "black"), (34, Y)):
                d.line((x0, y + 60, x1, y), fill=fa, width=br); d.line((x1 - 95, y - 62, x1, y), fill=fa, width=br); d.line((x1 - 70, y + 92, x1, y), fill=fa, width=br)
                for q in ((x0, y + 60), (x1, y), (x1 - 95, y - 62), (x1 - 70, y + 92)): d.ellipse((q[0] - br / 2, q[1] - br / 2, q[0] + br / 2, q[1] + br / 2), fill=fa)
        s.klang(a, "wisch"); s.klang(a + .25, "pop"); return s.ding(a, b, f)
    def logo(s, a, zeile=None):
        """kleines Ende: Name oben, unaufdringlich"""
        s.bild(a, s.D, text("Gutachtentrainer", 46, WE, rand=False, grund=A, st="Bold", px=30, py=14, radius=22), y=250, art="steig")
    # --- Zeichnen --------------------------------------------------------------
    def zeichne(s, t):
        k = [q for q in s.shots if q[0] <= t + 1e-6]
        if k:
            q = k[-1]; i = len(k) - 1; e = s.shots[i + 1][0] if i + 1 < len(s.shots) else s.D; a, n, cx, cy, z0, z1, du, ruck = q; p = cl((t - a) / max(.01, e - a)); st = cl(1 - (t - a) / .14) if i else 0
            if isinstance(n, str) and n.startswith("#"): o = Image.new("RGB", (W, H), n)
            else:
                b = foto(n); z = z0 + (z1 - z0) * p + .09 * st + ruck * math.exp(-(t - a) * 9); kk = max(W / b.width, H / b.height) * z; bw, bh = W / kk, H / kk
                x = cl(cx * b.width - bw / 2, 0, b.width - bw); y = cl(cy * b.height - bh / 2, 0, b.height - bh); o = b.resize((W, H), Image.BICUBIC, (x, y, x + bw, y + bh))
                if du: o = Image.blend(o, Image.new("RGB", (W, H), "#0b0c14"), du)
            if st > .45: o = Image.blend(o, Image.new("RGB", (W, H), "white"), .3 * st)
        else: o = Image.new("RGB", (W, H), I)
        for a, b, f in s.dinge:
            if a - .03 <= t < (b if b >= s.D - .01 else b - .03): f(o, t)
        return o
