"""Render the original portable tailor's cabinet. Run blender -b -P studio.py."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
random.seed(41)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.resolution_x=640;scene.render.resolution_y=740;scene.render.resolution_percentage=100
scene.world.color=(.12,.145,.145)
def mat(name,rgb,texture=None):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;n=m.node_tree.nodes;b=n.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Roughness'].default_value=.6
 if texture:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=texture;tex.inputs['Detail'].default_value=3.5
  coords=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=(1.3,1.5,.12) if name.startswith('Oak') else (1,1,1)
  links=m.node_tree.links;links.new(coords.outputs['Object'],v.inputs[0]);links.new(v.outputs[0],tex.inputs[0]);r=n.new('ShaderNodeValToRGB')
  r.color_ramp.elements[0].position=.16;r.color_ramp.elements[0].color=(*(x*.64 for x in rgb),1);r.color_ramp.elements[1].position=.83;r.color_ramp.elements[1].color=(*(min(1,x*1.28) for x in rgb),1)
  links.new(tex.outputs['Fac'],r.inputs[0]);links.new(r.outputs[0],b.inputs['Base Color'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.10;bump.inputs['Distance'].default_value=.018;links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],b.inputs['Normal'])
 return m
wood=mat('Oak carcass',(.19,.094,.049),8);trim=mat('Oak lips',(.32,.17,.084),8);pale=mat('Oak endgrain',(.51,.33,.18),6)
wall=mat('Verdigris panel',(.064,.177,.16),11);seam=mat('Aged paint',(.037,.102,.093),12);paper=mat('Wove paper',(.75,.62,.39),80)
brass=mat('Brass worn',(.55,.35,.135),6);brass.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.56
clothes=[mat('Cloth '+str(i),c,90) for i,c in enumerate([(.40,.103,.068),(.15,.265,.232),(.48,.39,.24),(.29,.235,.155)])]
def mesh(name,vs,fs,material):
 g=bpy.data.meshes.new(name);g.from_pydata(vs,[],fs);g.materials.append(material);o=bpy.data.objects.new(name,g);scene.collection.objects.link(o);return o
def box(name,xyz,dims,material,bev=.008):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 if bev:
  b=o.modifiers.new('Eased edges','BEVEL');b.width=bev;b.segments=2;o.modifiers.new('Polished faces','WEIGHTED_NORMAL')
 return o
def cyl(name,xyz,radius,depth,material,rot=(0,0,0),n=36):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=radius,depth=depth,location=xyz,rotation=rot);o=bpy.context.object;o.name=name;o.data.materials.append(material);b=o.modifiers.new('Edge catch','BEVEL');b.width=.006;b.segments=2;return o
def curve(name,pts,material,width):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=width;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for v,p in zip(s.points,pts):v.co=(*p,1)
 o=bpy.data.objects.new(name,c);c.materials.append(material);scene.collection.objects.link(o);return o
# An enclosed portable cabinet of tongue-and-groove boards and an exchangeable painted cloth.
box('Back',(0,.91,1.65),(5,.13,4),wall)
for i in range(-8,9):box('Board bead',(i*.38,.829,1.8),(.016,.018,3.7),seam,.003)
for x in [-1.35,1.35]:
 box('Pilaster',(x,.65,1.42),(.19,.42,3.75),wood,.018)
 box('Cabinet moulding',(x,.397,1.4),(.052,.06,3.65),pale)
 box('Lower rail',(x,.24,.18),(.27,.59,.19),trim)
for y in [-1.8,-1.48,-1.16,-.84,-.52,-.2,.12,.44,.76]:
 box('Plank',(0,y,-.065),(4,.311,.12),wood)
# Restrained gold pinstriping in a shallow carved arch.
for r in [1.013,1.045]:
 coords=[(-r,.80,.33),(-r,.80,2.05)]+[(r*cos(a*pi/48),.80,2.05+.90*r*sin(a*pi/48)) for a in range(48,-1,-1)]+[(r,.80,.33)]
 curve('Gilt moulding',coords,brass,.008)
# Cabinet drawers, pulls and swatched fabric at the left-hand edge.
for level in range(3):
 z=.15+level*.255;box('Drawer',(-1.3,-.055,z),(.84,.82,.245),wood);box('Raised front',(-1.3,-.484,z),(.79,.027,.209),trim)
 cyl('Aged button',(-1.02,-.511,z),.025,.032,brass,(pi/2,0,0),16)
box('Counter',(-1.32,-.03,.85),(.97,.91,.115),pale)
for i in range(4):
 w=.40-i*.021;sel=clothes[(i+1)%4];o=box('Folded swatch',(-1.13,-.04,.943+i*.046),(w,.52,.044),sel,.015);o.rotation_euler.z=(i%2-.5)*.14
# Hanging garments on a rail inside the cabinet, at camera right.
cyl('Clothes rail',(1.22,.21,2.53),.024,.86,brass,(0,pi/2,0))
for k in range(4):
 x=.992+k*.167;z=2.19-k*.054;y=.25-k*.079
 curve('Hanger',[(x,y,2.53),(x+.042,y,2.48),(x-.015,y,z+.115),(x-.15,y,z),(x+.20,y,z),(x+.015,y,z+.13)],trim,.014)
 vs=[];fs=[]
 for row in range(11):
  t=row/10
  for col in range(15):
   u=col/14;wig=(.027+ .027*t)*sin(u*6*pi+.4*k+t*.25)
   vs.append((x+(u-.5)*(.28+.215*t)-.022*t,y+wig+.032*t,z-.92*t-.061*abs(2*u-1)+.017*sin(u*7*pi)*t))
   ix=row*15+col
   if row and col:fs.append((ix-16,ix-15,ix,ix-1))
 ob=mesh('Hanging linen',vs,fs,clothes[k]);s=ob.modifiers.new('Cloth edging','SOLIDIFY');s.thickness=.009
# Portable octagonal fitting platform with inlay ring.
cyl('Fitting stand base',(0,-.07,.044),.79,.088,wood,n=48)
cyl('Stand inlaid edge',(0,-.07,.096),.76,.022,brass,n=72)
cyl('Oiled platform top',(0,-.07,.118),.74,.032,pale,n=72)
for k in range(32):
 a=2*pi*k/32;p=.701
 curve('Scribed gauge',[(p*cos(a),-.07+p*sin(a),.138),((p-.026)*cos(a),-.07+(p-.026)*sin(a),.138)],wood,.003)
for i in range(5):
 x=-1.37+i*.075;dep=.32+(i%2)*.06
 cyl('Bolt of buckram',(x,.22,1+dep*.50),.041,dep,paper if i%2 else clothes[2],n=18)
# A real linen tape hangs from the nearest rail. The divisions are brass ink.
pts=[]
for n in range(31):
 t=n/30;pts.append((.989+.032*sin(2*pi*t),.02+.06*t,1.85-.80*t))
curve('Tailors tape',pts,paper,.017)
for n in range(0,30,2):
 x,y,z=pts[n];curve('Tape divisions',[(x-.010,y-.014,z),(x+.009,y-.014,z)],trim,.0025)
def area(name,pos,power,color,size,aim):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
area('North window',(-3,-3.8,5.7),470,(1,.86,.67),3.1,(0,.3,1))
area('Wall bounce',(2,-3,2.5),150,(.66,.84,1),2.7,(0,.5,1))
area('Overhead',(0,.0,4.1),80,(1,.79,.51),1.6,(0,0,.1))
bpy.ops.object.camera_add(location=(0,-8,3.25));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.24))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=3.25;scene.camera=cam
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG'
scene.render.filepath='/tmp/wa-tailor-backdrop.png';bpy.ops.wm.save_as_mainfile(filepath='/tmp/wa-tailor.blend');bpy.ops.render.render(write_still=True)
# Horizontal framing includes both pilasters on small displays.
scene.render.resolution_x=800;scene.render.resolution_y=480;cam.data.ortho_scale=4.35
cam.rotation_euler=(Vector((0,0,1.04))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath='/tmp/wa-tailor-wide.png';bpy.ops.render.render(write_still=True)
