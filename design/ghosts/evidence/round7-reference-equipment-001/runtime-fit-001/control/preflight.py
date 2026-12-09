# Source/build-only preparation check. Never launches a browser, server or unit.
import datetime, hashlib, json, re, socket, struct, subprocess
from pathlib import Path
control = Path(__file__).resolve().parent
repo = Path(__file__).resolve().parents[6]
assert repo == Path('/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate')
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=repo, text=True).strip()
assert head == 'da1e85e4b27a910d5e734b495f09ad8781ea07fb'
build = repo / 'dist-ghosts-r7-reference-saber-001'
model = repo / 'design/ghosts/evidence/round7-reference-equipment-001/flow/cleanup-003/low.glb'
private = build / 'assets/gameplay/private-reference-preview/private-reference/saber.glb'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(model) == sha(private)
assert sha(private) != 'ed4fce456f4b665f5d3589861a2233b6c67becd86a0fcf5765bb5f48289f40d3'
b = private.read_bytes()
assert b[:4] == b'glTF'
n = struct.unpack_from('<I', b, 12)[0]
g = json.loads(b[20:20+n])
triangles = sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
assert triangles == 1132 and not g.get('images')
html = (build / 'ghosts-r5.html').read_text()
js = build / re.search(r'src="\./([^\"]+\.js)"', html).group(1)
bundle = js.read_text()
assert sha(private) in bundle
assert '0.055404309430586905' in bundle or '.055404309430586905' in bundle
body = {}
for lod, expected in [('high', 'fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3'), ('low', '7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8')]:
    body[lod] = sha(build / ('assets/'+lod+'.glb'))
    assert body[lod] == expected
refs = build / 'references'
reference_hashes = {name: sha(refs/name) for name in ['b-contour-flow.png']}
for port in [37641, 37642]:
    with socket.socket() as s:
        s.settimeout(.2)
        assert s.connect_ex(('127.0.0.1',port)) != 0
files = sorted(p for p in build.rglob('*') if p.is_file())
files += [repo/'scripts/capture-ghosts-r7-equipment.mjs', repo/'scripts/ghosts-r7-equipment-panels.py']
(control/'build-sha256.txt').write_text(''.join(sha(p)+'  '+str(p.relative_to(repo))+'\n' for p in files))
result = {'preparationOnly':True,'browserStarted':False,'recordedAt':datetime.datetime.now().astimezone().isoformat(),'head':head,'build':str(build.relative_to(repo)),'buildFileCount':len(files)-2,'privateSaber':str(private.relative_to(repo)),'actualSaberSha256':sha(private),'actualSaberTriangles':triangles,'materials':[m.get('name') for m in g['materials']],'imageCount':len(g.get('images',[])),'authoredGripDistance':0.055404309430586905,'productionFactoryScale':2,'bodySha256':body,'captureModes':['flow'],'expectedNativeRaws':40,'references':str(refs.relative_to(repo)),'referenceSha256':reference_hashes,'referenceUse':'Untouched BODY FRONT context only, not product art fidelity','localPortsRefused':[37641,37642],'runtimeAndArtAcceptance':False}
(control/'source-preflight.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
