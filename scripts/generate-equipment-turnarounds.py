#!/usr/bin/env python3
"""Task-owned FLUX.2-klein wrapper; reference sheets only, never meshes.

Uses the installed aerobeat-remix pipeline. Run inside the approved B user unit.
The small observer reuses the existing all-thread/cgroup containment contract.
"""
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

cfg_path, out = Path(sys.argv[1]), Path(sys.argv[2])
cfg = json.loads(cfg_path.read_text())
out.mkdir(parents=True, exist_ok=False)
unit = "turnarounds-001-generate.service"
assert socket.gethostname() == "dgx-spark-b"
props = subprocess.check_output([
    "systemctl", "--user", "show", unit, "-p", "ControlGroup",
    "-p", "InvocationID", "-p", "AllowedCPUs", "-p", "CPUAffinity",
    "-p", "MemoryMax", "-p", "MemorySwapMax", "-p", "RuntimeMaxUSec",
    "-p", "TimeoutStopUSec", "-p", "KillMode"], text=True)
native = dict(line.split("=", 1) for line in props.splitlines() if "=" in line)
assert native["AllowedCPUs"] == native["CPUAffinity"] == "8-15"
assert native["MemoryMax"] == str(64 * 2**30) and native["MemorySwapMax"] == "0"
assert native["RuntimeMaxUSec"] == "5min" and native["TimeoutStopUSec"] == "10s"
assert native["KillMode"] == "control-group" and native["InvocationID"]
group = native["ControlGroup"]
assert group.endswith("/" + unit)
cg = Path("/sys/fs/cgroup" + group)
assert (cg / "cpuset.cpus.effective").read_text().strip() == "8-15"
assert (cg / "memory.max").read_text().strip() == str(64 * 2**30)
assert (cg / "memory.swap.max").read_text().strip() == "0"
audit = {"host": socket.gethostname(), "startedAt": time.time(), "unit": unit,
         "group": group, "native": native, "seen": {}, "samples": [], "error": None}
stop = threading.Event()

def sample():
    pids = {int(p) for f in cg.rglob("cgroup.procs") for p in f.read_text().split()}
    count = 0
    for pid in sorted(pids):
        try:
            assert (Path("/proc") / str(pid) / "cgroup").read_text().strip().split("0::")[-1] == group
            tids = set(audit["seen"].get(str(pid), []))
            for task in (Path("/proc") / str(pid) / "task").iterdir():
                try:
                    mask = re.search(r"^Cpus_allowed_list:\s*(.*)$", (task / "status").read_text(), re.M).group(1)
                    assert mask == "8-15", (pid, task.name, mask)
                    tids.add(int(task.name))
                    count += 1
                except (FileNotFoundError, ProcessLookupError):
                    pass
            audit["seen"][str(pid)] = sorted(tids)
        except (FileNotFoundError, ProcessLookupError):
            pass
    assert (cg / "cpuset.cpus.effective").read_text().strip() == "8-15"
    assert (cg / "memory.swap.current").read_text().strip() == "0"
    audit["samples"].append([time.time(), len(pids), count, int((cg / "memory.current").read_text())])

def save():
    (out / "containment.json").write_text(json.dumps(audit, indent=2) + "\n")

def observe():
    while not stop.wait(0.5):
        try:
            sample()
        except BaseException as error:
            audit["error"] = repr(error)
            save()
            os.kill(os.getpid(), signal.SIGTERM)
            return

sample()
watcher = threading.Thread(target=observe, daemon=True)
watcher.start()
try:
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline
    torch.set_num_threads(8)
    # Unified-memory Spark: leave room for CPU weights and the driver within64GiB.
    total = torch.cuda.get_device_properties(0).total_memory
    torch.cuda.set_per_process_memory_fraction(min(0.45, 48 * 2**30 / total))
    started = time.monotonic()
    pipe = Flux2KleinPipeline.from_pretrained(
        os.path.expanduser("~/aerobeat-remix/klein-4b"),
        torch_dtype=torch.bfloat16, local_files_only=True).to("cuda")
    audit["loadSeconds"] = time.monotonic() - started
    print("STAGE loaded", round(audit["loadSeconds"], 3), flush=True)
    results = []
    for job in cfg["images"]:
        started = time.monotonic()
        references = [Image.open(cfg_path.parent / p).convert("RGB") for p in job["references"]]
        image = pipe(image=references, prompt=job["prompt"] + " " + cfg["style"],
                     width=job["w"], height=job["h"], num_inference_steps=4,
                     guidance_scale=1.0,
                     generator=torch.Generator("cuda").manual_seed(job["seed"])).images[0]
        target = out / (job["id"] + ".png")
        image.save(target)
        results.append({"id": job["id"], "seconds": time.monotonic() - started,
                        "width": image.width, "height": image.height, "seed": job["seed"]})
        print("STAGE generated", json.dumps(results[-1]), flush=True)
    audit["results"] = results
    audit["torchPeakAllocatedBytes"] = torch.cuda.max_memory_allocated()
except BaseException as error:
    audit["error"] = repr(error)
    raise
finally:
    stop.set()
    watcher.join(timeout=2)
    sample()
    audit["finishedAt"] = time.time()
    audit["memoryPeakBytes"] = int((cg / "memory.peak").read_text())
    save()
