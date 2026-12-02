"""Regression checks for issue discovery with stale GitHub lists."""
import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("board_sync", Path(__file__).with_name("sync.py"))
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


class DiscoveryTests(unittest.TestCase):
    bead = {"id": "repo-test", "external_ref": "gh-repo#232"}

    def issue(self, number=232, bid="repo-test"):
        return {"number": number, "body": f"<!-- bead:{bid} -->", "node_id": "I_original",
                "id": 123, "html_url": "https://github.com/org/repo/issues/232"}

    def listing(self, items):
        return patch.object(sync, "run", return_value=SimpleNamespace(stdout=json.dumps(items)))

    def test_missing_linked_issue_is_read_directly(self):
        with self.listing([]), patch.object(sync, "gh_api", return_value=self.issue()) as api:
            result = sync.existing_issues("repo", [self.bead])
        self.assertEqual(result["repo-test"]["number"], 232)
        self.assertEqual(result["repo-test"]["id"], "I_original")
        api.assert_called_once_with(f"repos/{sync.ORG}/repo/issues/232")

    def test_backlink_wins_over_duplicate_list_entry(self):
        with self.listing([self.issue(236)]), patch.object(sync, "gh_api", return_value=self.issue()):
            self.assertEqual(sync.existing_issues("repo", [self.bead])["repo-test"]["number"], 232)

    def test_wrong_marker_stops_repository(self):
        with self.listing([]), patch.object(sync, "gh_api", return_value=self.issue(bid="other")):
            with self.assertRaisesRegex(RuntimeError, "does not match"):
                sync.existing_issues("repo", [self.bead])

    def test_discovery_failure_is_not_empty_success(self):
        with patch.object(sync, "run", side_effect=RuntimeError("discovery failed")):
            with self.assertRaisesRegex(RuntimeError, "discovery failed"):
                sync.existing_issues("repo", [self.bead])

    def test_direct_read_failure_is_not_permission_to_create(self):
        with self.listing([]), patch.object(sync, "gh_api", side_effect=RuntimeError("404")):
            with self.assertRaisesRegex(RuntimeError, "404"):
                sync.existing_issues("repo", [self.bead])

    def test_no_backlink_uses_oldest_duplicate(self):
        with self.listing([self.issue(236), self.issue(232)]):
            self.assertEqual(sync.existing_issues("repo")["repo-test"]["number"], 232)


if __name__ == "__main__":
    unittest.main()
