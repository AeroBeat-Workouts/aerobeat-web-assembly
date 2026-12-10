#!/usr/bin/env python3
"""One original-concept-B pose edit, inside the assigned capped Spark-B unit.
Reuses the existing image wrapper's PID/TID/cgroup observer; adds whole-host
headroom checks for this larger model. No meshes, API calls or model downloads.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import socket
import subprocess
import sys
import threading
import time

metadata_file, reference, out = map(Path, sys.argv[1:])
metadata = json.loads(metadata_file.read_text())
assert metadata['repo'] == 'Qwen/Qwen-Image-Edit-2511'
assert metadata['revision'] == '6f3ccc0b56e431dc6a0c2b2039706d7d26f22cb9'
assert metadata['license'] == 'apache-2.0'
assert hashlib.sha256(reference.read_bytes()).hexdigest() == '671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00'
assert socket.gethostname() == 'dgx-spark-b'
unit = 'turntables-003-qwen-front.service'
props = subprocess.check_output(['systemctl', '--user', 'show', unit, '-p', 'ControlGroup',
    '-p', 'InvocationID', '-p', 'AllowedCPUs', '-p', 'CPUAffinity', '-p', 'MemoryMax',
    '-p', 'MemorySwapMax', '-p', 'RuntimeMaxUSec', '-p', 'TimeoutStopUSec', '-p', 'KillMode'], text=True)
native = dict(line.split('=', 1) for line in props.splitlines() if '=' in line)
assert native['AllowedCPUs'] == native['CPUAffinity'] == '0-19'
assert native['MemoryMax'] == str(96 * 2**30) and native['MemorySwapMax'] == '0'
assert native['RuntimeMaxUSec'] == '15min' and native['TimeoutStopUSec'] == '10s'
assert native['KillMode'] == 'control-group' and native['InvocationID']
group = native['ControlGroup']; cg = Path('/sys/fs/cgroup' + group)
assert group.endswith('/' + unit)
assert (cg / 'memory.max').read_text().strip() == str(96 * 2**30)
assert (cg / 'memory.swap.max').read_text().strip() == '0'
out.mkdir(parents=True, exist_ok=False)

def host_memory():
    return {k: int(v.split()[0]) * 1024 for k, v in
            (line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())}

baseline = host_memory()
assert baseline['MemAvailable'] >= 96 * 2**30
baseline_swap = baseline['SwapTotal'] - baseline['SwapFree']
audit = {'host': socket.gethostname(), 'startedAt': time.time(), 'unit': unit,
         'group': group, 'native': native, 'model': metadata, 'seen': {}, 'samples': [],
         'baselineSwapBytes': baseline_swap, 'error': None}
stop = threading.Event()

def save():
    (out / 'containment.json').write_text(json.dumps(audit, indent=2) + '\n')

def sample():
    pids = {int(p) for f in cg.rglob('cgroup.procs') for p in f.read_text().split()}
    count = 0
    for pid in sorted(pids):
        try:
            assert Path('/proc', str(pid), 'cgroup').read_text().strip().split('0::')[-1] == group
            tids = set(audit['seen'].get(str(pid), []))
            for task in Path('/proc', str(pid), 'task').iterdir():
                try:
                    mask = re.search(r'^Cpus_allowed_list:\s*(.*)$', (task / 'status').read_text(), re.M).group(1)
                    assert mask == '0-19', (pid, task.name, mask)
                    tids.add(int(task.name)); count += 1
                except (FileNotFoundError, ProcessLookupError):
                    pass
            audit['seen'][str(pid)] = sorted(tids)
        except (FileNotFoundError, ProcessLookupError):
            pass
    assert (cg / 'cpuset.cpus.effective').read_text().strip() == '0-19'
    assert (cg / 'memory.swap.current').read_text().strip() == '0'
    mem = host_memory(); swap = mem['SwapTotal'] - mem['SwapFree']
    audit['samples'].append({'at': time.time(), 'pids': len(pids), 'tids': count,
        'cgroupBytes': int((cg / 'memory.current').read_text()),
        'hostAvailableBytes': mem['MemAvailable'], 'hostSwapBytes': swap})
    assert mem['MemAvailable'] >= 12 * 2**30, 'Whole-host headroom below12GiB'
    assert swap <= baseline_swap, 'Whole-host swap grew'

def observe():
    while not stop.wait(0.5):
        try:
            sample()
            if len(audit['samples']) % 4 == 0:
                save()
        except BaseException as error:
            audit['error'] = repr(error); save(); os.kill(os.getpid(), signal.SIGTERM); return

def terminate(signum, frame):
    raise SystemExit(128 + signum)

signal.signal(signal.SIGTERM, terminate)
sample(); save()
watcher = threading.Thread(target=observe, daemon=True); watcher.start()
prompt = (
    'Repose the exact character in the supplied image into a strict FRONT T-POSE. '
    'Both arms must form ONE perfectly straight horizontal line through both shoulder joints: '
    'upper arms, elbows, forearms, wrists and fingertips all at shoulder height. '
    'Elbows fully straight, not bent; no lowered arms. Open flat hands with palms facing down. '
    'Stand upright with both legs straight, knees extended, feet parallel pointing forward and a small gap. '
    'Keep this same character: identical head shape and relative head size, natural centred neck, '
    'same athletic anatomy, torso width, chest size and projection, waist, thigh and calf proportions. '
    'Keep the original dark graphite material and cyan contour lines. Do not exaggerate muscles, '
    'enlarge the chest or buttocks, push the head backward, or change body type. Remove the two sabers. '
    'Exactly one full-body straight-on front view, no perspective rotation, full fingertips and feet '
    'inside generous margins. Plain dark neutral background. Change the pose, not the design.'
)
audit['prompt'] = prompt; audit['seed'] = 220311; audit['steps'] = 40
try:
    import torch
    from PIL import Image
    from diffusers import QwenImageEditPlusPipeline
    torch.set_num_threads(20)
    total = torch.cuda.get_device_properties(0).total_memory
    torch.cuda.set_per_process_memory_fraction(min(0.7, 80 * 2**30 / total))
    started = time.monotonic()
    pipe = QwenImageEditPlusPipeline.from_pretrained(metadata['cache'], torch_dtype=torch.bfloat16,
        local_files_only=True, low_cpu_mem_usage=True).to('cuda')
    audit['loadSeconds'] = time.monotonic() - started
    print('STAGE loaded', audit['loadSeconds'], flush=True)
    started = time.monotonic()
    with torch.inference_mode():
        image = pipe(image=[Image.open(reference).convert('RGB')], prompt=prompt,
            negative_prompt='bent elbows, lowered arms, A-pose, squat, bent knees, equipment, multiple figures, text, cropped hands, cropped feet',
            width=1024, height=1024, true_cfg_scale=4.0, guidance_scale=1.0,
            num_inference_steps=40, generator=torch.Generator('cuda').manual_seed(220311)).images[0]
    image.save(out / 'front.png')
    audit['results'] = [{'id': 'front', 'seconds': time.monotonic() - started,
        'width': image.width, 'height': image.height, 'sha256': hashlib.sha256((out / 'front.png').read_bytes()).hexdigest()}]
    audit['torchPeakAllocatedBytes'] = torch.cuda.max_memory_allocated()
    print('STAGE generated', json.dumps(audit['results']), flush=True)
except BaseException as error:
    audit['error'] = repr(error); raise
finally:
    stop.set(); watcher.join(timeout=2)
    try:
        sample()
    except BaseException as error:
        audit['error'] = audit['error'] or repr(error)
    audit['finishedAt'] = time.time()
    audit['memoryPeakBytes'] = int((cg / 'memory.peak').read_text())
    save()
if audit['error']:
    raise RuntimeError(audit['error'])
