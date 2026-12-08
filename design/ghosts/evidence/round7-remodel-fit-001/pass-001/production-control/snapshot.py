# Existing all-TID cgroup snapshot, invoked by observer INSIDE local driver unit.
import json, os, re, socket, subprocess, sys, time
from pathlib import Path
unit = sys.argv[1]
group = subprocess.check_output(['systemctl', '--user', 'show', unit, '-p', 'ControlGroup', '--value'], text=True).strip()
assert group and group.endswith('/' + unit)
cg = Path('/sys/fs/cgroup' + group)
limits = {name: (cg / name).read_text().strip() for name in ('memory.max', 'memory.swap.max', 'memory.current', 'memory.swap.current')}
limits['cpuset.cpus.effective'] = (cg / 'cpuset.cpus.effective').read_text().strip() if (cg / 'cpuset.cpus.effective').exists() else None
assert limits['memory.max'] == '8589934592' and limits['memory.swap.max'] == '0'
# Pico does not delegate cpuset; actual every-TID masks below remain mandatory.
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
print(json.dumps({'recordedAt': time.time(), 'host': socket.gethostname(), 'unit': unit, 'group': group, 'limits': limits, 'processes': processes}))
