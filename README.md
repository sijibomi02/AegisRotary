# AegisRotary

**Can a vibration peak identify a bearing fault?** In this small experiment, two different defects produced their strongest envelope peak at **107.6 Hz**. The outer race record had about **56 times** the peak amplitude of the ball defect record. A frequency match alone would miss the distinction.

This project pairs a reproducible Python study of four Case Western Reserve University motor recordings with a browser simulator for exploring the vibration of a motor-driven pump. It is an engineering study for rotating equipment maintenance. All four experimental labels come from CWRU.

![Experimental dashboard showing the acceleration trace and envelope spectrum of a bearing with an outer race defect](docs/study.png)

## Explore in a minute

1. Select **Code → Download ZIP**, extract the folder and open **index.html** in a modern browser. The dashboard uses local files and needs no Python installation.
2. In **Bearing study**, enable **Use the same vertical scales**. Switch between **Outer race** and **Ball**. Compare both the frequency and the height of the strongest peak.
3. Switch to **Pump simulator**. Set 1,800 rpm. Compare **Imbalance** at 30 Hz with **Misalignment** at 60 Hz. Change speed and watch those peaks move.

The [CSV](results/summary.csv) contains the measurements, including crest factor, expected frequencies and peak amplitudes. See [the engineering report](docs/study.md) for assumptions, calculations, sources and limits.

## What the recordings show

Each row describes the first five seconds of a separate 48 kHz drive-end recording at 1,796 rpm and zero applied motor load. The peak search covers 50–200 Hz.

| CWRU file | Known condition | Acceleration RMS (g) | Envelope peak (Hz) | Peak amplitude (g) |
|---|---|---:|---:|---:|
| [97](https://engineering.case.edu/sites/default/files/97.mat) | Healthy | 0.0727 | 119.6 | 0.0216 |
| [109](https://engineering.case.edu/sites/default/files/109.mat) | Inner race | 0.5830 | 161.6 | 0.3408 |
| [122](https://engineering.case.edu/sites/default/files/122.mat) | Ball | 0.1459 | 107.6 | 0.0209 |
| [135](https://engineering.case.edu/sites/default/files/135.mat) | Outer race | 1.2579 | 107.6 | 1.1706 |

On a pump inspection route, this kind of comparison can help an engineer decide which signal deserves closer inspection. These four laboratory runs cannot establish alarm limits, predict remaining life or validate a fault classifier.

## Reproduce the study

Tested with Python 3.12. From the extracted project folder, create a virtual environment and install the pinned dependencies.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python analyze.py --download
python -m unittest -v
```

On Windows PowerShell, use `.venv\Scripts\Activate.ps1` instead of the `source` line.

The first analysis downloads about 15 MiB from CWRU and checks each file against [recordings.sha256](recordings.sha256). Run `python analyze.py` again to use cached files offline. If downloads are unavailable, save the four linked MAT files in `data/` under their original numeric names. Raw recordings stay outside Git.

The script writes [summary.csv](results/summary.csv) and the dashboard traces in [study.js](results/study.js). Refresh the browser after regeneration. Four tests run without the MAT files. A fifth test compares all four recordings to reference results when the files are present.

## Synthetic pump simulator

![Animated pump and motor schematic with synthetic vibration plots and an FFT](docs/simulator.png)

The [simulator](web/simulator.js) generates a one-second signal for each setting. Its eight-ball bearing has different geometry from the CWRU test bearing. The simulator displays acceleration in m/s² and a raw FFT. The experimental view displays acceleration in g and an envelope spectrum.

## Data credit

[Case Western Reserve University Bearing Data Center](https://engineering.case.edu/bearingdatacenter/download-data-file) supplied the laboratory recordings. The code computes the measurements locally. The simulated pump is a teaching model and has no connection to operating equipment.
