# C004 source/build-only preparation. Does NOT contact C or start any native workload.
import datetime,hashlib,json,re,socket,struct,subprocess
from pathlib import Path
control=Path(__file__).resolve().parent
repo=Path(__file__).resolve().parents[6]
assert repo==Path('/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate')
head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
assert head=='f4e456ae4949d15b015881f57323c89f1f56cf10' # Parent authorized committed006/003 checkpoint; build-time HEAD was be56ebb98e82c992f16ece72573af378fca26376.
build=repo/'dist-ghosts-r7-reference-equipment-004'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
props={}
for name,author,h,n,t,pr in [('saber','flow/cleanup-006/low.glb','9df725085c88479f013ccdf262dbde1bc89df75da8692b008db87024bbb72fd1',47684,1472,15),('glove','boxing/cleanup-003/glove-game.glb','25c5c08e89d4961cb9ad2df79b167189af5bfde96d519cc78cfb45e80f0f4972',53388,2448,8)]:
 a=repo/'design/ghosts/evidence/round7-reference-equipment-001'/author
 p=build/f'assets/gameplay/private-reference-preview/private-reference/{name}.glb'
 assert sha(a)==sha(p)==h and p.stat().st_size==n
 b=p.read_bytes();assert b[:4]==b'glTF'
 g=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
 assert sum(g['accessors'][v['indices']]['count']//3 for m in g['meshes'] for v in m['primitives'])==t
 assert sum(len(m['primitives']) for m in g['meshes'])==pr
 assert len(g['materials'])==4 and not g.get('images') and not g.get('textures')
 props[name]={'authorModel':str(a.relative_to(repo)),'privatePath':str(p.relative_to(repo)),'sha256':h,'bytes':n,'triangles':t,'primitiveCount':pr,'materials':[m.get('name') for m in g['materials']],'imageCount':0}
html=(build/'ghosts-r5.html').read_text();js=build/re.search(r'src="\./([^\"]+\.js)"',html).group(1);bundle=js.read_text()
assert all(p['sha256'] in bundle for p in props.values())
assert '.055404309430586905' in bundle
assert 'renderSceneColorMap=!0' in bundle or 'renderSceneColorMap=true' in bundle
assert 'acquireSaberGlow=()=>null' in bundle and '.042,.073,0' in bundle and '-.04,.0735,0' in bundle
source=(repo/'src/review/ghosts-r5.js').read_text()
assert "frame.setFromEulerAngles(0,hand==='left'?90:-90,0);" in source
assert "if(mode==='boxing'&&referenceGlove)anchor.sub(q.transformVector(new pc.Vec3(0,0,.05*base.scale)));" in source
body={}
for lod,h in [('high','fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3'),('low','7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8')]:
 body[lod]=sha(build/f'assets/{lod}.glb');assert body[lod]==h
for port in [37671,37672]:
 with socket.socket() as s:
  s.settimeout(.2);assert s.connect_ex(('127.0.0.1',port))!=0
assert not (control.parent/'production-equipment').exists()
files=sorted(p for p in build.rglob('*') if p.is_file())+[repo/'scripts/capture-ghosts-r7-equipment.mjs',repo/'scripts/ghosts-r7-equipment-panels.py']
(control/'build-sha256.txt').write_text(''.join(sha(p)+'  '+str(p.relative_to(repo))+'\n' for p in files))
result={'preparationOnly':True,'browserStarted':False,'cTouched':False,'recordedAt':datetime.datetime.now().astimezone().isoformat(),'head':head,'build':str(build.relative_to(repo)),'buildFileCount':len(files)-2,'bundle':str(js.relative_to(repo)),'actualPrivateProps':props,'bodySha256':body,'authoredSaberGripDistance':.055404309430586905,'productionFactoryScales':{'saber':2,'glove':.75},'privateFlowHandSeats':{'left':[.042,.073,0],'right':[-.040,.0735,0]},'privateGloveFrame':'Ry+90/-90 ONLY, no legacyRz45, +.05 factory child compensated, single SDK right-child mirror unchanged','captureModes':['flow','boxing'],'expectedNativeRaws':80,'localPortsRefused':[37671,37672],'remoteAdmission':'NOT CONTACTED; fresh named-host/registry/headroom/GPU/ports/unit checks required at separate004GO','offlinePanels':'ONLY after full browser return AND parent serial clearance','actualRuntimeAndArtAcceptance':False,'status':'NOT RUN; separate explicit ONE004GO required'}
(control/'source-preflight.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
