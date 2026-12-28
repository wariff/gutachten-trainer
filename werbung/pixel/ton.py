"""Stimme (Ela) gekürzt und leicht beschleunigt, dazu eigene 8-Bit-Töne. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.13
# (von, bis, Pause danach) in Sekunden der Aufnahme. Weggelassen: "Mein Jurajahr 2026!" und der März
S=[(3.14,6.33,.1),(6.66,8.58,.1),(11.72,15.45,.1),(15.76,19.15,.12),(19.4,21.72,.12),(22.1,23.2,.15),(23.55,24.85,.2),(25.0,25.74,.12),(25.95,28.72,.1),(28.9,30.42,.05),(30.45,33.35,.1),(33.48,37.12,0)]
t,P=.05,[]
for a,b,p in S:P.append((a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+.55,1);K.start(D);Z=lambda x:next(q+(max(x,a)-a)/V for a,b,q in P if x<=b)
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,P=%s;"%(D,V,json.dumps(P)))
r=subprocess.run(["ffmpeg","-loglevel","error","-i",O+"/stimme/pixel.mp3","-af","highpass=f=80,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
x=np.frombuffer(r,"<i2").astype(float)/32768;v=np.zeros(K.N)
for a,b,q in P:
    y=x[int(a*SR):int(b*SR)].copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n)
    y=np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-f","f64le","-ar",str(SR),"-ac","1","-i","-","-af","atempo=%s"%V,"-f","f64le","-"],input=y.tobytes(),capture_output=True,check=True).stdout,"<f8");i=int(q*SR);y=y[:K.N-i];v[i:i+len(y)]+=y
def rk(a,m,d,g,pan=0,bis=None):  # Rechteckton, MIDI-Note m
    q=K.t_(d);f=440*2**((m-69)/12);f=f if bis is None else f*(2**((bis-m)/12))**(q/d);ph=np.cumsum(np.ones(len(q))*f)/SR
    if 0<=a<D-d:K.put(a,np.where(ph%1<.25,1.,-1.)*np.minimum(1,q/.004)*np.minimum(1,(d-q)/.03)*np.exp(-q*3),g,pan)
def musik(a,b,g=.05):
    s=.12;i=0;ak=[(60,64,67),(57,60,64),(65,69,72),(67,71,74)]
    while a+i*s<b:
        k=ak[i//8%4];rk(a+i*s,k[[0,1,2,1,0,2,1,2][i%8]]+12,.1,g,.25)
        if i%4==0:rk(a+i*s,k[0]-12,.3,g*1.3,-.2)
        i+=1
dez=Z(19.6);musik(0,dez-.05);musik(Z(29.0),Z(33.3))
for m in(5.4,12.9,17.1):                      # Zähler springt: Münzton
    rk(Z(m)+.3,83,.08,.12);rk(Z(m)+.38,88,.3,.12)
for m in(11.8,15.85):K.put(Z(m)-.05,K.rausch(.18,800,5000,lambda q:np.sin(np.pi*q/.18)),.15)
rk(dez,60,.5,.13,0,40)
i=dez+.6
while i<Z(24.7):K.put(i,K.rausch(.02,2500,8000,lambda q:np.exp(-q*250)),.35,.3*(-1)**int((i-dez)/.25),.15);i+=.25
rk(Z(25.1),52,.35,.12,0,45);K.einschlag(Z(27.2),.45)
for j,m in enumerate((60,64,67,72,76)):rk(Z(29.7)+j*.07,m+12,.12,.12)
rk(Z(33.6),72,.1,.1);rk(Z(33.6)+.1,79,.25,.1)
y=K.raum();y=y*.5+(v*.85/np.abs(v).max())[:,None];y*=.9/np.abs(y).max();b=int(.2*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=1dB,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True);print("\nDauer",D)
