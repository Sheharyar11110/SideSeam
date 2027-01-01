"""Seamless fabric tiles: normal maps and a denim colour tile."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
n=512; y,x=np.mgrid[0:n,0:n]/n; T=2*np.pi; rng=np.random.default_rng(4); noise=lambda s:(lambda a:(a-a.mean())/a.std())(gf(rng.standard_normal((n,n)),s,mode='wrap'))
def save(h,name,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; N=np.dstack([-gx,gy,np.ones_like(h)]); N/=np.linalg.norm(N,axis=2,keepdims=True); Image.fromarray(((N*.5+.5)*255).round().astype('uint8')).save(f'tex/f-{name}.webp',quality=90,method=5)
tw=np.sin(T*(x*32+y*32))*.5+.25*np.sin(T*y*96)*np.sin(T*x*64); save(tw+noise(2)*.25,'denim',1.1)
c=np.clip(.84+.13*np.sin(T*(x*32+y*32))+noise((14,.9))*.045+noise(1)*.035,0,1); Image.fromarray((c*255).astype('uint8')).save('tex/f-denim-a.webp',quality=88)
k=12; u=(x*k)%1; r=12*1.0; v=(y*r+.9*abs(u-.5))%1; st=np.sqrt(np.clip(1-((u-.5)*2)**2,0,1)); loop=np.sin(np.pi*v)**.6*np.sin(np.pi*((u*2)%1))**.7; save(loop*3+noise(1.5)*.2,'knit',1.6)
j=np.sin(T*x*40)*.6+.35*np.sin(T*(y*56+.25*np.sin(T*x*40))); save(j+noise(1.2)*.3,'jersey',.75)
save(np.sin(T*x*64)*np.sin(T*y*64)+noise(1)*.3,'poplin',.55)
save(noise((2,2))*.7+noise(5)*.7+np.sin(T*(x*24+y*24))*.35,'wool',1.)
p=rng.random((900,2)); from scipy.spatial import cKDTree
q=np.concatenate([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); d=cKDTree(q).query(np.c_[x.ravel(),y.ravel()],k=2)[0]; e=(d[:,1]-d[:,0]).reshape(n,n); save(np.clip(e/.018,0,1)**.5*2.2+noise(6)*.25,'leather',1.3)
s=np.sin(T*(x*48-y*16))*.3+noise((1,7))*.3; save(s,'satin',.3)
