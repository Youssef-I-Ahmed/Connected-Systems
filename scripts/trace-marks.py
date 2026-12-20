# Redraws each subsidiary's mark (the ∞ above its name) from public/assets/company-N.png as a sharp SVG,
# public/assets/subs/mark-N.svg: the light background is keyed out, the colours are grouped (k-means), and each colour
# layer is traced with potrace. Run from the repo root: pip install potracer numpy pillow && python3 scripts/trace-marks.py
import sys, numpy as np, potrace
from PIL import Image
SRC='public/assets/company-%d.png'
OUT='public/assets/subs/mark-%d.svg'
UPS=8
def kmeans(X,k,it=30):
    rng=np.random.default_rng(1); C=X[rng.choice(len(X),k,replace=False)]
    # init: spread by lightness
    L=X.sum(1); idx=np.argsort(L); C=np.array([X[idx[int(q*(len(X)-1))]] for q in np.linspace(0.05,0.95,k)])
    for _ in range(it):
        d=((X[:,None,:]-C[None])**2).sum(2); a=d.argmin(1)
        for j in range(k):
            if (a==j).any(): C[j]=X[a==j].mean(0)
    return C
def run(i):
    im=np.asarray(Image.open(SRC%i).convert('RGB')).astype(float)
    H,W,_=im.shape
    # background: a plane fitted to the border (top rows, side columns)
    ys,xs=np.mgrid[0:H,0:W]
    border=np.zeros((H,W),bool); border[:3]=True; border[:,:3]=True; border[:,-3:]=True
    A=np.c_[xs[border],ys[border],np.ones(border.sum())]
    bg=np.zeros_like(im)
    for c in range(3):
        coef,*_=np.linalg.lstsq(A,im[...,c][border],rcond=None); bg[...,c]=coef[0]*xs+coef[1]*ys+coef[2]
    p=np.clip(im/bg,0,1)   # white-balanced: background -> 1
    ink=(1-p).max(2)
    # the mark: rows above the wordmark
    rows=(ink>0.25).sum(1)
    top=np.argmax(rows>0); y=top
    while y<H and rows[y]>0: y+=1
    # allow tiny gaps inside the mark (<=2 rows)
    while True:
        g=y
        while g<H and rows[g]==0: g+=1
        if g-y<=2 and g<H:
            y=g
            while y<H and rows[y]>0: y+=1
        else: break
    bot=y
    pad=3; y0=max(0,top-pad); y1=min(H,bot+pad)
    cols=np.where((ink[y0:y1]>0.25).any(0))[0]; x0=max(0,cols.min()-pad); x1=min(W,cols.max()+1+pad)
    p=p[y0:y1,x0:x1]; ink=ink[y0:y1,x0:x1]
    X=p[ink>0.35].reshape(-1,3)
    C=kmeans(X,3)
    # merge close clusters
    keep=[]
    for c in sorted(C,key=lambda c:-c.sum()):
        if all(np.abs(c-k).max()>0.09 for k in keep): keep.append(c)
    C=np.array(keep)   # lightest first
    h,w=ink.shape
    from PIL import ImageFilter
    # upscale the colours first (smooth), so every mask below has smooth edges
    pu=np.stack([np.asarray(Image.fromarray(p[...,c].astype(np.float32),'F').resize((w*UPS,h*UPS),Image.BICUBIC)) for c in range(3)],2)
    pu=np.clip(pu,0,1)
    blur=lambda m: np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(UPS*0.35))).astype(float)/255
    p=pu
    paths=[]
    for j,c in enumerate(C):
        cin=(1-c).max()
        a_white=np.clip(((1-p).max(2))/max(cin,1e-3),0,1)  # coverage of colour c on white
        if j==0: m=a_white
        else:
            d=np.stack([((p-k)**2).sum(2) for k in C]); near=d.argmin(0)>=j
            prev=C[j-1]; v=c-prev; t=np.clip(((p-prev)*v).sum(2)/(v@v),0,1)
            m=np.where(near, np.maximum(a_white*(t>0.3), t), np.minimum(t,a_white))
        M=blur(m)>0.5
        bm=potrace.Bitmap(~M)
        pl=bm.trace(turdsize=6,alphamax=1.0,opticurve=True,opttolerance=0.2)
        dd=[]
        for curve in pl:
            s=curve.start_point; dd.append('M%.2f %.2f'%(s.x,s.y))
            for seg in curve.segments:
                if seg.is_corner: dd.append('L%.2f %.2f L%.2f %.2f'%(seg.c.x,seg.c.y,seg.end_point.x,seg.end_point.y))
                else: dd.append('C%.2f %.2f %.2f %.2f %.2f %.2f'%(seg.c1.x,seg.c1.y,seg.c2.x,seg.c2.y,seg.end_point.x,seg.end_point.y))
            dd.append('Z')
        col='#%02x%02x%02x'%tuple(int(round(v*255)) for v in np.clip(c,0,1))
        stroke='' if j==0 else ' stroke="%s" stroke-width="%d" stroke-linejoin="round"'%(col,UPS)  # covers the lighter rim the layer below leaves at the edges
        paths.append('<path fill="%s"%s fill-rule="evenodd" d="%s"/>'%(col,stroke,' '.join(dd)))
    svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">%s</svg>'%(w*UPS,h*UPS,w*UPS,h*UPS,''.join(paths))
    open(OUT%i,'w').write(svg)
    print(i,(x0,y0,x1,y1),[ '#%02x%02x%02x'%tuple(int(v*255) for v in c) for c in C], len(svg))
for i in range(8): run(i)
