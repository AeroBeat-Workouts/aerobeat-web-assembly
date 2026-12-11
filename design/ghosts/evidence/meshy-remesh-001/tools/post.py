import json,struct,sys
def rd(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=20+n;bl=struct.unpack('<I',b[o:o+4])[0];return j,bytearray(b[o+8:o+8+bl])
def acc(j,bn,i):
    a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];off=bv.get('byteOffset',0)+a.get('byteOffset',0)
    nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];fm={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];sz=struct.calcsize(fm)
    st=bv.get('byteStride',sz*nc);return [struct.unpack_from('<'+fm*nc,bn,off+k*st) for k in range(a['count'])]
def region(slot,p):
    x,y,z=p;ax=abs(x)
    if slot=='shirt': return (ax<=.40 and 1.86<=y<=2.76) or (.30<=ax<=.78 and abs(y-2.62)<.30)
    if slot=='shorts': return ax<.50 and 1.20<=y<=1.90
    return y<=.25
j,bn=rd(sys.argv[1]);pr=j['meshes'][0]['primitives'][0]
P=acc(j,bn,pr['attributes']['POSITION']);I=[r[0] for r in acc(j,bn,pr['indices'])]
G={}
for slot,grp in (('shirt','torso'),('shorts','hips'),('shoes','feet')):
    tris=[t for t in range(len(I)//3) if region(slot,[sum(P[I[3*t+k]][c] for k in range(3))/3 for c in range(3)])]
    data=b''.join(struct.pack('<H',t) for t in tris)
    while len(bn)%4: bn+=b'\0'
    j['bufferViews'].append({'buffer':0,'byteOffset':len(bn),'byteLength':len(data)});bn+=data
    j['accessors'].append({'bufferView':len(j['bufferViews'])-1,'componentType':5123,'count':len(tris),'type':'SCALAR','name':'coverage-'+grp});G[grp]=len(j['accessors'])-1
    print(grp,len(tris))
j['meshes'][0].setdefault('extras',{})['aerobeatCoverage']=G;j['asset'].setdefault('extras',{})['aerobeatRig']='standard-v1'
while len(bn)%4: bn+=b'\0'
j['buffers'][0]['byteLength']=len(bn)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bn))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bn),0x004E4942)+bn
open(sys.argv[2],'wb').write(out)
