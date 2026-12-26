"""python3 ton.py NAME: Stimme (falls vorhanden) und selbst erzeugte Geräusche nach fertig/NAME/ton.wav. Keine Melodien."""
import os,sys,subprocess,wave,re,numpy as np
O=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,O+"/../woche");import klang as K
n=sys.argv[1];F=f"{O}/fertig/{n}";os.makedirs(F,exist_ok=True)
D={'hai':27.8,'fund':22.8,'jahr':27.6,'bon':24,'kamel':25.6}[n];V=1.2 if n in('jahr','hai') else 1;SR=K.SR
def wav(y,f):
    w=wave.open(f,"wb");w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype("<i2").tobytes());w.close()
takt=0
if n=='fund':
    K.start(D);K.beat(0,8.0,126);K.beat(10.16,22.4,126);takt=K.raum()*.17
K.start(D);WEG=[(6.56,6.84),(18.1,19.02),(24.98,25.3),(30.58,32.34)] if n=='hai' else []   # Schnitte in der Aufnahme
zeit=lambda a:(a-sum(min(max(a-u,0),w-u) for u,w in WEG))/V
p=lambda a,x,g=1,pan=0,rev=0:K.put(max(0,zeit(a)),x,g,pan,rev)
blatt=lambda a:(p(a,K.rausch(.3,900,7000,lambda t:np.sin(np.pi*t/.3)**1.5),.3,.1,.1),p(a+.02,K.snap(),.12))
def stift(a,k=3):
    for i in range(k):p(a+i*.09,K.rausch(.08,1500,6000,lambda t:np.sin(np.pi*t/.08)),.14)
def stempel(a):p(a+.1,K.tritt(),.7,0,.2);p(a+.1,K.snap(),.2,0,.2)
if n=='fund':
    p(0,K.pop(300),.4)
    for a in(5.49,6.4,7.05):p(a,K.pop(420),.35)
    for i in range(3):p(8.05+i*.7,K.tick(1500),.35)
    K.einschlag(10.14,.5);stift(10.2,3)
    for a in(12.45,14.3,15.05,15.7,15.9):p(a,K.pop(500),.28)
    stift(16.15,2);p(16.6,K.whoosh(.5),.35)
    for f in(0,.16):t=K.t_(.7);p(17.05+f,(np.sin(2*np.pi*1760*t)+.5*np.sin(2*np.pi*2637*t))*np.exp(-t*8),.09,0,.2)
    for a in(19.92,20.4,20.96):p(a,K.pop(460),.35)
if n=='jahr':
    for a in(6.72,9.2,13.52,16,19.92,22.56,25.12):blatt(a)
    for i in range(6):p(7.5+i*.17,K.tick(2400+150*(i%3)),.1)
    for i in range(3):p(11.7+i*.5,K.tick(1700),.2)
    p(14.4,K.pop(500),.25);p(17.1,K.snap(),.18)
    for i in range(5):p(21+i*.24,K.rausch(.18,2500,9000,lambda t:np.sin(np.pi*t/.18)),.10,.3*(-1)**i)
    t=K.t_(1.4);p(23.5,sum(np.sin(2*np.pi*f*t) for f in(880,1108,1318))*np.exp(-t*3)*np.minimum(1,t/.01),.07,0,.4)
    p(27.2,K.tritt(),.6,0,.3);p(27.15,K.snap(),.2)
if n=='bon':
    s=open(O+'/film.html').read();z=[float(a) for a in re.findall(r"\[(\d*\.?\d+),'",re.search(r"const Z=\[(.*?)\]\];",s,re.S).group(1))]
    for a in z:
        t=K.t_(.17);x=K.rausch(.17,1200,7000,lambda t:(np.sin(2*np.pi*62*t)>0)*1.*np.minimum(1,t/.005))+.5*np.sign(np.sin(2*np.pi*310*t))*(np.sin(2*np.pi*62*t)>0)*.3
        p(a,x*np.minimum(1,(.17-t)/.01),.3,.08,.08)
    for a in(3.9,9.5,15.4,18.4,21):p(a+.14,K.tritt(),.5,0,.2)
    for i in range(3):p(6.9+i*.8,K.tick(1500),.4)
    t=K.t_(.9);p(9.62,(np.sin(2*np.pi*2093*t)+.6*np.sin(2*np.pi*3136*t))*np.exp(-t*6),.16,0,.3)
    p(21.75,K.rausch(.35,1500,9000,lambda t:np.sin(np.pi*t/.35)**.5),.22)
    K.L+=K.flt(K.rg.normal(size=K.N),90,900)[:,None]*.03   # leises Ladenrauschen
if n=='hai':
    p(0,K.tritt(),.5,0,.3);stift(1.3,4)
    t=K.t_(1.1);x=sum(np.sign(np.sin(2*np.pi*f*t))/2 for f in(98,123.5));p(2.7,K.flt(x,60,700)*np.minimum(1,t/.08)*np.minimum(1,(1.1-t)/.2),.28,0,.4)   # Schiffshorn
    K.put(zeit(2.6),K.rausch(3.4,200,1600,lambda t:.5+.5*np.sin(t*2.6)),.10,.1,.2)
    p(6.87,K.pop(300),.4);p(9.68,K.pop(420),.3);p(10.7,K.whoosh(.3),.35);p(13.55,K.snap(),.25);blatt(15.05);p(19.1,K.tritt(),.7,0,.3);p(20.3,K.whoosh(.25),.25);p(20.96,K.pop(320),.4)
    for i in range(7):p(23.3+i*.16,K.pop(140),.35,.2*(-1)**i)
    p(24.4,K.klatsch(),.35,0,.3);K.einschlag(zeit(24.44),.7);p(25.32,K.whoosh(.25),.25);stift(28.3,3);stempel(28.4);p(29.05,K.pop(420),.3);p(32.36,K.whoosh(.3),.3);p(33.7,K.pop(300),.45)
if n=='kamel':
    p(0,K.tritt(),.6,0,.4);p(2.12,K.whoosh(.3),.35);p(2.32,K.tritt(),.4,0,.2);p(3.8,K.pop(300),.4);p(4.32,K.pop(420),.3);p(7.05,K.whoosh(.3),.3);stempel(8.94);p(10.62,K.pop(260),.5);p(11.2,K.whoosh(.35),.35);stempel(13.66);stempel(14.56);p(15.2,K.whoosh(.25,900,6000),.25);stift(16.1,4);p(16.45,K.pop(500),.3)
    t=K.t_(1.6);p(18.58,np.sin(2*np.pi*48*t)*np.exp(-t*2.2),.7,0,.3);p(20.38,K.whoosh(.25),.25);p(22.4,K.pop(420),.35);p(23.4,K.pop(360),.35)
y=K.raum()
if n!='bon':
    r=subprocess.run(["ffmpeg","-loglevel","error","-i",f"{O}/stimme/{n}.mp3","-af",(f"aselect='not({'+'.join(f'between(t,{a},{b})' for a,b in WEG)})',asetpts=N/SR/TB," if WEG else "")+f"atempo={V},highpass=f=80,equalizer=f=3400:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=2","-ar",str(SR),"-ac","1","-f","s16le","-"],capture_output=True,check=True).stdout
    x=np.frombuffer(r,"<i2").astype(float)/32768;v=np.zeros(K.N);v[:min(K.N,len(x))]=x[:K.N];y=y*.36+takt+(v*.85/np.abs(v).max())[:,None]
y*=.9/np.abs(y).max();b=int(.25*SR);y[-b:]*=np.linspace(1,0,b)[:,None];wav(y,F+"/roh.wav")
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",F+"/roh.wav","-af","loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.82:level=false",F+"/ton.wav"],check=True)
