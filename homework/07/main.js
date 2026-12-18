/* Homework 7 — Modes of convergence; conditional probability and Bayes
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ================= Part A =================
function counterexamples() {
  const u = H.rng(17), paths = 3, Nmax = 256;
  const tw = (n, U) => { const k = Math.floor(Math.log2(n)), j = n - 2 ** k; return U >= j / 2 ** k && U < (j + 1) / 2 ** k ? 1 : 0; };
  const Us = Array.from({ length: paths }, () => u());
  H.chart("#cx1", { title: "Three paths X_n(ω) and P(X_n = 1)", height: 230, series: [...Us.map((U, i) => ({ name: i === 0 ? "paths (offset for visibility)" : undefined, type: "step", data: Array.from({ length: Nmax }, (_, t) => [t + 1, tw(t + 1, U) + i * 0.04]), color: H.color(i), width: 1.2, noTip: true })),
    { name: "P(X_n = 1) = 2^−k", type: "line", data: Array.from({ length: Nmax }, (_, t) => [t + 1, 2 ** -Math.floor(Math.log2(t + 1))]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "n" }, y: { label: "X_n", min: -0.05, max: 1.2 }, table: false });
  const ns = Array.from({ length: 60 }, (_, i) => Math.round(1.12 ** i)).filter((v, i, a) => a.indexOf(v) === i), R = 20000;
  const draws = Array.from({ length: R }, () => u());
  H.chart("#cx2", { title: "X_n = n·1{U < 1/n}: P(X_n ≠ 0) vs E[X_n²]", height: 230, series: [
    { name: "P(X_n ≠ 0) = 1/n (sim.)", type: "line", data: ns.map(n => [Math.log10(n), Math.log10(Math.max(1e-6, draws.filter(U => U < 1 / n).length / R))]), color: "var(--s1)" },
    { name: "E[X_n²] = n (sim.)", type: "line", data: ns.map(n => [Math.log10(n), Math.log10(Math.max(1e-6, draws.reduce((s, U) => s + (U < 1 / n ? n * n : 0), 0) / R))]), color: "var(--s2)" }],
    x: { label: "log₁₀ n" }, y: { label: "log₁₀ value" } });
  const Z = Array.from({ length: 20000 }, () => H.randn(u)), h1 = H.hist(Z, 30, -4, 4), h2 = H.hist(Z.map(z => -z), 30, -4, 4);
  H.chart("#cx3", { title: "Laws of Z and of X_n = −Z coincide…", height: 230, series: [{ name: "Z", type: "hist", data: h1.bins.map(b => [b[0], b[1], b[2] / 20000 / h1.w]), color: "var(--s1)", opacity: 0.6 }, { name: "−Z", type: "line", data: h2.bins.map(b => [(b[0] + b[1]) / 2, b[2] / 20000 / h2.w]), color: "var(--s2)" }], x: { label: "value" }, y: { label: "density" }, caption: `…but |X_n − Z| = 2|Z| > 1 in ${H.fmt(100 * Z.filter(z => 2 * Math.abs(z) > 1).length / Z.length, 1)}% of draws, for every n (theory 61.7%).`, table: false });
  const N = 3000, every = 10;
  H.chart("#cx4", { title: "Running means of Exp(1): every path converges to 1", height: 230, series: [0, 1, 2, 3, 4].map(i => { let s = 0; const d = []; for (let n = 1; n <= N; n++) { s += H.randexp(u, 1); if (n % every === 0 || n < 20) d.push([n, s / n]); } return { name: i === 0 ? "paths" : undefined, type: "line", data: d, color: H.color(i), width: 1.3, noTip: true }; }), x: { label: "n" }, y: { label: "X̄_n", min: 0.4, max: 1.6 }, hlines: [{ v: 1, label: "μ = 1" }], table: false });
}
function dependence() {
  const u = H.rng(23), n = 400, R = 2000, rhos = [-0.5, -0.25, 0, 0.25, 0.5, 0.7, 0.8, 0.9];
  const sim = rhos.map(rho => { const means = []; for (let r = 0; r < R; r++) { let x = H.randn(u), s = 0; for (let i = 0; i < n; i++) { x = rho * x + Math.sqrt(1 - rho * rho) * H.randn(u); s += x; } means.push(s / n); } return H.variance(means) * n; });
  H.chart("#dep", { title: `n·Var(X̄) for AR(1) data with marginal variance 1 (n = ${n}, ${R} replications)`, height: 260, series: [
    { name: "simulated", type: "line", data: rhos.map((r, i) => [r, sim[i]]), color: "var(--s1)" }, { name: "(1+ρ)/(1−ρ)", type: "line", data: Array.from({ length: 141 }, (_, i) => { const r = -0.5 + i * 0.01; return [r, (1 + r) / (1 - r)]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }],
    x: { label: "lag-1 correlation ρ" }, y: { label: "n · Var(X̄)", min: 0 }, hlines: [{ v: 1, label: "independent: σ²" }] });
  H.$("#depT").innerHTML = `At ρ = 0.9 the variance of the mean is ${H.fmt(sim[rhos.indexOf(0.9)], 1)}× the i.i.d. value. A naive 95% interval \\(\\bar x \\pm 1.96\\,\\sigma/\\sqrt n\\) would then cover the truth only about ${H.fmt(100 * (2 * H.normCdf(1.96 / Math.sqrt(sim[rhos.indexOf(0.9)])) - 1), 0)}% of the time.`;
  if (window.__mathOK) renderMathInElement(H.$("#depT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
// ================= Part B =================
function ids() {
  const pi = +H.$("#prev").value, se = +H.$("#sens").value, fp = +H.$("#fpr").value, k = +H.$("#k").value | 0;
  const post = n => { const lo = Math.log(pi / (1 - pi)) + n * Math.log(se / fp); return 1 / (1 + Math.exp(-lo)); };
  const pAlert = se * pi + fp * (1 - pi), ppv = se * pi / pAlert, npv = (1 - fp) * (1 - pi) / (1 - pAlert);
  H.$("#ids").innerHTML = `<div class="stat"><div class="k">P(attack | 1 alert)</div><div class="v">${H.fmt(100 * ppv, 2)}%</div><div class="s">positive predictive value</div></div>
  <div class="stat"><div class="k">P(attack | ${k} independent alerts)</div><div class="v">${H.fmt(100 * post(k), 2)}%</div><div class="s">likelihood ratio per alert = ${H.fmt(se / fp, 1)}</div></div>
  <div class="stat"><div class="k">P(benign | no alert)</div><div class="v">${H.fmt(100 * npv, 4)}%</div><div class="s">negative predictive value</div></div>`;
  const N = 100000, A = N * pi, TP = A * se, FP = (N - A) * fp;
  H.chart("#idsTree", { title: `Natural frequencies: of 100,000 events, ${H.fmt(TP + FP, 0)} raise an alert`, height: 240, categories: ["attacks", "benign"], series: [{ name: "alert", type: "bar", data: [TP, FP], color: "var(--s2)" }, { name: "no alert", type: "bar", data: [A - TP, N - A - FP], color: "var(--s1)" }], y: { label: "events (of 100,000)" }, caption: `True alerts ${H.fmt(TP, 1)} vs false alerts ${H.fmt(FP, 1)}: the alert queue is ${H.fmt(100 * FP / (TP + FP), 1)}% noise.` });
  H.chart("#idsCurve", { title: "P(attack | alert) as a function of the prevalence", height: 240, series: [1, 2, 3].map((n, i) => ({ name: `${n} independent alert${n > 1 ? "s" : ""}`, type: "line", data: Array.from({ length: 61 }, (_, t) => { const p = 10 ** (-6 + t * 0.1); const lo = Math.log(p / (1 - p)) + n * Math.log(se / fp); return [-6 + t * 0.1, 1 / (1 + Math.exp(-lo))]; }), color: H.color(i) })), x: { label: "log₁₀ prevalence" }, y: { label: "posterior probability", min: 0, max: 1 }, vlines: [{ v: Math.log10(pi), label: "current" }] });
  H.$("#idsT").innerHTML = `Bayes: \\(P(A \\mid \\text{alert}) = \\dfrac{${se}\\cdot ${pi}}{${se}\\cdot ${pi} + ${fp}\\cdot ${H.fmt(1 - pi, 6)}} = ${H.fmt(ppv, 4)}\\). A detector that is "99% accurate" produces mostly false alarms when attacks are rare: the <b>base-rate fallacy</b> (Axelsson, 2000). Two remedies follow directly from the formula: lower the false-positive rate (its effect is multiplied by the huge benign population), or raise the prior by triaging (threat intelligence, asset criticality). Each additional <em>independent</em> alert multiplies the odds by ${H.fmt(se / fp, 1)}.`;
  if (window.__mathOK) renderMathInElement(H.$("#idsT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
const betaPdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - (H.lnGamma(a) + H.lnGamma(b) - H.lnGamma(a + b)));
function betaQuant(q, a, b) { let lo = 0, hi = 1; for (let t = 0; t < 60; t++) { const mid = (lo + hi) / 2; if (betaCdf(mid, a, b) < q) lo = mid; else hi = mid; } return (lo + hi) / 2; }
function betaCdf(x, a, b) { const N = 2000; let s = 0; for (let i = 0; i < N; i++) { const t = x * (i + 0.5) / N; s += betaPdf(t, a, b); } return Math.min(1, s * x / N); }
let OBS = [];
function bayes() {
  const th = +H.$("#th").value, n = +H.$("#nObs").value, [a, b] = H.$("#prior").value.split(",").map(Number), u = H.rng(+H.$("#bseed").value | 0);
  H.$("#nv").textContent = n; OBS = Array.from({ length: 500 }, () => u() < th ? 1 : 0);
  const s = H.sum(OBS.slice(0, n)), A = a + s, B = b + n - s, xs = Array.from({ length: 400 }, (_, i) => (i + 0.5) / 400);
  H.chart("#post", { title: `Prior Beta(${a},${b}) → posterior Beta(${H.fmt(A, 1)},${H.fmt(B, 1)}) after ${s}/${n} successes`, height: 260, series: [
    { name: "prior", type: "line", data: xs.map(x => [x, betaPdf(x, a, b)]), color: "var(--s2)", dash: "5 4" },
    { name: "likelihood (scaled)", type: "line", data: (() => { const L = xs.map(x => n ? Math.exp(s * Math.log(x) + (n - s) * Math.log(1 - x)) : 1), mx = Math.max(...L), pm = Math.max(...xs.map(x => betaPdf(x, A, B))); return xs.map((x, i) => [x, L[i] / mx * pm]); })(), color: "var(--s3)", width: 1.5 },
    { name: "posterior", type: "area", data: xs.map(x => [x, betaPdf(x, A, B)]), color: "var(--s1)" }], x: { label: "θ", min: 0, max: 1 }, y: { label: "density", min: 0 }, vlines: [{ v: th, label: "true θ" }] });
  const priors = { "Uniform (1,1)": [1, 1], "Jeffreys (½,½)": [0.5, 0.5], "Informed (2,18)": [2, 18], "Wrong & confident (30,10)": [30, 10] };
  const ns = [0, 1, 2, 5, 10, 20, 50, 100, 200, 500];
  H.chart("#seq", { title: "Posterior mean vs number of observations, for four priors (same data)", height: 260, series: Object.entries(priors).map(([nm, [pa, pb]], i) => ({ name: nm, type: "line", data: ns.map(k => { const sk = H.sum(OBS.slice(0, k)); return [Math.log10(k + 1), (pa + sk) / (pa + pb + k)]; }), color: H.color(i) })),
    x: { label: "log₁₀(n + 1)" }, y: { label: "posterior mean of θ", min: 0, max: 1 }, hlines: [{ v: th, label: "true θ" }] });
  H.table("#priorTab", ["prior", "prior mean", `posterior mean (n = ${n})`, "95% credible interval", "P(θ > 0.2 | data)"], Object.entries(priors).map(([nm, [pa, pb]]) => { const A2 = pa + s, B2 = pb + n - s; return [nm, H.fmt(pa / (pa + pb), 3), H.fmt(A2 / (A2 + B2), 3), `[${H.fmt(betaQuant(0.025, A2, B2), 3)}, ${H.fmt(betaQuant(0.975, A2, B2), 3)}]`, H.fmt(1 - betaCdf(0.2, A2, B2), 3)]; }).concat([["(frequentist MLE s/n)", "–", n ? H.fmt(s / n, 3) : "undefined", n ? `Wald [${H.fmt(Math.max(0, s / n - 1.96 * Math.sqrt(s / n * (1 - s / n) / n)), 3)}, ${H.fmt(Math.min(1, s / n + 1.96 * Math.sqrt(s / n * (1 - s / n) / n)), 3)}]` : "–", "–"]]), { leftCols: [0] });
  H.$("#postT").innerHTML = `Move the slider: at \\(n = 0\\) the four posteriors are just the priors. By \\(n \\approx 100\\) the reasonable priors agree with each other and with the MLE. The confident wrong prior Beta(30,10) acts like 40 fictitious observations at 75%, and needs roughly that many real observations before the data dominate. The Wald interval collapses to zero width when \\(s = 0\\) or \\(s = n\\) at small \\(n\\); the Bayesian interval stays sensible.`;
  if (window.__mathOK) renderMathInElement(H.$("#postT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
for (const id of ["#prev", "#sens", "#fpr", "#k"]) H.$(id).oninput = ids;
for (const id of ["#th", "#prior", "#nObs", "#bseed"]) H.$(id).oninput = bayes;
function heavy() {
  const u = H.rng(77), N = 20000, every = 20;
  H.chart("#cauchy", { title: "Running means of standard Cauchy data: no convergence", height: 240, series: [0, 1, 2, 3, 4].map(i => { let s = 0; const d = []; for (let n = 1; n <= N; n++) { s += Math.tan(Math.PI * (u() - 0.5)); if (n % every === 0) d.push([n, s / n]); } return { name: i === 0 ? "paths" : undefined, type: "line", data: d, color: H.color(i), width: 1.2, noTip: true }; }), x: { label: "n" }, y: { label: "running mean", min: -8, max: 8 }, hlines: [{ v: 0, label: "median 0" }], table: false });
  const ns = [10, 100, 1000, 10000], R = 400, mu = 3, iqr = a => { const s = a.slice().sort((x, y) => x - y); return H.quantile(s, 0.75) - H.quantile(s, 0.25); };
  const rows = ns.map(n => { const dev = []; for (let r = 0; r < R; r++) { let s = 0; for (let i = 0; i < n; i++) s += (1 - u()) ** (-1 / 1.5); dev.push(s / n - mu); } return { n, sq: iqr(dev.map(d => d * Math.sqrt(n))), st: iqr(dev.map(d => d * n ** (1 / 3))) }; });
  H.chart("#pareto", { title: "Pareto(1.5): spread of the normalised mean error", height: 240, series: [
    { name: "IQR of √n(X̄ − μ): keeps growing", type: "line", data: rows.map(r => [Math.log10(r.n), r.sq]), color: "var(--s2)" },
    { name: "IQR of n^(1/3)(X̄ − μ): stable", type: "line", data: rows.map(r => [Math.log10(r.n), r.st]), color: "var(--s1)" }], x: { label: "log₁₀ n" }, y: { label: "interquartile range", min: 0 } });
  H.$("#heavyT").innerHTML = `With Pareto(1.5) data the IQR of \\(\\sqrt n(\\bar X - \\mu)\\) grows from ${H.fmt(rows[0].sq, 2)} to ${H.fmt(rows[3].sq, 2)} as \\(n\\) goes from 10 to 10,000, and asymptotically keeps growing like \\(n^{1/6}\\). The correctly scaled \\(n^{1/3}(\\bar X - \\mu)\\) varies far less (${H.fmt(rows[0].st, 2)}–${H.fmt(rows[3].st, 2)}) and settles towards the spread of the stable limit. Convergence is slow, as is typical with heavy tails. Applying \\(\\bar x \\pm 1.96\\,s/\\sqrt n\\) here would be wrong twice: \\(s\\) estimates a variance that does not exist, and the limit is not normal. The fix is to check tail behaviour first (log–log survival plot, Hill estimator), then use medians/trimmed means, robust or bootstrap intervals, or extreme-value models.`;
  if (window.__mathOK) renderMathInElement(H.$("#heavyT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
H.themeToggle(); counterexamples(); dependence(); heavy(); ids(); bayes();
