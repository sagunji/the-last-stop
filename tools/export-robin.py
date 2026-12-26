"""Bake the game copy of Robin's flight cycle with Blender in background mode."""
from pathlib import Path
import bpy, json, struct, sys
from math import pi
from mathutils import Matrix
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'tools'))
from rig_mesh import save_mesh, xyz

bpy.ops.wm.open_mainfile(filepath=str(root/'sources/Robin/Robin - Flight.blend'),load_ui=False,use_scripts=False)
scene = bpy.context.scene
rig = bpy.data.objects['Robin • Flight']
rig.data.pose_position = 'REST'
bones = list(rig.data.bones)
objects = [o for o in scene.objects if o.parent == rig and o.parent_bone]
for o in objects:
    if o.type == 'CURVE':
        o.data.resolution_u = 4
        o.data.bevel_resolution = 1
def layer(o):
    name = o.active_material.name
    if name in ('Filament','Catchlight'): return 2
    if name in ('Railway brass','Sunlit edges','Spun copper'): return 1
    return 0
groups = []
data = dict(bones=[[b.name,b.parent.name if b.parent else None,*[round(x,6) for x in xyz(b.head_local)]] for b in bones],
            groups=groups, fps=scene.render.fps, cycle=8)
bpy.context.view_layer.update()
conv = Matrix.Rotation(-pi/2,4,'X')
with (root/'assets/robin.bin').open('wb') as out:
    data['body'] = save_mesh(out,sorted(objects,key=layer),[b.name for b in bones],groups=groups,material=layer)
    data['offset'] = out.tell()
    rig.data.pose_position = 'POSE'
    # The root follows game paths. Store the folded pose and eight distinct
    # samples of the loop, with no duplicated endpoint at the seam.
    for f in [1,*range(40,48)]:
        scene.frame_set(f)
        for bone in bones:
            rot = bone.matrix_local.to_quaternion()
            local = rig.pose.bones[bone.name].rotation_quaternion
            q = conv.to_quaternion() @ rot @ local @ rot.inverted() @ conv.to_quaternion().inverted()
            out.write(struct.pack('<4h',*(round(x*32767) for x in (q.x,q.y,q.z,q.w))))
(root/'assets/robin.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
