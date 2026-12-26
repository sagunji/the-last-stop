"""Export Theo's window performance and Pip's answer from the game copies."""
import bpy, json, os, struct
from math import pi
from mathutils import Matrix, Vector

os.chdir(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
convert = Matrix.Rotation(-pi/2, 4, 'X')
data = {}

def load(name, frame):
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath('sources/'+name+'.blend'), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.frame_set(frame)
    return scene

def pose(v, m):
    q = m.to_quaternion()
    return [round(x, 6) for x in [*v, q.x, q.y, q.z, q.w]]

def joints(scene):
    rig = next(o for o in scene.objects if o.type == 'ARMATURE')
    return rig, {b.name: convert @ rig.matrix_world @ b.matrix for b in rig.pose.bones}

_, base = joints(load('Pip - Hello', 1))
scene = load('Both Hands', 1)
data['answer'] = []
for i in range(1, 133):
    scene.frame_set(i)
    rig, bones = joints(scene)
    data['answer'].append({name: pose(m.translation, m @ base[name].inverted()) for name, m in bones.items()
                           if name not in ('PIP • Root', 'Head • tilt')})
    data['answer'][-1]['eyes'] = [round(rig[k], 4) for k in ('Blink','Wonder','Smile')]

scene = load('The Window', 144)
head = bpy.data.objects['Listening tilt']
hand = next(o for o in scene.objects if o.name.startswith('Wrist') and 'taps' in o.name)
car = hand.parent
scale = .238
origin = Vector((head.matrix_world.translation.x, 0, 0))
origin.y = car.matrix_world.translation.y
origin.z = car.matrix_world.translation.z
offset = origin - car.matrix_world.translation
# Split the film's rigid window pose into shoulder, elbow and wrist joints.
# Pivots are in the same coat-local game coordinates as the exported vertices.
data['armPivots'] = {'upper': [-.184, .248, .042], 'sleeve': [-.35, .166, .20], 'hand': [-.358, .35, .251]}
parts = {'head': [], 'hand': [], 'coat': [], 'upper': [], 'sleeve': []}
for c in bpy.data.collections:
    if not ('The red mitten' in c.name or 'A face at' in c.name or 'Chestnut curls' in c.name or 'Duffle coat' in c.name): continue
    for o in c.objects:
        if o.hide_render or o.type not in ('CURVE','MESH') or o.name.startswith(('Strands','Herringbone')): continue
        # The static shoulder pad duplicates the top of the moving sleeve.
        if o.name == 'Shoulder': continue
        if o.type == 'CURVE':
            o.data.resolution_u = min(o.data.resolution_u, 4)
            o.data.bevel_resolution = 1
        else:
            for m in o.modifiers:
                if m.type == 'SUBSURF': m.levels = 0
            if len(o.data.polygons) > 110:
                m = o.modifiers.new('Game mesh', 'DECIMATE')
                m.ratio = min(.65, max(.04, (1600 if 'Cheeks' in o.name or o.name in ('Raised arm', 'Padded sleeve') else 210) / len(o.data.polygons)))
        if 'mitten' in c.name:
            part = 'sleeve' if o.name.startswith(('Padded sleeve', 'Inside cuff', 'Turned cuff')) else 'hand'
        elif 'Duffle' in c.name:
            part = 'upper' if o.name == 'Raised arm' else 'coat'
        else:
            part = 'head'
        parts[part].append(o)
dg = bpy.context.evaluated_depsgraph_get()
with open('assets/finale.bin','wb') as out:
    for name, items in parts.items():
        pivot = head if name == 'head' else None
        ref = pivot.matrix_world.copy() if pivot else Matrix.Translation(origin)
        verts, indices = {}, []
        for obj in items:
            o = obj.evaluated_get(dg)
            mesh = o.to_mesh()
            mesh.calc_loop_triangles()
            matrix = convert @ o.matrix_world
            matrix.translation -= convert @ ref.translation
            normal = matrix.to_3x3().inverted_safe().transposed()
            rgb = [round(min(1, x)**(1/2.2)*255) for x in obj.active_material.diffuse_color[:3]]
            for tri in mesh.loop_triangles:
                for i, j in zip(tri.vertices, tri.loops):
                    p = [round(x*scale*16384) for x in matrix @ mesh.vertices[i].co]
                    n = [round(x*127) for x in (normal @ mesh.corner_normals[j].vector).normalized()]
                    key = struct.pack('<3h3b3B4x', *p, *n, *rgb)
                    indices.append(verts.setdefault(key, len(verts)))
            o.to_mesh_clear()
        data[name] = [out.tell(),len(verts),len(indices)]
        print(name,data[name])
        out.write(b''.join(verts))
        out.write(struct.pack('<%dH'%len(indices),*indices))
        if pivot:
            frames = []
            for f in range(90,145):
                scene.frame_set(f)
                w = pivot.matrix_world
                shift = w.translation - car.matrix_world.translation
                frames.append(pose((convert @ (shift - offset))*scale, convert @ w @ ref.inverted() @ convert.inverted()))
            data[name+'Motion'] = frames
with open('assets/finale.json','w') as out:
    json.dump(data, out, separators=(',',':'))
