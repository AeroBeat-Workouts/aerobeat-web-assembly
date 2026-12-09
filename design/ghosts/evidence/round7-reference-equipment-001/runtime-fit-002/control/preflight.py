# Source/build-only preparation. NEVER starts browser/server/unit or touches C.
import datetime, hashlib, json, re, socket, struct, subprocess
from pathlib import Path
control = Path(__file__).resolve().parent
repo = Path(__file__).resolve().parents[6]
assert repo == Path('/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate')
head = subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
assert head == 'a5b2e179fba49709b58e25ffb2f16a24fdd871a1'
build = repo / 'dist-ghosts-r7-reference-equipment-002'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
props = {}
for name, model_name, expected_sha, expected_triangles in [
 ('saber','flow/cleanup-004/low.glb','bc74d4f1833935a466bbcdff27f2c1d380941b3dd805f7ff8f6f18c545445b5f',1440),
 ('glove','boxing/cleanup-002/glove-game.glb','372106ccd1edce2a194cbea5f7616dda3fc105df318b777423cfe6a79e7550fb',2448)]:
    model = repo / 'design/ghosts/evidence/round7-reference-equipment-001' / model_name
    private = build / f'assets/gameplay/private-reference-preview/private-reference/{name}.glb'
    assert sha(model) == sha(private) == expected_sha
    b = private.read_bytes()
    assert b[:4] == b'glTF'
    g = json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
    triangles = sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    assert triangles == expected_triangles and not g.get('images') and not g.get('textures') and len(g['materials']) == 4
    props[name] = {'authorModel':str(model.relative_to(repo)),'privatePath':str(private.relative_to(repo)),'sha256':expected_sha,'triangles':triangles,'materials':[m.get('name') for m in g['materials']],'imageCount':0}
html = (build / 'ghosts-r5.html').read_text()
js = build / re.search(r'src="\./([^\"]+\.js)"',html).group(1)
bundle = js.read_text()
assert all(p['sha256'] in bundle for p in props.values())
assert '0.055404309430586905' in bundle or '.055404309430586905' in bundle
assert 'renderSceneColorMap=!0' in bundle or 'renderSceneColorMap=true' in bundle
assert 'acquireSaberGlow=()=>null' in bundle
source = (repo/'src/review/ghosts-r5.js').read_text()
assert 'if(referenceEquipment)camera.camera.renderSceneColorMap=true;' in source
assert "if(selectedIds.has('flow-saber/flow-saber-v1'))gameEquipment.acquireSaberGlow=()=>null;" in source
body = {}
for lod,expected in [('high','fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3'),('low','7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8')]:
    body[lod] = sha(build / ('assets/'+lod+'.glb'))
    assert body[lod] == expected
refs = build/'references'
reference_hashes = {name:sha(refs/name) for name in ['b-contour-flow.png','b-contour-boxing.png']}
for port in [37651,37652]:
    with socket.socket() as s:
        s.settimeout(.2)
        assert s.connect_ex(('127.0.0.1',port)) != 0
assert not (control.parent/'production-equipment').exists()
files = sorted(p for p in build.rglob('*') if p.is_file())
files += [repo/'scripts/capture-ghosts-r7-equipment.mjs',repo/'scripts/ghosts-r7-equipment-panels.py']
(control/'build-sha256.txt').write_text(''.join(sha(p)+'  '+str(p.relative_to(repo))+'\n' for p in files))
result = {'preparationOnly':True,'browserStarted':False,'cTouched':False,'recordedAt':datetime.datetime.now().astimezone().isoformat(),'head':head,'build':str(build.relative_to(repo)),'buildFileCount':len(files)-2,'bundle':str(js.relative_to(repo)),'actualPrivateProps':props,'authoredSaberGripDistance':0.055404309430586905,'productionFactoryScales':{'saber':2,'glove':.75},'bodySha256':body,'captureModes':['flow','boxing'],'expectedNativeRaws':80,'references':str(refs.relative_to(repo)),'referenceSha256':reference_hashes,'referenceUse':'Untouched BODY FRONT context only, not product art fidelity','sourceFixesPresentInBuild':['private camera scene color grab','selected new Saber instance legacy glow disabled'],'localPortsRefused':[37651,37652],'runtimeAndArtAcceptance':False,'actualGpuFixResult':'NOT RUN; separate explicit parent GO required'}
(control/'source-preflight.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
