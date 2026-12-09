ob=bpy.data.objects['GhostCage']
for L in (1,2):
    ob.modifiers['Subd'].levels=L; dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); print('subd',L,'tris',len(me.loop_triangles))
ob.modifiers['Subd'].levels=1; ob.modifiers['Subd'].render_levels=1
import os; os.makedirs('/work/out/v16_sub1',exist_ok=True)
render_views('v16_sub1',('front','side','tq'))
ob.modifiers['Subd'].levels=2; ob.modifiers['Subd'].render_levels=2
