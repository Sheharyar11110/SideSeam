"""Builds posed female / male bodies from MakeHuman CC0 targets. Units: metres, y up, z forward."""
import numpy as np, json, re, os, zipfile, pickle
from scipy.spatial.transform import Rotation as R
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mh')
def load_obj(txt):
    v=[];vt=[];F=[];g='';G=[]
    for l in txt.splitlines():
        if l.startswith('v '): v.append([float(a) for a in l.split()[1:4]])
        elif l.startswith('vt '): vt.append([float(a) for a in l.split()[1:3]])
        elif l.startswith('g '): g=l[2:].strip()
        elif l.startswith('f '):
            p=[a.split('/') for a in l.split()[1:]]
            F.append(([int(a[0])-1 for a in p],[int(a[1])-1 if len(a)>1 and a[1] else 0 for a in p])); G.append(g)
    return np.array(v),np.array(vt) if vt else np.zeros((1,2)),F,G
BV,BT,BF,BG=load_obj(open(f'{D}/base.obj').read())
def target(p):
    o=np.zeros_like(BV)
    for l in open(f'{D}/t/{p}.target'):
        if l[0]=='#' or not l.strip(): continue
        i,x,y,z=l.split(); o[int(i)]=[float(x),float(y),float(z)]
    return o
T={}
def t(p):
    if p not in T: T[p]=target(p)
    return T[p]
def macro(g,muscle=0.5,weight=0.5,height=0.5,ideal=0.6,race=(.4,.35,.25)):
    o=BV.copy(); M='macrodetails/'
    for r,w in zip(('caucasian','african','asian'),race): o+=w*t(f'{M}{r}-{g}-young')
    mu={'averagemuscle':1-abs(muscle-.5)*2,'maxmuscle':max(0,muscle*2-1),'minmuscle':max(0,1-muscle*2)}
    we={'averageweight':1-abs(weight-.5)*2,'maxweight':max(0,weight*2-1),'minweight':max(0,1-weight*2)}
    for m,a in mu.items():
        for w,b in we.items():
            if a*b<1e-6: continue
            k=f'{g}-young-{m}-{w}'; o+=a*b*t(f'{M}universal-{k}')
            if height>.5: o+=a*b*(height*2-1)*t(f'{M}height/{k}-maxheight')
            if height<.5: o+=a*b*(1-height*2)*t(f'{M}height/{k}-minheight')
            o+=a*b*ideal*t(f'{M}proportions/{k}-idealproportions')
    for n,a in SHAPE[g].items():
        for p in ({n,n.replace('/l-','/r-'),n.replace('left','right')}): o+=a*t(p)
    return o
X_='expression/units/caucasian/'
SHAPE={'female':{'armslegs/l-upperarm-fat-decr':.5,'armslegs/l-upperarm-muscle-decr':.5,'armslegs/l-upperarm-shoulder-muscle-decr':.6,'armslegs/l-lowerarm-muscle-decr':.5,'armslegs/l-hand-scale-decr':.25,'torso/torso-vshape-decr':.35,'torso/torso-scale-horiz-decr':.3,'torso/torso-muscle-dorsi-decr':.5,'head/head-oval':.45,'chin/chin-width-decr':.35,'chin/chin-jaw-drop-decr':.3,'nose/nose-scale-horiz-decr':.35,'nose/nose-point-width-decr':.3,'eyes/l-eye-scale-incr':.35,'mouth/mouth-upperlip-volume-incr':.25,'cheek/l-cheek-bones-incr':.25,X_+'eyebrows-left-up':.22,X_+'eyebrows-left-inner-up':.3,X_+'mouth-corner-puller':.28},
 'male':{'torso/torso-vshape-decr':.2,'armslegs/l-upperarm-shoulder-muscle-decr':.3,'head/head-oval':.15,'nose/nose-scale-horiz-decr':.2,X_+'eyebrows-left-up':.3,X_+'eyebrows-left-inner-up':.35,X_+'mouth-corner-puller':.22}}
SK=json.load(open(f'{D}/default.mhskel')); WT=json.load(open(f'{D}/default_weights.mhw'))['weights']
# reduced skeleton: name, parent, source bone whose head is the joint
BONES=[('hips',None,'root'),('spine',0,'spine04'),('chest',1,'spine02'),('neck',2,'neck01'),('head',3,'head'),
 ('clavL',2,'clavicle.L'),('armL',5,'upperarm01.L'),('foreL',6,'lowerarm01.L'),('handL',7,'wrist.L'),
 ('clavR',2,'clavicle.R'),('armR',9,'upperarm01.R'),('foreR',10,'lowerarm01.R'),('handR',11,'wrist.R'),
 ('thighL',0,'upperleg01.L'),('shinL',13,'lowerleg01.L'),('footL',14,'foot.L'),
 ('thighR',0,'upperleg01.R'),('shinR',16,'lowerleg01.R'),('footR',17,'foot.R')]
NB=len(BONES); BI={b[0]:i for i,b in enumerate(BONES)}
def reduce(n):
    s='L' if n.endswith('.L') else 'R' if n.endswith('.R') else ''
    b=n.split('.')[0]
    if b in('root','pelvis','spine05'): return 'hips'
    if b in('spine04','spine03'): return 'spine'
    if b in('spine02','spine01','breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b in('clavicle','shoulder01'): return 'clav'+s
    if b.startswith('upperarm'): return 'arm'+s
    if b.startswith('lowerarm'): return 'fore'+s
    if b=='wrist' or b.startswith('finger') or b.startswith('metacarpal'): return 'hand'+s
    if b.startswith('upperleg'): return 'thigh'+s
    if b.startswith('lowerleg'): return 'shin'+s
    if b=='foot' or b.startswith('toe'): return 'foot'+s
    return 'head'
FULL=list(SK['bones']); FI={n:i for i,n in enumerate(FULL)}
W=np.zeros((len(BV),len(FULL)))
for n,l in WT.items():
    for i,w in l: W[int(i),FI[n]]+=w
# helper geometry without weights borrows from the nearest weighted vertex
from scipy.spatial import cKDTree
has=W.sum(1)>1e-6; near=cKDTree(BV[has]).query(BV[~has])[1]; W[~has]=W[np.where(has)[0][near]]
W/=W.sum(1,keepdims=True)
W19=np.zeros((len(BV),NB))
for n,i in FI.items(): W19[:,BI[reduce(n)]]+=W[:,i]
def joint(V,ref): return V[SK['joints'][ref]].mean(0)
def order():
    done=[];left=set(FULL)
    while left:
        for n in list(left):
            p=SK['bones'][n]['parent']
            if p is None or p in done: done.append(n); left.discard(n)
    return done
ORD=order()
def pose(V,rot):
    """rot: bone -> world-axis rotation applied about its head (then inherited by children)."""
    M={}
    for n in ORD:
        b=SK['bones'][n]; h=joint(V,b['head']); m=np.eye(4)
        if n in rot: r=rot[n].as_matrix(); m[:3,:3]=r; m[:3,3]=h-r@h
        M[n]=(M[b['parent']] if b['parent'] else np.eye(4))@m
    A=np.stack([M[n] for n in FULL]); X=np.einsum('vb,bij->vij',W,A)
    P=np.einsum('vij,vj->vi',X[:,:3,:3],V)+X[:,:3,3]
    J=np.array([(M[b[2]]@np.append(joint(V,SK['bones'][b[2]]['head']),1))[:3] for b in BONES])
    return P,J,M
def relaxed(g):
    r={}
    for s,k in(('L',1),('R',-1)):
        d=lambda x,y,z:R.from_euler('xyz',[x,y*k,z*k],degrees=True)
        r[f'clavicle.{s}']=d(0,0,-3)
        r[f'upperarm01.{s}']=d(4,0,-25 if g=='female' else -25)
        r[f'lowerarm01.{s}']=d(30,-6,0)
        r[f'wrist.{s}']=d(-4,0,4)
        r[f'foot.{s}']=d(0,0,3.6)
        for f in range(1,6):
            c=[0,0,9,12,16,20][f] if f>1 else 0
            for j in(1,2,3):
                n=f'finger{f}-{j}.{s}'
                if n in FI and f>1: r[n]=d(0,0,-c*(1 if j>1 else .8))
        r[f'upperleg01.{s}']=d(0,7,-4.2 if g=='female' else -3.6)
    return r
def make(g,**k):
    V=macro(g,**k); P,J,M=pose(V,relaxed(g)); return V,P,J
SPEC={'female':dict(muscle=.34,weight=.38,height=.62,ideal=.85),'male':dict(muscle=.58,weight=.45,height=.6,ideal=.85)}
def build(g):
    s=SPEC[g]; b,P,J=make(g,**s); _,Ps,Js=make(g,**{**s,'weight':s['weight']-.3}); _,Pf,Jf=make(g,**{**s,'weight':s['weight']+.22})
    lo=lambda P:P[[i for f,gg in zip(BF,BG) if gg=='body' for i in f[0]],1].min()
    sc=.1
    out=dict(P=P,J=J,slim=Ps,full=Pf,rest=b)
    y=lo(P); off=np.array([0,-y,0]); out['P']=(P+off)*sc; out['J']=(J+off)*sc; out['off']=off
    out['slim']=(Ps+[0,-lo(Ps),0])*sc; out['full']=(Pf+[0,-lo(Pf),0])*sc
    return out
if __name__=='__main__':
    for g in SPEC:
        b=build(g); pickle.dump(b,open(f'{D}/{g}.pkl','wb')); body=np.unique([i for f,gg in zip(BF,BG) if gg=='body' for i in f[0]])
        P=b['P'][body]; print(g,'height',P[:,1].max().round(3),'x',P[:,0].min().round(3),P[:,0].max().round(3)); print({n[0]:b['J'][i].round(3).tolist() for i,n in enumerate(BONES)})
