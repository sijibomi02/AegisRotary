# Engineering report · Drive-end bearing vibration

## Question and test conditions

Can a single peak in the vibration envelope distinguish a ball defect from an outer race defect? The four selected files each cover one bearing condition under the same nominal load. CWRU introduced single-point defects on a motor test stand. These are laboratory measurements, with no data from an operating petroleum facility.

| Parameter | Selection |
|---|---|
| Bearing | Drive-end SKF 6205-2RS JEM |
| Defect diameter | 0.007 in for each faulty record |
| Outer race location | 6 o'clock, in the load zone |
| Applied load | 0 hp |
| Speed | 1,796 rpm from the MAT fields, rather than the nominal 1,797 rpm on the catalogue page |
| Channel | X097_DE_time, X109_DE_time, X122_DE_time, X135_DE_time |
| Sample rate | 48,000 samples per second |
| Window | First 240,000 samples per record, 5 s |
| Units | Acceleration interpreted in g, where 1 g ≈ 9.81 m/s² |

The source files contain 976,153 drive-end samples in total. Equal-length comparisons use 960,000. These observations represent **four runs**, so the sample count cannot stand in for independent experiments.

## From sensor to measurement

1. Verify file checksums, read the drive-end channel and RPM, then reject short, flat or non-finite captures.
2. Subtract the sample mean. Compute RMS as the square root of the mean squared centred signal. Divide the absolute maximum by RMS for the crest factor.
3. Compute the analytic signal with a Hilbert transform and take its magnitude. This envelope captures changes in vibration amplitude. The study uses the full bandwidth without choosing a resonance band.
4. Remove the envelope mean, apply a symmetric Hann window and compute a real FFT. Divide twice the magnitude by the window sum for the positive, non-Nyquist frequencies used here.
5. Select the largest bin from 50 through 200 Hz inclusive. Five seconds give a bin spacing of 0.2 Hz. Restricting the band excludes the shaft fundamental but retains harmonics. Every recording has a largest bin, including the healthy one.

The time plot shows extrema in successive five-sample blocks over the first 100 ms. All reported measurements use the full five seconds. The CSV rounds results for display.

## Frequency cross-check

Shaft frequency = 1,796 / 60 = 29.933 Hz. CWRU lists outer and inner ring multipliers of 3.5848 and 5.4152 for this bearing.

| Record | Expected (Hz) | Observed peak (Hz) | Observed minus expected (Hz) |
|---|---:|---:|---:|
| Outer race | 107.305 | 107.6 | +0.295 |
| Inner race | 162.095 | 161.6 | −0.495 |

The race peaks agree approximately with the expected frequencies. A match can still be ambiguous. The ball recording also peaks at 107.6 Hz with amplitude 0.020852 g, compared with 1.170559 g in the outer race recording. The healthy record peaks at 119.6 Hz, close to four times shaft speed. A peak by itself is insufficient evidence for a maintenance decision.

## What the pump model assumes

The browser generates 4,096 synthetic samples at 4,096 Hz with seeded noise, shaft components and seven-vane passage. Imbalance adds a once-per-revolution component proportional to speed squared. Misalignment emphasizes twice shaft speed. A fixed outer race defect adds repeated, decaying 880 Hz bursts and a pass-frequency component. The bearing has eight balls, a ball-to-pitch diameter ratio of 0.20 and zero contact angle, giving 3.2 passes per shaft revolution. At 1,800 rpm this gives 96 Hz.

The model uses an illustrative load multiplier and user-controlled severity. Its raw FFT uses a periodic Hann window with 1 Hz bin spacing. The model tests expected signal patterns. It does not predict mechanical stresses, fault growth or fluid behaviour.

## Limits and next experiment

The study has one observation per condition, at one load, with an artificial defect size. Full-band envelopes can mix unrelated vibrations. Signal amplitude also depends on mounting, sensor sensitivity, load and speed.

A follow-up experiment should collect independent runs at several loads, compare resonance-band choices and quantify false alarms on healthy recordings. Split by bearing or experiment before making time windows, so adjacent segments of a single run cannot appear in both training and evaluation. Keep threshold selection separate from evaluation. Any plant deployment would require field validation and site-specific maintenance procedures.

## Primary sources

- [Apparatus and procedures](https://engineering.case.edu/bearingdatacenter/apparatus-and-procedures)
- [Bearing dimensions and defect frequency multipliers](https://engineering.case.edu/bearingdatacenter/bearing-information)
- [Normal baseline catalogue](https://engineering.case.edu/bearingdatacenter/normal-baseline-data)
- [48 kHz drive-end fault catalogue](https://engineering.case.edu/bearingdatacenter/48k-drive-end-bearing-fault-data)
