import sys, subprocess, numpy as np
from PIL import Image
from multiprocessing import Pool
from planar import *; from plan import CLIPS, box
GREEN=np.array([22,84,60.]); GOLD=np.array([214,170,72.]); LUM=np.array([.2126,.7152,.0722]); SS=3
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
_mips={}
def mip(name,w):
    k=(name,max(8,int(w)//4*4))
    if k not in _mips:
        im=Image.open(f"a-{name}.png").convert("RGBA"); im=im.resize((min(im.width,k[1]),max(4,round(min(im.width,k[1])*im.height/im.width))),Image.LANCZOS)
        a=np.asarray(im,float).copy(); a[...,3]/=255; a[...,:3]*=a[...,3:]; _mips[k]=np.pad(a,((2,2),(2,2),(0,0)))
    return _mips[k]
class View:
    """A piece of the frame, with each pixel's place on the reference frame."""
    def __init__(v,img,M,q,pad=6):
        H,W=img.shape[:2]; d=apply(M,np.array(q,float)); lo=np.floor(d.min(0)-pad); hi=np.ceil(d.max(0)+pad)
        v.lo=np.clip(lo,0,[W,H]).astype(int); v.hi=np.clip(hi,0,[W,H]).astype(int); v.ok=(v.hi-v.lo).min()>3 and np.isfinite(d).all() and np.abs(d).max()<9000
        if not v.ok: return
        v.sl=(slice(v.lo[1],v.hi[1]),slice(v.lo[0],v.hi[0])); v.px=img[v.sl].astype(float); v.img=img; v.L=v.px@LUM; v.M=M
        v.h,v.w=v.L.shape; yy,xx=np.mgrid[0:v.h*SS,0:v.w*SS]; X=(xx+.5)/SS-.5+v.lo[0]; Y=(yy+.5)/SS-.5+v.lo[1]
        I=np.linalg.inv(M); D=I[2,0]*X+I[2,1]*Y+I[2,2]; v.X=(I[0,0]*X+I[0,1]*Y+I[0,2])/D; v.Y=(I[1,0]*X+I[1,1]*Y+I[1,2])/D
    def dn(v,a): return a.reshape(v.h,SS,v.w,SS,*a.shape[2:]).mean((1,3))
    def uv(v,q):
        I=np.linalg.inv(homog(q)); D=I[2,0]*v.X+I[2,1]*v.Y+I[2,2]; return (I[0,0]*v.X+I[0,1]*v.Y+I[0,2])/D,(I[1,0]*v.X+I[1,1]*v.Y+I[1,2])/D
    def cover(v,q): u,w=v.uv(q); return v.dn(((u>0)&(u<1)&(w>0)&(w<1)).astype(float))
    def art(v,name,q):
        d=apply(v.M,np.array(q,float)); T=mip(name,np.hypot(*(d[1]-d[0]))*1.7); th,tw=T.shape[:2]; u,w=v.uv(q); m=(u>0)&(u<1)&(w>0)&(w<1)
        return v.dn(map_coordinates(T,[np.where(m,w,0)*(th-5)+2,np.where(m,u,0)*(tw-5)+2])*m[...,None])
    def plane(v,mask):
        jj,ii=np.mgrid[0:v.h,0:v.w]; A=np.stack([ii/100,jj/100,np.ones_like(ii,float)],-1); ok=mask&(v.L>np.percentile(v.L[mask],35)) if mask.any() else mask
        if ok.sum()<12: return np.full(v.L.shape,v.L.mean())
        for _ in range(3):
            c=np.linalg.lstsq(A[ok],v.L[ok],rcond=None)[0]; n=mask&(np.abs(A@c-v.L)<14)
            if n.sum()<12: break
            ok=n
        return np.clip(A@c,8,250)
    def put(v,col,al): v.px=v.px*(1-al[...,None])+col*al[...,None]; v.L=v.px@LUM
    def done(v,rng=None): v.img[v.sl]=np.clip(v.px+.5,0,255)
    def soften(v,q,sg,keep=1.):
        c=gaussian_filter(v.cover(q),1.2)*keep; b=np.stack([gaussian_filter(v.px[...,z],sg) for z in range(3)],-1); v.put(b,np.clip(c*1.3,0,1))
soft=lambda a,s=.5:np.stack([gaussian_filter(a[...,z],s) for z in range(a.shape[2])],-1)
def panel(v,name,q,shade,matte,noise):
    a=soft(v.art(name,q),.5); al=np.clip(a[...,3],0,1)*matte
    col=a[...,:3]/np.maximum(a[...,3:],1e-3)*shade[...,None]+noise.normal(0,1.,(v.h,v.w,1)); v.put(col,al)
def ink(v,q,strength=.86):
    a=gaussian_filter(v.art("ink",q)[...,3],.5)*strength; v.put(v.px*np.array([.15,.36,.27]),a)
P1=lambda x,y:(700+x/2,y/2)
def pump(img,m,t,r):
    q=[(812,16),(876,49),(861,867),(788.5,882)]; v=View(img,m["pillar"],q)
    U,V=v.uv(q); V=v.dn(V); al=v.cover(q); core=al>.99
    b=np.clip((V*160).astype(int),0,159); prof=np.full(160,np.nan)
    sign=(v.cover([P1(208,1035),P1(325,1045),P1(324,1177),P1(206,1167)]))
    lab=v.cover([P1(196,925),P1(338,930),P1(338,1003),P1(196,995)]); strip=v.cover([P1(196,1172),P1(334,1176),P1(334,1240),P1(196,1236)])
    use=core&(sign<.01)&(lab<.01)&(strip<.01)
    for k in np.unique(b[use]): prof[k]=np.median(v.L[use&(b==k)])
    ok=~np.isnan(prof); prof=np.interp(np.arange(160),np.nonzero(ok)[0],prof[ok]); prof=gaussian_filter(prof,3); pl=np.interp(np.clip(V*160-.5,0,159),np.arange(160),prof)
    k=np.where(np.maximum(lab,strip)>.01,1,.55); Ls=v.L*(1-k)+pl*k
    haze=np.maximum(pl-150,0)*.42; col=GREEN*(Ls/165)[...,None]+haze[...,None]*np.array([1,.97,.88])+r.normal(0,1,(v.h,v.w,1))
    v.put(col,al*(1-sign)); 
    sh=pl/190
    for n,qq in (("ink0",[P1(214,768),P1(334,778),P1(332,905),P1(206,893)]),("up",[P1(212,1290),P1(312,1300),P1(306,1660),P1(200,1660)])):
        a=soft(v.art("full" if n=="ink0" else "up",qq),.4); v.put(a[...,:3]/np.maximum(a[...,3:],1e-3)*sh[...,None]+haze[...,None]*.5,np.clip(a[...,3],0,1))
    v.done()
    q=[(993,678),(1099.5,672),(1101,791.5),(992,815.5)]; v=View(img,m["ad"],q); hose=1-(1-ss(38,60,v.L))*(v.dn(v.uv(q)[0])<.10)
    panel(v,"ad",q,np.full(v.L.shape,.80)*(.86+.2*v.dn(v.uv(q)[0])),hose,r); v.done()
    q=[P1(415,880),P1(712,900),P1(712,1326),P1(415,1326)]; v=View(img,m["pump"],q); R,G,B=np.moveaxis(v.px,2,0)
    o=ss(28,60,R-B)*ss(8,25,R-G)*v.cover(q); v.put(GREEN*(v.L/115)[...,None],gaussian_filter(o,.6)); v.done()
    # lettering far away: plain background movement
    for b in ((330-10,560,410,640),(90,560,160,640),(np.interp(t,[0,1,1.5,2.2,3.15],[588,628,642,660,680]),np.interp(t,[0,1,1.5,2.2,3.15],[612,622,632,640,626]),0,0)):
        x,y,x1,y1=[int(z) for z in b]; 
        if x1==0: x1,y1=x+62,y+72
        c=img[y:y1,x:x1].astype(float); f=soft(c,5); yy,xx=np.mgrid[0:c.shape[0],0:c.shape[1]]; e=np.minimum.reduce([yy,xx,c.shape[0]-1-yy,c.shape[1]-1-xx]); a=ss(0,8,e)[...,None]
        # the pillar stays sharp in front of the bin
        a=a*(1-ss(120,150,c@LUM)[...,None]*(x>500)); img[y:y1,x:x1]=c*(1-a)+f*a
P3=lambda x,y:(160+x/3,500+y/3)
R3=lambda a,b,c,d:[P3(a,b),P3(c,b),P3(c,d),P3(a,d)]
def dock(img,m,t,r):
    v=View(img,m["lift"],box(870,594,1060,742)); R,G,B=np.moveaxis(v.px,2,0); X=v.dn(v.X); Y=v.dn(v.Y)
    a=ss(26,52,R-G)*ss(20,45,R-B)*v.cover(box(872,597,1056,738)); a=gaussian_filter(a,.5)
    v.put(GREEN*(v.L/104)[...,None]+np.maximum(v.L-105,0)[...,None]*.35,a)
    # the maker's name: rebuild the panel from the rows above and below it
    q=box(916,625,1027,649.5); u,w=v.uv(q); c=v.cover(q); w=v.dn(np.clip(w,0,1)); top=v.cover(box(924,621,1018,624.5))>.6; bot=v.cover(box(924,649.8,1018,651))>.4
    if top.any():
        A=np.median(v.px[top],0); Bt=np.median(v.px[bot],0) if bot.any() else A; Bt=np.maximum(Bt,A*.8); c=gaussian_filter(c,.6)
        v.put(A*(1-w[...,None])+Bt*w[...,None]+r.normal(0,1,(v.h,v.w,1)),c)
    a=soft(v.art("word",box(923,627,1020,647)),.4); v.put(a[...,:3]/np.maximum(a[...,3:],1e-3)*.86,np.clip(a[...,3],0,1)); v.done()
    v=View(img,m["boxes"],[(170,515),(560,515),(560,850),(170,850)])
    v.soften([P3(395,625),P3(640,625),P3(640,1010),P3(395,1010)],4.5); v.soften(R3(1088,92,1188,262),4)
    for cx,cy in ((192,411),(385,411),(566,411),(761,411),(172,178),(942,178)): ink(v,R3(cx-72,cy-62,cx+72,cy+58))
    v.done()
    for k,q in (("jack",[(1366,838),(1384,838),(1398.5,912),(1376,912)]),("canada",[(1735,157),(1889,79),(1897,100),(1741,176)])):
        if ms_lost(m,k): continue
        v=View(img,m[k],q,12)
        if not v.ok: continue
        ring=(v.cover([np.array(p)+(np.array(p)-np.mean(q,0))*.18 for p in q])>.9)&(v.cover(q)<.02); 
        o=ss(60,90,v.px[...,0]-v.px[...,2]) if k=="jack" else np.ones(v.L.shape); ring&=o>.9; c=gaussian_filter(v.cover(q),.7)
        if ring.sum()>12: v.put(np.median(v.px[ring],0)+r.normal(0,1.2,(v.h,v.w,1)),c); v.done()
ms_lost=lambda m,k: m.get(k+"_lost",False)
P4=lambda x,y:(1380+x/3,480+y/3); P5=lambda x,y:(320+x/3,500+y/3)
def store(img,m,t,r):
    for k,q,name,wide in (("right",[P4(610,212),P4(902,212),P4(902,452),P4(612,454)],"wide",0),("left",[P5(68,152),P5(252,152),P5(252,398),P5(68,398)],"tall",0)):
        if k=="right" and t>11.45: continue
        v=View(img,m[k],q)
        if not v.ok: continue
        R,G,B=np.moveaxis(v.px,2,0); mt=ss(-6,3,R-B)*(1-ss(75,110,R-B)); mt=gaussian_filter(mt,.6); c=v.cover(q)>.98
        L=v.plane(c&(mt>.9)) if (c&(mt>.9)).sum()>20 else np.full(v.L.shape,45.)
        panel(v,name,q,np.clip(L/72,.2,1.1),mt,r); v.done()
def hotel(img,m,t,r):
    q=[(714.4,700.6),(818,689),(819,760.4),(716.2,776.4)]; M=m["case"]; v=View(img,M,q)
    if v.ok:
        R,G,B=np.moveaxis(v.px,2,0); txt=gaussian_filter(v.cover(box(748,716,787,745)),.5); mt=(1-ss(38,62,R-B))*np.maximum(ss(70,105,v.L),txt*(R-B<30)); mt=gaussian_filter(mt,.5)
        c=(v.cover(q)>.98)&(mt>.9); L=v.plane(c) if c.sum()>30 else np.full(v.L.shape,160.); panel(v,"case",q,np.clip(L/178,.3,1.15),mt,r); v.done()
    q=[(716,796),(819,781),(819,856),(716,871)]; v=View(img,M,q)
    if v.ok:
        R,G,B=np.moveaxis(v.px,2,0); mt=gaussian_filter((1-ss(45,70,R-B))*ss(80,115,v.L),.8); v.soften(box(746,808,792,850),5,mt)
        w=v.dn(np.clip(v.uv(q)[1],0,1)); v.put(v.px*np.array([.6,.82,.72]),gaussian_filter(v.cover(q),2)*mt*.55*(1-w)); v.done()
FN={"14603999":pump,"6079419":dock,"10817415":store,"6474637":hotel}
_mips0=None
def job(a):
    id,i,n,t,b,shape,ms=a; img=np.frombuffer(b,np.uint8).reshape(shape).copy(); FN[id](img,ms,t,np.random.default_rng(i)); return i,img.tobytes()
def load(id):
    z=np.load(f"tr-{id}.npz"); c=CLIPS[id]; out={}
    raw={k:z[k] for k in c["s"]}
    if id=="6474637":
        k=150; f=np.linalg.inv(raw["bg"][k])@raw["case"][k]
        for i in range(k): raw["case"][i]=raw["bg"][i]@f; raw["case"][i]/=raw["case"][i][2,2]
    for k,M in raw.items():
        q=np.array(c["s"][k]["q"],float); s,_=quads(M,q,15 if k in("pillar","right","left","case","bg") else 9); out[k]=[homog(d)@np.linalg.inv(homog(q)) for d in s]
        if k=="canada": out[k+"_lost"]=z[k+"_E"]>90
    return int(z["n0"]),out
if __name__=="__main__":
    id=sys.argv[1]; only=[float(x) for x in sys.argv[2:]]; w,h,fps=size(id); n0,ms=load(id); N=len(next(iter(ms.values()))); pick={round(t*fps)-n0 for t in only}
    def gen():
        for i,f in enumerate(frames(id,n0,n0+N,"rgb24")):
            if not only or i in pick: yield (id,i,n0,(i+n0)/fps,f.tobytes(),f.shape,{k:v[i] for k,v in ms.items()})
    e=None if only else subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{w}x{h}","-r",subprocess.check_output(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=r_frame_rate","-of","csv=p=0",f"raw/{id}.mp4"],text=True).strip().strip(","),"-i","-","-vf",f"scale=out_color_matrix=bt709:out_range=tv,setpts=PTS+{n0/fps}/TB,format=yuv420p","-c:v","libx264","-crf","12","-preset","fast","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-color_range","tv",f"raw/{id}-alder.mp4"],stdin=subprocess.PIPE)
    with Pool(2 if only else 3) as p:
        for i,b in p.imap(job,gen()):
            if only: Image.frombytes("RGB",(w,h),b).save(f"b-{id}-{sorted(pick).index(i)}.png")
            else: e.stdin.write(b)
    if e: e.stdin.close(); e.wait()
