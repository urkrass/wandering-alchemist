"""Build and light the fitting room. Run with Blender 4.x in background mode."""
import bpy, math, random
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
random.seed(17)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=28;sc.cycles.use_denoising=False
sc.render.resolution_x=1160;sc.render.resolution_y=920;sc.render.resolution_percentage=100
sc.world.color=(.33,.37,.35)
def color(name,rgba,rough=.68,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgba,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgba,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;return m
sage=color('Celadon plaster',(.19,.41,.315))
mint=color('Linen wall',(.64,.74,.62))
cream=color('Limewash',(.81,.78,.64))
floor=color('Terrazzo',(.55,.60,.49))
riser=color('Pale stone',(.65,.70,.60))
ombr=color('Deep sage',(.115,.24,.19))
oak=color('Ash timber',(.50,.322,.18),.53)
gold=color('Brushed brass',(.60,.38,.17),.43,.63)
glass=color('Dawn glass',(.78,.88,.75),.4)
coral=color('Oxide slip',(.60,.285,.208))
cloths=[color('Hanging weave '+str(i),v) for i,v in enumerate([(.19,.40,.34),(.60,.28,.205),(.70,.61,.40),(.37,.48,.34),(.185,.30,.34)])]
def mesh(name,vs,fs,m):
 g=bpy.data.meshes.new(name);g.from_pydata(vs,[],fs);o=bpy.data.objects.new(name,g);sc.collection.objects.link(o);o.data.materials.append(m);return o
def rounded(o,bevel):
 if bevel:
  b=o.modifiers.new('Rounded joinery','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Face normals','WEIGHTED_NORMAL')
 return o
def box(name,p,d,m,b=.02):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);return rounded(o,b)
def cyl(name,p,r,d,m,rot=(0,0,0),n=56,b=.007):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=p,rotation=rot);o=bpy.context.object;o.name=name;o.data.materials.append(m);return rounded(o,b)
def wire(name,pts,m,r=.017):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for v,p in zip(s.points,pts):v.co=(*p,1)
 o=bpy.data.objects.new(name,c);c.materials.append(m);sc.collection.objects.link(o);return o
def arch(name,x,y,r,bottom,top,m):
 center=top-r;profile=[(x-r,bottom),(x+r,bottom),(x+r,center)]+[(x+r*cos(i*pi/56),center+r*sin(i*pi/56)) for i in range(1,57)]
 vs=[(a,y,b) for a,b in profile];return mesh(name,vs,[tuple(range(len(vs)))],m)
box('Floor',(0,0,-.12),(18,15,.24),floor)
box('Rear wall',(0,2.8,2.5),(15,.25,5),mint)
# Large arch inset, with a wide matte reveal that reads from a classroom projector.
arch('Recess reveal',-.21,2.647,1.98,-.02,3.72,cream)
arch('Alcove',-.21,2.634,1.91,-.01,3.65,sage)
# Left-hand light well and its timber mullions, cropped by the frame.
arch('Light well',-3.42,2.56,1.46,.14,4.44,oak)
arch('Glazing',-3.42,2.545,1.40,.19,4.36,glass)
for x in [-4.25,-3.42,-2.65]:box('Window mullion',(x,2.48,1.91),(.05,.09,3.46),cream,.01)
for z in [.90,2.18]:box('Window transom',(-3.42,2.48,z),(2.7,.08,.055),cream,.01)
# Sparse shadow lines and masonry at the edges of the glazed wall.
box('Skirting',(0,2.55,.08),(14,.13,.16),riser,.014)
# Plaster island and its dark recessed shadow gap.
cyl('Joint',(0,0,.045),1.00,.09,ombr,n=112)
cyl('Plinth',(0,0,.15),1.095,.215,riser,n=112,b=.034)
cyl('Lip',(0,0,.263),1.06,.025,cream,n=112,b=.013)
# Tailor's rail at right. Bent profiles, idle hangers, panels of folded cloth.
for x in [1.80,3.09]:
 cyl('Stand foot',(x,1.24,.065),.145,.13,coral)
 cyl('Upright',(x,1.24,1.18),.033,2.24,gold)
cyl('Bar',(2.445,1.24,2.32),.035,1.4,gold,(0,pi/2,0))
for i in range(5):
 x=1.90+i*.232;y=1.20-i*.029;z=2.03
 wire('Hook',[(x-.026,y,2.31),(x-.018,y,2.355),(x+.023,y,2.36),(x+.045,y,2.32),(x,y,z+.13)],gold,.01)
 wire('Hanger',[(x,y,z+.14),(x-.20,y,z-.009),(x+.20,y,z-.009),(x,y,z+.14)],oak,.019)
 vs=[];fs=[];length=[1.10,.90,1.30,.99,1.13][i]
 for a in range(14):
  t=a/13
  for b in range(19):
   u=b/18; vs.append((x+(u-.5)*(.40+.11*t),y-.112+.04*sin(u*pi*6.2+.6*i+.45*t),z-length*t+.02*t*sin(u*pi*7)))
   n=a*19+b
   if a and b:fs.append((n-20,n-19,n,n-1))
 ob=mesh('Draped linen',vs,fs,cloths[i]);s=ob.modifiers.new('Edge','SOLIDIFY');s.thickness=.012
# A low bench holding fabric and a few folded pattern rolls on the left.
for x in [-2.71,-1.62]:
 for y in [.93,1.42]:cyl('Bench foot',(x,y,.30),.058,.60,oak,n=16)
box('Bench seat',(-2.18,1.16,.625),(1.47,.67,.12),oak,.065)
for i in range(3):
 box('Folded sample',(-2.01,1.09,.705+i*.047),(.53,.41-i*.025,.052),cloths[4-i],.026).rotation_euler.z=(i-1)*.045
for i in range(3):
 cyl('Rolled cloth',(-2.57+i*.09,1.15,.756),.052,.39,cream,(pi/2,.04,i*.10),n=16)
# Potted olive beside the window, with a bent stem and shaped leaves.
cyl('Clay planter',(-2.72,1.6,.45),.235,.58,coral,n=40)
for i in range(24):
 a=i*2.39996;h=1.32+(i%6)*.138;r=.14+(i%5)*.097
 x=-2.72+r*cos(a);y=1.60+r*sin(a);z=h
 wire('Olive twig',[(-2.72,1.6,.69),(-2.71+.15*cos(a),1.6+.11*sin(a),1.29),(x,y,z)],oak,.009)
 for j in range(3):
  t=.65+j*.13;xx=-2.72+(x+2.72)*t;yy=1.6+(y-1.6)*t;zz=1.22+(z-1.22)*t
  s=.17+.03*(j%2);ang=a+j*1.3;dx=s*cos(ang);dy=s*sin(ang);wx=-dy*.31;wy=dx*.31
  mesh('Olive leaf',[(xx,yy,zz),(xx+dx*.5+wx,yy+dy*.5+wy,zz+.055),(xx+dx,yy+dy,zz+.026),(xx+dx*.5-wx,yy+dy*.5-wy,zz+.035)],[(0,1,2,3)],cloths[(i+j)%2*3])
def area(name,p,energy,rgb,size,target):
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=rgb;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('North window',(-4.3,-3.7,6.2),570,(1,.90,.76),3.7,(0,1,1.2))
area('Sky',(2.5,-2.8,4.1),260,(.78,.89,1),3.2,(0,1,1.2))
area('Ceiling wash',(1,1.9,5.1),80,(1,.90,.76),2.1,(1,.6,1.0))
bpy.ops.object.light_add(type='SUN',location=(-4,-5,6));sun=bpy.context.object;sun.data.energy=.93;sun.data.color=(1,.91,.80);sun.data.angle=.080;sun.rotation_euler=Vector((.78,.77,-.70)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-10,3.42));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.52))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=5.55;sc.camera=cam
sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.filepath='/tmp/wardrobe-material-studio.png';bpy.ops.render.render(write_still=True)
