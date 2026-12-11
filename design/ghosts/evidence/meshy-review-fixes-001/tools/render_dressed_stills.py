# Continue the existing persistent review scene; exclude non-rendering bone widgets.
for data in DRESSED.values():data['garments']=[o for o in data['garments'] if len(o.data.polygons)>0]
render_dressed_static(probe=False)
