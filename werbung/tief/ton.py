"""Zwei Aufnahmen zu einem Gespräch geschnitten, Zupfmusik und Geräusche selbst erzeugt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.12
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
X={}
for w,f in(("k","lars"),("s","ela")):
    x=ff(["-i",O+"/stimme/%s.mp3"%f],"highpass=f=80,acompressor=threshold=-24dB:ratio=3:attack=5:release=90:makeup=2");X[w]=x/np.abs(x).max()
# (wer, von, bis, Pause danach): k = Giraffe, s = Affe
S=[("s",.04,1.97,.1),("k",.05,1.27,.1),("s",2.18,3.12,.08),("k",1.48,3.98,.08),("s",3.31,4.64,.08),("k",4.16,7.55,.08),("s",4.77,6.08,.14),("k",7.71,10.29,2.75),("s",6.62,8.34,.35),("k",10.37,14.28,.3),("s",8.42,9.36,.3),("k",14.41,15.2,0)]
A=[];t=.03
for w,a,b,p in S:A.append((a,b,round(t,3)));t+=(b-a)/V+p
E7=A[7][2]+(S[7][2]-S[7][1])/V;SP=round(E7+.2,3);PL=round(SP+.55,3)      # Absprung, Aufschlag
D=round(t+2.5,1);K.start(D);v={"k":np.zeros(K.N),"s":np.zeros(K.N)}
for j,((w,*_),(a,b,z)) in enumerate(zip(S,A)):
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],("atempo=%s"%V)+(",lowpass=f=2600,tremolo=f=9:d=.25" if j==8 else ""),X[w][int(a*SR):int(b*SR)].tobytes()).copy()
    r=np.sqrt(np.mean(y[np.abs(y)>.02]**2));y*=np.clip(.2/r,.6,2.4);n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);y=y[:K.N-i];v[w][i:i+len(y)]+=y
hu={w:[round(float(min(1,np.sqrt(np.mean(q[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))] for w,q in v.items()}
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,SP=%s,PL=%s,A=%s,HU=%s;"%(D,V,SP,PL,json.dumps(A),json.dumps(hu)))
p=lambda a,s,g=1,pan=0,rev=0:K.put(max(0,a),s,g,pan,rev);Z=[z for *_,z in A];b=60/116
AK=((48,64,67,72),(45,60,64,69),(50,65,69,74),(43,59,65,71))                     # C Am Dm G7
def zupf(a,e,g=1,voll=True):
    i=0
    while a+i*b/2<e-.05:
        u=a+i*b/2;B,*ak=AK[i//8%4];j=i%8
        if j in(0,4):p(u,K.pluck(B if j==0 else B-5,.45,6),.42*g)
        if j%2:
            for q,m in enumerate(ak):p(u+q*.006,K.pluck(m,.18,16),.15*g,.25*(q-1),.12)
        if voll:
            if j%2:p(u,K.tick(1500),.12*g,.3,.1)
            if j in(0,4):p(u,K.kick(),.26*g)
            if j in(2,6):p(u,K.hat(),.1*g,-.2)
        i+=1
def blubb(a,n,g=1,d=.11):
    for i in range(n):p(a+i*d+(i*7%5)*.013,K.pop(260+(i*97)%340),.3*g,.5*(-1)**i,.3)
def platsch(a,g=1):p(a,K.rausch(.7,300,7000,lambda u:np.exp(-u*6)),.85*g,-.1,.25);p(a,K.wumm(48,.5),.4*g);p(a+.12,K.rausch(.5,1500,9000,lambda u:np.exp(-u*7)),.3*g,.2,.3)
p(0,K.pop(520),.3);zupf(0,Z[7]);K.einschlag(Z[7]+(9.79-7.71)/V,.35)
q=K.t_(.5);p(SP,np.sin(2*np.pi*(420*q+700*q*q))*np.sin(np.pi*q/.5)*.5,.22,-.2,.15)        # Sprung
platsch(PL);L=Z[8]-PL
q=K.t_(L);p(PL+.1,np.sin(2*np.pi*(190*q-26*q*q))*np.minimum(1,q*4)*np.minimum(1,(L-q)*5)*.4,.24,0,.3)  # sinkt und sinkt
for i in range(10):p(PL+.25+i*(L-.35)/10,K.tick(700-i*38),.5,.2,.2)                   # jeder Meter tickt
blubb(PL+.2,16,.9,.12);p(Z[8]-.1,K.wumm(36,.5),.45);blubb(Z[8]+.1,9,.5,.17)
p(Z[9]-.32,K.whoosh(.34),.4)
zupf(Z[9]+.05,Z[10]-.1,.75,False);p(Z[9]+(11.95-10.37)/V,K.pop(700),.35)
platsch(Z[10]-.2,.55);platsch(Z[10]+.45,.35);p(Z[11]+.72,K.tritt(),.3)
u=Z[11]+.85;zupf(u,D,.9);p(u,K.pop(520),.35);p(u+.3,K.pop(620),.35);blubb(u+.2,6,.3,.25)
y=K.raum();y=y*.5+(v["k"]+v["s"])[:,None];y*=.9/np.abs(y).max();n=int(.12*SR);y[-n:]*=np.linspace(1,0,n)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,"Sprung",SP,PL,Z)
