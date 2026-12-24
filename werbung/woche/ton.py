"""Ton zu einem Film: Beat ohne Melodie, Geraeusche aus den Ereignissen des Films, Stimme darueber."""
import klang as K, numpy as np, subprocess, wave
def bauen(f, ziel):
    K.start(f.D, f.gr); p = K.put; D = f.D; stil = getattr(f, "stil", "foto")
    if f.bpm:
        hits = sorted(t for t, a, g in f.ev if a == "tick"); grenzen = [0.]
        # waehrend der Ratezeit schweigt der Beat, danach setzt er wieder ein
        bl = []; 
        for t in hits:
            if bl and t - bl[-1][1] < .8: bl[-1][1] = t
            else: bl.append([t, t])
        a = 0.
        for x, y in bl:
            if y - x > .4: K.beat(a, x - .02, f.bpm); a = y + .5
        K.beat(a, D - .5, f.bpm); K.einschlag(0)
    elif stil == "leise":
        t = 0.
        while t < D - .8: p(t, K.kick(), .55, 0, .5); p(t + .9, K.kick(), .3, 0, .4); p(t + .45, K.tick(1900), .08, .3, .5); p(t + 1.35, K.tick(1500), .08, -.3, .5); t += 1.8
    elif stil == "krimi":
        t = 0.; K.einschlag(0)
        while t < D - .6: p(t, K.kick(), .8, 0, .7); p(t + .28, K.kick(), .5, 0, .7); p(t, K.wumm(f.gr, .9), .10, 0, .6); t += 1.05
    elif stil == "drop": K.beat(0, 3.15, 138); K.beat(9.0, D - .5, 146)
    for t, a, g in f.ev:
        if a == "wisch": p(t, K.whoosh(.5, 250, 2600), .16 * g, 0, .3, True)
        elif a == "hit": K.einschlag(t, .8 * g)
        elif a == "krach": K.einschlag(t, 1.1 * g); p(t, K.rausch(1.1, 300, 5000, lambda q: np.exp(-q * 5)), .35 * g, 0, .6)
        elif a == "pop": p(t, K.pop(430), .30 * g, .15, .3)
        elif a == "blip": p(t, K.pop(640), .26 * g, .3, .3)
        elif a == "tick": p(t, K.tick(1500), .30 * g, 0, .5)
        elif a == "kick": p(t, K.tritt(), .7 * g, 0, .5)
        elif a == "herz": p(t, K.kick(), 1.0 * g, 0, .5); p(t + .22, K.kick(), .6 * g, 0, .5)
        elif a == "strich": p(t, K.rausch(.24, 1500, 6000, lambda q: np.sin(np.pi * q / .24)), .3 * g, 0, .2)
    Y = K.raum(); SR = K.SR; N = K.N; y = Y * .62
    if f.stimme:
        r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"stimme/{f.n}.mp3", "-af", f"atempo={f.tempo},highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3400:t=q:w=1:g=4,equalizer=f=9000:t=q:w=1:g=2,acompressor=threshold=-26dB:ratio=5:attack=3:release=60:makeup=4", "-ar", str(SR), "-ac", "1", "-f", "s16le", "-"], capture_output=True, check=True).stdout
        x0 = np.frombuffer(r, "<i2").astype(float) / 32768; v = np.zeros(N)
        for a, b, t in f.stimme:
            x = x0[int(max(0, a / f.tempo - .03) * SR):int((b / f.tempo + .07) * SR)].copy(); n = int(.012 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); i = int(max(0, t - .03) * SR); x = x[:N - i]; v[i:i + len(x)] += x
        v *= .8 / np.abs(v).max(); h = np.hanning(int(.3 * SR)); M = 2 ** 22; e = np.roll(np.fft.irfft(np.fft.rfft((np.abs(v) > .012).astype(float), M) * np.fft.rfft(h / h.sum(), M), M), -len(h) // 2)[:N].clip(0, 1)
        y = Y * (.5 * (1 - .5 * e))[:, None] + v[:, None] * 1.05
    y = np.tanh(y * 1.1) / np.tanh(1.1); y *= .9 / np.abs(y).max(); q = int(.3 * SR); y[-q:] *= np.linspace(1, 0, q)[:, None]
    w = wave.open(ziel, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype("<i2").tobytes()); w.close()
