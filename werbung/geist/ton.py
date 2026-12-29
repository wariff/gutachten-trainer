"""Zwei Aufnahmen zum Dialog geschnitten und leicht beschleunigt, Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.08
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
def lade(f,eq):x=ff(["-i",O+"/stimme/"+f],"highpass=f=75,"+eq+"acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2");return x/np.abs(x).max()
q={"g":lade("geist.mp3","equalizer=f=140:t=q:w=1:g=3,"),"s":lade("studentin.mp3","")}
# (wer, von, bis, Pause danach)
S=[("g",.05,3.3,.08),("s",.06,1.32,.12),("g",3.88,4.74,.12),("s",1.8,3.34,.12),("g",5.25,6.14,.12),("s",3.95,4.65,.1),("g",6.67,8.1,.15),("s",5.07,8.55,.02),("s",8.85,10.28,.18),("g",8.62,10.2,.12),("s",10.74,12.4,.16),("g",10.7,13.32,.3),("g",13.72,17.46,0)]
t,A=.05,[]
for w,a,b,p in S:A.append((w,a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+1.4,1);K.start(D);v={"g":np.zeros(K.N),"s":np.zeros(K.N)}
for w,a,b,z in A:
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,q[w][int(a*SR):int(b*SR)].tobytes()).copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);v[w][i:i+len(y)]+=y
hu={w:[round(float(min(1,np.sqrt(np.mean(x[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))] for w,x in v.items()}
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s,HU=%s;"%(D,V,json.dumps(A),json.dumps(hu)))
Z=lambda i:A[i][3];p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,a),x,g,pan,rev)
def zauber(a,g=1):                       # Fingerschnipsen und Glöckchen
    p(a,K.snap(),.9*g,.2,.3)
    for i,m in enumerate((79,83,86,91)):p(a+.05+i*.055,K.pluck(m,.8),.17*g,.3-.2*i,.4)
p(.0,K.rausch(.7,1500,7000,lambda q:np.exp(-q*4)*np.minimum(1,q/.03)),.35,.3,.3)      # Dampf aus der Kanne
q0=K.t_(.5);p(.02,np.sin(2*np.pi*(120*q0+260*q0*q0))*np.sin(np.pi*q0/.5),.22,.2,.3)
zauber(Z(2)-.03);p(Z(4)-.05,K.whoosh(.25,300,1800),.35)
for i,m in enumerate((55,51)):p(Z(4)+.55+i*.17,K.wumm(m-12,.3),.12)
K.einschlag(Z(5),.4);p(Z(6)+.75,K.rausch(.3,900,6000,lambda q:.6+.4*np.sin(q*190)),.4,.2)           # Führerschein reißt
p(Z(7)-.04,K.tritt(),.5);p(Z(7)+.8/V,K.klatsch(),.25)
p(Z(9)-.05,K.whoosh(.4,200,900),.2);zauber(Z(11)-.05,.9);p(Z(11)+.85/V,K.pop(300),.45);p(Z(12)-.1,K.whoosh(.3),.25)
zauber(D-1.25,.6)
y=K.raum();y=y*.42+(v["g"]*.82+v["s"]*.8)[:,None];y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.5dB,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,[z for *_,z in A])
