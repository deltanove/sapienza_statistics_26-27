/* Homework 10 — GBM and Ornstein–Uhlenbeck, Poisson limit of the Multinomial, Markov/Chebyshev
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ================= Task 1 =================
const LC = 400;                               // rate of the compensated Poisson process used as noise
let poisson;                                  // Knuth's multiplication method (small means only), bound to the simulation's RNG
function sims() {
  const g = id => +H.$(id).value, mu = g("#mu"), sg = g("#sg"), th = g("#th"), m = g("#m"), so = g("#so"), x0 = g("#x0"), T = g("#T"), P = Math.min(5000, g("#P") | 0), inc = H.$("#inc").value;
  const steps = 500, dt = T / steps, u = H.rng(10), t0 = performance.now();
  poisson = m => { const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= u(); } while (p > L); return k - 1; };
  const a = Math.exp(-th * dt), sOU = so * Math.sqrt((1 - a * a) / (2 * th));
  const keep = 12, PG = [], PO = [], every = 2;
  const mG = new Float64Array(steps + 1), vG = new Float64Array(steps + 1), mO = new Float64Array(steps + 1), vO = new Float64Array(steps + 1);
  const endG = [], endO = [], endGe = [], endOe = [], ouLag = [];
  for (let p = 0; p < P; p++) {
    let S = x0, X = x0, Se = x0, Xe = x0; const pg = [[0, S]], po = [[0, X]];
    for (let j = 1; j <= steps; j++) {
      const xi = inc === "rad" ? (u() < 0.5 ? -1 : 1) : inc === "pois" ? (poisson(LC * dt) - LC * dt) / Math.sqrt(LC * dt) : H.randn(u), dW = Math.sqrt(dt) * xi;
      S *= Math.exp((mu - 0.5 * sg * sg) * dt + sg * dW);
      X = m + (X - m) * a + sOU * xi;                          // exact OU step, driven by the same ξ
      Se *= 1 + mu * dt + sg * dW; Xe += th * (m - Xe) * dt + so * dW;   // Euler–Maruyama
      const k = j; const d1 = S - mG[k]; mG[k] += d1 / (p + 1); vG[k] += d1 * (S - mG[k]); const d2 = X - mO[k]; mO[k] += d2 / (p + 1); vO[k] += d2 * (X - mO[k]);  // Welford per time step (HW 4)
      if (p < keep && j % every === 0) { pg.push([j * dt, S]); po.push([j * dt, X]); }
      if (p < 200 && j > steps / 2) ouLag.push([p, j, X]);
    }
    endG.push(S); endO.push(X); endGe.push(Se); endOe.push(Xe); if (p < keep) { PG.push(pg); PO.push(po); }
  }
  mG[0] = x0; mO[0] = x0;
  const tt = Array.from({ length: steps + 1 }, (_, j) => j * dt), sel = tt.map((_, j) => j).filter(j => j % 5 === 0);
  const EG = t => x0 * Math.exp(mu * t), VG = t => x0 * x0 * Math.exp(2 * mu * t) * (Math.exp(sg * sg * t) - 1), EO = t => m + (x0 - m) * Math.exp(-th * t), VO = t => so * so / (2 * th) * (1 - Math.exp(-2 * th * t));
  const pathSeries = (paths, col) => paths.map((p, i) => ({ name: i === 0 ? `${keep} sample paths` : undefined, type: "line", data: p, color: col, width: 1.1, opacity: 0.55, noTip: true }));
  H.chart("#pG", { title: "Geometric Brownian motion S_t", height: 260, series: [...pathSeries(PG, "var(--s2)"), { name: "E S_t = S₀e^(μt)", type: "line", data: tt.map(t => [t, EG(t)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "t" }, y: { label: "S_t", min: 0 }, table: false });
  H.chart("#pO", { title: "Ornstein–Uhlenbeck X_t (same noise)", height: 260, series: [...pathSeries(PO, "var(--s1)"), { name: "E X_t", type: "line", data: tt.map(t => [t, EO(t)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }, { name: "±2 stationary SD", type: "line", data: tt.map(t => [t, m + 2 * so / Math.sqrt(2 * th)]), color: "var(--axis)", dash: "3 4", width: 1.2 }, { name: undefined, type: "line", noTip: true, data: tt.map(t => [t, m - 2 * so / Math.sqrt(2 * th)]), color: "var(--axis)", dash: "3 4", width: 1.2 }], x: { label: "t" }, y: { label: "X_t" }, table: false });
  H.chart("#mG", { title: `GBM: variance across ${P} paths vs theory`, height: 230, series: [{ name: "simulated Var S_t", type: "line", data: sel.map(j => [tt[j], vG[j] / Math.max(1, P - 1)]), color: "var(--s2)" }, { name: "S₀²e^(2μt)(e^(σ²t) − 1)", type: "line", data: sel.map(j => [tt[j], VG(tt[j])]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "t" }, y: { label: "variance", min: 0 } });
  H.chart("#mO", { title: "OU: variance across paths vs theory (saturates)", height: 230, series: [{ name: "simulated Var X_t", type: "line", data: sel.map(j => [tt[j], vO[j] / Math.max(1, P - 1)]), color: "var(--s1)" }, { name: "σ²(1 − e^(−2θt))/(2θ)", type: "line", data: sel.map(j => [tt[j], VO(tt[j])]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "t" }, y: { label: "variance", min: 0 } });
  const lg = endG.map(Math.log), mL = Math.log(x0) + (mu - 0.5 * sg * sg) * T, sL = sg * Math.sqrt(T), hL = H.hist(lg, 40, mL - 4 * sL, mL + 4 * sL);
  H.chart("#dG", { title: `ln S_T vs N((μ − σ²/2)T, σ²T): S_T is lognormal`, height: 230, series: [{ name: "simulated ln S_T", type: "hist", data: hL.bins.map(b => [b[0], b[1], b[2] / P / hL.w]), color: "var(--s2)" }, { name: "normal density", type: "line", data: Array.from({ length: 101 }, (_, i) => { const x = mL - 4 * sL + i * 8 * sL / 100; return [x, H.normPdf((x - mL) / sL) / sL]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "ln S_T" }, y: { label: "density" } });
  const mOT = EO(T), sOT = Math.sqrt(VO(T)), hO = H.hist(endO, 40, mOT - 4 * sOT, mOT + 4 * sOT);
  H.chart("#dO", { title: "X_T vs its Gaussian law", height: 230, series: [{ name: "simulated X_T", type: "hist", data: hO.bins.map(b => [b[0], b[1], b[2] / P / hO.w]), color: "var(--s1)" }, { name: "N(E X_T, Var X_T)", type: "line", data: Array.from({ length: 101 }, (_, i) => { const x = mOT - 4 * sOT + i * 8 * sOT / 100; return [x, H.normPdf((x - mOT) / sOT) / sOT]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "X_T" }, y: { label: "density" } });
  // autocorrelation of OU (second half of the horizon, 200 paths) and of GBM log-returns
  const lags = Array.from({ length: 40 }, (_, h) => h * 2), byPath = {}; ouLag.forEach(([p, j, X]) => (byPath[p] = byPath[p] || []).push(X));
  const acfOU = lags.map(h => { let num = 0, den = 0; const all = Object.values(byPath).flat(), mm = H.mean(all); for (const arr of Object.values(byPath)) for (let i = 0; i + h < arr.length; i++) num += (arr[i] - mm) * (arr[i + h] - mm); for (const v of all) den += (v - mm) ** 2; return num / den * all.length / Object.values(byPath).reduce((s, arr) => s + Math.max(0, arr.length - h), 0); });
  H.chart("#acf", { title: "OU autocorrelation vs e^(−θ·lag)", height: 230, series: [{ name: "simulated ACF", type: "line", data: lags.map((h, i) => [h * dt, acfOU[i]]), color: "var(--s1)" }, { name: "e^(−θh)", type: "line", data: lags.map(h => [h * dt, Math.exp(-th * h * dt)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "lag h" }, y: { label: "autocorrelation", min: -0.2, max: 1 } });
  H.chart("#euler", { title: "Exact scheme vs Euler–Maruyama at T (same noise)", height: 230, categories: ["mean S_T", "SD S_T", "mean X_T", "SD X_T"], series: [{ name: "exact", type: "bar", data: [H.mean(endG), H.sd(endG), H.mean(endO), H.sd(endO)], color: "var(--s1)" }, { name: "Euler–Maruyama", type: "bar", data: [H.mean(endGe), H.sd(endGe), H.mean(endOe), H.sd(endOe)], color: "var(--s2)" }, { name: "theory", type: "bar", data: [EG(T), Math.sqrt(VG(T)), EO(T), Math.sqrt(VO(T))], color: "var(--s3)" }], y: { label: "value" } });
  const ksG = H.ks(lg, x => H.normCdf((x - mL) / sL)), ksO = H.ks(endO, x => H.normCdf((x - mOT) / sOT));
  H.table("#cmpTab", ["property", "GBM", "Ornstein–Uhlenbeck"], [
    ["dynamics", "multiplicative, drift ∝ level", "additive noise, drift pulls towards m"],
    [`E[·] at T = ${T}: simulated ± Monte Carlo SE / theory`, `${H.fmt(H.mean(endG), 4)} ± ${H.fmt(H.sd(endG) / Math.sqrt(P), 3)} / ${H.fmt(EG(T), 4)}`, `${H.fmt(H.mean(endO), 4)} ± ${H.fmt(H.sd(endO) / Math.sqrt(P), 3)} / ${H.fmt(EO(T), 4)}`],
    [`Var[·] at T: simulated / theory (GBM's sample variance is very noisy: lognormal tails)`, `${H.fmt(H.variance(endG), 4)} / ${H.fmt(VG(T), 4)}`, `${H.fmt(H.variance(endO), 4)} / ${H.fmt(VO(T), 4)}`],
    ["variance as t → ∞", "grows exponentially", `→ σ²/(2θ) = ${H.fmt(so * so / (2 * th), 4)}`],
    ["marginal law", "lognormal, right-skewed, > 0", "Gaussian, symmetric, can be < 0"],
    ["KS test at T against the exact law (p-value)", `ln S_T vs N((μ−σ²/2)T, σ²T): D = ${H.fmt(ksG.D, 4)}, p = ${H.p(ksG.p)}`, `X_T vs N(E X_T, Var X_T): D = ${H.fmt(ksO.D, 4)}, p = ${H.p(ksO.p)}`],
    ["memory", "independent log-returns", `autocorrelation e^(−θh), half-life ${H.fmt(Math.log(2) / th, 3)}`],
    ["typical security metric", "cumulative data exfiltrated, botnet size, growth of a vulnerability backlog", "CPU load, request rate around a baseline, anomaly score after an incident"]], { leftCols: [0, 1, 2] });
  H.$("#gT").innerHTML = `The two families react to the same noise in opposite ways. GBM paths fan out without bound: the spread grows like \\(e^{\\sigma^2 t}\\) and a few paths dominate (lognormal skew; the median \\(S_0e^{(\\mu-\\sigma^2/2)t}\\) is below the mean). OU paths forget their starting point after a few half-lives and settle into a stationary band \\(m \\pm 2\\sigma/\\sqrt{2\\theta}\\). For anomaly detection, an OU-like metric has a stable baseline and fixed thresholds work. A GBM-like metric needs thresholds on <em>log-returns</em>, because its level has no stable distribution. Euler–Maruyama is biased for large \\(\\Delta t\\); with ${steps} steps the bias is small, but the exact scheme has none. With Rademacher or compensated-Poisson increments the results are indistinguishable at this resolution (Donsker). The KS tests at \\(T\\) confirm the exact laws. With non-Gaussian increments a small, \\(\\Delta t\\)-dependent deviation can appear in the extreme tails.`;
  H.$("#info").textContent = `${(P * steps).toLocaleString("en")} steps in ${H.fmt(performance.now() - t0, 0)} ms`;
  if (window.__mathOK) renderMathInElement(H.$("#gT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ================= Task 2 =================
const lf = H.logFact;
const binomPmf = (k, n, p) => k > n ? 0 : Math.exp(lf(n) - lf(k) - lf(n - k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
const poisPmf = (k, l) => Math.exp(-l + k * Math.log(l) - lf(k));
const multPmf = (a, b, n, p1, p2) => a + b > n ? 0 : Math.exp(lf(n) - lf(a) - lf(b) - lf(n - a - b) + a * Math.log(p1) + b * Math.log(p2) + (n - a - b) * Math.log1p(-p1 - p2));
function multinom() {
  const l1 = +H.$("#l1").value, l2 = +H.$("#l2").value, nm = Math.max(5, +H.$("#nm").value | 0), K = Math.ceil(l1 + 6 * Math.sqrt(l1) + 6);
  const ks = Array.from({ length: K + 1 }, (_, k) => k);
  H.chart("#pmf", { title: `Marginal of N₁: Binomial(n, λ₁/n) for several n vs Poisson(λ₁ = ${l1})`, height: 260, series: [
    ...[Math.max(Math.ceil(l1 + l2) + 1, 5), nm, 1000].map((n, i) => ({ name: `n = ${n}`, type: "line", data: ks.map(k => [k, binomPmf(k, n, l1 / n)]), color: H.color(i), width: 1.5 })),
    { name: "Poisson(λ₁)", type: "dot", data: ks.map(k => [k, poisPmf(k, l1)]), color: "var(--text-primary)", r: 3.5 }], x: { label: "k" }, y: { label: "probability", min: 0 } });
  const ns = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000].filter(n => n > l1 + l2 + 1);
  const tvB = ns.map(n => { let s = 0; for (let k = 0; k <= Math.max(K, 60); k++) s += Math.abs(binomPmf(k, n, l1 / n) - poisPmf(k, l1)); return s / 2; });
  const KK = Math.ceil(Math.max(l1, l2) + 6 * Math.sqrt(Math.max(l1, l2)) + 6);
  const tvM = ns.map(n => { let s = 0, massM = 0, massP = 0; for (let a = 0; a <= KK; a++) for (let b = 0; b <= KK; b++) { const pm = multPmf(a, b, n, l1 / n, l2 / n), pp = poisPmf(a, l1) * poisPmf(b, l2); s += Math.abs(pm - pp); massM += pm; massP += pp; } return (s + (1 - massM) + (1 - massP)) / 2; });
  H.chart("#tv", { title: "Total-variation distance to the Poisson limit (log–log)", height: 260, series: [
    { name: "Binomial(n, λ₁/n) vs Poi(λ₁)", type: "line", data: ns.map((n, i) => [Math.log10(n), Math.log10(tvB[i])]), color: "var(--s1)" },
    { name: "Mult(n; λ₁/n, λ₂/n, ·) vs Poi(λ₁)⊗Poi(λ₂)", type: "line", data: ns.map((n, i) => [Math.log10(n), Math.log10(Math.max(1e-16, tvM[i]))]), color: "var(--s2)" },
    { name: "Le Cam bound λ₁²/n", type: "line", data: ns.map(n => [Math.log10(n), Math.log10(l1 * l1 / n)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "log₁₀ n" }, y: { label: "log₁₀ d_TV" } });
  const A = Math.min(9, KK), diff = Array.from({ length: A + 1 }, (_, a) => Array.from({ length: A + 1 }, (_, b) => multPmf(a, b, nm, l1 / nm, l2 / nm) - poisPmf(a, l1) * poisPmf(b, l2))), mx = Math.max(...diff.flat().map(Math.abs));
  H.heatmap("#joint", { title: `Joint pmf difference: Multinomial(n = ${nm}) − product of Poissons`, matrix: diff, min: -mx, max: mx, diverging: true, rowLabels: Array.from({ length: A + 1 }, (_, i) => String(i)), colLabels: Array.from({ length: A + 1 }, (_, i) => String(i)), xLabel: "N₂", yLabel: "N₁", fmt: v => v.toExponential(1) });
  H.chart("#cov", { title: "Cov(N₁, N₂) = −λ₁λ₂/n → 0: asymptotic independence", height: 260, series: [{ name: "exact covariance", type: "line", data: ns.map(n => [Math.log10(n), -l1 * l2 / n]), color: "var(--s3)" }], x: { label: "log₁₀ n" }, y: { label: "covariance" }, hlines: [{ v: 0 }] });
  const slope = (() => { const x = ns.map(Math.log10), y = tvB.map(Math.log10), mxx = H.mean(x), myy = H.mean(y); let a = 0, b = 0; x.forEach((v, i) => { a += (v - mxx) * (y[i] - myy); b += (v - mxx) ** 2; }); return a / b; })();
  H.$("#mT").innerHTML = `The total-variation distance falls with a log–log slope of ${H.fmt(slope, 3)}, the \\(O(1/n)\\) rate, and stays below Le Cam's bound \\(\\lambda_1^2/n\\). At \\(n = ${nm}\\) the joint Multinomial already differs from the product of Poissons by at most ${H.fmt(mx, 3)} in any cell. The red/blue pattern shows the residual <em>negative</em> dependence: the Multinomial puts slightly too little mass where both counts are large. The covariance \\(-\\lambda_1\\lambda_2/n\\) vanishes in the limit.`;
  if (window.__mathOK) renderMathInElement(H.$("#mT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ================= Task 3 =================
function bounds() {
  const as = Array.from({ length: 60 }, (_, i) => 0.25 + i * 0.1), L = Math.log10;
  // all variables scaled to mean 1 for Markov
  const tails = { "Exponential(1)": a => Math.exp(-a), "Uniform(0,2)": a => Math.max(0, 1 - a / 2), "Pareto(α=2.5, mean 1)": a => { const xm = 0.6; return a < xm ? 1 : (xm / a) ** 2.5; }, "two-point {0, a₀=3} (Markov-tight at a = 3)": a => a <= 3 ? 1 / 3 : 0 };
  H.chart("#mk", { title: "Markov: P(X ≥ a) vs E[X]/a, all with E[X] = 1", height: 270, series: [...Object.entries(tails).map(([n, f], i) => ({ name: n, type: "line", data: as.map(a => [a, L(Math.max(1e-6, f(a)))]), color: H.color(i) })), { name: "Markov bound 1/a", type: "line", data: as.map(a => [a, L(Math.min(1, 1 / a))]), color: "var(--text-primary)", dash: "5 4", width: 1.8 }], x: { label: "a" }, y: { label: "log₁₀ probability", min: -6, max: 0.1 } });
  const kk = Array.from({ length: 50 }, (_, i) => 1 + i * 0.1);
  const two = { "Normal": k => 2 * (1 - H.normCdf(k)), "Uniform": k => Math.max(0, 1 - k / Math.sqrt(3)), "Laplace": k => Math.exp(-k * Math.SQRT2), "Student t₅ (heavy tails)": k => { const s = Math.sqrt(5 / 3), t = k * s; return 2 * (1 - tCdf5(t)); }, "three-point (Chebyshev-tight at k = 2)": k => k <= 2 ? 1 / 4 : 0 };
  H.chart("#ch", { title: "Chebyshev: P(|X − μ| ≥ kσ) vs 1/k²", height: 270, series: [...Object.entries(two).map(([n, f], i) => ({ name: n, type: "line", data: kk.map(k => [k, L(Math.max(1e-6, f(k)))]), color: i < 4 ? H.color(i) : "#ee7fac" })), { name: "Chebyshev 1/k²", type: "line", data: kk.map(k => [k, L(1 / (k * k))]), color: "var(--text-primary)", dash: "5 4", width: 1.8 }], x: { label: "k" }, y: { label: "log₁₀ probability", min: -6, max: 0.1 } });
  const u = H.rng(4), N = 200000, ex = Array.from({ length: N }, () => H.randexp(u, 1)), mc3 = ex.filter(x => x >= 3).length / N, mcCheb = ex.filter(x => Math.abs(x - 1) >= 2).length / N;
  H.$("#cT").innerHTML = `Both bounds hold for every distribution, and the dashed line is never crossed. They are <b>sharp</b>: a two-point law \\(P(X=0)=\\tfrac23, P(X=3)=\\tfrac13\\) attains Markov at \\(a = 3\\), and the three-point law \\(P(X=\\pm2) = \\tfrac18, P(X=0) = \\tfrac34\\) (\\(\\sigma = 1\\)) attains Chebyshev at \\(k = 2\\). For "nice" laws they are very loose. Monte Carlo check with \\(2\\cdot10^5\\) Exp(1) draws: \\(P(X \\ge 3) = ${H.fmt(mc3, 4)}\\) vs Markov 0.333; \\(P(|X - 1| \\ge 2) = ${H.fmt(mcCheb, 4)}\\) vs Chebyshev 0.25 (exact \\(e^{-3} = 0.0498\\)). A Normal 3σ event has probability 0.0027, while Chebyshev only guarantees 0.111. That gap is the price of assuming nothing. When the distribution is known, or the variable is a sum of many independent terms, use exact tails, the CLT or Chernoff bounds. When it is not (heavy-tailed traffic, new attack types), Chebyshev's guarantee is the honest one.`;
  if (window.__mathOK) renderMathInElement(H.$("#cT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function tCdf5(t) { // Student t with 5 degrees of freedom, closed form
  const x = t / Math.sqrt(5), th = Math.atan(x), s = Math.sin(th), c = Math.cos(th);
  return 0.5 + (th + s * c * (1 + 2 / 3 * c * c)) / Math.PI;
}
H.$("#go").onclick = sims; H.$("#mgo").onclick = multinom;
H.themeToggle(); sims(); multinom(); bounds();
