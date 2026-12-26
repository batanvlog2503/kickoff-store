# Bước 3: mặc họa tiết lên áo rồi chụp sáu góc.
# Chạy: .venv/Scripts/python render.py            chụp hết những ảnh chưa có
#       .venv/Scripts/python render.py arsenal,chelsea   chỉ chụp áo có các chữ này trong tên
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

import fabric

OUT = os.environ.get('OUT', 'out')
PIXELS = int(os.environ.get('PIXELS', 1000))
SAMPLES = int(os.environ.get('SAMPLES', 128))
MINUTES = float(os.environ.get('MINUTES', 999))  # chụp tối đa bao lâu rồi nghỉ, chạy lại thì chụp tiếp

# Sáu ảnh của một áo. Mỗi dòng: tên, xoay áo bao nhiêu độ, máy quay nhìn vào đâu (x, z),
# khung hình rộng bao nhiêu mét
VIEWS = [
    ('front', 0, (0, 0.355), 0.98),
    ('back', 180, (0, 0.355), 0.98),
    ('angle', 38, (0, 0.355), 0.98),
    ('angle-back', 142, (0, 0.355), 0.98),
    ('collar', -14, (0.05, 0.615), 0.44),
    ('sleeve', 24, (-0.25, 0.53), 0.40),
]


def setup_gpu(scene):
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = 'GPU'
            print('Chụp bằng card', kind)
            return
    print('Không thấy card NVIDIA, chụp bằng CPU')


def add_light(location, size, power, target=(0, 0, 0.38)):
    data = bpy.data.lights.new('light', 'AREA')
    data.energy, data.size = power, size
    lamp = bpy.data.objects.new('light', data)
    bpy.context.collection.objects.link(lamp)
    lamp.location = location
    lamp.rotation_euler = (Vector(target) - Vector(location)).to_track_quat('-Z', 'Y').to_euler()


def setup_scene():
    bpy.ops.wm.open_mainfile(filepath='shirt.blend')
    scene = bpy.context.scene
    setup_gpu(scene)
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    if scene.cycles.device == 'GPU':
        scene.cycles.denoiser = 'OPTIX'  # khử nhiễu bằng card cho nhanh
    # Không bật use_persistent_data: card giữ lại họa tiết của áo trước và in nhầm
    scene.render.resolution_x = scene.render.resolution_y = PIXELS
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    world = bpy.data.worlds.new('world')
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.42

    # Đèn chính chiếu xiên từ trái để nếp vải có bóng, đèn phụ bên phải rất nhẹ
    add_light((-1.7, -1.5, 1.6), 0.8, 46)
    add_light((1.8, -1.6, 0.6), 1.6, 9)
    # Đèn trên đỉnh để thấy rõ vai. Đặt lệch ra sau thì đường may vai bị chấm sáng
    add_light((0.3, -0.5, 2.1), 1.2, 9)

    camera = bpy.data.cameras.new('camera')
    camera.type = 'PERSP'
    camera.lens = 100
    camera.sensor_width = 36
    eye = bpy.data.objects.new('camera', camera)
    bpy.context.collection.objects.link(eye)
    eye.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = eye
    return scene, bpy.data.objects['shirt']


def make_material(material):
    """Vải thể thao: mờ, hơi óng ở mép, bề mặt có mắt lưới nhỏ."""
    material.use_nodes = True
    tree = material.node_tree
    nodes, links = tree.nodes, tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = 0.72
    shader.inputs['Specular IOR Level'].default_value = 0.28
    shader.inputs['Sheen Weight'].default_value = 0.18
    shader.inputs['Sheen Roughness'].default_value = 0.45
    color, height = (nodes.new('ShaderNodeTexImage') for _ in range(2))
    links.new(color.outputs['Color'], shader.inputs['Base Color'])

    seam = nodes.new('ShaderNodeBump')
    seam.inputs['Distance'].default_value = 0.0022
    links.new(height.outputs['Color'], seam.inputs['Height'])
    # Mắt lưới của vải
    uv = nodes.new('ShaderNodeTexCoord')
    weave = nodes.new('ShaderNodeTexVoronoi')
    weave.inputs['Scale'].default_value = 420
    links.new(uv.outputs['UV'], weave.inputs['Vector'])
    knit = nodes.new('ShaderNodeBump')
    knit.inputs['Distance'].default_value = 0.0005
    knit.inputs['Strength'].default_value = 0.35
    links.new(weave.outputs['Distance'], knit.inputs['Height'])
    links.new(seam.outputs['Normal'], knit.inputs['Normal'])
    links.new(knit.outputs['Normal'], shader.inputs['Normal'])
    return color, height


def aim(scene, shirt, view):
    """Xoay áo và đặt máy quay cho một góc chụp."""
    _, turn, (x, z), width = view
    shirt.rotation_euler[2] = math.radians(turn)
    scene.camera.location = (x, -width * 100 / 36, z)


def to_blender(picture, name, data=False):
    # Xóa ảnh của áo trước để không đầy bộ nhớ
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new(name, *picture.size)
    image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    pixels = np.ones((picture.size[1], picture.size[0], 4), dtype=np.float32)
    pixels[..., :3] = np.asarray(picture.convert('RGB'), dtype=np.float32)[::-1] / 255
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    return image


def compose(path_png, path_webp):
    """Đặt áo lên nền xám sáng có chuyển sắc nhẹ."""
    shirt = Image.open(path_png).convert('RGBA')
    w, h = shirt.size
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / h - 0.5
    glow = np.clip(1 - np.sqrt(x**2 + (y + 0.05) ** 2) * 1.25, 0, 1)[..., None]
    base = np.array([208, 208, 205]) + glow * np.array([22, 22, 22])
    back = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert('RGBA')
    back.alpha_composite(shirt)
    back.convert('RGB').save(path_webp, quality=86, method=6)


def main():
    keyword = sys.argv[1] if len(sys.argv) > 1 else ''
    with open('kits.json', encoding='utf-8') as file:
        kits = [kit for kit in json.load(file) if any(word in kit['slug'] for word in keyword.split(','))]
    os.makedirs(OUT, exist_ok=True)
    scene, shirt = setup_scene()
    slots = [make_material(slot.material) for slot in shirt.material_slots]
    png = os.path.abspath(os.path.join(OUT, '_temp.png'))
    start, done = time.time(), 0

    for number, kit in enumerate(kits, 1):
        # Ảnh nào có rồi thì bỏ qua, muốn chụp lại thì xóa file cũ
        todo = [(view, os.path.join(OUT, f"{kit['slug']}-{view[0]}.webp")) for view in VIEWS]
        todo = [(view, path) for view, path in todo if not os.path.exists(path)]
        if not todo:
            continue
        if time.time() - start > MINUTES * 60:
            break
        for (color, height), side in zip(slots, ('front', 'back')):
            art, bump = fabric.paint(kit, side)
            color.image = to_blender(art, f'{side}-color')
            height.image = to_blender(bump, f'{side}-height', data=True)
        for view, target in todo:
            aim(scene, shirt, view)
            scene.render.filepath = png
            bpy.ops.render.render(write_still=True)
            compose(png, target)
            done += 1
        print(f"{number}/{len(kits)} {kit['slug']}  {(time.time() - start) / done:.1f}s mỗi ảnh", flush=True)
    if os.path.exists(png):
        os.remove(png)


main()
