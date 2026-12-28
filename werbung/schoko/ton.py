"""Stimme (Lars) mit eingefügten Pausen, Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR
S=json.load(open(O+"/schnitt.json"))   # (von, bis, Pause danach) in Sekunden der Aufnahme
t,P=.05,[]
for a,b,p in S:P.append((a,b,round(t,3)));t+=b-a+p
D=round(t+2.3,1);K.start(D);Z=lambda x:next(q+max(x,a)-a for a,b,q in P if x<=b)
r=subprocess.run(["ffmpeg","-loglevel","error","-i",O+"/stimme/schoko.mp3","-af","highpass=f=70,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
x=np.frombuffer(r,"<i2").astype(float)/32768;v=np.zeros(K.N)
for a,b,q in P:
    y=x[int(a*SR):int(b*SR)].copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(q*SR);v[i:i+len(y)]+=y
v/=np.abs(v).max();hu=[round(float(min(1,np.sqrt(np.mean(v[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))]
open(F+"/zeiten.js","w").write("const DAUER=%s,P=%s,HU=%s;"%(D,json.dumps(P),json.dumps(hu)))
p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,a),x,g,pan,rev)
def knack(a,g):                                   # Schokolade bricht
    for i,(d,f) in enumerate(((0,900),(.018,1600),(.05,700),(.075,2200),(.12,1200))):p(a+d,K.rausch(.06,f,f*4,lambda q:np.exp(-q*110)),g*(1-.12*i),.2*(-1)**i,.1)
    q=K.t_(.12);p(a,np.sin(2*np.pi*150*q)*np.exp(-q*40),.5*g)
def rascheln(a,d,g):
    for i in range(int(d*22)):p(a+i/22+.02*np.sin(i*7),K.rausch(.04,3000,12000,lambda q:np.exp(-q*120)),g*(.5+.5*abs(np.sin(i*3.1))),.4*np.sin(i))
rascheln(.02,.35,.25)
p(Z(3.79)-.2,K.whoosh(.35,400,3000),.5)              # Rückblende
for i in range(3):q=K.t_(.05);p(Z(3.79)+.55+i*.95,np.sin(2*np.pi*1900*q)*np.exp(-q*140),.10,.4,.3)   # Tropfen
q=K.t_(.8);p(Z(7.08)-.1,np.sin(2*np.pi*(190*q+60*q*q+3*np.sin(q*40)))*np.sin(np.pi*q/.8)**2,.14,-.4,.4)   # Tür
for i in range(4):p(Z(7.08)+.75+i*.5,K.tritt(),.25,-.2,.2)
a,b,q=next(P[i] for i,s in enumerate(S) if s[2]>.8);k=q+b-a+.12     # Biss in der langen Pause
rascheln(k-.1,.15,.3);knack(k,1.1);knack(k+.33,.6);knack(k+.55,.5)
p(Z(10.85)-.02,K.klatsch(),.5);K.einschlag(Z(10.85),.6)
p(Z(12.6)-.1,K.whoosh(.3),.3);p(Z(14.16),K.rausch(1.2,1800,6000,lambda q:.5+.5*np.sin(q*9)),.05)     # Textmarker
p(Z(17.6)-.02,K.tritt(),.7);p(Z(17.6),K.klatsch(),.35)     # Stempel
p(Z(18.56),K.pop(420),.4);p(Z(19.81)-.12,K.whoosh(.3),.35)
for i,m in enumerate((76,72)):p(D-2.0+i*.28,K.pluck(m,.9),.25,0,.3)     # Ladenklingel
y=K.raum();y=y*.45+(v*.85)[:,None];y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=-0.5dB,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,"Knack",round(k,2),P)
