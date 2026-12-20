"""Blender background QA. Builds only original fixtures, with no external input files."""
from pathlib import Path
import math
import subprocess
import sys

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
OUTPUT.mkdir(mode=0o700, exist_ok=False)
SCRIPT = 'skills/ghost-technical-art/scripts/export-puppet.mjs'
KEYS = ['Basis', 'Smile', 'JawOpen', 'Blink', 'Furrow', 'Sad']


def load_fixture(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for host in ['GhostCodex', 'GhostPrompts']:
        dest = OUTPUT / f'{name}-{host}.glb'
        subprocess.run(['node', ROOT / 'Mods' / host / SCRIPT, dest, name], check=True, timeout=30)
    assert dest.read_bytes() == (OUTPUT / f'{name}-GhostCodex.glb').read_bytes()
    assert bpy.ops.import_scene.gltf(filepath=str(dest)) == {'FINISHED'}
    obj = bpy.context.object
    obj.name = 'Ghost'
    assert obj.data.shape_keys.key_blocks.keys() == KEYS
    for poly in obj.data.polygons:
        poly.use_smooth = True
    assert not obj.data.validate()
    file = OUTPUT / f'{name}.blend'
    assert bpy.ops.wm.save_as_mainfile(filepath=str(file)) == {'FINISHED'}
    assert bpy.ops.wm.open_mainfile(filepath=str(file), load_ui=False, use_scripts=False) == {'FINISHED'}
    obj = bpy.data.objects['Ghost']
    assert obj.data.shape_keys.key_blocks.keys() == KEYS
    return obj


def verify(obj):
    mesh = obj.data
    triangles = np.empty(len(mesh.polygons)*3, dtype=np.int32)
    mesh.loops.foreach_get('vertex_index', triangles)
    a, b, c = triangles.reshape(-1, 3).T
    assert len(a) < 12000
    values = np.empty(len(mesh.vertices)*3, dtype=np.float32)
    for mask in range(33):
        for i, key in enumerate(KEYS[1:]):
            obj.data.shape_keys.key_blocks[key].value = ((mask >> i) & 1) if mask < 32 else .45
        obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices.foreach_get('co', values)
        p = values.reshape(-1, 3)
        assert np.isfinite(p).all()
        normal = np.cross(p[b]-p[a], p[c]-p[a])
        if mask == 0:
            rest, neutral = normal.copy(), p.copy()
        else:
            assert np.abs(neutral-p).max() > 1e-5
        assert ((rest*normal).sum(axis=1) > 0).all(), (obj.name, mask)
    print(f'Checked {len(a)} triangles, 33 poses after reopening', flush=True)


def render(obj, name, poses):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 5
    scene.cycles.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = 320
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new('Backdrop')
    scene.world.color = (.105, .136, .19)
    bpy.ops.object.light_add(type='AREA', location=(-.28, -.45, .4))
    light = bpy.context.object
    light.rotation_euler = (-light.location).to_track_quat('-Z', 'Y').to_euler()
    light.data.energy, light.data.size = 6, .35
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    cam.data.type, cam.data.ortho_scale = 'ORTHO', .286
    for label, yaw, expression in poses:
        for key in KEYS[1:]:
            obj.data.shape_keys.key_blocks[key].value = float(key in expression)
        t = math.radians(yaw)
        cam.location = (.55*math.sin(t), -.55*math.cos(t), .008)
        cam.rotation_euler = (Vector((0, 0, .008))-cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(OUTPUT / f'{name}-{label}.png')
        assert bpy.ops.render.render(write_still=True) == {'FINISHED'}


for design in ['Sprout', 'Luna', 'Pip', 'Mochi', 'Tide', 'Pebble']:
    puppet = load_fixture(design)
    verify(puppet)
    poses = [('neutral', 0, [])]
    if design == 'Sprout':
        poses += [('smile', 0, ['Smile']), ('open', 0, ['JawOpen']), ('blink', 0, ['Blink']),
                  ('angle', 35, ['Sad']), ('furrow', -20, ['Furrow']), ('profile', 90, [])]
    render(puppet, design, poses)
print('Ghost 3D round trips passed')
