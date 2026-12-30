"""Aufnahme auf Pointen geschnitten und leicht beschleunigt, Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.1
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
x=ff(["-i",O+"/stimme/ela.mp3"],"highpass=f=90,acompressor=threshold=-24dB:ratio=3.5:attack=4:release=80:makeup=2.5");x=x/np.abs(x).max()
# von, bis, Pause danach
S=[(.1,1.9,.15),(2.68,5.3,.15),(5.58,6.42,.1),(6.84,10.5,.12),(10.95,12.5,.35),(13.07,14.97,.15),(15.42,16.28,.12),(16.55,17.22,.12),(17.65,18.22,.3),(18.8,20.95,.2),(21.33,24.62,.25),(25.22,28.02,.15),(28.33,28.9,0)]
t,A=.05,[]
for a,b,p in S:A.append((a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+1.6,1);K.start(D);v=np.zeros(K.N)
for a,b,z in A:
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,x[int(a*SR):int(b*SR)].tobytes()).copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);r=np.sqrt(np.mean(y**2));y*=min(1.7,max(.8,.17/r));i=int(z*SR);v[i:i+len(y)]+=y
v/=np.abs(v).max()
hu=[round(float(min(1,np.sqrt(np.mean(v[int(i*SR/30):int((i+1)*SR/30)]**2))*4.2)),2) for i in range(int(D*30))]
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s,HU=%s;"%(D,V,json.dumps(A),json.dumps(hu)))
Z=lambda i:A[i][2];p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,a),x,g,pan,rev)
def piep(a,f=1400,d=.07,g=.1):q=K.t_(d);p(a,np.sign(np.sin(2*np.pi*f*q))*np.minimum(1,(d-q)/.01),g*.5)
def rollo(a,d):                          # Rollladen rattert
    n=int(d*22)
    for i in range(n):p(a+i*d/n,K.rausch(.05,500,4200,lambda q:np.exp(-q*90)),.38,(-1)**i*.15,.1)
q=K.t_(D);br=np.sin(2*np.pi*50*q)*.5+np.sin(2*np.pi*100*q)*.35+np.sin(2*np.pi*200*q)*.12
an=np.ones(len(q));a0,a1=Z(4)+.1,Z(5)-.05;an[(q>a0)&(q<a1)]=0;an=np.convolve(an,np.ones(2000)/2000,"same");p(0,br*an,.035)     # Kühlung brummt, geht aus
for i,f in enumerate((880,1175,1568)):piep(.0+i*.07,f)
for i in range(2):piep(Z(1)+1.0/V+i*.14,1800)
p(Z(1)+2.1/V,K.wumm(38,.2),.35);p(Z(1)+2.25/V,K.klatsch(),.18)             # Dose fällt
rollo(Z(3)+2.0/V,1.35);K.einschlag(Z(3)+2.0/V+1.36,.35)
for k in range(3):                                                         # Grille in der Stille
    for i in range(3):r=K.t_(.035);p(Z(4)+1.5/V+.02+k*.16+i*.04,np.sin(2*np.pi*4300*r)*np.sin(np.pi*r/.035),.05,.5,.3)
rollo(Z(5)-.1,.35);piep(Z(5)+.1,1100)
for i in (6,7):p(Z(i)-.02,K.klatsch(),.35);piep(Z(i)+.05,320,.16,.14)
p(Z(8),K.pop(620),.6)
p(Z(9)-.1,K.rausch(.5,2500,9000,lambda q:.6+.4*np.sin(q*160)),.14);p(Z(9)+1.1/V,K.tritt(),.5)
for i in range(11):p(Z(10)+.1+i*.25,K.kick() if i%2==0 else K.klatsch(),.13,.6)  # Party nebenan
p(Z(11)-.05,K.whoosh(.35),.25);p(Z(12)-.05,K.pop(300),.4)
for i,f in enumerate((1175,880,587)):piep(D-1.0+i*.16,f,.1,.08)
y=K.raum();y=y*.5+v[:,None]*.82;y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,[z for *_,z in A])
