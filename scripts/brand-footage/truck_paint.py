import subprocess, sys, numpy as np
from PIL import Image
from nd import map_coordinates, gaussian_filter, savgol_filter
W,H,X0,Y0,X1,Y1=1920,1080,600,380,1240,760
C=savgol_filter(np.load("corners.npy"),25,2)-[X0,Y0]; N=min(465,len(C))
only=[int(x) for x in sys.argv[1:]]
def homog(q):  # unit square (0,0)(1,0)(1,1)(0,1) -> q
    A=[];b=[]
    for (u,v),(x,y) in zip([(0,0),(1,0),(1,1),(0,1)],q):
        A+=[[u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]]; b+=[x,y]
    h=np.linalg.solve(np.array(A),np.array(b)); return np.append(h,1).reshape(3,3)
def art(f,wpx):
    im=Image.open(f).convert("RGBA"); im=im.resize((wpx,max(2,round(wpx*im.height/im.width))),Image.LANCZOS)
    a=np.asarray(im,float)/255; a[...,:3]*=a[...,3:]; return np.pad(a,((2,2),(2,2),(0,0)))
SS=3; yy,xx=np.mgrid[0:(Y1-Y0)*SS,0:(X1-X0)*SS]; xx=(xx+.5)/SS-.5; yy=(yy+.5)/SS-.5
down=lambda a:a.reshape(Y1-Y0,SS,X1-X0,SS,*a.shape[2:]).mean((1,3))
GREEN=np.array([19,74,54.]); GOLD=np.array([214,170,72.])
rng=np.random.default_rng(4)
def smooth(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def paint(img,c):
    crop=img[Y0:Y1,X0:X1].astype(float); lum=crop@[.2126,.7152,.0722]; out=crop.copy()
    up=c[2]-c[1]; rb=c[1]+up*1.17
    A=np.stack([c[4]-c[0],-(c[5]-c[1])],1); t=np.linalg.solve(A,c[1]-c[0]); vp=c[0]+(c[4]-c[0])*t[0]
    d=vp-rb; t=np.linalg.solve(np.stack([d,-up],1),c[5]-rb); fb=rb+d*t[0]
    lo=np.floor(c.min(0)-6).astype(int); hi=np.ceil(np.vstack([c,rb,fb]).max(0)+6).astype(int)
    lo=np.maximum(lo,0); hi=np.minimum(hi,[X1-X0,Y1-Y0]); sl=(slice(lo[1],hi[1]),slice(lo[0],hi[0])); ss=(slice(lo[1]*SS,hi[1]*SS),slice(lo[0]*SS,hi[0]*SS))
    X,Y=xx[ss],yy[ss]; h,w=hi[1]-lo[1],hi[0]-lo[0]
    dn=lambda a:a.reshape(h,SS,w,SS,*a.shape[2:]).mean((1,3))
    L=lum[sl]; res=out[sl]; px=crop[sl]
    o=(c[0]-c[1])/np.hypot(*(c[0]-c[1])); e_=(c[1]-c[5])/np.hypot(*(c[1]-c[5]))*-1.0; e_=-e_
    # (name, quad as TL TR BR BL seen upright, art, box u0 u1 v0 v1)
    wide=np.hypot(*(c[1]-c[0]))
    faces=[("side",[c[1],c[5],fb,rb],"l-word",(.13,.87,.2,.72)),("roof",[c[4]+o*1.1-e_*1.0,c[5]-e_*1.0,c[1],c[0]+o*1.1],ROOF,ROOFBOX),("rear",[c[0],c[1],c[2],c[3]],"l-full",(.12,.88,.03,.93))]
    for name,q,a,box in faces:
        M=np.linalg.inv(homog(q)); D=M[2,0]*X+M[2,1]*Y+M[2,2]; u=(M[0,0]*X+M[0,1]*Y+M[0,2])/D; v=(M[1,0]*X+M[1,1]*Y+M[1,2])/D
        inside=(u>=0)&(u<=1)&(v>=0)&(v<=1)
        cov=dn(inside.astype(float)); 
        core=cov>.99
        gy,gx=np.nonzero(core); vals=L[core]; F=lambda a,b:np.stack([a/100,b/100,np.ones_like(a,float)],-1)
        ok=vals>np.percentile(vals,40)
        for _ in range(3):
            co=np.linalg.lstsq(F(gx,gy)[ok],vals[ok],rcond=None)[0]; ok=np.abs(F(gx,gy)@co-vals)<9
            if ok.sum()<30: break
        jj,ii=np.mgrid[0:h,0:w]; B=np.clip(F(ii,jj)@co,60,250); ratio=np.clip(L/B,0,1.12)
        U,V=dn(np.clip(u,-1,2)),dn(np.clip(v,-1,2))
        if name=="rear":
            text=smooth(.02,.06,U)*smooth(.98,.94,U)*smooth(.03,.08,V)*smooth(.97,.93,V)
            seam=np.exp(-((U-.505)/.045)**2)
            flat=1-.42*np.exp(-((U-.505)/.018)**2)-.16*np.exp(-((U-.43)/.012)**2)-.16*np.exp(-((U-.58)/.012)**2)
            ratio=ratio*(1-text)+flat*text
        elif name=="side":
            text=smooth(.0,.05,U)*smooth(1,.97,U)*smooth(.0,.08,V)*smooth(1.0,.86,V); ratio=ratio*(1-text)+text
        light=(B/205)[...,None]
        sheen=(9*(1-V)+5)[...,None]*light
        paintc=GREEN*light
        # gold line low on the doors and the side
        if name!="roof":
            s=dn(((v>.955)&inside if name=="rear" else (v>.80)&(v<.86)&inside).astype(float))[...,None]; paintc=paintc*(1-s)+GOLD*light*s
        u0,u1,v0,v1=box; wpx=int(np.clip(wide*(u1-u0)*(1 if name!="side" else np.hypot(*(c[5]-c[1]))/wide),14,1200)*1.6)
        T=art(f"{a}.png",wpx); th,tw=T.shape[:2]
        tu=(u-u0)/(u1-u0); tv=(v-v0)/(v1-v0); m=(tu>0)&(tu<1)&(tv>0)&(tv<1)&inside
        t=map_coordinates(T,[np.where(m,tv,0)*(th-5)+2,np.where(m,tu,0)*(tw-5)+2])*m[...,None]; t=dn(t)
        col=paintc*(1-t[...,3:])+t[...,:3]*236*light
        k=ratio[...,None]; col=col*k+sheen*k
        col=np.stack([gaussian_filter(col[...,z],.45) for z in range(3)],-1)+rng.normal(0,.8,(h,w,1))
        # only what was white metal: the lamps, wheels and mirror in front stay
        keep=np.ones((h,w)) if name!="side" else np.where(V>.8,smooth(95,125,L),1.)
        al=(cov*keep)[...,None]; res=res*(1-al)+col*al
    out[sl]=res; img[Y0:Y1,X0:X1]=np.clip(out+.5,0,255); return img
ROOF,ROOFBOX="l-full",(.1,.9,.12,.88)

def job(a): i,b=a; return i,paint(np.frombuffer(b,np.uint8).reshape(H,W,3).copy(),C[i]).tobytes()
def read(p):
    for i in range(N):
        b=p.stdout.read(W*H*3)
        if not only or i in only: yield i,b
if __name__=="__main__":
    from multiprocessing import Pool
    p=subprocess.Popen(["ffmpeg","-v","error","-i","raw/14554258.mp4","-frames:v",str(N),"-vf","scale=in_color_matrix=bt709:in_range=tv","-f","rawvideo","-pix_fmt","rgb24","-"],stdout=subprocess.PIPE)
    e=None if only else subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1920x1080","-r","50","-i","-","-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p","-c:v","libx264","-crf","12","-preset","fast","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-color_range","tv","raw/14554258-alder.mp4"],stdin=subprocess.PIPE)
    with Pool(5) as pool:
        for i,b in pool.imap(job,read(p)):
            if only: Image.frombytes("RGB",(W,H),b).save(f"p{i}.png")
            else: e.stdin.write(b)
    if e: e.stdin.close(); e.wait()
