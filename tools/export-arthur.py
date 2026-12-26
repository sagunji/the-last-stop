"""Run in background Blender. Read game copies only, with no external dependencies."""
import bpy
import json, sys
import struct
from math import pi
from mathutils import Matrix
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'tools'))
from rig_mesh import save_mesh, xyz
conv = Matrix.Rotation(-pi/2, 4, 'X')
out = (root/'assets/arthur.bin').open('wb')
manifest = {}

def load(name):
    bpy.ops.wm.open_mainfile(filepath=str(root/'sources'/(name+'.blend')), load_ui=False, use_scripts=False)
    s = bpy.context.scene
    s.frame_set(1)
    return s

s = load('Arthur/Arthur - Rig')
rig = bpy.data.objects['Arthur • performance']
rig.data.pose_position = 'REST'
bones = [b for b in rig.data.bones if b.use_deform or b.name=='Hips']
names = [b.name for b in bones]
def parent(b):
    if b.name.startswith('Boot'): return 'Shin'+b.name[-2:]
    if b.name.startswith('Palm'): return 'Forearm'+b.name[-2:]
    return b.parent.name if b.parent.name in names else None
parents = {b.name:parent(b) for b in bones}
manifest['bones'] = [[b.name,parent(b),*[round(x,6) for x in xyz(b.head_local)]] for b in bones]
objects = [o for o in s.objects if o.type in ('MESH','CURVE') and (o.parent_bone or o.vertex_groups)]
for o in objects:
    if o.type=='CURVE':
        o.data.resolution_u = 4
        o.data.bevel_resolution = 1
    for md in o.modifiers:
        if md.type=='SUBSURF': md.levels = min(1,md.levels)
    if o.name.startswith(('Pocket watch','Pad •','Index','Middle','Ring','Little','Thumb','Raised rim','Gold button','Hinge','Toe seam')):
        dec = o.modifiers.new('Web','DECIMATE')
        dec.ratio = .36
bpy.context.view_layer.update()
manifest['body'] = save_mesh(out,objects,names)
manifest['hat'] = save_mesh(out,objects,names,True)

# Reuse the game's Pip meshes, which were exported in Hello frame one's coordinates.
s = load('Pip - Hello')
pip = next(o for o in s.objects if o.type=='ARMATURE')
base = {b.name:(conv @ pip.matrix_world @ b.matrix).inverted() for b in pip.pose.bones}
still = bpy.data.objects['Windward end'].data.shape_keys.key_blocks['Still air'].value
manifest['pip'] = list(base)

s = load('Arthur/Before the Storm')
arthur = bpy.data.objects['Arthur • performance']
pip = next(o for o in s.objects if o.type=='ARMATURE' and o!=arthur)
eye = next(o.data.shape_keys.key_blocks for o in s.objects if o.name.startswith('Eye.') and o.data.shape_keys)
wool = bpy.data.objects['Windward end'].data.shape_keys.key_blocks['Still air']
manifest.update(offset=out.tell(),frames=s.frame_end,fps=s.render.fps)
def write(values):
    out.write(struct.pack('<%dh'%len(values),*(round(x*16384) for x in values)))
def pose(m,q):
    write([*m.translation,q.x,q.y,q.z,q.w])

# Local FK channels for Arthur, absolute pivots for Pip. Sample Blender's IK solver
# and convert to the same unrotated joint axes used by the gameplay controller.
for frame in range(1,s.frame_end+1):
    s.frame_set(frame)
    transforms = {}
    for name in names:
        b = arthur.pose.bones[name]
        m = conv @ b.matrix @ b.bone.matrix_local.inverted() @ conv.inverted()
        m.translation = conv @ b.head
        transforms[name] = m
    for name,m in transforms.items():
        if parents[name]: m = transforms[parents[name]].inverted() @ m
        pose(m,m.to_quaternion())
    for name,inv in base.items():
        m = conv @ Matrix.Scale(.18,4) @ pip.pose.bones[name].matrix
        pose(m,(m @ inv).to_quaternion())
    write([arthur.pose.bones['Eye.R'].scale.y,*(eye[k].value for k in ('Blink','Wonder','Smile')),1-wool.value/still])
out.close()
(root/'assets/arthur.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
