"""Zwei Aufnahmen zu einem Telefonat geschnitten, Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js (Satzanfänge, Mundbewegung)."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR
def lade(f,eq):
    r=subprocess.run(["ffmpeg","-loglevel","error","-i",O+"/stimme/"+f,"-af","highpass=f=80,"+eq+"acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
    x=np.frombuffer(r,"<i2").astype(float)/32768;return x/np.abs(x).max()
k=lade("kind.mp3","");m=lade("mutter.mp3","highpass=f=220,lowpass=f=6500,")
s=6.22   # Ende von "vollbefriedigend", keine Pause danach
# (wer, von, bis, Pause danach)
S=[("k",.08,3.12,.16),("m",0,.95,.14),("k",3.17,4.0,.16),("m",1.17,2.55,.22),("k",4.02,s,.16),("m",2.66,4.75,.18),("k",s,8.75,.2),("m",4.88,6.6,.35),("k",8.84,10.68,.3),("m",6.69,8.82,.2)]
t,A=0.05,[]
for w,v,e,p in S:A.append(t);t+=e-v+p
ENDE=t;D=round(ENDE+3.3,1);K.start(D);v={"k":np.zeros(K.N),"m":np.zeros(K.N)}
for (w,x,e,p),a in zip(S,A):
    y=(k if w=="k" else m)[int(x*SR):int(e*SR)].copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(a*SR);v[w][i:i+len(y)]+=y
hu={w:[round(float(min(1,np.sqrt(np.mean(x[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))] for w,x in v.items()}
open(F+"/zeiten.js","w").write("const DAUER=%s,ENDE=%.3f,A=%s,HU=%s;"%(D,ENDE,json.dumps([round(x,3) for x in A]),json.dumps(hu)))
p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,a),x,g,pan,rev)
def hack(a,g):
    q=K.t_(.09);p(a,np.sin(2*np.pi*(210*q+2*(1-np.exp(-60*q))))*np.exp(-q*55),.5*g,.1,.1);p(a,K.rausch(.05,1500,7000,lambda q:np.exp(-q*90)),.35*g,.1,.1)
for q in(0,.07,.15):p(.02+q,K.rausch(.3,2500,9000,lambda q:np.exp(-q*14)),.22,.3*(q*10-1),.2)      # Konfetti
hack(A[3]+.55,1.5)                                           # genau bei "Hälfte"
for i in range(5):hack(A[5]+1.05+i*.16,.7)
p(A[4],K.whoosh(.2),.25);K.einschlag(A[6]+.03,.55);p(A[7],K.pop(300),.3);p(A[8]-.2,K.whoosh(.5,200,900),.2)
hack(A[9]+.95,1)
for i in range(3):
    q=K.t_(.22);p(ENDE-.02+i*.32,np.sin(2*np.pi*425*q)*np.minimum(1,np.minimum(q,.22-q)/.01),.12)      # aufgelegt
p(ENDE+1.0,K.pop(420),.5)
y=K.raum();y=y*.34+(v["k"]*.8+v["m"]*.8)[:,None];y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=1.3dB,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True)
print(s,D,ENDE,[round(x,2) for x in A])
