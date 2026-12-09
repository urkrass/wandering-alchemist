"""Render the chapter's perfume bottle, citrus peel and lavender. Run with Blender -b -P."""
import bpy
import math
import random
import sys
from mathutils import Vector

random.seed(84)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.cycles.transparent_max_bounces = 10
scene.cycles.transmission_bounces = 10

def material(name, color, rough=.4, metal=0, glass=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for field, value in [('Base Color', (*color, 1)), ('Roughness', rough), ('Metallic', metal),
                         ('Transmission Weight', glass), ('IOR', 1.45)]:
        shader.inputs[field].default_value = value
    return mat

def tube(name, points, radius, mat):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 8
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    spline = curve.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for point, coords in zip(spline.points, points):
        point.co = (*coords, 1)
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)

def lathe(name, rings, mat, sides=120, flutes=0, origin=(0, 0, 0)):
    verts = []
    faces = []
    for z, radius, depth in rings:
        for index in range(sides):
            theta = math.tau * index / sides
            r = radius + depth * (.5 + .5 * math.cos(theta * flutes))
            verts.append((r * math.cos(theta), r * math.sin(theta), z))
    for row in range(len(rings)-1):
        for index in range(sides):
            a = row*sides + index
            b = row*sides + (index+1)%sides
            faces.append((a, b, b+sides, a+sides))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range((len(rings)-1)*sides, len(rings)*sides)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = origin
    obj.data.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = len(p.vertices) == 4
    return obj

def ellipsoid(name, xyz, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    for f in obj.data.polygons:
        f.use_smooth=True
    return obj

def light(name, xyz, target, energy, size, color):
    bpy.ops.object.light_add(type='AREA', location=xyz)
    lamp = bpy.context.object
    lamp.name = name
    lamp.data.energy = energy
    lamp.data.shape = 'DISK'
    lamp.data.size = size
    lamp.data.color = color
    lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat('-Z','Y').to_euler()

def ribbon(name, coords, mat):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], [(i,i+1,i+3,i+2) for i in range(0,len(coords)-2,2)])
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth=True
    return obj

stone=material('Sea-glass paper',(.47,.64,.55),.82)
porcelain=material('Porcelain',(.77,.82,.72),.54)
clear=material('Clear pressed glass',(.91,.99,.95),.07,glass=1)
amber=material('Amber fragrance',(.94,.35,.045),.10,glass=.79)
jade=material('Bottle-green stopper',(.039,.20,.105),.20,glass=.50)
tin=material('Brushed nickel',(.64,.64,.51),.24,metal=.83)
pith=material('White citrus pith',(.91,.71,.34),.65)
rind=material('Orange zest',(.99,.235,.012),.48)
stalk=material('Lavender stems',(.12,.23,.105),.66)
bracts=[material('Lavender '+str(i),c,.77) for i,c in enumerate([(.28,.17,.43),(.43,.28,.60),(.53,.39,.69)])]
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
bpy.context.object.data.materials.append(stone)
lathe('Low porcelain stand',[(0,1.41,0),(.03,1.46,0),(.21,1.46,0),(.25,1.43,0)],porcelain,origin=(.10,.10,0))
base=(.12,.17,.25)
lathe('Ribbed perfume bottle',[(.01,.57,0),(.042,.68,0),(.125,.71,.025),(.27,.70,.046),(1.32,.70,.046),(1.43,.684,.045),(1.53,.61,.032),(1.59,.38,.014),(1.61,.25,0),(1.83,.25,0),(1.84,.18,0),(1.59,.18,0),(1.54,.34,0),(1.46,.59,0),(1.33,.66,0),(.22,.66,0),(.15,.55,0)],clear,192,24,base)
lathe('Perfume inside the bottle',[(.16,.53,0),(.20,.635,0),(.27,.66,0),(1.21,.659,0),(1.23,.652,0),(1.212,.62,0)],amber,120,origin=base)
lathe('Stopper collar',[(1.66,.263,0),(1.675,.279,0),(1.76,.279,0),(1.77,.255,0)],tin,origin=base)
lathe('Pressed oval stopper',[(1.78,.16,0),(1.88,.20,0),(1.92,.39,0),(1.97,.515,.014),(2.21,.515,.014),(2.26,.47,.015),(2.28,.39,0)],jade,144,24,base)
# A single continuous peel has an outer coloured skin, an inner pith and two fine edges.
outer=[]; inner=[]
for i in range(221):
    u=i/220
    t=-1.55+u*math.tau*1.40
    r=.40+.13*math.sin(u*math.pi)
    x=1.04+.80*u+r*math.cos(t)
    y=-1.25+.33*u+r*math.sin(t)
    z=.14+.76*math.sin(math.pi*u)**1.30+.10*math.sin(t)
    w=.012+.113*math.sin(math.pi*u)**.44
    for array,offset in [(outer,.014),(inner,-.014)]:
        for sign in [-1,1]:
            ext=offset+w*.42*sign
            array.append((x+ext*math.cos(t),y+ext*math.sin(t),max(.026,z+w*.92*sign)))
ribbon('Orange peel outside',outer,rind)
ribbon('Orange peel inside',inner,pith)
for side in (0,1):
    ribbon('Peel cut edge',[p for i in range(side,len(outer),2) for p in (inner[i],outer[i])],pith)
# Three distinct dried flower spikes rest alongside the bottle.
for sprig in range(3):
    a=Vector((-2.01+.07*sprig,-1.28+.045*sprig,.04))
    b=Vector((-1.32-.21*sprig,.50+.17*sprig,.31+.08*sprig))
    direction=b-a
    tube('Stem', [a,a.lerp(b,.45)+Vector((.08,0,.015)),b],.012,stalk)
    for level in range(8):
        center=a.lerp(b,.63+.05*level)
        for j in range(4):
            t=math.tau*j/4+level*1.4+sprig
            bud=ellipsoid('Lavender floret',center+Vector((.057*math.cos(t),.041*math.sin(t),.036*math.sin(t))),(.034,.082*(1-level*.043),.033),random.choice(bracts))
            bud.rotation_euler.z=t+.4
scene.world=bpy.data.worlds.new('Soft box studio')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.78,.83,.79,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.36
light('Large window',(-4,-4,7),(0,0,0),680,4.4,(1,.94,.85))
light('Bottle rim',(2.5,3.0,5),(0,0,1),580,3.1,(.87,1,.95))
light('Vertical reflection',(4,-2,3.5),(0,0,1),225,2.5,(1,1,1))
bpy.ops.object.camera_add(location=(3.1,-8.1,4.5))
camera=bpy.context.object
camera.rotation_euler=(Vector((.04,-.08,1.16))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=4.88
scene.camera=camera
scene.render.resolution_x=1100
scene.render.resolution_y=1000
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
