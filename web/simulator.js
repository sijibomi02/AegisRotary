(() => {
  const root = document.getElementById("ar-lab"),
    el = (id) => root.querySelector("#ar-" + id),
    buttons = Array.from(el("cases").children);
  const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  el("fins").innerHTML = rep(
    13,
    (i) =>
      '<rect x="66" width="125" y="' +
      (53 + 8.25 * i) +
      '" height="4.6" rx="2" fill="url(#ar-housing)"/>',
  );
  el("balls").innerHTML = rep(
    6,
    (i) =>
      '<circle cx="' +
      (331 + 11 * (i % 3)) +
      '" cy="' +
      (i < 3 ? 91 : 118) +
      '" r="5"/>',
  );
  el("blades").innerHTML = rep(
    7,
    (i) =>
      '<path transform="rotate(' +
      (360 * i) / 7 +
      ' 451 105)" d="M444 93Q422 79 445 62Q431 80 456 92Z"/>',
  );
  el("ring").innerHTML = rep(
    10,
    (i) =>
      '<use href="#ar-bolt" x="451" y="52" transform="rotate(' +
      i * 36 +
      ' 451 105)"/>',
  );
  el("cage").innerHTML = rep(
    8,
    (i) =>
      '<g transform="rotate(' +
      45 * i +
      ')"><circle cy="-48" r="9.4" fill="url(#ar-steel)"/><circle cx="-2" cy="-51" r="2.4" fill="var(--base)" stroke="none"/></g>',
  );
  el("slots").innerHTML = rep(6, (i) => '<path d="M256 0h5m16 0h5"/>');
  const slots = Array.from(el("slots").children),
    tau = 2 * Math.PI,
    N = 4096;
  let fault = 1,
    run = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    angle = 0,
    last = 0,
    hz = 30,
    s = 0.6,
    cur,
    base;
  function move() {
    const a = angle * 360;
    el("rotor").setAttribute("transform", "rotate(" + a + " 451 105)");
    el("hub").setAttribute("transform", "rotate(" + a + ")");
    el("cage").setAttribute("transform", "rotate(" + a * 0.4 + ")");
    el("hit").setAttribute(
      "opacity",
      Math.pow(Math.abs(Math.cos(Math.PI * 3.2 * angle)), 18) * s,
    );
    el("coupling").setAttribute(
      "transform",
      "translate(0 " +
        (fault === 2 ? 3 * s * Math.sin(2 * tau * angle) : 0) +
        ")",
    );
    slots.forEach((p, i) => {
      let x = tau * (angle + i / 6);
      p.setAttribute(
        "transform",
        "translate(0 " + (104.5 + 26 * Math.sin(x)) + ")",
      );
      p.setAttribute("opacity", Math.max(0, Math.cos(x)));
    });
  }
  function loop(t) {
    if (run && !root.closest("[hidden]")) {
      angle = (angle + (Math.min(70, t - last) * hz) / 60000) % 5;
      move();
    }
    last = t;
    if (root.isConnected) requestAnimationFrame(loop);
  }
  function spectrum(y) {
    let a = Float64Array.from(
        y,
        (v, i) => v * (0.5 - 0.5 * Math.cos((tau * i) / N)),
      ),
      b = new Float64Array(N);
    for (let i = 1, j = 0; i < N; i++) {
      let m = N >> 1;
      while (j & m) {
        j ^= m;
        m >>= 1;
      }
      j ^= m;
      if (i < j) {
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
    }
    for (let width = 2; width <= N; width *= 2) {
      const half = width / 2;
      for (let k = 0; k < half; k++) {
        let c = Math.cos((tau * k) / width),
          d = -Math.sin((tau * k) / width);
        for (let i = k; i < N; i += width) {
          let j = i + half,
            u = c * a[j] - d * b[j],
            v = d * a[j] + c * b[j];
          a[j] = a[i] - u;
          b[j] = b[i] - v;
          a[i] += u;
          b[i] += v;
        }
      }
    }
    return Float64Array.from(
      a.slice(0, N / 2),
      (v, i) => (Math.hypot(v, b[i]) * (i ? 4 : 2)) / N,
    );
  }
  function model(mode) {
    const v = hz / 30,
      L = 0.65 + (0.55 * el("load").value) / 100;
    let seed = 8712,
      sum = 0,
      peak = 0,
      y = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / N,
        w = tau * hz * t;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      let z =
        0.22 * v * Math.sin(w) +
        0.07 * v * Math.cos(2 * w) +
        0.045 * Math.sin(7 * w) +
        0.1 * (seed / 4294967296 - 0.5);
      if (mode === 1) z += 2.4 * s * v * v * Math.sin(w);
      if (mode === 2)
        z +=
          s *
          v *
          (0.65 * Math.sin(w) + 2.1 * Math.cos(2 * w) + 0.55 * Math.sin(3 * w));
      if (mode === 3) {
        const bp = 3.2 * hz,
          age = ((t * bp) % 1) / bp;
        z +=
          s *
          (0.62 * Math.cos(tau * bp * t) +
            7 * Math.exp(-age * 850) * Math.sin(tau * 880 * age));
      }
      y[i] = z * L;
      sum += y[i] ** 2;
      peak = Math.max(peak, Math.abs(y[i]));
    }
    const fft = spectrum(y),
      rms = Math.sqrt(sum / N);
    return { y, fft, rms, peak, bin: fft.indexOf(Math.max(...fft)) };
  }
  function plot(freq) {
    const svg = el(freq ? "spec" : "wave"),
      w = svg.clientWidth,
      h = 176,
      left = 40,
      right = w - 15,
      top = 12,
      bt = 147;
    if (w < 110) return;
    const end = +(freq ? el("band") : el("window")).value,
      scale = freq ? 1 : 1000 / N,
      n = Math.floor(end / scale);
    const data = freq ? cur.fft : cur.y,
      ref = freq ? base.fft : base.y,
      show = el("compare").checked;
    let peak = 0,
      loc = 0;
    for (let i = 0; i <= n && i < N; i++)
      if (Math.abs(data[i]) > peak) {
        peak = Math.abs(data[i]);
        loc = i;
      }
    const lim =
        [0.25, 0.5, 1, 2, 4, 6, 8, 12, 16].find((x) => x > peak * 1.04) || 20,
      lo = freq ? 0 : -lim;
    const X = (i) => left + ((i * scale) / end) * (right - left),
      Y = (v) => bt - ((v - lo) / (lim - lo)) * (bt - top);
    let out = "",
      ticks = w < 280 ? 2 : end === 250 ? 5 : 4;
    for (let i = 0; i <= 4; i++) {
      let v = lo + (i * (lim - lo)) / 4,
        y = Y(v);
      out +=
        '<path d="M' +
        left +
        " " +
        y +
        "H" +
        right +
        '" stroke="' +
        (v === 0 ? "var(--line)" : "var(--grid)") +
        '"/><text x="' +
        (left - 6) +
        '" y="' +
        (y + 4) +
        '" text-anchor="end">' +
        +v.toFixed(3) +
        "</text>";
    }
    for (let i = 0; i <= ticks; i++) {
      let x = left + (i * (right - left)) / ticks;
      out +=
        '<path d="M' +
        x +
        " " +
        top +
        "V" +
        bt +
        '" stroke="var(--grid)"/><text x="' +
        x +
        '" y="165" text-anchor="' +
        (i === ticks ? "end" : "middle") +
        '">' +
        (end * i) / ticks +
        (i === ticks ? (freq ? " Hz" : " ms") : "") +
        "</text>";
    }
    function line(arr, refLine) {
      let d = "";
      for (let i = 0; i <= n && i < arr.length; i++)
        d += (i ? "L" : "M") + X(i).toFixed(2) + " " + Y(arr[i]).toFixed(2);
      return (
        '<path d="' +
        d +
        '" fill="none" stroke="' +
        (refLine ? "var(--line)" : "var(--a)") +
        '" stroke-width="' +
        (refLine ? "1.6" : "1.45") +
        '" ' +
        (refLine ? 'stroke-dasharray="4 3"' : "") +
        "/>"
      );
    }
    out += line(data, false);
    if (show) out += line(ref, true);
    svg.innerHTML =
      '<g font-size="11" fill="var(--ink)">' +
      out +
      '</g><path stroke="var(--line)" stroke-dasharray="2 3"/><circle r="3.4" fill="var(--a)"/>';
    function read(i, hover) {
      const x = X(i),
        y = Y(data[i]);
      svg.lastChild.setAttribute("cx", x);
      svg.lastChild.setAttribute("cy", y);
      svg.lastChild.previousSibling.setAttribute(
        "d",
        "M" + x + " " + top + "V" + bt,
      );
      el(freq ? "sread" : "wread").textContent =
        (hover ? "" : "Peak · ") +
        (i * scale).toFixed(freq ? 0 : 2) +
        (freq ? " Hz" : " ms") +
        "  ·  " +
        data[i].toFixed(3) +
        " m/s²" +
        (show && hover ? "  /  " + ref[i].toFixed(3) : "");
    }
    svg.onpointermove = svg.onpointerdown = (e) => {
      const i = Math.round(
        (((e.clientX - svg.getBoundingClientRect().left - left) /
          (right - left)) *
          end) /
          scale,
      );
      read(Math.max(0, Math.min(n, i, data.length - 1)), true);
    };
    svg.onpointerleave = () => read(loc, false);
    read(loc, false);
  }
  function plots() {
    plot(false);
    plot(true);
  }
  function update() {
    hz = el("rpm").value / 60;
    s = fault ? el("sev").value / 100 : 0;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === fault));
    el("sev").disabled = !fault;
    el("sevV").textContent = Math.round(100 * s) + "%";
    el("rpmV").textContent = el("rpm").value + " rpm";
    el("loadV").textContent = el("load").value + "%";
    el("mass").style.display = fault === 1 && s ? "" : "none";
    el("mass").setAttribute("r", 3 + s * 6);
    el("pit").style.display = fault === 3 && s ? "" : "none";
    el("flex").setAttribute(
      "fill",
      fault === 2 && s ? "var(--b)" : "var(--rim)",
    );
    el("focus").textContent = !s
      ? "Reference condition"
      : [
          "",
          "Offset mass · 1×",
          "Coupling offset · 2×",
          "Outer race impacts · 3.2×",
        ][fault];
    el("bp").textContent = "Pass rate " + (3.2 * hz).toFixed(1) + " Hz";
    el("play").textContent = run ? "Pause motion" : "Play motion";
    base = model(0);
    cur = fault ? model(fault) : base;
    el("hz").textContent = hz + " Hz";
    el("rms").textContent = cur.rms.toFixed(3) + " m/s²";
    el("cf").textContent = (cur.peak / cur.rms).toFixed(2);
    el("max").textContent = cur.bin + " Hz";
    el("orders").innerHTML = [
      ["Shaft · 1×", 1],
      ["Shaft · 2×", 2],
      ["Outer race", 3.2],
      ["Vanes · 7×", 7],
    ]
      .map(([label, k]) => {
        const i = Math.round(k * hz);
        return (
          "<tr><td>" +
          label +
          '</td><td class="text-end">' +
          (hz * k).toFixed(1) +
          '</td><td class="text-end">' +
          cur.fft[i].toFixed(3) +
          '</td><td class="text-end">' +
          base.fft[i].toFixed(3) +
          "</td></tr>"
        );
      })
      .join("");
    move();
    plots();
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        fault = i;
        update();
      }),
  );
  el("play").onclick = () => {
    run = !run;
    update();
  };
  root.querySelectorAll("input,select").forEach((input) => {
    input.oninput = update;
  });
  update();
  new ResizeObserver(plots).observe(root);
  requestAnimationFrame(loop);
})();
