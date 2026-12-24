# python3 ton.py N : Musik, Geräusche und Stimme zu Film N -> bau/N_roh.wav. Alles selbst erzeugt, keine fremden Musikrechte
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import json,sys,wave,numpy as np
SR=48000;NR=int(sys.argv[1]);Z=json.load(open(f'bau/{NR}.json'));c=Z['c'];D=Z['D']
N=int(SR*D);rg=np.random.default_rng(7);L=np.zeros((N,2));H=np.zeros((N,2))
t_=lambda d:np.arange(int(d*SR))/SR
def flt(x,lo,hi):
  X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4);return np.fft.irfft(X*g,len(x))
def put(at,x,g=1,pan=0,rev=0,peak=False):
  i=int(at*SR)-(int(np.argmax(np.abs(x))) if peak else 0)
  if i<0:x=x[-i:];i=0
  x=x[:N-i]*g;st=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.414;L[i:i+len(x)]+=st;H[i:i+len(x)]+=st*rev
hz=lambda m:440*2**((m-69)/12)
def pluck(m,d=1.1,b=5):
  t=t_(d);f=hz(m);return sum(np.sin(2*np.pi*f*n*t*(1+.0004*n*n))*np.exp(-t*(b+n*3.2))/n**1.5 for n in range(1,7))*np.minimum(1,t/.003)
def pad(m,d):
  t=t_(d);f=hz(m);x=sum(np.sin(2*np.pi*f*n*(1+c)*t+n*c*900)/n**2 for n in(1,2,3,4) for c in(-.0025,0,.0025));return x*np.minimum(1,t/.35)*np.minimum(1,(d-t)/.5)/3
def bass(m,d):
  t=t_(d);f=hz(m);x=np.tanh(1.6*(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)));return x*np.minimum(1,t/.006)*np.exp(-t*1.6)*np.minimum(1,(d-t)/.04)
def kick():
  t=t_(.36);return np.sin(2*np.pi*(46*t+ (150-46)/38*(1-np.exp(-38*t))))*np.exp(-t*10)+.15*rg.normal(size=len(t))*np.exp(-t*400)
def rausch(d,lo,hi,env):
  t=t_(d);return flt(rg.normal(size=len(t)),lo,hi)*env(t)
hat=lambda:rausch(.07,7000,15000,lambda t:np.exp(-t*85))
snap=lambda:rausch(.2,1100,6500,lambda t:np.exp(-t*26)+.6*np.exp(-((t-.012)/.004)**2))
tick=lambda f=2100:np.sin(2*np.pi*f*t_(.05))*np.exp(-t_(.05)*130)+.3*rausch(.05,2500,9000,lambda t:np.exp(-t*300))
def whoosh(d,lo=300,hi=2600):return rausch(d,lo,hi,lambda t:np.sin(np.pi*(t/d)**.8)**2.2)
def pop(f=420):
  t=t_(.13);return np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*34)*np.minimum(1,t/.002)

def satt(x,g):return np.tanh(x*g)/np.tanh(g)
def tritt():
  t=t_(.3);return satt(np.sin(2*np.pi*(47*t+(210-47)/45*(1-np.exp(-45*t))))*np.exp(-t*8.5)+.25*rg.normal(size=len(t))*np.exp(-t*500),2.6)
def wumm(m,d):
  t=t_(d);f=hz(m);x=sum(np.sin(2*np.pi*f*n*(1+q)*t)/n for n in(1,2,3,4,5) for q in(-.004,.004));return satt(x*.6,2.2)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03)
def klatsch():
  x=rausch(.22,900,7500,lambda t:np.exp(-t*24));t=t_(.22);return x*(1+1.2*np.exp(-((t-.011)/.004)**2)+1.2*np.exp(-((t-.023)/.004)**2))
GR={1:33,2:31,3:35}[(NR+1)//2]
def beat(A,B,bpm):
  "Treibender Beat ohne Melodie: Kick, Bass auf den Zwischenschlägen, Klatscher, Hi-Hats"
  b=60/bpm;i=0
  while A+i*b<B-.05:
    a=A+i*b;T=i//8%4;m=GR+(0,0,3,-2)[T];voll=i%16<15
    if voll:put(a,tritt(),.62)
    if i%2:put(a,klatsch(),.20,0,.25)
    for q,g in((.25,.6),(.5,1),(.75,.8)):
      if a+q*b<B-.02:put(a+q*b,wumm(m+(12 if i%4==3 and q==.75 else 0),b*.22),.15*g)
    for q,g in((0,.35),(.25,.5),(.5,1),(.75,.6)):
      if a+q*b<B:put(a+q*b,hat(),.13*g,.3*(-1)**i)
    i+=1
def einschlag(a,g=1):put(a,tritt(),.8*g,0,.5);put(a,rausch(.8,1800,12000,lambda t:np.exp(-t*7)),.10*g,0,.5);t=t_(.9);put(a,np.sin(2*np.pi*(38*t+30/5*(1-np.exp(-5*t))))*np.exp(-t*4),.45*g)
bpm={1:138,2:132,3:142}[(NR+1)//2]
fr=(c.get('du') or c.get('frage2') or c.get('frage') or c.get('w3'))[1]+.1;an=(c.get('fehler') or c['antwort'])[0];cta=c['k'][1]+.4;d0=c['z1'][0]
einschlag(0);beat(.0,fr,bpm);beat(an,cta-.2,bpm)
# Uhr: Ticken, dann Anlauf und Treffer
s=(an-fr)/3
for i in range(3):put(fr+i*s,tick(1500+i*220),.26,0,.6);put(fr+i*s+s/2,tick(1150),.10,0,.5)
if 'stopp' in c:einschlag(c['hook'][0]-.03,1.1)
put(an-.6,rausch(.58,500,5200,lambda t:(t/.58)**2.6),.13,0,.3)
einschlag(an)
for i,m in enumerate((88,95)):put(an+.02+i*.08,pluck(m,.5,9),.13,0,.4)
# Szenenwechsel
for n in('regel','danach','x','y','satz' if NR==2 else 'x','frage' if NR in(3,4) else 'x'):
  if n in c:put(c[n][0]-.02,whoosh(.55,200,2300),.12,0,.3,True)
if NR<3:
  A,B=(c['hook'][0],c['satz'][0]-.1) if NR==1 else c['satz'];t=t_(B-A);v=np.abs(np.cos((t+A)*47)*.7+np.cos((t+A)*83)*.5);put(A,flt(rg.normal(size=len(t)),1500,6500)*(.15+v)*np.minimum(1,t/.02)*np.minimum(1,(B-A-t)/.03),.07,-.1,.25)
  for d in(0,.35):t=t_(.42);put(an+d,flt(rg.normal(size=len(t)),1100,4800)*np.exp(-((t-.16)/.12)**2),.2,-.2,.2)
if NR in(5,6):
  for w in('w1','w2'):put(c[w][0]+.49,pop(150),.4,0,.3);put(c[w][0],pop(420),.22,.2,.3)
  put(c['w3'][0],pop(480),.26,.2,.3)
if NR in(3,4):
  for q in(c['frage'][0]+.3,c['frage2'][0]):put(q,pop(430),.28,.2,.3)
if NR==3:put(c['a'][1]-.25,pop(260),.34,.2,.3);put(c['c'][0]+.5,kick(),.4,0,.4);put(c['y2'][0],kick(),.4,0,.4)
if NR==4:
  for i,m in enumerate((86,93)):put(c['a2'][0]+i*.09,pluck(m,1.2,3),.10,.3,.8)
  put(c['c2'][0],pop(400),.3,-.2,.3)
if NR==2:put(.0,whoosh(.7,120,900),.16,-.4,.2)
# Schluss
put(cta-.02,rausch(.5,500,6000,lambda t:(t/.5)**2.4),.11,0,.3,True);put(cta,kick(),.6,0,.5)
einschlag(cta)
put(c['k'][0],pop(440),.32,0,.4);put(c['k'][0],kick(),.35,0,.4)
put(c.get('du1',c['z1'])[0]-.1,whoosh(.6,200,2300),.13,0,.3,True);put(c.get('du1',c['z1'])[0],kick(),.45,0,.5)
if NR==4:put(c['z2'][0]+.75,tick(1700),.3,0,.3)
if NR==3:put(c['z2'][0]+1,tick(900),.3,.3,.4)
if NR==5:put(c['z1'][0]+2.55,rausch(.7,300,3500,lambda t:np.exp(-t*7)*np.minimum(1,t/.02)),.3,.2,.6)
if NR==6:put(c['z1'][0]+.9,pluck(45,1,6),.3,0,.5)
# Raum
n=int(1.5*SR);ir=np.stack([flt(rg.normal(size=n),250,6500)*np.exp(-np.arange(n)/SR*4.4) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0));F=2**21
Y=L+.5*np.stack([np.fft.irfft(np.fft.rfft(H[:,q],F)*np.fft.rfft(ir[:,q],F),F)[:N] for q in(0,1)],1)
Y=np.tanh(Y/np.abs(Y).max()*1.7)/np.tanh(1.7)*.89
# Stimme an die Bildzeiten legen, Musik darunter absenken
w=wave.open(f'bau/{NR}_stimme.wav');x0=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768;v=np.zeros(N)
for a,b,t in Z['s']:
  x=x0[int(max(0,a-.03)*SR):int((b+.07)*SR)].copy();n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);i=int(max(0,t-.03)*SR);x=x[:N-i];v[i:i+len(x)]+=x
v*=.8/np.abs(v).max();h=np.hanning(int(.3*SR));F=2**21;e=np.roll(np.fft.irfft(np.fft.rfft((np.abs(v)>.012).astype(float),F)*np.fft.rfft(h/h.sum(),F),F),-len(h)//2)[:N].clip(0,1)
y=Y*(.5*(1-.5*e))[:,None]+v[:,None]*1.05;y=np.tanh(y*1.1)/np.tanh(1.1);y*=.9/np.abs(y).max();f=int(.3*SR);y[-f:]*=np.linspace(1,0,f)[:,None]
w=wave.open(f'bau/{NR}_roh.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes())
