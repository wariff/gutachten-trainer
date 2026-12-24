"""Meme-Video zum TikTok-Sound "In this town nobody is locked in except me" (HUSS HUSS HUSS) (ohne Ton, der Sound kommt in TikTok dazu).
Die Schnitte liegen auf den gemessenen Silben des Sounds ab 0:00. Aufruf: python3 bauen.py [Zeitpunkte fuer Probebilder]"""
import sys, subprocess, pathlib
from PIL import Image, ImageDraw, ImageFont
O = pathlib.Path(__file__).parent; W, H, FPS, ENDE = 1080, 1920, 30, 5.8
F = lambda g, s="ExtraBold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{s}.otf", g)
# Start, Bild, Mitte x, Mitte y, Zoom von, Zoom bis, grosse Zeile, kleine Zeile, Texthoehe
Z = [
 (0.00, 1, .5, .80, 1.00, 1.30, "in dieser\nFakultät", "", 480),
 (0.98, 2, .55, .36, 1.36, 1.44, "ist niemand", "", 1530),
 (1.70, 3, .47, .40, 1.27, 1.36, "am Lernen", "", 1290),
 (2.78, 4, .5, .52, 1.00, 1.75, "außer mir", "", 400),
 (3.97, 5, .5, .42, 1.12, 1.24, "HUSS", "Kommentare", 1300),
 (4.39, 6, .5, .45, 1.08, 1.20, "HUSS", "Definitionen", 1330),
 (4.82, 7, .5, .42, 1.10, 1.24, "HUSS", "Gutachten", 1270),
 (5.23, 8, .5, .30, 1.10, 1.40, "HUSS", "Cardio", 1330),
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
    if n >= 5: q = int(t * FPS); cx += .013 * (1 if q % 2 else -1) * (.4 + st); cy += .008 * (1 if q // 2 % 2 else -1)   # Wackeln beim HUSS
    x = min(max(cx * b.width - bw / 2, 0), b.width - bw); yy = min(max(cy * b.height - bh / 2, 0), b.height - bh)
    o = b.resize((W, H), Image.LANCZOS, (x, yy, x + bw, yy + bh))
    if i and st > .5: o = Image.blend(o, Image.new("RGB", (W, H), "white"), .35 * st)
    d = ImageDraw.Draw(o); zl = gross.split("\n")
    for j, s in enumerate(zl): zeile(d, s, y + j * 116, 210 + round(50 * st) if s == "HUSS" else 112, "#ffe14d" if n >= 4 else "white")
    if klein: zeile(d, klein, y + 165, 76)
    return o

if len(sys.argv) > 1:
    ts = [float(x) for x in sys.argv[1:]]; o = Image.new("RGB", (6 * 330, -(-len(ts) // 6) * 590))
    for i, t in enumerate(ts): o.paste(bild(t).resize((326, 580)), (i % 6 * 330, i // 6 * 590))
    o.save(O / "fertig/probe.jpg", quality=88)
else:
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-movflags", "+faststart", str(O / "fertig/huss.mp4")], stdin=subprocess.PIPE)
    for k in range(round(ENDE * FPS)): p.stdin.write(bild(k / FPS).tobytes())
    p.stdin.close(); sys.exit(p.wait())
