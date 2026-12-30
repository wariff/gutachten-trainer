"""Stimme geschnitten, Musik: Grieg, In der Halle des Bergkönigs (gemeinfrei), selbst gespielt und beschleunigt. Schreibt fertig/ton.wav und fertig/zeiten.js."""
import os,sys,json,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;V=1.06
ff=lambda ein,f,inp=None:np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error",*ein,"-af",f,"-ar",str(SR),"-ac","1","-f","f64le","-"],input=inp,capture_output=True,check=True).stdout,"<f8")
x=ff(["-i",O+"/stimme/lars.mp3"],"highpass=f=80,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2");x=x/np.abs(x).max()
A=[];t=.05
def seg(a,b,p):
    global t;A.append((a,b,round(t,3)));t+=(b-a)/V+p
seg(.05,.98,.06);seg(1.12,2.68,.04);seg(2.7,4.3,.06);seg(4.38,5.3,0)          # 0 bereit, 1 links, 2 rechts, 3 los
G0=round(t-.25,3);tk=[1.8,1.7,1.58,1.46,1.36,1.28];T=[G0]                      # Takte werden kürzer
for d in tk:T.append(round(T[-1]+d,3))
t=T[6]+.55;seg(6.0,6.9,.25);seg(7.33,10.66,.12);seg(10.76,14.38,.3);seg(14.46,15.46,.1);seg(15.5,17.0,0)   # 4 verkrampft, 5 dann, 6 Adresse, 7 letzter Satz, 8 Frage
D=round(t+1.5,1);K.start(D);v=np.zeros(K.N)
for a,b,z in A:
    y=ff(["-f","f64le","-ar",str(SR),"-ac","1","-i","-"],"atempo=%s"%V,x[int(a*SR):int(b*SR)].tobytes()).copy();n=int(.008*SR);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(z*SR);y=y[:K.N-i];v[i:i+len(y)]+=y
hu=[round(float(min(1,np.sqrt(np.mean(v[int(i*SR/30):int((i+1)*SR/30)]**2))*4.5)),2) for i in range(int(D*30))]
open(F+"/zeiten.js","w").write("const DAUER=%s,V=%s,A=%s,T=%s,HU=%s;"%(D,V,json.dumps(A),json.dumps(T),json.dumps(hu)))
p=lambda a,s,g=1,pan=0,rev=0:K.put(max(0,a),s,g,pan,rev)
M=[[(0,47),(1,49),(2,50),(3,52),(4,54),(5,50),(6,54)],[(0,53),(1,49),(2,53),(4,52),(5,48),(6,52)],[(0,47),(1,49),(2,50),(3,52),(4,54),(5,50),(6,54),(7,59)],[(0,57),(1,54),(2,50),(3,54),(4,57)]]
def takt(a,d,m,g=1,h=0,schlag=True):
    e=d/8
    for i,n in M[m%4]:p(a+i*e,K.pluck(n+12+h,.5,7),.34*g,-.15,.15);p(a+i*e,K.pluck(n+h,.5,6),.28*g,.15,.1)
    for q in range(4):
        if schlag:p(a+q*2*e,K.kick(),.42*g)
        p(a+(q*2+1)*e,K.pluck(47 if m%4!=3 else 50,.18,14),.2*g,.3);p(a+(q*2+1)*e,K.hat(),.10*g,.3)
b0=(G0)/3
for i in range(3):takt(i*b0,b0,i,.33,0,False)
for i,d in enumerate(tk):takt(T[i],d,i,.8+.05*i,12 if i>3 else 0)
for i in range(1,7):                                                          # Satz trifft die Linie: Zeh knackt
    L=i in(1,3,5);p(T[i],K.pop(520 if L else 390),.6,-.4 if L else .4,.1);p(T[i]+.05,K.snap(),.4,-.4 if L else .4,.15)
K.einschlag(T[6],.35);p(A[4][2]-.25,K.wumm(35,.3),.15)
z=A[5][2]
for i in range(9):p(z+.5+i*.115,K.tick(700+i*90),.3,-.3)
p(z+2.55/V,K.pop(260),.5,.3);p(A[6][2]-.1,K.whoosh(.35),.35)
for i in range(3):p(A[6][2]+1.4/V+i*.32,K.rausch(.24,2500,7000,lambda q:np.sin(np.pi*q/.24)*(.6+.4*np.sin(q*150))),.13,.3)
q=K.t_(D-A[7][2]);n=len(q);trem=(np.sin(2*np.pi*123.5*q)+.6*np.sin(2*np.pi*130.8*q)+.4*np.sin(2*np.pi*247*q))*(.6+.4*np.sin(2*np.pi*11*q))*np.linspace(.25,1,n);p(A[7][2],trem,.085,0,.2)
for i in range(4):p(A[8][2]+1.5/V+.1+i*.33,K.tick(1500 if i%2 else 1200),.35)
y=K.raum();y=y*.62+v[:,None]*.85;y*=.9/np.abs(y).max();b=int(.12*SR);y[-b:]*=np.linspace(1,0,b)[:,None]
w=wave.open(F+"/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,volume=0.3dB,alimiter=limit=0.76:level=false",F+"/ton.wav"],check=True)
print("Dauer",D,[z for *_,z in A],T)
