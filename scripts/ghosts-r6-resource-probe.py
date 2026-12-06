"""Read-only resource check: one existing neutral frame in memory, no asset writes."""
import bpy
import hashlib
import json
import os
from pathlib import Path
import threading
import time

root = Path('/home/derrick/aerobeat-asset-pilot/ghosts-r6-001')
source = root / 'rigged-006/character.blend'
before = hashlib.sha256(source.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source))
scene = bpy.context.scene
assert scene.render.engine == 'CYCLES' and scene.cycles.device == 'CPU'
assert scene.render.threads_mode == 'FIXED' and scene.render.threads == 4
rig = bpy.data.objects['R6Rig']
assert all(abs(b.rotation_quaternion.w - 1) < 1e-6 and sum(v*v for v in tuple(b.rotation_quaternion)[1:]) < 1e-12 for b in rig.pose.bones)
expected = '/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-r6-pose006.service'
cg = Path('/sys/fs/cgroup' + expected)
rendering = threading.Event()
finished = threading.Event()
errors = []
samples = []


def snapshot(phase):
    assert Path('/proc/self/cgroup').read_text().strip() == '0::' + expected
    limits = {n: (cg/n).read_text().strip() for n in ['cpuset.cpus.effective', 'memory.max', 'memory.swap.max', 'memory.current', 'memory.peak', 'memory.swap.current']}
    assert limits['cpuset.cpus.effective'] == '0-7'
    assert limits['memory.max'] == str(32*2**30) and limits['memory.swap.max'] == '0'
    # A successful snapshot brackets enumeration with the same live task set.
    for attempt in range(40):
        tids = sorted(p.name for p in Path('/proc/self/task').iterdir())
        try:
            masks = {}
            for tid in tids:
                status = Path('/proc/self/task', tid, 'status').read_text()
                mask = next(s.split(':', 1)[1].strip() for s in status.splitlines() if s.startswith('Cpus_allowed_list:'))
                allowed = set()
                for part in mask.split(','):
                    ends = list(map(int, part.split('-')))
                    allowed.update(range(ends[0], ends[-1]+1))
                assert allowed and allowed <= set(range(8)), (tid, mask)
                masks[tid] = mask
            if tids != sorted(p.name for p in Path('/proc/self/task').iterdir()):
                continue
            result = {'phase': phase, 'monotonic': time.monotonic(), 'pid': os.getpid(), 'exe': os.readlink('/proc/self/exe'), 'cgroup': expected, 'limits': limits, 'everyThreadMask': masks}
            print('RESOURCE_SNAPSHOT ' + json.dumps(result), flush=True)
            samples.append(result)
            return
        except FileNotFoundError:
            continue
    raise AssertionError('No stable complete live thread snapshot')


def sampler():
    try:
        while not finished.wait(.05):
            if rendering.is_set():
                snapshot('inside-render-call')
                # Retain spaced samples across the render without a giant trace.
                if finished.wait(.3):
                    break
    except BaseException as error:
        errors.append(repr(error))


snapshot('loaded-neutral-before-render')
worker = threading.Thread(target=sampler, name='resource-metadata-sampler')
worker.start()
try:
    rendering.set()
    bpy.ops.render.render(write_still=False)
finally:
    rendering.clear()
    finished.set()
    worker.join(timeout=3)
assert not worker.is_alive() and not errors, errors
snapshot('after-render')
assert any(s['phase'] == 'inside-render-call' for s in samples), 'No actual rendering-phase snapshot'
assert hashlib.sha256(source.read_bytes()).hexdigest() == before
print('RESOURCE_PROBE_PASS ' + json.dumps({'sourceSha256Unchanged': before, 'renderedFrames': 1, 'writeStill': False, 'samples': len(samples)}), flush=True)
