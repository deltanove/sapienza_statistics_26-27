/* Homework 4 — Welford's recurrences (4.1); sampling mean and variance (4.2)
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ---------- Exercise 1: the three-line Welford update ----------
function welford(xs, f = x => x) {          // f = rounding function (identity for float64, Math.fround for float32)
  let k = 0, mean = 0, ss = 0;
  for (const x of xs) { k++; const d = f(x - mean); mean = f(mean + f(d / k)); ss = f(ss + f(d * f(x - mean))); }
  return { k, mean, ss, s2: ss / (k - 1) };
}
function naive(xs, f = x => x) { let s = 0, q = 0; for (const x of xs) { s = f(s + x); q = f(q + f(x * x)); } return f(f(q - f(f(s * s) / xs.length)) / (xs.length - 1)); }
function twoPass(xs, f = x => x) { let s = 0; for (const x of xs) s = f(s + x); const m = f(s / xs.length); let q = 0; for (const x of xs) { const d = f(x - m); q = f(q + f(d * d)); } return f(q / (xs.length - 1)); }

function stability() {
  const u = H.rng(1), n = 10000, base = Array.from({ length: n }, () => H.randn(u));
  const run = (f, id, title, offs) => {   // offsets limited so that rounding c + z keeps the N(0,1) signal
    const rows = { naive: [], two: [], wel: [], offs };
    for (const e of offs) {
      const c = 10 ** e, xs = base.map(z => f(c + z));
      const truth = twoPass(xs.map(x => x - c));      // exact enough: the offset is subtracted before squaring, in float64
      const rel = v => Math.max(1e-17, Math.abs(v - truth) / truth);
      rows.naive.push([e, Math.log10(rel(naive(xs, f)))]); rows.two.push([e, Math.log10(rel(twoPass(xs, f)))]); rows.wel.push([e, Math.log10(rel(welford(xs, f).s2))]);
    }
    H.chart(id, { title, height: 280, series: [{ name: "textbook Σx² − (Σx)²/n", type: "line", data: rows.naive, color: "var(--s2)" }, { name: "two-pass", type: "line", data: rows.two, color: "var(--s3)" }, { name: "Welford (one pass)", type: "line", data: rows.wel, color: "var(--s1)" }],
      x: { label: "log₁₀ of the offset c (data = c + N(0,1))" }, y: { label: "log₁₀ relative error of s²", min: -17, max: 4 }, hlines: [{ v: 0, label: "100% error" }] });
    return rows;
  };
  const r64 = run(x => x, "#stab64", "float64 (JavaScript Number)", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), r32 = run(Math.fround, "#stab32", "float32 (every operation rounded)", [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]);
  const bad = rows => { const i = rows.naive.findIndex(p => p[1] > -1); return i < 0 ? "never" : "\\(10^{" + rows.offs[i] + "}\\)"; };
  H.$("#stabT").innerHTML = `The textbook formula exceeds 10% relative error from an offset of ${bad(r64)} in float64 and ${bad(r32)} in float32, and above that it returns garbage or negative variances. Its error grows like \\(u\\,(c/\\sigma)^2\\), where \\(u\\) is the unit round-off. Welford's error grows only like \\(u\\,(c/\\sigma)\\), the square root of the condition number that hurts the naive method (Chan, Golub & LeVeque 1983). In float64 it stays within a few digits of the two-pass result. In float32 it even beats two-pass beyond \\(c \\approx 10^4\\): two-pass needs the mean first, and a plain running sum of \\(10^4\\) large values accumulates a rounding error that then enters every squared deviation, whereas Welford's mean is updated by small corrections. Welford gets this accuracy in a <em>single</em> pass, which matters for streams (network flows, log lines) that cannot be stored and read twice.`;
  if (window.__mathOK) renderMathInElement(H.$("#stabT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

// ---------- Exercise 2 ----------
const DISTS = {
  beta: { name: "10·Beta(2,5)", sample: u => { const a = [u(), u(), u(), u(), u(), u()].sort((p, q) => p - q); return 10 * a[1]; }, pdf: x => x <= 0 || x >= 10 ? 0 : 30 * (x / 10) * (1 - x / 10) ** 4 / 10, discrete: false },
  unif: { name: "Uniform(0,10)", sample: u => 10 * u(), pdf: x => x >= 0 && x <= 10 ? 0.1 : 0, discrete: false },
  binom: { name: "Binomial(10,0.3)", sample: u => { let s = 0; for (let i = 0; i < 10; i++) if (u() < 0.3) s++; return s; }, pmf: k => Math.exp(H.logFact(10) - H.logFact(k) - H.logFact(10 - k)) * 0.3 ** k * 0.7 ** (10 - k), discrete: true },
  bimodal: { name: "0.7·U(0,3) + 0.3·U(7,10)", sample: u => u() < 0.7 ? 3 * u() : 7 + 3 * u(), pdf: x => (x >= 0 && x <= 3 ? 0.7 / 3 : 0) + (x >= 7 && x <= 10 ? 0.3 / 3 : 0), discrete: false },
};
function theoMoments(D) {                    // μ, σ², μ₄ from the density/pmf (Simpson's rule on [0,10] for continuous laws)
  let m0 = 0, m1 = 0;
  const E = g => { if (D.discrete) { let s = 0; for (let k = 0; k <= 10; k++) s += g(k) * D.pmf(k); return s; }
    const N = 20000, h = 10 / N; let s = 0; for (let i = 0; i <= N; i++) { const x = i * h, w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; s += w * g(x) * D.pdf(x); } return s * h / 3; };
  m0 = E(() => 1); m1 = E(x => x) / m0; const s2 = E(x => (x - m1) ** 2) / m0, mu4 = E(x => (x - m1) ** 4) / m0;
  return { mu: m1, s2, mu4 };
}
const hackers = (D, n, m, u) => { const means = new Float64Array(m), vars = new Float64Array(m); for (let j = 0; j < m; j++) { let k = 0, mean = 0, ss = 0; for (let i = 0; i < n; i++) { const x = D.sample(u); k++; const d = x - mean; mean += d / k; ss += d * (x - mean); } means[j] = mean; vars[j] = ss / (k - 1); } return { means, vars }; };

function run() {
  const D = DISTS[H.$("#dist").value], n = Math.max(2, +H.$("#n").value | 0), m = Math.max(10, +H.$("#m").value | 0), seed = +H.$("#seed").value | 0, u = H.rng(seed), T = theoMoments(D), t0 = performance.now();
  H.$("#theo").innerHTML = `<div class="stat"><div class="k">μ (theory)</div><div class="v">${H.fmt(T.mu, 5)}</div></div><div class="stat"><div class="k">σ² (theory)</div><div class="v">${H.fmt(T.s2, 5)}</div></div><div class="stat"><div class="k">excess kurtosis</div><div class="v">${H.fmt(T.mu4 / T.s2 ** 2 - 3, 4)}</div><div class="s">μ₄/σ⁴ − 3; drives Var(s²)</div></div>`;
  const sample = Array.from({ length: 20000 }, () => D.sample(u));
  if (D.discrete) H.chart("#distChart", { title: `Score distribution: ${D.name}`, height: 220, categories: Array.from({ length: 11 }, (_, k) => String(k)), series: [{ name: "simulated", type: "bar", data: Array.from({ length: 11 }, (_, k) => sample.filter(x => x === k).length / sample.length), color: "var(--s1)" }, { name: "pmf", type: "bar", data: Array.from({ length: 11 }, (_, k) => D.pmf(k)), color: "var(--s3)" }], y: { label: "probability" } });
  else { const h = H.hist(sample, 40, 0, 10); H.chart("#distChart", { title: `Score distribution: ${D.name}`, height: 220, series: [{ name: "simulated (20,000 scores)", type: "hist", data: h.bins.map(b => [b[0], b[1], b[2] / sample.length / h.w]), color: "var(--s1)" }, { name: "density", type: "line", data: Array.from({ length: 201 }, (_, i) => [i / 20, D.pdf(i / 20)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "score" }, y: { label: "density" } }); }
  // single-n comparison
  const { means, vars } = hackers(D, n, m, u), am = H.mean(means), av = H.mean(vars), seM = H.sd(means) / Math.sqrt(m), seV = H.sd(vars) / Math.sqrt(m);
  H.table("#cmpTab", ["quantity", "average over m hackers", "theory", "difference", "Monte Carlo SE", "z = diff / SE"], [
    ["sampling mean x̄ⱼ", H.fmt(am, 5), `μ = ${H.fmt(T.mu, 5)}`, H.fmt(am - T.mu, 4), H.fmt(seM, 4), H.fmt((am - T.mu) / seM, 2)],
    ["sampling variance s²ⱼ (÷ n−1)", H.fmt(av, 5), `σ² = ${H.fmt(T.s2, 5)}`, H.fmt(av - T.s2, 4), H.fmt(seV, 4), H.fmt((av - T.s2) / seV, 2)],
    ["population variance (÷ n)", H.fmt(av * (n - 1) / n, 5), `σ²(n−1)/n = ${H.fmt(T.s2 * (n - 1) / n, 5)}`, H.fmt(av * (n - 1) / n - T.s2, 4), "", ""]], { leftCols: [0] });
  const sdM = Math.sqrt(T.s2 / n), hm = H.hist(Array.from(means), 40, T.mu - 4.5 * sdM, T.mu + 4.5 * sdM);
  H.chart("#hMean", { title: `Sampling means x̄ⱼ of ${m} hackers (n = ${n})`, height: 240, series: [{ name: "x̄ⱼ", type: "hist", data: hm.bins.map(b => [b[0], b[1], b[2] / m / hm.w]), color: "var(--s1)" }, { name: "N(μ, σ²/n)", type: "line", data: Array.from({ length: 121 }, (_, i) => { const x = T.mu - 4.5 * sdM + i * 9 * sdM / 120; return [x, H.normPdf((x - T.mu) / sdM) / sdM]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "x̄" }, y: { label: "density" }, vlines: [{ v: T.mu, label: "μ" }] });
  const vs = Array.from(vars).sort((a, b) => a - b), hv = H.hist(vs, 40, 0, H.quantile(vs, 0.995));
  H.chart("#hVar", { title: `Sampling variances s²ⱼ (n = ${n})`, height: 240, series: [{ name: "s²ⱼ", type: "hist", data: hv.bins.map(b => [b[0], b[1], b[2] / m / hv.w]), color: "var(--s2)" }], x: { label: "s²" }, y: { label: "density" }, vlines: [{ v: T.s2, label: "σ²" }, { v: av, label: "average of s²ⱼ", dash: "2 3", dy: 16 }] });
  const zs = [(am - T.mu) / seM, (av - T.s2) / seV];
  H.$("#cmpT").innerHTML = (zs.every(z => Math.abs(z) < 2) ? `Both |z| values are below 2, so the averages agree with \\(\\mu\\) and \\(\\sigma^2\\) within simulation error.` : `One |z| exceeds 2 (z = ${zs.map(z => H.fmt(z, 2)).join(", ")}). That happens about 5% of the time by chance alone; change the seed to check.`) + `  The distribution of \\(\\bar x_j\\) is already close to normal at \\(n = ${n}\\) (CLT). The distribution of \\(s_j^2\\) is right-skewed (for normal data it would be \\(\\sigma^2\\chi^2_{n-1}/(n-1)\\)), so the <em>median</em> hacker underestimates \\(\\sigma^2\\) while the <em>mean</em> is exact. Unbiasedness is a property of the average, not of the typical estimate.`;
  // n study
  const ns = [2, 3, 5, 10, 20, 50, 100, 200, 500, 1000], mm = Math.min(m, 2000), rows = [], u2 = H.rng(seed + 99);
  for (const k of ns) { const r = hackers(D, k, mm, u2), t = tQuant(k - 1); let cov = 0; for (let j = 0; j < mm; j++) if (Math.abs(r.means[j] - T.mu) <= t * Math.sqrt(r.vars[j] / k)) cov++; rows.push({ n: k, am: H.mean(r.means), av: H.mean(r.vars), vm: H.variance(Array.from(r.means)), vv: H.variance(Array.from(r.vars)), cov: cov / mm, avb: H.mean(r.vars) * (k - 1) / k }); }
  const L = Math.log10, vvTheo = k => (T.mu4 - (k - 3) / (k - 1) * T.s2 ** 2) / k;
  H.chart("#vMean", { title: "Var(x̄) across hackers vs n (log–log)", height: 250, series: [{ name: "simulated", type: "line", data: rows.map(r => [L(r.n), L(r.vm)]), color: "var(--s1)" }, { name: "σ²/n", type: "line", data: rows.map(r => [L(r.n), L(T.s2 / r.n)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "log₁₀ n" }, y: { label: "log₁₀ Var(x̄)" } });
  H.chart("#vVar", { title: "Var(s²) across hackers vs n (log–log)", height: 250, series: [{ name: "simulated", type: "line", data: rows.map(r => [L(r.n), L(r.vv)]), color: "var(--s2)" }, { name: "(μ₄ − (n−3)/(n−1)·σ⁴)/n", type: "line", data: rows.map(r => [L(r.n), L(vvTheo(r.n))]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "log₁₀ n" }, y: { label: "log₁₀ Var(s²)" } });
  H.chart("#bias", { title: "Average variance estimate vs n: divisor n−1 vs n", height: 250, series: [{ name: "÷ (n−1): s²", type: "line", data: rows.map(r => [L(r.n), r.av]), color: "var(--s2)" }, { name: "÷ n", type: "line", data: rows.map(r => [L(r.n), r.avb]), color: "var(--s4)" }, { name: "σ²(n−1)/n", type: "line", data: rows.map(r => [L(r.n), T.s2 * (r.n - 1) / r.n]), color: "var(--text-primary)", dash: "2 3", width: 1.2 }], x: { label: "log₁₀ n" }, y: { label: "average estimate", min: 0 }, hlines: [{ v: T.s2, label: "σ²" }] });
  H.chart("#cover", { title: "Coverage of the 95% t-interval x̄ ± t·s/√n", height: 250, series: [{ name: "fraction of hackers whose interval contains μ", type: "line", data: rows.map(r => [L(r.n), r.cov]), color: "var(--s3)" }], x: { label: "log₁₀ n" }, y: { label: "coverage", min: 0.8, max: 1 }, hlines: [{ v: 0.95, label: "nominal 95%" }] });
  H.table("#nTab", ["n", "avg x̄", "avg s²", "SD(x̄) sim.", "σ/√n", "SD(s²) sim.", "theory", "t-CI coverage"], rows.map(r => [r.n, H.fmt(r.am, 4), H.fmt(r.av, 4), H.fmt(Math.sqrt(r.vm), 4), H.fmt(Math.sqrt(T.s2 / r.n), 4), H.fmt(Math.sqrt(r.vv), 4), H.fmt(Math.sqrt(vvTheo(r.n)), 4), H.fmt(100 * r.cov, 1) + "%"]));
  H.$("#nT").innerHTML = `Both standard deviations fall like \\(n^{-1/2}\\), slope −1 on the log–log variance plots. With 4× more systems per hacker, the scatter of their estimates halves. The theoretical \\(\\operatorname{Var}(s^2)\\) uses the fourth central moment \\(\\mu_4 = ${H.fmt(T.mu4, 4)}\\): for this distribution the excess kurtosis is ${H.fmt(T.mu4 / T.s2 ** 2 - 3, 3)}, so \\(s^2\\) is ${T.mu4 / T.s2 ** 2 - 3 > 0 ? "noisier" : "less noisy"} than it would be for normal scores. The t-interval coverage is close to 95% for moderate \\(n\\). For very small \\(n\\) and skewed scores it deviates, because the t-interval assumes normality and only the CLT rescues it as \\(n\\) grows.`;
  H.$("#info").textContent = `${H.fmt(performance.now() - t0, 0)} ms`;
  if (window.__mathOK) for (const id of ["#cmpT", "#nT"]) renderMathInElement(H.$(id), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function tQuant(df) {                        // 0.975 quantile of Student t by bisection on the CDF (regularized incomplete beta via continued fraction)
  const betacf = (a, b, x) => { let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / d; let h = d; for (let m = 1; m < 300; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c; aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 / (1 + aa * d); c = 1 + aa / c; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-13) break; } return h; };
  const ibeta = (a, b, x) => { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(H.lnGamma(a + b) - H.lnGamma(a) - H.lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; };
  const cdf = t => 1 - 0.5 * ibeta(df / 2, 0.5, df / (df + t * t));
  let lo = 0, hi = 50; for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (cdf(mid) < 0.975) lo = mid; else hi = mid; } return (lo + hi) / 2;
}
H.$("#go").onclick = run; H.$("#dist").onchange = run;
H.themeToggle(); stability(); run();
