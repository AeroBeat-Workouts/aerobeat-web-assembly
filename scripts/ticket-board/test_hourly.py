"""Exercise the actual shell runner against disposable local Git remotes."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

RUNNER = Path(__file__).with_name('run-hourly.sh')


class HourlyTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.remote = self.root / 'remote'
        self.state = self.root / 'state'
        self.source = self.state / 'source'
        self.git('init', '-b', 'main', str(self.remote))
        self.git('-C', str(self.remote), 'config', 'user.name', 'Runner Test')
        self.git('-C', str(self.remote), 'config', 'user.email', 'test@example.invalid')
        script = self.remote / 'scripts/ticket-board/sync.py'
        script.parent.mkdir(parents=True)
        script.write_text("print('{\"mirrored\": 1, \"repos\": 1}')\n")
        self.git('-C', str(self.remote), 'add', 'scripts/ticket-board/sync.py')
        self.git('-C', str(self.remote), 'commit', '-m', 'fixture')
        self.state.mkdir()
        self.git('clone', str(self.remote), str(self.source))

    def git(self, *args):
        return subprocess.run(['git', *args], check=True, capture_output=True, text=True)

    def run_hourly(self):
        return subprocess.run(['bash', str(RUNNER)], capture_output=True, text=True,
                              env={**os.environ, 'TICKET_BOARD_STATE': str(self.state)})

    def log(self):
        return next((self.state / 'logs').glob('sync-*.log')).read_text()

    def test_updates_from_remote_without_active_checkout(self):
        script = self.remote / 'scripts/ticket-board/sync.py'
        script.write_text("print('{\"mirrored\": 2, \"repos\": 1}')\n")
        self.git('-C', str(self.remote), 'commit', '-am', 'new source')
        result = self.run_hourly()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn('"mirrored": 2', self.log())
        self.assertEqual(self.git('-C', str(self.source), 'rev-parse', 'HEAD').stdout,
                         self.git('-C', str(self.remote), 'rev-parse', 'HEAD').stdout)

    def test_fetch_failure_logged_and_sync_not_run(self):
        self.git('-C', str(self.source), 'remote', 'set-url', 'origin', str(self.root / 'missing'))
        result = self.run_hourly()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('hourly runner failed', self.log())
        self.assertNotIn('"mirrored"', self.log())

    def test_dirty_source_preserved_and_sync_not_run(self):
        script = self.source / 'scripts/ticket-board/sync.py'
        script.write_text('local changes\n')
        self.assertNotEqual(self.run_hourly().returncode, 0)
        self.assertEqual(script.read_text(), 'local changes\n')
        self.assertIn('hourly runner failed', self.log())

    def test_repository_errors_are_nonzero(self):
        script = self.remote / 'scripts/ticket-board/sync.py'
        script.write_text("print('{\"mirrored\": 0, \"errors\": [\"assembly\"]}')\n")
        self.git('-C', str(self.remote), 'commit', '-am', 'failed sync fixture')
        self.assertNotEqual(self.run_hourly().returncode, 0)
        self.assertIn('reported repository errors', self.log())


if __name__ == '__main__':
    unittest.main()
