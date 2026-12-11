"""Procedural meshes for the Spring in a Bottle opening scene."""

import math as m
import random as R
import numpy as np

P=m.pi; S=m.sin; C=m.cos
rng=R.Random(709)
def rgb(s):
 if isinstance(s,str):
  return tuple(int(s[i:i+2],16)/255 for i in [0,2,4])
 return s
def shift(s,n):
 return tuple(max(0,min(1,a+n)) for a in rgb(s))
def jitter(s,d=.08):
 return shift(s,rng.uniform(-d,d))

class Mesh:
 def __init__(self):
  self.verts=[]
 def tri(self,a,b,c,col,mat=0,uv=None):
  ux,uy,uz=(b[i]-a[i] for i in range(3)); vx,vy,vz=(c[i]-a[i] for i in range(3))
  nx,ny,nz=uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx
  ll=max(1e-6,m.sqrt(nx*nx+ny*ny+nz*nz))
  col=rgb(col)
  if uv is None:uv=((0,0),)*3
  self.verts.extend((*p,nx/ll,ny/ll,nz/ll,*col,float(mat),*uv[i]) for i,p in enumerate((a,b,c)))
 def quad(self,a,b,c,d,co,mat=0,tex=False):
  self.tri(a,b,c,co,mat,((0,0),(1,0),(1,1)) if tex else None)
  self.tri(a,c,d,co,mat,((0,0),(1,1),(0,1)) if tex else None)
 def box(self,x,y,z,w,d,h,co,mat=0,rot=0):
  cx,sy=C(rot),S(rot)
  p=[(x+i*cx-j*sy,y+i*sy+j*cx,z+k) for k in (0,h) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
  for a,b,c,e in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
   self.quad(p[a],p[b],p[c],p[e],co,mat)
 def lathe(self,x,y,z,rings,co,mat=0,n=20,ys=1):
  for (r0,z0),(r1,z1) in zip(rings,rings[1:]):
   for i in range(n):
    a=2*P*i/n;b=2*P*(i+1)/n
    self.quad((x+r0*C(a),y+r0*S(a)*ys,z+z0),(x+r0*C(b),y+r0*S(b)*ys,z+z0),(x+r1*C(b),y+r1*S(b)*ys,z+z1),(x+r1*C(a),y+r1*S(a)*ys,z+z1),co,mat)
 def ellipsoid(self,x,y,z,a,b,c,co,mat=0,n=12,m_=7):
  for j in range(m_):
   q=-P/2+j*P/m_;r=q+P/m_
   for i in range(n):
    u=i*2*P/n;v=(i+1)*2*P/n
    def pt(h,k):return (x+a*C(h)*C(k),y+b*C(h)*S(k),z+c*S(h))
    self.quad(pt(q,u),pt(q,v),pt(r,v),pt(r,u),co,mat)
 def beam(self,a,b,r,col,mat=0,n=8):
  dv=np.subtract(b,a); d=dv/max(.0001,np.linalg.norm(dv))
  flat=np.array([1,0,0]) if abs(d[0])<.9 else np.array([0,1,0])
  u=np.cross(d,flat);u/=np.linalg.norm(u);v=np.cross(d,u)
  rings=[ [tuple(pt+r*(C(i*2*P/n)*u+S(i*2*P/n)*v)) for i in range(n)] for pt in [a,b]]
  for i in range(n):
   j=(i+1)%n
   self.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i],col,mat)
 def array(self):return np.array(self.verts,dtype='f4').reshape(-1,12)

def cobble(mesh,x0,x1,y0,y1,spacing,colors,z=-.008):
 for k in range(int((y1-y0)/spacing)+1):
  y=y0+spacing*(k+.5)
  for j in range(int((x1-x0)/spacing)+1):
   x=x0+spacing*(j+.2+.4*(k%2))
   if x>x1 or y>y1: continue
   mesh.box(x,y,z,spacing*rng.uniform(.76,.96),spacing*rng.uniform(.68,.96),rng.uniform(.021,.043),rng.choice(colors),1,rot=rng.uniform(-.07,.07))

def lantern(o,x,y,z,small=False):
 r=.070 if small else .107
 o.lathe(x,y,z,[(0,0),(r,0),(r,.05),(r*.93,.055)],'3f3430',n=8)
 o.lathe(x,y,z,[(r*.77,.045),(r*.74,.23)],'faae63',2,n=8)
 o.lathe(x,y,z,[(r,.23),(r,.257),(.028,.315),(0,.32)],'483d3d',n=8)
 for j in range(4):
  u=j*P/2; a=x+r*.78*C(u);b=y+r*.78*S(u)
  o.box(a,b,z+.04,.018,.018,.21,'634c3c')
def tree(o,x,y,scale=1):
 trunk='594233'
 o.beam((x,y,0),(x+.08,y+.02,.95*scale),.09*scale,trunk,n=6)
 for k in range(5):
  u=k*2.4; dz=rng.uniform(.67,1.02)
  o.ellipsoid(x+.32*scale*C(u),y+.34*scale*S(u),dz*scale,
   .45*scale,.42*scale,.53*scale,rng.choice(['526353','546046','3b5445','687359']),1,n=9,m_=5)
def steps(mesh,x,y,reverse=False):
 for i in range(5):
  mesh.box(x,y+(.19*i if not reverse else -.19*i),-.1,.92,.38,.1+i*.095,'776e64',1)

def house(o,x,y,w,d,h,plaster,roof,direction=1,style=0):
 sk=.41*w
 o.box(x,y,-.08,w+.11,d+.11,.35,'605951',1)
 o.box(x,y,.18,w,d,h-.18,plaster,1)
 side=d*direction*.5
 fac=y+side+.014*direction
 def face(a,z,ww,hh,cc,mat=0,dep=.04):
  o.box(x+a,fac+dep*.5*direction,z,ww,dep,hh,cc,mat)
 for z in [.25,h-.11,.49*h]:
  face(0,z,w+.035,.055,'54443c',1)
 for xx in [-.46*w,.46*w]:
  face(xx,.24,.062,h-.23,'524137',1)
 for k in range(max(2,int(w/.86))):
  u=(k-(max(2,int(w/.86))-1)/2)*.84
  for z in [.56,h*.6]:
   if z<.61 and k==1:
    face(u,.23,.50,.91,'483733',1,.061)
    for j in range(3):face(u+(j-1)*.12,.28,.016,.79,'694c3a',1,.066)
    face(u+.11,.55,.029,.027,'ab8355',0,.071)
    if direction<0: steps(o,x+u,fac-.4,True)
    continue
   face(u,z,.39,.51,'554638',1)
   face(u,z+.052,.287,.40,rng.choice(['e39d6b','c78359','657579','34494e']),3,.05)
   face(u,z+.042,.035,.41,'594c40',1,.074)
   face(u,z+.23,.29,.025,'594c40',1,.076)
   face(u,z-.018,.46,.064,'8c7765',1,.09)
   if k%2==0:
    fc='526660' if style%2 else '765648'
    face(u-.223,z+.041,.091,.414,fc,1,.06);face(u+.223,z+.041,.091,.414,fc,1,.06)
 # Dedicated, camera-facing return-wall bays
 wall=x+w/2+.013
 for j in range(2):
  yy=y+(-.25 if j==0 else .25)*d
  for z in [.59,.61*h]:
   o.box(wall,yy,z,.055,.39,.49,'493d38',1)
   o.box(wall+.031,yy,z+.051,.023,.30,.38,'bf865e' if j==0 else '34474e',3)
   o.box(wall+.047,yy,z+.23,.019,.30,.029,'69574a')
   o.box(wall+.050,yy,z+.06,.020,.028,.39,'69574a')
   o.box(wall+.055,yy,z-.02,.14,.48,.078,'9a8370',1)
   for k in (-1,1):
    o.box(wall+.021,yy+k*.242,z+.03,.048,.083,.42,'5f6257',1)
 for k in (-1,1):
  yy=y+k*(d/2-.05)
  o.box(wall,yy,.26,.045,.065,h-.26,'5d4739',1)
 o.box(wall,y,.49*h,.057,d+.05,.061,'523d33',1)
 # Gable profile and alternating individually surfaced pantiles
 ww=w+.32; dd=d+.36
 for yy,k in [(y-dd/2,-1),(y+dd/2,1)]:
  a=(x-ww/2,yy,h);b=(x+ww/2,yy,h);c=(x,yy,h+sk)
  if k==1: o.tri(a,c,b,plaster,1)
  else: o.tri(a,b,c,plaster,1)
  for a,b in [(a,c),(c,b)]:o.beam(a,b,.060,'493630',1,n=5)
 for side_sign in [-1,1]:
  for j in range(9):
   v0=j/9;v1=(j+1)/9
   xa=x+side_sign*ww*.5*v0;xb=x+side_sign*ww*.5*v1
   z0=h+sk*(1-v0)+.036;z1=h+sk*(1-v1)
   for k in range(max(6,int(dd/.21))):
    nn=max(6,int(dd/.21));a=y-dd/2+k*dd/nn;b=y-dd/2+(k+1)*dd/nn-.008
    mid=(a+b)*.5;co=jitter(roof,.065)
    q=[(xa,a,z0),(xb,a,z1),(xb,mid,z1+.026),(xa,mid,z0+.026)]
    r=[(xa,mid,z0+.026),(xb,mid,z1+.026),(xb,b,z1),(xa,b,z0)]
    if side_sign<0:q=q[::-1];r=r[::-1]
    o.quad(*q,co,1);o.quad(*r,shift(co,-.022),1)
 o.beam((x,y-dd/2,h+sk+.042),(x,y+dd/2,h+sk+.042),.083,shift(roof,-.066),1,n=8)
 cx=x+.21*w;cy=y+.22*d
 o.box(cx,cy,h+.21,.35,.36,sk*.7+.34,'7b5c4e',1)
 for i in range(5):
  o.box(cx,cy,h+.21+i*.14,.363,.369,.014,'624b47',1)
 o.box(cx,cy,h+sk*.7+.54,.47,.47,.093,'5e504e',1)
 o.box(cx,cy,h+sk*.7+.62,.29,.29,.015,'2e3033')

def bridge(o,y=0):
 stone='817973'; pale='918177'; arch_r=2.64
 # Arch underside and individual voussoirs constructed as radial blocks
 for yy in (y-.89,y+.89):
  for i in range(19):
   a=i*P/19+.004;b=(i+1)*P/19-.004
   def pt(r,th,d):return (r*C(th),yy+d,.04+.68*r*S(th))
   v=[pt(r,q,d) for d in (-.155,.155) for r,q in [(arch_r,a),(arch_r,b),(arch_r+.37,b),(arch_r+.37,a)]]
   for vertices in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]:
    o.quad(*(v[j] for j in vertices),jitter(stone,.08),1)
 for i in range(26):
  x=-3.05+i*6.1/26;x2=-3.05+(i+1)*6.1/26
  z=.17+1.93*m.sqrt(max(0,1-(x/3.17)**2));z2=.17+1.93*m.sqrt(max(0,1-(x2/3.17)**2))
  z-=.51*abs(x)/3.15;z2-=.51*abs(x2)/3.15
  for yy in [y-.66,y-.22,y+.22,y+.66]:
   d=.204
   o.quad((x,yy-d,z),(x2-.018,yy-d,z2),(x2-.018,yy+d,z2),(x,yy+d,z),jitter(stone,.1),1)
  for yy in [-.97,.97]:
   # parapet panels follow arch with a nearly continuous coping
   a=(x,y+yy,z-.07);b=(x2,y+yy,z2-.07);c=(x2,y+yy,z2+.28);d=(x,y+yy,z+.28)
   if yy>0:a,b,c,d=b,a,d,c
   o.quad(a,b,c,d,jitter(stone,.09),1)
   o.beam((x,y+yy,z+.28),(x2,y+yy,z2+.28),.097,jitter(pale,.025),1,n=5)
 for x in (-3.06,3.06):
  for yy in (-.95,.95):
   o.box(x,y+yy,-.25,.45,.46,.88,'786e66',1)
   o.box(x,y+yy,.61,.52,.53,.088,'9a8475',1)
   lantern(o,x,y+yy,.70,True)

def village():
 o=Mesh()
 canal_half=2.67
 for x in [-12.16,12.16]:
  o.box(x,1,-1.2,19,38,1.177,'56534c',1)
 for sign in [-1,1]:
  o.box(sign*2.73,1,-.064,.28,38,.094,'9a8774',1)
  for j in range(104):
   z=-.32-.28*(j%3)
   yy=(j//3)*1.13-18+.43*(j%3)
   o.box(sign*2.72,yy,z,.34,1.08,.23,jitter('746b60',.07),1)
  a,b=sorted([sign*2.93,sign*5.25])
  cobble(o,a,b,-16,17,.36,['68635a','766f63','635e57','81766a','70675c'])
 for side,pos in [(-1,[-7.55,-10.9,-14.4]),(1,[7,10.1,13.4])]:
  for j,xx in enumerate(pos):
   for k,yy in enumerate([-12.4,-8.34,-4.38,.04,4.2,8.45,12.47,16.5]):
    if side==-1 and j==0 and k in (3,4): continue
    w=rng.uniform(2.35,3.32); d=rng.uniform(2.84,3.67);h=rng.uniform(1.8,2.85)
    house(o,xx+rng.uniform(-.23,.42),yy,w,d,h,
      rng.choice(['b5a18b','ac9786','c7ab90','aa9a83','a69276','b79e88','8c9a8b']),
      rng.choice(['7e5146','625863','805c51','986456','82615b','60636c']),
      -1 if k%3 != 2 else 1,k+j)
 bridge(o)
 # Entrance gate directly on the route, with stone piers and raised crossbeam
 for x in (-5.02,-2.84):
  for j in range(7):
   o.box(x,-10.35,j*.24,.59-(j%3==1)*.055,.63,.232,jitter('8b8072',.06),1)
  o.box(x,-10.35,1.68,.74,.76,.139,'a2917a',1)
  lantern(o,x,-10.35,1.84)
 for j in range(12):
  a=j*P/12;b=(j+1)*P/12-.012
  def pt(r,angle,dy):return (-3.93+r*C(angle),-10.35+dy,1.29+.64*r*S(angle))
  p=[pt(r,th,dy) for dy in [-.31,.31] for r,th in [(.81,a),(.81,b),(1.21,b),(1.21,a)]]
  for ids in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7)]:
   o.quad(*(p[k] for k in ids),jitter('8d7c6d',.1),1)
 for side in [-1,1]:
  for yy in [-13.8,-9.15,-4.95,2.62,5.93,10.6,14.9]:
   x=side*2.97
   if side<0 and yy in [-9.15,-4.95,5.93]:continue
   o.box(x,yy,0,.18,.2,.62,'5d4c41',1)
   o.box(x,yy,.61,.26,.26,.065,'8b7562',1)
   lantern(o,x,yy,.66,True)
  for yy in [-15,-11.6,-7,-2.0,3.3,5.8,11.3,15.1]:
   if side==-1 and yy in (3.3,5.8): continue
   tree(o,(5.4+rng.uniform(-.04,.23))*side,yy,rng.uniform(.65,1.28))
 # Mooring boat, baskets and ribs
 o.lathe(1.8,-5.4,-.68,[(0,0),(.37,.01),(.55,.18),(.53,.23)],'553b32',1,ys=2.73)
 o.lathe(1.8,-5.4,-.68,[(.53,.23),(.46,.24),(.28,.09),(0,.087)],'937054',1,ys=2.73)
 for yy in (-6.0,-5.0):o.box(1.8,yy,-.47,.73,.16,.034,'81634c',1)
 for x,yy in [(-4.77,-6.76),(-4.9,2.1),(3.6,-8.0),(4.7,8.2),(-3.25,6.95)]:
  o.lathe(x,yy,0,[(.23,0),(.30,.14),(.32,.32),(.25,.47),(0,.49)],'88694d',1,n=12)
  for zz in (.09,.35):o.lathe(x,yy,zz,[(.309,0),(.309,.036)],'544e47',1,n=12)
 return o

def workshop(reveal=False):
 o=Mesh()
 x=-5.70;y=3.50
 o.box(x,y,-.15,3.18,3.65,.20,'6f5b4f',1)
 for j in range(14):
  o.box(x,y-1.71+j*.265,.05,3.08,.247,.066,jitter('705749',.058),1)
 # Open apothecary with back and side wall, timber paneling and a shelf
 o.box(x-1.57,y,.10,.19,3.67,2.64,'a1937c',1)
 o.box(x,y+1.72,.1,3.24,.18,2.64,'897663',1)
 for px in (-1.48,1.48):
  for py in (-1.63,1.62):o.box(x+px,y+py,.10,.13,.13,2.76,'604a3d',1)
 for h in (.39,2.55):
  o.box(x-1.45,y,h,.11,3.42,.103,'60493b',1)
  o.box(x,y+1.59,h,2.93,.12,.114,'60493b',1)
 o.box(x-.77,y+1.33,1.22,1.23,.42,.086,'755541',1)
 for j in range(6):
  a=x-1.18+j*.177
  o.lathe(a,y+1.26,1.31,[(0,0),(.068,0),(.089,.05),(.085,.17),(.053,.24),(.047,.28),(.049,.31)],rng.choice(['626c68','8c7858','5c7470','927c52']),4,n=14)
  o.lathe(a,y+1.26,1.60,[(.044,0),(.045,.055),(0,.057)],'977a5b',1,n=12)
 # Table at foreground, with split edges and tool clutter
 tx=-5.22;ty=3.08
 for dx in (-.60,.60):
  for dy in (-.30,.30):o.box(tx+dx,ty+dy,.09,.125,.127,.86,'594134',1)
 o.box(tx,ty,.72,1.45,.72,.154,'654534',1)
 for j in range(7):
  o.box(tx,ty-.375+j*.125,.875,1.67,.116,.078,jitter('957254',.045),1)
 o.box(tx-.53,ty-.135,.956,.30,.24,.026,'866a54',1,-.17)
 o.box(tx-.53,ty-.135,.981,.28,.22,.016,'cbaf82',1,-.17)
 o.beam((tx+.52,ty-.38,.971),(tx+.70,ty-.07,.971),.019,'ab8c5b',5,n=10)
 o.lathe(tx+.59,ty+.18,.95,[(0,0),(.122,0),(.151,.038),(.125,.078),(.073,.08)],'7c7968',4,n=22)
 lantern(o,x-1.35,y+1.14,2.08)
 # Chest base, brass rails and plaques
 cx=tx;cy=ty+.10
 if reveal:
  # Keep the original chest's outside dimensions and build a true cavity.
  o.box(cx,cy,.95,.69,.43,.046,'503728',1)
  for dx in (-.317,.317):
   o.box(cx+dx,cy,.982,.056,.43,.228,'503728',1)
  for dy in (-.187,.187):
   o.box(cx,cy+dy,.982,.58,.056,.228,'503728',1)
  o.box(cx,cy,1.0,.572,.313,.018,'272824',1)
  # A raised velvet saddle holds the vial flat inside the chest.
  for dx in (-.152,.125):
   o.box(cx+dx,cy,1.012,.048,.152,.022,'303630',1)
 else:
  o.box(cx,cy,.95,.69,.43,.26,'503728',1)
 for j in range(3):
  o.box(cx,cy-.217,.975+j*.066,.692,.020,.055,jitter('5d766a',.045),1)
  o.box(cx,cy+.217,.975+j*.066,.69,.020,.055,jitter('765332',.045),1)
 for dx in (-.245,.245):
  o.box(cx+dx,cy-.229,.958,.066,.021,.245,'ab8855',5)
  for z in (1.005,1.149):o.ellipsoid(cx+dx,cy-.246,z,.018,.013,.018,'d6b475',5,n=8,m_=4)
 for dx in (-.355,.355):
  for j in range(3):o.box(cx+dx,cy,.971+j*.068,.022,.439,.049,'5a746b',1)
 o.box(cx,cy-.237,1.086,.094,.018,.094,'b69a65',5)
 o.box(cx,cy-.249,1.115,.022,.008,.028,'49372a')
 if not reveal:
  o.box(cx,cy,1.206,.55,.30,.018,'2d2d28',1)
 return o

def title():
 o=Mesh()
 # Engraved plaque hangs off the apothecary beam at y=4.95
 x,y,z=-5.67,5.02,1.36
 o.box(x,y,z,2.34,.11,1.045,'3a362d',1)
 for a in (-1,1):
  o.box(x+a*1.139,y-.065,z+.014,.030,.047,1.014,'ac895a',5)
  o.box(x,y-.065,z+.023+(.981 if a>0 else 0),2.284,.047,.028,'ac895a',5)
 for dx in (-1.045,1.045):
  o.beam((x+dx,y,2.39),(x+dx,y+.03,2.68),.022,'574d43',5,n=10)
  for zz in (z+.11,z+.94):o.ellipsoid(x+dx,y-.074,zz,.030,.015,.030,'ae9363',5,n=8,m_=4)
 o.quad((x-1.015,y-.074,z+.12),(x+1.015,y-.074,z+.12),(x+1.015,y-.074,z+.948),(x-1.015,y-.074,z+.948),'e4cc9c',8,True)
 return o

def water():
 o=Mesh()
 for j in range(60):
  y=-18+j*.65
  for i in range(9):
   x=-2.65+i*.59
   o.quad((x,y,-.54),(x+.59,y,-.54),(x+.59,y+.65,-.54),(x,y+.65,-.54),'3c636b',6)
 return o

def figure():
 # Centered at foot position, facing positive Y. Root is yawed in the scene.
 o=Mesh()
 o.lathe(0,0,.26,[(.235,0),(.192,.16),(.145,.40),(.085,.47)],'527674',1,n=17,ys=.74)
 o.lathe(0,0,.603,[(.151,0),(.154,.055),(.144,.062)],'c18252',1,n=17)
 # A high cloth cowl meets the brim. Its interior is an unlit recess
 # with no skin, eyes or geometry describing a face.
 o.lathe(0,0,.660,[(.112,0),(.126,.075),(.107,.151),(.090,.171)],
   '343c3a',1,n=17,ys=.85)
 o.lathe(0,.018,.679,[(.089,0),(.098,.063),(.089,.141)],
   '101716',9,n=16,ys=.97)
 o.lathe(0,0,.655,[(.139,0),(.136,.020),(.131,.028)],
   'ae704b',1,n=17,ys=.85)
 o.lathe(0,-.014,.819,[(0,0),(.213,0),(.224,.016),(.214,.037),(.120,.045),(.105,.142),(.062,.176),(0,.178)],'574133',1,n=23)
 o.lathe(0,-.014,.866,[(.119,0),(.113,.027)],'9b7656',1,n=20)
 o.beam((-.096,.055,.697),(.104,.057,.665),.038,'bd7851',1,n=11)
 o.beam((.113,.051,.67),(.164,.017,.457),.027,'bd7851',1,n=9)
 o.ellipsoid(.02,-.112,.523,.142,.085,.184,'6b3f32',1,n=11)
 o.box(.065,-.181,.48,.076,.025,.178,'af8a67',1,.12)
 o.ellipsoid(-.168,-.038,.477,.058,.076,.076,'846749',1,n=11)
 return o

def walking_limbs(pacing):
 o=Mesh()
 for j in [0,1]:
  dx=(j-.5)*.178;phase=pacing+P*j
  yy=.146*S(phase)
  lift=.113*max(0,C(phase)) if pacing else 0
  o.beam((dx,0,.38),(dx,yy,lift+.10),.053,'3b3c37',1)
  o.ellipsoid(dx,yy+.035,lift+.081,.07,.109,.067,'523b30',1,n=10,m_=5)
  x=dx*2.12
  palm=(x*1.16,-.12*S(phase),.446)
  elbow=(x*1.24,0,.50)
  o.beam((x,.005,.659),elbow,.061,'466866',1)
  o.beam(elbow,palm,.054,'466866',1)
  o.ellipsoid(*palm,.047,.049,.048,'b28b72',1,n=9,m_=5)
 return o

def workshop_limbs():
 """Model-space boots and arms in the single planted workbench stance."""
 mesh = Mesh()
 for i, side in enumerate((-1, 1)):
  foot_x = side * .116
  foot_y = .076 if i == 0 else -.029
  mesh.beam((side * .083, 0, .375), (foot_x, foot_y, .095), .054, '3b3c37', 1)
  mesh.ellipsoid(foot_x, foot_y + .02, .080, .070, .105, .066, '523b30', 1, n=10, m_=5)
  shoulder = (side * .171, .005, .650)
  elbow = (side * .202, -.020, .515)
  cuff = (side * .219, .021, .395)
  mesh.beam(shoulder, elbow, .059, '466866', 1)
  mesh.beam(elbow, cuff, .049, '466866', 1)
  mesh.ellipsoid(*cuff, .040, .043, .043, '4e4036', 1, n=9, m_=5)
 return mesh


def lid():
 o=Mesh()
 # Local pivot at rear hinge, opening swings up away from viewer.
 o.box(0,-.217,0,.736,.49,.105,'546e65',1)
 for i in range(4):
  o.box(0,-.411+i*.109,.100,.746,.101,.021,jitter('72867a',.035),1)
 for dx in (-.246,.246):
  o.box(dx,-.217,.120,.065,.488,.018,'b18b56',5)
  o.box(dx,-.467,.003,.065,.025,.109,'a88555',5)
  for dy in (-.40,-.05):
   o.ellipsoid(dx,dy,.141,.018,.018,.012,'d0b275',5,n=10,m_=5)
 o.box(0,-.472,-.04,.094,.028,.116,'a18452',5)
 o.box(0,-.485,-.017,.026,.014,.032,'403028')
 return o

def vial():
 # Tint with Fresnel and vertical glass streaks, one warm core.
 o=Mesh()
 o.lathe(0,0,0,[(0,0),(.091,0),(.112,.032),(.117,.145),(.103,.205),(.046,.262),(.040,.306),(.060,.316),(.059,.340),(.039,.340)],'c49866',7,n=32)
 o.lathe(0,0,.340,[(.036,0),(.037,.075),(.034,.084),(0,.084)],'80715b',1,n=24)
 o.lathe(0,0,.029,[(.112,0),(.115,.009)],'f2b75f',5,n=32)
 return o

def ribbon(t):
 o=Mesh()
 end=min(1,(t-3.95)/2.78)
 if end<=0:return o
 for i in range(int(140*end)):
  def pt(s):
   xx=-2.45+.22*S(s*11)+.055*S(s*31)
   yy=-6.22+s*10.15
   zz=-.516+.032*S(s*17+t*2.1)
   return xx,yy,zz
  u=i/140;v=min(1,(i+1)/140)
  o.beam(pt(u),pt(v),.024+.006*S(i*.31),'f1a24e',2,n=4)
 return o
