ob=bpy.data.objects['GhostCage']; ob.modifiers['Subd'].levels=1; ob.modifiers['Subd'].render_levels=1
render_views('game_lod',('front','side','tq','back'))
ob.modifiers['Subd'].levels=2; ob.modifiers['Subd'].render_levels=2
