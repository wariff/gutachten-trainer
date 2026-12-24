"""python3 ton.py NAME   mischt Stimme (mit den Pausen aus plan.json) und selbst erzeugte Geraeusche nach fertig/NAME.wav. Bewusst ohne Musik."""
import os,sys,json,subprocess,wave;O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche")
import klang as K,numpy as np
n=sys.argv[1];P=json.load(open(O+"/plan.json"))[n];SR=K.SR
r=subprocess.run(["ffmpeg","-loglevel","error","-i",f"{O}/stimme/{n}.mp3","-af","highpass=f=80,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
x=np.frombuffer(r,"<i2").astype(float)/32768;D=round(len(x)/SR+sum(b for a,b in P["pausen"])+P["ende"],2)
T=lambda t:t+sum(b for a,b in P["pausen"] if t>a)
K.start(D);p=K.put
def kratz(a,d,g=.10):  # Stift auf Papier
    k=max(1,int(d/.11))
    for i in range(k):p(a+i*d/k,K.rausch(.1,1800,7000,lambda t:np.sin(np.pi*t/.1)**1.5),g*(.7+.5*K.rg.random()),0,.08)
if n=="rakete":
    for a in(2.2,3.4,4.45,13.3,14.5):kratz(T(a),.16,.2)
    for a,d in((1.76,.3),(2.7,.4),(3.92,.4),(9.81,.4),(11,.7),(13.35,.5),(14.55,.5),(15.94,.6),(16.7,.5)):kratz(T(a),d,.07)
    los,tr=T(6.55),T(7.35);p(T(5.08),K.rausch(los-T(5.08),3000,9000,lambda t:.4+.6*t/t[-1]),.09)
    d=tr-los;t=K.t_(d);f=900+900*t/d+260*np.sin(2*np.pi*1.7*t);p(los,np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.05),.13,0,.3);p(los,K.rausch(d,900,6000,lambda t:np.ones_like(t)),.10,0,.3)
    K.einschlag(tr,.7);K.put(T(12.62),K.tritt(),.5,0,.4)
    for i in range(3):p(T(10.8)-1.75+i*.55,K.tick(1500),.3,0,.4)
elif n=="ki":
    kratz(.5,2.9,.12);kratz(T(3.87),.2);kratz(T(4.68),.7,.2);kratz(T(5.5),.6,.24);kratz(T(6.7),1.1,.12);kratz(T(8.1),.45,.22);kratz(T(8.6),.5,.12)
    for a in(6.62,9.6,16.95):p(T(a),K.whoosh(.4,400,4000),.16,0,.2,True)
    kratz(T(9.73),.55,.14);kratz(T(11.4),.35,.18);kratz(T(14.0),.7,.2);kratz(T(14.8),.25,.24);kratz(T(17.01),1,.09);kratz(T(18.2),1,.10)
else:
    for s,a in((1,2.82),(0,4.73),(1,7.22),(1,8.09),(0,9.66),(1,11.15),(1,13.47),(0,16.36),(1,18.3)):p(max(0,T(a)-.12),K.pop(520 if s else 340),.22,.2 if s else -.2,.1)
Y=K.raum()*.45 if np.abs(K.L).max()>0 else K.L
v=np.zeros(K.N);g=sorted(P["pausen"]);kan=[0]+[a for a,b in g]+[len(x)/SR];ver=0
for i in range(len(kan)-1):
    s=x[int(kan[i]*SR):int(kan[i+1]*SR)].copy();q=int(.01*SR);s[:q]*=np.linspace(0,1,q);s[-q:]*=np.linspace(1,0,q);j=int((kan[i]+ver)*SR);s=s[:K.N-j];v[j:j+len(s)]+=s
    if i<len(g):ver+=g[i][1]
v*=.85/np.abs(v).max();y=Y+v[:,None]+K.flt(K.rg.normal(size=K.N),120,1500)[:,None]*.004  # leiser Raumton
y*=.9/np.abs(y).max();w=wave.open(f"{O}/fertig/{n}.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype("<i2").tobytes());w.close();print(n,D)
