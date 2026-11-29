import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(7)
def vnoise(h,w,cells,seed=0):
    r=np.random.default_rng(seed); g=r.random((cells+1,cells+1))
    im=Image.fromarray((g*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)
    return np.asarray(im,dtype=np.float32)/255
def fbm(h,w,base=4,oct=5,seed=0):
    s=np.zeros((h,w),np.float32);a=1;t=0
    for o in range(oct):
        s+=a*vnoise(h,w,base*2**o,seed+o);t+=a;a*=.5
    return s/t
def save(arr,name,q=88):
    Image.fromarray(np.clip(arr,0,255).astype(np.uint8)).save(name,quality=q)
H=W=1024
# marble: white calacatta
n=fbm(H,W,3,6,1); y,x=np.mgrid[0:H,0:W]/W
v=np.sin((x*3+y*1.6+n*4.5)*np.pi*2)
vein=np.exp(-np.abs(v)*18)*0.55 + np.exp(-np.abs(np.sin((x*1.2-y*2.2+fbm(H,W,4,5,9)*3)*np.pi*2))*40)*0.25
base=np.stack([246-vein*120,243-vein*118,238-vein*108],-1)+ (fbm(H,W,8,4,3)[...,None]-.5)*10
gold=np.exp(-np.abs(v)*60)[...,None]*np.array([0,12,40])
save(base-gold,'marble.jpg')
# walnut veneer vertical
n=fbm(H,W,2,6,11); xs=np.mgrid[0:H,0:W][1]/W
g=np.sin((xs*40+n*6)*np.pi)*.5+.5; fine=fbm(H,W,64,2,5)
c=np.array([92,60,40]);d=np.array([58,36,24])
wal=d+(c-d)*(g[...,None]*.7+fine[...,None]*.3)
save(wal,'walnut.jpg')
# graphite matte
gr=np.full((512,512,3),[44,42,41],np.float32)+(fbm(512,512,32,3,4)[...,None]-.5)*8
save(gr,'graphite.jpg')
# plaster wall warm
pl=np.full((1024,1024,3),[226,219,208],np.float32)+(fbm(1024,1024,6,5,8)[...,None]-.5)*14
save(pl,'plaster.jpg')
# herringbone oak floor
S=1024; img=Image.new('RGB',(S,S),(170,130,90)); dr=ImageDraw.Draw(img)
pw,pl_=48,192
def plank(cx,cy,ang,seed):
    r=np.random.default_rng(seed); col=tuple(int(v) for v in np.array([176,134,92])*(0.82+0.3*r.random()))
    pts=np.array([[-pl_/2,-pw/2],[pl_/2,-pw/2],[pl_/2,pw/2],[-pl_/2,pw/2]])
    a=np.radians(ang);R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
    p=pts@R.T+[cx,cy]; dr.polygon([tuple(q) for q in p],fill=col,outline=(110,80,55))
k=0
step=pw*np.sqrt(2)
for i in range(-6,20):
    for j in range(-6,20):
        cx=i*step*2/np.sqrt(2)*0.70710678*2; 
k=0
for row in range(-4,14):
    for col in range(-4,14):
        bx=col*pl_*0.7071*1.0; by=row*pw*1.4142*2+col*pw*1.4142*0
        # pair of planks forming V
        x0=col*(pl_+pw)*0.7071; y0=row*pw*1.4142*2 + (col%2)*0
        plank(x0+pl_*0.3536-pw*0.3536+0, y0+pl_*0.3536, 45, k); k+=1
        plank(x0+pl_*0.3536+pw*0.3536+ (pl_)*0.0, y0+pl_*0.3536+pw*1.4142, -45, k); k+=1
img=img.filter(ImageFilter.GaussianBlur(.6))
arr=np.asarray(img,np.float32)+(fbm(S,S,48,3,21)[...,None]-.5)*22
save(arr,'oak_herring.jpg')
print('ok')
