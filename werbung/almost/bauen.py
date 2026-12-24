"""Meme-Video zum TikTok-Sound "While they're out partying btw" (ohne Ton, der Sound kommt in TikTok dazu).
Die Schnitte liegen auf den gemessenen Silben des Sounds ab 0:00. Aufruf: python3 bauen.py [Zeitpunkte fuer Probebilder]"""
import sys, subprocess, pathlib
from PIL import Image, ImageDraw, ImageFont
O = pathlib.Path(__file__).parent; W, H, FPS, ENDE = 1080, 1920, 30, 11.7
F = lambda g, s="ExtraBold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{s}.otf", g)
# Start, Bild, Mitte x, Mitte y, Zoom von, Zoom bis, grosse Zeile, kleine Zeile, Texthoehe
Z = [
 (0.00, 1, .5, .5, 1.02, 1.10, "while they're out\npartying btw", "", 1240),
 (1.42, 2, .42, .66, 1.36, 1.42, "ich", "Freitag, 23:47 Uhr", 1330),
 (2.25, 7, .5, .30, 1.10, 1.32, "diesmal läuft's", "", 1130),
 (2.90, 3, .5, .30, 1.12, 1.16, "fast bestanden", "3,9 Punkte", 860),
 (3.32, 4, .5, .45, 1.10, 1.14, "fast pünktlich", "00:01 Uhr", 1240),
 (3.85, 5, .32, .62, 1.30, 1.42, "fast ein Platz", "um 8 Uhr morgens", 1270),
 (5.02, 2, .40, .56, 1.45, 1.50, "okay.", "Samstag, 23:47 Uhr", 1330),
 (5.90, 2, .38, .53, 1.80, 1.86, "nochmal.", "", 1330),
 (6.47, 2, .37, .49, 2.25, 2.60, "aber jetzt richtig.", "", 1330),
 (7.90, 11, .5, .42, 1.15, 1.75, "aaaaaah", "", 1240),
 (8.92, 8, .5, .20, 1.10, 1.14, "fast fertig", "es fehlt nur das Ergebnis", 1130),
 (9.55, 9, .5, .75, 1.12, 1.16, "fast das Buch", "ausgeliehen bis März", 1240),
 (10.12, 10, .5, .30, 1.12, 1.30, "fast erwähnt", "der Streit fällt mir in der Bahn ein", 1130),
]
B = {z[1]: Image.open(O / f"bilder/{z[1]}.jpg").convert("RGB") for z in Z}

def zeile(d, t, y, g, farbe="white"):
    f = F(g)
    while f.getlength(t) > 830: g -= 2; f = F(g)
    # Mitte leicht nach links, damit die TikTok-Knoepfe rechts nichts verdecken
    d.text((510, y), t, font=f, fill=farbe, anchor="mm", stroke_width=max(5, g // 10), stroke_fill="black")

def bild(t):
    i = max(k for k, z in enumerate(Z) if z[0] <= t + 1e-6)
    a, n, cx, cy, z0, z1, gross, klein, y = Z[i]
    e = Z[i + 1][0] if i + 1 < len(Z) else ENDE
    p = (t - a) / (e - a); st = max(0, 1 - (t - a) / .13)
    z = z0 + (z1 - z0) * p + .10 * st * (i > 0)
    b = B[n]; k = max(W / b.width, H / b.height) * z; bw, bh = W / k, H / k
    if n == 11: cx += .012 * (1 if int(t * FPS) % 2 else -1)   # Wackeln beim Schrei
    x = min(max(cx * b.width - bw / 2, 0), b.width - bw); yy = min(max(cy * b.height - bh / 2, 0), b.height - bh)
    o = b.resize((W, H), Image.LANCZOS, (x, yy, x + bw, yy + bh))
    if i and st > .5: o = Image.blend(o, Image.new("RGB", (W, H), "white"), .35 * st)
    d = ImageDraw.Draw(o); zl = gross.split("\n")
    for j, s in enumerate(zl): zeile(d, s, y + j * 104, 96 if len(zl) > 1 else 104, "#ffe14d" if gross.startswith("fast") else "white")
    if klein: zeile(d, klein, y + 104, 56)
    if t >= 10.85: zeile(d, "Welches fast warst du?", 330, 84)
    return o

if len(sys.argv) > 1:
    ts = [float(x) for x in sys.argv[1:]]; o = Image.new("RGB", (6 * 330, -(-len(ts) // 6) * 590))
    for i, t in enumerate(ts): o.paste(bild(t).resize((326, 580)), (i % 6 * 330, i // 6 * 590))
    o.save(O / "fertig/probe.jpg", quality=88)
else:
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-movflags", "+faststart", str(O / "fertig/almost.mp4")], stdin=subprocess.PIPE)
    for k in range(round(ENDE * FPS)): p.stdin.write(bild(k / FPS).tobytes())
    p.stdin.close(); sys.exit(p.wait())
