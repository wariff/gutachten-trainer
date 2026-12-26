"""Stimme (Lars) und selbst erzeugte Geräusche nach fertig/ton.wav. Keine Musik."""
import os,sys,subprocess,wave,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
F=O+"/fertig";os.makedirs(F,exist_ok=True);SR=K.SR;K.start(24)
def wav(y,f):
    w=wave.open(f,"wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,a),x,g,pan,rev)
def karton(a,g,pan):
    t=K.t_(.16);p(a,np.sin(2*np.pi*(95*t+3*(1-np.exp(-40*t))))*np.exp(-t*30),.55*g,pan,.12);p(a,K.rausch(.12,250,2600,lambda t:np.exp(-t*45)),.45*g,pan,.12)
for i in range(9,45):karton(.12+(i-9)*.085,.7+.3*(i%3)/2,(i%9-4)*.09)
K.einschlag(3.13,.4)
for a in(5.2,5.68,6.24):p(a,K.pop(380),.45)
p(7.15,K.klatsch(),.35,0,.2)
t=K.t_(1.3);p(8.54,K.flt(np.sign(np.sin(2*np.pi*(62*t-9*t*t))),50,420)*np.minimum(1,t/.1)*np.minimum(1,(1.3-t)/.3),.22,-.1,.1)   # Motor
p(9.7,K.rausch(.35,900,3000,lambda t:np.sin(np.pi*t/.35)),.14)
p(11.12,K.whoosh(.25),.25);p(12.48,K.pop(560),.5);p(12.76,K.whoosh(.25),.35);p(14.18,K.tritt(),.8,0,.3);p(14.22,K.rausch(.2,1500,6000,lambda t:np.sin(np.pi*t/.2)),.15)
p(14.8,K.whoosh(.6,300,1500),.25);p(16.2,K.tritt(),.6,0,.2);p(16.2,K.snap(),.2,0,.2);p(16.64,K.whoosh(.2),.25)
for f in(0,.12):
    t=K.t_(.5);p(17.36+f,(np.sin(2*np.pi*1960*t)+.5*np.sin(2*np.pi*2950*t))*np.exp(-t*10),.10,0,.2)
p(18.6,K.whoosh(.25),.3);p(19.5,K.whoosh(1.9,250,1200),.18)
for i in range(3):karton(21.6+i*.07,.4,.3)
p(21.62,K.pop(300),.45)
y=K.raum();r=subprocess.run(["ffmpeg","-loglevel","error","-i",O+"/stimme/knast.mp3","-af","highpass=f=80,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
x=np.frombuffer(r,"<i2").astype(float)/32768;v=np.zeros(K.N);v[:min(K.N,len(x))]=x[:K.N];y=y*.34+(v*.85/np.abs(v).max())[:,None]
y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None];wav(y,F+"/roh.wav")
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True)
