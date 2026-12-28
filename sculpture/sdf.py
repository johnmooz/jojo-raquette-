# Petite boîte à outils de sculpture : formes implicites, maillage, finesse des normales, occlusion.
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
def ln(P,axis=-1): return np.sqrt((P*P).sum(axis))
def sph(P,c,r): return ln(P-V(*c))-r
def ell(P,c,r):
    r=np.stack(np.broadcast_arrays(*r),-1) if any(np.ndim(k) for k in r) else V(*r);q=(P-V(*c));k0=ln(q/r);k1=ln(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-9)
def rc(P,a,ra,b,rb):
    a,b=V(*a),V(*b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return ln(P-(a+t[...,None]*d))-(ra+(rb-ra)*t)
def chain(P,pts,rs,k=.004):
    d=None
    for i in range(len(pts)-1):
        e=rc(P,pts[i],rs[i],pts[i+1],rs[i+1]);d=e if d is None else np.minimum(d,e) if k==0 else smin(d,e,k)
    return d
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def box(P,c,s,r):
    q=np.abs(P-V(*c))-(V(*s)-r);return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def torus(P,c,R,r,ax=1):
    q=P-V(*c);o=[i for i in range(3) if i!=ax];a=np.sqrt(q[...,o[0]]**2+q[...,o[1]]**2)-R;return np.sqrt(a*a+q[...,ax]**2)-r
_r=np.random.RandomState(7).rand(64,64,64).astype(np.float32)
def noise(P):
    i=np.floor(P).astype(int);f=P-i;f=f*f*(3-2*f);i&=63;j=(i+1)&63;x,y,z=f[...,0],f[...,1],f[...,2]
    g=lambda a,b,c:_r[a[...,0],b[...,1],c[...,2]]
    return ((g(i,i,i)*(1-x)+g(j,i,i)*x)*(1-y)+(g(i,j,i)*(1-x)+g(j,j,i)*x)*y)*(1-z)+((g(i,i,j)*(1-x)+g(j,i,j)*x)*(1-y)+(g(i,j,j)*(1-x)+g(j,j,j)*x)*y)*z
def fbm(P,o=3):
    s=0;a=.5
    for _ in range(o): s=s+a*noise(P);P=P*2.03+3.1;a*=.5
    return s
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def grad(f,P,e=.0012):
    g=np.zeros_like(P)
    for i in range(3):
        d=np.zeros(3);d[i]=e;g[:,i]=f(P+d)-f(P-d)
    return g/np.maximum(ln(g),1e-9)[:,None]
def mesh(f,lo,hi,res,tris,proj=2,ne=.0012,ao=.05):
    lo,hi=V(*lo),V(*hi);n=np.ceil((hi-lo)/res).astype(int)+1;ax=[lo[i]+np.arange(n[i])*res for i in range(3)]
    D=np.empty(n,np.float32)
    for k in range(0,n[0],24):
        G=np.stack(np.meshgrid(ax[0][k:k+24],ax[1],ax[2],indexing='ij'),-1);D[k:k+24]=f(G.reshape(-1,3)).reshape(G.shape[:3])
    v,t,_,_=marching_cubes(D,0);v=v*res+lo;t=t[:,::-1]
    # orientation : normales vers l'extérieur
    if len(t)>tris: v,t=fs.simplify(v.astype(np.float32),t.astype(np.uint32),target_count=tris,agg=3);v=v.astype(float)
    for _ in range(6): # insiste pour les tout petits modèles
        if len(t)<=tris*1.1 or tris>900: break
        v,t=fs.simplify(v.astype(np.float32),t.astype(np.uint32),target_reduction=1-tris/len(t),agg=9);v=v.astype(float)
    for _ in range(proj):
        g=grad(f,v,.002);d=f(v);v=v-g*np.clip(d,-.004,.004)[:,None]*.8
    N=grad(f,v,ne);a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]];fn=np.cross(b-a,c-a)
    if (np.einsum('ij,ij->i',fn,N[t[:,0]])>0).mean()<.5: t=t[:,::-1]
    keep=ln(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]))>1e-9;t=t[keep]
    A=np.ones(len(v))
    for h in (.35,1.0): A-=.5*np.clip(1-f(v+N*ao*h)/(ao*h),0,1)
    return dict(p=v,n=N,t=t.astype(int),ao=np.clip(A,0,1))
def join(L):
    o=0;R={k:[] for k in L[0]}
    for m in L:
        for k in R: R[k].append(m[k]+o if k=='t' else m[k])
        o+=len(m['p'])
    return {k:np.concatenate(v) for k,v in R.items()}
def splituv(m,u,v):
    """coupe la couture d'une projection cylindrique (u de 0 à 1)"""
    t=m['t'].copy();U=u[t];w=(U.max(1)-U.min(1))>.5;mp={};ex=[]
    for f in np.where(w)[0]:
        for j in range(3):
            i=t[f,j]
            if u[i]<.5:
                if i not in mp: mp[i]=len(u)+len(ex);ex.append(i)
                t[f,j]=mp[i]
    ex=np.array(ex,int);out={k:(np.concatenate([x,x[ex]]) if k!='t' else t) for k,x in m.items()};out['uv']=np.stack([np.concatenate([u,u[ex]+1]),np.concatenate([v,v[ex]])],1);return out
