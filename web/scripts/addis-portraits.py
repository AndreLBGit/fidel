"""Bake the actual in-game cast in studio lighting. No external art or Blender files."""
import json
import pathlib
import sys

import bpy
from mathutils import Vector

manifest, folder, *only = sys.argv[sys.argv.index("--") + 1:]
out = pathlib.Path(folder)
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
devices = bpy.context.preferences.addons["cycles"].preferences
for backend in ("METAL", "OPTIX", "HIP"):
    if any(d.type == backend for d in devices.get_devices_for_type(backend)):
        devices.compute_device_type = backend
        for device in devices.devices:
            device.use = device.type == backend
        scene.cycles.device = "GPU"
        print("Rendering portraits on", backend, [d.name for d in devices.devices if d.use], flush=True)
        break

scene.cycles.samples = 36
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 288
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 90
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Daylight")
scene.world.color = (.32, .41, .48)

def point(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

def softbox(name, location, tint, size, energy):
    bpy.ops.object.light_add(type="AREA", location=location)
    lamp = bpy.context.object
    lamp.name = name
    lamp.data.color = tint
    lamp.data.energy = energy
    lamp.data.shape = "DISK"
    lamp.data.size = size
    point(lamp, (0, 0, 1.5))

softbox("Morning", (1.1, 1.5, 2.6), (1, .82, .65), 1.3, 105)
softbox("Sky", (-1.6, 1.4, 1.9), (.56, .8, 1), 1.6, 66)
softbox("Rim", (-.5, -.8, 2.2), (1, .72, .42), .85, 92)
bpy.ops.object.camera_add()
camera = scene.camera = bpy.context.object
camera.data.type = "ORTHO"
camera.data.ortho_scale = .55
material = bpy.data.materials.new("Hand-painted colors")
material.use_nodes = True
nodes = material.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = .63
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = "Coat"
material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])

for person in json.loads(pathlib.Path(manifest).read_text()):
    if only and person["id"] not in only:
        continue
    geo = bpy.data.meshes.new(person["id"])
    geo.from_pydata(person["vertices"], [], person["faces"])
    geo.update()
    color = geo.color_attributes.new(name="Coat", type="FLOAT_COLOR", domain="POINT")
    color.data.foreach_set("color", [c for rgba in person["colors"] for c in rgba])
    geo.materials.append(material)
    model = bpy.data.objects.new(person["id"], geo)
    scene.collection.objects.link(model)
    top = max(p[2] for p in person["vertices"])
    camera.location = (-.58, 2.5, top - .16)
    point(camera, (0, 0, top - .237))
    scene.render.filepath = str(out / (person["id"] + ".webp"))
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(model, do_unlink=True)
    bpy.data.meshes.remove(geo)
