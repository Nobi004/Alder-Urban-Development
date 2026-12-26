"""Finds the trailer's corners in every frame by fitting lines to its edges."""
import subprocess, sys, numpy as np
from nd import map_coordinates, gaussian_filter, savgol_filter
from PIL import Image, ImageDraw
W,H=1920,1080; SRC="raw/14554258.mp4"; END=float(sys.argv[1]) if len(sys.argv)>1 else 10.2
p=subprocess.Popen(["ffmpeg","-v","error","-t",str(END),"-i",SRC,"-f","rawvideo","-pix_fmt","gray","-"],stdout=subprocess.PIPE)
frames=[]
while True:
    b=p.stdout.read(W*H)
    if len(b)<W*H: break
    frames.append(np.frombuffer(b,np.uint8).reshape(H,W)[380:760,600:1240].copy())
print(len(frames)); OFF=np.array([600,380.])
# corners: rear TL,TR,BR,BL ; roof front L,R ; side front bottom, at t=0.8
c0=np.array([[739,597],[813.5,597],[815,657.5],[742,657.5],[816,513],[875.5,513],[883,572]],float)-OFF
# edge: ends, kind (line = dark line, + = brighter on the normal side)
E=dict(top=(0,1,"line"),left=(0,3,"line"),right=(1,2,"line"),bottom=(3,2,"-"),roofL=(0,4,"+"),front=(4,5,"+"),roofR=(1,5,"any"),sideB=(2,6,"-"))
def fit(img,a,b,kind,r):
    d=b-a; L=np.hypot(*d); d/=L; n=np.array([-d[1],d[0]])
    s=np.linspace(.08,.92,60)*L; o=np.arange(-r,r+.01,.25)
    P=a[:,None,None]+d[:,None,None]*s[None,:,None]+n[:,None,None]*o[None,None,:]
    v=map_coordinates(img,[P[1],P[0]],order=1,mode="nearest")
    w=np.exp(-(o/(r*.7))**2)
    if kind=="line": q=(gaussian_filter(v,(0,10))-v)
    else:
        g=np.gradient(v,axis=1); q=np.abs(g) if kind=="any" else g*(1 if kind=="+" else -1)
    q=np.maximum(q,0)*w
    k=q.argmax(1); m=q.max(1); y=o[k]
    ok=m>np.percentile(m,25)
    for _ in range(4):
        A=np.stack([s[ok],np.ones(ok.sum())],1); co=np.linalg.lstsq(A,y[ok],rcond=None)[0]
        e=np.abs(co[0]*s+co[1]-y); ok=(e<max(.4,1.5*np.median(e)))
        if ok.sum()<8: return None
    p0=a+n*co[1]; return p0,(d+n*co[0])
def meet(l,m):
    A=np.stack([l[1],-m[1]],1); t=np.linalg.solve(A,m[0]-l[0]); return l[0]+l[1]*t[0]
def solve(img,c,r):
    ls={}
    for k,(i,j,kind) in E.items():
        f=fit(img,c[i],c[j],kind,r); ls[k]=f if f else (c[i],(c[j]-c[i])/np.hypot(*(c[j]-c[i])))
    n=c.copy()
    n[0]=meet(ls["top"],ls["left"]);n[1]=meet(ls["top"],ls["right"]);n[2]=meet(ls["bottom"],ls["right"]);n[3]=meet(ls["bottom"],ls["left"])
    n[4]=meet(ls["front"],ls["roofL"]);n[5]=meet(ls["front"],ls["roofR"])
    up=n[2]-n[1]; n[6]=meet(ls["sideB"],(n[5],up/np.hypot(*up)))
    return n
imgs=[gaussian_filter(f.astype(float),.6) for f in frames]
N=len(imgs); C=np.zeros((N,7,2)); s=40
c=c0
for _ in range(4): c=solve(imgs[s],c,4)
C[s]=c; print("start",(c+OFF).round(1).tolist())
for rng in (range(s+1,N),range(s-1,-1,-1)):
    prev=C[s]; vel=np.zeros((7,2))
    for i in rng:
        g=prev+vel
        n=solve(imgs[i],g,3); n=solve(imgs[i],n,2)
        bad=np.hypot(*(n-g).T)>3; n[bad]=g[bad]
        vel=.85*vel+.15*(n-prev); C[i]=n; prev=n
np.save("corners.npy",C+OFF)
S=savgol_filter(C,31,2,axis=0); print("jitter px",np.abs(C-S).mean((0,2)).round(2), "max",np.abs(C-S).max((0,2)).round(1))
tiles=[]
for i in np.linspace(0,N-1,8).astype(int):
    m=C[i].mean(0); x,y=(m-[80,75]).astype(int); im=Image.fromarray(frames[i]).convert("RGB").crop((x,y,x+160,y+150)).resize((640,600),1); d=ImageDraw.Draw(im)
    q=[tuple((p-[x,y]+.5)*4) for p in S[i]]
    for a,b in [(0,1),(1,2),(2,3),(3,0),(0,4),(4,5),(5,1),(2,6),(6,5)]: d.line([q[a],q[b]],fill=(255,0,60))
    tiles.append(im)
o=Image.new("RGB",(2560,1200)); [o.paste(t,((k%4)*640,(k//4)*600)) for k,t in enumerate(tiles)]; o.save("track.png")
