/* Homework 3 — Penetration processes as random walks: LLN and CLT
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
let SIM = null;
const par = () => ({ model: H.$("#model").value, p: +H.$("#p").value, n: Math.max(10, +H.$("#n").value | 0), m: Math.max(10, +H.$("#m").value | 0), seed: +H.$("#seed").value | 0 });
const moments = q => q.model === "rad" ? { mu: 0, s2: 1, rho: 1, a: -1, b: 1 } : { mu: q.p, s2: q.p * (1 - q.p), rho: q.p * (1 - q.p) * ((1 - q.p) ** 2 + q.p ** 2), a: 0, b: 1 };
function step(u, q) { return q.model === "rad" ? (u() < 0.5 ? -1 : 1) : (u() < q.p ? 1 : 0); }
// final scores of m attackers after n attempts (no path storage)
function finals(q, n, m, u) { const S = new Float64Array(m); for (let j = 0; j < m; j++) { let s = 0; for (let i = 0; i < n; i++) s += step(u, q); S[j] = s; } return S; }

function simulate() {
  const q = par(), M = moments(q), u = H.rng(q.seed), t0 = performance.now();
  const K = 40, every = Math.max(1, Math.floor(q.n / 400)), paths = [], S = new Float64Array(q.m);
  for (let j = 0; j < q.m; j++) {
    let s = 0; const path = [];
    for (let i = 1; i <= q.n; i++) { s += step(u, q); if (j < K && (i % every === 0 || i === 1)) path.push([i, s]); }
    S[j] = s; if (j < K) paths.push(path);
  }
  SIM = { q, M, S, paths };
  const lin = (f, name, col, dash) => ({ name, type: "line", noTip: false, color: col, dash, width: 1.5, data: Array.from({ length: 200 }, (_, t) => { const k = Math.max(1, Math.round((t + 1) * q.n / 200)); return [k, f(k)]; }) });
  const tr = (fn) => paths.map((p, j) => ({ name: j === 0 ? `trajectories (first ${K} attackers)` : undefined, type: "line", data: p.map(([k, s]) => [k, fn(k, s)]), color: "var(--s1)", width: 1, opacity: 0.35, noTip: true }));
  H.chart("#trS", { title: "Total score S_k", height: 300, series: [...tr((k, s) => s), lin(k => k * M.mu, "mean kμ", "var(--text-primary)"), lin(k => k * M.mu + 2 * Math.sqrt(k * M.s2), "kμ ± 2σ√k", "var(--s2)", "6 4"), lin(k => k * M.mu - 2 * Math.sqrt(k * M.s2), undefined, "var(--s2)", "6 4")], x: { label: "systems attempted k" }, y: { label: "S_k" }, table: false });
  H.chart("#trA", { title: "Average score S_k / k (LLN)", height: 260, series: [...tr((k, s) => s / k), lin(k => M.mu + 2 * Math.sqrt(M.s2 / k), "μ ± 2σ/√k", "var(--s2)", "6 4"), lin(k => M.mu - 2 * Math.sqrt(M.s2 / k), undefined, "var(--s2)", "6 4")], x: { label: "k" }, y: { label: "S_k / k", min: M.mu - 1, max: M.mu + 1 }, hlines: [{ v: M.mu, label: "μ" }], table: false });
  H.chart("#trN", { title: q.model === "rad" ? "Normalised score S_k / √k (CLT scale)" : "Centred normalised (S_k − kp) / √k", height: 260, series: [...tr((k, s) => (s - k * M.mu) / Math.sqrt(k)), lin(k => 2 * Math.sqrt(M.s2), "±2σ", "var(--s2)", "6 4"), lin(k => -2 * Math.sqrt(M.s2), undefined, "var(--s2)", "6 4")], x: { label: "k" }, y: { label: "normalised score", min: -4 * Math.sqrt(M.s2), max: 4 * Math.sqrt(M.s2) }, table: false });
  H.$("#trT").innerHTML = `The fan of total scores widens like \\(\\sqrt k\\), the averages collapse onto \\(\\mu = ${H.fmt(M.mu, 3)}\\), and the normalised paths keep wandering inside a band of constant width without settling. Each normalisation removes a different power of \\(k\\).`;
  // histograms
  const Sa = Array.from(S), A = Sa.map(s => s / q.n), Z = Sa.map(s => (s - q.n * M.mu) / Math.sqrt(q.n));
  // bins aligned to the lattice of S_n (spacing 2 for ±1 steps, 1 for 0/1 steps), so every bin holds the same number of lattice points
  const latt = q.model === "rad" ? 2 : 1, anchorS = q.model === "rad" ? (q.n % 2) : 0;
  const hist = (id, data, title, mean, sd, xl, col, scale, shift) => {
    const st = latt * scale, a0 = (anchorS - shift) * scale, w = st * Math.max(1, Math.ceil(9 * sd / 40 / st));
    const lo = a0 + st * Math.floor((mean - 4.5 * sd - a0) / st) - st / 2, nb = Math.ceil(9 * sd / w) + 1, hi = lo + nb * w, h = H.hist(data, nb, lo, hi);
    H.chart(id, { title, height: 230, series: [{ name: "simulated", type: "hist", data: h.bins.map(b => [b[0], b[1], b[2] / data.length / h.w]), color: col }, { name: "normal approx.", type: "line", data: Array.from({ length: 121 }, (_, t) => { const x = lo + t * (hi - lo) / 120; return [x, H.normPdf((x - mean) / sd) / sd]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: xl }, y: { label: "density" }, table: false });
  };
  const sdS = Math.sqrt(q.n * M.s2);
  hist("#hS", Sa, "S_n", q.n * M.mu, sdS, "S_n", "var(--s1)", 1, 0);
  hist("#hA", A, "S_n / n", M.mu, sdS / q.n, "S_n / n", "var(--s3)", 1 / q.n, 0);
  hist("#hN", Z, q.model === "rad" ? "S_n / √n" : "(S_n − np) / √n", 0, Math.sqrt(M.s2), "normalised", "var(--s2)", 1 / Math.sqrt(q.n), q.n * M.mu);
  H.table("#momTab", ["quantity", "empirical mean", "theoretical mean", "empirical variance", "theoretical variance"], [
    ["S_n", H.fmt(H.mean(Sa), 3), H.fmt(q.n * M.mu, 3), H.fmt(H.variance(Sa), 3), H.fmt(q.n * M.s2, 3)],
    ["S_n / n", H.fmt(H.mean(A), 5), H.fmt(M.mu, 5), H.fmt(H.variance(A), 7), H.fmt(M.s2 / q.n, 7)],
    [q.model === "rad" ? "S_n / √n" : "S_n / √n (uncentred)", H.fmt(H.mean(Sa.map(s => s / Math.sqrt(q.n))), 4), H.fmt(Math.sqrt(q.n) * M.mu, 4), H.fmt(H.variance(Sa.map(s => s / Math.sqrt(q.n))), 4), H.fmt(M.s2, 4)]], { leftCols: [0] });
  H.$("#info").textContent = `${(q.n * q.m).toLocaleString("en")} attempts simulated in ${H.fmt(performance.now() - t0, 0)} ms`;
  study();
  if (window.__mathOK) renderMathInElement(H.$("#trT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}

let STUDY = null;
function study() {
  const q = SIM.q, M = SIM.M, ns = [10, 30, 100, 300, 1000, 3000, 10000], u = H.rng(q.seed + 1), m = Math.min(q.m, 2000);
  const res = ns.map(n => { const S = Array.from(finals(q, n, m, u)); return { n, S }; });
  STUDY = { ns, res, m };
  const vS = res.map(r => H.variance(r.S)), vA = res.map(r => H.variance(r.S.map(s => s / r.n))), vN = res.map(r => H.variance(r.S.map(s => s / Math.sqrt(r.n))));
  const L = Math.log10;
  H.chart("#varChart", { title: `Empirical variance vs n (log–log, ${m} attackers per n); dashed = theory`, height: 300, series: [
    { name: "Var(S_n)", type: "line", data: ns.map((n, i) => [L(n), L(vS[i])]), color: "var(--s1)" }, { name: "theory nσ²", type: "line", data: ns.map(n => [L(n), L(n * M.s2)]), color: "var(--s1)", dash: "4 4", width: 1.2, noTip: true },
    { name: "Var(S_n/√n)", type: "line", data: ns.map((n, i) => [L(n), L(vN[i])]), color: "var(--s2)" }, { name: "theory σ²", type: "line", data: ns.map(n => [L(n), L(M.s2)]), color: "var(--s2)", dash: "4 4", width: 1.2, noTip: true },
    { name: "Var(S_n/n)", type: "line", data: ns.map((n, i) => [L(n), L(vA[i])]), color: "var(--s3)" }, { name: "theory σ²/n", type: "line", data: ns.map(n => [L(n), L(M.s2 / n)]), color: "var(--s3)", dash: "4 4", width: 1.2, noTip: true }],
    x: { label: "log₁₀ n" }, y: { label: "log₁₀ variance" } });
  const slope = v => { const x = ns.map(L), y = v.map(L), mx = H.mean(x), my = H.mean(y); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; } return a / b; };
  H.table("#varTab", ["n", "Var(S_n)", "Var(S_n/n)", "Var(S_n/√n)"], ns.map((n, i) => [n, H.fmt(vS[i], 2), H.fmt(vA[i], 6), H.fmt(vN[i], 4)]).concat([["fitted log–log slope", H.fmt(slope(vS), 3), H.fmt(slope(vA), 3), H.fmt(slope(vN), 3)]]));
  lln(); clt(); attackers();
}
function lln() {
  const q = SIM.q, M = SIM.M, eps = +H.$("#eps").value, { ns, res } = STUDY;
  const emp = res.map(r => r.S.filter(s => Math.abs(s / r.n - M.mu) > eps).length / r.S.length);
  const cheb = ns.map(n => Math.min(1, M.s2 / (n * eps * eps))), hoef = ns.map(n => Math.min(1, 2 * Math.exp(-2 * n * eps * eps / (M.b - M.a) ** 2)));
  const exact = ns.map(n => 2 * (1 - H.normCdf(eps * Math.sqrt(n / M.s2))));
  // exact binomial tail: S_n ~ Bin(n, p) (Bernoulli) or S_n = 2B − n with B ~ Bin(n, ½) (Rademacher)
  const qb = SIM.q.model === "rad" ? 0.5 : SIM.q.p, toMean = (k, n) => SIM.q.model === "rad" ? (2 * k - n) / n : k / n;
  const binom = ns.map(n => { let s = 0; for (let k = 0; k <= n; k++) if (Math.abs(toMean(k, n) - M.mu) > eps) s += Math.exp(H.logFact(n) - H.logFact(k) - H.logFact(n - k) + k * Math.log(qb) + (n - k) * Math.log1p(-qb)); return Math.min(1, s); });
  const L = Math.log10;
  H.chart("#llnChart", { title: `P(|S_n/n − μ| > ε), ε = ${eps}: simulation vs bounds`, height: 300, series: [
    { name: "simulated", type: "line", data: ns.map((n, i) => [L(n), emp[i]]), color: "var(--s1)" }, { name: "exact (binomial)", type: "dot", data: ns.map((n, i) => [L(n), binom[i]]), color: "var(--s4)", r: 4 }, { name: "CLT approximation 2(1−Φ(ε√n/σ))", type: "line", data: ns.map((n, i) => [L(n), exact[i]]), color: "var(--s3)", dash: "2 3" },
    { name: "Chebyshev σ²/(nε²)", type: "line", data: ns.map((n, i) => [L(n), cheb[i]]), color: "var(--s2)", dash: "6 4" }, { name: "Hoeffding", type: "line", data: ns.map((n, i) => [L(n), hoef[i]]), color: "var(--text-primary)", dash: "6 4" }],
    x: { label: "log₁₀ n" }, y: { label: "probability", min: 0, max: 1 } });
  H.$("#llnT").innerHTML = `The simulated exceedance probability falls to 0 as \\(n\\) grows: convergence in probability. Chebyshev is valid but loose (polynomial decay). Hoeffding decays exponentially and becomes the useful bound for large \\(n\\). The exact binomial probabilities (dots) match the simulation, and the CLT approximation tracks both closely. At \\(n = 10000\\) the simulated probability is ${H.fmt(emp[emp.length - 1], 4)}.`;
  if (window.__mathOK) renderMathInElement(H.$("#llnT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function clt() {
  const M = SIM.M, { ns, res, m } = STUDY;
  const ks = res.map(r => H.ks(r.S.map(s => (s - r.n * M.mu) / Math.sqrt(r.n * M.s2)), H.normCdf));
  const be = ns.map(n => 0.4748 * M.rho / (M.s2 ** 1.5 * Math.sqrt(n))), noise = 1.36 / Math.sqrt(m);
  const L = Math.log10;
  H.chart("#ksChart", { title: "KS distance to N(0,1) of the standardised score", height: 280, series: [
    { name: "empirical sup|F̂ − Φ|", type: "line", data: ns.map((n, i) => [L(n), ks[i].D]), color: "var(--s1)" }, { name: "Berry–Esseen bound", type: "line", data: ns.map((n, i) => [L(n), be[i]]), color: "var(--s2)", dash: "6 4" },
    { name: `Monte Carlo noise floor (95%, m = ${m})`, type: "line", data: ns.map(n => [L(n), noise]), color: "var(--axis)", dash: "3 4", width: 1.5 }], x: { label: "log₁₀ n" }, y: { label: "KS distance", min: 0 } });
  const r = res[4], z = r.S.map(s => (s - r.n * M.mu) / Math.sqrt(r.n * M.s2)).sort((a, b) => a - b), probs = Array.from({ length: 199 }, (_, i) => (i + 1) / 200);
  const inv = pr => { let lo = -8, hi = 8; for (let t = 0; t < 60; t++) { const mid = (lo + hi) / 2; if (H.normCdf(mid) < pr) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  H.chart("#qq", { title: `Normal QQ-plot, n = ${r.n}`, height: 280, series: [{ name: "quantiles", type: "dot", data: probs.map(pr => [inv(pr), H.quantile(z, pr)]), color: "var(--s1)", r: 3 }, { name: "y = x", type: "line", data: [[-3, -3], [3, 3]], color: "var(--text-primary)", dash: "5 4", width: 1.2 }], x: { label: "N(0,1) quantile" }, y: { label: "sample quantile" } });
  H.$("#cltT").innerHTML = `KS p-values (H₀: standard normal) by n: ${ns.map((n, i) => `n=${n}: ${H.p(ks[i].p)}`).join(", ")}. ` +
    `For small \\(n\\) the normal approximation is rejected. The reason is discreteness: \\(S_n\\) lives on a lattice with spacing ${SIM.q.model === "rad" ? 2 : 1}, so the standardised CDF is a staircase with jumps of order \\(1/\\sqrt n\\), and no continuous law can fit it closer than that. Berry–Esseen states exactly this \\(n^{-1/2}\\) rate. Once the staircase is finer than the Monte Carlo resolution \\(\\approx 1.36/\\sqrt m\\), the KS test can no longer tell the simulation from \\(\\mathcal N(0,1)\\). Note the CLT is a statement about the <em>distribution across attackers</em>; the single paths in §2 never converge.`;
  if (window.__mathOK) renderMathInElement(H.$("#cltT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function attackers() {
  const q = SIM.q, M = SIM.M, n = 1000, u = H.rng(q.seed + 7), ms = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], R = 25;
  const meanMax = ms.map(m => { let acc = 0; for (let r = 0; r < R; r++) { let best = -Infinity; const S = finals(q, n, m, u); for (const s of S) best = Math.max(best, (s - n * M.mu) / Math.sqrt(n * M.s2)); acc += best; } return acc / R; });
  H.chart("#maxChart", { title: `Best attacker among m: E[max standardised score], n = ${n}`, height: 260, series: [
    { name: "simulated", type: "line", data: ms.map((m, i) => [Math.log10(m), meanMax[i]]), color: "var(--s1)" }, { name: "√(2 ln m)", type: "line", data: ms.map(m => [Math.log10(m), Math.sqrt(2 * Math.log(m))]), color: "var(--s2)", dash: "6 4" }],
    x: { label: "log₁₀ m (number of attackers)" }, y: { label: "max of (S_n − nμ)/(σ√n)" } });
  const mm = [10, 100, 1000], T = 3 * Math.sqrt(n * M.s2);
  H.chart("#aggChart", { title: `P(at least one attacker exceeds nμ + 3σ√n), n = ${n}`, height: 260, series: [{ name: "1 − (1 − q)^m, q = 1 − Φ(3)", type: "line", data: Array.from({ length: 41 }, (_, i) => { const m = 10 ** (i / 10); return [i / 10, 1 - (1 - (1 - H.normCdf(3))) ** m]; }), color: "var(--s3)" }], x: { label: "log₁₀ m" }, y: { label: "probability", min: 0, max: 1 } });
  // system view: a system counts as compromised if at least one of the m attackers succeeds on it (Bernoulli: X = 1)
  const pc = q.model === "rad" ? 0.5 : q.p, nsys = 1000, mlist = [1, 2, 3, 5, 8, 12, 20, 30, 50], uc = H.rng(q.seed + 11);
  const cov = mlist.map(m => { let hit = 0; for (let i = 0; i < nsys; i++) { let any = false; for (let j = 0; j < m && !any; j++) any = uc() < pc; if (any) hit++; } return hit / nsys; });
  H.chart("#coverChart", { title: `Share of ${nsys} systems compromised by at least one of m attackers (per-attempt success ${pc})`, height: 240, series: [{ name: "simulated", type: "dot", data: mlist.map((m, i) => [m, cov[i]]), color: "var(--s1)", r: 4 }, { name: "1 − (1 − p)^m", type: "line", data: Array.from({ length: 50 }, (_, i) => [i + 1, 1 - (1 - pc) ** (i + 1)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "number of attackers m" }, y: { label: "share compromised", min: 0, max: 1 } });
  H.$("#mT").innerHTML = `<b>System view.</b> Each system survives all \\(m\\) independent attackers with probability \\((1-p)^m\\), so the compromised share \\(1-(1-p)^m\\) saturates exponentially fast in \\(m\\). With p = ${pc}, ${Math.ceil(Math.log(0.05) / Math.log(1 - pc))} attackers already compromise 95% of the systems. Defence must lower \\(p\\) per attempt, since it cannot rely on few attackers. ` + `With \\(n\\) fixed, adding attackers does not make any attacker stronger, but the <em>maximum</em> grows like \\(\\sqrt{2\\ln m}\\) standard deviations. A 3σ outlier, rare for one attacker (probability ${H.fmt(1 - H.normCdf(3), 5)}), becomes almost certain with a few thousand. Aggregated over all attackers, the total number of compromises \\(T = \\sum_j S_n^{(j)}\\) has mean \\(nm\\mu\\) and standard deviation \\(\\sigma\\sqrt{nm}\\). Its relative error \\(\\sigma/(\\mu\\sqrt{nm})\\) shrinks with both \\(n\\) and \\(m\\), so system-wide incident counts are highly predictable while individual attackers are not.`;
  if (window.__mathOK) renderMathInElement(H.$("#mT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
H.$("#go").onclick = simulate; H.$("#epsGo").onclick = lln; H.$("#model").onchange = simulate;
H.themeToggle(); simulate();
