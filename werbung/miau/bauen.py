"""Katzenvideo kippt ins Gutachten. python3 bauen.py [probe s s ...]"""
import subprocess, sys, math, random, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H,F=1080,1920,30
START=55.62; T_CUT=6.2; T_STILL=11.4; ENDE=15.0
SER='/usr/share/fonts/truetype/liberation/LiberationSerif-%s.ttf'
INT='/usr/share/fonts/opentype/inter/Inter-%s.otf'
def fo(p,n): return ImageFont.truetype(p,n)
ZEILEN=[("b","A. Eigentum an der neuen Katze"),("","K könnte gem. § 950 Abs. 1 S. 1 BGB"),("","Eigentum an der Katze erworben haben."),
("b","I. Neue bewegliche Sache"),("","Fraglich ist, ob eine Katze eine Sache ist."),("","Gem. § 90a S. 1 BGB sind Tiere keine Sachen."),
("","Allerdings sind gem. § 90a S. 3 BGB die für"),("","Sachen geltenden Vorschriften entsprechend"),("","anzuwenden."),
("b","II. Verarbeitung oder Umbildung"),("","Fraglich ist, ob das Verschmelzen zweier"),("","Katzen eine Umbildung darstellt."),
("","Fraglich ist, ob die Katze neu ist."),("","Fraglich ist, wer Hersteller ist."),("","Fraglich ist, ob die Katze das fraglich findet."),
("","Fraglich ist, ob"),("","Fraglich ist"),("","Fraglich"),("","Fraglich"),("","Fraglich")]
SW,ZH=1240,92
def seite(n):
    """Blatt mit den ersten n Zeichen"""
    im=Image.new('RGB',(SW,2300),(250,249,245)); d=ImageDraw.Draw(im); y=150
    for art,t in ZEILEN:
        if n<=0: break
        s=t[:int(n)]; f=fo(SER%('Bold' if art else 'Regular'),49)
        if s.startswith('Fraglich'):
            w=d.textlength(s[:8],font=f); d.rectangle((92,y+6,104+w,y+66),fill=(255,226,92))
        d.text((98,y),s,font=f,fill=(22,22,26)); 
        if n<len(t): x=98+d.textlength(s,font=f); d.rectangle((x+4,y+6,x+9,y+62),fill=(22,22,26))
        n-=len(t); y+=ZH
    return im,y
def beschriftung():
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); f=fo(INT%'Bold',54)
    for i,t in enumerate(["kurz Katzenvideos,","um von Jura abzuschalten"]):
        d.text((500,300+i*70),t,font=f,fill='white',anchor='mm',stroke_width=6,stroke_fill='black')
    return im
def lesen(ss,n):
    r=subprocess.run(['ffmpeg','-v','error','-ss',str(ss),'-i','quelle.mp4','-frames:v',str(n),'-r',str(F),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.uint8).reshape(-1,H,W,3)
def kamera(im,z,dx,dy,rot,cx=.5,cy=.5,rand=(0,0,0)):
    w,h=im.size; a=math.radians(rot); c,s=math.cos(a)/z,math.sin(a)/z
    X,Y=cx*w+dx,cy*h+dy
    return im.transform((W,H),Image.AFFINE,(c,s,X-c*W/2-s*H/2,-s,c,Y+s*W/2-c*H/2),Image.BICUBIC,fillcolor=rand)
def spalten(a,k):
    k=int(k)
    if k<1: return a
    b=a.copy(); b[:,k:,0]=a[:,:-k,0]; b[:,:-k,2]=a[:,k:,2]; return b
def streifen(a,rng,st):
    b=a.copy()
    for _ in range(int(st*9)):
        y=rng.randrange(0,H-90); h=rng.randrange(10,90); b[y:y+h]=np.roll(a[y:y+h],rng.randint(-int(150*st)-1,int(150*st)+1),axis=1)
    return b
def bild(i,kz,neu,txt):
    t=i/F; rng=random.Random(i)
    if t>=T_STILL:
        im=Image.fromarray(neu); u=t-T_STILL; im=kamera(im,1+.02*u,0,0,0)
        d=ImageDraw.Draw(im); f=fo(INT%'Bold',60)
        for j,l in enumerate(["Fraglich ist,","wem die neue Katze gehört."]):
            if u>.5+j*.55: d.text((500,300+j*78),l,font=f,fill='white',anchor='mm',stroke_width=6,stroke_fill='black')
        return np.asarray(im)
    k=max(0,min(1,(t-3.9)/2.3)); a=None
    if t<T_CUT+.5:
        im=Image.fromarray(kz[min(i,len(kz)-1)]).convert('RGBA'); (im.alpha_composite(txt) if t<4.7 else None); im=im.convert('RGB')
        if k>0:
            q=k*k; im=kamera(im,1+.22*q,rng.uniform(-34,34)*q,rng.uniform(-34,34)*q,rng.uniform(-2.2,2.2)*q)
        a=np.asarray(im)
    m=max(0,min(1,(t-4.7)/1.9))
    # erste Aussetzer: das Gutachten blitzt kurz durch
    if any(x<=t<x+.1 for x in (4.13,4.5)): m=.85
    if m>0:
        u=max(0,t-4.7); n=30+16*u+13*u**2.0
        s,y=seite(n if t>=4.7 else 60); p=max(0,min(1,(t-6.4)/(T_STILL-6.4)))
        z=.95+.27*p**1.6; sh=3+30*p**1.5
        my=y-150+120*p
        c=kamera(s,z,-68-25*p+rng.uniform(-sh,sh),my-s.size[1]/2+rng.uniform(-sh,sh),rng.uniform(-1,1)*2.6*p+1.5*math.sin(t*3)*p,rand=(250,249,245))
        b=np.asarray(c)
        if p>.55:
            r=np.zeros_like(b); v=(p-.55)/.45*.5*(.5+.5*math.sin(t*30)); b=(b*(1-v)+np.array([190,20,20])*v).astype(np.uint8)
        a=b if a is None or m>=1 else (a*(1-m)+b*m).astype(np.uint8)
    st=max(k if t<6.6 else 0,max(0,(t-8)/3.4)*.8)
    if st>0:
        a=spalten(a,16*st)
        if rng.random()<.35+.4*st: a=streifen(a,rng,st)
    return a
def ton():
    R=48000
    def l(ss,d):
        r=subprocess.run(['ffmpeg','-v','error','-ss',str(ss),'-t',str(d),'-i','quelle.mp4','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout
        return np.frombuffer(r,np.float32).astype(np.float64)
    N=int(ENDE*R); t=np.arange(N)/R; src=l(START-20,31)   # genug Vorrat vor dem Schnitt
    off=20*R
    # Abspieltempo: erst normal, dann leiert es und sackt ab
    v=np.interp(t,[0,3.9,6.2,11.4],[1,1,.72,.42]); w=np.clip((t-3.9)/3,0,1); v=v*(1+w*.10*np.sin(2*np.pi*5.5*t))
    pos=np.cumsum(v); pos=np.where(pos<6.0*R,pos+off,(pos-6.0*R)%(8*R)+8*R)
    # ab dem Kippen eine Schleife aus Miaus ohne Pausen
    hk=np.convolve(np.abs(src),np.ones(1200)/1200,'same'); dicht=src[:20*R][hk[:20*R]>.25*np.percentile(hk,80)]
    s0=int(np.argmax(np.cumsum(v)>=5.9*R)); o=np.interp(pos,np.arange(len(src)),src); q=np.cumsum(v)-np.cumsum(v)[s0]
    o[s0:]=np.interp(q[s0:]%(len(dicht)-1),np.arange(len(dicht)),dicht)
    o*=1-w*.45*(.5+.5*np.sin(2*np.pi*(6+t)*t)); d=int(.19*R); e=o.copy()
    for g in range(1,4): e[g*d:]+=o[:-g*d]*w[g*d:]*.5**g
    p=np.clip((t-5)/6.4,0,1); rng=np.random.default_rng(3)
    e=np.tanh(e*(1+2.5*p))*(1-.25*p); rausch=np.convolve(rng.normal(0,1,N),np.ones(60)/60,'same')
    e+=p**2*(.22*np.sin(2*np.pi*np.cumsum(45+50*p)/R)+.5*rausch)
    # Tastaturklicks
    for x in np.cumsum(rng.uniform(.045,.1,80))+4.8:
        a=int(x*R)
        if x<11.3: L=900; e[a:a+L]+=rng.normal(0,.16,L)*np.exp(-np.arange(L)/130)
    e[int(T_STILL*R):]=0
    # ein einzelnes Miau in die Stille
    m=l(START-52.1,.62); L=len(m); m=m*np.minimum(1,np.minimum(np.arange(L)/600,(L-np.arange(L))/4000)); a=int(13.2*R); e[a:a+L]+=m*.8
    e/=np.abs(e).max(); (e*32000).astype('<i2').tofile('fertig/ton.raw')
if __name__=='__main__':
    kz=lesen(START,int((T_CUT+.5)*F)+1); neu=lesen(64.5,1)[0]; txt=beschriftung()
    if len(sys.argv)>1:
        bs=[Image.fromarray(bild(int(float(s)*F),kz,neu,txt)).resize((270,480)) for s in sys.argv[2:]]
        o=Image.new('RGB',(270*6,480*((len(bs)+5)//6)))
        for j,b in enumerate(bs): o.paste(b,(270*(j%6),480*(j//6)))
        o.save('fertig/probe.jpg'); sys.exit()
    ton()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-f','s16le','-ar','48000','-ac','1','-i','fertig/ton.raw','-af','loudnorm=I=-14:TP=-2:LRA=11,aresample=48000','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ac','2','-movflags','+faststart','-shortest','fertig/miau.mp4'],stdin=subprocess.PIPE)
    from multiprocessing import Pool
    def eins(i): return bild(i,kz,neu,txt).tobytes()
    with Pool(3) as po:
        for b in po.imap(eins,range(int(ENDE*F)),4): p.stdin.write(b)
    p.stdin.close(); assert p.wait()==0
