#!/usr/bin/env python3
"""LOCAL ONLY: retarget the exact executed003 recipe; never connect or load B."""
from pathlib import Path
import ast
import hashlib
import subprocess

here = Path(__file__).resolve().parent
boxing = here.parent
repo = next(p for p in here.parents if (p / 'scripts/ghosts-r7-reference-glove.py').is_file())
old = (boxing / 'native-cleanup-003/executed-launch.sh').read_text()
old_header = '# ONE cleanup003 PREPARED ONLY; explicit parent GO after C003 physical return required.'
new_header = '# ONE cleanup004 PREPARED ONLY; Dec9 source pass1; separate parent GO and prior heavy FULL return required.'
old_guard = "(( $(date -d '2026-12-09T04:00:00Z' +%s)-$(date +%s) > 360 ))"
new_guard = "[[ $(date +%s) -ge $(date -d '2026-12-09T13:00:00Z' +%s) ]]\n(( $(date -d '2026-12-10T04:00:00Z' +%s)-$(date +%s) > 360 ))"
assert old.count(old_header) == old.count(old_guard) == 1
text = old.replace('cleanup-003', 'cleanup-004').replace(old_header, new_header).replace(old_guard, new_guard)
text = text.replace('--output /w/reference-glove-cleanup-004/cleanup-004',
                    '--cuff-variants --output /w/reference-glove-cleanup-004/cleanup-004')
launch = here / 'launch.sh'
if launch.exists():
    assert launch.read_text() == text, 'Never silently overwrite a different prepared recipe'
else:
    launch.write_text(text)
subprocess.run(['bash', '-n', str(launch)], check=True)
ast.parse(text.split("<<'PY'\n", 1)[1].rsplit('\nPY', 1)[0])
assert text.replace('--cuff-variants ', '').replace('cleanup-004', 'cleanup-003').replace(new_header, old_header).replace(new_guard, old_guard) == old
assert 'fist-hand-design-envelope.json' not in text
assert '2026-12-09T13:00:00Z' in text and '2026-12-10T04:00:00Z' in text
print('PREPARED ONLY: exact003 guards; namespace/header/Dec9 min-max plus APPROVED --cuff-variants. NO SSH/staging/native.')
for path in (repo / 'scripts/ghosts-r7-reference-glove.py', boxing / 'fist-posed-hand-design-envelope.json', launch):
    print(hashlib.sha256(path.read_bytes()).hexdigest(), path)
