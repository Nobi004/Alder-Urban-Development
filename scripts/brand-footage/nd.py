import numpy as np
def _k(s):
    r=max(1,int(4*s+.5)); x=np.arange(-r,r+1); k=np.exp(-x*x/(2*s*s)); return k/k.sum(),r
def _c(a,s,ax):
    if s<=0: return a
    k,r=_k(s); p=[(0,0)]*a.ndim; p[ax]=(r,r); b=np.pad(a,p,mode="edge"); out=0
    n=a.shape[ax]
    for i,w in enumerate(k): out=out+w*np.take(b,np.arange(i,i+n),axis=ax)
    return out
def gaussian_filter(a,s):
    a=np.asarray(a,float); s=s if hasattr(s,"__len__") else (s,)*a.ndim
    for ax,x in enumerate(s): a=_c(a,x,ax)
    return a
def map_coordinates(img,c,order=1,mode="nearest"):
    y=np.clip(c[0],0,img.shape[0]-1.001); x=np.clip(c[1],0,img.shape[1]-1.001)
    i=y.astype(int); j=x.astype(int); f=y-i; g=x-j
    if img.ndim==3: f=f[...,None]; g=g[...,None]
    return img[i,j]*(1-f)*(1-g)+img[i+1,j]*f*(1-g)+img[i,j+1]*(1-f)*g+img[i+1,j+1]*f*g
def savgol_filter(a,w,p,axis=0):
    r=w//2; x=np.arange(-r,r+1); n=len(a); out=np.empty_like(a)
    for i in range(n):
        lo,hi=max(0,i-r),min(n,i+r+1); t=np.arange(lo,hi)-i; A=np.vander(t,p+1); g=np.exp(-(t/(r*.6))**2)
        B=a[lo:hi].reshape(hi-lo,-1); co=np.linalg.lstsq(A*g[:,None],B*g[:,None],rcond=None)[0]; out[i]=co[-1].reshape(a.shape[1:])
    return out
