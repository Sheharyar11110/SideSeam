from cloth import *
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
_sh={}
def base(g):
    if g not in _sh: _sh[g]=shell(g)
    return _sh[g].copy()
def marks(g):
    J=BD[g]['J']; y=lambda n:J[BI[n]][1]; return dict(sh=y('armL'),hip=y('thighL'),crotch=y('thighL')-.085,wb=y('thighL')+(.105 if g=='female' else .075),waist=y('spine')+(.12 if g=='female' else .05),knee=y('shinL'),ank=y('footL'),chest=y('chest')+.13,H=y('armL')/1.413)
def label_panels(m):
    m=cut(m,.5-m.aw,'both',2); return cut(m,m.fz,'both',1)
def torso_top(g,hem,sleeve,w,front,back=.018,p=2.2,vee=False,open_=None,arm=.5):
    """Cut a top from the body shell. sleeve is arm distance (1 elbow, 2 wrist); None is sleeveless."""
    k=marks(g); m=base(g); H=k['H']; w=w*(1.2 if g=='male' else 1)
    c=min(hem-.0,9); stop=max(hem,k['crotch']+.05)
    m=cut(m,np.maximum(m.P[:,1]-stop,(m.aw-.5)*.5))
    if sleeve is None: m=cut(m,arm-m.aw)
    else: m=cut(m,np.maximum(sleeve-m.s,.5-m.aw))
    # the neck hole is punched along a tilted axis, so its edge is one smooth curve
    x=abs(m.P[:,0]); r=np.where((abs(x-w)<.008)&(m.aw<.5)&(m.P[:,1]>k['sh']))[0]; top=r[np.argmax(m.P[r,1])]; ys,zs=m.P[top,1:]; al=np.radians(38 if not vee else 30); up=np.array([0,np.cos(al),np.sin(al)]); dn=np.array([0,-np.sin(al),np.cos(al)]); c0=np.array([0,ys,zs]); q=m.P-c0; v=q@dn
    mid=x<.02; fr=np.where(mid&(m.N[:,2]>.1)&(m.P[:,1]>k['chest']-.1))[0]; bk=np.where(mid&(m.N[:,2]<-.1)&(m.P[:,1]>k['chest']))[0]
    rf=max(.03,v[fr[np.argmin(abs(m.P[fr,1]-(ys-front)))]]); rb=max(.03,-v[bk[np.argmin(abs(m.P[bk,1]-(ys-back)))]]); pw=1.12 if vee else p; rr=np.where(v>0,rf,rb); pf=np.where(v>0,pw,2.)
    f=((x/w)**pf+(abs(v)/rr)**pf)**(1/pf)-1; qx=x/w; fb=ys-back+back*np.minimum(qx,1)**2.5+np.maximum(qx-1,0)*.5-m.P[:,1]+np.where(m.aw>.5,1,0)
    fa=np.maximum(f*.06,(-.2-q@up)*2)+9*sm(-.06,-.14,m.fz); fb=fb+9*sm(.0,.08,m.fz); m=cut(m,np.minimum(fa,fb))
    if open_ is not None: m=cut(m,abs(m.P[:,0])-open_+np.maximum(-m.fz,0)*5)
    m=label_panels(m); m.meta=dict(stop=stop,hem=hem,ys=ys,w=w); return m
def boxy(m,Q,amt,ytop,ybot,nb=72):
    """Let the torso hang straight: each angle keeps the widest radius found above it."""
    t=(m.aw<.5); th=np.arctan2(Q[:,0],Q[:,2]-.02); r=np.hypot(Q[:,0],Q[:,2]-.02); y=Q[:,1]
    bi=((th+np.pi)/(2*np.pi)*nb).astype(int)%nb; ny=40; yi=np.clip(((ytop-y)/(ytop-ybot+1e-6)*ny).astype(int),0,ny-1); R=np.zeros((ny,nb)); k=t&(y<ytop)
    np.maximum.at(R,(yi[k],bi[k]),r[k])
    for i in range(ny):
        z=R[i]==0
        if z.any() and i: R[i][z]=R[i-1][z]
    R=np.maximum.accumulate(R,0)
    from scipy.ndimage import gaussian_filter
    R=gaussian_filter(R,(1.5,2),mode=('nearest','wrap')); a=(th+np.pi)/(2*np.pi)*nb-.5; f=a-np.floor(a); i0=np.floor(a).astype(int)%nb; rr=R[yi,i0]*(1-f)+R[yi,(i0+1)%nb]*f
    g=np.where(k,np.maximum(rr-r,0)*amt*sm(ytop,ytop-.06,y),0); s=(r+g)/(r+1e-9); Q=Q.copy(); Q[:,0]*=s; Q[:,2]=(Q[:,2]-.02)*s+.02; return Q
def ease(m,body,arm,shoulder=.006):
    k=sm(.25,.75,m.aw); e=body*(1-k)+arm*k; top=sm(.35,.9,m.N[:,1]); return m.P+m.N*(e*(1-top)+shoulder*top)[:,None]
def fair(Q,P,T,n=12):
    A=adj(T,len(P)); d=Q-P
    for _ in range(n): d=.4*d+.6*(A@d)
    return P+d
def extend(m,Q,pick,length,flare,step=.011,hull=.0,front_drop=0):
    """Continue the cloth below a hem loop: skirts, coat tails and long hems."""
    P=Q; n=max(2,int(length/step)); el={}
    for t,l in zip(m.T,m.lab):
        for k in range(3): el[(t[k],t[(k+1)%3])]=l
    for lp,closed in loops(m.T):
        if not pick(P[lp]): continue
        if 'gx' in m.A and closed: lp=np.roll(lp,-np.argmax(P[lp,1])); closed=False
        if not closed:
            y=P[lp,1]; ok=y<y.min()+.02; i=np.where(ok)[0]; br=np.where(np.diff(i)>1)[0]; lp=lp[i] if not len(br) else lp[max(np.split(i,br+1),key=len)]
        c=np.array([P[lp,0].min()+P[lp,0].max(),0,P[lp,2].min()+P[lp,2].max()])/2; d=P[lp]-c; d[:,1]=0; r=np.linalg.norm(d,axis=1); u=d/r[:,None]; rx,rz=abs(d[:,0]).max(),abs(d[:,2]).max(); el_r=1/np.sqrt((u[:,0]/rx)**2+(u[:,2]/max(rz,rx*.72))**2)
        base_n=len(P); N=len(lp); rings=[]; A={k:[v] for k,v in m.A.items()}; W=m.W[lp]
        for j in range(1,n+1):
            t=j/n; dep=t*length; rr=r+(np.maximum(el_r,r)-r)*sm(0,.12,dep)*(1 if hull else .5)+flare*dep; X=c+u*rr[:,None]; X[:,1]=P[lp,1]-dep; rings.append(X)
            a=min(.62,dep*1.5); L=1/(1+np.exp(-X[:,0]/.045)); w=W*(1-a); w[:,BI['thighL']]+=a*L; w[:,BI['thighR']]+=a*(1-L); w=w*(1-.25*t); w[:,0]+=.25*t
            sl=1+.8*min(1,dep*3)
            for k in A: A[k].append({'P':X,'W':w,'B':X}.get(k,m.A[k][lp]))
        m.A={k:np.concatenate(v) for k,v in A.items()}; P=np.concatenate([P]+rings); T=[];Lb=[]
        idx=lambda j:lp if j==0 else base_n+(j-1)*N+np.arange(N)
        for j in range(n):
            a,b=idx(j),idx(j+1)
            for i in range(N if closed else N-1):
                i2=(i+1)%N; l=el.get((a[i],a[i2])) if j==0 else Lb[len(Lb)-2*(N if closed else N-1)]
                if (i+j)%2: T+=[[a[i2],a[i],b[i]],[a[i2],b[i],b[i2]]]
                else: T+=[[a[i2],a[i],b[i2]],[a[i],b[i],b[i2]]]
                Lb+=[l,l]
        m.T=np.concatenate([m.T,np.array(T)]); m.lab=np.r_[m.lab,np.array(Lb,int)]
    return m,P
def loop_dist(P,T,test):
    l=[lp for lp,c in loops(T) if test(P[lp])]
    return cKDTree(P[np.concatenate(l)]).query(P)[0] if l else np.full(len(P),9.)
PART={'main':0,'rib':1,'trim':2,'button':3,'metal':4,'sole':5,'inner':6,'cord':7,'lens':8,'hair':9}
def band(m,X,test,width,part,lift=.0012,arm=None):
    """Turn a strip along an edge into its own part: cuffs, waistbands, neck ribs."""
    A=dict(m.A); A['X']=X; A['Xn']=vnormals(X,m.T); q=M(A,m.T,m.lab); d=loop_dist(X,m.T,test)
    if arm is not None: d=np.where((m.aw>.5)==arm,d,np.maximum(d,width+.01))
    old=q.lab.copy(); q.lab=old*1000; q=cut(q,d-width,'both',1,snap=.3); o,f=q.lab//1000,q.lab%1000; q.lab=np.where((f==1)&(o<8),o+8*PART[part],o); return q,q.A['X']
def smooth_edges(m,Q,n=6):
    Q=Q.copy(); A=adj(m.T,len(Q)); b=np.zeros(len(Q),bool); w=np.zeros(len(Q))
    for l,c in loops(m.T):
        if len(l)>20: Q[l]=smooth_path(Q[l],n,c)
        b[l]=True
    w[b]=1
    for _ in range(4): w=np.maximum(w,A@w)
    for _ in range(6): Y=A@Q; Q=np.where(b[:,None],Q,Q+.5*w[:,None]*(Y-Q))
    return Q
def patch(src,poly,part,lift=.0012,front=True,curve=None,both=True,roll=None,lab=0,plane=None):
    """Lay a shaped piece of cloth on a finished surface, outlined in front (or back) view."""
    out=[]
    for sx in((1,-1) if both else (1,)):
        q=src.copy(); pg=np.array(poly,float)*[sx,1]; x=q.X[:,:2]; d=np.full(len(x),9.); ins=np.zeros(len(x),bool)
        for i in range(len(pg)):
            a,b=pg[i],pg[(i+1)%len(pg)]; e=b-a; t=np.clip(((x-a)@e)/(e@e+1e-12),0,1); d=np.minimum(d,np.linalg.norm(x-a-t[:,None]*e,axis=1)); c=((a[1]>x[:,1])!=(b[1]>x[:,1]))&(x[:,0]<(b[0]-a[0])*(x[:,1]-a[1])/(b[1]-a[1]+1e-12)+a[0]); ins^=c
        f=np.where(ins,d,-d); nz=q.Xn[:,2]*(1 if front else -1); f=np.where(nz>-.05,f,-.05); f=np.where(q.aw>.5,-.05,f)
        if f.max()<=0: continue
        q=cut(q,f,snap=.3)
        if not len(q.T): continue
        cc=connected_components(sparse.csr_matrix((np.ones(len(q.T)*2),(np.r_[q.T[:,0],q.T[:,1]],np.r_[q.T[:,1],q.T[:,2]])),shape=(len(q.P),)*2),directed=False)[1]; big=np.bincount(cc).argmax(); q=compact(M(q.A,q.T[cc[q.T[:,0]]==big],q.lab[cc[q.T[:,0]]==big]))
        l=np.full(len(q.P),lift) if roll is None else lift+roll(q.X*[sx,1,1]); q.A['X']=q.X+q.Xn*l[:,None]; q.lab[:]=8*PART[part]+lab; out.append(q)
    return out
def from_grid(like,G,part,closed=False,flip=False):
    """A new piece from a (rows, cols, 3) grid, borrowing weights and shape changes from the nearest cloth."""
    r,c=G.shape[:2]; X=G.reshape(-1,3); i=cKDTree(like.X).query(X)[1]; A={k:v[i].copy() for k,v in like.A.items()}; A['X']=X; T=[]
    for a in range(r-1):
        for b in range(c if closed else c-1):
            p,q,s,t=a*c+b,a*c+(b+1)%c,(a+1)*c+b,(a+1)*c+(b+1)%c; T+=[[p,q,s],[q,t,s]]
    T=np.array(T); T=T[:,::-1] if flip else T; A['Xn']=vnormals(X,T); A['P']=X.copy(); A['B']=X.copy(); A['aw']=np.zeros(len(X)); return M(A,T,np.full(len(T),8*PART[part]))
def resample(X,n,closed):
    if closed: X=np.r_[X,X[:1]]
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))]; t=np.linspace(0,s[-1],n,endpoint=not closed); return np.stack([np.interp(t,s,X[:,k]) for k in range(3)],1)
def smooth_path(X,n,closed):
    for _ in range(n):
        Y=.5*X+.25*(np.roll(X,1,0)+np.roll(X,-1,0)); 
        if not closed: Y[0],Y[-1]=X[0],X[-1]
        X=Y
    return X
def neck_path(m,X,k,n=120):
    best=max(loops(m.T),key=lambda l:X[l[0],1].max()); p,closed=best
    if 'gx' in m.A and closed: p=np.roll(p,-np.argmin(X[p,1])); closed=False
    if not closed:
        q=X[p]; i=np.argmax(q[:,1]); bad=(q[:,1]<q[:,1].max()-.13)|((abs(m.P[p,0])<(m.A['gx'][p] if 'gx' in m.A else 0)+.004)&(q[:,2]>0)&(q[:,1]<q[:,1].max()-.03)); a=b=i
        while a>0 and not bad[a-1]: a-=1
        while b<len(p)-1 and not bad[b+1]: b+=1
        p=p[a:b+1]
    R=smooth_path(resample(X[p],n,closed),4,closed)
    if closed: R=np.roll(R,-np.argmax(R[:,2]-9*abs(R[:,0])*0),0)
    return R,closed
def collar(m,X,k,prof,part,n=120,gap=0.,thick=True,col=None,clear=.004):
    """Sweep a profile round the neck. prof(f) gives (out, up) pairs; f runs 0 at the back to 1 at centre front."""
    R,closed=neck_path(m,X,k,n); c=np.array([0,0,R[:,2].mean()*.6+R[:,2].min()*.4]); d=R-c; d[:,1]=0; o=nrm(d); ang=abs(np.arctan2(R[:,0],R[:,2]-c[2])); f=1-ang/np.pi
    if gap:
        keep=np.where(~((abs(R[:,0])<gap)&(R[:,2]>c[2])))[0]; s=np.where(np.diff(keep)>1)[0]; keep=np.r_[keep[s[0]+1:],keep[:s[0]+1]] if len(s) else keep; R,o,f=R[keep],o[keep],f[keep]; closed=False
    pr=np.array([prof(x) for x in f]); G=np.stack([R+o*pr[:,j,0:1]+np.array([0,1,0])*pr[:,j,1:2] for j in range(pr.shape[1])]); 
    if col is not None:
        q=G[1:].reshape(-1,3); col.push(q,clear); G[1:]=q.reshape(G[1:].shape)
        for _ in range(3): G[1:-1]=.5*G[1:-1]+.25*(G[:-2]+G[2:])
    z=from_grid(M({**m.A,'X':X},m.T,m.lab),G,part,closed); N=z.Xn.reshape(G.shape); r=np.argmax(G[...,1].mean(1)); r=min(max(r,1),len(G)-2)
    if N[r,:,1].mean()<0: z.T=z.T[:,::-1]; z.A['Xn']=-z.Xn
    return z
def spline_rows(pts,n):
    """Smooth rounded profile through control points."""
    from scipy.interpolate import PchipInterpolator,CubicSpline
    p=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)+1e-6)]; return CubicSpline(s/s[-1],p)(np.linspace(0,1,n))
def dots(m,X,pts,rad,part='button',front=True,thick=.0022,back=False):
    """Buttons and rivets set on to the cloth at front-view points."""
    Xn=vnormals(X,m.T); out=[]
    for x,y in pts:
        k=(Xn[:,2]*(1 if front else -1)>.2)&(m.aw<.5); i=np.where(k)[0]; j=i[np.argmin((X[i,0]-x)**2+(X[i,1]-y)**2)]; c=X[j].copy(); n=nrm(Xn[j]); u=nrm(np.cross(n,[0,1,0])); v=np.cross(u,n); a=np.linspace(0,2*np.pi,16,endpoint=False); ring=lambda r,h:c+n*h+np.outer(np.cos(a),u)*r+np.outer(np.sin(a),v)*r
        G=np.stack([ring(rad,0),ring(rad,thick),ring(rad*.78,thick*1.25),ring(rad*.68,thick*.7),ring(1e-5,thick*.7)]); q=from_grid(M({**m.A,'X':X},m.T,m.lab),G,part,True)
        for a_ in('W','slim','full'): q.A[a_][:]=m.A[a_][j]
        if np.einsum('ij,ij->i',q.Xn,np.broadcast_to(n,q.Xn.shape)).mean()<0: q.T=q.T[:,::-1]; q.A['Xn']*=-1
        for a_ in('under','tuck'):
            if a_ in m.A: q.A[a_]=np.broadcast_to(m.A[a_][j],q.X.shape).copy()
        out.append(q)
    return out
def tube(like,path,r,part,n=10,closed=False,flat=1.):
    p=np.array(path); t=nrm(np.gradient(p,axis=0)); up=np.array([0,0,1.]); u=nrm(np.cross(t,up)); v=np.cross(u,t); a=np.linspace(0,2*np.pi,n,endpoint=False)
    G=np.stack([p[i]+np.outer(np.cos(a),u[i])*r+np.outer(np.sin(a),v[i])*r*flat for i in range(len(p))]); return from_grid(like,G,part,True,flip=True)
# ---------- export ----------
def refine(t,X,mark):
    """Split the marked edges at their midpoints, keeping the mesh watertight. Returns new triangles and parent pairs."""
    n=len(X); key={}; par=[]
    for a,b in mark: key[(a,b)]=n+len(par); par.append((a,b))
    g=lambda a,b:key.get((min(a,b),max(a,b))); out=[]
    for a,b,c in t:
        e=[g(a,b),g(b,c),g(c,a)]; k=sum(x is not None for x in e)
        if k==0: out.append((a,b,c)); continue
        if k==3: p,q,r=e; out+=[(a,p,r),(p,b,q),(r,q,c),(p,q,r)]; continue
        while e[0] is None or (k==2 and e[1] is None): a,b,c=b,c,a; e=e[1:]+e[:1]
        if k==1: out+=[(a,e[0],c),(e[0],b,c)]
        else: out+=[(e[0],b,e[1]),(a,e[0],e[1]),(a,e[1],c)]
    return np.array(out),np.array(par).reshape(-1,2)
def near_border(t,X,width=.011,passes=2):
    """Edges close to a seam that are too long to carry clean topstitching."""
    bp=[resample(X[l],max(12,int(np.linalg.norm(np.diff(X[l],axis=0),axis=1).sum()/.0015)),cl) for l,cl in loops(t) if len(l)>3]; return cKDTree(np.concatenate(bp)) if bp else None
def finish(parts,g,name,closed_hems=True):
    """Merge parts, flatten each panel, measure seams and shading, and return export arrays."""
    prim={}
    allX=np.concatenate([p.X for p in parts]); allN=np.concatenate([vnormals(p.X,p.T) for p in parts]); b=base(g); occ=np.concatenate([allX[::3],b.P[::6]+b.N[::6]*-.002]); tr=cKDTree(occ)
    keys=('P','W','slim','full','X','Xn','under','tuck')
    for p in parts:
        p.A['Xn']=vnormals(p.X,p.T)
        d,i=tr.query(p.X+p.Xn*.002,k=48,distance_upper_bound=.05,workers=4); ok=np.isfinite(d)&(d>.004); v=occ[np.where(np.isfinite(d),i,0)]-p.X[:,None]; c=np.clip((v*p.Xn[:,None]).sum(2)/(np.where(ok,d,1)+1e-9)-.12,0,1)*ok*np.clip(1-np.where(ok,d,1)/.05,0,1); ao=np.clip(1-c.sum(1)/9,.25,1)
        # cavity from curvature deepens the folds
        A=adj(p.T,len(p.X)); cv=((A@p.X-p.X)*p.Xn).sum(1)
        for _ in range(2): cv=A@cv
        ed=np.median(np.linalg.norm(p.X[p.T[:,0]]-p.X[p.T[:,1]],axis=1)); ao=np.clip(ao-np.clip(cv/ed,-.12,.22)*1.6,.2,1)
        for _ in range(2): ao=.5*ao+.5*(A@ao)
        p.A['ao']=ao
        if p is parts[0] and name in('skinny','straight','bootcut','chino','jogger','wide','shorts'): p.lab=p.lab+4*((p.lab<4)&(p.P[p.T][:,:,0].mean(1)<0))  # each leg is its own pattern piece
        for lb in np.unique(p.lab):
            t=p.T[p.lab==lb]; u,inv=np.unique(t,return_inverse=True); t=inv.reshape(-1,3); q={k:p.A[k][u] for k in keys+('ao',) if k in p.A}
            if len(t)>12:
                for _ in range(3):
                    tr2=near_border(t,q['X'])
                    if tr2 is None: break
                    e,_c=edges(t); X=q['X']; L=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1); mid=(X[e[:,0]]+X[e[:,1]])/2; dm=tr2.query(mid)[0]; da=tr2.query(X)[0]; mk=e[(L>.0034)&(dm<.0085)&(_c>1)&(abs(dm-(da[e[:,0]]+da[e[:,1]])/2)>.0006)]
                    if not len(mk): break
                    t,pr=refine(t,X,mk)
                    for k_ in q: q[k_]=np.concatenate([q[k_],(q[k_][pr[:,0]]+q[k_][pr[:,1]])/2])
                u=np.arange(len(q['X']))
            tr2=near_border(t,q['X']) if len(t)>12 else None
            cc=connected_components(sparse.csr_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(u),)*2),directed=False)[1]; uv=np.zeros((len(u),2)); sd=np.full(len(u),.03)
            for c in np.unique(cc):
                v=np.where(cc==c)[0]; tt=t[cc[t[:,0]]==c]; mp=np.full(len(u),-1); mp[v]=np.arange(len(v)); tt=mp[tt]; X=q['X'][v]
                if len(tt)<4: continue
                big=len(tt)>60
                try: U=lscm(X,tt) if big else X[:,:2]
                except Exception: U=X[:,:2]
                if not np.isfinite(U).all() or np.ptp(U,0).max()>4: U=np.c_[X[:,0],X[:,1]]
                uv[v]=U+[.37*(lb%5),0]; lp=loops(tt)
                if big and tr2 is not None: sd[v]=np.minimum(tr2.query(X)[0],.03)
            q['uv']=uv; q['sd']=sd; q['T']=t; prim.setdefault(int(lb)//8,[]).append(q)
        if closed_hems and len(p.T)>400:
            # turned hem: a narrow strip folded to the inside so the cloth has thickness
            for l,cl in loops(p.T):
                if len(l)<12: continue
                lb=int(p.lab[np.isin(p.T,l[:3]).any(1)][0]); X=p.X[l]; n=p.Xn[l]; path=np.roll(X,-1,0)-np.roll(X,1,0); inw=nrm(np.cross(n,path)); w_=.016 if p is parts[0] else .003; r1=X-n*(.0022 if p is parts[0] else .0009); r2=r1+inw*w_; G=np.concatenate([X,r1,r2]); m=len(l); tt=[]
                for a in range(2):
                    for b_ in range(m if cl else m-1): i,j=a*m+b_,a*m+(b_+1)%m; tt+=[[i,i+m,j],[j,i+m,j+m]]
                tt=np.array(tt); q={k:np.concatenate([p.A[k][l]]*3) for k in keys if k in p.A}; q['X']=G; q['Xn']=np.concatenate([nrm(n-inw*.6),nrm(-inw),-n]); q['ao']=np.concatenate([p.ao[l]*.97,p.ao[l]*.85,p.ao[l]*(.45 if p is parts[0] else .7)]); q['uv']=np.c_[np.tile(np.cumsum(np.r_[0,np.linalg.norm(np.diff(X,axis=0),axis=1)]),3),np.repeat([0,.002,.018],m)]; q['sd']=np.full(3*m,.03); q['T']=tt; prim.setdefault(lb//8,[]).append(q)
    out={}
    for pt,qs in prim.items():
        n=0;T=[]
        for q in qs: T.append(q['T']+n); n+=len(q['X'])
        ks=[k for k in('X','Xn','W','slim','full','uv','sd','ao') ]; o={k:np.concatenate([q[k] for q in qs]) for k in ks}; o['T']=np.concatenate(T)
        for k in('under','tuck'):
            if any(k in q for q in qs): o[k]=np.concatenate([q.get(k,np.zeros_like(q['X'])) for q in qs])
        out[pt]=o
    return out

def shoulder_pin(m,k,Q):
    """Cloth resting on top of the shoulders carries the garment."""
    ny=vnormals(Q,m.T)[:,1]; return np.where((ny>.62)&(m.P[:,1]>k['sh']-.02)&(m.aw<.85),1.,0.)
