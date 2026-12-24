# python3 -I stimme.py schnitte.json : Phrasen aus stimme/s.wav an die Bildzeiten legen, Musik darunter absenken
import json,sys,wave,numpy as np
SR=48000
def lies(p):
  w=wave.open(p);x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768;return x.reshape(-1,w.getnchannels())
m=lies('ton_roh.wav');S=[lies(f'stimme/{q}.wav').mean(1) for q in('s','s2')];rms=lambda x:np.sqrt((x[np.abs(x)>.02]**2).mean());S[1]*=rms(S[0])/rms(S[1]);N=len(m);v=np.zeros(N)
for a,b,t,q in json.load(open(sys.argv[1])):
  x=S[q][int(max(0,a-.03)*SR):int((b+.08)*SR)].copy();n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
  i=int(t*SR);x=x[:N-i];v[i:i+len(x)]+=x;print(f'{t:5.2f} bis {t+len(x)/SR:5.2f}')
v*=.8/np.abs(v).max()
e=np.convolve((np.abs(v)>.012).astype(float),np.hanning(int(.3*SR))/np.hanning(int(.3*SR)).sum(),'same').clip(0,1)
y=m*(.5*(1-.5*e))[:,None]+v[:,None]*1.05
y=np.tanh(y*1.1)/np.tanh(1.1);y*=.9/np.abs(y).max()
w=wave.open('ton2_roh.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes())
