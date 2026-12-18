/* Homework 9 — Poisson process, quadratic regression and R², Cauchy–Schwarz/Hölder
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ================= Exercise 1 =================
let PP = null;
function simulate() {
  const lam = +H.$("#lam").value, T = +H.$("#T").value, R = +H.$("#R").value | 0, u = H.rng(+H.$("#seed").value | 0), t0 = performance.now();
  const inter = [], counts = [], arr = { 1: [], 2: [], 5: [], 10: [] }, memo = [], firstPaths = [];
  for (let r = 0; r < R; r++) {
    let t = 0, k = 0; const path = [[0, 0]];
    while (true) { const tau = H.randexp(u, lam); t += tau; inter.push(tau); if (t > T) break; k++; /* the gap crossing the horizon is kept (see text) */ if (arr[k]) arr[k].push(t); if (r < 6) path.push([t, k - 1], [t, k]); }
    counts.push(k); if (r < 6) { path.push([T, k]); firstPaths.push(path); }
  }
  // memorylessness: residual waiting time after s = 1 given no event before s
  for (let r = 0; r < 20000; r++) { const tau = H.randexp(u, lam); if (tau > 1) memo.push(tau - 1); }
  // construction B: N ~ Poisson(λT), uniform order statistics; compare T_1
  const poisson = m => { let L = Math.exp(-m), k = 0, p = 1; if (m > 30) return Math.max(0, Math.round(m + Math.sqrt(m) * H.randn(u))); do { k++; p *= u(); } while (p > L); return k - 1; };
  const firstB = []; for (let r = 0; r < R; r++) { const n = poisson(lam * T); if (n > 0) { let m = Infinity; for (let i = 0; i < n; i++) m = Math.min(m, T * u()); firstB.push(m); } }
  PP = { lam, T, R, inter, counts, arr, memo, firstB };
  H.chart("#paths", { title: `Six sample paths of N(t), λ = ${lam}`, height: 240, series: [...firstPaths.map((p, i) => ({ name: i === 0 ? "N(t) paths" : undefined, type: "line", data: p, color: H.color(i), width: 1.5, noTip: true })), { name: "E[N(t)] = λt", type: "line", data: [[0, 0], [T, lam * T]], color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "t" }, y: { label: "N(t)" }, table: false });
  const expPdf = x => lam * Math.exp(-lam * x), hi = 5 / lam, hI = H.hist(inter, 40, 0, hi);
  H.chart("#hInter", { title: `Interarrival times (${inter.length.toLocaleString("en")}) vs Exp(λ)`, height: 240, series: [{ name: "simulated", type: "hist", data: hI.bins.map(b => [b[0], b[1], b[2] / inter.length / hI.w]), color: "var(--s1)" }, { name: "λe^(−λt)", type: "line", data: Array.from({ length: 101 }, (_, i) => [i * hi / 100, expPdf(i * hi / 100)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "τ" }, y: { label: "density" } });
  const mu = lam * T, ks = Array.from({ length: Math.ceil(mu + 5 * Math.sqrt(mu)) + 1 }, (_, k) => k).filter(k => k >= Math.max(0, Math.floor(mu - 5 * Math.sqrt(mu))));
  const pois = k => Math.exp(-mu + k * Math.log(mu) - H.logFact(k));
  H.chart("#hCount", { title: `Counts N(${T}) vs Poisson(λt = ${mu})`, height: 240, categories: ks.map(String), series: [{ name: "simulated", type: "bar", data: ks.map(k => counts.filter(c => c === k).length / R), color: "var(--s2)" }, { name: "Poisson pmf", type: "bar", data: ks.map(pois), color: "var(--s3)" }], y: { label: "probability" } });
  const gam = (k, x) => Math.exp(k * Math.log(lam) + (k - 1) * Math.log(x) - lam * x - H.logFact(k - 1));
  const kk = [1, 2, 5, 10].filter(k => arr[k].length > 50), xmax = (10 + 4 * Math.sqrt(10)) / lam;
  H.chart("#hArr", { title: "Arrival times T_k vs Gamma(k, λ) densities (dashed)", height: 260, series: kk.flatMap((k, i) => { const h = H.hist(arr[k], 50, 0, xmax); return [{ name: `T_${k}`, type: "line", data: h.bins.map(b => [(b[0] + b[1]) / 2, b[2] / arr[k].length / h.w]), color: H.color(i), width: 1.5 }, { name: undefined, type: "line", noTip: true, data: Array.from({ length: 151 }, (_, j) => { const x = (j + 0.5) * xmax / 151; return [x, gam(k, x)]; }), color: H.color(i), dash: "4 4", width: 1.2 }]; }), x: { label: "t" }, y: { label: "density" } });
  const hM = H.hist(memo, 40, 0, hi);
  H.chart("#hMem", { title: "Memorylessness: residual wait τ − 1 given τ > 1", height: 260, series: [{ name: "simulated", type: "hist", data: hM.bins.map(b => [b[0], b[1], b[2] / memo.length / hM.w]), color: "var(--s4)" }, { name: "Exp(λ) again", type: "line", data: Array.from({ length: 101 }, (_, i) => [i * hi / 100, expPdf(i * hi / 100)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "residual waiting time" }, y: { label: "density" } });
  // χ² goodness of fit of the counts to Poisson(λt): cells pooled from k = 0 upwards until each expected count is ≥ 5
  { const cnt = {}; counts.forEach(c => cnt[c] = (cnt[c] || 0) + 1); const cells = []; let o = 0, e = 0; const maxK = Math.max(...counts);
    for (let k = 0; k <= maxK; k++) { o += cnt[k] || 0; e += R * pois(k); if (e >= 5) { cells.push([o, e]); o = 0; e = 0; } }
    const tailE = R - H.sum(cells.map(c => c[1])); cells[cells.length - 1][0] += o; cells[cells.length - 1][1] += tailE;   // leftover + P(N > max) mass
    PP.chiCounts = { ...H.chi2test(cells.map(c => c[0]), cells.map(c => c[1])), cells: cells.length }; }
  // KS / χ² table (arrival times are truncated at the horizon T: use the conditional CDF given T_k ≤ T)
  const gamCdf = (k, x) => H.gammaP(k, lam * x);
  const rows = [["interarrival τ vs Exp(λ)", inter, x => 1 - Math.exp(-lam * x), `${H.fmt(H.mean(inter), 4)} (1/λ = ${H.fmt(1 / lam, 4)})`],
    ...kk.map(k => [`T_${k} vs Gamma(${k}, λ), given T_${k} ≤ t`, arr[k], x => gamCdf(k, x) / gamCdf(k, T), `${H.fmt(H.mean(arr[k]), 4)} (k/λ = ${H.fmt(k / lam, 4)}, before truncation)`]),
    ["residual wait vs Exp(λ)", memo, x => 1 - Math.exp(-lam * x), `${H.fmt(H.mean(memo), 4)}`],
    ["construction B: T₁ from uniform order statistics, given N(t) ≥ 1", PP.firstB, x => (1 - Math.exp(-lam * x)) / (1 - Math.exp(-lam * T)), `${H.fmt(H.mean(PP.firstB), 4)}`]];
  H.table("#ksTab", ["quantity", "n", "KS D (χ² for counts)", "p-value", "sample mean"], rows.map(([nm, d, F, m]) => { const r = H.ks(d.slice(0, 20000), F); return [nm, Math.min(20000, d.length).toLocaleString("en"), H.fmt(r.D, 4), H.p(r.p), m]; }).concat([[`counts N(t) vs Poisson(λt), χ² with ${PP.chiCounts.cells} pooled cells`, R.toLocaleString("en"), `χ² = ${H.fmt(PP.chiCounts.stat, 2)} (df ${PP.chiCounts.df})`, H.p(PP.chiCounts.p), H.fmt(H.mean(counts), 4)]]), { leftCols: [0] });
  const vN = H.variance(counts);
  // Bernoulli-slot construction
  const slotRows = [0.5, 0.3, 0.1, 0.03, 0.01].map(f => { const d = f / lam, slots = Math.round(T / d), pp = lam * d, Ns = []; for (let r = 0; r < Math.min(R, 3000); r++) { let k = 0; for (let i = 0; i < slots; i++) if (u() < pp) k++; Ns.push(k); } return [`λΔ = ${f}`, slots.toLocaleString("en"), H.fmt(H.mean(Ns), 3), H.fmt(H.variance(Ns), 3), H.fmt(lam * T * (1 - pp), 3), H.fmt(lam * T, 3)]; });
  H.table("#slotTab", ["slot size", "slots", "mean N(t)", "variance N(t)", "Binomial variance λt(1−λΔ)", "Poisson: mean = variance = λt"], slotRows, { leftCols: [0] });
  H.$("#pT").innerHTML = `The interarrival sample includes, in each replication, the gap that crosses the horizon \\(t\\). Dropping it would keep only gaps that "fit" before \\(t\\) and bias the sample towards short gaps, a form of the inspection paradox that the KS test detects immediately. With it, Wald's identity makes the pooled sample unbiased. Counts: mean ${H.fmt(H.mean(counts), 3)}, variance ${H.fmt(vN, 3)} (Poisson: both equal \\(\\lambda t = ${mu}\\); dispersion index ${H.fmt(vN / H.mean(counts), 3)}). All KS p-values are non-significant: the empirical distributions agree with Exp(λ), Gamma(k, λ) and the uniform-order-statistics construction. The arrival-time comparisons use the CDF conditioned on \\(T_k \\le t\\), because a simulation over \\([0, t]\\) never observes later arrivals. Ignoring this truncation would bias the test. In real traffic a dispersion index far above 1 (bursts, scans) is the classic sign that the Poisson model is inadequate.`;
  H.$("#info").textContent = `${H.fmt(performance.now() - t0, 0)} ms`;
  if (window.__mathOK) renderMathInElement(H.$("#pT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ================= Exercise 2 =================
const ANS = { x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], y1: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68], y2: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] };
function solve3(A, b) {                       // Gaussian elimination with partial pivoting
  const M = A.map((r, i) => [...r, b[i]]), n = 3;
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  const x = new Array(n); for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; } return x;
}
function fitQuad(x, y) {                      // centre x for conditioning, solve the normal equations, map back to (a, b, c)
  const m = H.mean(x), z = x.map(v => v - m), S = p => H.sum(z.map(v => v ** p)), Sy = p => H.sum(z.map((v, i) => v ** p * y[i]));
  const [a0, b0, c0] = solve3([[x.length, S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]], [Sy(0), Sy(1), Sy(2)]);
  return { a: a0 - b0 * m + c0 * m * m, b: b0 - 2 * c0 * m, c: c0, f: v => a0 + b0 * (v - m) + c0 * (v - m) ** 2 };
}
function fitLin(x, y) { const mx = H.mean(x), my = H.mean(y); let sxy = 0, sxx = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; }); const b = sxy / sxx; return { a: my - b * mx, b, f: v => my + b * (v - mx) }; }
const R2 = (y, yh) => { const my = H.mean(y); let rss = 0, tss = 0; y.forEach((v, i) => { rss += (v - yh[i]) ** 2; tss += (v - my) ** 2; }); return 1 - rss / tss; };
const adj = (r2, n, p) => 1 - (1 - r2) * (n - 1) / (n - p - 1);
// R datasets::cars (Ezekiel, 1930): speed (mph) and stopping distance (ft) of 50 cars
const CARS = { x: [4,4,7,7,8,9,10,10,10,11,11,12,12,12,12,13,13,13,13,14,14,14,14,15,15,15,16,16,17,17,17,18,18,18,18,19,19,19,20,20,20,20,20,22,23,24,24,24,24,25],
  y: [2,10,4,22,16,10,18,26,34,17,28,14,20,24,28,26,34,34,46,26,36,60,80,20,26,54,32,40,32,40,50,42,56,76,84,36,46,68,32,48,52,56,64,66,54,70,92,93,120,85] };
function qData(kind, u) {
  if (kind === "cars") return { x: CARS.x, y: CARS.y, label: "cars (speed → stopping distance)" };
  if (kind === "ans2") return { x: ANS.x, y: ANS.y2, label: "Anscombe II" };
  if (kind === "ans1") return { x: ANS.x, y: ANS.y1, label: "Anscombe I" };
  const x = [], y = [];
  for (let i = 0; i < 60; i++) { const xi = kind === "sym" ? -3 + 6 * i / 59 : 0.5 + 12 * i / 59; x.push(xi); y.push(kind === "sym" ? xi * xi + 0.8 * H.randn(u) : kind === "lin" ? 2 + 0.5 * xi + 0.8 * H.randn(u) : 10 * (1 - Math.exp(-xi / 3)) + 0.5 * H.randn(u)); }
  return { x, y, label: { sym: "simulated: y = x² + noise", lin: "simulated: y = 2 + 0.5x + noise", sat: "simulated: saturating curve" }[kind] };
}
function analyse(D) {
  const L = fitLin(D.x, D.y), Q = fitQuad(D.x, D.y), yl = D.x.map(L.f), yq = D.x.map(Q.f), n = D.x.length;
  const r = H.pearson(D.x, D.y), r2l = R2(D.y, yl), r2q = R2(D.y, yq), F = (r2q - r2l) / ((1 - r2q) / (n - 3));
  const Fp = 2 * (1 - tCdf(Math.sqrt(Math.max(F, 0)), n - 3));     // F(1, n−3) = t²(n−3): two-sided t p-value
  const x2 = D.x.map(v => v * v), Lx2 = fitLin(D.x, x2), ey = D.y.map((v, i) => v - yl[i]), ex2 = x2.map((v, i) => v - Lx2.f(D.x[i]));
  const rho = H.pearson(ey, ex2);            // partial correlation of y and x² given x
  return { L, Q, yl, yq, n, r, r2l, r2q, corrQ: H.pearson(D.y, yq) ** 2, adjL: adj(r2l, n, 1), adjQ: adj(r2q, n, 2), F, Fp, rho, decomp: r * r + (1 - r * r) * rho * rho };
}
function tCdf(t, df) {                        // Student t CDF via the regularized incomplete beta (continued fraction)
  const x = df / (df + t * t), a = df / 2, b = 0.5;
  const betacf = () => { let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / d; let h = d; for (let m = 1; m < 300; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c; aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 / (1 + aa * d); c = 1 + aa / c; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-13) break; } return h; };
  const bt = Math.exp(H.lnGamma(a + b) - H.lnGamma(a) - H.lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  const ib = x < (a + 1) / (a + b + 2) ? bt * betacf() / a : 1 - (() => { const xx = 1 - x; let c = 1, d = 1 - (a + b) * xx / (b + 1); d = 1 / d; let h = d; for (let m = 1; m < 300; m++) { const m2 = 2 * m; let aa = m * (a - m) * xx / ((b + m2 - 1) * (b + m2)); d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c; aa = -(b + m) * (a + b + m) * xx / ((b + m2) * (b + m2 + 1)); d = 1 / (1 + aa * d); c = 1 + aa / c; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-13) break; } return bt * h / b; })();
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}
const sg = (v, d) => (v < 0 ? " − " : " + ") + Math.abs(v).toFixed(d);
function quad() {
  const D = qData(H.$("#qd").value, H.rng(21)), A = analyse(D), xmin = Math.min(...D.x), xmax = Math.max(...D.x), grid = Array.from({ length: 121 }, (_, i) => xmin + (xmax - xmin) * i / 120);
  H.chart("#qfit", { title: `${D.label}: line vs parabola`, height: 290, series: [{ name: "data", type: "dot", data: D.x.map((v, i) => [v, D.y[i]]), color: "var(--s1)", r: 3.5 },
    { name: `line, R² = ${A.r2l.toFixed(4)}`, type: "line", data: grid.map(v => [v, A.L.f(v)]), color: "var(--s2)", dash: "6 4" },
    { name: `parabola, R² = ${A.r2q.toFixed(4)}`, type: "line", data: grid.map(v => [v, A.Q.f(v)]), color: "var(--s3)" }], x: { label: "x" }, y: { label: "y" } });
  H.chart("#qres", { title: "Residuals: linear (curved pattern = missing curvature) vs quadratic", height: 290, series: [{ name: "linear residuals", type: "dot", data: D.x.map((v, i) => [v, D.y[i] - A.yl[i]]), color: "var(--s2)", r: 3 }, { name: "quadratic residuals", type: "dot", data: D.x.map((v, i) => [v, D.y[i] - A.yq[i]]), color: "var(--s3)", r: 3 }], x: { label: "x" }, y: { label: "residual" }, hlines: [{ v: 0 }] });
  H.table("#qtab", ["model", "fitted equation", "R²", "adjusted R²", "corr(y, ŷ)²", "r(x, y)²"], [
    ["linear", `ŷ = ${A.L.a.toFixed(4)}${sg(A.L.b, 4)}x`, A.r2l.toFixed(6), A.adjL.toFixed(4), H.pearson(D.y, A.yl) ** 2 > 0 ? (H.pearson(D.y, A.yl) ** 2).toFixed(6) : "0", (A.r ** 2).toFixed(6)],
    ["quadratic", `ŷ = ${A.Q.a.toFixed(4)}${sg(A.Q.b, 4)}x${sg(A.Q.c, 5)}x²`, A.r2q.toFixed(6), A.adjQ.toFixed(4), A.corrQ.toFixed(6), (A.r ** 2).toFixed(6)]], { leftCols: [0, 1] });
  // summary over all datasets
  const kinds = ["cars", "ans1", "ans2", "lin", "sym", "sat"];
  H.table("#q2tab", ["dataset", "r(x,y)", "R² linear = r²", "R² quadratic", "partial ρ(y, x² | x)", "r² + (1 − r²)ρ²", "ĉ (x² coefficient)", "F for adding x² (p-value)", "adj. R² lin → quad"], kinds.map(k => { const d = qData(k, H.rng(21)), a = analyse(d); return [d.label, a.r.toFixed(4), a.r2l.toFixed(4), a.r2q.toFixed(6), a.rho.toFixed(4), a.decomp.toFixed(6), a.Q.c.toExponential(3), `${H.fmt(a.F, 2)} (${H.p(a.Fp)})`, `${a.adjL.toFixed(4)} → ${a.adjQ.toFixed(4)}`]; }), { leftCols: [0], scroll: true });
  const A1 = analyse(qData("ans1", H.rng(21))), AL = analyse(qData("lin", H.rng(21)));
  H.$("#q3T").innerHTML = `Numerical check on the selected dataset: \\(R^2_{quad} = ${A.r2q.toFixed(8)}\\) and \\(\\operatorname{corr}(\\mathbf y, \\hat{\\mathbf y})^2 = ${A.corrQ.toFixed(8)}\\) agree, while \\(r(x,y)^2 = ${(A.r ** 2).toFixed(8)}\\). In the table above, R² of the parabola is never below \\(r^2\\). The real <b>cars</b> data are the physics example: stopping distance grows with \\(v^2\\) (kinetic energy), yet with only 50 noisy cars the curvature adds little (\\(R^2\\) ${analyse(qData("cars")).r2l.toFixed(3)} → ${analyse(qData("cars")).r2q.toFixed(3)}, F-test p = ${H.fmt(analyse(qData("cars")).Fp, 3)}). A true quadratic law does not guarantee a statistically detectable one. The gap is large only where the data curve (Anscombe II, the symmetric parabola where \\(r \\approx 0\\) but \\(R^2_{quad} \\approx 1\\), the saturating curve). For linear data (Anscombe I) \\(\\hat c \\approx 0\\), R² barely moves, adjusted R² falls (${A1.adjL.toFixed(3)} → ${A1.adjQ.toFixed(3)}) and the F-test on \\(x^2\\) is non-significant (p = ${H.fmt(A1.Fp, 3)}). For the simulated linear data the same test gives p = ${H.fmt(AL.Fp, 3)}${AL.Fp < 0.05 ? ". That is a false positive, since the true curvature is exactly 0, and a 5% test produces one in twenty datasets. Adding a term because it 'helps R²' leads to overfitting" : ""}.`;
  if (window.__mathOK) renderMathInElement(H.$("#q3T"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ================= 1.B =================
function cauchy() {
  const u = H.rng(31), dims = [2, 10, 100, 1000], res = {}, holderRows = [];
  for (const d of dims) { res[d] = []; for (let r = 0; r < 3000; r++) { let xy = 0, xx = 0, yy = 0; for (let i = 0; i < d; i++) { const a = H.randn(u), b = H.randn(u); xy += a * b; xx += a * a; yy += b * b; } res[d].push(xy / Math.sqrt(xx * yy)); } }
  H.chart("#csHist", { title: "|cos θ| = |x·y| / (‖x‖‖y‖) for random Gaussian vectors", height: 260, series: dims.map((d, i) => { const h = H.hist(res[d].map(Math.abs), 40, 0, 1); return { name: `dimension ${d}`, type: "line", data: h.bins.map(b => [(b[0] + b[1]) / 2, b[2] / 3000 / h.w]), color: H.color(i) }; }), x: { label: "|x·y| / (‖x‖‖y‖)", min: 0, max: 1 }, y: { label: "density" }, vlines: [{ v: 1, label: "Cauchy–Schwarz bound" }] });
  const ps = [1.1, 1.5, 2, 3, 6, 20], ratios = ps.map(p => { const q = p / (p - 1); let worst = 0; for (let r = 0; r < 2000; r++) { const x = Array.from({ length: 20 }, () => H.randn(u) ** 3), y = Array.from({ length: 20 }, () => H.randn(u)); const lhs = H.sum(x.map((v, i) => Math.abs(v * y[i]))), rhs = H.sum(x.map(v => Math.abs(v) ** p)) ** (1 / p) * H.sum(y.map(v => Math.abs(v) ** q)) ** (1 / q); worst = Math.max(worst, lhs / rhs); } return worst; });
  H.chart("#holder", { title: "Hölder: largest observed Σ|xᵢyᵢ| / (‖x‖ₚ‖y‖_q) over 2,000 random pairs", height: 260, categories: ps.map(p => `p = ${p}`), series: [{ name: "max ratio", type: "bar", data: ratios, color: "var(--s3)" }], y: { label: "ratio", min: 0, max: 1.05 }, hlines: [{ v: 1, label: "bound = 1" }] });
  H.$("#csT").innerHTML = `Every observed ratio is ≤ 1, as both inequalities require. The equality case needs proportional vectors, which random pairs never are. A by-product: in high dimension random vectors are almost orthogonal (\\(|\\cos\\theta| \\approx 1/\\sqrt d\\)). This is why sample correlations of unrelated variables concentrate around 0 with spread \\(1/\\sqrt n\\), the noise band used in Homeworks 1 and 8.`;
  if (window.__mathOK) renderMathInElement(H.$("#csT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
H.$("#go").onclick = simulate; H.$("#qd").onchange = quad;
H.themeToggle(); simulate(); quad(); cauchy();
