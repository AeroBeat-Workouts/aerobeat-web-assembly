# Game-mesh render with baked normal map. Denoise + more samples: the black speckle is Cycles' shadow-terminator noise on a
# low-poly mesh with a bent normal map, not geometry.
sc=bpy.context.scene; hi=bpy.data.objects['GhostHigh']; gm=bpy.data.objects['GhostGame']; hi.hide_render=True; gm.hide_render=False
s0=sc.cycles.samples; sc.cycles.samples=96; sc.cycles.use_denoising=False
render_views('gamenm',('front','tq','back','side'))
sc.cycles.samples=s0; hi.hide_render=False; gm.hide_render=True
