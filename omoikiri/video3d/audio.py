import numpy as np, wave
SR=44100; D=17.0; N=int(SR*D); t=np.arange(N)/SR
out=np.zeros(N); rng=np.random.default_rng(1)
def env(n,a=.005,r=.2):
    x=np.arange(n)/SR; e=np.minimum(1,x/a)*np.exp(-x/r); return e
def put(sig,at,g=1.0):
    i=int(at*SR); j=min(N,i+len(sig)); out[i:j]+=sig[:j-i]*g
def lp(x,f):
    X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(fr/f)**4); return np.fft.irfft(X,len(x))
def sweep(x,f0,f1):
    r=np.linspace(0,1,len(x)); return lp(x,f0)*(1-r)+lp(x,f1)*r
def hp(x,f):
    X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/np.maximum(fr,1))**4); return np.fft.irfft(X,len(x))
noise=lambda n: rng.standard_normal(n)
def kick():
    n=int(.35*SR); x=np.arange(n)/SR; f=50+90*np.exp(-x*30); ph=2*np.pi*np.cumsum(f)/SR; return np.sin(ph)*np.exp(-x*9)
def hat(): n=int(.06*SR); return hp(noise(n),7000)*env(n,.001,.018)
def snare(): n=int(.25*SR); x=np.arange(n)/SR; return (hp(noise(n),1500)*np.exp(-x*18)*.7+np.sin(2*np.pi*190*x)*np.exp(-x*25)*.5)
def note(f,dur,typ='saw',a=.01,r=None):
    n=int(dur*SR); x=np.arange(n)/SR
    if typ=='saw': s=sum(np.sin(2*np.pi*f*h*x)/h for h in range(1,8))
    elif typ=='tri': s=sum(((-1)**k)*np.sin(2*np.pi*f*(2*k+1)*x)/(2*k+1)**2 for k in range(5))
    else: s=np.sin(2*np.pi*f*x)
    e=np.minimum(1,x/a)*np.minimum(1,(dur-x)/.08); 
    if r: e*=np.exp(-x/r)
    return s*e
mid=lambda m: 440*2**((m-69)/12)
# --- part A: tense drone + flies (0-2.75)
nA=int(2.75*SR); x=np.arange(nA)/SR
drone=(np.sin(2*np.pi*55*x)+.5*np.sin(2*np.pi*58.3*x))*np.minimum(1,x/.4)*.18
fly=np.zeros(nA)
for i,(f0,ph) in enumerate([(210,0),(245,1.3),(190,2.1)]):
    f=f0+25*np.sin(2*np.pi*(1.3+i*.4)*x+ph); s=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.5
    am=.5+.5*np.sin(2*np.pi*(.7+i*.3)*x+ph); fly+=lp(s,1800)*am*.05
put(drone+fly,0)
for b in range(4): put(note(mid(45),.3,'sine',r=.12),.3+b*.62,.25)  # heartbeat-ish
# --- snap + whoosh
n=int(.5*SR); sw=noise(n); x=np.arange(n)/SR
put(hp(noise(int(.03*SR)),2000)*env(int(.03*SR),.0005,.006)*1.2,2.72)
put(sweep(sw,600,6600)*np.sin(np.pi*x/.5)**2*.35,2.75)
# --- music from 3.25: 120 BPM, Am F C G
bpm=120; beat=60/bpm; t0=3.25
prog=[(57,60,64),(53,57,60),(48,52,55),(55,59,62)]
endm=13.25
bt=t0; i=0
while bt<endm-0.01:
    put(kick(),bt,.9 if i%2==0 else .75)
    put(hat(),bt+beat/2,.35); put(hat(),bt,.2)
    if i%4 in (1,3): put(snare(),bt,.35)
    bt+=beat; i+=1
for bar in range(5):
    bs=t0+bar*4*beat
    if bs>=endm: break
    ch=prog[bar%4]; dur=min(4*beat,endm-bs)
    pad=sum(lp(note(mid(m),dur,'saw',a=.15),1800) for m in ch)*.05; put(pad,bs)
    for q in range(8):
        if bs+q*beat/2<endm: put(lp(note(mid(ch[0]-24),beat/2*.9,'saw',r=.25),700)*.22,bs+q*beat/2)
    arp=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+12]
    for q in range(8):
        if bs+q*beat/2<endm: put(note(mid(arp[q%4]),.2,'tri',r=.12)*.07,bs+q*beat/2)
# --- scraps landing thuds (match scene: t0=3.5+i*.11 (+~.025 jitter), land +.55)
for i in range(22):
    at=3.5+i*.11+.55+.025
    n=int(.12*SR); x=np.arange(n)/SR
    put((np.sin(2*np.pi*(140+rng.random()*80)*x)*np.exp(-x*40)+lp(noise(n),1200)*np.exp(-x*50)*.4)*.25,at)
# --- button click 8.3
put(hp(noise(int(.02*SR)),3000)*env(int(.02*SR),.0005,.004),8.3,.8)
put(note(1800,.05,'sine',r=.01)*.3,8.32)
# --- water 8.4-11.1
n=int(2.8*SR); x=np.arange(n)/SR; e=np.minimum(1,x/.2)*np.minimum(1,(2.8-x)/.3)
put(lp(hp(noise(n),400),5000)*e*.12,8.4)
# --- grinder 8.6-10.9
n=int(2.4*SR); x=np.arange(n)/SR; e=np.minimum(1,x/.15)*np.minimum(1,(2.4-x)/.25)
f=95+15*np.minimum(1,x/.3); ph=2*np.pi*np.cumsum(f)/SR
g=(np.sign(np.sin(ph))*.4+np.sin(2*ph)*.3); g=lp(g,900)+lp(noise(n),300)*.3
put(g*e*(1+.15*np.sin(2*np.pi*13*x))*.16,8.6)
# --- door whoosh 11.05, shimmer 12, end whoosh 13.25, impact 13.45, button pop 15.3
for at,dur,g in [(11.0,.8,.25),(13.15,.6,.35)]:
    n=int(dur*SR); x=np.arange(n)/SR; put(sweep(noise(n),400,5400)*np.sin(np.pi*x/dur)**2*g,at)
n=int(1.4*SR); x=np.arange(n)/SR
put(sum(np.sin(2*np.pi*f*x) for f in (1568,2093,2637,3136))*np.exp(-x*2.5)*np.minimum(1,x/.3)*.025,12.0)
put(kick()*1.2,13.45); n=int(1.5*SR); x=np.arange(n)/SR; put(lp(noise(n),200)*np.exp(-x*3)*.35,13.45)
# end chord C major sustained
for m in (60,64,67,72): put(lp(note(mid(m),3.4,'saw',a=.3),2200)*.045,13.5)
put(note(mid(36),3.4,'sine',a=.05)*.25,13.5)
for at in (13.8,14.2,14.7,15.3,15.8): put(note(mid(84),.25,'sine',r=.08)*.08,at)
put(hp(noise(int(.05*SR)),2000)*env(int(.05*SR),.001,.02)*.4,15.3)
# master
out=np.tanh(out*1.1); out/=np.max(np.abs(out))*1.12
fade=np.ones(N); fl=int(.6*SR); fade[-fl:]=np.linspace(1,0,fl); out*=fade
pcm=(out*32767).astype(np.int16); st=np.stack([pcm,pcm],1)
w=wave.open('audio.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
print('ok')
