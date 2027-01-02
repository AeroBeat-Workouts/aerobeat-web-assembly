"""Offline only: no synthesis dependencies, model access or audio."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import corpus


class CorpusTest(unittest.TestCase):
    def test_round_two_unchanged(self):
        preview = ''.join(json.dumps(r) + '\n' for r in corpus.plan())
        self.assertEqual(hashlib.sha256(preview.encode()).hexdigest(),
                         'd878ba35a6305e1baf06db9dbb0657b6cc60ca961ccfc76d3f8287cecf0f30e0')

    def test_fresh_preview(self):
        old = list(corpus.plan())
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'preview'
            subprocess.run([sys.executable, '-BS', corpus.__file__, out, '--fresh-test',
                            '--dry-run'], check=True)
            self.assertEqual(list(out.iterdir()), [out / 'preview.jsonl'])
            rows = [json.loads(line) for line in (out / 'preview.jsonl').read_text().splitlines()]
        self.assertEqual(rows, list(corpus.fresh_plan()))
        self.assertEqual({r['split'] for r in rows}, {'test'})
        self.assertEqual({r['voice'] for r in rows}, {'piper-4', 'piper-5', 'piper-6'})
        for key in ('id', 'path', 'text', 'speed'):
            self.assertFalse({r[key] for r in rows} & {r[key] for r in old})
        self.assertFalse({r['voice'] for r in rows} & {r['voice'] for r in old if r['split'] != 'test'})
        self.assertEqual(len({(r['voice'], r['text'], r['speed'], r['delivery']) for r in rows}), 900)
        for voice in corpus.SPLITS['test']:
            subset = [r for r in rows if r['voice'] == voice]
            self.assertEqual(Counter(r['label'] for r in subset),
                             dict(wake=60, combined=90, negative=105, command=45))
            commands = {r['text'] for r in subset if r['label'] == 'command'}
            self.assertEqual({r['text'] for r in subset if r['label'] == 'combined'},
                             {f'Hey Aero {c}.' for c in commands})

    def test_validation(self):
        group = dict(total=450, misses=45)
        val = dict(groups={'all': group}, recall=.9, falsePerHour=0, hours=1, falseWakes=0)
        candidate = dict(threshold=.5, val=val)
        self.assertTrue(corpus.validated(candidate))
        for change in (dict(hours=0), dict(falseWakes=1, falsePerHour=1),
                       dict(recall=float('nan')), dict(groups={}), dict(recall=.89)):
            self.assertFalse(corpus.validated(dict(candidate, val=dict(val, **change))))
        group['misses'] = 450
        val['recall'] = 0
        with tempfile.TemporaryDirectory() as tmp:
            report = Path(tmp) / 'failed.json'
            report.write_text(json.dumps(candidate))
            out = Path(tmp) / 'rejected'
            result = subprocess.run([sys.executable, '-BS', corpus.__file__, out, '--fresh-test',
                                     '--validation', report], capture_output=True, text=True)
            self.assertEqual(result.returncode, 2)
            self.assertIn('validation did not meet both wake targets', result.stderr)
            self.assertFalse(out.exists())


if __name__ == '__main__':
    unittest.main()
