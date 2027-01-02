import json
import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory

from corpus import plan, fresh_plan
from train import (FORMAT, LENGTH, RATE, SAMPLES, STEP, STEPS, TIMING, detector,
                   frozen, read_manifest, targets)
from stream_check import triggers


class TimedWake(unittest.TestCase):
    def test_insertions(self):
        self.assertEqual(targets(None), [0] * STEPS)
        for phase in range(STEP):
            end = SAMPLES + STEP + phase
            labels = targets(end)
            hits = list(triggers(labels, .5))
            self.assertEqual(len(hits), 1)
            self.assertTrue(0 <= SAMPLES + hits[0]*STEP - end <= RATE // 4)
            first = 1 if phase == 0 else 2
            self.assertNotIn(1, labels[:first])
            self.assertEqual(labels[first], 1)
            self.assertEqual(labels[-1], 0)
            self.assertIn(-1, labels)

    def test_split(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'manifest.jsonl'
            training = [r for r in plan() if r['split'] != 'test']
            self.assertEqual(len(training), 3900)
            for fresh, rows in [(False, training), (True, list(fresh_plan()))]:
                path.write_text('\n'.join(map(json.dumps, rows)))
                self.assertEqual(read_manifest(path, fresh), rows)
                with self.assertRaises(ValueError):
                    read_manifest(path, not fresh)

    def test_freeze(self):
        val = dict(recall=.9, hours=1, falsePerHour=0, falseWakes=0,
                   groups=dict(all=dict(total=450, misses=45)))
        candidate = dict(format=FORMAT, timing=TIMING, val=val, threshold=.51, weights={'a': [1]})
        self.assertEqual(frozen(candidate), .51)
        for change in [dict(timing=dict(TIMING, step=640)), dict(weights={}),
                       dict(val=dict(val, recall=0)), dict(format='old')]:
            with self.assertRaises(SystemExit):
                frozen(candidate | change)

    @unittest.skipUnless(find_spec('torch') and find_spec('numpy'), 'requires training environment')
    def test_causal_and_round_trip(self):
        import torch
        torch.set_num_threads(2)
        model, logits, predict = detector('cpu')
        model.eval()
        audio = torch.randn(1, LENGTH)
        scores = logits(audio)
        self.assertEqual(scores.shape, (1, STEPS))
        for i in (0, 12, STEPS - 1):
            window = audio[:, i*STEP:i*STEP + SAMPLES]
            torch.testing.assert_close(logits(window)[:, 0], scores[:, i])
        weights = json.loads(json.dumps({k: v.tolist() for k, v in model.state_dict().items()}))
        restored, _, again = detector('cpu')
        restored.load_state_dict({k: torch.tensor(v) for k, v in weights.items()})
        restored.eval()
        self.assertEqual(predict(audio.numpy()[0]), again(audio.numpy()[0]))


if __name__ == '__main__':
    unittest.main()
