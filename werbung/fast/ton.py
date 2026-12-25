"""Mischt Kommentator und Stadion nach fertig/ton.wav (25,5 s). Der Aufschrei im Stadion liegt auf der Note bei 11,9 s."""
import subprocess,wave,numpy as np,os
O=os.path.dirname(os.path.abspath(__file__));SR=48000;N=int(25.5*SR)
def lade(n,f):
    r=subprocess.run(["ffmpeg","-loglevel","error","-i",f"{O}/stimme/{n}.mp3","-af",f,"-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(r,"<i2").astype(float)/32768
v=lade("kommentar","highpass=f=150,lowpass=f=9000,acompressor=threshold=-24dB:ratio=4:attack=4:release=120:makeup=3")
s=lade("stadion","anull");y=np.zeros(N)
m=s[int(.6*SR):int(4.6*SR)];b=int(.8*SR);r=np.linspace(0,1,b)   # Gemurmel in Schleife, danach Aufschrei
def dazu(x,a,g):
    j=int(a*SR);x=x[:N-j];y[j:j+len(x)]+=x*g
mm=m.copy();mm[:b]*=r;mm[-b:]*=r[::-1]
for i in range(3):dazu(mm,i*3.2,1.9)
e=s[int(4.2*SR):].copy();e[:b]*=r;dazu(e,11.75-.95,1.7)
def tipp(a):
    t=np.arange(int(.03*SR))/SR;dazu(np.sin(2*np.pi*1300*t)*np.exp(-t*220),a,.25)
tipp(8.9)
v*=.8/np.abs(v).max();dazu(v,0,1.0)
y=np.tanh(y*1.1);y*=.9/np.abs(y).max()
w=wave.open(O+"/fertig/roh.wav","wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype("<i2").tobytes());w.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",O+"/fertig/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=14,aresample=48000,alimiter=limit=0.82:level=false","-ac","2",O+"/fertig/ton.wav"],check=True)
