for nm,pts in (('hand',ho),('cuff',co)):
    if pts: print(nm,'x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]'%(min(p.x for p in pts),max(p.x for p in pts),min(p.y for p in pts),max(p.y for p in pts),min(p.z for p in pts),max(p.z for p in pts)))
th=[p for p in HPTS if p.x>.10];print('thumbzone n',len(th),'x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]'%(min(p.x for p in th),max(p.x for p in th),min(p.y for p in th),max(p.y for p in th),min(p.z for p in th),max(p.z for p in th)))
