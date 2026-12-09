#!/usr/bin/env python3
"""LOCAL preparation only. Never connects to or starts Spark B.

Reuse the frozen executed002 launch verbatim except fresh003 namespace,
final corrected fixture filename and header. Parent explicit native GO required.
"""
from pathlib import Path
import ast
import subprocess

here = Path(__file__).resolve().parent
boxing = here.parent
repo = next(p for p in here.parents if (p / 'scripts/ghosts-r7-reference-glove.py').is_file())
old = (boxing / 'native-cleanup-002/launch.sh').read_text()
text = old.replace('cleanup-002', 'cleanup-003').replace(
    'fist-hand-design-envelope.json', 'fist-posed-hand-design-envelope.json').replace(
    '# ONE cleanup002 released by parent after Saber004 physical return.',
    '# ONE cleanup003 PREPARED ONLY; explicit parent GO after C003 physical return required.')
assert text != old
launch = here / 'launch.sh'
assert not launch.exists(), 'Do not overwrite an already prepared recipe'
launch.write_text(text)
subprocess.run(['bash', '-n', str(launch)], check=True)
python_body = text.split("<<'PY'\n", 1)[1].rsplit('\nPY', 1)[0]
ast.parse(python_body)
assert 'fist-hand-design-envelope.json' not in text
assert 'cleanup-002' not in text
print('LOCAL ONLY prepared exact002 guards with003 namespace/final3577 input; no SSH/native/staging.')
print(launch)
