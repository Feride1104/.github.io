import numpy as np
from PIL import Image
exec(open('tex.py').read().split('H=W=1024')[0])
H=W=1024
y,x=np.mgrid[0:H,0:W]/W
n=fbm(H,W,2,6,1)
v=np.sin((x*0.9+y*0.55+n*1.6)*np.pi*2*1.3)
v2=np.sin((x*0.4-y*1.1+fbm(H,W,3,6,9)*2.0)*np.pi*2*2.1)
vein=np.exp(-np.abs(v)*14)*0.6+np.exp(-np.abs(v2)*55)*0.35
soft=fbm(H,W,4,5,3)
base=np.stack([247-vein*95-soft*6,245-vein*96-soft*6,241-vein*92-soft*5],-1)
warm=np.exp(-np.abs(v)*40)[...,None]*np.array([0,8,26])
save(base-warm,'marble.jpg')
# walnut: stretched noise
def stretched(seed,cols,rows):
    r=np.random.default_rng(seed);g=r.random((rows,cols))
    return np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255
gr=0
for i,(c,rws) in enumerate([(24,3),(64,4),(160,6),(400,8)]): gr+=stretched(30+i,c,rws)*(0.5**i)
gr/=1.875
wave=fbm(H,W,2,4,40)
fig=np.sin((x*14+wave*2.5)*np.pi*2)*.5+.5
t=np.clip(gr*0.75+fig*0.25,0,1)
c=np.array([104,70,46]);d=np.array([52,32,21])
save(d+(c-d)*t[...,None],'walnut.jpg')
im=np.asarray(Image.open('oak_herring.jpg'),np.float32); m=im.mean((0,1)); save(m+(im-m)*.6,'oak_herring.jpg')
