"""Starfall / V1. In Blender front is -Y; design coordinates are x, height, depth."""
import bpy, bmesh, pathlib, random, math
from math import pi,sin,cos,tau
from mathutils import Vector
D=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(726)
def mat(name,c,metal= .05,r=.16,light=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*c,1)),('Roughness',r),('Metallic',metal),('Coat Weight',.5),('Emission Color',(*c,1)),('Emission Strength',light)]:n.inputs[k].default_value=v
 return m
violet=mat('Amethyst',(.105,.036,.31),.43,.15,.24)
gold=mat('Champagne',(1,.46,.09),.84,.19,.18)
flame=mat('SunThread',(1,.242,.026),.38,.17,1.7)
pink=mat('RoseCut',(.76,.19,.38),.45)
orb=mat('Horizon',(.8,.25,.105),.26,.12,.2)
def xyz(p):return (p[0],-p[2],p[1])
def anchor(name,x,y,z):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=xyz((x,y,z));o.empty_display_size=.1;return o
def mesh(name,V,F,m,parent=None,smooth=False):
 me=bpy.data.meshes.new(name);me.from_pydata([xyz(p) for p in V],[],F)
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free();me.update()
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.parent=parent;me.materials.append(m)
 for p in me.polygons:p.use_smooth=smooth
 return o
def line(name,pts,r,m,loop=False,parent=None):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;c.use_fill_caps=True
 sp=c.splines.new('POLY');sp.points.add(len(pts)-1)
 for q,p in zip(sp.points,pts):q.co=(*xyz(p),1)
 sp.use_cyclic_u=loop
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);c.materials.append(m);o.parent=parent
 return o
# Paired rails traced in the frontal concept plane, from crown to lower horn.
rails=[(3.42,3.23,3.40,3.20),(2.62,3.11,2.34,2.26),(1.3,3.24,1.37,2.61),
 (0,3.3,.15,2.51),(-1.15,2.98,-.94,2.12),(-2.23,2.32,-1.69,1.47),
 (-3,1.25,-2.05,.69),(-3.39,.11,-2.12,-.12),(-3.19,-.92,-1.91,-.92),
 (-2.57,-1.68,-1.43,-1.55),(-1.48,-2.23,-.78,-1.96),(-.13,-2.42,.15,-2.08),
 (1.06,-2.3,1.23,-1.87),(2.13,-1.94,2.12,-1.44),(2.84,-1.41,2.76,-.91),(3.35,-.56,3.32,-.56)]
R=[Vector(a) for a in rails]
def railsAt(t):
 t=max(0,min(t,len(R)-1));i=min(len(R)-2,int(t));u=t-i
 a,b,c,d=R[max(0,i-1)],R[i],R[i+1],R[min(i+2,len(R)-1)]
 return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
def section(t,a):
 x,y,X,Y=railsAt(t);f=.5+.5*cos(a)
 thick=.012+min(1,t*1.6,(15-t)*1.6)*(.187+.49*math.hypot(X-x,Y-y))
 return (x*f+X*(1-f),y*f+Y*(1-f),sin(a)*thick*(1+.06*sin(t*2.3+a*3)))
def shell(name,rows,m,parent=None,smooth=False):
 n=len(rows[0]);v=sum(rows,[]);f=[]
 for i in range(len(rows)-1):
  for j in range(n):
   a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n))
 f.extend([tuple(range(n)),tuple(range(len(v)-n,len(v)))])
 return mesh(name,v,f,m,parent,smooth)
N=180;K=20
body=shell('Luna',[[section(i*15/N,j*tau/K) for j in range(K)] for i in range(N+1)],violet,smooth=True)
for i in range(2):
 line('Lip'+str(i),[section(.11+i*.03+14.76*k/320,pi+(.16 if i else -.16)) for k in range(321)],.012,gold)
# Gold fluted points taper continuously down to the waterline.
for side,x in enumerate([-1.19,1.51]):
 rings=[]
 for y,w in [(0,.39),(.15,.34),(.24,.275),(.34,.179),(.47,.109),(.66,.052),(.845,.005)]:
  rings.append([(x+cos(j*tau/16)*w,(-2.17 if not side else -1.98)-y*(1 if not side else 1.22),sin(j*tau/16)*w*.75) for j in range(16)])
 shell('Finial'+str(side),rings,gold)
# A closed chain, with alternating planes and a bail at the crown.
pin=anchor('Pivot',3.385,3.187,0)
for j in range(16):
 a=.35 if j%2==0 else 1.4
 line('Link%02d'%j,[(.043*cos(t)*cos(a),-.112*j+.08*sin(t),.043*cos(t)*sin(a)) for t in [i*tau/28 for i in range(28)]],.011,gold,True,pin)
star=anchor('StarAnchor',0,-2.18,0);star.parent=pin
rings=[]
for z,s in [(-.157,.12),(-.085,.76),(-.016,1),(.016,1),(.094,.72),(.173,.105)]:
 rings.append([(s*r*cos(a),s*r*sin(a),z) for a,r in [(pi/2+j*pi/5,.526 if j%2==0 else .254) for j in range(10)]])
shell('Star',rings,pink,star)
line('StarBezel',rings[3],.009,gold,True,star)
def ball(name,r,m,par,loc,segments):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=segments//2,radius=r)
 o=bpy.context.object;o.name=name;o.parent=par;o.location=xyz(loc);o.data.materials.append(m)
 for q in o.data.polygons:q.use_smooth=True
ball('Heart',.075,flame,star,(0,0,.159),32)
hub=anchor('PortalCenter',0,0,0);hub['radius']=2.0
ball('Orb',2,orb,hub,(0,0,0),128)
for j,(tilt,depth,r) in enumerate([(.238,-.422,5.55),(.148,-.536,4.96)]):
 pts=[]
 for i in range(512):
  t=i*tau/512;x=r*cos(t);y=r*sin(t)*sin(depth)
  pts.append((x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt)+.07,r*sin(t)*cos(depth)))
 line('Orbit'+str(j),pts,.011,flame,True)
anchor('WaterDatum',0,-3.13,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Luna.blend'))
bpy.ops.export_scene.gltf(filepath=str(D/'Luna.glb'),export_format='GLB',export_yup=True,export_apply=True,export_extras=True)

