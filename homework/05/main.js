/* Homework 5 — Riemann vs Lebesgue; numerical normal CDF and Liouville's theorem
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ================= Exercise 1 =================
const FUN = {
  sq: { f: x => x * x, a: 0, b: 1, I: 1 / 3, name: "x²" },
  sin: { f: Math.sin, a: 0, b: Math.PI, I: 2, name: "sin x" },
  gauss: { f: x => Math.exp(-x * x / 2), a: -3, b: 3, I: 2.4998608894830950472, name: "e^(−x²/2)" },
  step: { f: x => x < 0.5 ? 0.3 : 1, a: 0, b: 1, I: 0.65, name: "step" },
  spike: { f: x => Math.sqrt(Math.abs(x - 0.3)) * Math.sin(20 * x) ** 2, a: 0, b: 1, I: null, name: "√|x−0.3|·sin²(20x)" },
  absx: { f: x => Math.abs(x - 0.5), a: 0, b: 1, I: 0.25, name: "|x − ½|" },
  sinc: { f: x => x === 0 ? 1 : Math.sin(x) / x, a: 0, b: Math.PI, I: 1.8519370519824662, name: "sin(x)/x" },   // Si(π)
  inv: { f: x => 1 / Math.sqrt(x), a: 0, b: 1, I: 2, name: "1/√x", unbounded: true, ycap: 6 },
};
// reference for "spike": Simpson with 2·10⁶ panels (smooth except an integrable cusp)
FUN.spike.I = (() => { const F = FUN.spike, N = 2000000, h = (F.b - F.a) / N; let s = F.f(F.a) + F.f(F.b); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * F.f(F.a + i * h); return s * h / 3; })();
const riemann = (F, N, rule) => { const h = (F.b - F.a) / N; let s = 0; for (let k = 0; k < N; k++) s += F.f(F.a + (k + (rule === "mid" ? 0.5 : 0)) * h); return s * h; };
// measure of {x : f(x) > t}: exact version scans a fine grid for sign changes of f − t and refines each crossing by bisection
function levelMeasureExact(F, t, grid = 4000) {
  const h = (F.b - F.a) / grid; let meas = 0, x0 = F.a, above = F.f(F.a) > t, start = above ? F.a : null; let evals = 1;
  for (let i = 1; i <= grid; i++) {
    const x1 = F.a + i * h, ab = F.f(x1) > t; evals++;
    if (ab !== above) { let lo = x0, hi = x1; for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; evals++; if ((F.f(mid) > t) === above) lo = mid; else hi = mid; } const c = (lo + hi) / 2; if (above) meas += c - start; else start = c; above = ab; }
    x0 = x1;
  }
  if (above) meas += F.b - start; return { meas, evals };
}
function lebesgue(F, K, mode, u, M = 4000) {   // layer cake with K levels, midpoint rule in t
  if (F.unbounded) {                           // ∫₀^∞ μ({f>t}) dt with t = s/(1−s): K levels on s ∈ (0,1) cover the whole unbounded range
    let s = 0, evals = 0, xs = null;
    if (mode === "mc") { xs = Array.from({ length: M }, () => F.f(F.a + u() * (F.b - F.a))); evals += M; }
    for (let j = 0; j < K; j++) {
      const sm = (j + 0.5) / K, t = sm / (1 - sm), w = 1 / ((1 - sm) ** 2 * K);
      if (mode === "mc") s += w * (F.b - F.a) * xs.filter(v => v > t).length / M;
      else { const r = levelMeasureExact(F, t, 400); s += w * r.meas; evals += r.evals; }
    }
    return { v: s, evals };
  }
  let fmax = 0; for (let i = 0; i <= 2000; i++) fmax = Math.max(fmax, F.f(F.a + i * (F.b - F.a) / 2000));
  const dt = fmax / K; let s = 0, evals = 2001;
  let xs = null; if (mode === "mc") { xs = Array.from({ length: M }, () => F.f(F.a + u() * (F.b - F.a))); evals += M; }
  for (let j = 0; j < K; j++) {
    const t = (j + 0.5) * dt;
    if (mode === "mc") s += dt * (F.b - F.a) * xs.filter(v => v > t).length / M;
    else { const r = levelMeasureExact(F, t, 400); s += dt * r.meas; evals += r.evals; }
  }
  return { v: s, evals };
}
function pictures() {
  const F = FUN[H.$("#fsel").value], K = +H.$("#K").value; H.$("#Kv").textContent = K;
  const xsF = Array.from({ length: 401 }, (_, i) => { const x = F.a + i * (F.b - F.a) / 400; return [x, Math.min(F.f(x), F.ycap || Infinity)]; });   // unbounded f: drawn clipped
  const h = (F.b - F.a) / K, bars = Array.from({ length: K }, (_, k) => [F.a + k * h, F.a + (k + 1) * h, F.f(F.a + (k + 0.5) * h)]);
  H.chart("#pRie", { title: `Riemann: ${K} vertical strips (midpoint)`, height: 240, series: [{ name: "strips", type: "hist", data: bars, color: "var(--s1)", opacity: 0.55 }, { name: F.name, type: "line", data: xsF, color: "var(--text-primary)" }], x: { label: "x" }, y: { label: "f(x)", min: 0 }, table: false });
  let fmax = 0; xsF.forEach(p => fmax = Math.max(fmax, p[1])); const dt = fmax / K, layers = [];
  for (let j = 0; j < K; j++) { const t = (j + 0.5) * dt, pts = xsF.filter(p => p[1] > t); layers.push({ name: j === 0 ? `level sets {f > t}, ${K} levels` : undefined, type: "line", noTip: true, color: "var(--s2)", width: 3, opacity: 0.75, data: [] });
    // draw the level set as horizontal segments at height t
    let run = null; xsF.forEach((p, i) => { const inS = p[1] > t; if (inS && !run) run = [p[0]]; if ((!inS || i === xsF.length - 1) && run) { layers[layers.length - 1].data.push([run[0], t], [p[0], t], [p[0], NaN]); run = null; } }); }
  H.chart("#pLeb", { title: `Lebesgue: ${K} horizontal layers (measure of each level set)`, height: 240, series: [...layers.map(l => ({ ...l, data: l.data })), { name: F.name, type: "line", data: xsF, color: "var(--text-primary)" }], x: { label: "x" }, y: { label: "f(x)", min: 0 }, table: false });
  const r = riemann(F, K, "mid"), l = lebesgue(F, K, "exact");
  H.$("#picT").innerHTML = (F.unbounded ? `<b>Unbounded integrand</b> (drawn clipped at ${F.ycap}). There is no Riemann integral in the proper sense: every upper sum is infinite and the left rule evaluates \\(f(0) = \\infty\\), so Riemann needs an improper limit \\(\\lim_{\\varepsilon\\to0}\\int_\\varepsilon^1\\). Lebesgue needs nothing special: \\(\\mu(\\{1/\\sqrt x > t\\}) = \\min(1, t^{-2})\\), so \\(\\int = \\int_0^1 1\\,dt + \\int_1^\\infty t^{-2}dt = 2\\). Here the range \\([0,\\infty)\\) is sliced with \\(t = s/(1-s)\\). ` : "") + `With ${K} pieces: Riemann midpoint = ${H.fmt(r, 6)}, Lebesgue (layer cake) = ${H.fmt(l.v, 6)}, true value ${H.fmt(F.I, 8)}. Riemann asks "what is \\(f\\) <em>here</em>?" for each strip. Lebesgue asks "<em>how much</em> of the domain lies above height \\(t\\)?" for each layer.`;
  if (window.__mathOK) renderMathInElement(H.$("#picT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function convergence() {
  const F = FUN[H.$("#fsel").value], u = H.rng(5), Ns = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048], L = Math.log10;
  const rows = Ns.map(N => {
    const t0 = performance.now(), mid = riemann(F, N, "mid"), t1 = performance.now(), le = lebesgue(F, N, "exact"), t2 = performance.now();
    const left = riemann(F, N, "left"), lm = lebesgue(F, Math.min(N, 256), "mc", u, 20 * N);
    return { N, left: Math.abs(left - F.I), mid: Math.abs(mid - F.I), le: Math.abs(le.v - F.I), leE: le.evals, lm: Math.abs(lm.v - F.I), lmE: lm.evals, tm: t1 - t0, tl: t2 - t1 };
  });
  const lg = v => L(Math.max(v, 1e-16));
  H.chart("#conv", { title: `Absolute error vs number of function evaluations: ${F.name}`, height: 300, series: [
    { name: "Riemann, left", type: "line", data: rows.map(r => [L(r.N), lg(r.left)]), color: "var(--s4)" }, { name: "Riemann, midpoint", type: "line", data: rows.map(r => [L(r.N), lg(r.mid)]), color: "var(--s1)" },
    { name: "Lebesgue, exact level sets", type: "line", data: rows.map(r => [L(r.leE), lg(r.le)]), color: "var(--s2)" }, { name: "Lebesgue, Monte Carlo measure", type: "line", data: rows.map(r => [L(r.lmE), lg(r.lm)]), color: "var(--s3)" }],
    x: { label: "log₁₀ function evaluations" }, y: { label: "log₁₀ |error|" } });
  H.table("#convTab", ["pieces N or K", "left error", "midpoint error", "midpoint ms", "Lebesgue exact error", "evals", "Lebesgue ms", "Lebesgue MC error", "evals"], rows.map(r => [r.N, H.fmt(r.left, 3), H.fmt(r.mid, 3), H.fmt(r.tm, 2), H.fmt(r.le, 3), r.leE.toLocaleString("en"), H.fmt(r.tl, 1), H.fmt(r.lm, 3), r.lmE.toLocaleString("en")]), { scroll: true });
  H.$("#convT").innerHTML = `For smooth functions the midpoint rule converges as \\(O(N^{-2})\\) and is by far the cheapest. Riemann exploits the <em>geometry</em> of the domain (Taylor expansion between neighbouring points). The Lebesgue sum with \\(K\\) levels integrates \\(t \\mapsto \\mu(\\{f>t\\})\\) with the midpoint rule. That is \\(O(K^{-2})\\) only if this distribution function is smooth. Jumps (where \\(f\\) is flat, or at the value \\(f\\) takes on the boundary) and the square-root singularity at the maximum of \\(f\\) slow it to between \\(O(K^{-1})\\) and \\(O(K^{-1.5})\\), as the table shows for the Gaussian. Each level also needs the <em>measure</em> of a level set, which costs hundreds of evaluations even when found by bisection. With Monte Carlo measures the error stalls at \\(O(M^{-1/2})\\). On a computer Lebesgue is the more expensive method for ordinary integrands. Its advantage is conceptual: it integrates functions and spaces where Riemann sums do not converge or cannot be defined. For the step function both are exact once a strip boundary hits ½, which is the case for even \\(N\\). ${F.unbounded ? "For 1/√x the roles reverse. The left rule is infinite and the midpoint rule converges only like \\(N^{-1/2}\\), because of the singularity. The layer cake on the transformed range converges much faster, because the measure of each level set is easy to compute even though \\(f\\) is not bounded." : ""} The timings (midpoint vs Lebesgue) are measured in this browser and depend on the hardware; compare their ratio, not the absolute values.`;
  if (window.__mathOK) renderMathInElement(H.$("#convT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }
function coverUI() {
  const eps = +H.$("#eps").value, Q = +H.$("#Q").value, rats = [];
  for (let q = 1; q <= Q; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) rats.push([p / q, `${p}/${q}`]);
  const iv = rats.map((r, i) => [r[0] - eps * 2 ** -(i + 2), r[0] + eps * 2 ** -(i + 2), 1]);   // length ε·2^−n for the n-th rational (n = i + 1)
  // union length
  const sorted = iv.map(v => [Math.max(0, v[0]), Math.min(1, v[1])]).sort((a, b) => a[0] - b[0]); let tot = 0, cur = null;
  for (const v of sorted) { if (!cur || v[0] > cur[1]) { if (cur) tot += cur[1] - cur[0]; cur = [...v]; } else cur[1] = Math.max(cur[1], v[1]); } if (cur) tot += cur[1] - cur[0];
  H.chart("#cover", { title: `Covering the first ${rats.length} rationals in [0,1]: the n-th by an interval of length ε·2^(−n)`, height: 180, series: [{ name: "cover intervals", type: "hist", data: iv.map(v => [v[0], Math.max(v[1], v[0] + 0.0015), 1]), color: "var(--s2)", opacity: 0.6 }, { name: "rationals", type: "dot", data: rats.map(r => [r[0], 0.5, r[1]]), color: "var(--text-primary)", r: 2.5 }], x: { label: "x", min: -0.02, max: 1.02 }, y: { min: 0, max: 1.05, ticks: [] }, table: false });
  H.$("#coverT").innerHTML = `Total length of the union: ${H.fmt(tot, 5)} ≤ ε = ${H.fmt(eps, 4)}, however many rationals are added. The (thin) intervals are drawn at least 0.0015 wide to be visible. Since ε is arbitrary, \\(\\mu(\\mathbb Q\\cap[0,1]) = 0\\).`;
  if (window.__mathOK) renderMathInElement(H.$("#coverT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function thomae() {
  const pts = []; for (let q = 1; q <= 60; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) pts.push([p / q, 1 / q, `${p}/${q}`]);
  H.chart("#thomae", { title: "Thomae's function (denominators up to 60)", height: 250, series: [{ name: "f(p/q) = 1/q", type: "dot", data: pts, color: "var(--s1)", r: 1.8 }], x: { label: "x", min: 0, max: 1 }, y: { label: "f(x)", min: 0, max: 1.05 }, table: false });
  const minQ = (a, b) => { for (let q = 1; ; q++) if (Math.ceil(a * q - 1e-12) <= Math.floor(b * q + 1e-12)) return q; };
  const Ns = [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096], U = Ns.map(N => { let s = 0; for (let k = 0; k < N; k++) s += 1 / minQ(k / N, (k + 1) / N); return s / N; });
  H.chart("#thomaeU", { title: "Upper Darboux sum U(N) → 0 = lower sum", height: 250, series: [{ name: "U(N), exact", type: "line", data: Ns.map((N, i) => [Math.log10(N), Math.log10(U[i])]), color: "var(--s2)" }, { name: "reference slope −1/2", type: "line", data: Ns.map(N => [Math.log10(N), Math.log10(U[0] * Math.sqrt(4 / N))]), color: "var(--axis)", dash: "4 4", width: 1.5 }], x: { label: "log₁₀ N (intervals)" }, y: { label: "log₁₀ U(N)" } });
  H.$("#thomT").innerHTML = `U(N) falls from ${H.fmt(U[0], 3)} at N = 4 to ${H.fmt(U[U.length - 1], 4)} at N = 4096, roughly like \\(N^{-1/2}\\) up to log factors. Only intervals that contain a fraction with a small denominator contribute, and there are few of them. The gap \\(U - L \\to 0\\), so Thomae's function is Riemann integrable with integral 0 despite infinitely many discontinuities. Compare Dirichlet, where the gap is stuck at 1: the difference lies entirely in the <em>size</em> of the set where \\(f\\) is large, which is a measure-theoretic notion.`;
  if (window.__mathOK) renderMathInElement(H.$("#thomT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ================= Exercise 2 =================
const REF = {"-8": 6.2209605742717841235e-16, "-6": 9.865876450376981407e-10, "-5": 2.8665157187919391167e-7, "-4": 0.000031671241833119921254, "-3": 0.0013498980316300945267, "-2.5": 0.006209665325776135167, "-2": 0.0227501319481792072, "-1.96": 0.024997895148220436213, "-1.5": 0.066807201268858066004, "-1": 0.15865525393145705141, "-0.5": 0.30853753872598689636, "0": 0.5, "0.5": 0.69146246127401310364, "1": 0.84134474606854294859, "1.5": 0.933192798731141934, "1.96": 0.97500210485177956379, "2": 0.9772498680518207928, "2.5": 0.99379033467422386483, "3": 0.99865010196836990547, "4": 0.99996832875816688008, "5": 0.99999971334842812081, "6": 0.99999999901341235496, "8": 0.9999999999999993779};
const phi = t => Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI);
const M2 = {
  "trapezoid": (z, N) => { const a = Math.abs(z), h = a / N; let s = (phi(0) + phi(a)) / 2; for (let i = 1; i < N; i++) s += phi(i * h); return 0.5 + Math.sign(z) * s * h; },
  "Simpson": (z, N) => { N += N % 2; const a = Math.abs(z), h = a / N; let s = phi(0) + phi(a); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * phi(i * h); return 0.5 + Math.sign(z) * s * h / 3; },
  "Taylor (erf)": (z, N) => { const x = z / Math.SQRT2; let term = x, s = x; for (let n = 1; n < N; n++) { term *= -x * x / n; s += term / (2 * n + 1); } return 0.5 + s / Math.sqrt(Math.PI); },
  "continued fraction": (z, N) => { const a = Math.abs(z); if (a === 0) return 0.5; let f = a; for (let k = N; k >= 1; k--) f = a + k / f; const tail = phi(a) / f; return z > 0 ? 1 - tail : tail; },
  "Abramowitz–Stegun 26.2.17": (z) => { const a = Math.abs(z), t = 1 / (1 + 0.2316419 * a), poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))), tail = phi(a) * poly; return z >= 0 ? 1 - tail : tail; },
  "Monte Carlo": (z, N, u) => { let c = 0; for (let i = 0; i < N; i++) if (H.randn(u) <= z) c++; return c / N; },
  "hybrid (Taylor |z| < 3, CF tail)": z => Math.abs(z) < 3 ? M2["Taylor (erf)"](z, 80) : (z > 0 ? 1 - TAIL["continued fraction"](z, 80) : TAIL["continued fraction"](-z, 80)),
};
const COL = ["var(--s1)", "var(--s3)", "var(--s2)", "var(--s4)", "var(--text-primary)", "#ee7fac"];
// upper tail Q(z) = 1 − Φ(z), z > 0: the CF and A–S formulas produce the tail directly (no subtraction from 1)
const TAIL = {
  "continued fraction": (z, N) => { let f = z; for (let k = N; k >= 1; k--) f = z + k / f; return phi(z) / f; },
  "hybrid (Taylor |z| < 3, CF tail)": z => z < 3 ? 1 - M2["Taylor (erf)"](z, 80) : TAIL["continued fraction"](z, 80),
  "Abramowitz–Stegun 26.2.17": z => { const t = 1 / (1 + 0.2316419 * z); return phi(z) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); },
};
const tailOf = (n, z, N) => TAIL[n] ? TAIL[n](z, N) : 1 - M2[n](z, N);
const trueTail = z => REF[String(-z)];      // 1 − Φ(z) = Φ(−z): avoids our own cancellation in the reference
function zUI() {
  const z = +H.$("#z").value, N = Math.max(2, +H.$("#Nn").value | 0), u = H.rng(3), ref = REF[String(z)] ?? H.normCdf(z);
  H.table("#zTab", ["method", "Φ(z)", "absolute error", "relative error of the smaller tail", "cost"], Object.entries(M2).map(([name, fn]) => {
    const t0 = performance.now(), v = fn(z, name === "Monte Carlo" ? Math.max(N, 1000) : N, u), dt = performance.now() - t0, small = Math.min(ref, 1 - ref);
    return [name, v.toPrecision(16), H.fmt(Math.abs(v - ref), 3), H.fmt(Math.abs((z < 0 ? v : 1 - v) - (z < 0 ? ref : 1 - ref)) / small, 3), name.startsWith("Abr") ? "5 mult." : `${H.fmt(dt, 2)} ms`];
  }).concat([["reference (mpmath, 40 digits)" + (REF[String(z)] === undefined ? " — not tabulated, using erfc" : ""), ref.toPrecision(17), "", "", ""]]), { leftCols: [0] });
}
function errors() {
  const zs = [1.96], u = H.rng(9), Ns = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], L = Math.log10, z = 1.96, ref = REF["1.96"];
  const ser = Object.keys(M2).filter(n => !n.startsWith("Abr")).map((n, i) => ({ name: n, type: "line", color: COL[i], data: Ns.map(N => [L(N), L(Math.max(1e-17, Math.abs(M2[n](z, n === "Monte Carlo" ? N * 100 : N, u) - ref)))]) }));
  ser.push({ name: "Abramowitz–Stegun (fixed cost)", type: "line", color: COL[4], dash: "5 4", data: Ns.map(N => [L(N), L(Math.abs(M2["Abramowitz–Stegun 26.2.17"](z) - ref))]) });
  H.chart("#errN", { title: "Error at z = 1.96 vs N (panels / terms; Monte Carlo uses 100·N samples)", height: 300, series: ser, x: { label: "log₁₀ N" }, y: { label: "log₁₀ |error|", min: -17 } });
  const zz = Object.keys(REF).map(Number).filter(z => z > 0).sort((a, b) => a - b);
  const ser2 = ["trapezoid", "Simpson", "Taylor (erf)", "continued fraction", "Abramowitz–Stegun 26.2.17", "hybrid (Taylor |z| < 3, CF tail)"].map((n, i) => ({ name: n + (n.startsWith("Abr") || n.startsWith("hyb") ? "" : ", N = 64"), type: "line", color: COL[i], data: zz.map(z => { const tail = tailOf(n, z, 64), ref = trueTail(z); return [z, L(Math.max(1e-17, Math.abs(tail - ref) / ref))]; }) }));
  H.chart("#errZ", { title: "Relative error of the upper tail 1 − Φ(z) vs z", height: 300, series: ser2, x: { label: "z" }, y: { label: "log₁₀ relative error", min: -17, max: 2 } });
  H.$("#errT").innerHTML = `Trapezoid falls with slope −2 and Simpson with slope −4 on the log–log plot, until they reach double-precision round-off at about \\(10^{-16}\\). Taylor converges super-exponentially once \\(N\\) exceeds about \\(z^2\\). The continued fraction converges slowly near the centre and very fast in the tail. Monte Carlo has slope −½ and is hopeless for high accuracy. In the right panel, every method that computes Φ and then subtracts from 1 loses relative accuracy in the tail: the error explodes as \\(1 - \\Phi\\) approaches the machine epsilon. The continued fraction, which computes the tail directly, stays accurate to about \\(10^{-15}\\) even at \\(z = 8\\). The <b>hybrid</b> method applies this lesson: Taylor (80 terms) for \\(|z| &lt; 3\\) and the continued fraction for the tail. It is accurate to about \\(10^{-15}\\) everywhere at constant cost. Production libraries combine methods in the same way: series near 0, rational Chebyshev approximations in the middle, continued fraction or asymptotic expansions in the tail (Cody 1969).`;
  const tz = [3, 4, 5, 6, 8];
  H.table("#tailTab", ["z", "true 1 − Φ(z) = Φ(−z)", "1 − Simpson(N=1000)", "1 − Taylor(60 terms)", "continued fraction, direct tail (40 terms)", "A–S 26.2.17, direct tail"], tz.map(z => { const ref = trueTail(z); const f = v => `${v.toPrecision(6)} <span class="muted">(rel. err. ${H.fmt(Math.abs(v - ref) / ref, 2)})</span>`; return [z, ref.toPrecision(8), f(1 - M2.Simpson(z, 1000)), f(1 - M2["Taylor (erf)"](z, 60)), f(TAIL["continued fraction"](z, 40)), f(TAIL["Abramowitz–Stegun 26.2.17"](z))]; }));
  const hy = M2["hybrid (Taylor |z| < 3, CF tail)"], exact = { 1: 0.6826894921370859, 2: 0.9544997361036416, 3: 0.9973002039367398 };
  H.table("#rule", ["k", "P(|Z| ≤ k) = 2Φ(k) − 1 (hybrid)", "exact (mpmath)", "|error|", "rule of thumb"], [1, 2, 3].map(k => [k, (2 * hy(k) - 1).toPrecision(15), exact[k].toPrecision(15), H.fmt(Math.abs(2 * hy(k) - 1 - exact[k]), 2), ["68%", "95%", "99.7%"][k - 1]]));
  if (window.__mathOK) renderMathInElement(H.$("#errT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
H.$("#fsel").onchange = () => { pictures(); convergence(); }; H.$("#K").oninput = pictures;
H.$("#eps").oninput = coverUI; H.$("#Q").oninput = coverUI; H.$("#zgo").onclick = zUI;
H.themeToggle(); pictures(); convergence(); coverUI(); thomae(); zUI(); errors();
