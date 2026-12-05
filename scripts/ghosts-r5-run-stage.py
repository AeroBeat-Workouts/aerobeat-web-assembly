"""Run one owned Spark-B model stage; enforce C4's actual host-memory stop."""
import argparse
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import time


def memory():
    values = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, value = line.split(':', 1)
        values[key] = int(value.strip().split()[0]) * 1024
    return {'used': values['MemTotal'] - values['MemAvailable'],
            'available': values['MemAvailable'], 'swapUsed': values['SwapTotal'] - values['SwapFree']}


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--log', required=True)
    p.add_argument('--timeout', type=int, default=1200)
    p.add_argument('--container', default='')
    p.add_argument('command', nargs=argparse.REMAINDER)
    args = p.parse_args()
    assert socket.gethostname().split('.')[0] == 'dgx-spark-b', 'Assigned host only'
    command = args.command[1:] if args.command[:1] == ['--'] else args.command
    assert command, 'Model command required'
    assert not Path(args.log).exists(), 'Retain previous stage log'
    start = time.monotonic()
    child = subprocess.Popen(command, start_new_session=True)
    stopped = None
    with open(args.log, 'x') as log:
        try:
            while child.poll() is None:
                sample = memory()
                sample['elapsed'] = round(time.monotonic() - start, 2)
                log.write(json.dumps(sample) + '\n'); log.flush()
                # 110 GiB allocation, stop within 8 GiB of it; also preserve physical headroom.
                if sample['used'] >= 102 * 2**30 or sample['available'] < 8 * 2**30:
                    stopped = 'C4 host-memory stop'
                    break
                if time.monotonic() - start >= args.timeout:
                    stopped = 'Bounded stage timeout'
                    break
                time.sleep(2)
        finally:
            if child.poll() is None:
                if args.container:
                    subprocess.run(['docker', 'stop', '--time', '15', args.container], check=False)
                os.killpg(child.pid, signal.SIGTERM)
                try:
                    child.wait(timeout=20)
                except subprocess.TimeoutExpired:
                    os.killpg(child.pid, signal.SIGKILL)
                    child.wait()
    if stopped:
        raise SystemExit(stopped)
    raise SystemExit(child.returncode)


if __name__ == '__main__':
    main()
