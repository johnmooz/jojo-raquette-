# Sculpte tous les modèles du jeu et les écrit dans ../jeu/modeles/. Lancer : python3 modeles.py
import json,sys,os,struct
from sdf import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../jeu/modeles');os.makedirs(OUT,exist_ok=True)
BONES=['bas','torse','cou','tete','th0','th1','sh0','sh1','ua0','ua1','fa0','fa1'];B={n:i for i,n in enumerate(BONES)}
PY=.96;SH=(.185,1.43,0);AD=V(.55,-.835,0)/np.linalg.norm([.55,-.835]);UA,FA=.275,.255
def mir(P,s): Q=P.copy();Q[:,0]*=s;return Q
def add(P,d,a): return tuple(V(*P)+V(*d)*a)
S0=V(*SH);E0=S0+AD*UA;W0=E0+AD*FA
def arm(P,f=1.0,skin=True):
    d=rc(P,S0,.049*f,E0,.036*f);d=smin(d,ell(P,S0+AD*.035+V(.006,0,0),V(.05,.062,.05)*f),.03)
    d=smin(d,rc(P,S0+AD*.09+V(0,0,.02),.027*f,S0+AD*.19+V(0,0,.017),.024*f),.025);d=smin(d,rc(P,S0+AD*.07+V(0,0,-.022),.026*f,S0+AD*.2+V(0,0,-.014),.02*f),.025)
    d=smin(d,sph(P,E0+V(0,0,-.006),.034*f),.02);g=rc(P,E0+AD*.03,.037*f,E0+AD*.12,.034*f);g=smin(g,rc(P,E0+AD*.1,.034*f,W0,.0245*f),.03);g=smin(g,ell(P,E0+AD*.075+V(.012,.004,.006),(.024*f,.06,.026*f)),.02);d=smin(d,g,.02)
    return d
HP=V(.085,.93,0);KN=V(.085,.49,.004);AN=V(.085,.06,0)
def leg(P,f=1.0,fem=False):
    m=1.05 if fem else 1.;d=rc(P,HP+V(.012,-.02,0),.083*f*m,KN+V(0,.05,.004),.054*f)
    d=smin(d,ell(P,(.096,.72,.026),(.058*f*m,.17,.056*f)),.03);d=smin(d,ell(P,(.083,.7,-.03),(.052*f*m,.16,.05*f)),.03);d=smin(d,rc(P,(.065,.6,.03),.03*f,(.068,.53,.028),.027*f),.02)
    d=smin(d,sph(P,KN,.05*f),.03);d=smin(d,ell(P,KN+V(0,.004,.036),(.026*f,.032,.022*f)),.014)
    g=rc(P,KN+V(0,-.03,0),.045*f,AN,.032*f);g=smin(g,ell(P,(.073,.365,-.026),(.035*f,.1,.04*f)),.025);g=smin(g,ell(P,(.103,.375,-.022),(.032*f,.092,.035*f)),.025);g=smin(g,rc(P,(.085,.42,.028),.018*f,(.085,.14,.018),.017*f),.02)
    d=smin(d,g,.025);d=smin(d,sph(P,(.085+.03*f,.064,-.004),.013),.012);d=smin(d,sph(P,(.085-.028*f,.07,.002),.013),.012);return d
def torse(P,fem,col=False):
    if fem:
        d=ell(P,(0,1.29,-.004),(.142,.185,.096));d=smin(d,rc(P,(-.145,1.42,-.008),.054,(.145,1.42,-.008),.054),.06);d=smin(d,ell(P,(0,1.09,-.002),(.112,.15,.082)),.05);d=smin(d,ell(P,(0,.945,-.006),(.158,.1,.11)),.07)
        Q=P.copy();Q[:,0]=np.abs(Q[:,0]);d=smin(d,ell(Q,(.062,1.305,.062),(.056,.058,.05)),.05)
    else:
        d=ell(P,(0,1.3,-.002),(.165,.19,.108));d=smin(d,rc(P,(-.158,1.425,-.008),.064,(.158,1.425,-.008),.064),.06);d=smin(d,ell(P,(0,1.09,0),(.134,.16,.095)),.06);d=smin(d,ell(P,(0,.945,-.004),(.15,.1,.108)),.07)
        Q=P.copy();Q[:,0]=np.abs(Q[:,0]);d=smin(d,ell(Q,(.072,1.345,.066),(.07,.056,.04)),.04)
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);return smin(d,rc(Q,(0,1.462 if col else 1.52,-.012),.05,(.12,1.45,-.012),.04),.04)
def plis(P,a=1): # plis du tissu
    q=P*V(5,15,5);n=fbm(q+V(0,0,2)*noise(P*4)[:,None],3)-.45;z=1-np.abs(np.sin(P[:,1]*62+noise(P*V(7,3,7))*9+P[:,0]*9));w=ss(1.2,1.02,P[:,1])*ss(.86,.95,P[:,1]);x=np.abs(P[:,0]);ai=ss(.09,.16,x)*ss(1.2,1.34,P[:,1])*ss(1.48,1.36,P[:,1]);return a*(n*.013+(z-.45)*.0042*w+np.sin((P[:,1]*1.2+x)*95+noise(P*9)*4)*.0026*ai)
def maillot(P,fem):
    x=mir(P,1);x[:,0]=np.abs(x[:,0]);y=P[:,1];f=.86 if fem else 1.;T=lambda q:torse(q,fem,True);b=T(P)-.012-(0 if fem else ss(1.06,.88,y)*.026);yb=.93 if fem else .868;b=smax(b,yb-y,.006)
    if not fem: b=smax(b,-smax(T(P)-.018,y-.885,.003),.003)
    t=(x-S0)@AD;L=.135 if fem else .18;R=(.0585 if fem else .0575)+np.clip(t,0,1)*(.03 if fem else .11);ax=ln(x-S0-t[:,None]*AD);sl=np.maximum(ax-R,-t-.02);sl=smin(sl,sph(x,S0+V(-.006,-.004,0),.0575*f),.03);sl=smax(sl,t-L,.004);sl=smax(sl,-np.maximum(ax-R+.0125,L-.012-t),.003)
    d=smin(b,sl,.04);d=d-plis(P)*(1-ss(L-.05,L-.015,t)*(x[:,0]>.17));r=ln((P-V(0,0,-.008))[:,[0,2]]);d=smax(d,-np.maximum(r-.056,1.455-y),.006)
    yc=1.492-(P[:,2]+.008)*.3+np.abs(P[:,0])*.12;return smin(d,smax(np.abs(r-.0615)-.0052,np.abs(y-yc)-.0125,.004),.004)
def short(P):
    x=P.copy();x[:,0]=np.abs(x[:,0]);b=ell(P,(0,.945,-.004),(.158,.1,.116));y=x[:,1]
    r=.099+ss(.86,.66,y)*.02;c=V(.093,0,.002)+0*x;l=np.sqrt((x[:,0]-.097)**2+(x[:,2]-.003)**2)-r;l=smax(l,y-.875,.05);d=smin(b,l,.05);d=smax(d,.655-y,.004)
    inn=np.sqrt((x[:,0]-.097)**2+(x[:,2]-.003)**2)-(r-.016);d=smax(d,-np.maximum(inn,y-.667),.004);d=smax(d,y-1.0,.01)
    n=(fbm(P*V(8,5,8),3)-.45)*.016+(1-np.abs(np.sin(np.arctan2(x[:,2],x[:,0]-.097)*3.2+noise(P*6)*5))-.4)*.006*ss(.86,.72,y);return d-n*ss(1.0,.93,y)*ss(.655,.70,y)
def jupe(P):
    y=P[:,1];a=np.arctan2(P[:,0],P[:,2]);k=ss(.995,.735,y);R=.156+k*.078;q=np.sqrt(P[:,0]**2+(P[:,2]*1.16)**2);pl=(np.abs(((a/np.pi*11+noise(P*V(9,2,9))*.25)%1)-.5)-.25)*.044*k;d=np.abs(q-R-pl-.006)-.0055;d=np.maximum(d,np.maximum(y-.985,.735-y));e=ell(P,(0,.945,-.004),(.15,.075,.114));x=P.copy();x[:,0]=np.abs(x[:,0]);l=rc(x,(.08,.86,0),.08,V(.09,.72,.004),.082);l=smax(l,.758-y,.004);b=np.abs(q-.159)-.0075;b=np.maximum(b,np.abs(y-.98)-.017)
    return np.minimum(np.minimum(d*.8,smin(e,l,.04)),b)
def chaussette(P): d=leg(P)-.0065;y=P[:,1];a=np.arctan2(P[:,0]-.085,P[:,2]);d=d-ss(.176,.18,y)*.003;return smax(np.maximum(d,.02-y),y-.205,.004)
def chaussure(P):
    x,y,z=P.T;F=P[:,[0,2]];g=lambda cx,cz,r:np.sqrt((x-cx)**2+(z-cz)**2)-r;f2=smin(smin(smin(g(0,-.046,.0345),g(.001,.015,.0345),.03),g(.004,.085,.0455),.05),g(-.002,.142,.036),.05);sole=smax(f2-.004-.004*np.sin((y+.035)*180),np.abs(y+.0365)-.0125,.008)
    up=ell(P,(0,.002,-.04),(.037,.056,.046));up=smin(up,rc(P,(0,.0,-.012),.037,(0,-.018,.095),.034),.03);up=smin(up,ell(P,(-.001,-.021,.125),(.041,.029,.054)),.03);up=smax(up,f2-.001,.012);up=smax(up,-.036-y,.004)
    up=smin(up,ell(P,(0,-.008,.03),(.036,.036,.06)),.02);up=smax(up,f2-.001,.008);up=smax(up,-.036-y,.004);up=smax(up,-ell(P,(0,.062,-.026),(.0265,.046,.034)),.008);up=smin(up,torus(P*V(1,1,.76),(0,.036,-.02),.031,.0062),.008);tg=rc(P,(0,.018,.045),.018,(0,.058,.012),.016);tg=smax(tg,ell(P,(0,.062,-.026),(.024,.06,.036))*-1,.004);up=smin(up,tg,.006)
    d=smin(sole,up,.004)
    for i in range(5):
        zz=.022+i*.0165;yy=.033-i*.0088;d=np.minimum(d,chain(P,[(-.02,yy-.008,zz-.004),(0,yy+.003,zz),(.02,yy-.008,zz-.004)],[.0028]*3))
    return d
def zchauss(P,N):
    x,y,z=P.T;c=np.zeros(len(P),int);c[y<-.0245]=1;c[(np.abs(y+.01-(z-.02)*.38)<.0105)&(np.abs(z-.02)<.046)&(np.abs(x)>.017)]=2;c[y<-.044]=3;c[(z<-.066)&(y>.012)]=2;c[(np.abs(x)<.016)&(z>-.005)&(z<.05)&(y>.03)]=2
    for i in range(5):
        zz=.022+i*.0165;yy=.033-i*.0088;c[(np.abs(z-zz)<.0042)&(y>yy-.012)&(np.abs(x)<.021)]=1
    return c
def poing(P): # main fermée autour d'un manche vertical
    d=ell(P,(.002,.002,-.029),(.026,.043,.019))
    for i,(y,r,R) in enumerate([(.031,.0098,.0275),(.0105,.0102,.029),(-.0105,.0098,.0285),(-.031,.0088,.0265)]):
        pts=[];
        for k in range(8):
            a=np.radians(-128+k*31);pts.append((np.sin(a)*R*1.0,y-.002*k*.4,np.cos(a)*R))
        d=smin(d,chain(P,pts,[r*1.05,r*1.08,r,r*1.02,r*.95,r*.98,r*.9,r*.84],.003),.0055)
    d=smin(d,chain(P,[(.016,.02,-.026),(.029,.034,-.008),(.02,.043,.014),(.004,.043,.026)],[.0145,.0115,.0102,.0085],.004),.007);return smin(d,rc(P,(0,-.01,-.036),.021,(0,-.012,-.062),.0225),.02)
def mainouv(P):
    d=box(P,(0,.04,0),(.034,.042,.0125),.0115);d=smin(d,rc(P,(0,-.02,0),.0215,(0,.012,0),.022),.022);d=smin(d,ell(P,(.024,.026,.006),(.014,.026,.012)),.012)
    for x,l,r in [(-.027,.05,.0076),(-.0093,.062,.0086),(.0093,.066,.0088),(.0268,.058,.0084)]:
        d=smin(d,chain(P,[(x*.95,.074,0),(x*1.08,.074+l*.42,.004),(x*1.1,.074+l*.72,.013),(x*1.08,.074+l*.92,.024)],[r*1.08,r,r*.94,r*.8],.002),.0048)
    return smin(d,chain(P,[(.026,.016,.004),(.045,.043,.012),(.049,.064,.02),(.046,.08,.028)],[.0125,.0105,.0098,.008],.003),.008)
# ---------------- tête (origine : centre du crâne, visage vers +z)
def tete(P,fem):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);j=.93 if fem else 1.04
    d=ell(P,(0,.03,-.012),(.0765,.094,.092));d=smin(d,ell(P,(0,-.038,.018),(.0585*j,.072,.066)),.04);d=smin(d,rc(Q,(.05*j,-.052,-.002),.017,(.012*j,-.1,.054),.0165),.034);d=smin(d,ell(P,(0,-.1,.063),(.0155*j,.014,.0145)),.022)
    d=smin(d,ell(Q,(.037,-.024,.05),(.028,.024,.027)),.035);d=smin(d,ell(Q,(.03,-.058,.036),(.031*j,.036,.036)),.035);d=smin(d,rc(Q,(.012,.0315,.0855),.0075,(.047,.032,.066),.0085),.026 if fem else .019)
    d=smax(d,-ell(Q,(.0325,.0085,.0955),(.0185,.0115,.012)),.02) # orbites
    n=rc(P,(0,.022,.0855),.0068,(0,-.018,.1035),.0095 if fem else .0108);n=smin(n,ell(P,(0,-.0215,.106),(.0098,.0088,.0095)),.008);n=smin(n,ell(Q,(.0102,-.0245,.0975),(.0064,.0062,.0085)),.006);d=smin(d,n,.011);d=smax(d,-ell(Q,(.0052,-.0325,.1005),(.0028,.0032,.005)),.003)
    d=smin(d,ell(P,(0,-.057,.077),(.027,.02,.0165)),.02);yq=P[:,1]+Q[:,0]**2*-7.5+.0575 # bouche, coins relevés
    u=ell(np.stack([P[:,0],yq-.0042-np.exp(-(Q[:,0]/.006)**2)*-.0012,P[:,2]],1),(0,0,.0905),(.0235,.0046 if fem else .0036,.0062));l=ell(np.stack([P[:,0],yq+.0056,P[:,2]],1),(0,0,.0898),(.0195,.0056 if fem else .0046,.0066));d=smin(d,smin(u,l,.0015),.005)
    d=smax(d,-(np.sqrt(yq**2+np.maximum(P[:,2]*-1+.088,0)**2)-.0011+np.maximum(Q[:,0]-.0255,0)),.0022);d=smax(d,-sph(P,(0,-.0425,.0985),.0022),.004)
    # paupières
    e=V(.0318,.0075,.0742);lid=sph(Q,e,.0181);d=smin(d,lid,.0065);q=Q-e;a=-.1;xx=q[:,0]*np.cos(a)+q[:,1]*np.sin(a);yy=-q[:,0]*np.sin(a)+q[:,1]*np.cos(a);hh=np.where(yy>0,.0086 if fem else .0071,.0062 if fem else .0054);op=np.sqrt((xx/.0155)**2+(yy/hh)**2)-1;d=smax(d,-np.maximum(op*.0066,.066-Q[:,2]),.0022)
    d=np.minimum(d,smax(sph(Q,e,.0194),np.maximum(np.abs(op-.27+.12*(yy>0))*.0066-.0012,-yy-.004),.002)) # pli
    # oreilles
    o=ell(Q,(.0745,-.004,-.012),(.0085,.0275,.0165));o=smax(o,-ell(Q,(.0835,-.001,-.0075),(.0065,.0195,.0098)),.005);o=smin(o,ell(Q,(.078,-.005,-.003),(.0045,.0065,.005)),.004);d=smin(d,o,.008)
    ck=rc(P,(0,-.055,-.018),.047*j,(0,-.27,-.014),.052*(.9 if fem else 1.05));Q2=Q.copy();ck=smin(ck,rc(Q2,(.045,-.05,-.03),.012,(.012,-.2,.03),.012),.025);
    if not fem: ck=smin(ck,ell(P,(0,-.137,.026),(.0085,.012,.009)),.016)
    return smin(d,ck,.022)
def ztete(P,N,fem):
    x=np.abs(P[:,0]);yq=P[:,1]-x*x*7.5+.0575;z=np.zeros(len(P));lev=ss(1.18,.86,np.sqrt((x/.0245)**2+((yq+.0008)/(.0105 if fem else .0085))**2))*(P[:,2]>.075);return lev
CR=lambda P,e:ell(P,(0,.03,-.012),(.0765+e,.094+e,.092+e))
def cap(P,e,av=.066,cote=.014,ar=-.07,sv=0,fin=0):
    a=np.abs(np.arctan2(P[:,0],P[:,2]));h=np.where(a<1.05,av+(cote-av)*ss(.45,1.05,a),np.where(a<1.85,cote+sv*(1-np.abs(a-1.45)/.4),cote+(ar-cote)*ss(1.85,2.5,a)));return smax(CR(P,e*(1-fin*ss(.045,.0,P[:,1]-h)*ss(1.7,1.2,a))),(h-P[:,1])*.8,.012 if fin<.1 else .006)
def meche(P,fr=26,am=.0024,cx=0,cz=-.02):
    a=np.arctan2(P[:,0]-cx,P[:,2]-cz);r=np.sqrt((P[:,0]-cx)**2+(P[:,2]-cz)**2);return am*np.sin(a*fr+noise(P*18)*7+P[:,1]*20)*ss(.006,.045,r)+am*.6*np.sin(a*fr*2.3+noise(P*V(30,8,30))*6)
R=np.random.RandomState
def crane(u,a,e=.004): # point du crâne : u hauteur -1..1, a azimut
    s=np.sqrt(max(0,1-u*u));return V(np.sin(a)*s*(.0765+e),.03+u*(.094+e),-.012+np.cos(a)*s*(.092+e))
def lock(P,p0,d0,g,L,r,n=5,aplat=1):
    p=V(*p0);d=V(*d0)/np.linalg.norm(d0);pts=[p];
    for i in range(n): d=d+V(*g)/n;d/=np.linalg.norm(d);p=p+d*L/n;pts.append(p)
    rs=[r*(1-.92*(i/n)**1.6) for i in range(n+1)];lo=np.min(pts,0)-r*2.5;hi=np.max(pts,0)+r*2.5;m=((P>lo)&(P<hi)).all(1);o=np.full(len(P),.05)
    if m.any(): o[m]=chain(P[m],pts,rs,0)
    return o
def H_court(P):
    d=cap(P,.0125,.07,.02,-.05,-.008,.55)-meche(P);r=R(3)
    for i in range(26):
        a=(i/25-.5)*2.1;u=.72+r.rand()*.22;p=crane(u,a,.006);d=smin(d,lock(P,p,(np.sin(a)*.4+.25,.55+r.rand()*.4,.75),(.1,-.5,.1),.036+r.rand()*.022,.0115),.006)
    for i in range(40):
        a=1.0+r.rand()*4.3;u=.25+r.rand()*.7;p=crane(u,a,.006);d=smin(d,lock(P,p,(np.sin(a),.35,np.cos(a)),(0,-1.2,0),.032,.0105),.006)
    return d
def H_brosse(P):
    d=cap(P,.009,.07,.016,-.05,-.006,.55);r=R(5)
    for i in range(210):
        a=r.rand()*6.283;u=.42+r.rand()*.58;p=crane(u,a,.004);d=smin(d,lock(P,p,(np.sin(a)*.35,1,np.cos(a)*.35+.12),(0,.2,.1),.026+.008*r.rand(),.0062,3),.004)
    return d
def H_afro(P):
    c=V(0,.052,-.026);q=P-c;d=ln(q/V(1,.96,1))-.128;d=d-(fbm(P*62,2)-.4)*.02-(noise(P*140)-.5)*.004;a=np.abs(np.arctan2(P[:,0],P[:,2]));h=np.where(a<1.1,.062-ss(.5,1.1,a)*.05,-.055);return smax(d,(h-P[:,1])*.8,.014)
def H_boucles(P):
    d=cap(P,.013,.068,.012,-.06,-.02);r=R(9)
    for i in range(120):
        a=r.rand()*6.283;u=.02+r.rand()*.98
        if np.cos(a)>.35 and u<.52: continue
        if u<.25 and abs(np.sin(a))>.75 and np.cos(a)>-.1: continue
        p=crane(u,a,.012);n=V(*(p-V(0,.03,-.012)));n/=np.linalg.norm(n);t=np.cross(n,[r.rand()-.5,r.rand()-.5,r.rand()-.5]);t/=np.linalg.norm(t);b=np.cross(n,t);k=.0105+r.rand()*.004;pts=[p+n*.004*j/3+t*np.cos(j*1.15)*k+b*np.sin(j*1.15)*k for j in range(6)];m=ln(P-p)<.035;o=np.full(len(P),.05)
        if m.any(): o[m]=chain(P[m],pts,[.0062]*5+[.004],0)
        d=smin(d,o,.0035)
    return d
def H_pics(P):
    d=cap(P,.012,.068,.018,-.06,-.012)-meche(P,20);r=R(11)
    for i in range(58):
        a=r.rand()*6.283;u=.12+r.rand()*.88
        if np.cos(a)>.4 and u<.5: continue
        p=crane(u,a,.004);d=smin(d,lock(P,p,(np.sin(a)*.8,.75+u*.3,np.cos(a)*.8-.15),(0,.25,-.2),.07+r.rand()*.03,.0165,5),.007)
    return d
def nappe(P,e0,bas,evase=.0,av=.75,ep=.014,fr=30,am=.0022): # cheveux qui tombent derrière et sur les côtés
    a=np.arctan2(P[:,0],P[:,2]);y=P[:,1];k=ss(.02,bas,y);c=V(0,0,-.012);rx=.0805+e0+evase*k;rz=.096+e0+evase*k*.7;z=(P[:,2]+.012);q=np.sqrt((P[:,0]/rx)**2+(z/rz)**2);d=np.abs((q-1)*np.minimum(rx,rz))-ep;d=d-am*np.sin(a*fr+noise(P*V(16,6,16))*7)-am*.6*np.sin(a*fr*2.1+y*30);d=smax(d,(y-.045),.02);d=smax(d,bas-y-.012*np.sin(a*9)+.006*np.sin(a*23),.008);return smax(d,(av-np.abs(a))*.08,.012)
def frange(P,y0=.034,e=.0135,w=.95):
    a=np.arctan2(P[:,0],P[:,2]);d=CR(P,e)-.0022*np.sin(a*34+noise(P*20)*5);d=smax(d,-CR(P,e-.013),.003);d=smax(d,(y0+.004*np.sin(a*17+1)-P[:,1]),.004);return smax(np.maximum(d,(np.abs(a)-w)*.08),P[:,1]-.1,.02)
def H_carre(P): return smin(smin(cap(P,.0135,.06,.0,-.07)-meche(P,30),nappe(P,.003,-.098,.012,.86),.012),frange(P),.006)
def H_longs(P): return smin(cap(P,.0135,.086,.02,-.07,0,.82)-meche(P,28),nappe(P,.003,-.27,.022,.95,.015,22,.0032),.014)
def H_chignon(P):
    d=cap(P,.012,.084,.012,-.06,0,.85)-meche(P,34,.0017,0,-.07);c=V(0,.128,-.062);q=P-c;a=np.arctan2(q[:,0],q[:,2]);b=ln(q/V(1,.86,1))-.039-.0032*np.sin(a*5+q[:,1]*130);return smin(d,b,.008)
def tresse(P,p0,L,r,dx=0,dz=0,n=11):
    d=np.full(len(P),.06);m=(np.abs(P[:,0]-p0[0]-dx/2)<.07+abs(dx)/2)&(P[:,1]<p0[1]+.04)&(P[:,1]>p0[1]-L-.06)&(np.abs(P[:,2]-p0[2]-dz/2)<.07+abs(dz)/2)
    if not m.any(): return d
    Q=P[m];e=np.full(len(Q),.06)
    for i in range(n):
        k=i/n;c=V(p0[0]+dx*k,p0[1]-L*k,p0[2]+dz*np.sin(k*1.57));s=1 if i&1 else -1;rr=r*(1-.45*k)
        q=Q-c-V(s*rr*.5,0,0);an=s*.75;x=q[:,0]*np.cos(an)-q[:,1]*np.sin(an);y=q[:,0]*np.sin(an)+q[:,1]*np.cos(an);b=ell(np.stack([x,y,q[:,2]],1),(0,0,0),(rr*.68,rr*1.35,rr*.8))-.0009*np.sin(x*900);e=smin(e,b,.0022)
    e=smin(e,rc(Q,(p0[0]+dx,p0[1]-L*1.0,p0[2]+dz),r*.5,(p0[0]+dx*1.05,p0[1]-L-.035,p0[2]+dz),r*.12)-.0008*np.sin(Q[:,0]*1100),.003);d[m]=e;return d
def H_tresse(P): # deux tresses devant
    d=cap(P,.0125,.084,.008,-.06,0,.85)-meche(P,34);d=smax(d,-(np.abs(P[:,0])-.0008+np.maximum(-P[:,2]-.03,0)+np.maximum(.09-P[:,1],0)*.3),.004)
    for s in (-1,1): d=smin(d,tresse(P,(s*.079,.0,.004),.2,.019,s*.022,.045),.008)
    return d
def H_queue(P):
    d=cap(P,.0115,.084,.012,-.055,0,.85)-meche(P,36,.0021,0,-.08);return d
def queue(P): # pivot à l'élastique
    a=np.arctan2(P[:,0],P[:,2]+.03);p=[(0,.005,0),(0,.014,-.03),(0,-.02,-.058),(0,-.085,-.066),(0,-.16,-.055),(0,-.215,-.04)];d=chain(P,p,[.013,.023,.031,.03,.02,.003],.02);return d-.0024*np.sin(a*13+P[:,1]*14+noise(P*20)*3)
def H_couettes(P):
    d=cap(P,.012,.066,.006,-.06)-meche(P,32);d=smin(d,frange(P,.047,.0125,.8),.006);d=smax(d,-(np.abs(P[:,0])-.0007+np.maximum(.1-P[:,1],0)*.25+np.maximum(P[:,2]-.02,0)),.004);return d
def couette(P): # à droite (+x), pivot à l'élastique
    a=np.arctan2(P[:,2],P[:,0]-.05);p=[(0,0,0),(.026,.012,-.002),(.054,-.02,-.004),(.064,-.08,-.002),(.056,-.145,.006),(.036,-.19,.014)];d=chain(P,p,[.012,.021,.029,.028,.018,.003],.02);return d-.0025*np.sin(a*12+P[:,1]*16+noise(P*20)*3)
def H_macarons(P):
    d=cap(P,.0118,.066,.008,-.06)-meche(P,30);d=smin(d,frange(P,.036,.0125,.9),.006)
    for s in (-1,1):
        q=P-V(s*.068,.112,-.024);a=np.arctan2(q[:,1],q[:,0]*s);r=np.sqrt(q[:,1]**2+q[:,0]**2);b=ln(q/V(1,1,.95))-.0365-.0034*np.sin(np.arctan2(q[:,2],q[:,0])*4+q[:,1]*150);d=smin(d,b,.006)
    return d
def H_nattes(P):
    d=cap(P,.0085,.084,.012,-.06,0,.7)-.0026*np.sin(np.arctan2(P[:,0],P[:,2]-.12)*46);
    for i in range(17):
        a=1.42+i/16*3.443;c=crane(-.02,a,.008)
        for rg in (0,):
            L=.21-.03*abs(np.sin(a));n=17;m=(ln((P-c)[:,[0,2]])<.03)&(P[:,1]<c[1]+.03);o=np.full(len(P),.05)
            if m.any():
                Q=P[m];e=np.full(len(Q),.05)
                for j in range(n): e=smin(e,ell(Q,c+V(np.sin(a)*.010*j/n+(.0022 if j&1 else -.0022),-L*j/n,np.cos(a)*.010*j/n),(.0078,.0098,.0078)),.0025)
                o[m]=e
            d=smin(d,o,.004)
    return d
def H_ondule(P):
    d=cap(P,.0145,.086,.016,-.07,0,.8)-meche(P,20,.003);r=R(17)
    for i in range(34):
        a=.92+i/33*4.443;c=crane(.5,a,.002);L=.27+.05*r.rand()+(.03 if abs(a-3.14)<1.2 else 0);n=12;ph=r.rand()*6;pts=[];rs=[]
        for j in range(n+1):
            k=j/n;w=.0105*ss(.1,.5,k);pts.append(c+V(np.sin(a)*(.026*ss(0,.3,k)+.012*k)+np.cos(a)*np.sin(k*11+ph)*w,-L*k,np.cos(a)*(.02*ss(0,.3,k)+.004*k)-np.sin(a)*np.sin(k*11+ph)*w));rs.append(.0155*(1-.75*k**2.2))
        lo=np.min(pts,0)-.03;hi=np.max(pts,0)+.03;m=((P>lo)&(P<hi)).all(1);o=np.full(len(P),.05)
        if m.any(): o[m]=chain(P[m],pts,rs,.004)-.0011*np.sin(np.arctan2(P[m,0],P[m,2])*70)
        d=smin(d,o,.005)
    return d
def barbe(P):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);s=tete(P,False);a=np.abs(np.arctan2(P[:,0],P[:,2]-.01));y=P[:,1];top=-.036+.034*ss(.55,1.35,a);yq=y-Q[:,0]**2*7.5+.0575;mo=(np.sqrt((Q[:,0]/.0275)**2+((yq+.001)/.0125)**2)-1)*.012;d=s-.0038-ss(-.06,-.11,y)*.006-(noise(P*V(170,70,170))-.5)*.0045;d=smax(d,y-top,.006);d=smax(d,-mo,.004);d=np.maximum(d,-(P[:,2]+.012));d=smax(d,-.128-y+np.maximum(.05-P[:,2],0)*.35,.008);
    m=smax(s-.0055-(noise(P*V(170,70,170))-.5)*.003,np.maximum(np.abs(yq-.0155+Q[:,0]*.28)-.0052,Q[:,0]-.031),.004);return np.minimum(d,np.maximum(m,.06-P[:,2]))
def sourcil(P,fem):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);s=tete(P,fem);x=Q[:,0];y=P[:,1]-(.0352+.0062*np.sin(np.clip((x-.012)/.04,0,1)*2.25+.42));w=(.0026 if fem else .0042)*(1-.55*ss(.03,.053,x));d=s-.0024-(noise(P*V(320,160,320))-.5)*.0016;return np.maximum(smax(d,np.abs(y)-w,.002),np.maximum(np.maximum(.0115-x,x-.0535),.03-P[:,2]))
def cils(P):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);e=V(.0318,.0075,.0742);q=Q-e;a=-.1;xx=q[:,0]*np.cos(a)+q[:,1]*np.sin(a);yy=-q[:,0]*np.sin(a)+q[:,1]*np.cos(a);op=np.sqrt((xx/.0159)**2+(yy/.009)**2)-1;s=np.abs(ln(q)-.0196)-.0021;d=np.maximum(np.maximum(s,np.abs(op-.02)*.009-.0012),-yy+.0005);
    for i,(x,y) in enumerate([(.0098,.0071),(.0133,.0052),(.0158,.0028)]): d=np.minimum(d,rc(q,(x,y,.0125-i*.003),.0011,(x+.0055,y+.0052-i*.0008,.0135-i*.003),.0003))
    return d
# ---------------- écriture
class Paquet:
    def __init__(s): s.b=bytearray();s.j={}
    def put(s,n,m,**x):
        p=m['p'];lo=p.min(0);sc=(p.max(0)-lo).max()/65535;e=dict(n=len(p),t=len(m['t']),lo=[round(float(v),6) for v in lo],sc=float(sc),**x)
        def w(k,a):
            while len(s.b)%4: s.b.append(0)
            e[k]=len(s.b);s.b.extend(a.tobytes())
        assert len(p)<65536,n
        w('p',np.round((p-lo)/sc).astype('<u2'));w('nn',np.round(np.clip(m['n'],-1,1)*127).astype('i1'));w('i',m['t'].astype('<u2'))
        w('ao',np.round(m['ao']*255).astype('u1'))
        if 'uv' in m: w('uv',m['uv'].astype('<f4'))
        if 'z' in m: w('z',np.round(m['z']*255 if x.get('zf') else m['z']).astype('u1'))
        if 'w' in m:
            W=m['w'];o=np.argsort(-W,1)[:,:4];g=np.take_along_axis(W,o,1);g=g/g.sum(1,keepdims=True);g=np.round(g*255);g[:,0]+=255-g.sum(1);w('si',o.astype('u1'));w('sw',g.astype('u1'))
        s.j[n]=e;print(n,len(p),len(m['t']),len(s.b)//1024,'Ko',flush=True)
    def save(s,f): h=json.dumps(s.j,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(os.path.join(OUT,f),'wb').write(struct.pack('<I',len(h))+h+bytes(s.b))
def poids(n): return np.zeros((n,12))
def corps(fem):
    K=Paquet();f=.86 if fem else 1.;r=.0042;t='f' if fem else 'm'
    # jambes
    lf=.95 if fem else 1.;L=lambda P:smax(np.maximum(leg(P,lf,fem),P[:,1]-(.775)),.10-P[:,1],.004);g=mesh(L,(-.03,.08,-.11),(.21,.80,.12),r,1900)
    M=[]
    for s in (0,1):
        q={k:v.copy() for k,v in g.items()};y=q['p'][:,1];a=ss(.55,.43,y);w=poids(len(y));w[:,B[f'th{s}']]=1-a;w[:,B[f'sh{s}']]=a
        if s==0: q['p'][:,0]*=-1;q['n'][:,0]*=-1;q['t']=q['t'][:,::-1]
        q['w']=w;M.append(q)
    A=lambda P:np.maximum(np.maximum(arm(P,f),(P-W0)@AD-.012),-((P-S0)@AD)+(.09 if fem else .125));g=mesh(A,(.13,.98,-.09),(.52,1.5,.09),r,1700)
    for s in (0,1):
        q={k:v.copy() for k,v in g.items()};u=(q['p']-E0)@AD;a=ss(-.045,.045,u);w=poids(len(u));w[:,B[f'ua{s}']]=1-a;w[:,B[f'fa{s}']]=a
        if s==0: q['p'][:,0]*=-1;q['n'][:,0]*=-1;q['t']=q['t'][:,::-1]
        q['w']=w;M.append(q)
    K.put('peau',join(M))
    m=mesh(lambda P:maillot(P,fem),(-.36,.86,-.17),(.36,1.53,.18),r,7400,ao=.06);p=m['p'];x=np.abs(p[:,0]);w=poids(len(p));t_=np.stack([p[:,0]*np.sign(p[:,0]+1e-9),p[:,1],p[:,2]],1)-S0;u=t_@AD;b=ss(-.075,.075,u)*ss(.1,.17,x);b=np.where(p[:,1]<1.3,b*ss(1.18,1.3,p[:,1]+np.maximum(x-.17,0)*3),b);h=ss(1.12,.97,p[:,1])*(1-b)
    w[:,B['bas']]=h*.8;w[:,B['torse']]=1-b-h*.8;d=p[:,0]>0;w[d,B['ua1']]=b[d];w[~d,B['ua0']]=b[~d];c=ss(1.475,1.51,p[:,1])*.45;w[:,B['cou']]=c*(1-b);w[:,B['torse']]*=(1-c)
    slv=(u>.012)&(x>.17);ba=m['n'][m['t']].mean(1)[:,2]<0;z=np.where(slv,1,0);z[(np.sqrt(p[:,0]**2+(p[:,2]+.006)**2)<.0745)&(p[:,1]>1.462)]=2;z[slv&(u>(.128 if fem else .163))]=2;m['z']=z.astype(float);m['w']=w
    U=np.stack([.25+p[:,0]/.40*.5,np.clip((p[:,1]-.87)/.62,0,1)],1);T=m['t'].copy();mp={};ex=[] # moitié avant à gauche, dos à droite
    for fi in np.where(ba)[0]:
        for j in range(3):
            i=T[fi,j]
            if i not in mp: mp[i]=len(p)+len(ex);ex.append(i)
            T[fi,j]=mp[i]
    ex=np.array(ex);Ub=np.stack([.75-p[ex,0]/.40*.5,U[ex,1]],1);m={k:(np.concatenate([v,v[ex]]) if k!='t' else T) for k,v in m.items()};m['uv']=np.concatenate([U,Ub]);us=np.unique(m['t']);re=np.full(len(m['p']),-1);re[us]=np.arange(len(us));m={k:(v[us] if k!='t' else re[v]) for k,v in m.items()};K.put('maillot',m,dos0=int((us<len(p)).sum()))
    m=mesh(jupe if fem else short,(-.26,.64,-.22),(.26,1.01,.23),.004,5200 if fem else 3400);p=m['p'];w=poids(len(p));a=ss(.95,.76,p[:,1])*.62 if fem else ss(.975,.77,p[:,1])*.97;
    if fem: inn=np.sqrt(p[:,0]**2+(p[:,2]*1.16)**2)<(.156+ss(.995,.735,p[:,1])*.078-.03);a=np.where(inn,ss(.95,.84,p[:,1]),a)
    k=ss(-.035,.035,p[:,0]);w[:,B['bas']]=1-a;w[:,B['th1']]=a*k;w[:,B['th0']]=a*(1-k);m['w']=w;m['z']=np.zeros(len(p));K.put('bas',m)
    g=mesh(chaussette,(.03,.015,-.06),(.14,.21,.06),.003,1000);M=[]
    for s in (0,1):
        q={k:v.copy() for k,v in g.items()};w=poids(len(q['p']));w[:,B[f'sh{s}']]=1;q['z']=((q['p'][:,1]>.183)&(q['p'][:,1]<.193)).astype(float)
        if s==0: q['p'][:,0]*=-1;q['n'][:,0]*=-1;q['t']=q['t'][:,::-1]
        q['w']=w;M.append(q)
    K.put('chaussettes',join(M))
    h=mesh(lambda P:np.maximum(tete(P,fem),-.25-P[:,1]),(-.095,-.258,-.12),(.095,.14,.13),.0024,8600,ne=.0009,ao=.022);h['z']=ztete(h['p'],h['n'],fem);w=poids(len(h['p']));a=ss(-.085,-.15,h['p'][:,1]);w[:,B['tete']]=1-a;w[:,B['cou']]=a;h['w']=w;K.put('tete',h,zf=1)
    s=mesh(lambda P:sourcil(P,fem),(-.06,.02,.05),(.06,.055,.11),.0011,1500,proj=1,ao=.01);K.put('sourcils',s)
    if fem: K.put('cils',mesh(cils,(-.06,0,.06),(.06,.03,.1),.0008,1600,proj=1,ao=.01))
    K.save(f'corps-{t}.bin')
def objets():
    K=Paquet();m=mesh(chaussure,(-.065,-.055,-.1),(.065,.085,.195),.0022,3600,ao=.02);m['z']=zchauss(m['p'],m['n']).astype(float);K.put('chaussure',m)
    K.put('poing',mesh(poing,(-.05,-.055,-.095),(.05,.065,.05),.0018,2200,ao=.015));K.put('main',mesh(mainouv,(-.05,-.045,-.03),(.07,.165,.05),.0018,2000,ao=.015));K.save('mains-pieds.bin')
H=dict(court=H_court,brosse=H_brosse,afro=H_afro,boucles=H_boucles,pics=H_pics,carre=H_carre,longs=H_longs,chignon=H_chignon,tresse=H_tresse,queue=H_queue,couettes=H_couettes,macarons=H_macarons,nattes=H_nattes,ondule=H_ondule)
def uvche(m,cz=-.02): p=m['p'];return splituv(m,np.arctan2(p[:,0],p[:,2]-cz)/6.28318+.5,p[:,1]*3)
def cheveux(only=None):
    K=Paquet();N=dict(nattes=9000,ondule=8000,brosse=7500,boucles=9000,afro=6500)
    for n,f in H.items():
        if only and n not in only: continue
        lo=(-.16,-.33,-.17) if n in('longs','ondule','tresse','nattes') else (-.16,-.13,-.18);K.put(n,uvche(mesh(f,lo,(.16,.19,.14),.0027,N.get(n,6200),ne=.0009,ao=.018)))
    if not only:
        K.put('barbe',uvche(mesh(barbe,(-.09,-.14,-.02),(.09,.0,.13),.0022,5000,ao=.012)));K.put('q_queue',uvche(mesh(queue,(-.05,-.235,-.12),(.05,.05,.03),.0025,2600,ao=.018)));K.put('q_couette',uvche(mesh(couette,(-.03,-.21,-.05),(.11,.05,.06),.0025,2600,ao=.018)))
    K.save('cheveux.bin')
# ---------------- public : silhouettes légères, zones 0 peau 1 haut 2 bas 3 cheveux 4 chaussures 5 yeux 6 casquette
def gens():
    K=Paquet()
    for nom,fem,assis,pose,coif in [('s1',False,1,'genoux','court'),('s2',True,1,'mains','longs'),('s3',False,1,'mains','casquette'),('s4',True,1,'genoux','carre'),('d1',False,0,'bas','court'),('d2',True,0,'mains','longs')]:
        dy=-.845 if assis else 0;f=.9 if fem else 1.;Sh=V(.182,1.42+dy,0)
        El=V(.255,1.17+dy,.03);Ha={'genoux':V(.15,1.04+dy,.27),'mains':V(.045,1.25+dy,.27),'bas':V(.262,.94,.12)}[pose];sg=lambda P:np.where(P[:,0]<0,-1,1)
        ab=lambda P:P*np.stack([sg(P),np.ones(len(P)),np.ones(len(P))],1);U=(El-Sh)/np.linalg.norm(El-Sh)
        def haut(P):
            Q=ab(P);d=torse(P-V(0,dy,0),fem,True)-.014;d=smax(d,.87+dy-P[:,1],.01);sl=rc(Q,Sh+U*.01,.06*f,Sh+U*.17,.063*f);return smin(d,sl,.045)-(fbm(P*V(9,14,9),2)-.4)*.012
        def peau(P):
            Q=ab(P);a=rc(Q,Sh+U*.13,.045*f,El,.037*f);a=smin(a,rc(Q,El,.037*f,Ha,.026*f),.02);h=(Ha-El)/np.linalg.norm(Ha-El);return smin(a,ell(Q-h*.05,Ha,(.03,.034,.04)),.02)
        T0=V(0,1.70+dy,.01);tt=lambda P:np.maximum(tete((P-T0)/1.08,fem)*1.08,1.44+dy-P[:,1])
        if assis: bas=lambda P:smin(ell(P,(0,.1,-.0),(.158,.1,.125)),chain(ab(P),[(.085,.085,.02),(.112,.082,.40),(.112,-.35,.42)],[.09*f,.066*f,.05*f],.02),.05)-(fbm(P*11,2)-.4)*.012
        else: bas=lambda P:np.maximum(smin(smin(leg(P,.95,fem),leg(mir(P,-1),.95,fem),.01),ell(P,(0,.93,0),(.15,.1,.11)),.05)-.014-(fbm(P*11,2)-.4)*.012,.07-P[:,1])
        px,pz=(.112,.42) if assis else (.085,0);py=-.375 if assis else .055
        pied=lambda P:chaussure(ab(P)*1-V(px,py,pz))
        hr=dict(court=H_court,longs=H_longs,carre=H_carre).get(coif) or (lambda P:np.minimum(np.maximum(CR(P,.012),.045-P[:,1]),smax(ell(P,(0,.05,.09),(.07,.012,.075)),.045-P[:,1],.004)));ch=lambda P:hr((P-T0)/1.08)*1.08
        yx=lambda P:sph(ab(P),T0+V(.0318,.0075,.0845)*1.08,.0098)
        b0,b1=(-.45,.65) if assis else (-.02,1.6)
        parts=[(1,haut,(-.36,.85+dy,-.2),(.36,1.56+dy,.2),.011,300,90),(0,peau,(-.36,.85+dy,-.1),(.36,1.4+dy,.42),.008,220,64),(0,tt,(-.11,1.42+dy,-.14),(.11,1.86+dy,.16),.006,420,70),(2,bas,(-.26,-.42 if assis else .05,-.2),(.26,.24 if assis else 1.06,.52 if assis else .2),.012,260,84),(4,pied,(-.2,py-.06,pz-.11),(.2,py+.09,pz+.2),.007,160,36),(6 if coif=='casquette' else 3,ch,(-.19,1.35+dy,-.2),(.19,1.92+dy,.2),.0075,340,80),(5,yx,(-.06,1.68+dy,.05),(.06,1.74+dy,.13),.004,40,0)]
        for lod,q in (('p',5),('l',6)):
            M=[]
            for p in parts:
                if not p[q]: continue
                m=mesh(p[1],p[2],p[3],p[4],p[q],proj=1,ne=.004 if p[4]>.007 else .002,ao=.07);n=len(m['p']);P=m['p'];m['z']=np.full(n,float(p[0]));Q=ab(P);u=(Q-Sh)@U
                br=ss(-.01,.07,u)*ss(.13,.095,ln(Q-Sh-u[:,None]*U))*ss(.30,.24,u) if p[0]==1 else np.full(n,1. if p[1] is peau else 0.);te=np.full(n,1. if p[1] in(tt,ch,yx) else 0.)
                if p[1] is tt: te=ss(1.5+dy,1.6+dy,P[:,1])
                m['w']=np.stack([br,te],1);M.append(m)
            g=join(M);w=g.pop('w');K.put(nom+lod,g,ep=round(float(Sh[1]),3),te=round(float(T0[1]),3));e=K.j[nom+lod]
            while len(K.b)%4: K.b.append(0)
            e['an']=len(K.b);K.b.extend(np.round(w*255).astype('u1').tobytes())
    K.save('foule.bin')
if __name__=='__main__':
    a=sys.argv[1:] or ['m','f','objets','cheveux','foule']
    if 'm' in a: corps(False)
    if 'f' in a: corps(True)
    if 'objets' in a: objets()
    if 'cheveux' in a: cheveux()
    if 'foule' in a: gens()
