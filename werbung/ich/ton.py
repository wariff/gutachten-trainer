"""Stimme geschnitten, Musik und Geräusche selbst erzeugt. Links (2026) nur Uhr und müde Töne, rechts (2027) Zupfgroove. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.16
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
x=ff(["-i",O+"/stimme/ela.mp3"],"highpass=f=80,acompressor=threshold=-24dB:ratio=3:attack=5:release=90:makeup=2");x=x/np.abs(x).max()
S=[(.03,1.95,.08),(2.2,3.5,.04),(3.63,5.2,.08),(5.32,6.62,.04),(6.76,8.45,.12),(8.6,10.9,.2),(11.2,12.15,.3),(12.66,14.22,.04),(14.26,15.4,.02),(15.46,16.62,.1),(16.74,18.19,.04),(18.2,19.71,.1),(19.71,22.35,.12),(22.42,27.72,.15),(27.8,30.64,0)]
A=[];t=.03
for a,b,p in S:A.append((a,b,round(t,3)));t+=(b-a)/V+p
D=round(t+1.2,1);K.start(D);v=np.zeros(K.N)
for a,b,z in A:
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,x[int(a*SR):int(b*SR)].tobytes()).copy()
    r=np.sqrt(np.mean(y[np.abs(y)>.02]**2));y*=np.clip(.2/r,.6,2.2 if a!=11.2 else 1.6);n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);y=y[:K.N-i];v[i:i+len(y)]+=y
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s;"%(D,V,json.dumps(A)))
p=lambda a,s,g=1,pan=0,rev=0:K.put(max(0,a),s,g,pan,rev);Z=[z for *_,z in A]
b=60/126
def groove(a,e,ton,g=1,schwer=True):                                          # Zupfgroove
    i=0;M=[0,7,12,7,4,7,12,16]
    while a+i*b/2<e-.05:
        u=a+i*b/2;k=ton+(0,5,-3,7)[i//8%4]
        p(u,K.pluck(k+M[i%8]+12,.4,8),.24*g,.25*(-1)**i,.12)
        if i%2==0:p(u,K.pluck(k-12,.5,5),.34*g)
        if schwer:
            if i%2==0:p(u,K.kick(),.42*g)
            if i%4==2:p(u,K.snap(),.34*g,.1,.1)
            p(u+b/4,K.hat(),.10*g,-.3)
        i+=1
def muede(a,e):                                                               # 2026: schleppender Bass
    i=0
    while a+i*b<e-.05:
        p(a+i*b,K.pluck((40,47,39,46)[i%4],.6,6),.34,-.2);p(a+i*b+b/2,K.tick(900),.13,-.4)
        if i%2:p(a+i*b,K.snap(),.18,-.2,.1)
        i+=1
muede(0,Z[5]);i=0
while Z[5]+i*.42<Z[7]-.15:p(Z[5]+i*.42,K.tick(1500 if i%2 else 1150),.42,-.3,.15);i+=1
stift=lambda a,e,g=.12,pan=.35:[p(q,K.rausch(.13,2500,7500,lambda u:np.sin(np.pi*u/.13)*(.6+.4*np.sin(u*170))),g,pan) for q in np.arange(a,e,.17)]
blatt=lambda a,pan:p(a,K.rausch(.22,1500,9000,lambda u:np.exp(-u*16)*(.6+.4*np.sin(u*260))),.3,pan)
for q in(1,3):blatt(Z[q],-.4)
for q in(2,4):p(Z[q]-.02,K.pop(330),.5,-.4);p(Z[q]+.5,K.pop(250),.35,-.4)
p(Z[5]-.02,K.wumm(35,.4),.18);p(Z[6]+.45,K.pop(210),.35,-.3)
K.einschlag(Z[7],.3);groove(Z[7],Z[12],57);groove(Z[12],Z[13],59);groove(Z[13],Z[14],57,.75);groove(Z[14],D,57,.55,False)
stift(Z[8],Z[9]-.1);stift(Z[10],Z[11]-.1);stift(Z[12]+.8,Z[12]+1.6)
for q in np.arange(Z[9]+.4,Z[9]+.62,.05):p(q,K.rausch(.08,1500,8000,lambda u:np.exp(-u*40)),.4,.3)
p(Z[9]+.68,K.whoosh(.35),.4);p(Z[9]+1.0,K.pop(180),.75,-.4,.1);p(Z[9]+1.0,K.kick(),.4,-.4)
p(Z[11],K.pop(420),.4,.3);p(Z[12]+1.62,K.pop(640),.6,.3,.1);p(Z[12]+1.62,K.snap(),.5,.2,.2)
p(Z[13]-.12,K.whoosh(.4),.4);p(Z[13]+1.05,K.pop(500),.45);p(Z[14]+.3,K.pop(380),.35,-.4);p(Z[14]+.42,K.pop(460),.35,.4)
y=K.raum();y=y*.5+v[:,None]*1.0;y*=.9/np.abs(y).max();n=int(.12*SR);y[-n:]*=np.linspace(1,0,n)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,Z)
