import numpy as np, pickle, sys, os
from numba import njit
from scipy.spatial import cKDTree
from scipy import sparse
from scipy.sparse.linalg import splu
from scipy.sparse.csgraph import dijkstra, connected_components
from body import *
BD={g:pickle.load(open(f'{D}/{g}.pkl','rb')) for g in('female','male')}
def nrm(a): return a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
def vnormals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); o=np.zeros_like(P)
    for k in range(3): np.add.at(o,T[:,k],n)
    return nrm(o)
# ---------- subdivision (Catmull-Clark, as a sparse operator so every attribute follows) ----------
def subdiv(Q,n):
    E={};
    for f in Q:
        for k in range(4):
            a,b=f[k],f[(k+1)%4]; E.setdefault((min(a,b),max(a,b)),[]).append(0)
    ek={e:i for i,e in enumerate(E)}; ef=[[] for _ in ek]
    for fi,f in enumerate(Q):
        for k in range(4): ef[ek[tuple(sorted((f[k],f[(k+1)%4])))]].append(fi)
    ne,nf=len(ek),len(Q); r=[];c=[];d=[]
    def put(i,j,w): r.append(i);c.append(j);d.append(w)
    vf=[[] for _ in range(n)]; ve=[[] for _ in range(n)]; vb=[[] for _ in range(n)]
    for fi,f in enumerate(Q):
        for v in f: vf[v].append(fi); put(n+ne+fi,v,.25)
    for (a,b),i in ek.items():
        ve[a].append(b); ve[b].append(a)
        if len(ef[i])==2:
            put(n+i,a,.25);put(n+i,b,.25)
            for fi in ef[i]:
                for v in Q[fi]: put(n+i,v,.0625*1)
            # weights: 1/4(a+b) + 1/4*(f1+f2)
            for fi in ef[i]:
                for v in Q[fi]: put(n+i,v,0)
        else: put(n+i,a,.5);put(n+i,b,.5); vb[a].append(b); vb[b].append(a)
    for v in range(n):
        if not vf[v]: put(v,v,1); continue
        if vb[v]:
            put(v,v,.75)
            for b in vb[v][:2]: put(v,b,.125)
            continue
        k=len(vf[v]); m=len(ve[v])
        for fi in vf[v]:
            for w in Q[fi]: put(v,w,.25/(k*k))
        for w in ve[v]: put(v,w,.5*2/(m*k)); put(v,v,.5*2/(m*k))
        put(v,v,(k-3)/k)
    S=sparse.csr_matrix((d,(r,c)),shape=(n+ne+nf,n))
    S=sparse.diags(1/np.asarray(S.sum(1)).ravel())@S
    NQ=[]
    for fi,f in enumerate(Q):
        e=[n+ek[tuple(sorted((f[k],f[(k+1)%4])))] for k in range(4)]
        for k in range(4): NQ.append([f[k],e[k],n+ne+fi,e[k-1]])
    return S,np.array(NQ)
TQ=np.array([f[0] for f,g in zip(BF,BG) if g=='helper-tights'])
ids,inv=np.unique(TQ,return_inverse=True); TQ=inv.reshape(TQ.shape)
S1,Q1=subdiv(TQ,len(ids)); S2,Q2=subdiv(Q1,S1.shape[0]); SS=S2@S1
TT=np.concatenate([Q2[:,[0,1,2]],Q2[:,[0,2,3]]])
def arm_param(rest,g):
    s=np.zeros(len(rest)); 
    for sd in 'LR':
        A,B,C=[joint(rest_full[g],SK['bones'][f'{b}.{sd}']['head']) for b in('upperarm01','lowerarm01','wrist')]
        t1=((rest-A)@(B-A))/((B-A)@(B-A)); t2=((rest-B)@(C-B))/((C-B)@(C-B))
        q=np.where(t2>0,1+t2,np.minimum(t1,1)); side=(rest[:,0]>0)==(sd=='L'); s[side]=q[side]
    return s
rest_full={g:BD[g]['rest'] for g in BD}
class M:
    """Mesh with per-vertex attributes that interpolate through every cut."""
    def __init__(s,A,T,lab): s.A=A; s.T=T; s.lab=lab
    def __getattr__(s,k):
        A=s.__dict__['A']
        if k in A: return A[k]
        raise AttributeError(k)
    def copy(s): return M({k:v.copy() for k,v in s.A.items()},s.T.copy(),s.lab.copy())
def shell(g):
    b=BD[g]; f=lambda a: SS@a[ids]
    P=f(b['P']); rest=f(b['rest']); w=f(W19); A=dict(P=P,W=w,slim=f(b['slim'])-P,full=f(b['full'])-P)
    A['s']=arm_param(rest,g); A['aw']=w[:,[BI[x+y] for x in('arm','fore','hand') for y in 'LR']].sum(1)
    # cloth spans hollows of the body instead of following them
    N0=vnormals(P,TT); J=BD[g]['J']; cr=J[BI['thighL']][1]
    for front,hw,y0,y1,amt in((0,.055,cr-.1,cr+.14,1.),(1,.075,J[2][1]+.02,J[2][1]+.22,.75)):
        k=np.where((P[:,1]>y0)&(P[:,1]<y1)&(abs(P[:,0])<hw)&((N0[:,2]>-.2) if front else (N0[:,2]<.35))&(A['aw']<.3))[0]; e=np.where((abs(abs(P[:,0])-hw)<.008)&((N0[:,2]>.1) if front else (N0[:,2]<-.1))&(A['aw']<.3))[0]
        zy=cKDTree(P[e][:,1:2]).query(P[k][:,1:2],k=6)[1]; z=P[e][zy,2].mean(1); f=amt*np.clip((P[k,1]-y0)/.05,0,1)*np.clip((y1-P[k,1])/.05,0,1)*np.clip((hw-abs(P[k,0]))/.025,0,1); P[k,2]+=f*((np.maximum if front else np.minimum)(P[k,2],z)-P[k,2])
    A['N']=vnormals(P,TT); A['B']=P.copy()
    # smooth facing field separates front and back panels
    L=adj(TT,len(P)); z=A['N'][:,2].copy()
    for _ in range(25): z=.5*z+.5*(L@z)
    A['fz']=z
    return M(A,TT.copy(),np.zeros(len(TT),int))
def edges(T):
    e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); return np.unique(e,axis=0,return_counts=True)
def adj(T,n):
    e,_=edges(T); i=np.r_[e[:,0],e[:,1]]; j=np.r_[e[:,1],e[:,0]]; a=sparse.csr_matrix((np.ones(len(i)),(i,j)),shape=(n,n)); d=np.asarray(a.sum(1)).ravel(); return sparse.diags(1/np.maximum(d,1))@a
def cut(m,f,keep='pos',lab=None,snap=.22):
    """Cut along f=0. keep='pos' drops f<0; keep='both' labels the negative side with lab."""
    f=f.copy(); T=m.T; A=m.A; n=len(f); scale=1
    e,_=edges(T); a,b=e.T; cr=(f[a]*f[b]<0); a,b=a[cr],b[cr]; t=f[a]/(f[a]-f[b])
    # snap nearly-cut vertices on to the line by sliding them along their edge
    for (i,j,tt) in ((a,b,t),(b,a,1-t)):
        k=tt<snap; o=np.argsort(-tt[k]); ii,jj,ww=i[k][o],j[k][o],tt[k][o]
        new={}
        for x,y,w in zip(ii,jj,ww): new[x]=(y,w)
        if new:
            x=np.array(list(new)); y=np.array([v[0] for v in new.values()]); w=np.array([v[1] for v in new.values()])
            for q in A: A[q][x]=(A[q][x].T*(1-w)+A[q][y].T*w).T
            f[x]=0
    cr=(f[e[:,0]]*f[e[:,1]]<0); a,b=e[cr].T; t=f[a]/(f[a]-f[b]); key={(x,y):n+i for i,(x,y) in enumerate(zip(a,b))}
    for q in A: A[q]=np.concatenate([A[q],(A[q][a].T*(1-t)+A[q][b].T*t).T])
    f=np.r_[f,np.zeros(len(a))]; g=lambda x,y:key.get((min(x,y),max(x,y)))
    out=[];L=[];st=f[T]; mixed=(st>0).any(1)&(st<0).any(1)
    for tr,l in zip(T[mixed],m.lab[mixed]):
        poly=[]
        for k in range(3):
            x,y=tr[k],tr[(k+1)%3]; poly.append(x); z=g(x,y)
            if z is not None: poly.append(z)
        for s in(1,-1):
            p=[v for v in poly if f[v]*s>=0]
            if len(p)>=3 and any(f[v]*s>0 for v in p):
                for k in range(1,len(p)-1): out.append([p[0],p[k],p[k+1]]); L.append((l,s))
    T2=T[~mixed]; s2=np.sign(st[~mixed].sum(1)); 
    TT_=np.concatenate([T2,np.array(out,int).reshape(-1,3)]); lb=np.r_[m.lab[~mixed],np.array([x[0] for x in L],int)]; sg=np.r_[s2,np.array([x[1] for x in L],int)]
    if keep=='pos': k=sg>0; TT_=TT_[k]; lb=lb[k]
    else: lb=np.where(sg<0,lb+lab,lb)
    return compact(M(A,TT_,lb))
def compact(m):
    a=np.linalg.norm(np.cross(m.P[m.T[:,1]]-m.P[m.T[:,0]],m.P[m.T[:,2]]-m.P[m.T[:,0]]),axis=1)
    k=(m.T[:,0]!=m.T[:,1])&(m.T[:,1]!=m.T[:,2])&(m.T[:,0]!=m.T[:,2])&(a>1e-10); T=m.T[k]
    u,i=np.unique(T,return_inverse=True); return M({q:v[u] for q,v in m.A.items()},i.reshape(-1,3),m.lab[k])
def loops(T):
    """Ordered boundary paths following face orientation."""
    d=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); s=set(map(tuple,d)); nx={}
    for a,b in d:
        if (b,a) not in s: nx[int(a)]=int(b)
    out=[]; pv={b:a for a,b in nx.items()}
    while nx:
        st=next((a for a in nx if a not in pv),None) or next(iter(nx)); p=[st]; c=nx.pop(st)
        while c!=st and c in nx: p.append(c); c=nx.pop(c)
        closed=c==st
        if not closed: p.append(c)
        for v in p: pv.pop(v,None)
        out.append((np.array(p),closed))
    return sorted(out,key=lambda x:-len(x[0]))
# ---------- physics ----------
@njit(cache=True,fastmath=True)
def relax(X,V,E,L,C,w,n,lam):
    for _ in range(n):
        for k in range(len(E)):
            i,j=E[k,0],E[k,1]; wi,wj=w[i],w[j]; s=wi+wj
            if s==0: continue
            dx=X[i,0]-X[j,0];dy=X[i,1]-X[j,1];dz=X[i,2]-X[j,2]; l=(dx*dx+dy*dy+dz*dz)**.5+1e-12
            f=C[k]*(l-L[k])/(l*s)
            if C[k]<.2 and l>L[k]: f*=.3
            X[i,0]-=wi*f*dx;X[i,1]-=wi*f*dy;X[i,2]-=wi*f*dz;X[j,0]+=wj*f*dx;X[j,1]+=wj*f*dy;X[j,2]+=wj*f*dz
class Collider:
    def __init__(s,P,N): s.P=P; s.N=N; s.t=cKDTree(P)
    def push(s,X,gap,prev=None,mu=.35):
        d,i=s.t.query(X,k=3,distance_upper_bound=.12,workers=4); ok=np.isfinite(d[:,2]); i=np.where(np.isfinite(d),i,0); w=1/(np.where(np.isfinite(d),d,1e3)+1e-4)**2; w/=w.sum(1,keepdims=True)
        sd=(((X[:,None]-s.P[i])*s.N[i]).sum(2)*w).sum(1); n=nrm((s.N[i]*w[...,None]).sum(1)); g=gap if np.ndim(gap)==0 else gap
        h=ok&(sd<g)&(sd>-.09); pen=(np.broadcast_to(g,sd.shape)-sd)[h]; X[h]+=n[h]*pen[:,None]
        if prev is not None:
            dv=X[h]-prev[h]; X[h]-=dv*mu-(n[h]*((dv*n[h]).sum(1)*mu)[:,None])
        return h
def body_collider(g,extra=None):
    b=BD[g]; m=shell(g); P,N=[m.P],[m.N]
    f=np.array([t for f,gg in zip(BF,BG) if gg=='body' for t in([f[0][0],f[0][1],f[0][2]],[f[0][0],f[0][2],f[0][-1]])]); n=vnormals(b['P'],f); u=np.unique(f); rp=b['P'][u]
    far=(rp[:,1]>b['J'][3][1]-.02)|(rp[:,1]<b['J'][15][1]+.03); P.append(rp[far]); N.append(n[u][far])
    if extra is not None: P.append(extra[0]); N.append(extra[1])
    return Collider(np.concatenate(P),np.concatenate(N))
def simulate(X,Q,T,pin,col,gap,steps=70,stretch=1.,bend=.05,grav=4.5,iters=16,drag=.96,aniso=None,smooth=2):
    e,_=edges(T); L=np.linalg.norm(Q[e[:,0]]-Q[e[:,1]],axis=1)
    if aniso is not None: L=L*aniso(e)
    # bending: opposite corners of each shared edge
    a=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); op=np.r_[T[:,2],T[:,0],T[:,1]]; o=np.lexsort((a[:,1],a[:,0])); a=a[o]; op=op[o]; h=np.where((a[1:]==a[:-1]).all(1))[0]; be=np.stack([op[h],op[h+1]],1)
    bl=np.linalg.norm(Q[be[:,0]]-Q[be[:,1]],axis=1); E=np.concatenate([be,e]).astype(np.int64); LL=np.r_[bl,L*stretch]; C=np.r_[np.full(len(be),bend),np.ones(len(e))]
    rng=np.random.default_rng(1); k=np.r_[rng.permutation(len(be)),len(be)+rng.permutation(len(e))]; E,LL,C=E[k],LL[k],C[k]
    w=1.-pin; X=X.copy(); X0=X.copy(); V=np.zeros_like(X); dt=1/90
    # tethers: no point may drift further from its anchor than the cloth between them allows
    an=np.where(pin>.95)[0]; G=sparse.csr_matrix((np.r_[L,L],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(X),)*2); td=None
    if len(an): td,_,src=dijkstra(G,indices=an[::max(1,len(an)//400)],min_only=True,return_predecessors=True); td=td*1.0; src=np.where(src<0,0,src)
    for s in range(steps):
        V[:,1]-=grav*dt; V*=drag; p=X.copy(); X+=V*dt*w[:,None]
        relax(X,V,E,LL,C,w,iters//2,0.)
        if td is not None:
            dv=X-X[src]; l=np.linalg.norm(dv,axis=1)+1e-9; k=np.where((l>td)&np.isfinite(td)&(w>.5),td/l,1); X=X[src]+dv*k[:,None]
        relax(X,V,E,LL,C,w,iters//2,0.); col.push(X,gap,p); fx=w<.05; X[fx]=X0[fx]; X=X*w[:,None]+X0*(1-w[:,None]) if s<0 else X
        V=(X-p)/dt; sp=np.linalg.norm(V,axis=1); m=sp>.9; V[m]*=(.9/sp[m])[:,None]
    A=adj(T,len(X)); b=np.zeros(len(X),bool); 
    for l,_ in loops(T): b[l]=True
    for _ in range(smooth):
        for f in(.5,-.52): Y=X+f*(A@X-X); Y[b]=X[b]; X=Y
    col.push(X,gap); return X
# ---------- flattening ----------
def lscm(P,T,up=None):
    """Least-squares conformal flattening of one panel, scaled to metres with +v pointing up."""
    n=len(P); e1=P[T[:,1]]-P[T[:,0]]; e2=P[T[:,2]]-P[T[:,0]]; l=np.linalg.norm(e1,axis=1)+1e-12; ux=e1/l[:,None]; nn=nrm(np.cross(e1,e2)); uy=np.cross(nn,ux)
    x=np.stack([0*l,l,(e2*ux).sum(1)],1); y=np.stack([0*l,0*l,(e2*uy).sum(1)],1); ar=np.sqrt(np.maximum((x[:,1]*y[:,2]),1e-12)); m=len(T)
    wr=np.stack([x[:,2]-x[:,1],x[:,0]-x[:,2],x[:,1]-x[:,0]],1)/ar[:,None]; wi=np.stack([y[:,2]-y[:,1],y[:,0]-y[:,2],y[:,1]-y[:,0]],1)/ar[:,None]
    r=np.repeat(np.arange(m),3); c=T.ravel(); a=sparse.csr_matrix((wr.ravel(),(r,c)),shape=(m,n)); b=sparse.csr_matrix((wi.ravel(),(r,c)),shape=(m,n))
    A=sparse.bmat([[a,-b],[b,a]]).tocsc(); i,j=np.argmin(P[:,1]),np.argmax(P[:,1]); pins=np.array([i,j,n+i,n+j]); val=np.array([0,0,0,np.linalg.norm(P[i]-P[j])]); free=np.setdiff1d(np.arange(2*n),pins)
    Af=A[:,free]; s=splu((Af.T@Af+1e-10*sparse.eye(len(free))).tocsc()).solve(-Af.T@(A[:,pins]@val)); z=np.zeros(2*n); z[free]=s; z[pins]=val; U=np.stack([z[:n],z[n:]],1)
    d=lambda q:q[T[:,1]]-q[T[:,0]]; d2=lambda q:q[T[:,2]]-q[T[:,0]]; q=d(U);w=d2(U); k=np.sqrt(ar.__pow__(2).sum()/(np.abs(q[:,0]*w[:,1]-q[:,1]*w[:,0]).sum()+1e-12)); U*=k
    G=np.linalg.lstsq(np.c_[U-U.mean(0)],P[:,1]-P[:,1].mean(),rcond=None)[0]; t=np.arctan2(G[0],G[1]); c_,s_=np.cos(t),np.sin(t); return arap(U@np.array([[c_,s_],[-s_,c_]]),T,x,y)
def arap(U,T,x,y,it=30):
    """Relaxes a flattened panel until the cloth is neither stretched nor squashed, as if cut from a real roll."""
    n=len(U); q=np.stack([x,y],2); ang=lambda a,b,c:np.clip(((q[:,b]-q[:,a])*(q[:,c]-q[:,a])).sum(1)/(np.abs((q[:,b,0]-q[:,a,0])*(q[:,c,1]-q[:,a,1])-(q[:,b,1]-q[:,a,1])*(q[:,c,0]-q[:,a,0]))+1e-12),.02,12)
    E=[(0,1,ang(2,0,1)),(1,2,ang(0,1,2)),(2,0,ang(1,2,0))]; I=np.concatenate([T[:,a] for a,b,_ in E]); J=np.concatenate([T[:,b] for a,b,_ in E]); w=np.concatenate([c for *_,c in E])
    L=sparse.csr_matrix((np.r_[w,w,-w,-w],(np.r_[I,J,I,J],np.r_[I,J,J,I])),shape=(n,n))+1e-9*sparse.eye(n); s=splu(L.tocsc()); e=np.concatenate([q[:,a]-q[:,b] for a,b,_ in E]); m=len(T)
    for _ in range(it):
        d=U[I]-U[J]; H=np.einsum('i,ij,ik->ijk',w,d,e).reshape(3,m,2,2).sum(0); a=np.arctan2(H[:,1,0]-H[:,0,1],H[:,0,0]+H[:,1,1]); c,k=np.tile(np.cos(a),3),np.tile(np.sin(a),3); r=w[:,None]*np.stack([c*e[:,0]-k*e[:,1],k*e[:,0]+c*e[:,1]],1); B=np.stack([np.bincount(I,r[:,j],n)-np.bincount(J,r[:,j],n) for j in(0,1)],1); U=s.solve(B); U-=U.mean(0)
    return U
