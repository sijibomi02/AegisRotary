(() => {
  const byId = (id) => document.getElementById(id);
  const records = window.study;
  const notes = [
    [
      "A healthy bearing still vibrates",
      "Use this recording as a baseline at the same shaft speed and load. A peak in the spectrum alone does not establish a defect.",
    ],
    [
      "The inner race peak is close to the expected frequency",
      "The strongest envelope peak falls about 0.5 Hz below the 162.1 Hz inner race target. The agreement supports the laboratory label. More operating conditions would help test how consistently it holds.",
    ],
    [
      "Two different faults share a peak",
      "The ball and outer race records both peak at 107.6 Hz. Compare their amplitudes with the same vertical scales. Classifying by frequency alone would confuse these cases.",
    ],
    [
      "The outer race peak is close to 107.3 Hz",
      "The measured peak sits within 0.3 Hz of the expected outer race frequency. Select Ball and compare the peak heights. Both recordings peak at 107.6 Hz, even though the defects are different.",
    ],
  ];
  let selected = 3;

  function displayTab(panel) {
    for (const name of ["study", "sim"]) {
      byId(name + "Panel").hidden = name !== panel;
      byId(name + "Tab").setAttribute("aria-pressed", name === panel);
    }
  }
  for (const panel of ["study", "sim"])
    byId(panel + "Tab").onclick = () => displayTab(panel);
  records.forEach((r, i) => {
    const button = document.createElement("button");
    button.innerHTML =
      "<i>RUN " +
      String(r.record).padStart(3, "0") +
      "</i><b>" +
      r.condition +
      "</b><span>" +
      r.rms_g.toFixed(4) +
      " g RMS</span>";
    button.onclick = () => {
      selected = i;
      render();
    };
    byId("cases").append(button);
  });

  function draw(svg, r, isSpectrum) {
    const w = svg.clientWidth;
    if (w < 100) return;
    const left = 49,
      right = w - 14,
      top = 33,
      bottom = 189;
    const scaleData = byId("fixed").checked ? records : [r];
    const high = Math.max(
      ...scaleData.map((d) =>
        isSpectrum
          ? Math.max(...d.spectrum)
          : Math.max(...d.maximum, -Math.min(...d.minimum)),
      ),
    );
    const bound = Number((high * 1.1).toPrecision(2));
    const lower = isSpectrum ? 0 : -bound;
    const x = (f) =>
      left + (right - left) * (isSpectrum ? (f - 50) / 150 : f / 100);
    const y = (v) => bottom - ((bottom - top) * (v - lower)) / (bound - lower);
    const line = (a, b, c, d) => "M" + a + " " + b + "L" + c + " " + d;
    let out = "";
    const ticks = w < 350 ? 2 : 4;
    for (let i = 0; i <= ticks; i++) {
      const v = lower + ((bound - lower) * i) / ticks;
      out +=
        '<path d="' +
        line(left, y(v), right, y(v)) +
        '" stroke="#dae5e4"/><text text-anchor="end" x="' +
        (left - 6) +
        '" y="' +
        (y(v) + 4) +
        '">' +
        Number(v.toPrecision(3)) +
        "</text>";
    }
    for (const v of isSpectrum ? [50, 100, 150, 200] : [0, 25, 50, 75, 100]) {
      const last = v === (isSpectrum ? 200 : 100);
      out +=
        '<text x="' +
        x(v) +
        '" y="211" text-anchor="' +
        (last ? "end" : "middle") +
        '">' +
        v +
        (last ? (isSpectrum ? " Hz" : " ms") : "") +
        "</text>";
    }
    let path = "";
    if (isSpectrum) {
      for (const [name, f] of [
        ["Outer", r.outer_target_hz],
        ["Inner", r.inner_target_hz],
      ]) {
        out +=
          '<path d="' +
          line(x(f), top, x(f), bottom) +
          '" stroke="#ba5b0d" stroke-dasharray="4 3"/><text fill="#994508" x="' +
          x(f) +
          '" y="21" text-anchor="middle">' +
          name +
          " " +
          f.toFixed(1) +
          "</text>";
      }
      r.spectrum.forEach(
        (v, i) => (path += (i ? "L" : "M") + x(50 + i * 0.2) + " " + y(v)),
      );
      out +=
        '<circle cx="' +
        x(r.peak_hz) +
        '" cy="' +
        y(r.peak_g) +
        '" r="4" fill="#0c6f66"/>';
    } else {
      // Each vertical segment is the full range within five consecutive samples.
      r.minimum.forEach((v, i) => {
        const xx = x((100 * (i + 0.5)) / r.minimum.length);
        path += line(xx, y(v), xx, y(r.maximum[i]));
      });
    }
    svg.innerHTML =
      '<g fill="#51686b" font-size="11">' +
      out +
      '</g><path fill="none" stroke="#087c70" stroke-width="' +
      (isSpectrum ? 1.6 : 1) +
      '" d="' +
      path +
      '"/>';
    svg.setAttribute(
      "aria-label",
      r.condition +
        (isSpectrum
          ? " envelope peak " + r.peak_hz + " hertz"
          : " acceleration, " + r.rms_g + " g RMS"),
    );
  }
  function render() {
    const r = records[selected];
    Array.from(byId("cases").children).forEach((b, i) =>
      b.setAttribute("aria-pressed", i === selected),
    );
    draw(byId("trace"), r, false);
    draw(byId("envelope"), r, true);
    byId("rms").textContent =
      r.rms_g.toFixed(4) +
      " g · " +
      (r.rms_g / records[0].rms_g).toFixed(1) +
      "× healthy";
    byId("peak").textContent =
      r.peak_hz.toFixed(1) + " Hz · " + r.peak_g.toFixed(4) + " g";
    byId("source").href =
      "https://engineering.case.edu/sites/default/files/" + r.record + ".mat";
    [byId("finding").textContent, byId("interpretation").textContent] =
      notes[selected];
  }
  byId("fixed").onchange = render;
  new ResizeObserver(render).observe(byId("trace"));
  render();
})();
