"""Synthetic unit regressions, not production anatomy/reference acceptance."""
import contextlib
import io
import json
from pathlib import Path
import runpy
import tempfile
import unittest

from PIL import Image, ImageDraw

MODULE = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/ghosts-silhouette-metrics.py"))


def mask(box=(100, 100, 199, 199)):
    image = Image.new("L", (1024, 1024))
    if box:
        ImageDraw.Draw(image).rectangle(box, fill=255)
    return image


class SilhouetteMetricsTest(unittest.TestCase):
    def score(self, reference, actual):
        rgb = Image.new("RGB", (1024, 1024))
        return MODULE["compare"](rgb, rgb, reference, actual)

    def test_identity(self):
        result = self.score(mask(), mask())
        self.assertEqual(result["silhouette"]["whole"]["iou"], 1)
        self.assertEqual(result["silhouette"]["whole"]["xor_pixels"], 0)
        self.assertTrue(result["silhouette_gate"]["pass"])
        self.assertIsNone(result["both_gate"]["pass"])

    def test_translated(self):
        result = MODULE["mask_metrics"](mask(), mask((110, 100, 209, 199)))["whole"]
        self.assertEqual(result["intersection_pixels"], 9000)
        self.assertEqual(result["union_pixels"], 11000)
        self.assertAlmostEqual(result["iou"], 9 / 11)
        self.assertEqual(result["missing_pixels"], 1000)
        self.assertEqual(result["extra_pixels"], 1000)
        self.assertEqual(result["xor_pixels"], 2000)

    def test_disjoint(self):
        result = self.score(mask(), mask((400, 100, 499, 199)))
        self.assertEqual(result["silhouette"]["whole"]["iou"], 0)
        self.assertEqual(result["silhouette"]["whole"]["xor_pixels"], 20000)
        self.assertFalse(result["silhouette_gate"]["pass"])

    def test_per_limb_regression_not_hidden_by_large_torso(self):
        reference = mask((200, 200, 699, 699))
        ImageDraw.Draw(reference).rectangle((100, 200, 149, 299), fill=255)
        actual = mask((200, 200, 699, 699))
        regions = {"left_arm": [100, 200, 150, 300], "torso": [200, 200, 700, 700],
                   "right_arm": [700, 200, 750, 300]}
        result = MODULE["mask_metrics"](reference, actual, regions)
        self.assertGreater(result["whole"]["iou"], .90)
        self.assertEqual(result["regions"]["left_arm"]["iou"], 0)
        self.assertEqual(result["regions"]["left_arm"]["xor_pixels"], 5000)
        self.assertEqual(result["regions"]["torso"]["iou"], 1)
        self.assertEqual(result["regions"]["right_arm"]["union_pixels"], 0)

    def test_threshold_inclusive(self):
        self.assertTrue(self.score(mask(), mask((100, 100, 189, 199)))["silhouette_gate"]["pass"])
        self.assertFalse(self.score(mask(), mask((100, 100, 188, 199)))["silhouette_gate"]["pass"])

    def test_both_gate_requires_both_states(self):
        good = self.score(mask(), mask())
        bad = self.score(mask(), mask((400, 100, 499, 199)))
        gate = MODULE["both_gate"]
        self.assertTrue(gate(good, good)["pass"])
        self.assertFalse(gate(good, bad)["pass"])
        self.assertFalse(gate(bad, good)["pass"])
        self.assertFalse(gate(bad, bad)["pass"])

    def test_empty_masks_do_not_pass_gate(self):
        result = self.score(mask(None), mask(None))
        self.assertEqual(result["silhouette"]["whole"]["iou"], 1)
        self.assertFalse(result["silhouette_gate"]["pass"])

    def test_binary_modes(self):
        for mode in ("1", "L", "RGB", "RGBA"):
            with self.subTest(mode=mode):
                converted = MODULE["validate_mask"](mask().convert(mode))
                self.assertEqual(converted.tobytes(), mask().tobytes())

    def test_nonbinary_rejected_without_threshold(self):
        for image, value in [(mask(), 1), (mask(), 254),
                             (mask().convert("RGB"), (255, 0, 0)),
                             (mask().convert("RGBA"), (0, 0, 0, 0))]:
            image.putpixel((0, 0), value)
            with self.subTest(value=value), self.assertRaises(ValueError):
                MODULE["validate_mask"](image)
        with self.assertRaises(ValueError):
            MODULE["validate_mask"](mask().convert("P"))

    def test_dimensions_not_resized(self):
        for size in ((512, 512), (1024, 1023), (2048, 2048)):
            with self.subTest(size=size), self.assertRaises(ValueError):
                MODULE["mask_metrics"](Image.new("L", size), mask())
        with self.assertRaises(ValueError):
            MODULE["rgb_metrics"](Image.new("RGB", (512, 512)), Image.new("RGB", (1024, 1024)))

    def test_region_validation(self):
        for regions in ([], {"arm": [0, 0, 1025, 10]}, {"arm": [2, 0, 2, 10]},
                        {"arm": [0, 0, 1.5, 10]}, {"": [0, 0, 2, 10]},
                        {"arm": [False, 0, 2, 10]}):
            with self.subTest(regions=regions), self.assertRaises(ValueError):
                MODULE["validate_regions"](regions)

    def test_rgb_numeric_advisory(self):
        reference = Image.new("RGB", (1024, 1024))
        actual = reference.copy()
        actual.putpixel((0, 0), (255, 0, 0))
        result = MODULE["rgb_metrics"](reference, actual)
        self.assertTrue(result["advisory"])
        self.assertEqual(result["pixel_delta_count"], 1)
        self.assertEqual(result["pixel_delta_ratio"], 1 / 1024**2)
        self.assertAlmostEqual(result["rgb_mae"], 255 / (3 * 1024**2))
        self.assertAlmostEqual(result["rgb_mae_normalized"], 1 / (3 * 1024**2))

    def test_cli_artifacts_and_bytecopies(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            reference = Image.new("RGB", (1024, 1024), (20, 30, 40))
            actual = Image.new("RGB", (1024, 1024), (40, 50, 60))
            for name, image in (("ref", reference), ("act", actual),
                                ("ref-mask", mask()), ("act-mask", mask((110, 100, 209, 199)))):
                image.save(root / f"{name}.png")
            (root / "regions.json").write_text(json.dumps({"arm": [100, 100, 210, 200]}))
            argv = ["--reference", str(root / "ref.png"), "--actual", str(root / "act.png"),
                    "--reference-mask", str(root / "ref-mask.png"),
                    "--actual-mask", str(root / "act-mask.png"),
                    "--regions", str(root / "regions.json"), "--out", str(root / "out")]
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(MODULE["main"](argv), 0)
            out = root / "out"
            self.assertEqual({p.name for p in out.iterdir()}, {"reference.png", "real.png", "diff.png",
                             "composite.png", "reference-mask.png", "actual-mask.png", "score.json"})
            for source, destination in (("ref", "reference"), ("act", "real"),
                                        ("ref-mask", "reference-mask"), ("act-mask", "actual-mask")):
                self.assertEqual((root / f"{source}.png").read_bytes(), (out / f"{destination}.png").read_bytes())
            with Image.open(out / "diff.png") as diff:
                self.assertEqual(diff.size, (1024, 1024))
                self.assertEqual(diff.getpixel((100, 100)), (255, 0, 0))
                self.assertEqual(diff.getpixel((205, 100)), (0, 0, 255))
                self.assertEqual(diff.getpixel((115, 100)), (0, 0, 0))
            with Image.open(out / "composite.png") as composite:
                self.assertEqual(composite.getpixel((0, 0)), (30, 40, 50))
            result = json.loads((out / "score.json").read_text())
            self.assertEqual(result["schema"], "ghosts-silhouette-metrics/v1")
            self.assertFalse(result["parity"]["dpr_verified"])
            self.assertEqual(result["silhouette"]["regions"]["arm"]["xor_pixels"], 2000)
            self.assertIsNone(result["both_gate"]["pass"])

    def test_input_output_alias_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / "reference.png"
            mask().save(path)
            original = path.read_bytes()
            with self.assertRaises(ValueError):
                MODULE["write_artifacts"](path, path, path, path, root)
            self.assertEqual(path.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
