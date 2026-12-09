import bpy, math
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=12; sc.cycles.use_denoising=False
sc.cycles.max_bounces=2; sc.render.threads_mode='FIXED'; sc.render.threads=8
sc.render.resolution_x=sc.render.resolution_y=768; sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.02,0.02,0.025,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
clay=bpy.data.materials.new('clay'); clay.use_nodes=True; b=clay.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0.35,0.45,0.5,1); b.inputs['Roughness'].default_value=0.6
mk=bpy.data.materials.new('maskmat'); mk.use_nodes=True; nt=mk.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=1; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],o.inputs[0])
def light(name,rot,energy,size=1.0):
    l=bpy.data.lights.new(name,'SUN'); l.energy=energy; l.angle=0.3; ob=bpy.data.objects.new(name,l); sc.collection.objects.link(ob); ob.rotation_euler=[math.radians(a) for a in rot]
light('key',(50,0,-30),3.0); light('fill',(70,0,140),1.2); light('rim',(60,0,200),1.5); light('top',(0,0,0),0.8)
S=0.00133
def cam(name,loc,rot,ortho=None,lens=50):
    c=bpy.data.cameras.new(name)
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    else: c.lens=lens
    o=bpy.data.objects.new(name,c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; return o
zc=(1465-768)*S; xc=(768-754)*S
cam('front',(xc,-10,zc),(math.pi/2,0,0),ortho=1536*S)
cam('side',(10,0,zc),(math.pi/2,0,math.pi/2),ortho=1536*S)
cam('back',(-xc,10,zc),(math.pi/2,0,math.pi),ortho=1536*S)
a=math.radians(35); d=4.6
cam('tq',(d*math.sin(a),-d*math.cos(a),1.0),(math.radians(89),0,a),lens=50)
print('setup ok', zc, xc)
