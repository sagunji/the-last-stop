"""Blender background export. Only reads local copies in sources/."""
import bpy, os, json, struct
from collections import defaultdict
from mathutils import Matrix, Vector
from math import pi
root=os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
os.chdir(root)
def load(name,frame):
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath('sources/'+name+'.blend'),load_ui=False,use_scripts=False)
    bpy.context.scene.frame_set(frame)
def pack(data):
    return [round(x,6) for x in data]
def xyz(v):
    return Vector((v.x,v.z,-v.y))
out=open('assets/art.bin','wb')
manifest={'groups':[], 'morphs':{}}
def emit(groups):
    dg=bpy.context.evaluated_depsgraph_get()
    for (group,mat),obs in groups.items():
        verts={}; idx=[]; remap=[]
        for o in obs:
            obj=o.evaluated_get(dg)
            mesh=obj.to_mesh()
            if not mesh:continue
            mesh.calc_loop_triangles()
            m=obj.matrix_world
            n=m.to_3x3().inverted_safe().transposed()
            pos=[tuple(round(x,5) for x in xyz(m@v.co)) for v in mesh.vertices]
            normals=[tuple(int(round(x*127)) for x in xyz((n@v.vector).normalized())) for v in mesh.corner_normals]
            mirror=m.to_3x3().determinant()<0
            for tri in mesh.loop_triangles:
                if group=='engine' and mesh.materials[tri.material_index].name!=mat:continue
                for k in ([2,1,0] if mirror else [0,1,2]):
                    key=pos[tri.vertices[k]]+normals[tri.loops[k]]
                    if group in ('eyes','tail') and key not in verts:remap.append((o.name,tri.vertices[k]))
                    idx.append(verts.setdefault(key,len(verts)))
            obj.to_mesh_clear()
        if not idx:continue
        manifest['groups'].append([group,mat,len(verts),len(idx),out.tell()])
        for v in verts: out.write(struct.pack('<3f3bx',*v))
        out.write(struct.pack('<%dI'%len(idx),*idx))
        if remap:
            # Sample the supplied Blender shapes with the original vertex correspondence.
            targets=['Blink','Wonder','Smile'] if group=='eyes' else ['Still air']
            manifest['morphs'][group]=[]
            keys={o.name:o.data.shape_keys for o in obs if o.data.shape_keys}
            for key in keys.values():
                key.animation_data_clear()
            for shape in targets:
                positions={}
                for key in keys.values():
                    for block in list(key.key_blocks)[1:]:
                        block.value=0 if group=='tail' else float(block.name==shape)
                bpy.context.view_layer.update()
                for o in obs:
                    obj=o.evaluated_get(dg)
                    m=obj.to_mesh()
                    positions[o.name]=[xyz(obj.matrix_world @ v.co) for v in m.vertices]
                    obj.to_mesh_clear()
                manifest['morphs'][group].append(out.tell())
                for name,k in remap:out.write(struct.pack('<3f',*positions[name][k]))
        print(group,mat,len(verts),len(idx)//3)
def simplify(o):
    if o.type=='CURVE':
        o.data.resolution_u=min(4,o.data.resolution_u)
        o.data.bevel_resolution=min(1,o.data.bevel_resolution)
    for m in o.modifiers:
        if m.type=='SUBSURF':m.levels=min(1,m.levels)
        if m.type=='BEVEL':m.segments=min(3,m.segments)
load('Pip - Hello',1)
s=bpy.context.scene
rig=next(o for o in s.objects if o.type=='ARMATURE')
groups=defaultdict(list)
for o in s.objects:
    if not o.parent_bone or o.type not in {'MESH','CURVE'}:continue
    name=o.parent_bone
    if o.name.startswith('Eye'): name='eyes'
    if 'Windward end' in o.name or 'Fringe' in o.name:name='tail'
    if 'Knit' in o.name:continue
    simplify(o)
    mat=o.active_material.name
    groups[name, 'red' if 'wool' in mat else mat[:2]].append(o)
emit(groups)
# Preserve each rigid part's transform relative to its first pose, in Y-up coordinates.
conv=Matrix.Rotation(-pi/2,4,'X')
def poses():return {b.name:conv@rig.matrix_world@b.matrix for b in rig.pose.bones}
base=poses()
motion={k:[] for k in base}
for frame in range(1,169):
    s.frame_set(frame)
    for k,m in poses().items():
        d=m@base[k].inverted()
        q=d.to_quaternion()
        motion[k].append(pack(m.translation)+pack([q.x,q.y,q.z,q.w]))
manifest['motion']=motion
load('Larch Station',30)
groups=defaultdict(list)
for c in bpy.data.collections:
    if c.name.startswith('02    /'):
        for o in c.objects:
            if o.type=='MESH':
                for mat in o.data.materials:
                    groups['engine',mat.name].append(o)
        continue
    if not c.name.startswith(('01    /','03    /','04    /')): continue
    for o in c.objects:
        if o.type not in {'MESH','CURVE'} or o.hide_render:continue
        if c.name.startswith('01'):
            if o.name.startswith(('Bench slat','Back slat','Seat leg')): key='bench'
            elif o.name.startswith(('Booking office','Sash','Lamp light','Sill','Door')):key='office'
            # Rail.002–005 are vertical wooden window bars, not the steel tracks.
            # Classify by orientation so the bars always move with the office.
            elif o.name.startswith('Rail') and o.dimensions.z > o.dimensions.x:
                key='office'
            elif o.name.startswith(('Rail','Foot','Ballast','Sleepers')):key='track'
            elif o.name.startswith(('Standard','Lamp foot','Arm')):key='post'
            elif o.parent and o.parent.name=='Station lantern.004':key='lantern'
            else:continue
        else:
            if o.name.startswith('Glass'):continue
            key='coach'
        if key=='bench' and abs(o.matrix_world.translation.x-2.56)>1: continue
        if key=='post' and '.' in o.name: continue
        simplify(o)
        mat=o.active_material.name if o.active_material else 'Blue iron'
        groups[key,mat.split(' 0')[0]].append(o)
groups['maple','copper leaf'].append(bpy.data.objects['Maple.001'])
emit(groups)
out.close()
json.dump(manifest,open('assets/scene.json','w'),separators=(',',':'))
