"""Shared Blender mesh packing for the character rigs."""
import bpy
import struct

def xyz(v):
    return (v.x, v.z, -v.y)

def save_mesh(out, objects, names, hat=False, groups=None, material=None):
    dg = bpy.context.evaluated_depsgraph_get()
    verts, indices = {}, []
    for o in objects:
        if (o.parent_bone == 'Cap') != hat:
            continue
        if groups is not None:
            layer = material(o)
            if not groups or groups[-1][1] != layer: groups.append([len(indices),layer])
        ob = o.evaluated_get(dg)
        m = ob.to_mesh()
        m.calc_loop_triangles()
        matrix = ob.matrix_world.copy()
        if hat:
            matrix.translation.z -= 1.255
        normal = matrix.to_3x3().inverted().transposed()
        colors = m.color_attributes.get('Rouge')
        base = o.active_material.diffuse_color
        points = []
        for v in m.vertices:
            color = colors.data[v.index].color if colors else base
            rgb = tuple(round(min(1, max(0,x))**(1/2.2)*255) for x in color[:3])
            pos = tuple(round(x*16384) for x in xyz(matrix @ v.co))
            if o.parent_bone:
                skin = (names.index(o.parent_bone), 0, 255)
            else:
                skin = (names.index(o.vertex_groups[0].name), names.index(o.vertex_groups[1].name),
                        round(sum(g.weight for g in v.groups if g.group == 0)*255))
            points.append((pos, rgb, skin))
        for tri in m.loop_triangles:
            for vi, li in zip(tri.vertices, tri.loops):
                p, rgb, skin = points[vi]
                n = tuple(round(x*127) for x in xyz((normal @ m.corner_normals[li].vector).normalized()))
                key = struct.pack('<3h3b6Bx', *p, *n, *rgb, *skin)
                indices.append(verts.setdefault(key,len(verts)))
        ob.to_mesh_clear()
    header = [out.tell(),len(verts),len(indices)]
    print('Mesh offset, vertices, indices',header)
    out.write(b''.join(verts))
    out.write(struct.pack('<%dH'%len(indices),*indices))
    return header
