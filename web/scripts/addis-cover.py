import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

work, dest, *options = sys.argv[sys.argv.index("--") + 1:]
work = Path(work)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
gpu = bpy.context.preferences.addons["cycles"].preferences
for backend in ("METAL", "OPTIX", "HIP"):
    if any(d.type == backend for d in gpu.get_devices_for_type(backend)):
        gpu.compute_device_type = backend
        for d in gpu.devices:
            d.use = d.type == backend
        scene.cycles.device = "GPU"
        print("Rendering Cameroon Street on", backend, [d.name for d in gpu.devices if d.use], flush=True)
        break

scene.cycles.samples = 24
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1200
scene.render.resolution_y = 780
scene.render.resolution_percentage = 50 if "draft" in options else 75
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 84
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = .4
scene.world = bpy.data.worlds.new("Highlands")
if not scene.world.node_tree:
    scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs["Color"].default_value = (.28, .56, 1.0, 1)
sky.inputs["Strength"].default_value = .66

def surface(has_signs):
    mat = bpy.data.materials.new("Buildings" if has_signs else "Street")
    if not mat.node_tree:
        mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .69
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = "Color"
    color = paint.outputs["Color"]
    if has_signs:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(work / "signs.png"))
        blend = nodes.new("ShaderNodeMixRGB")
        blend.blend_type = "MULTIPLY"
        blend.inputs[0].default_value = 1
        links.new(color, blend.inputs[1])
        links.new(tex.outputs["Color"], blend.inputs[2])
        color = blend.outputs[0]
    links.new(color, shader.inputs["Base Color"])
    return mat

materials = [surface(False), surface(True)]
for part in json.loads((work / "street.json").read_text()):
    geo = bpy.data.meshes.new("Bole")
    geo.from_pydata(part["xyz"], [], part["faces"])
    geo.update()
    paint = geo.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    paint.data.foreach_set("color", part["rgb"])
    if part["uv"]:
        layer = geo.uv_layers.new()
        layer.data.foreach_set("uv", [v for l in geo.loops for v in part["uv"][l.vertex_index]])
    geo.materials.append(materials[bool(part["uv"])])
    scene.collection.objects.link(bpy.data.objects.new("Street", geo))

def point(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

bpy.ops.object.light_add(type="SUN", location=(-4.5, -3, 10))
sun = bpy.context.object
point(sun, (0, 0, 0))
sun.data.energy = 4.1
sun.data.color = (1, .83, .62)
sun.data.angle = math.radians(4)
bpy.ops.object.light_add(type="AREA", location=(-1.8, -.3, 3.3))
key = bpy.context.object
point(key, (.7, 2.2, 1.1))
key.data.energy = 130
key.data.size = 3.1
key.data.color = (1, .82, .67)
bpy.ops.object.camera_add(location=(-.7, -1.76, .92))
camera = scene.camera = bpy.context.object
camera.data.lens = 37
camera.data.dof.use_dof = True
camera.data.dof.focus_distance = (Vector((.7, 2.2, 1.26)) - camera.location).length
camera.data.dof.aperture_fstop = 4.8
point(camera, (-.20, 2.2, 1.04))
scene.render.filepath = dest
bpy.ops.render.render(write_still=True)
