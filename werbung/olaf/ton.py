"""Nur Handygeraeusche: Tasten, Senden, Empfangen. Musik kommt in TikTok dazu."""
import re,json,sys,wave,os,numpy as np
sys.path.insert(0,'../woche'); import klang as K
s=open('daten.js').read(); D=float(re.search(r'D=([\d.]+)',s)[1]); M=json.loads('['+re.sub(r',\s*$','',s[s.index('M=[')+3:s.rindex(']')].strip())+']')
K.start(D,31)
def ton(f,d,k):
    t=np.arange(int(d*K.SR))/K.SR; return np.sin(2*np.pi*f*t)*np.exp(-t*k)*np.minimum(1,t*400)
for i,(t,ich,w,_) in enumerate(M):
    if ich:
        e=t-.18; a=max(M[i-1][0]+.3,e-len(w)*.085)
        for j in range(len(w)): K.put(a+(e-a)*j/len(w),K.tick(1100+90*(j*7%5)),.16,0,.05)
        K.put(t,K.pop(620),.32,.1,.1)
    else: K.put(max(t,.05),ton(880,.18,22),.22,-.1,.15); K.put(max(t,.05)+.07,ton(1175,.25,16),.22,.1,.15)
y=K.raum(); y=y*.5/np.abs(y).max(); os.makedirs('fertig',exist_ok=True)
w=wave.open('fertig/ton.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(K.SR); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
