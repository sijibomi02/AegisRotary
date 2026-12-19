"""Offline signal checks, plus a regression check when the four MAT files are present."""
import csv
import unittest

import numpy as np

from analyze import COUNT, FS, LABELS, ROOT, analyze, recordings


class TestAnalysis(unittest.TestCase):
    def test_known_modulation(self):
        t = np.arange(COUNT) / FS
        carrier = np.sin(2 * np.pi * 4_000 * t)
        x = 3 + (1 + 0.4 * np.cos(2 * np.pi * 112 * t)) * carrier
        result, plots = analyze(x, 1796)
        self.assertEqual(result["peak_hz"], 112)
        self.assertAlmostEqual(result["peak_g"], 0.4, places=5)
        self.assertAlmostEqual(result["rms_g"], np.sqrt(0.54), places=5)
        self.assertEqual(len(plots["spectrum"]), 751)
        self.assertEqual(len(plots["minimum"]), 960)

    def test_invalid_input(self):
        for signal in [np.zeros(COUNT), np.ones(20), np.full(COUNT, np.nan)]:
            with self.assertRaises(ValueError):
                analyze(signal, 1796)

    def test_targets_follow_shaft_speed(self):
        x = np.random.default_rng(2).standard_normal(COUNT)
        metrics, _ = analyze(x, 1800)
        self.assertAlmostEqual(metrics["outer_target_hz"], 107.544)
        self.assertAlmostEqual(metrics["inner_target_hz"], 162.456)

    def test_recorded_results(self):
        with (ROOT / "results" / "summary.csv").open() as f:
            rows = {int(r["record"]): r for r in csv.DictReader(f)}
        self.assertEqual(set(rows), set(LABELS))
        self.assertEqual(rows[122]["peak_hz"], rows[135]["peak_hz"])
        self.assertGreater(float(rows[135]["peak_g"]), 50 * float(rows[122]["peak_g"]))

    @unittest.skipUnless(all((ROOT / "data" / f"{n}.mat").exists() for n in LABELS),
                         "Run python analyze.py --download for the CWRU regression test")
    def test_mat_files(self):
        expected = {97: (0.072669, 119.6), 109: (0.582982, 161.6),
                    122: (0.145869, 107.6), 135: (1.257862, 107.6)}
        for n, _, rpm, values in recordings(ROOT / "data", False):
            with self.subTest(record=n):
                self.assertEqual(rpm, 1796)
                row, _ = analyze(values, rpm)
                self.assertAlmostEqual(row["rms_g"], expected[n][0], places=5)
                self.assertEqual(row["peak_hz"], expected[n][1])


if __name__ == "__main__":
    unittest.main()
