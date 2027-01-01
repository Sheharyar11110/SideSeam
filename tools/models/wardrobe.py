from garments import *
COL={}
def col(g,kind='body'):
    if (g,kind) not in COL: COL[g,kind]=body_collider(g)
    return COL[g,kind]
def sides(k,y): return k
def top(g,kind):
    k=marks(g); H=k['H']; S=lambda y:y; hipy=k['hip']
    o=dict(tee=dict(hem=hipy+.03,sl=.62,w=.083,front=.066,e=.012,ea=.022,box=.55),longtee=dict(hem=hipy-.07,sl=.98,w=.09,front=.075,e=.014,ea=.026,box=.6),
      sweat=dict(hem=hipy+.0,sl=1.96,w=.08,front=.058,e=.026,ea=.032,box=.75,long=1.07),hoodie=dict(hem=hipy-.02,sl=1.96,w=.085,front=.07,e=.03,ea=.034,box=.8,long=1.07),
      knit=dict(hem=hipy-.0,sl=1.96,w=.08,front=.05,e=.028,ea=.034,box=.7,long=1.08),vneck=dict(hem=hipy+.0,sl=1.96,w=.078,front=.17,vee=True,e=.016,ea=.02,box=.5,long=1.05),
      shirt=dict(hem=hipy-.05,sl=1.97,w=.066,front=.05,e=.017,ea=.024,box=.5,long=1.05,open=.0))[kind]
    m=torso_top(g,o['hem'],o['sl'],o['w'],o['front'],vee=o.get('vee',False)); meta=m.meta
    Q=fair(ease(m,o['e'],o['ea']*(.45+.55*sm(0,.4,m.s))*(1-(.72 if o['sl']>1.5 else 0)*sm(1.72,1.95,m.s))),m.P,m.T); Q=boxy(m,Q,o['box'],k['chest'],meta['stop']); Q=smooth_edges(m,Q)
    if o['hem']<meta['stop']-.005: m,Q=extend(m,Q,lambda p:p[:,1].max()<k['hip']+.05 and len(p)>60,meta['stop']-o['hem'],.0)
    ln=o.get('long',1.); s=m.s.copy(); aw=m.aw
    an=(lambda e:1+(ln-1)*((aw[e[:,0]]>.5)&(abs(s[e[:,0]]-s[e[:,1]])>.012)))
    y=m.P[:,1]; gap=np.where(aw>.5,.005,.006+.009*sm(k['wb']+.05,k['wb']-.02,y)); yt=vnormals(Q,m.T)[:,1]; pin=shoulder_pin(m,k,Q)
    X=simulate(Q,Q,m.T,pin,col(g),gap,aniso=an,steps=70,bend=.06 if kind!='knit' else .2)
    return m,X,o,k
def seal(m,X,g,k,tuckable=True):
    """Shapes for wearing the same top under a jacket, or tucked in."""
    B=m.B+m.N*.0065; dn=sm(k['wb']+.085,k['wb']-.005,m.P[:,1])*(m.aw<.5); ext=m.P[:,1]<k['crotch']+.045
    c=col(g); T=m.B.copy(); T=T+m.N*.0025; T=np.where(ext[:,None],T*[.93,1,.93],T)
    und=np.where(ext[:,None],X,B); m.A['under']=und-X; m.A['tuck']=(T-X)*dn[:,None]
def knit_like(g,kind):
    m,X,o,k=top(g,kind); seal(m,X,g,k); parts=[]; c=Collider(X.copy(),vnormals(X,m.T))
    neck=lambda p:p[:,1].max()>k['sh']+.02; hem=lambda p:p[:,1].max()<k['hip']+.1 and np.ptp(p[:,0])>.2; cuff=lambda p:np.ptp(p[:,0])<.2
    nw={'tee':.016,'longtee':.014,'sweat':.021,'hoodie':.0,'knit':.03,'vneck':.022}[kind]
    if nw: m,X=band(m,X,neck,nw,'rib',arm=False)
    if kind in('sweat','hoodie','knit','vneck'):
        m,X=band(m,X,hem,.055,'rib',arm=False); m,X=band(m,X,cuff,.055,'rib',arm=True)
    m.A['X']=X; parts=[m]; src=m.copy(); src.A['Xn']=vnormals(X,m.T)
    if kind=='hoodie':
        def prof(f):
            b=(1-f)**1.3; return spline_rows([(0,-.004),(.001,.02+.016*b),(.013+.02*b,.032+.018*b),(.03+.045*b,.016+.008*b),(.034+.062*b,-.016-.07*b),(.024+.045*b,-.03-.125*b),(.008,-.02-.10*b)],18)
        parts.append(collar(m,X,k,prof,'main',n=140,col=c,clear=.003))
        ys=o['hem']+.06; poly=[(-.085,ys+.19),(.085,ys+.19),(.145,ys+.07),(.145,ys+.005),(-.145,ys+.005),(-.145,ys+.07)]; parts+=patch(src,poly,'main',.003,both=False)
        R,_=neck_path(m,X,k); f=R[np.argmax(R[:,2])]
        for sx in(1,-1):
            p=np.array([[sx*(.022+.004*np.sin(t*5)),f[1]-.0-.2*t,0] for t in np.linspace(0,1,40)]); i=[np.argmin((X[:,0]-q[0])**2+(X[:,1]-q[1])**2+(src.Xn[:,2]<.1)*9) for q in p]; p[:,2]=smooth_path(X[i,2][:,None],6,False)[:,0]+.008; parts.append(tube(src,p,.0032,'cord'))
    if kind=='tee' and g=='male': pass
    return parts
def shirt(g):
    m,X,o,k=top(g,'shirt'); seal(m,X,g,k); m,X=band(m,X,lambda p:np.ptp(p[:,0])<.2,.06,'trim',arm=True); m.A['X']=X; src=m.copy(); src.A['Xn']=vnormals(X,m.T); c=Collider(X.copy(),src.Xn); parts=[m]
    R,_=neck_path(m,X,k); yt=R[np.argmax(R[:,2]),1]; lo=X[m.aw<.5][:,1].min()
    parts+=patch(src,[(-.016,yt+.01),(.016,yt+.01),(.016,lo-.02),(-.016,lo-.02)],'trim',.0016,both=False)
    def prof(f):
        pt=sm(.72,1,f); return spline_rows([(0,-.003),(-.004,.014),(-.004,.026-.008*pt),(.002,.029-.009*pt),(.008,.016-.006*pt),(.013+.004*pt,-.004-.012*pt),(.02+.008*pt,-.018-.03*pt)],14)
    parts.append(collar(m,X,k,prof,'trim',n=140,gap=.007,col=c,clear=.003))
    ys=np.arange(yt-.035,lo+.06,-.085); parts+=dots(m,X,[(0,y) for y in ys],.0055)
    px=.052; py=k['chest']+.035; parts+=patch(src,[(px,py),(px+.095,py),(px+.095,py-.1),(px+.0475,py-.118),(px,py-.1)],'trim',.0013,both=False)
    return parts
def outer(g,kind):
    k=marks(g); hip=k['hip']
    o=dict(bomber=dict(hem=hip+.03,e=.036,ea=.04,box=.85,long=1.07),trucker=dict(hem=hip+.035,e=.03,ea=.032,box=.6,long=1.04),biker=dict(hem=hip+.05,e=.025,ea=.027,box=.35,long=1.05),
      coat=dict(hem=k['knee']+.06,e=.04,ea=.038,box=.6,long=1.04,fl=.1),blazer=dict(hem=hip-.07,e=.029,ea=.029,box=.35,long=1.03,fl=.1),puffer=dict(hem=hip+.0,e=.045,ea=.045,box=.85,long=1.05),field=dict(hem=hip-.1,e=.036,ea=.034,box=.7,long=1.05,fl=.03))[kind]
    dbl=kind in('coat','blazer'); gapx={'coat':.03,'blazer':.02,'biker':.03}.get(kind,.016)
    m=torso_top(g,o['hem'],1.97,.082,.06 if not dbl else .07,open_=gapx); mt=m.meta; m.A['gx']=np.full(len(m.P),gapx)
    Q=fair(ease(m,o['e'],o['ea']*(.45+.55*sm(0,.4,m.s))*(1-(.55 if kind in('bomber','trucker','puffer') else .15)*sm(1.75,2.,m.s)),.016),m.P,m.T,16); Q=boxy(m,Q,o['box'],k['chest'],mt['stop']); Q=smooth_edges(m,Q)
    if o['hem']<mt['stop']-.005: m.A['gx']=np.full(len(m.P),gapx); m,Q=extend(m,Q,lambda p:p[:,1].min()<k['hip'] and np.ptp(p[:,0])>.25,mt['stop']-o['hem'],o.get('fl',0),hull=1)
    s,aw,ln=m.s,m.aw,o['long']; an=lambda e:1+(ln-1)*((aw[e[:,0]]>.5)&(abs(s[e[:,0]]-s[e[:,1]])>.012))
    gap=np.where(aw>.5,.0125,.0165+.006*sm(k['wb']+.05,k['wb']-.02,m.P[:,1])); gap=np.where(vnormals(Q,m.T)[:,1]>.6,.0125,gap)
    # the front edges are held so a jacket hangs open instead of swinging shut
    ed=(abs(m.P[:,0])<gapx+.004)&(m.fz>0)&(aw<.5); pin=np.where(ed,.9,0)*sm(k['hip']-.35,k['chest'],m.P[:,1]); pin=np.maximum(pin,shoulder_pin(m,k,Q))
    X=simulate(Q,Q,m.T,pin,col(g),gap,aniso=an,steps=60,bend=.3 if kind in('coat','blazer','biker','puffer') else .18)
    X[:,2]+=.0
    hemt=lambda p:True; cuff=lambda p:np.ptp(p[:,0])<.25 and p[:,1].max()<k['sh']-.2
    if kind=='puffer':
        N=vnormals(X,m.T); v=np.where(aw>.5,m.s*.27,m.P[:,1]); h=.062; f=np.abs(np.sin(np.pi*v/h))**.55; X=X+N*((f*.016-.003))[:,None]; m.A['quilt']=f
    A=dict(m.A); 
    if kind in('bomber',):
        m,X=band(m,X,cuff,.055,'rib',arm=True); d=lambda p:True
        q=M({**m.A,'X':X},m.T,m.lab); bot=X[(m.aw<.5)][:,1].min(); q=cut(q,np.where(q.aw>.5,1,q.X[:,1]-bot-.06),'both',8); m,X=q,q.X
    m.A['X']=X; src=m.copy(); src.A['Xn']=vnormals(X,m.T); c=Collider(X.copy(),src.Xn); parts=[m]; lo=X[m.aw<.5][:,1].min(); R,_=neck_path(m,X,k); yt=R[:,1].max(); yf=yt-.075
    def flip(fall,pt,stand=.024,wd=.026): 
        def prof(f):
            p=sm(.6,1,f); return spline_rows([(0,-.004),(-.002,stand*.6),(.001,stand),(.006,stand+.003),(wd*.5,stand*.35),(wd*.75,-fall*.5-pt*p*.5),(wd+.004,-fall-pt*p)],14)
        return prof
    if kind=='trucker':
        parts.append(collar(m,X,k,flip(.03,.03),'trim',col=c,clear=.005)); parts+=patch(src,[(gapx-.004,yt),(gapx+.03,yt),(gapx+.03,lo-.02),(gapx-.004,lo-.02)],'main',.0016)
        py=k['chest']+.05; x0=gapx+.045; parts+=patch(src,[(x0,py),(x0+.105,py),(x0+.105,py-.035),(x0+.0525,py-.058),(x0,py-.035)],'main',.004); parts+=patch(src,[(x0+.006,py-.01),(x0+.1,py-.01),(x0+.088,py-.14),(x0+.018,py-.14)],'main',.0018)
        parts+=patch(src,[(0,lo+.045),(.4,lo+.045),(.4,lo-.03),(0,lo-.03)],'main',.0022); parts+=patch(src,[(-.4,lo+.045),(.4,lo+.045),(.4,lo-.03),(-.4,lo-.03)],'main',.0022,front=False,both=False)
        ys=np.linspace(yf-.01,lo+.022,6); parts+=dots(m,X,[(gapx+.013,y) for y in ys],.0075,'metal')+dots(m,X,[(sx*(x0+.0525),py-.043) for sx in(1,-1)],.0075,'metal')
    if kind in('bomber','puffer'):
        h=.05 if kind=='bomber' else .075; th=.004 if kind=='bomber' else .016
        def prof(f): return spline_rows([(0,-.004),(.002+th*.8,h*.25),(.0+th,h*.6),(-.002+th*.5,h),(-.004-th*.3,h),(-.006-th*.4,h*.5),(-.006,0)],14)
        parts.append(collar(m,X,k,prof,'rib' if kind=='bomber' else 'main',col=None))
        for sx in(1,-1):
            pass
        parts+=patch(src,[(gapx-.004,yt),(gapx+.008,yt),(gapx+.008,lo-.02),(gapx-.004,lo-.02)],'metal',.0022); wy=k['wb']+.03
        parts+=patch(src,[(gapx+.07,wy-.0),(gapx+.085,wy+.005),(gapx+.13,wy-.13),(gapx+.115,wy-.135)],'trim',.0025)
    if kind=='field':
        parts.append(collar(m,X,k,flip(.035,.03),'main',col=c,clear=.005)); parts+=patch(src,[(gapx-.004,yt),(gapx+.034,yt),(gapx+.034,lo-.02),(gapx-.004,lo-.02)],'main',.002)
        x0=gapx+.05
        for (py,w,h,f) in((k['chest']+.06,.11,.125,.05),(k['wb']-.02,.13,.155,.055)):
            parts+=patch(src,[(x0,py-.01),(x0+w,py-.01),(x0+w,py-h),(x0,py-h)],'main',.006); parts+=patch(src,[(x0-.004,py),(x0+w+.004,py),(x0+w+.004,py-f*.7),(x0+w/2,py-f),(x0-.004,py-f*.7)],'main',.0095); parts+=dots(m,X+src.Xn*.01,[(sx*(x0+w/2),py-f*.74) for sx in(1,-1)],.0075)
        parts+=dots(m,X,[(gapx+.017,y) for y in np.linspace(yf-.01,lo+.1,7)],.0075)
    if dbl or kind=='biker':
        bk={'coat':k['waist']-.07,'blazer':k['waist']-.0,'biker':k['chest']-.05}[kind]; W_={'coat':.125,'blazer':.1,'biker':.115}[kind]; ny=yt-.085
        roll=lambda q:.006*np.clip((q[:,1]-bk)/.05,0,1)+.012*np.clip((q[:,1]-bk)/(yt-bk),0,1)*np.clip((q[:,0]-gapx)/.05,0,1)
        parts+=patch(src,[(gapx-.006,bk),(gapx+W_*.55,ny-.11),(gapx+W_,ny-.03),(gapx+W_*.66,ny-.012),(gapx+.028,yt+.03),(gapx-.006,yt+.03)],'main',.002,roll=roll)
        parts.append(collar(m,X,k,flip(.032 if kind!='biker' else .03,.045,.022,.03),'main',col=c,clear=.011))
        if kind!='biker':
            wy=k['wb']+(.0 if kind=='blazer' else -.02); parts+=patch(src,[(gapx+.055,wy),(gapx+.185,wy+.008),(gapx+.185,wy-.045),(gapx+.055,wy-.053)],'main',.0045); parts+=dots(m,X,[(gapx+.02,bk-.03-i*(.11 if kind=='coat' else .1)) for i in range(2)],.0115); 
            if kind=='blazer': py=k['chest']+.03; parts+=patch(src,[(gapx+.07,py),(gapx+.165,py+.014),(gapx+.165,py-.01),(gapx+.07,py-.024)],'main',.003,both=False)
        else:
            parts+=patch(src,[(gapx-.004,bk),(gapx+.007,bk),(gapx+.007,lo-.02),(gapx-.004,lo-.02)],'metal',.003)
            wy=k['wb']+.04; parts+=patch(src,[(gapx+.05,wy),(gapx+.055,wy+.008),(gapx+.17,wy-.05),(gapx+.165,wy-.058)],'metal',.003); parts+=patch(src,[(gapx+.07,k['chest']-.02),(gapx+.073,k['chest']-.011),(gapx+.16,k['chest']+.03),(gapx+.157,k['chest']+.021)],'metal',.003)
    return parts
def bottom(g,kind):
    k=marks(g); wb=k['wb']; ank=k['ank']; cr=k['crotch']
    o=dict(skinny=dict(end=ank+.01,h=.005,kn=.004,hm=-.004,ln=1.02),straight=dict(end=ank-.03,h=.008,kn=.008,hm=.012,ln=1.015),bootcut=dict(end=ank-.045,h=.007,kn=.004,hm=.044,ln=1.01),
       chino=dict(end=ank+.005,h=.01,kn=.01,hm=.004,ln=1.01),jogger=dict(end=ank+.0,h=.02,kn=.034,hm=.03,ln=1.06),wide=dict(end=ank-.045,h=.02,kn=.07,hm=.1,ln=1.0),shorts=dict(end=cr-.11,h=.014,kn=.035,hm=.035,ln=1.))[kind]
    m=base(g); m=cut(m,np.minimum(wb-m.P[:,1],.5-m.aw)); m=cut(m,m.P[:,1]-o['end'] if kind!='shorts' else m.P[:,1]-o['end']-.0)
    m=cut(m,m.fz,'both',1); y=m.P[:,1]; e=np.interp(y,[o['end'],k['knee'],cr,k['hip'],wb],[o['hm'],o['kn'],o['h']+.006,o['h'],.002]); Q=m.P.copy(); leg=sm(cr+.02,cr-.08,y)
    J=BD[g]['J']
    for sx,sd in((1,'L'),(-1,'R')):
        kk=(m.P[:,0]*sx>0); hp,kn_,an_=[J[BI[b+sd]] for b in('thigh','shin','foot')]; yy=[an_[1],kn_[1],hp[1]]; cx=np.interp(y,yy,[an_[0],kn_[0],hp[0]]); cz=np.interp(y,yy,[an_[2],kn_[2]-.01,hp[2]])
        d=np.stack([m.P[:,0]-cx,m.P[:,2]-cz],1); r=np.linalg.norm(d,axis=1)+1e-9
        # below the knee, blend towards a round tube so the leg falls cleanly
        tgt=r+e; lo=sm(k['knee']+.05,k['knee']-.12,y); tube_r=np.interp(y,[ank,k['knee']],[.05+o['hm'],.06+o['kn']]); tube_r=tube_r-(.03*sm(ank+.09,ank+.05,y) if kind=='jogger' else 0); tgt=tgt*(1-lo)+np.maximum(tube_r,r+.004)*lo; u=d/r[:,None]
        n=m.N*e[:,None]; A=m.P+n; B_=np.stack([cx+u[:,0]*tgt,y,cz+u[:,1]*tgt],1); q=A*(1-leg[:,None])+B_*leg[:,None]
        q[:,0]=np.where((leg>0)&(q[:,0]*sx<.003),.003*sx,q[:,0]) if kind!='wide' else q[:,0]; Q[kk]=q[kk]
    Q=fair(Q,m.P,m.T,8); pin=sm(wb-.045,wb-.03,y); gap=.0042
    an=lambda e_:1+(o['ln']-1)*((abs(y[e_[:,0]]-y[e_[:,1]])>.004)&(y[e_[:,0]]<cr))
    X=simulate(Q,Q,m.T,pin,col(g),gap,aniso=an,steps=60,bend=.3 if kind!='jogger' else .12)
    if kind in('jogger',): m,X=band(m,X,lambda p:p[:,1].max()<k['knee'],.05,'rib')
    d=loop_dist(X,m.T,lambda p:p[:,1].min()>k['hip']); q=cut(M({**m.A,'X':X},m.T,m.lab),d-.04,'both',8*PART['rib' if kind=='jogger' else 'trim'],snap=.3); m,X=q,q.X; m.A['X']=X; src=m.copy(); src.A['Xn']=vnormals(X,m.T); parts=[m]
    den=kind in('skinny','straight','bootcut','shorts'); t=wb-.04
    if kind!='jogger':
        parts+=patch(src,[(-.004,t),(.036,t),(.036,t-.1),(.02,t-.125),(-.004,t-.13)],'main',.0016,both=False); parts+=dots(m,X,[(.006,wb-.02)],.0085,'metal' if den else 'button')
        for x in(.075,.0) if 0 else (.085,): parts+=patch(src,[(x,wb+.002),(x+.011,wb+.002),(x+.011,t-.008),(x,t-.008)],'trim',.0045)
        parts+=patch(src,[(x-.0,wb+.002) for x in(.1,.111)]+[(.111,t-.008),(.1,t-.008)],'trim',.0045,front=False)
    if den:
        parts+=patch(src,[(.065,t),(.3,t),(.3,t-.085),(.15,t-.082),(.1,t-.06),(.075,t-.03)],'inner',.0012); parts+=patch(src,[(.045,t-.05),(.16,t-.045),(.155,t-.165),(.1,t-.195),(.05,t-.17)],'main',.0022,front=False); parts+=dots(m,X,[(sx*a,b) for sx in(1,-1) for a,b in((.066,t-.012),(.148,t-.078))],.0042,'metal')
    elif kind!='jogger': parts+=patch(src,[(.055,t-.06),(.15,t-.055),(.15,t-.064),(.055,t-.069)],'trim',.002,front=False)
    else:
        for sx in(1,-1):
            p=np.array([[sx*(.008+.012*t_),wb-.02-.14*t_,0] for t_ in np.linspace(0,1,30)]); i=[np.argmin((X[:,0]-q_[0])**2+(X[:,1]-q_[1])**2+(src.Xn[:,2]<.1)*9) for q_ in p]; p[:,2]=smooth_path(X[i,2][:,None],6,False)[:,0]+.005; parts.append(tube(src,p,.0028,'cord'))
    return parts
def skirt(g,kind):
    k=marks(g); wb=k['wb']+.03; m=base(g); m=cut(m,np.minimum(wb-m.P[:,1],.5-m.aw)); m=cut(m,m.P[:,1]-wb+.075); m=cut(m,m.fz,'both',1); Q=m.P+m.N*(.004+.02*sm(wb-.04,wb-.08,m.P[:,1]))[:,None]
    end=k['crotch']-.13 if kind=='mini' else k['knee']-.17; L=wb-.075-end; fl=.32 if kind=='mini' else .2; m,Q=extend(m,Q,lambda p:p[:,1].max()<wb-.03,L,fl,hull=1); y=m.P[:,1]=Q[:,1]
    Q=pleat(Q,wb-.05,end,24 if kind=='mini' else 44,.014 if kind=='mini' else .011)
    X=simulate(Q,Q,m.T,sm(wb-.05,wb-.03,Q[:,1]),col(g),.0045,steps=60,bend=.25); m,X=band(m,X,lambda p:p[:,1].min()>k['hip']+.03,.034,'trim'); m.A['X']=X; return [m]
def pleat(Q,y0,y1,n,d):
    Q=Q.copy(); th=np.arctan2(Q[:,0],Q[:,2]-.02); t=np.clip((y0-Q[:,1])/(y0-y1),0,1); w=np.sin(th*n); o=np.sign(w)*abs(w)**.6*d*(.25+.75*t)*(t>0); u=np.stack([np.sin(th),0*th,np.cos(th)],1); return Q+u*o[:,None]
def dress(g,kind):
    k=marks(g); kn=k['knee']
    o=dict(shirtdress=dict(end=kn+.1,sl=.55,w=.066,front=.05,fl=.16,cutl=k['waist']-.03,n=0),wrapdress=dict(end=kn-.16,sl=.7,w=.085,front=.155,vee=True,fl=.2,cutl=k['waist']-.02,n=13,d=.012),
      gown=dict(end=.03,sl=None,w=.115,front=.125,p=3.2,fl=.19,cutl=k['waist']-.02,n=17,d=.02,arm=.3),minidress=dict(end=k['crotch']-.13,sl=.3,w=.13,front=.085,p=4,fl=.2,cutl=k['waist']-.01,n=15,d=.012))[kind]
    m=torso_top(g,k['hip'],o['sl'],o['w'],o['front'],p=o.get('p',2.2),vee=o.get('vee',False),arm=o.get('arm',.5)); c=o['cutl']; m=cut(m,np.maximum(m.P[:,1]-c,(m.aw-.5)*.5)); m.A['P']=m.P
    Q=fair(ease(m,.006 if kind!='shirtdress' else .012,.016),m.P,m.T,8); Q=smooth_edges(m,Q); m,Q=extend(m,Q,lambda p:p[:,1].max()<c+.03 and len(p)>60,c-o['end'],o['fl'],hull=1)
    if o['n']: Q=pleat(Q,c,o['end'],o['n'],o['d'])
    # the skirt must clear the hips before it falls
    y=Q[:,1]; b=base(g); th=np.arctan2(Q[:,0],Q[:,2]-.02); hp=b.P[(b.aw<.5)&(b.P[:,1]>k['crotch']-.1)&(b.P[:,1]<k['waist'])]; ht=np.arctan2(hp[:,0],hp[:,2]-.02); hr=np.hypot(hp[:,0],hp[:,2]-.02); R=np.zeros(48); np.maximum.at(R,((ht+np.pi)/(2*np.pi)*48).astype(int)%48,hr); R=np.convolve(np.r_[R[-2:],R,R[:2]],np.ones(5)/5,'valid'); need=(R[((th+np.pi)/(2*np.pi)*48).astype(int)%48]+.012); r=np.hypot(Q[:,0],Q[:,2]-.02); t=sm(c,c-.14,y)*(m.aw<.5); s=1+np.maximum(need/r-1,0)*t; Q[:,0]*=s; Q[:,2]=(Q[:,2]-.02)*s+.02
    pin=np.maximum(shoulder_pin(m,k,Q),sm(.026,.012,abs(Q[:,1]-c-.01))*(m.aw<.5))
    X=simulate(Q,Q,m.T,pin,col(g),np.where(m.aw>.5,.004,.0045),steps=75,bend=.12 if kind!='shirtdress' else .3); q=cut(M({**m.A,'X':X},m.T,m.lab),np.where(m.aw>.5,1,abs(X[:,1]-c-.008)-.019),'both',8*PART['trim'],snap=.3) if kind!='minidress' else M({**m.A,'X':X},m.T,m.lab); m=q; X=q.X; src=m.copy(); src.A['Xn']=vnormals(X,m.T); parts=[m]; cc=Collider(X.copy(),src.Xn)
    if kind=='shirtdress':
        R_,_=neck_path(m,X,k); yt=R_[np.argmax(R_[:,2]),1]; parts+=patch(src,[(-.016,yt+.01),(.016,yt+.01),(.016,o['end']-.05),(-.016,o['end']-.05)],'main',.0024,both=False)
        def prof(f):
            pt=sm(.72,1,f); return spline_rows([(0,-.003),(-.004,.014),(-.004,.026-.008*pt),(.002,.029-.009*pt),(.008,.016-.006*pt),(.013+.004*pt,-.004-.012*pt),(.02+.008*pt,-.018-.03*pt)],14)
        parts.append(collar(m,X,k,prof,'main',n=140,gap=.007,col=cc,clear=.003)); parts+=dots(m,X+src.Xn*.002,[(0,y_) for y_ in np.arange(yt-.035,o['end']+.05,-.08)],.006)
    return parts
def poncho(g):
    k=marks(g); m=torso_top(g,k['chest']-.1,.55,.08,.1,vee=True); Q=m.P+m.N*.02; c=np.array([0,0,.02]); n=34
    R,cl=neck_path(M({**m.A,'X':m.P},m.T,m.lab),m.P,k,220); rings=[]; rd=nrm((R-c)*[1,0,1]); L=np.interp(abs(np.arctan2(rd[:,0],rd[:,2])),[0,np.pi/2,np.pi],[.62,.5,.55])
    for j in range(n+1): t=j/n; s=t*L[:,None]; rings.append(R+rd*s*.8+np.array([0,1,0])*(-s*.62+.02*np.sin(t*3)))
    G=np.stack(rings); z=from_grid(M({**base(g).A,'X':base(g).P},base(g).T,base(g).lab),G,'main',True); z.lab=np.where(G.reshape(-1,3)[z.T[:,0],2]>.02,0,1); z.A['s']=np.zeros(len(z.X)); up=vnormals(z.X,z.T)[:,1].mean()
    if up<0: z.T=z.T[:,::-1]
    X=simulate(z.X,z.X,z.T,np.r_[np.full(220,1.),np.zeros(len(z.X)-220)],col(g),.012,steps=120,bend=.35); z.A['X']=X; a=z.W; ch=np.zeros_like(a); ch[:,BI['chest']]=1; z.A['W']=a*.35+ch*.65; z.A['W'][:,[BI[b+s] for b in('hand','fore') for s in 'LR']]*=.5; z.A['W']/=z.A['W'].sum(1,keepdims=True)
    parts=[z]; lp=[l for l,_ in loops(z.T)]; hem=min(lp,key=lambda l:X[l,1].mean()); h=resample(X[hem],150,True)
    for q in h: p=np.stack([q,q+[0,-.03,0],q+[.002,-.06,0]]); parts.append(tube(z,p,.0024,'main',5))
    return parts
MAKE={**{t:(lambda t:lambda g:knit_like(g,t))(t) for t in('tee','longtee','sweat','hoodie','knit','vneck')},'shirt':shirt,'poncho':poncho,**{t:(lambda t:lambda g:outer(g,t))(t) for t in('bomber','trucker','biker','coat','blazer','puffer','field')},
 **{t:(lambda t:lambda g:bottom(g,t))(t) for t in('skinny','straight','bootcut','chino','jogger','wide','shorts')},**{t:(lambda t:lambda g:skirt(g,t))(t) for t in('mini','midi')},**{t:(lambda t:lambda g:dress(g,t))(t) for t in('shirtdress','wrapdress','gown','minidress')}}
