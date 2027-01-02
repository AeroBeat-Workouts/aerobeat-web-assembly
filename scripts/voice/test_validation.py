"""Offline test of the actual validation stop, without training or speech."""
import unittest

from stream_trial import RATE, STEP, choose, report


def scores(hits, false_score=0):
    positives = [('speaker', 'wake', 9, RATE // 4, RATE, [0.8, 0.8] if i < hits else [0, 0])
                 for i in range(10)]
    negatives = [0] * (3600 * RATE // STEP)
    negatives[:2] = [false_score] * 2
    return positives, negatives


class ValidationStop(unittest.TestCase):
    def test_silent(self):
        with self.assertRaisesRegex(SystemExit, 'STOP'):
            choose(scores(0))

    def test_only_eighty_percent(self):
        with self.assertRaisesRegex(SystemExit, 'STOP'):
            choose(scores(8))

    def test_one_false_per_hour_or_silence(self):
        with self.assertRaisesRegex(SystemExit, 'STOP'):
            choose(scores(10, .8))

    def test_same_threshold_meets_both_targets(self):
        data = scores(9, .5)
        threshold = choose(data)
        self.assertEqual(threshold, .51)
        metrics = report(data, threshold)
        self.assertEqual(metrics['recall'], .9)
        self.assertEqual(metrics['falsePerHour'], 0)


if __name__ == '__main__':
    unittest.main()
