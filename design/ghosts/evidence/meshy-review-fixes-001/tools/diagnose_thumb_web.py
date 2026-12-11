"""Read-only localization of the remaining pass4 thumb/web flap, before further edits."""
report={}
for sex,d in BODIES.items():
    m=d['mesh'];rest=BASE_WORLD[sex];posed=[m.matrix_world@v.co for v in m.data.shape_keys.key_blocks['fist'].data]
    for side in ('Right','Left'):
        w=Vector(HAND_FITS[sex][side]['joint']);sgn=1 if w.x>0 else -1;edges=[]
        for e in m.data.edges:
            a,b=e.vertices
            if not (sgn*(rest[a].x-w.x)>.02 and sgn*(rest[b].x-w.x)>.02): continue
            before=(rest[a]-rest[b]).length;after=(posed[a]-posed[b]).length
            if before<1e-7: continue
            edges.append(dict(ids=[a,b],restLength=before,posedLength=after,extraLength=after-before,ratio=after/before,rest=[list(rest[a]),list(rest[b])],posed=[list(posed[a]),list(posed[b])]))
        report[sex+'-'+side]={'greatestAbsoluteStretch':sorted(edges,key=lambda e:e['extraLength'],reverse=True)[:8],'greatestRatio':sorted(edges,key=lambda e:e['ratio'],reverse=True)[:4]}
(R/'out'/'v46kl'/'thumb-web-pass4-diagnosis.json').write_text(json.dumps(report,indent=2))
print(json.dumps({key:[{'restLength':e['restLength'],'extraLength':e['extraLength'],'ratio':e['ratio'],'rest':e['rest']} for e in value['greatestAbsoluteStretch'][:3]] for key,value in report.items()},indent=2))
