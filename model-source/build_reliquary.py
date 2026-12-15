import bpy, math, random, pathlib
from mathutils import Vector
random.seed(19)
root=pathlib.Path(r'F:\Codex-Dual\项目\roxy-motion')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,color,metal=0,rough=.3,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
 if emission:n.inputs['Emission Color'].default_value=(*color,1);n.inputs['Emission Strength'].default_value=emission
 return m
obsidian=mat('Obsidian_Violet',(.028,.008,.065),.65,.2);facet=mat('Violet_Facet',(.08,.023,.13),.62,.23);gold=mat('Molten_Gold',(1,.34,.045),.65,.22,2);edge=mat('Champagne_Edge',(.75,.4,.16),.8,.2);crystal=mat('Star_Lavender',(.43,.24,.65),.4,.16);core=mat('Star_Heart',(1,.53,.1),.3,.18,3)
def mesh(name,verts,faces,material):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(material);return o
def curve(name,points,r,material):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=12;c.bevel_depth=r;c.bevel_resolution=2;sp=c.splines.new('POLY');sp.points.add(len(points)-1)
 for p,co in zip(sp.points,points):p.co=(*co,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(material);return o
# Blender Y is front/back; exported glTF Y becomes vertical.
N=230;S=12;verts=[];faces=[]
def sample(t,a):
 th=math.radians(48+276*t);env=math.sin(math.pi*t)**.48;radius=4.13+.11*math.sin(th*3)+.06*math.sin(th*7);width=.055+.48*env*(1+.22*math.sin(th+.4));jag=1+.045*math.sin(th*7+a*3)+.025*math.sin(th*13-a)
 return ((radius+math.cos(a)*width*jag)*math.cos(th),math.sin(a)*(.12+.32*env)*jag,(radius+math.cos(a)*width*jag)*math.sin(th))
for i in range(N+1):
 for k in range(S):verts.append(sample(i/N,k/S*math.tau))
for i in range(N):
 for k in range(S):
  a=i*S+k;b=i*S+(k+1)%S;c=(i+1)*S+(k+1)%S;d=(i+1)*S+k;faces.extend([(a,b,c),(a,c,d)])
faces.extend([tuple(range(S-1,-1,-1)),tuple(N*S+k for k in range(S))]);ring=mesh('Crescent_Ring',verts,faces,obsidian);ring.data.materials.append(facet)
for poly in ring.data.polygons:
 poly.material_index=1 if random.random()<.035 else 0
 poly.use_smooth=True
# Fine warm inlay on the front inner lip and fine fissures across front facets.
curve('Inner_Luminous_Lip',[sample(i/250,-math.pi*.92) for i in range(251)],.018,gold)
for i in range(31):
 t=random.uniform(.07,.94);pts=[]
 for k in range(7):
  a=-math.pi*.16-k/6*math.pi*.69;pts.append(sample(t+math.sin(k*1.8+i)*.005,a))
 curve('Fissure_%02d'%i,pts,.007+random.random()*.009,gold)
# Two tapered sculptural feet.
for x in [-2.15,2.15]:
 points=[(x-.25,-.1,-3.35),(x+.24,.1,-3.35),(x*.98,0,-5.0),(x-.08,-.3,-3.8)]
 mesh('Foot_Left' if x<0 else 'Foot_Right',points,[(0,1,2),(0,2,3),(1,3,2),(0,3,1)],obsidian)
# Pendant assembly with independent transform, retaining chain as a separate object.
empty=bpy.data.objects.new('Pendant_Root',None);bpy.context.collection.objects.link(empty);empty.location=(2.9,-.06,1.38)
for i in range(13):
 z=3.12-i*.095
 bpy.ops.mesh.primitive_torus_add(major_radius=.045,minor_radius=.009,major_segments=12,minor_segments=5,location=(2.9,0,z),rotation=(math.pi/2,0,0) if i%2==0 else (0,math.pi/2,0));o=bpy.context.object;o.name='Chain_Link_%02d'%i;o.data.materials.append(edge)
vs=[(0,-.22,0),(0,.16,0)]
for i in range(10):
 a=math.pi/2+i*math.pi/5;r=.58 if i%2==0 else .26;vs.append((math.cos(a)*r,0,math.sin(a)*r))
fs=[]
for i in range(10):fs.extend([(0,2+i,2+(i+1)%10),(1,2+(i+1)%10,2+i)])
o=mesh('Pendant_Star',vs,fs,crystal);o.parent=empty
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.105,location=(0,0,0));o=bpy.context.object;o.name='Pendant_Heart';o.parent=empty;o.location=(0,-.24,0);o.data.materials.append(core)
# Round portal boundary, independent from its realtime interior.
bpy.ops.mesh.primitive_torus_add(major_radius=3.27,minor_radius=.028,major_segments=160,minor_segments=8,rotation=(math.pi/2,0,0));o=bpy.context.object;o.name='Portal_Rim';o.data.materials.append(edge)
# Orb shell is supplied by the realtime scene to avoid baked-in transparency artifacts.
bpy.ops.wm.save_as_mainfile(filepath=str(root/'model-source/sunset-reliquary-v1.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets/sunset-reliquary-v1.glb'),export_format='GLB',export_yup=True,export_apply=True)
print('MODEL_COMPLETE',len(bpy.data.objects),'objects')
