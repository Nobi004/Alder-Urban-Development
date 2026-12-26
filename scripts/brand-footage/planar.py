"""Follows flat surfaces through a clip: Lucas-Kanade on a homography, robust to occlusion."""
import subprocess, sys, json, numpy as np
from nd import gaussian_filter, map_coordinates, savgol_filter
def size(id):
    o=subprocess.check_output(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=width,height,r_frame_rate","-of","csv=p=0",f"raw/{id}.mp4"],text=True).strip().split(",")
    a,b=o[2].split("/"); return int(o[0]),int(o[1]),float(a)/float(b)
def frames(id,n0,n1,pix="gray"):
    w,h,_=size(id); c=1 if pix=="gray" else 3
    p=subprocess.Popen(["ffmpeg","-v","error","-i",f"raw/{id}.mp4","-vf",f"trim=start_frame={n0}:end_frame={n1},setpts=PTS-STARTPTS,scale=in_color_matrix=bt709:in_range=tv","-fps_mode","passthrough","-f","rawvideo","-pix_fmt",pix,"-"],stdout=subprocess.PIPE)
    while True:
        b=p.stdout.read(w*h*c)
        if len(b)<w*h*c: return
        yield np.frombuffer(b,np.uint8).reshape((h,w) if c==1 else (h,w,3))
def homog(q,src=((0,0),(1,0),(1,1),(0,1))):
    A=[];b=[]
    for (u,v),(x,y) in zip(src,q):
        A+=[[u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]]; b+=[x,y]
    return np.append(np.linalg.solve(np.array(A,float),np.array(b,float)),1).reshape(3,3)
def apply(M,p): q=np.c_[p,np.ones(len(p))]@M.T; return q[:,:2]/q[:,2:]
def track(fr,ref,quad,n=2600,affine=False,skip=None):
    quad=np.array(quad,float); c=quad.mean(0); s=np.abs(quad-c).max()
    N=np.array([[1/s,0,-c[0]/s],[0,1/s,-c[1]/s],[0,0,1]]); Ni=np.linalg.inv(N)
    g=np.sqrt(n); uu,vv=np.meshgrid(np.linspace(.01,.99,int(g)),np.linspace(.01,.99,int(g))); P=apply(homog(quad),np.c_[uu.ravel(),vv.ravel()])
    if skip: 
        for a,b,cc,d in skip: P=P[~((P[:,0]>a)&(P[:,0]<cc)&(P[:,1]>b)&(P[:,1]<d))]
    p=apply(N,P); x,y=p.T; H,W=fr[0].shape
    lo=np.floor(quad.min(0)-90).astype(int); 
    def blur(i,sg):
        return gaussian_filter(fr[i].astype(float),sg)
    lv=[3.0,1.2]; cache={}
    def lev(i):
        # only the part of the frame that can matter
        q=cur_box; a=np.maximum(q[0]-50,0).astype(int); b=np.minimum(q[1]+50,[W,H]).astype(int); im=fr[i][a[1]:b[1],a[0]:b[0]].astype(float)
        return a,[gaussian_filter(im,sg) for sg in lv]
    cur_box=np.array([quad.min(0),quad.max(0)])
    a,R=lev(ref); T=[]
    for L in R:
        t=map_coordinates(L,[P[:,1]-a[1],P[:,0]-a[0]]); T.append(t)
    def run(i,Hn):
        nonlocal cur_box
        q=apply(Ni@Hn@N,quad); lo_=np.clip(q.min(0),[0,0],[W-2,H-2]); hi_=np.clip(q.max(0),[1,1],[W-1,H-1]); cur_box=np.array([lo_,hi_])
        a,Ls=lev(i); err=None
        for L,t,it in zip(Ls,T,(12,18)):
            gy,gx=np.gradient(L)
            for _ in range(it):
                X=x*Hn[0,0]+y*Hn[0,1]+Hn[0,2]; Y=x*Hn[1,0]+y*Hn[1,1]+Hn[1,2]; D=x*Hn[2,0]+y*Hn[2,1]+1; xn,yn=X/D,Y/D
                px=xn*s+c[0]-a[0]; py=yn*s+c[1]-a[1]
                ok=(px>1)&(px<L.shape[1]-2)&(py>1)&(py<L.shape[0]-2)
                if ok.sum()<n*.2: return Hn,99.,ok.mean()
                v=map_coordinates(L,[py,px]); GX=map_coordinates(gx,[py,px])*s/D; GY=map_coordinates(gy,[py,px])*s/D
                J=np.stack([GX*x,GX*y,GX,GY*x,GY*y,GY]+([] if affine else [-(GX*xn+GY*yn)*x,-(GX*xn+GY*yn)*y])+[-t,-np.ones_like(t)],1)
                med=np.median((v-t)[ok]); 
                if _==0: gain,bias=1.,med
                r=v-gain*t-bias; sg=1.48*np.median(np.abs(r[ok]-np.median(r[ok])))+.6; w=np.where(np.abs(r)<4*sg,(1-(r/(4*sg))**2)**2,0)*ok
                Jw=J*w[:,None]; d=np.linalg.lstsq(Jw.T@J+1e-4*np.eye(J.shape[1])*len(t)/100,-Jw.T@r,rcond=None)[0]
                Hn=Hn.copy(); Hn[0]+=d[:3]; Hn[1]+=d[3:6]
                if not affine: Hn[2,:2]+=d[6:8]
                gain+=d[-2]; bias+=d[-1]
                if np.abs(d[:-2]).max()<2e-5: break
            err=sg
        return Hn,err,ok.mean()
    M=np.zeros((len(fr),3,3)); E=np.zeros(len(fr)); V=np.zeros(len(fr))
    M[ref]=np.eye(3); V[ref]=1
    for rng in (range(ref+1,len(fr)),range(ref-1,-1,-1)):
        prev=np.eye(3); vel=np.zeros((3,3)); lost=False
        for i in rng:
            guess=prev+vel
            if lost: Hn=guess; E[i]=99
            else:
                Hn,E[i],V[i]=run(i,guess)
                if E[i]>90 or V[i]<.2: lost=True; Hn=guess
            if not lost: vel=.6*vel+.4*(Hn-prev)
            M[i]=Hn; prev=Hn
    return np.array([Ni@m@N for m in M]),E,V
def quads(M,quad,win=9):
    q=np.array([apply(m,np.array(quad,float)) for m in M]); s=savgol_filter(q,win,2); return s,np.abs(q-s).mean()
