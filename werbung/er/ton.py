"""Stimme (Ela, 1,12-fach) und selbst erzeugte Geräusche nach fertig/ton.wav. Bewusst ohne Musik."""
import os,sys,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
SR=K.SR;V=1.12;D=27.8;T=lambda x:x/V;K.start(D);p=K.put
r=subprocess.run(["ffmpeg","-loglevel","error","-i",O+"/stimme/ela.mp3","-af",f"atempo={V},highpass=f=80,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
x=np.frombuffer(r,"<i2").astype(float)/32768
def foto(a):p(max(0,a),K.whoosh(.25,500,5000),.16,0,.1);p(a+.2,K.rausch(.08,300,2500,lambda t:np.exp(-t*60)),.35,0,.1)
def filz(a,n=6):
    for i in range(n):p(a+i*.075,K.rausch(.07,900,4500,lambda t:np.sin(np.pi*t/.07)),.16,.1*(-1)**i,.05)
for a in(5.2,7.7,12.3,15.55,25.68,26.1):foto(T(a))
filz(0,5)
for i in range(4):p(T(8.8)+i*.07,K.tick(900+i*60),.12)            # Waage
t=K.t_(.5);p(T(9.25),np.sin(2*np.pi*(140*t-60*t*t))*np.exp(-t*9),.25)
a=T(23.12);p(a-.03,K.rausch(.16,1200,8000,lambda t:np.exp(-t*18)),.45,0,.2);p(a+.02,K.tritt(),.45,0,.3)   # Gekritzel wird abgerissen, Buch steht da
Y=K.raum()*.4;v=np.zeros(K.N);v[:min(K.N,len(x))]=x[:K.N];v*=.85/np.abs(v).max()
y=Y+v[:,None]+K.flt(K.rg.normal(size=K.N),120,1500)[:,None]*.004;y*=.9/np.abs(y).max()
w=wave.open(O+"/fertig/roh.wav","wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",O+"/fertig/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.82:level=false",O+"/fertig/ton.wav"],check=True)
