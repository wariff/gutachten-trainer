"""python3 bauen.py 8 9 …        baut fertig/N.mp4 (bis zu 4 gleichzeitig)
python3 bauen.py probe 8 [t …]  legt einen Bogen mit Probebildern nach fertig/probe_8.jpg"""
import os; os.environ["OPENBLAS_NUM_THREADS"] = "1"
import sys, subprocess; from multiprocessing import Pool
from film import *; from filme import F
(O / "fertig").mkdir(exist_ok=True); os.chdir(O)
def probe(n, ts=()):
    f = F[n](); ts = ts or [f.D * (i + .5) / 16 for i in range(16)]; o = Image.new("RGB", (8 * 246, -(-len(ts) // 8) * 436))
    for i, t in enumerate(ts):
        b = f.zeichne(t).resize((244, 434), Image.LANCZOS); ImageDraw.Draw(b).text((4, 4), f"{t:.1f}", fill="yellow", stroke_width=2, stroke_fill="black"); o.paste(b, (i % 8 * 246, i // 8 * 436))
    o.save(f"fertig/probe_{n}.jpg", quality=90); print(n, f.D)
def film(n):
    import ton
    f = F[n](); ton.bauen(f, f"fertig/{n}.wav")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", f"fertig/{n}.wav", "-af", "loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.82:level=false", "-ar", "48000",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-threads", "1", "-c:a", "aac", "-b:a", "224k", "-shortest", "-movflags", "+faststart", f"fertig/{n}.mp4"], stdin=subprocess.PIPE)
    for k in range(int(f.D * FPS)): p.stdin.write(f.zeichne(k / FPS).tobytes())
    p.stdin.close(); r = p.wait(); os.remove(f"fertig/{n}.wav"); return f"{n}: {f.D} s, Fehlercode {r}"
if __name__ == "__main__":
    if sys.argv[1] == "probe":
        if len(sys.argv) > 3: probe(int(sys.argv[2]), [float(x) for x in sys.argv[3:]])
        else:
            with Pool(4) as p: p.map(probe, [int(sys.argv[2])] if len(sys.argv) > 2 else sorted(F))
    else:
        with Pool(4) as p:
            for r in p.imap_unordered(film, [int(x) for x in sys.argv[1:]] or sorted(F), chunksize=1): print(r, flush=True)
