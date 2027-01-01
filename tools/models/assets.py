import sys,io,struct,json,zipfile,re
from wardrobe import *
from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import ConvexHull
Z={k:zipfile.ZipFile(f'{D}/{f}') for k,f in dict(sys='sys.zip',gl='glasses01_cc0.zip',hat='hats01_cc0.zip',hair='hair01_cc0.zip',sh='shoes01_cc0.zip').items()}
NAMES={0:'main',1:'rib',2:'trim',3:'button',4:'metal',5:'sole',6:'inner',7:'cord',8:'lens',9:'hair'}
def write_glb(path,prims,extra=None):
    """prims: list of (name, arrays). Joint indices follow BONES; the page supplies the skeleton."""
    buf=bytearray(); views=[];acc=[];meshes=[];nodes=[];mats=[]
    def add(a,ct,ty,tg=None,mm=False,norm=False):
        while len(buf)%4: buf.append(0)
        o=len(buf); buf.extend(a.tobytes()); v=dict(buffer=0,byteOffset=o,byteLength=a.nbytes); 
        if tg: v['target']=tg
        views.append(v); d=dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        acc.append(d); return len(acc)-1
    for name,o in prims:
        n=len(o['X']); w=o['W']; ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True); q=np.round(ww*255).astype(int); q[:,0]+=255-q.sum(1)
        col=np.stack([o.get('ao',np.ones(n)),np.clip(o.get('sd',np.full(n,.03))/.03,0,1),np.ones(n),np.ones(n)],1)
        at=dict(POSITION=add(o['X'].astype('<f4'),5126,'VEC3',34962,True),NORMAL=add(nrm(o['Xn']).astype('<f4'),5126,'VEC3',34962),TEXCOORD_0=add(o['uv'].astype('<f4'),5126,'VEC2',34962),COLOR_0=add((np.clip(col,0,1)*255).round().astype('u1'),5121,'VEC4',34962,norm=True),JOINTS_0=add(ix.astype('u1'),5121,'VEC4',34962),WEIGHTS_0=add(q.astype('u1'),5121,'VEC4',34962,norm=True))
        names=[k for k in('slim','full','under','tuck') if k in o and np.abs(o[k]).max()>1e-5]; tg=[dict(POSITION=add(o[k].astype('<f4'),5126,'VEC3',34962,True)) for k in names]
        idx=add(o['T'].astype('<u4').ravel(),5125,'SCALAR',34963); p=dict(attributes=at,indices=idx,material=len(mats)); mats.append(dict(name=name,doubleSided=True))
        if tg: p['targets']=tg
        m=dict(name=name,primitives=[p]); 
        if tg: m['extras']=dict(targetNames=names); m['weights']=[0]*len(tg)
        nodes.append(dict(mesh=len(meshes),name=name)); meshes.append(m)
    g=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))),extras=extra or {})],nodes=nodes,meshes=meshes,materials=mats,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(buf))]); j=json.dumps(g).encode(); j+=b' '*(-len(j)%4); buf.extend(b'\0'*(-len(buf)%4))
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
VAR={}
def variant(g):
    if g not in VAR:
        s=SPEC[g]; out=[]
        for dw in(0,-.3,.22):
            V=macro(g,**{**s,'weight':s['weight']+dw}); P,J,Mx=pose(V,relaxed(g)); A=np.stack([Mx[n] for n in FULL]); body=np.unique([i for f,gg in zip(BF,BG) if gg=='body' for i in f[0]]); out.append((V,A,P[body,1].min()))
        VAR[g]=out
    return VAR[g]
def read(zf,pat): 
    n=[x for x in Z[zf].namelist() if re.search(pat,x)]; return Z[zf].read(n[0]) if n else None
def fit(g,zf,folder,obj=None):
    """Fit a MakeHuman-format asset to this body, in its pose, for all three builds."""
    c=read(zf,folder+r'/[^/]*\.mhclo$').decode('utf8','ignore').splitlines(); sc={};R_=[];on=False
    for l in c:
        t=l.split()
        if not t: 
            continue
        if t[0] in('x_scale','y_scale','z_scale'): sc[t[0][0]]=(int(t[1]),int(t[2]),float(t[3]))
        elif t[0]=='verts': on=True
        elif on and re.match(r'^-?\d',t[0]): R_.append(([int(t[0])]*3,[1,0,0],[0,0,0]) if len(t)==1 else ([int(a) for a in t[:3]],[float(a) for a in t[3:6]],[float(a) for a in t[6:9]] if len(t)>=9 else [0,0,0]))
        elif on and R_: on=False
    I=np.array([r[0] for r in R_]); B=np.array([r[1] for r in R_]); O=np.array([r[2] for r in R_]); v,vt,F,G=load_obj(read(zf,folder+r'/[^/]*\.obj$').decode('utf8','ignore')); I=I[:len(v)];B=B[:len(v)];O=O[:len(v)]
    Ws=(W[I]*B[...,None]).sum(1); Ws=np.maximum(Ws,0); Ws/=Ws.sum(1,keepdims=True); W1=np.zeros((len(v),NB))
    for n,i in FI.items(): W1[:,BI[reduce(n)]]+=Ws[:,i]
    res=[]
    for V,A,lo in variant(g):
        s=np.array([abs(V[sc[a][0]][k]-V[sc[a][1]][k])/sc[a][2] if a in sc else 1 for k,a in enumerate('xyz')]); p=(V[I]*B[...,None]).sum(1)+O*s; X=np.einsum('vb,bij->vij',Ws,A); res.append(((np.einsum('vij,vj->vi',X[:,:3,:3],p)+X[:,:3,3])-[0,lo,0])*.1)
    key={};T=[];vi=[];ui=[]
    for f,uv in F:
        q=[]
        for a,b in zip(f,uv):
            if (a,b) not in key: key[(a,b)]=len(vi); vi.append(a); ui.append(b)
            q.append(key[(a,b)])
        for k in range(1,len(q)-1): T.append([q[0],q[k],q[k+1]])
    vi=np.array(vi);T0=np.array([[f[0],f[k],f[k+1]] for f,_ in F for k in range(1,len(f)-1)]); N=vnormals(res[0],T0); uv=vt[np.minimum(np.array(ui),len(vt)-1)].copy(); uv[:,1]=1-uv[:,1]
    return dict(X=res[0][vi],Xn=N[vi],slim=(res[1]-res[0])[vi],full=(res[2]-res[0])[vi],W=W1[vi],uv=uv,T=np.array(T))
def tex(zf,pat,name,size=1024,tint=False,alpha=False,q=82):
    im=Image.open(io.BytesIO(read(zf,pat))); im=im.convert('RGBA' if alpha else 'RGB')
    if max(im.size)>size: im=im.resize((size,int(size*im.height/im.width)),Image.LANCZOS)
    if tint:
        a=np.asarray(im).astype(float); L=a[...,:3]@[.3,.59,.11]; m=a[...,3]>60 if alpha else np.ones_like(L,bool); lo,hi=np.percentile(L[m],[1,98]); L=np.clip((L-lo*.6)/(hi-lo*.6+1e-6),0,1)**(.8 if L[m].mean()<90 else 1)
        L=L*(.86/max(.35,np.percentile(L[m],75))); a=np.dstack([np.clip(L,0,1)*255]*3+([a[...,3]] if alpha else [])); im=Image.fromarray(a.astype('uint8'))
    im.save(f'tex/{name}.webp',quality=q,method=5)
def body(g):
    k=marks(g); b=BD[g]; sh=base(g); H=k['H']
    hole=((sh.P[:,1]>k['crotch']-.05)&(sh.P[:,1]<k['wb']-.03)|(sh.P[:,1]>k['waist']+.0)&(sh.P[:,1]<k['sh']+.055-.165))&(sh.aw<.12); t=cKDTree(sh.P)
    key={};prims={n:[] for n in('skin','feet')};vi=[];ui=[];gone=[]
    for (f,uv),gg in zip(zip([f for f in BF]),BG) if False else [(f,gg) for f,gg in zip(BF,BG)]:
        if gg!='body': continue
        c=b['P'][f].mean(0); d,i=t.query(c)
        if hole[i] and d<.03: gone.append(uv); continue
        part='feet' if W19[f][:,[BI['footL'],BI['footR']]].sum(1).mean()>.5 or c[1]<k['ank']-.0 else 'skin'; q=[]
        for a,u in zip(f,uv):
            if (a,u) not in key: key[(a,u)]=len(vi); vi.append(a); ui.append(u)
            q.append(key[(a,u)])
        prims[part]+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]] if len(q)==4 else [q]
    T0=np.array([[f[0],f[j],f[j+1]] for (f,_),gg in zip(BF,BG) if gg=='body' for j in(1,2)]); N=vnormals(b['P'],T0); vi=np.array(vi); uv=BT[np.array(ui)].copy(); uv[:,1]=1-uv[:,1]; o=dict(X=b['P'][vi],Xn=N[vi],slim=(b['slim']-b['P'])[vi],full=(b['full']-b['P'])[vi],W=W19[vi],uv=uv); out=[]
    # soft contact shading on the skin
    tr=cKDTree(b['P'][np.unique(T0)]); pu=b['P'][np.unique(T0)]; d,i=tr.query(o['X']+o['Xn']*.004,k=40); v=pu[i]-o['X'][:,None]; cc=np.clip((v*o['Xn'][:,None]).sum(2)/(d+1e-6)-.2,0,1)*np.clip(1-d/.05,0,1); o['ao']=np.clip(1-cc.sum(1)/14,.45,1)
    for n,T in prims.items():
        T=np.array(T); u,inv=np.unique(T,return_inverse=True); out.append((n,{**{q:a[u] for q,a in o.items()},'T':inv.reshape(-1,3)}))
    eye=fit(g,'sys','eyes/high-poly') if any('eyes/high-poly' in n for n in Z['sys'].namelist()) else None
    cor=(eye['uv'][eye['T']]>.87).all(2).all(1)
    for nme,tt in(('eyes',eye['T'][~cor]),('cornea',eye['T'][cor])): u,inv=np.unique(tt,return_inverse=True); out.append((nme,{**{q:a[u] for q,a in eye.items() if q!='T'},'T':inv.reshape(-1,3)}))
    out.append(('lashes',fit(g,'sys','eyelashes/eyelashes02'))); out.append(('brows',fit(g,'sys','eyebrows/'+('eyebrow010' if g=='female' else 'eyebrow012'))))
    for tone in('light','dark'):
        im=Image.open(io.BytesIO(read('sys',rf"skins/young_{'caucasian' if tone=='light' else 'african'}_{g}/[^/]*diffuse\.png"))).convert('RGB'); s=2048; im=im.resize((s,s),Image.LANCZOS); mk=Image.new('L',(s,s),0); dr=ImageDraw.Draw(mk)
        for u in gone: dr.polygon([(BT[q][0]*s,(1-BT[q][1])*s) for q in u],fill=255)
        inside=mk.filter(ImageFilter.MinFilter(9)); ring=np.asarray(mk.filter(ImageFilter.MaxFilter(21)),bool)&~np.asarray(mk,bool); a=np.asarray(im); flat=Image.new('RGB',(s,s),tuple(int(x) for x in a[ring].mean(0))); im.paste(flat,(0,0),mk.filter(ImageFilter.GaussianBlur(3)) if False else mk); im.save(f'tex/skin-{g}-{tone}.webp',quality=86,method=5)
    write_glb(f'glb/{g}/body.glb',out,dict(joints=[dict(name=n,parent=-1 if p is None else p,at=b['J'][i].round(5).tolist()) for i,(n,p,_) in enumerate(BONES)]))
def underlayer(g):
    """The base layer the model always wears: a vest and shorts."""
    k=marks(g); m=torso_top(g,k['hip']+.02,None,.098,.115,back=.06,p=2.6,arm=.28); m.A['X']=m.P+m.N*.0028; a=finish([m],g,'vest'); q=base(g); q=cut(q,np.minimum(k['wb']-.0-q.P[:,1],.5-q.aw)); q=cut(q,q.P[:,1]-k['crotch']+.075); q=cut(q,q.fz,'both',1); q.A['X']=q.P+q.N*.0026; b=finish([q],g,'shorts'); write_glb(f'glb/{g}/base.glb',[('vest',a[0]),('shorts',b[0])])
def slice_loop(g,pt,nm,off,n=160,yr=None,arm=.3,src=None):
    """A strap pulled taut round the body: the convex outline of a slanted slice."""
    m=base(g); nm=nrm(np.array(nm,float)); k=(abs((m.P-pt)@nm)<.008)&(m.aw<arm); 
    if yr: k&=(m.P[:,1]>yr[0])&(m.P[:,1]<yr[1])
    P=m.P[k]; u=nrm(np.cross(nm,[.3,.9,.1])); v=np.cross(nm,u); q=np.stack([(P-pt)@u,(P-pt)@v],1); h=q[ConvexHull(q).vertices]; c=h.mean(0); R=resample(np.c_[h,0*h[:,0]],n,True)[:,:2]; R=smooth_path(np.c_[R,0*R[:,0]],6,True)[:,:2]; tg=np.roll(R,-1,0)-np.roll(R,1,0); nn=nrm(np.c_[tg[:,1],-tg[:,0]]); nn*=np.sign((nn*(R-c)).sum(1))[:,None]; out=R+nn*off; f=lambda a:np.array(pt)+a[:,:1]*u+a[:,1:]*v; return f(out),nrm(f(out)-f(R))
def ribbon(like,P,N,w,t,part,closed=True):
    tg=nrm((np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0)); b=np.cross(tg,N); c=[(-w/2,0),(-w/2,t),(w/2,t),(w/2,0)]; rows=[]
    pr=[(-w/2,0),(-w/2*.98,t*.7),(-w/2*.9,t),(w/2*.9,t),(w/2*.98,t*.7),(w/2,0)]; G=np.stack([P+b*x+N*y for x,y in pr]); z=from_grid(like,G,part,closed)
    if (z.Xn.reshape(G.shape)[2]*N).sum(1).mean()<0: z.T=z.T[:,::-1]; z.A['Xn']*=-1
    return z
def rbox(like,c,size,part,R_=np.eye(3),r=.02,taper=1.,n=26,bulge=.0):
    """A soft rounded box: the body of a bag."""
    a=np.linspace(-np.pi/2,np.pi/2,n); b=np.linspace(0,2*np.pi,n*2,endpoint=False); e=.28; f=lambda x:np.sign(x)*abs(x)**e; G=np.zeros((n,n*2,3)); hx,hy,hz=np.array(size)/2
    for i,t in enumerate(a):
        y=f(np.sin(t)); q=abs(np.cos(t))**e; G[i]=np.stack([f(np.cos(b))*q*hx*(1+(taper-1)*(1-y)/2),np.full(len(b),y*hy),f(np.sin(b))*q*hz*(1+bulge*(1-y*y))],1)
    z=from_grid(like,G@R_.T+c,part,True); out=z.X-np.array(c)
    if (z.Xn*out).sum(1).mean()<0: z.T=z.T[:,::-1]; z.A['Xn']*=-1
    return z
def rigid(z,bone): z.A['W'][:]=0; z.A['W'][:,BI[bone]]=1; z.A['slim'][:]=0; z.A['full'][:]=0; return z
def gear(g,kind):
    k=marks(g); m=base(g); m.A['X']=m.P.copy(); m.A['Xn']=m.N; J=BD[g]['J']; b=BD[g]; parts=[]; over=.024
    for a in('under','tuck'): m.A.pop(a,None)
    def lift(z,N,d=over): z.A['under']=np.asarray(N).reshape(-1,3)*d; return z
    if kind=='belt':
        P,N=slice_loop(g,[0,k['wb']-.02,0],[0,1,-.06],.0085); z=ribbon(m,P,N,.034,.003,'main'); parts=[z]; i=np.argmax(P[:,2]); c=P[i]+[0,0,.004]; a=np.linspace(0,2*np.pi,40,endpoint=False); f=lambda x:np.sign(x)*abs(x)**.35; parts.append(tube(m,np.stack([c[0]+f(np.cos(a))*.024,c[1]+f(np.sin(a))*.021,np.full(40,c[2])],1),.0026,'metal',8,True)); parts.append(tube(m,[c+[-.022,0,.002],c+[0,0,.004],c+[.02,0,.002]],.0018,'metal',8))
    if kind=='necklace':
        P,N=slice_loop(g,[0,k['sh']+.055,-.005],[0,.80,-.60] if g=='female' else [0,.83,-.56],.003,yr=(k['sh']-.1,9)); z=tube(m,np.r_[P,P[:1]],.0011,'metal',6); parts=[z]; i=np.argmax(P[:,2]-P[:,1]); c=P[i]+[0,-.011,.005]; 
        th=np.linspace(0,np.pi,14); ph=np.linspace(0,2*np.pi,20,endpoint=False); G=np.stack([c+.0075*np.stack([np.sin(t)*np.cos(ph),np.full(20,np.cos(t)*1.15),np.sin(t)*np.sin(ph)],1) for t in th]); z=from_grid(m,G,'trim',True); 
        if (z.Xn*(z.X-c)).sum()<0: z.T=z.T[:,::-1]
        parts.append(z)
    if kind=='watch':
        A,B=J[BI['foreL']],J[BI['handL']]; ax=nrm(B-A); c=B-ax*.022; near=m.P[(m.W[:,BI['foreL']]+m.W[:,BI['handL']]>.5)&(abs((m.P-c)@ax)<.008)]; c=near.mean(0); out=nrm(np.array([1,.0,.25])-ax*(np.array([1,0,.25])@ax)); s=np.cross(ax,out); ru=np.abs((near-c)@out).max()+.0035; rs=np.abs((near-c)@s).max()+.0035; a=np.linspace(0,2*np.pi,60,endpoint=False); P=c+np.outer(np.cos(a)*ru,out)+np.outer(np.sin(a)*rs,s); N=nrm(np.outer(np.cos(a)*rs,out)+np.outer(np.sin(a)*ru,s)); parts=[ribbon(m,P,N,.018,.0025,'main')]; o=c+out*(ru+.001); a=np.linspace(0,2*np.pi,36,endpoint=False); ring=lambda r,h:o+out*h+np.outer(np.cos(a)*r,ax)+np.outer(np.sin(a)*r,s)
        for rows,pt in(([(.0165,0),(.0175,.003),(.0172,.006),(.0155,.0072),(.0145,.0066)],'metal'),([(.0148,.0062),(.0001,.0062)],'trim')):
            z=from_grid(m,np.stack([ring(*r) for r in rows]),pt,True); 
            if (z.Xn@out).mean()<0: z.T=z.T[:,::-1]
            parts.append(z)
        for L,an in((.0095,.5),(.007,2.4)): parts.append(tube(m,[o+out*.0068,o+out*.0068+(ax*np.cos(an)+s*np.sin(an))*L*.5,o+out*.0068+(ax*np.cos(an)+s*np.sin(an))*L],.0005,'metal',5))
        parts=[rigid(z,'handL') for z in parts]
    if kind=='handbag':
        h=b['P'][W19[:,BI['handR']]>.95]; h=h[(h[:,1]<1.4)]; c=np.array([h[:,0].mean(),h[:,1].min()+.045,h[:,2].mean()]); w=dict(like=m); R_=np.array([[0,0,-1],[0,1,0],[1,0,0]],float); bc=c+[-.004,-.235,0]; parts=[rbox(m,bc,(.27,.185,.1),'main',R_,taper=1.14,bulge=.15),rbox(m,bc+[0,.03,0],(.275,.13,.108),'trim',R_,taper=1.03)]
        for dx in(-.03,.03):
            t=np.linspace(0,np.pi,40); parts.append(tube(m,np.stack([c[0]+dx*(1-.75*np.sin(t)),bc[1]+.085+np.sin(t)**.75*(c[1]-bc[1]-.085),c[2]+np.cos(t)*.075],1),.0052,'trim',10))
        sx=-1; parts.append(rbox(m,bc+[sx*.0565,-.02,0],(.034,.026,.01),'metal',R_)); parts+= [rbox(m,bc+[dx,.088,dz],(.016,.02,.012),'metal') for dx in(-.03,.03) for dz in(-.075,.075)]; parts=[rigid(z,'handR') for z in parts]
    if kind=='crossbody':
        top_=np.array([-.085,k['sh']+.03,0]); low=np.array([.16,k['hip']-.0,0]); d=nrm(low-top_); nm=np.array([d[1],-d[0],0]); P,N=slice_loop(g,(top_+low)/2,nm,.021,yr=(k['hip']-.02,9)); z=lift(ribbon(m,P,N,.024,.003,'trim'),np.tile(N,(6,1))); z.A['W']=from_grid(m,np.stack([P]*6),'trim',True).W; parts=[z]; i=np.argmin(P[:,1]); side=m.P[(abs(m.P[:,1]-k['hip'])<.02)&(m.aw<.3)][:,0].max(); c=np.array([side+.062,k['hip']-.06,.03]); R_=np.array([[0,0,1],[0,1,0],[-1,0,0]],float)@np.eye(3); th=.18; Ry=np.array([[np.cos(th),0,np.sin(th)],[0,1,0],[-np.sin(th),0,np.cos(th)]]); R2=Ry@R_; bag=[rbox(m,c,(.235,.17,.066),'main',R2,bulge=.12),rbox(m,c+[.002,.026,0],(.24,.125,.073),'inner',R2),rbox(m,c+Ry@np.array([.038,-.03,0]),(.03,.032,.008),'metal',R2)]
        for z in bag: z.A['W'][:]=0; z.A['W'][:,0]=1; lift(z,np.tile([1.,0,0],(len(z.X),1)),.02); parts.append(z)
    if kind=='backpack':
        back=m.P[(abs(m.P[:,0])<.1)&(m.P[:,1]>k['waist'])&(m.P[:,1]<k['chest']+.1)&(m.aw<.2)][:,2].min(); c=np.array([0,k['chest']-.075,back-.085]); tilt=np.array([[1,0,0],[0,np.cos(.06),-np.sin(.06)],[0,np.sin(.06),np.cos(.06)]]); bag=[rbox(m,c,(.3,.42,.135),'main',tilt,bulge=.12,n=34),rbox(m,c+[0,-.08,-.07],(.235,.2,.06),'trim',tilt),rbox(m,c+[0,.215,.03],(.07,.012,.02),'trim',tilt)]; bag.append(tube(m,np.stack([np.linspace(-.1,.1,20),np.full(20,c[1]+.028),np.full(20,c[2]-.099)],1),.0022,'metal',6))
        for z in bag: z.A['W'][:]=0; z.A['W'][:,BI['chest']]=1; lift(z,np.tile([0,0,-1.],(len(z.X),1)),.03)
        parts=bag
        for sx in(1,-1):
            P,N=slice_loop(g,[sx*.105,k['chest'],0],[1,0,0],.021,yr=(k['waist']+.03,9)); i=np.where((P[:,2]>.0)|(P[:,1]>k['sh']-.02))[0]; s=np.where(np.diff(i)>1)[0]; i=np.r_[i[s[0]+1:],i[:s[0]+1]] if len(s) else i; P,N=P[i],N[i]
            if P[0,1]<P[-1,1]: P,N=P[::-1],N[::-1]
            e=np.linspace(0,1,24)[1:,None]; end=np.array([sx*.12,c[1]-.17,back-.03]); mid=np.array([sx*.16,(P[-1,1]+end[1])/2-.01,.02]); a=P[-1]; tail=a*(1-e)**2+2*mid*e*(1-e)+end*e**2; st=np.array([sx*.08,P[0,1]-.03,back-.03]); hd=st*(1-e[::-1])+P[0]*e[::-1]; hd=st+(P[0]-st)*np.linspace(0,1,8)[:-1,None]; N=np.r_[np.tile(N[0],(7,1)),N,np.tile(nrm(np.array([sx,0,.3])),(23,1))]; P=np.r_[hd,P,tail]; P=smooth_path(P,8,False); parts.append(lift(ribbon(m,P,N,.042,.007,'trim',False),np.tile(N,(6,1))*[1,1,1]))
    if kind=='beanie':
        hd=b['P'][np.unique([i for f,gg in zip(BF,BG) if gg=='body' for i in f[0]])]; hw=W19[np.unique([i for f,gg in zip(BF,BG) if gg=='body' for i in f[0]])]; hd=hd[(hw[:,BI['head']]>.9)]; ty=hd[:,1].max(); c=np.array([0,ty-.07,hd[(hd[:,1]>ty-.1)][:,2].mean()]); hx=abs(hd[hd[:,1]>ty-.12][:,0]).max()+.016; sl=hd[hd[:,1]>ty-.1]; zf,zb=sl[:,2].max()+.014,sl[:,2].min()-.016; hz=(zf-zb)/2; c[2]=(zf+zb)/2; a=np.linspace(0,2*np.pi,120,endpoint=False); t=np.linspace(0,np.pi/2,26); rows=[]
        til=lambda G:(G-c)@np.array([[1,0,0],[0,np.cos(.2),np.sin(.2)],[0,-np.sin(.2),np.cos(.2)]]).T+c
        for q in t[::-1]: r=np.sin(q)**.72; rows.append(np.stack([c[0]+np.sin(a)*hx*r*(1+.006*np.sin(a*9+q*4)),np.full(120,c[1]+.03+np.cos(q)*.118),c[2]+np.cos(a)*hz*r],1))
        main=from_grid(m,til(np.stack(rows)),'main',True); cf=[(1.0,.033),(1.045,.03),(1.06,.01),(1.06,-.015),(1.045,-.026),(1.01,-.028)]; cuff=from_grid(m,til(np.stack([np.stack([c[0]+np.sin(a)*hx*r,np.full(120,c[1]+y),c[2]+np.cos(a)*hz*r],1) for r,y in cf])),'rib',True); parts=[main,cuff]
        for z in parts:
            if (z.Xn*(z.X-c)).sum()<0: z.T=z.T[:,::-1]
            rigid(z,'head')
    for z in parts: z.A['Xn']=vnormals(z.X,z.T)
    o=finish(parts,g,kind,False)
    for v in o.values(): v['sd'][:]=.03
    write_glb(f'glb/{g}/{kind}.glb',[(NAMES[p],v) for p,v in o.items()])
def uvm(o,s=1.): return o
PACK={'trainer':('sys','clothes/shoes05'),'boot':('sh','clothes/toigo_ankle_boots_male'),'dress-shoe':('sys','clothes/shoes03'),'loafer':('sys','clothes/shoes01'),'heel':('sh','clothes/toigo_stiletto_booties'),'flat':('sh','clothes/toigo_ballet_flats'),'fedora':('sys','clothes/fedora01'),'cap':('hat','clothes/toigo_maga_hat'),'round':('gl','clothes/toigo_round_glasses_leopard'),'square':('gl','clothes/spamrakuen_tbm_glasses_frames_01'),
 'hair-bun':('hair','hair/rehmanpolanski_hair_bun_brown'),'hair-long':('sys','hair/long01'),'hair-wavy':('hair','hair/culturalibre_hair_01'),'hair-curls':('sys','hair/afro01'),'hair-crop':('sys','hair/short02'),'hair-short':('sys','hair/short04'),'hair-pixie':('sys','hair/short03'),'hair-bob':('sys','hair/bob01'),'hair-ponytail':('sys','hair/ponytail01'),'hair-textured':('sys','hair/short01')}
def pack(g,n):
    zf,f=PACK[n]; o=fit(g,zf,f); ex={}
    if n.startswith('hair'): part='hair'
    elif n in('round','square'): part='main'
    else: part='main'
    if n in('trainer','boot','dress-shoe','loafer','heel','flat'): ex['lift']=float(max(0,-o['X'][:,1].min())); ex['top']=float(o['X'][:,1].max())
    prims=[(part,o)]
    if n in('round','square'):
        # lenses: close the inside rim of each frame with a slightly domed disc
        X=o['X']; fr=X[X[:,2]>X[:,2].max()-.02]
        for sx in(1,-1):
            s=fr[fr[:,0]*sx>.008]; c=(s.max(0)+s.min(0))/2; hw,hh=(np.ptp(s[:,0])/2,np.ptp(s[:,1])/2); e=1 if n=='round' else .62; a=np.linspace(0,2*np.pi,48,endpoint=False); f_=lambda v:np.sign(v)*abs(v)**e; k=.9 if n=='round' else .86
            bd=np.stack([c[0]+f_(np.cos(a))*hw*k,c[1]+f_(np.sin(a))*hh*k],1); near=cKDTree(s[:,:2]).query(bd,k=6)[1]; zz=smooth_path(s[near,2].mean(1)[:,None],8,True)[:,0]; G=np.stack([np.stack([c[0]+(bd[:,0]-c[0])*r,c[1]+(bd[:,1]-c[1])*r,zz.mean()+(zz-zz.mean())*r+.002*(1-r*r)],1) for r in(1,.66,.33,.001)]); z=from_grid(base_like(g),G,'lens',True); z=rigid(z,'head')
            if z.Xn[:,2].mean()<0: z.T=z.T[:,::-1]; z.A['Xn']*=-1
            prims.append(('lens',dict(X=z.X,Xn=z.Xn,W=z.W,uv=np.zeros((len(z.X),2)),T=z.T)))
    write_glb(f'glb/{g}/{n}.glb',prims,ex); return ex
def base_like(g): m=base(g); m.A['X']=m.P; return m
def cloth(g,n): write_glb(f'glb/{g}/{n}.glb',[(NAMES[p],v) for p,v in finish(MAKE[n](g),g,n).items()])
def textures():
    for n,(zf,pat,kw) in {'trainer':('sys','shoes05_diffuse',dict(tint=True)),'boot':('sh','toigo_ankle_boots_male/BootsAnkleM.png',dict(tint=True)),'boot-n':('sh','toigo_ankle_boots_male/BootsAnkle-norm',{}),'dress-shoe':('sys','shoes03_diffuse',dict(tint=True)),'loafer':('sys','shoes01_diffuse',dict(tint=True)),'loafer-n':('sys','shoes01_normal',{}),'heel':('sh','bootiesUV',dict(tint=True)),'heel-n':('sh','bootiesNORM',{}),'fedora':('sys','fedora01/fedora_diffuse',dict(tint=True)),'fedora-n':('sys','fedora01/fedora_normal',{}),'eye':('sys',r'eyes/.*brown_eye\.png',{}),'lashes':('sys','eyelashes02/eyelashes02.png',dict(alpha=True)),'brows-female':('sys','eyebrow010/eyebrow010.png',dict(alpha=True)),'brows-male':('sys','eyebrow012/eyebrow012.png',dict(alpha=True)),
      'hair-bun':('hair','Hair_bun_brown.png',dict(tint=True,alpha=True)),'hair-long':('sys','long01_diffuse',dict(tint=True,alpha=True)),'hair-wavy':('hair','culturalibre_hair_01/diffuse_black',dict(tint=True,alpha=True)),'hair-curls':('sys','afro_diffuse',dict(tint=True,alpha=True)),'hair-crop':('sys','short02_diffuse',dict(tint=True,alpha=True)),'hair-short':('sys','short04_diffuse',dict(tint=True,alpha=True)),'hair-pixie':('sys','short03_diffuse',dict(tint=True,alpha=True)),'hair-bob':('sys','bob01_diffuse',dict(tint=True,alpha=True)),'hair-ponytail':('sys','ponytail01_diffuse',dict(tint=True,alpha=True)),'hair-textured':('sys','short01_diffuse',dict(tint=True,alpha=True))}.items():
        try: tex(zf,pat,n,**kw)
        except Exception as e: print('tex',n,e)
if __name__=='__main__':
    import time,traceback
    g=sys.argv[1]
    if g=='tex': textures(); sys.exit()
    for n in sys.argv[2].split(','):
        t=time.time()
        try: r={'body':body,'base':underlayer}[n](g) if n in('body','base') else pack(g,n) if n in PACK else gear(g,n) if n in('belt','necklace','watch','handbag','crossbody','backpack','beanie') else cloth(g,n); print(g,n,round(time.time()-t,1),r or '',flush=True)
        except Exception: print('FAIL',g,n); traceback.print_exc()
