import sys,numpy as np
from planar import *; from plan import CLIPS; from PIL import Image, ImageDraw
id=sys.argv[1]; c=CLIPS[id]; w,h,fps=size(id); n0,n1=round(c["t"][0]*fps),round(c["t"][1]*fps); fr=list(frames(id,n0,n1)); ref=round(c["ref"]*fps)-n0
out={}
for k,s in c["s"].items():
    M,E,V=track(fr,round(s.get("ref",c["ref"])*fps)-n0,s["q"],affine=s.get("affine",False)); out[k]=M; Q,j=quads(M,s["q"])
    bad=np.nonzero(E>90)[0]; print(id,k,"frames",len(fr),"err",np.median(E).round(2),"max",E[E<90].max().round(2),"jitter",round(j,3),"lost",(bad.min(),bad.max()) if len(bad) else "-")
    out[k+"_E"]=E
np.savez(f"tr-{id}.npz",n0=n0,ref=ref,**out)
ix=np.linspace(0,len(fr)-1,6).astype(int); o=Image.new("RGB",(3*640,2*360))
for a,i in enumerate(ix):
    im=Image.fromarray(fr[i]).convert("RGB"); d=ImageDraw.Draw(im)
    for k,s in c["s"].items(): q=[tuple(p) for p in apply(out[k][i],np.array(s["q"],float))]; d.line(q+[q[0]],fill=(255,0,60),width=3)
    o.paste(im.resize((640,360)),((a%3)*640,(a//3)*360))
o.save(f"tr-{id}.png")
