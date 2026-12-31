"""Zwei Aufnahmen zu einem Gespräch geschnitten, Musik (kleiner Bossa) und Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.12
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
X={}
for w,f in(("k","lars"),("s","ela")):
    x=ff(["-i",O+"/stimme/%s.mp3"%f],"highpass=f=80,acompressor=threshold=-24dB:ratio=3:attack=5:release=90:makeup=2");X[w]=x/np.abs(x).max()
# (wer, von, bis, Pause danach)
S=[("k",.04,1.42,.12),("k",1.88,3.42,.15),("s",.2,1.2,.12),("k",3.8,7.95,.12),("s",1.96,5.86,.3),("k",8.05,10.02,.12),("s",6.52,11.0,.1),("k",10.66,11.84,.32),("s",11.64,12.54,.18),("k",12.05,13.97,.02),("k",13.98,16.4,.35),("s",13.98,14.36,.4),("s",16.1,17.44,0)]
A=[];t=.03
for w,a,b,p in S:A.append((a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+1.6,1);K.start(D);v={"k":np.zeros(K.N),"s":np.zeros(K.N)}
for (w,*_),(a,b,z) in zip(S,A):
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,X[w][int(a*SR):int(b*SR)].tobytes()).copy()
    r=np.sqrt(np.mean(y[np.abs(y)>.02]**2));y*=np.clip(.2/r,.6,2.2);n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);y=y[:K.N-i];v[w][i:i+len(y)]+=y
hu={w:[round(float(min(1,np.sqrt(np.mean(q[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))] for w,q in v.items()}
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s,HU=%s;"%(D,V,json.dumps(A),json.dumps(hu)))
p=lambda a,s,g=1,pan=0,rev=0:K.put(max(0,a),s,g,pan,rev);Z=[z for *_,z in A];b=60/132
AK=((45,60,64,67,71),(50,60,65,69,72),(43,59,65,69,71),(48,59,64,67,71))          # Am7 Dm9 G7 Cmaj7
def bossa(a,e,g=1,voll=True):
    i=0
    while a+i*b/2<e-.05:
        u=a+i*b/2;B,*ak=AK[i//8%4];j=i%8
        if j in(0,3,4,7):p(u,K.pluck(B if j in(0,7) else B+7,.5,5),.36*g)
        if j in(0,3,6):
            for q,m in enumerate(ak):p(u+q*.008,K.pluck(m,.4,8),.13*g,.2*(q-1.5),.15)
        if voll:
            p(u,K.hat(),(.11 if j%2 else .06)*g,.3)
            if i%16 in(0,3,6,10,12):p(u,K.tick(1700),.2*g,-.3,.1)
            if j in(0,4):p(u,K.kick(),.28*g)
        i+=1
def kreide(a,n,g=1):                                                             # tippeln und schaben
    for i in range(n):
        q=a+i*.085+(i%3)*.012;p(q,K.rausch(.05,1800,8000,lambda u:np.exp(-u*70)),.36*g,-.2,.1);p(q+.02,K.rausch(.06,3000,9000,lambda u:np.sin(np.pi*u/.06)),.12*g,-.2,.1)
def wisch(a,d=.4,g=1):p(a,K.rausch(d,400,3500,lambda u:np.sin(np.pi*u/d)*(.7+.3*np.sin(u*60))),.42*g,.2,.1)
q=K.t_(.28);p(0,np.sin(2*np.pi*(2300*q+900*q*q))*np.exp(-q*9)*.5,.13,-.2,.2)             # Quietschen
bossa(0,Z[5]-.28);i=0
while Z[5]-.25+i*.32<Z[7]-.1:p(Z[5]-.25+i*.32,K.tick(1500 if i%2 else 1150),.42,0,.15);i+=1
for i,n in((0,5),(1,7),(3,9),(5,4),(9,5),(10,8)):kreide(Z[i],n)
for i in(1,3,4,5,6,9,10,12):wisch(Z[i]-.14,.22,.55)
for j,m in enumerate((76,79,84)):p(Z[4]+3.2/V+j*.07,K.pluck(m,.6,6),.22,.2,.3)
K.einschlag(Z[7],.4);bossa(Z[7],Z[8]-.32,1.1)
for j in range(6):p(Z[7]+.05+j*.09,K.pop(500+j*70),.3,.4*(-1)**j)
wisch(Z[8]-.3,.5,1.5);p(Z[8]+.02,K.wumm(33,.6),.3);p(Z[8],K.kick(),.5)
bossa(Z[9],Z[11]-.3,1.1);K.einschlag(Z[10]+1.55/V,.35);p(Z[11],K.pop(700),.3,.3)
bossa(Z[12]-.05,D,.7,False);p(Z[12]+1.3,K.pop(420),.35);p(Z[12]+1.55,K.pop(480),.35);p(Z[12]+1.8,K.pop(300),.35)
y=K.raum();y=y*.5+(v["k"]+v["s"])[:,None];y*=.9/np.abs(y).max();n=int(.12*SR);y[-n:]*=np.linspace(1,0,n)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,Z)
