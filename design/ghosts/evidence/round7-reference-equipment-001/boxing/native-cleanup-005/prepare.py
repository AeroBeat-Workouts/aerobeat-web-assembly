#!/usr/bin/env python3
"""LOCAL ONLY: exact004 launcher with005 namespaces; never connect or load B."""
from pathlib import Path
import ast
import hashlib
import subprocess

here = Path(__file__).resolve().parent
boxing = here.parent
repo = next(p for p in here.parents if (p / 'scripts/ghosts-r7-reference-glove.py').is_file())
old = (boxing / 'native-cleanup-004/launch.sh').read_text()
assert hashlib.sha256(old.encode()).hexdigest() == 'd0773d6266ebfdf2a86252c986db84f7884fb3074370d39b945f09b821bc0a97'
text = old.replace('cleanup-004', 'cleanup-005').replace('cleanup004', 'cleanup005')
launch = here / 'launch.sh'
if launch.exists():
    assert launch.read_text() == text, 'Never silently overwrite a different prepared recipe'
else:
    launch.write_text(text)
subprocess.run(['bash', '-n', str(launch)], check=True)
ast.parse(text.split("<<'PY'\n", 1)[1].rsplit('\nPY', 1)[0])
assert text.replace('cleanup-005', 'cleanup-004').replace('cleanup005', 'cleanup004') == old
assert '--cuff-variants' in text and 'fist-hand-design-envelope.json' not in text
assert '2026-12-09T13:00:00Z' in text and '2026-12-10T04:00:00Z' in text
print('PREPARED ONLY: exact004 resource/window/return helper; ONLY005 namespaces. NO SSH/staging/native/build/render.')
for path in (repo / 'scripts/ghosts-r7-reference-glove.py', boxing / 'fist-posed-hand-design-envelope.json', launch):
    print(hashlib.sha256(path.read_bytes()).hexdigest(), path)
