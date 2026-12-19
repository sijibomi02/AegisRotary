"""Reproduce the AegisRotary CWRU drive-end measurement study."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from scipy.io import loadmat
from scipy.signal import hilbert

ROOT = Path(__file__).resolve().parent
BASE = "https://engineering.case.edu/sites/default/files/"
LABELS = {97: "Healthy", 109: "Inner race", 122: "Ball", 135: "Outer race"}
FS = 48_000
SECONDS = 5
COUNT = FS * SECONDS


def recordings(folder, download):
    manifest = (ROOT / "recordings.sha256").read_text().splitlines()
    hashes = {name: digest for digest, name in map(str.split, manifest)}
    for number, label in LABELS.items():
        path = folder / f"{number}.mat"
        if path.exists():
            raw = path.read_bytes()
        elif download:
            print("Downloading", path.name)
            with urlopen(BASE + path.name, timeout=45) as response:
                raw = response.read()
        else:
            raise FileNotFoundError(f"{path} missing. Run python analyze.py --download")
        if hashlib.sha256(raw).hexdigest() != hashes[path.name]:
            raise ValueError(f"Unexpected contents of {path.name}. Check the source file.")
        if not path.exists():
            folder.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)

        mat = loadmat(path, squeeze_me=True)
        prefix = f"X{number:03d}"
        signal = mat[prefix + "_DE_time"]
        rpm = int(mat[prefix + "RPM"])
        yield number, label, rpm, signal


def analyze(samples, rpm):
    """Measure centred RMS and the strongest envelope bin in 50–200 Hz."""
    x = np.asarray(samples, dtype=float)[:COUNT]
    if x.shape != (COUNT,) or not np.isfinite(x).all() or rpm <= 0:
        raise ValueError("Expected five seconds of finite, single-channel data and positive RPM")
    x = x - x.mean()
    rms = float(np.sqrt(np.mean(x ** 2)))
    if rms == 0:
        raise ValueError("Flat signal")

    envelope = np.abs(hilbert(x))
    window = np.hanning(COUNT)
    spectrum = 2 * np.abs(np.fft.rfft((envelope - envelope.mean()) * window)) / window.sum()
    low, high = 50 * SECONDS, 200 * SECONDS
    band = spectrum[low:high + 1]
    peak = int(np.argmax(band))
    metrics = {
        "rpm": rpm,
        "rms_g": round(rms, 6),
        "crest_factor": round(float(np.max(np.abs(x))) / rms, 3),
        "peak_hz": (low + peak) / SECONDS,
        "peak_g": round(float(band[peak]), 6),
        "outer_target_hz": round(rpm / 60 * 3.5848, 3),
        "inner_target_hz": round(rpm / 60 * 5.4152, 3),
    }
    # Preserve short bursts on a small screen using one min/max pair per block
    # (here 5 samples per bin, exactly 1/9600 s).
    blocks = x[:4800].reshape(-1, 5)
    traces = {
        "minimum": blocks.min(axis=1).round(5).tolist(),
        "maximum": blocks.max(axis=1).round(5).tolist(),
        "spectrum": band.round(7).tolist(),
    }
    return metrics, traces


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Fetch missing CWRU files")
    parser.add_argument("--data", type=Path, default=ROOT / "data")
    args = parser.parse_args()
    rows, dashboard = [], []
    for number, label, rpm, values in recordings(args.data, args.download):
        metrics, plots = analyze(values, rpm)
        row = {"record": number, "condition": label, **metrics}
        rows.append(row)
        dashboard.append({**row, **plots})
        print(label, metrics["rms_g"], "g RMS,", metrics["peak_hz"], "Hz")
    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    with (out / "summary.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    # A local script lets the dashboard open directly from disk, without a server.
    (out / "study.js").write_text("window.study = " + json.dumps(dashboard) + ";\n")


if __name__ == "__main__":
    main()
