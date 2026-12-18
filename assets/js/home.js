/* =====================================================================
   assets/js/home.js — dashboard: live previews, topic filter, search,
   coverage matrix and per-page chart. Vanilla JS on top of stats.js,
   charts.js and ui.js. Every preview is computed in the browser from a
   fixed seed, so it is a small, reproducible version of the page's model.
   ===================================================================== */
(function (H) {
  "use strict";
  const W = 320, HH = 120, PAD = 10;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const lin = (a0, a1, b0, b1) => v => b0 + (v - a0) / (a1 - a0 || 1) * (b1 - b0);
  const path = (pts, sx, sy) => pts.map((p, i) => (i ? "L" : "M") + sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1)).join("");
  const svg = (body, label) => `<svg viewBox="0 0 ${W} ${HH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}">${body}</svg>`;
  const line = (d, col, w = 1.6, extra = "") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" ${extra}/>`;
  const range = (a, f) => { let lo = Infinity, hi = -Infinity; for (const v of a) { const x = f ? f(v) : v; if (x < lo) lo = x; if (x > hi) hi = x; } return [lo, hi]; };
  const betaPdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + H.lnGamma(a + b) - H.lnGamma(a) - H.lnGamma(b));

  // ---------- canvas helper (device-pixel-ratio aware, theme aware) ----------
  function canvasPreview(el, draw) {
    const cv = document.createElement("canvas"); el.appendChild(cv);
    const render = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width) return;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
      draw(ctx, r.width, r.height);
    };
    render();
    if (typeof ResizeObserver === "function") new ResizeObserver(render).observe(el);
    document.addEventListener("themechange", render);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render);
  }

  const PREVIEWS = {
    // HW 1.1 — the 17 affine points of y² = x³ + 7 over F₁₇ (plus the point at infinity), on the 17×17 grid
    "01-1"(el) {
      const p = 17, pts = [];
      for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y) % p === (x * x * x + 7) % p) pts.push([x, y]);
      canvasPreview(el, (ctx, w, h) => {
        const s = Math.min((w - 2 * PAD) / p, (h - 2 * PAD) / p), ox = (w - s * p) / 2, oy = (h - s * p) / 2;
        ctx.strokeStyle = css("--grid"); ctx.lineWidth = 1;
        for (let i = 0; i <= p; i++) { ctx.beginPath(); ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + p * s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + p * s, oy + i * s); ctx.stroke(); }
        ctx.fillStyle = css("--s1");
        for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(ox + (x + 0.5) * s, oy + (p - y - 0.5) * s, Math.max(2, s * 0.32), 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = css("--text-secondary"); ctx.font = "500 10px system-ui, sans-serif"; ctx.textAlign = "right";
        ctx.fillText("y² = x³ + 7 (mod 17)", w - 8, h - 6);
      });
    },
    // HW 1.2 — the BIP-44 derivation path m/44'/60'/0'/0/0 (hardened levels filled)
    "01-2"(el) {
      const nodes = [["m", "master", 0], ["44'", "purpose", 1], ["60'", "coin", 1], ["0'", "account", 1], ["0", "change", 0], ["0", "index", 0]];
      const sx = lin(0, nodes.length - 1, 28, W - 28), y = 54;
      let b = line(`M${sx(0)},${y}L${sx(nodes.length - 1)},${y}`, "var(--border)", 2);
      nodes.forEach(([lab, sub, hard], i) => {
        b += `<circle cx="${sx(i)}" cy="${y}" r="15" fill="${hard ? "var(--s1)" : "var(--surface-1)"}" stroke="var(--s1)" stroke-width="2"/>`;
        b += `<text x="${sx(i)}" y="${y + 3.5}" text-anchor="middle" style="font:700 10px ui-monospace,monospace;fill:${hard ? "#fff" : "var(--text-primary)"}">${lab}</text>`;
        b += `<text x="${sx(i)}" y="${y + 32}" text-anchor="middle">${sub}</text>`;
      });
      b += `<text x="${W - 10}" y="${HH - 8}" text-anchor="end">Keccak-256 → EIP-55 address</text>`;
      el.innerHTML = svg(b, "BIP-44 derivation path");
    },
    // HW 2 — English letter frequencies, and the same profile after a Caesar shift of 3
    "02"(el) {
      const f = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.07];
      const bw = (W - 2 * PAD) / 26, sy = lin(0, 13, HH - 18, 12); let b = "";
      for (let i = 0; i < 26; i++) {
        const c = f[(i - 3 + 26) % 26], x = PAD + i * bw;
        b += `<rect x="${x + 1}" y="${sy(f[i])}" width="${bw - 2}" height="${HH - 18 - sy(f[i])}" fill="var(--grid)"/>`;
        b += `<rect x="${x + 2.5}" y="${sy(c)}" width="${bw - 5}" height="${HH - 18 - sy(c)}" rx="1.5" fill="var(--s2)"/>`;
        if (i % 5 === 0) b += `<text x="${x + bw / 2}" y="${HH - 6}" text-anchor="middle">${String.fromCharCode(97 + i)}</text>`;
      }
      b += `<text x="${W - PAD}" y="14" text-anchor="end">plaintext (grey) vs shift 3 (orange)</text>`;
      el.innerHTML = svg(b, "Letter frequencies before and after a Caesar shift");
    },
    // HW 3 — 14 Rademacher random walks with the ±2√k envelope
    "03"(el) {
      const n = 200, u = H.rng(3), sx = lin(0, n, PAD, W - PAD), sy = lin(-32, 32, HH - PAD, PAD); let b = "";
      const env = s => Array.from({ length: n + 1 }, (_, k) => [k, s * 2 * Math.sqrt(k)]);
      b += line(path(env(1), sx, sy), "var(--axis)", 1, 'stroke-dasharray="4 3"') + line(path(env(-1), sx, sy), "var(--axis)", 1, 'stroke-dasharray="4 3"');
      for (let j = 0; j < 14; j++) { let s = 0; const pts = [[0, 0]]; for (let k = 1; k <= n; k++) { s += u() < 0.5 ? -1 : 1; pts.push([k, s]); } b += line(path(pts, sx, sy), H.color(j), 1.2, 'stroke-opacity=".75"'); }
      el.innerHTML = svg(b, "Random walks with a two-sigma envelope");
    },
    // HW 4 — Welford running mean of three samples converging to μ
    "04"(el) {
      const n = 400, mu = 5, sx = lin(1, n, PAD, W - PAD), sy = lin(mu - 2.2, mu + 2.2, HH - PAD, PAD); let b = "";
      b += line(`M${PAD},${sy(mu)}L${W - PAD},${sy(mu)}`, "var(--text-secondary)", 1, 'stroke-dasharray="5 4"');
      for (let j = 0; j < 3; j++) {
        const u = H.rng(40 + j); let m = 0; const pts = [];
        for (let k = 1; k <= n; k++) { const x = mu + 2 * H.randn(u); m += (x - m) / k; pts.push([k, m]); }
        b += line(path(pts, sx, sy), H.color(j), 1.6);
      }
      b += `<text x="${W - PAD}" y="${sy(mu) - 5}" text-anchor="end">μ</text>`;
      el.innerHTML = svg(b, "Running means converging to the population mean");
    },
    // HW 5 — Riemann rectangles under the standard normal density up to z = 1
    "05"(el) {
      const sx = lin(-3.4, 3.4, PAD, W - PAD), sy = lin(0, 0.42, HH - 14, 8), N = 11, a = -3.4, z = 1, dx = (z - a) / N; let b = "";
      for (let i = 0; i < N; i++) { const x0 = a + i * dx, hgt = H.normPdf(x0 + dx / 2); b += `<rect x="${sx(x0)}" y="${sy(hgt)}" width="${sx(x0 + dx) - sx(x0) - 1}" height="${sy(0) - sy(hgt)}" fill="var(--s1)" fill-opacity=".28" stroke="var(--s1)" stroke-opacity=".6"/>`; }
      b += line(path(Array.from({ length: 121 }, (_, i) => { const x = -3.4 + i * 6.8 / 120; return [x, H.normPdf(x)]; }), sx, sy), "var(--s1)", 2);
      b += line(`M${sx(z)},${sy(0)}L${sx(z)},${sy(0.4)}`, "var(--s2)", 1.4, 'stroke-dasharray="4 3"');
      b += `<text x="${sx(z) + 5}" y="${sy(0.36)}">Φ(1) ≈ ${H.normCdf(1).toFixed(4)}</text>`;
      el.innerHTML = svg(b, "Normal density with Riemann rectangles");
    },
    // HW 6 — χ² densities for 1, 2, 3, 5 and 8 degrees of freedom
    "06"(el) {
      const sx = lin(0, 16, PAD, W - PAD), sy = lin(0, 0.5, HH - PAD, PAD); let b = "";
      [1, 2, 3, 5, 8].forEach((k, j) => {
        const pts = []; for (let i = 1; i <= 160; i++) { const x = i * 0.1; pts.push([x, Math.min(0.5, Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - H.lnGamma(k / 2)))]); }
        b += line(path(pts, sx, sy), H.color(j), 1.8);
      });
      b += `<text x="${W - PAD}" y="18" text-anchor="end">χ²ₖ, k = 1, 2, 3, 5, 8</text>`;
      el.innerHTML = svg(b, "Chi-square densities");
    },
    // HW 7 — Beta posterior for an attack success rate after 0, 8, 32 and 128 observations (true p = 0.3)
    "07"(el) {
      const u = H.rng(7), obs = Array.from({ length: 128 }, () => u() < 0.3 ? 1 : 0), sx = lin(0, 1, PAD, W - PAD);
      const ns = [0, 8, 32, 128], curves = ns.map(n => { const s = obs.slice(0, n).reduce((a, v) => a + v, 0); return Array.from({ length: 161 }, (_, i) => { const x = i / 160; return [x, betaPdf(x, 1 + s, 1 + n - s)]; }); });
      const top = range(curves[3], d => d[1])[1], sy = lin(0, top * 1.08, HH - PAD, PAD); let b = "";
      b += line(`M${sx(0.3)},${sy(0)}L${sx(0.3)},${PAD}`, "var(--text-secondary)", 1, 'stroke-dasharray="4 3"');
      curves.forEach((c, j) => { b += line(path(c, sx, sy), H.color(j), 1.8); });
      b += `<text x="${sx(0.3) + 5}" y="${PAD + 10}">true p</text>`;
      el.innerHTML = svg(b, "Posterior densities sharpening around the true rate");
    },
    // HW 8 — correlated normal sample with both regression lines (y on x, x on y)
    "08"(el) {
      const u = H.rng(8), rho = 0.65, xs = [], ys = [];
      for (let i = 0; i < 140; i++) { const a = H.randn(u), c = H.randn(u); xs.push(a); ys.push(rho * a + Math.sqrt(1 - rho * rho) * c); }
      const r = H.pearson(xs, ys), mx = H.mean(xs), my = H.mean(ys), sxd = H.sd(xs), syd = H.sd(ys);
      const sx = lin(-3, 3, PAD, W - PAD), sy = lin(-3, 3, HH - PAD, PAD); let b = "";
      for (let i = 0; i < xs.length; i++) b += `<circle cx="${sx(xs[i]).toFixed(1)}" cy="${sy(ys[i]).toFixed(1)}" r="2" fill="var(--s1)" fill-opacity=".55"/>`;
      const b1 = r * syd / sxd, b2 = syd / (r * sxd);
      b += line(path([[-3, my + b1 * (-3 - mx)], [3, my + b1 * (3 - mx)]], sx, sy), "var(--s2)", 2);
      b += line(path([[-3, my + b2 * (-3 - mx)], [3, my + b2 * (3 - mx)]], sx, sy), "var(--s3)", 2);
      b += `<text x="${W - PAD}" y="${HH - 8}" text-anchor="end">r = ${r.toFixed(2)}</text>`;
      el.innerHTML = svg(b, "Scatter plot with both regression lines");
    },
    // HW 9 — three Poisson counting paths N(t) against the mean λt
    "09"(el) {
      const lam = 1.5, T = 20, sx = lin(0, T, PAD, W - PAD), sy = lin(0, 42, HH - PAD, PAD); let b = "";
      b += line(path([[0, 0], [T, lam * T]], sx, sy), "var(--text-secondary)", 1, 'stroke-dasharray="5 4"');
      for (let j = 0; j < 3; j++) {
        const u = H.rng(90 + j); let t = 0, k = 0; const pts = [[0, 0]];
        while (true) { t += H.randexp(u, lam); if (t > T) break; pts.push([t, k]); k++; pts.push([t, k]); }
        pts.push([T, k]); b += line(path(pts, sx, sy), H.color(j), 1.6);
      }
      b += `<text x="${W - PAD}" y="${sy(lam * T) + 14}" text-anchor="end">λt</text>`;
      el.innerHTML = svg(b, "Poisson process counting paths");
    },
    // HW 10 — GBM (orange) and Ornstein–Uhlenbeck (green) paths from the same start, drawn on canvas
    "10"(el) {
      const n = 400, dt = 4 / n, gbm = [], ou = [];
      for (let j = 0; j < 4; j++) {
        const u = H.rng(100 + j); let s = 1, x = 1.6; const g = [s], o = [x];
        for (let k = 0; k < n; k++) { s *= Math.exp((0.05 - 0.35 * 0.35 / 2) * dt + 0.35 * Math.sqrt(dt) * H.randn(u)); x += 1.5 * (1 - x) * dt + 0.3 * Math.sqrt(dt) * H.randn(u); g.push(s); o.push(x); }
        gbm.push(g); ou.push(o);
      }
      const [lo, hi] = range([...gbm.flat(), ...ou.flat()]);
      canvasPreview(el, (ctx, w, h) => {
        const sx = lin(0, n, PAD, w - PAD), sy = lin(lo, hi, h - PAD, PAD);
        ctx.setLineDash([4, 3]); ctx.strokeStyle = css("--axis"); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(PAD, sy(1)); ctx.lineTo(w - PAD, sy(1)); ctx.stroke(); ctx.setLineDash([]);
        const draw = (paths, col) => { ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.85; for (const p of paths) { ctx.beginPath(); p.forEach((v, k) => k ? ctx.lineTo(sx(k), sy(v)) : ctx.moveTo(sx(k), sy(v))); ctx.stroke(); } ctx.globalAlpha = 1; };
        draw(gbm, css("--s2")); draw(ou, css("--s3"));
        ctx.fillStyle = css("--text-secondary"); ctx.font = "500 10px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.fillText("GBM · OU (mean 1)", w - 8, 14);
      });
    }
  };

  // ---------- filter + search ----------
  const cards = [...document.querySelectorAll(".card")];
  const chips = [...document.querySelectorAll(".chip")];
  const q = document.getElementById("q"), count = document.getElementById("count"), empty = document.getElementById("empty");
  let topic = "all";
  function apply() {
    const terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {
      const okT = topic === "all" || c.dataset.topics.split(" ").includes(topic);
      const text = c.textContent.toLowerCase();
      const okQ = terms.every(t => text.includes(t));
      c.hidden = !(okT && okQ); if (!c.hidden) shown++;
    }
    count.textContent = `Showing ${shown} of ${cards.length}`;
    empty.hidden = shown > 0;
    document.querySelectorAll(".matrix .row").forEach(r => r.classList.toggle("dim", topic !== "all" && r.dataset.topic !== topic));
  }
  chips.forEach(ch => ch.addEventListener("click", () => {
    topic = ch.dataset.topic;
    chips.forEach(x => x.setAttribute("aria-pressed", String(x === ch)));
    apply();
  }));
  q.addEventListener("input", apply);

  // ---------- coverage matrix (topics × homework), SVG with links ----------
  function matrix() {
    const topics = chips.filter(c => c.dataset.topic !== "all").map(c => [c.dataset.topic, c.textContent]);
    const lw = 158, cw = 34, rh = 27, top = 26, w = lw + cards.length * cw + 6, h = top + topics.length * rh + 4;
    let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Which topics each homework covers"><g class="col">`;
    cards.forEach((c, i) => { const lab = c.dataset.hw.replace(/^0/, "").replace("-", "."); s += `<text x="${lw + i * cw + cw / 2}" y="15" text-anchor="middle">${lab}</text>`; });
    s += "</g>";
    topics.forEach(([key, name], r) => {
      const y = top + r * rh + rh / 2;
      s += `<g class="row" data-topic="${key}"><line x1="${lw - 4}" x2="${w - 4}" y1="${y}" y2="${y}" stroke="var(--grid)"/><text x="${lw - 10}" y="${y + 4}" text-anchor="end">${name}</text>`;
      cards.forEach((c, i) => {
        const on = c.dataset.topics.split(" ").includes(key), cx = lw + i * cw + cw / 2;
        if (on) s += `<a href="homework/${c.dataset.hw}/"><circle cx="${cx}" cy="${y}" r="8" fill="${H.color(r)}"><title>${c.querySelector(".hw").textContent} · ${name}</title></circle></a>`;
        else s += `<circle cx="${cx}" cy="${y}" r="2" fill="var(--border)"/>`;
      });
      s += "</g>";
    });
    document.getElementById("matrix").innerHTML = s + "</svg>";
  }

  // ---------- per-page interactive content (reuses the pages' own chart engine) ----------
  function perPage() {
    const cats = cards.map(c => c.dataset.hw.replace(/^0/, "").replace("-", "."));
    const num = (c, re) => +(c.querySelector(".meta").textContent.match(re) || [0, 0])[1];
    H.chart("#perPage", {
      categories: cats, height: 250,
      series: [
        { name: "charts", type: "bar", data: cards.map(c => +c.dataset.charts), color: "var(--s1)" },
        { name: "live controls", type: "bar", data: cards.map(c => num(c, /(\d+) controls/)), color: "var(--s4)" }
      ],
      x: { label: "homework" }, y: { label: "count", min: 0 },
      caption: "Counted on the rendered pages with default parameters. Hover, tap or focus the chart and use ← → to read the values."
    });
  }

  function boot() {
    for (const el of document.querySelectorAll("[data-preview]")) {
      const f = PREVIEWS[el.dataset.preview];
      try { if (f) f(el); } catch (e) { el.textContent = ""; }
    }
    matrix(); perPage(); apply();
    H.themeToggle();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})(window.H);
