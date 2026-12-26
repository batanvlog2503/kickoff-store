# Bước 1: may áo. Tạo hai mảnh vải, mặc lên người mẫu rồi cho vải rơi tự nhiên.
# Kết quả là shirt.blend, mọi mẫu áo dùng chung. Chạy: .venv/Scripts/python sew.py
import math
import sys

import bpy  # phải đứng trước bmesh và mathutils
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

import shape

STEP = float(sys.argv[1]) if len(sys.argv) > 1 else 0.009  # cỡ mắt lưới vải, mét
FRAMES = 110


def outline(depth):
    """Viền kín của một mảnh, kèm danh sách điểm nằm trên đường may."""
    points, sewn = [], []
    for side in (1, -1):
        edges = shape.right_edges(depth)
        lines = [(shape.resample(np.array(p), STEP), s) for p, s in edges]
        if side == -1:
            lines = [(line[::-1] * [-1, 1], s) for line, s in reversed(lines)]
        for line, is_sewn in lines:
            for i, p in enumerate(line):
                if points and np.linalg.norm(points[-1] - p) < 1e-6:
                    sewn[-1] = sewn[-1] or is_sewn
                    continue
                points.append(p)
                sewn.append(is_sewn)
    if np.linalg.norm(points[0] - points[-1]) < 1e-6:
        points.pop()
        sewn.pop()
    return np.array(points), sewn


def make_panel(depth):
    """Chia mảnh vải thành lưới tam giác đều."""
    border, sewn = outline(depth)
    grid = []
    for row, z in enumerate(np.arange(-0.03, 0.76, STEP * 0.866)):
        for x in np.arange(-0.45, 0.45, STEP):
            grid.append((x + (row % 2) * STEP / 2, z))
    grid = np.array(grid)
    grid = grid[shape.distance(grid, np.vstack([border, border[:1]])) > STEP * 0.55]
    n = len(border)
    points = [Vector(p) for p in np.vstack([border, grid])]
    edges = [(i, (i + 1) % n) for i in range(n)]
    verts, _, faces, origin, _, _ = delaunay_2d_cdt(points, edges, [], 1, 1e-6)
    is_sewn = [any(o < n and sewn[o] for o in src) for src in origin]
    return np.array(verts), faces, is_sewn, border


def loft(rings):
    """Nối các vòng elip chồng lên nhau thành khối người."""
    bm = bmesh.new()
    rows = []
    for z, rx, ry, cy in rings:
        rows.append([
            bm.verts.new((rx * math.copysign(abs(math.cos(a)) ** 0.85, math.cos(a)),
                          cy + ry * math.copysign(abs(math.sin(a)) ** 0.85, math.sin(a)), z))
            for a in (2 * math.pi * i / 48 for i in range(48))
        ])
    for low, high in zip(rows[:-1], rows[1:]):
        for i in range(48):
            bm.faces.new((low[i], low[(i + 1) % 48], high[(i + 1) % 48], high[i]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    mesh = bpy.data.meshes.new('body')
    bm.to_mesh(mesh)
    bm.free()
    body = bpy.data.objects.new('body', mesh)
    bpy.context.collection.objects.link(body)
    return body


def make_body():
    # Mỗi dòng: độ cao, nửa bề ngang, nửa bề dày, lệch trước sau
    body = loft([
        (-0.10, 0.165, 0.110, 0.0), (0.05, 0.172, 0.112, 0.0), (0.18, 0.163, 0.104, 0.0),
        (0.30, 0.172, 0.110, 0.0), (0.42, 0.186, 0.120, 0.0), (0.52, 0.190, 0.118, 0.004),
        (0.60, 0.196, 0.100, 0.008), (0.655, 0.186, 0.080, 0.008), (0.690, 0.140, 0.064, 0.008),
        (0.715, 0.084, 0.056, 0.008), (0.735, 0.058, 0.050, 0.008), (0.80, 0.054, 0.048, 0.008),
    ])
    parts = [body]
    for side in (1, -1):
        start, end = Vector((0.178 * side, 0.008, 0.622)), Vector((0.42 * side, 0.0, 0.352))
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.060, radius2=0.048,
                                        depth=(end - start).length, location=(start + end) / 2)
        arm = bpy.context.object
        arm.rotation_euler = (end - start).to_track_quat('Z', 'Y').to_euler()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.064, location=start)
        parts += [arm, bpy.context.object]
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    # Hòa các khối thành một người liền mạch
    remesh = body.modifiers.new('r', 'REMESH')
    remesh.mode, remesh.voxel_size = 'VOXEL', 0.008
    smooth = body.modifiers.new('s', 'SMOOTH')
    smooth.factor, smooth.iterations = 0.6, 14
    for name in ('r', 's'):
        bpy.ops.object.modifier_apply(modifier=name)
    return body


def make_shirt():
    """Ghép mảnh trước và sau. Điểm trên đường may thì hai mảnh dùng chung."""
    coords, rest, faces, uvs, groups = [], [], [], [], []
    seam, pins, lines = {}, [], set()
    for side, depth in ((-1, shape.FRONT_NECK_DEPTH), (1, shape.BACK_NECK_DEPTH)):
        verts, tris, sewn, border = make_panel(depth)
        closed = [np.array(p) for p, s in shape.right_edges(depth) if s]
        gap = np.minimum.reduce([
            shape.distance(verts, line * flip) for line in closed for flip in ([1, 1], [-1, 1])
        ])
        # Các điểm giữ cố định để áo không trượt: viền cổ và nửa trong của vai
        neck = shape.neck_line(depth)
        on_neck = shape.distance(np.abs(verts) * [1, 1], neck) < 1e-3
        shoulder = shape.curve(shape.NECK, (0.155, 0.722), shape.SHOULDER)[:26]
        on_shoulder = shape.distance(np.abs(verts), shoulder) < 1e-3
        used = {i for tri in tris for i in tri}
        index = []
        for i, (x, z) in enumerate(verts):
            if i not in used:
                index.append(None)  # điểm lưới nằm ngoài mảnh vải
                continue
            key = (round(x, 4), round(z, 4))
            if sewn[i] and key in seam:
                index.append(seam[key])
                continue
            # Phồng ra hai phía để lúc đầu vải nằm ngoài người mẫu
            bulge = 0.165 * math.sqrt(1 - (1 - min(gap[i] / 0.16, 1)) ** 2)
            if on_neck[i]:
                # Cổ áo ôm theo một vòng elip quanh cổ người
                around = math.sqrt(max(0, 1 - (x / shape.NECK[0]) ** 2))
                coords.append((x * 0.94, side * 0.066 * around + 0.008, z))
            elif on_shoulder[i]:
                coords.append((x, 0.008, z))
            else:
                coords.append((x * 1.03, side * bulge + 0.008, z + 0.006))
            if on_neck[i] or on_shoulder[i]:
                pins.append(len(coords) - 1)
            rest.append((x, side * 0.0005, z))
            if sewn[i]:
                seam[key] = len(coords) - 1
            index.append(len(coords) - 1)
        # Các đoạn nằm trên viền mảnh vải: đường may và mép áo
        n = len(border)
        loop = [int(np.argmin(np.linalg.norm(verts - p, axis=1))) for p in border]
        for i in range(n):
            pair = (index[loop[i]], index[loop[(i + 1) % n]])
            if None not in pair and pair[0] != pair[1]:
                lines.add(tuple(sorted(pair)))
        for tri in tris:
            a, b, c = tri
            order = (a, b, c) if side == -1 else (a, c, b)
            faces.append([index[i] for i in order])
            uvs.append([tuple(verts[i]) for i in order])
            groups.append(0 if side == -1 else 1)

    mesh = bpy.data.meshes.new('shirt')
    mesh.from_pydata(coords, [], faces)
    shirt = bpy.data.objects.new('shirt', mesh)
    bpy.context.collection.objects.link(shirt)
    for name in ('front', 'back'):
        mesh.materials.append(bpy.data.materials.new(name))
    layer = mesh.uv_layers.new(name='uv')
    for poly, uv, group in zip(mesh.polygons, uvs, groups):
        poly.material_index = group
        poly.use_smooth = True
        for loop, (x, z) in zip(poly.loop_indices, uv):
            layer.data[loop].uv = ((x - shape.X0) / shape.SPAN, (z - shape.Z0) / shape.SPAN)

    # Kích thước thật của vải là rập phẳng, không phải hình phồng lúc đầu
    shirt.shape_key_add(name='start')
    key = shirt.shape_key_add(name='rest')
    for point, co in zip(key.data, rest):
        point.co = co
    key.value = 0
    shirt.vertex_groups.new(name='pin').add(pins, 1.0, 'REPLACE')
    return shirt, key, lines


def simulate(shirt, key, body):
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, FRAMES
    hit = body.modifiers.new('hit', 'COLLISION')
    body.collision.thickness_outer = 0.004
    body.collision.cloth_friction = 12
    cloth = shirt.modifiers.new('cloth', 'CLOTH')
    s = cloth.settings
    s.quality, s.mass, s.air_damping = 8, 0.16, 2.0
    s.tension_stiffness = s.compression_stiffness = 22
    s.shear_stiffness = 9
    s.bending_stiffness = 0.12
    s.tension_damping = s.compression_damping = s.shear_damping = 8
    s.rest_shape_key = key
    s.vertex_group_mass = 'pin'
    c = cloth.collision_settings
    c.collision_quality, c.distance_min = 4, 0.003
    c.use_self_collision, c.self_distance_min = True, 0.003
    cloth.point_cache.frame_end = FRAMES
    for frame in range(1, FRAMES + 1):
        scene.frame_set(frame)
        if frame % 15 == 0:
            print('khung', frame, flush=True)


def average(co, a, b, fixed, times):
    """Kéo mỗi điểm về trung bình của các điểm nối với nó, trừ những điểm giữ yên."""
    count = np.zeros(len(co))
    np.add.at(count, a, 1)
    np.add.at(count, b, 1)
    move = ~fixed & (count > 0)
    for _ in range(times):
        total = np.zeros_like(co)
        np.add.at(total, a, co[b])
        np.add.at(total, b, co[a])
        co[move] += 0.5 * (total[move] / count[move][:, None] - co[move])
    return co


def tidy(mesh, lines):
    """Mô phỏng để lại gợn răng cưa ở đường may và mép áo, làm mượt riêng chỗ đó."""
    co = np.array([v.co for v in mesh.vertices])
    a, b = np.array(sorted(lines)).T
    degree = np.zeros(len(co), dtype=int)
    np.add.at(degree, a, 1)
    np.add.at(degree, b, 1)
    # Bước 1: làm mượt dọc theo đường may. Chỗ ba đường gặp nhau (góc cổ, góc tay) giữ yên
    co = average(co, a, b, degree != 2, 40)
    # Bước 2: vải sát đường may dịch theo
    ea, eb = np.array([e.vertices for e in mesh.edges]).T
    near = degree > 0
    for _ in range(4):
        spread = near.copy()
        np.logical_or.at(spread, ea, near[eb])
        np.logical_or.at(spread, eb, near[ea])
        near = spread
    co = average(co, ea, eb, ~near | (degree > 0), 30)
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()


def freeze(shirt, lines):
    """Giữ lại hình dáng cuối cùng, bỏ phần mô phỏng."""
    graph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(shirt.evaluated_get(graph))
    shirt.modifiers.clear()
    shirt.shape_key_clear()
    tidy(mesh, lines)
    shirt.data = mesh
    # Làm mịn nhẹ mặt vải
    smooth = shirt.modifiers.new('smooth', 'SMOOTH')
    smooth.factor, smooth.iterations = 0.5, 4
    # Mép may kín là nơi hai mảnh dùng chung, tức cạnh có đủ hai mặt vải
    count = {}
    for poly in mesh.polygons:
        for pair in poly.edge_keys:
            count[pair] = count.get(pair, 0) + 1
    # Đường may và mép áo đã mượt rồi, làm mịn thêm lần nữa thì lại gợn
    seam = shirt.vertex_groups.new(name='seam')
    seam.add(sorted({i for line in lines for i in line}), 1.0, 'REPLACE')
    smooth.vertex_group, smooth.invert_vertex_group = 'seam', True
    # Chia lưới mịn hơn. crease = 1: nếp gấp đi đúng theo đường may, không bị gợn
    sewn = {line for line in lines if count[line] == 2}
    crease = mesh.attributes.new('crease_edge', 'FLOAT', 'EDGE')
    crease.data.foreach_set('value', [float(edge.key in sewn) for edge in mesh.edges])
    detail = shirt.modifiers.new('detail', 'SUBSURF')
    # Tính sẵn luôn, để lúc chụp không phải làm lại cho từng ảnh
    detail.levels = 2
    graph = bpy.context.evaluated_depsgraph_get()
    shirt.data = bpy.data.meshes.new_from_object(shirt.evaluated_get(graph))
    shirt.modifiers.clear()


bpy.ops.wm.read_factory_settings(use_empty=True)
body = make_body()
shirt, key, lines = make_shirt()
print('số điểm', len(shirt.data.vertices), flush=True)
simulate(shirt, key, body)
freeze(shirt, lines)
bpy.data.objects.remove(body)
co = np.array([v.co for v in shirt.data.vertices])
print('kích thước', co.min(0), co.max(0))
bpy.ops.wm.save_as_mainfile(filepath='shirt.blend')
