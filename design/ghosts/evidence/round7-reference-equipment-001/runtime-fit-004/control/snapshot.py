# Same actual all-TID cgroup observer, INSIDE local driver unit. C004 fresh scope only.
import json, os, re, socket, subprocess, sys, time
from pathlib import Path
unit = sys.argv[1]
assert unit in ('aerobeat-r7-reference-fit-004.service', 'aerobeat-r7-reference-fit-driver-004.service')
properties = subprocess.check_output(['systemctl', '--user', 'show', unit, '-p', 'ControlGroup', '-p', 'InvocationID', '-p', 'RuntimeMaxUSec', '-p', 'TimeoutStopUSec', '-p', 'KillMode', '-p', 'AllowedCPUs', '-p', 'CPUAffinity', '-p', 'MemoryMax', '-p', 'MemorySwapMax'], text=True)
native = dict(line.split('=', 1) for line in properties.splitlines() if '=' in line)
group = native['ControlGroup']
assert group and group.endswith('/' + unit)
def seconds(value):
    factors = {'us':.000001, 'ms':.001, 's':1, 'min':60, 'h':3600, 'd':86400}
    pieces = re.findall(r'([0-9.]+)(us|ms|min|s|h|d)', value)
    assert pieces
    return sum(float(n)*factors[u] for n,u in pieces)
assert seconds(native['RuntimeMaxUSec']) == (180 if unit == 'aerobeat-r7-reference-fit-004.service' else 150)
assert seconds(native['TimeoutStopUSec']) == 10 and native['KillMode'] == 'control-group'
assert native['MemoryMax'] == '8589934592' and native['MemorySwapMax'] == '0'
assert native['AllowedCPUs'] == '0-7' and native['CPUAffinity'] == '0-7' and native['InvocationID']
cg = Path('/sys/fs/cgroup' + group)
limits = {name: (cg / name).read_text().strip() for name in ('memory.max', 'memory.swap.max', 'memory.current', 'memory.swap.current')}
limits['cpuset.cpus.effective'] = (cg / 'cpuset.cpus.effective').read_text().strip() if (cg / 'cpuset.cpus.effective').exists() else None
assert limits['memory.max'] == '8589934592' and limits['memory.swap.max'] == '0' and limits['memory.swap.current'] == '0'
# Pico delegated cpuset can be absent; no waiver for actual TID affinity/memory.
if socket.gethostname() == 'dgx-spark-c':
    assert limits['cpuset.cpus.effective'] == '0-7'
processes = []
for pid in sorted({int(pid) for f in cg.rglob('cgroup.procs') for pid in f.read_text().split()}):
    p = Path('/proc') / str(pid)
    try:
        actual = (p / 'cgroup').read_text()
        assert actual.strip().split('0::')[-1] == group
        tasks = []
        for task in (p / 'task').iterdir():
            try:
                status = (task / 'status').read_text()
                mask = re.search(r'^Cpus_allowed_list:\s*(.*)$', status, re.M).group(1)
                assert mask == '0-7'
                tasks.append({'tid': int(task.name), 'mask': mask})
            except FileNotFoundError:
                pass
        processes.append({'pid': pid, 'cgroup': actual, 'tasks': tasks})
    except (FileNotFoundError, ProcessLookupError):
        pass
assert processes
print(json.dumps({'recordedAt': time.time(), 'host': socket.gethostname(), 'unit': unit, 'group': group, 'nativeUnitProperties':native, 'limits': limits, 'processes': processes}))
