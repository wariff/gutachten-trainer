import numpy as np, wave
SR=48000;D=23.0;N=int(SR*D);rg=np.random.default_rng(7);L=np.zeros((N,2));H=np.zeros((N,2))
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
# --- Musik ab 4.5: 120 BPM, D-Dur
A=4.5;C=[(47,[59,62,66,69]),(43,[59,62,66,67]),(50,[57,62,66,69]),(45,[57,61,64,69])]
pump=np.ones(N)
def K(a,g=.62):
  put(a,kick(),g);i=int(a*SR);n=int(.3*SR);e=1-.5*np.exp(-np.arange(n)/SR*11);m=min(n,N-i);pump[i:i+m]=np.minimum(pump[i:i+m],e[:m])
mus=np.zeros((N,2));Ls=L.copy();Hs=H.copy();L[:]=0;H[:]=0
for b in range(8):
  a=A+b*2;ba,ch=C[b%4];ruhig=b in(2,)
  for m in ch:put(a,pad(m,2.35),.034,(m%3-1)*.5,.6)
  for q,d in[(0,.7),(.75,.22),(1.25,.5)]:put(a+q,bass(ba-12 if ba>45 else ba,d),.17)
  pat=[0,2,1,3,2,1,3,2]
  for i,p in enumerate(pat):
    if ruhig and i%2:continue
    put(a+i*.25,pluck(ch[p]+12,.9,6),.05*(1 if i%2==0 else .7),(-1)**i*.45,.55)
Mu=L.copy();Mh=H.copy();L[:]=Ls;H[:]=Hs
for b in range(8):
  a=A+b*2
  for i in range(4):
    if not(b==7 and i>1):K(a+i*.5,.42 if b in(2,) else .56)
    put(a+i*.5+.25,hat(),.10,.25)
  if b not in(2,):
    for q in(.5,1.5):put(a+q,snap(),.10,-.1,.35)
L+=Mu*pump[:,None];H+=Mh*pump[:,None]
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
for m in(38,50,57,62,66,69,74):put(20.5,pluck(m,2.5,1.5),.085,(m%5-2)*.2,.8);
for m in(62,66,69):put(20.5,pad(m,2.5),.05,0,.6)
for i,m in enumerate([81,86]):put(21.12+i*.14,pluck(m,1.7,3),.07,.3*(-1)**i,.9)
# --- Raum
n=int(1.7*SR);ir=np.stack([flt(rg.normal(size=n),250,6500)*np.exp(-np.arange(n)/SR*4.2) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0));F=2**21
W=np.stack([np.fft.irfft(np.fft.rfft(H[:,c],F)*np.fft.rfft(ir[:,c],F),F)[:N] for c in(0,1)],1)
Y=L+W*.55;Y[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None];f=int(.35*SR);Y[-f:]*=np.linspace(1,0,f)[:,None]**1.5
Y=np.tanh(Y/np.abs(Y).max()*1.7)/np.tanh(1.7)*.89
w=wave.open('ton_roh.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((Y*32767).astype('<i2').tobytes())
for i in range(23):print(i,round(20*np.log10(np.sqrt((Y[i*SR:(i+1)*SR]**2).mean())+1e-9),1),end=' | ')
