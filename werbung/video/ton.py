import numpy as np, wave
SR=48000;D=25.5;N=int(SR*D);rg=np.random.default_rng(7);L=np.zeros((N,2));H=np.zeros((N,2))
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
# --- Papier: Stiftkratzen folgt der Schreibbewegung, Wochen ticken
for a,b in[(-.12,.5),(.6,1.2)]:
  a0=max(a,0);t=t_(b-a0);T=t+a0;v=np.abs(np.cos(T*47)*.7+np.cos(T*83)*.5);put(a0,flt(rg.normal(size=len(t)),1500,6500)*(.15+v)*np.minimum(1,t/.02)*np.minimum(1,(b-a0-t)/.03),.075,-.1,.25)
put(0,rausch(4.3,80,420,lambda t:np.minimum(1,t/.4)*np.minimum(1,(4.3-t)/.5)),.02,0,.3)
put(1.2,pop(170),.5,0,.4);put(1.2,kick(),.28,0,.3);put(1.55,whoosh(.5),.10,-.3,.3,True)
for i,a in enumerate([2,2.25,2.5,2.7,2.87,3.02]):put(a+.04,tick(1500+i*130),.13+.02*i,(-1)**i*.35,.6);put(a+.04,kick(),.12+.035*i,0,.3)
put(3.32,pluck(50,2.2,1.7),.13,0,.9);put(3.32,pluck(57,2.2,1.7),.07,.2,.9)
x=rausch(.62,500,5200,lambda t:(t/.62)**2.6);put(3.84,x,.15,0,.3)      # Anlauf, kurz Stille, Treffer
# --- Treibender Beat ohne Melodie
def satt(x,g):return np.tanh(x*g)/np.tanh(g)
def tritt():
  t=t_(.3);return satt(np.sin(2*np.pi*(47*t+(210-47)/45*(1-np.exp(-45*t))))*np.exp(-t*8.5)+.25*rg.normal(size=len(t))*np.exp(-t*500),2.6)
def wumm(m,d):
  t=t_(d);f=hz(m);x=sum(np.sin(2*np.pi*f*n*(1+q)*t)/n for n in(1,2,3,4,5) for q in(-.004,.004));return satt(x*.6,2.2)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03)
def klatsch():
  x=rausch(.22,900,7500,lambda t:np.exp(-t*24));t=t_(.22);return x*(1+1.2*np.exp(-((t-.011)/.004)**2)+1.2*np.exp(-((t-.023)/.004)**2))
GR=33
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
einschlag(0);beat(0,3.3,132);einschlag(4.5);beat(4.5,20.3,132);einschlag(20.5);beat(20.5,25.2,132)
# --- Klänge zum Bild
put(4.5,kick(),.5,0,.5);put(4.5,rausch(1.3,2500,12000,lambda t:np.exp(-t*4.2)),.09,0,.7)
put(6.3,whoosh(.5),.11,.3,.2,True)
t=t_(.42);put(6.5,flt(rg.normal(size=len(t)),1100,4800)*np.exp(-((t-.16)/.12)**2),.2,-.2,.2)   # Rotstift
put(6.52,pop(210),.34,0,.3)
for i in range(16):put(7.0+i*.05+(.18 if i>5 else 0),tick(2600+37*(i*7%5)),.022,.2*(-1)**i,.2)
for a in(9.5,15.25,18.2):put(a,whoosh(.62,200,2200),.14,0,.3,True)
for a,f in[(10,400),(11.05,560),(11.8,400),(13,560),(13.75,430)]:put(a+.02,pop(f),.30,-.25 if f<500 else .3,.35)
for i in range(18):put(15.4+i*.062+(.1 if i>=3 else 0)+(.1 if i>=13 else 0),tick(2300+53*(i*5%7)),.034,.25*(-1)**i,.2)
for i,m in enumerate([74,78,81]):put(16.95+i*.07,pluck(m,1.6,3),.13,0,.8)
for i in range(18):put(18.4+i*.028,tick(1300+i*70),.045,i/9-1,.25)
for i,m in enumerate([69,74,78]):put(19.05+i*.07,pluck(m,1.3,4),.10,.2*(i-1),.6)
put(20.42,rausch(.5,500,6000,lambda t:(t/.5)**2.4),.13,0,.3,True)
put(20.5,kick(),.62,0,.5)
for i,m in enumerate([81,86]):put(21.12+i*.14,pluck(m,1.7,3),.07,.3*(-1)**i,.9)
for a in(21.6,23.25):einschlag(a,.6)
# --- Raum
n=int(1.7*SR);ir=np.stack([flt(rg.normal(size=n),250,6500)*np.exp(-np.arange(n)/SR*4.2) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0));F=2**21
W=np.stack([np.fft.irfft(np.fft.rfft(H[:,c],F)*np.fft.rfft(ir[:,c],F),F)[:N] for c in(0,1)],1)
Y=L+W*.55;Y[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None];f=int(.35*SR);Y[-f:]*=np.linspace(1,0,f)[:,None]**1.5
Y=np.tanh(Y/np.abs(Y).max()*1.7)/np.tanh(1.7)*.89
w=wave.open('ton_roh.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((Y*32767).astype('<i2').tobytes())
for i in range(25):print(i,round(20*np.log10(np.sqrt((Y[i*SR:(i+1)*SR]**2).mean())+1e-9),1),end=' | ')
