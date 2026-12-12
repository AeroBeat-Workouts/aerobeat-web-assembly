"""Final pass over the editable pass-12 base, in rest coordinates."""
def finish_fit(sex,d):
    jersey,shorts,shoes=d['garments']
    for v in jersey.data.vertices:
        x,y,z=v.co
        if sex=='female' and y<0 and z<2.14:
            v.co.y+=.10*(1-ramp(z,2.00,2.14))*(1-ramp(y,-.085,0))
        if sex=='male' and z>2.55 and abs(x)>.23:
            v.co+=v.normal*(.017*ramp(abs(x),.23,.32)*(1-ramp(abs(x),.42,.54)))
    jersey.data.update()
    if sex=='male':
        for v in shoes.data.vertices:
            if v.co.z>.22:v.co.z=.22+.42*(v.co.z-.22)
        shoes.data.update()
    # Flow's thin luminous elements use two flat-colour swatches. Sample
    # their interiors so distant mip levels don't average them into black.
    for key,(obj,joint) in d['props'].items():
        if not key.endswith('saber'):continue
        uv=obj.data.uv_layers.active.data
        count=0
        for loop in uv:
            u,v=loop.uv
            if u>.93 and .45<v<.55:
                loop.uv=(.941 if u<.96 else .981,.5)
                count+=1
        assert count>0,(key,count)
        obj.data.update()
        print(sex,key,count)
