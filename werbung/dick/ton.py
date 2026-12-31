"""Stimme geschnitten, Musik (Tuba und Zupfer) und Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.03
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
x=ff(["-i",O+"/stimme/lars.mp3"],"highpass=f=80,acompressor=threshold=-24dB:ratio=3:attack=5:release=90:makeup=2");x=x/np.abs(x).max()
S=[(.03,1.75,.3),(2.45,3.6,.1),(3.7,4.95,.35),(5.04,8.33,.12),(8.34,10.16,.05),(10.18,10.96,.05),(10.97,12.0,.3),(12.12,13.95,.35),(14.02,14.86,.1),(14.86,16.99,.08),(17.0,18.1,.4),(18.19,18.88,0)]
A=[];t=.03
for a,b,p in S:A.append((a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+1.6,1);K.start(D);v=np.zeros(K.N)
for a,b,z in A:
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,x[int(a*SR):int(b*SR)].tobytes()).copy()
    r=np.sqrt(np.mean(y[np.abs(y)>.02]**2));y*=np.clip(.2/r,.6,2.2);n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);y=y[:K.N-i];v[i:i+len(y)]+=y
hu=[round(float(min(1,np.sqrt(np.mean(v[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))]
Z=[z for *_,z in A];rg=np.random.default_rng(5)
N=[round(float(q),3) for q in np.concatenate([np.linspace(Z[4]+.25,Z[5]-.1,6),np.linspace(Z[5],Z[6]-.05,8),np.linspace(Z[6],Z[7]-.25,14)])]   # Zettel fliegen
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s,N=%s,HU=%s;"%(D,V,json.dumps(A),json.dumps(N),json.dumps(hu)))
p=lambda a,s,g=1,pan=0,rev=0:K.put(max(0,a),s,g,pan,rev);b=60/112
def tuba(m,d=.3):
    q=K.t_(d);f=K.hz(m);return K.satt(sum(np.sin(2*np.pi*f*n*q)/n**1.3 for n in(1,2,3,4)),1.4)*np.minimum(1,q/.02)*np.minimum(1,(d-q)/.08)
i=0;P=((36,60,64,67),(31,59,62,67),(33,60,64,69),(31,59,62,65))
aus=lambda u:Z[7]-.12<u<Z[8]-.05 or u>Z[11]-.25
while i*b/2<D-.1:
    u=i*b/2;B,*ak=P[i//8%4]
    if not aus(u):
        if i%4==0:p(u,tuba(B),.34);p(u,K.kick(),.4)
        if i%4==2:p(u,tuba(B+7-12*(B>33)),.30);p(u,K.kick(),.3)
        if i%2:
            for q,m in enumerate(ak):p(u,K.pluck(m,.22,12),.17,.3*(q-1),.1)
            p(u,K.hat(),.12,.2)
        if i%8==6:p(u,K.snap(),.3,-.1,.15)
        if i%8 in(3,7):p(u+b/4,K.pluck(ak[2]+12,.25,10),.18,.2,.1)
    i+=1
def knarz(a,d=.3,f=95):
    q=K.t_(d);p(a,np.sign(np.sin(2*np.pi*(f*q+60*q*q)))*np.exp(-q*5)*.5*(np.sin(2*np.pi*31*q)>0),.22,0,.1)
knarz(.0,.35);p(Z[1]-.03,K.kick(),.6);p(Z[2]+.38/V,K.klatsch(),.55,0,.3);K.einschlag(Z[2]+.38/V,.4);knarz(Z[2]-.2)
for j,q in enumerate((0,4,7,12,16,19,24)):p(Z[2]+.42+j*.05,K.pluck(84+q,.5,6),.14,.1*(j-3),.4)
p(Z[3]-.1,K.whoosh(.3),.3);p(Z[3]+.05,K.pop(300),.4)
for j,q in enumerate(N):p(q,K.pop(330+j*17),.32,.5*(-1)**j);p(q,K.rausch(.07,2500,9000,lambda u:np.exp(-u*45)),.25,.5*(-1)**j)
p(Z[7]-.1,K.pop(700),.5);p(Z[8]-.15,K.whoosh(.5),.4)
for j in range(5):knarz(Z[9]+.35+j*.26,.22,80+j*14);p(Z[9]+.35+j*.26,K.pop(260+j*40),.45)
K.einschlag(Z[10],.6);p(Z[10]+.02,K.klatsch(),.5,0,.3)
q=K.t_(.7);p(Z[10]+.12,np.sin(2*np.pi*(180*q+40*np.sin(2*np.pi*13*q)/13))*np.exp(-q*5),.4,.4,.2)      # Feder
for j in range(3):p(Z[11]+.72+j*.36,K.tick(1500 if j%2 else 1150),.35,0,.2)
y=K.raum();y=y*.5+v[:,None]*1.0;y*=.9/np.abs(y).max();n=int(.12*SR);y[-n:]*=np.linspace(1,0,n)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,Z)
