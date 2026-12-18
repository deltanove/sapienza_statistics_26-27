/* =====================================================================
   assets/js/stats.js — numerical core (pure functions, no DOM)
   Statistics for Cybersecurity · Homework 1–10 · A.Y. 2026/27

   H.rng / H.randn / H.randexp ...... seeded PRNG (mulberry32), Gaussian, exponential
   H.sum / H.mean / H.variance ...... descriptive statistics (Welford variance)
   H.pearson / H.spearman / H.rank .. correlation
   H.quantile / H.hist .............. order statistics and binning
   H.lnGamma / H.gammaP / H.gammaQ .. special functions (Lanczos, series, Lentz CF)
   H.erf / H.erfc / H.normCdf / ... . normal distribution
   H.chi2sf / H.chi2test / H.ks ..... goodness-of-fit tests
   H.fmt / H.p ...................... number formatting

   Loads in the browser (window.H) and in Node (globalThis.H) — see tests/.
   ===================================================================== */
(function (H) {
  "use strict";
  // ---------- random numbers ----------
  H.rng = function (seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  H.randn = function (u) { // Box-Muller (one value per call; simple and exact)
    let a = 0; while (a === 0) a = u();
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * u());
  };
  H.randexp = (u, rate) => -Math.log(1 - u()) / rate;

  // ---------- descriptive statistics ----------
  H.sum = a => { let s = 0; for (const v of a) s += v; return s; };
  H.mean = a => H.sum(a) / a.length;
  H.variance = function (a, ddof = 1) { // Welford, numerically stable
    let n = 0, m = 0, ss = 0;
    for (const x of a) { n++; const d = x - m; m += d / n; ss += d * (x - m); }
    return ss / (n - ddof);
  };
  H.sd = (a, ddof = 1) => Math.sqrt(H.variance(a, ddof));
  H.pearson = function (x, y) {
    const n = x.length, mx = H.mean(x), my = H.mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
    return sxy / Math.sqrt(sxx * syy);
  };
  H.rank = function (a) { // average ranks for ties
    const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    const r = new Array(a.length);
    for (let i = 0; i < idx.length;) {
      let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
      const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1;
    }
    return r;
  };
  H.spearman = (x, y) => H.pearson(H.rank(x), H.rank(y));
  H.quantile = function (sorted, q) {
    const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  };
  H.hist = function (data, nb, lo, hi) {
    if (lo === undefined) { lo = Infinity; hi = -Infinity; for (const v of data) { if (v < lo) lo = v; if (v > hi) hi = v; } }
    if (hi === lo) hi = lo + 1;
    const w = (hi - lo) / nb, c = new Array(nb).fill(0);
    for (const v of data) { let b = Math.floor((v - lo) / w); if (b === nb && v === hi) b = nb - 1; if (b >= 0 && b < nb) c[b]++; }
    return { lo, hi, w, counts: c, bins: c.map((k, i) => [lo + i * w, lo + (i + 1) * w, k]) };
  };

  // ---------- special functions ----------
  H.lnGamma = function (z) { // Lanczos, |rel err| < 1e-14
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - H.lnGamma(1 - z);
    z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  };
  H.gammaP = function (a, x) { // regularized lower incomplete gamma
    if (x <= 0) return 0;
    if (x < a + 1) { // series
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; }
      return sum * Math.exp(-x + a * Math.log(x) - H.lnGamma(a));
    }
    return 1 - H.gammaQ(a, x);
  };
  H.gammaQ = function (a, x) { // regularized upper incomplete gamma (Lentz continued fraction)
    if (x < a + 1) return 1 - H.gammaP(a, x);
    const FP = 1e-300; let b = x + 1 - a, c = 1 / FP, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < FP) d = FP; c = b + an / c; if (Math.abs(c) < FP) c = FP;
      d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break;
    }
    return Math.exp(-x + a * Math.log(x) - H.lnGamma(a)) * h;
  };
  H.chi2sf = (x, k) => H.gammaQ(k / 2, x / 2);           // P(χ²_k > x)
  H.erf = x => x >= 0 ? H.gammaP(0.5, x * x) : -H.gammaP(0.5, x * x);
  H.erfc = x => x >= 0 ? H.gammaQ(0.5, x * x) : 1 + H.gammaP(0.5, x * x);
  H.normCdf = z => 0.5 * H.erfc(-z / Math.SQRT2);
  H.normPdf = z => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  H.ksPvalue = function (D, n) { // asymptotic Kolmogorov distribution with Stephens' correction
    const sn = Math.sqrt(n), l = (sn + 0.12 + 0.11 / sn) * D;
    if (l < 0.2) return 1;
    let s = 0; for (let j = 1; j < 200; j++) { const t = 2 * (j % 2 ? 1 : -1) * Math.exp(-2 * j * j * l * l); s += t; if (Math.abs(t) < 1e-12) break; }
    return Math.min(1, Math.max(0, s));
  };
  H.ks = function (data, cdf) { // returns {D, p}
    const s = Float64Array.from(data).sort(), n = s.length; let D = 0;
    for (let i = 0; i < n; i++) { const F = cdf(s[i]); D = Math.max(D, (i + 1) / n - F, F - i / n); }
    return { D, p: H.ksPvalue(D, n) };
  };
  H.chi2test = function (obs, exp, ddofExtra = 0) { // pools nothing: caller must ensure exp >= 5
    let x = 0; for (let i = 0; i < obs.length; i++) x += (obs[i] - exp[i]) ** 2 / exp[i];
    const df = obs.length - 1 - ddofExtra; return { stat: x, df, p: H.chi2sf(x, df) };
  };
  H.logFact = n => H.lnGamma(n + 1);

  // ---------- formatting ----------
  H.fmt = function (v, d = 4) {
    if (v === null || v === undefined || Number.isNaN(v)) return "–";
    if (!isFinite(v)) return v > 0 ? "∞" : "−∞";
    const a = Math.abs(v);
    if (a !== 0 && (a < Math.max(1e-3, 10 ** -d) || a >= 1e6)) return v.toExponential(Math.max(1, d - 2)).replace("-", "−");
    return (+v.toFixed(d)).toString().replace("-", "−");
  };
  H.p = v => (v < 1e-4 ? "< 0.0001" : H.fmt(v, 4));
})(globalThis.H = globalThis.H || {});
