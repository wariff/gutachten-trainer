"""Klangbausteine, alles selbst erzeugt, keine fremden Musikrechte. start(D) legt einen leeren Film an."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
SR=48000;rg=np.random.default_rng(7)
def start(d,grundton=33):
  global N,L,H,GR
  N=int(SR*d);L=np.zeros((N,2));H=np.zeros((N,2));GR=grundton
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
def raum():
  n=int(1.5*SR);ir=np.stack([flt(rg.normal(size=n),250,6500)*np.exp(-np.arange(n)/SR*4.4) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0));F=2**int(np.ceil(np.log2(N+n)))
  Y=L+.5*np.stack([np.fft.irfft(np.fft.rfft(H[:,q],F)*np.fft.rfft(ir[:,q],F),F)[:N] for q in(0,1)],1);return np.tanh(Y/np.abs(Y).max()*1.7)/np.tanh(1.7)*.89
