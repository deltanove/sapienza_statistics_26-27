/* Homework 8 — Correlation, both regression lines, independence ⇒ uncorrelation
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
const ANS = { x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], y1: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68], y2: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74], y3: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73], x4: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], y4: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] };
function regress(x, y) {           // both regression lines from the sums of squares
  const n = x.length, mx = H.mean(x), my = H.mean(y); let sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
  const b = sxy / sxx, a = my - b * mx, d = sxy / syy, c = mx - d * my, r = sxy / Math.sqrt(sxx * syy);
  return { n, mx, my, sxx, syy, sxy, a, b, c, d, r, geo: Math.sign(b) * Math.sqrt(b * d), rss: syy * (1 - r * r) };
}
function data() {
  const ds = H.$("#ds").value;
  if (ds === "a1") return { x: ANS.x, y: ANS.y1, label: "Anscombe I", xl: "x", yl: "y" };
  if (ds === "a3") return { x: ANS.x, y: ANS.y3, label: "Anscombe III", xl: "x", yl: "y" };
  if (ds === "paste") { const pts = H.$("#paste").value.split(/\n/).map(l => l.split(/[,;\s]+/).map(Number)).filter(p => p.length >= 2 && p.every(isFinite)); return { x: pts.map(p => p[0]), y: pts.map(p => p[1]), label: "your data", xl: "x", yl: "y" }; }
  const rho = +H.$("#rho").value, n = Math.max(5, +H.$("#n").value | 0), u = H.rng(8), x = [], y = [];
  for (let i = 0; i < n; i++) { const z1 = H.randn(u), z2 = H.randn(u); x.push(50 + 10 * z1); y.push(20 + 4 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2)); }
  return { x, y, label: `simulated bivariate normal, ρ = ${rho}, n = ${n}`, xl: "x (simulated)", yl: "y (simulated)" };
}
function render() {
  H.$("#rv").textContent = (+H.$("#rho").value).toFixed(2); H.$("#pasteWrap").style.display = H.$("#ds").value === "paste" ? "" : "none";
  const D = data(); if (D.x.length < 3) { H.$("#tab").innerHTML = '<p class="muted">Paste at least 3 pairs.</p>'; return; }
  const R = regress(D.x, D.y), xmin = Math.min(...D.x), xmax = Math.max(...D.x), ymin = Math.min(...D.y), ymax = Math.max(...D.y);
  const padx = (xmax - xmin) * 0.08 || 1, X0 = xmin - padx, X1 = xmax + padx;
  H.chart("#sc", { title: `${D.label}: both regression lines`, height: 300, series: [
    { name: "data", type: "dot", data: D.x.map((v, i) => [v, D.y[i]]), color: "var(--s1)", r: D.x.length > 500 ? 2 : 3.5 },
    { name: `y on x: y = ${H.fmt(R.a, 3)} + ${H.fmt(R.b, 4)}x`, type: "line", data: [[X0, R.a + R.b * X0], [X1, R.a + R.b * X1]], color: "var(--s2)" },
    { name: `x on y: x = ${H.fmt(R.c, 3)} + ${H.fmt(R.d, 4)}y`, type: "line", data: R.d !== 0 ? [[X0, (X0 - R.c) / R.d], [X1, (X1 - R.c) / R.d]] : [], color: "var(--s3)", dash: "6 4" }],
    x: { label: D.xl, min: X0, max: X1 }, y: { label: D.yl, min: ymin - (ymax - ymin) * 0.1, max: ymax + (ymax - ymin) * 0.1 } });
  H.chart("#res", { title: "Residuals of the y-on-x fit", height: 300, series: [{ name: "residual", type: "dot", data: D.x.map((v, i) => [v, D.y[i] - R.a - R.b * v]), color: "var(--s2)", r: D.x.length > 500 ? 2 : 3.5 }], x: { label: D.xl }, y: { label: "y − ŷ" }, hlines: [{ v: 0 }] });
  H.table("#tab", ["n", "x̄", "ȳ", "S_xx", "S_yy", "S_xy", "b (y on x)", "d (x on y)", "r = S_xy/√(S_xx S_yy)", "sign(b)·√(b·d)", "|difference|", "R² = r²"],
    [[R.n, H.fmt(R.mx, 4), H.fmt(R.my, 4), H.fmt(R.sxx, 4), H.fmt(R.syy, 4), H.fmt(R.sxy, 4), H.fmt(R.b, 6), H.fmt(R.d, 6), R.r.toFixed(10), R.geo.toFixed(10), H.fmt(Math.abs(R.r - R.geo), 2), H.fmt(R.r * R.r, 4)]], { scroll: true });
  const ang = Math.abs(Math.atan(R.b) - Math.atan(1 / R.d)) * 180 / Math.PI;
  H.$("#txt").innerHTML = `The two lines cross at \\((\\bar x, \\bar y) = (${H.fmt(R.mx, 3)}, ${H.fmt(R.my, 3)})\\) at an angle of ${H.fmt(Math.min(ang, 180 - ang), 2)}° (in data units). The geometric mean of the slopes reproduces \\(r\\) with an absolute difference of ${H.fmt(Math.abs(R.r - R.geo), 2)}: exact up to floating-point rounding. Note \\(b \\neq 1/d\\) unless \\(|r| = 1\\): you cannot invert the y-on-x line to predict \\(x\\) from \\(y\\).`;
  if (window.__mathOK) renderMathInElement(H.$("#txt"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
function sweep() {
  const u = H.rng(12), rows = [];
  for (let k = -19; k <= 19; k++) { const rho = k / 20, x = [], y = []; for (let i = 0; i < 200; i++) { const z1 = H.randn(u), z2 = H.randn(u); x.push(z1); y.push(rho * z1 + Math.sqrt(1 - rho * rho) * z2); } const R = regress(x, y); rows.push([rho, R.r, R.geo, Math.abs(Math.atan(R.b) - Math.atan(1 / R.d)) * 180 / Math.PI]); }
  H.chart("#rhoSweep", { title: "Simulated data: r vs sign(b)√(bd), and the angle between the two lines", height: 260, series: [
    { name: "r", type: "line", data: rows.map(r => [r[0], r[1]]), color: "var(--s1)" }, { name: "sign(b)·√(b·d)", type: "dot", data: rows.map(r => [r[0], r[2]]), color: "var(--s2)", r: 3 },
    { name: "angle between lines / 90° (z-scored data)", type: "line", data: rows.map(r => [r[0], Math.min(r[3], 180 - r[3]) / 90]), color: "var(--s3)", dash: "5 4" }], x: { label: "population ρ" }, y: { label: "value", min: -1, max: 1 } });
}
function anscombe() {
  const sets = [["I", ANS.x, ANS.y1], ["II", ANS.x, ANS.y2], ["III", ANS.x, ANS.y3], ["IV", ANS.x4, ANS.y4]], root = H.$("#ansc"); root.innerHTML = "";
  const rows = [];
  sets.forEach(([nm, x, y], i) => {
    const div = H.el("div"); root.appendChild(div); const R = regress(x, y);
    H.chart(div, { title: `Anscombe ${nm}: r = ${R.r.toFixed(3)}, y = ${R.a.toFixed(2)} + ${R.b.toFixed(3)}x`, height: 210, series: [{ name: "data", type: "dot", data: x.map((v, k) => [v, y[k]]), color: H.color(i), r: 4 }, { name: "fit", type: "line", data: [[3, R.a + 3 * R.b], [20, R.a + 20 * R.b]], color: "var(--text-primary)", width: 1.5 }], x: { label: "x", min: 3, max: 20 }, y: { label: "y", min: 2, max: 14 }, table: false });
    rows.push([nm, H.fmt(H.mean(x), 3), H.fmt(H.mean(y), 3), H.fmt(H.variance(y), 3), R.r.toFixed(4), R.geo.toFixed(4)]);
  });
  const t = H.el("div"); t.style.gridColumn = "1 / -1"; root.appendChild(t); H.table(t, ["set", "x̄", "ȳ", "s²_y", "r", "sign(b)√(bd)"], rows);
  H.$("#anscT").innerHTML = "Four real datasets with the same means, variances, correlation (0.816), regression line and therefore the same geometric-mean identity. Only I is a straight line with noise. II is a smooth curve (that is Homework 9's quadratic regression), III is a perfect line spoiled by one outlier, and in IV a single leverage point creates the whole correlation. Always plot the data: r and the regression line summarise linear structure only, and are fragile to single points. In security data one exfiltration event or one misconfigured host can be exactly such a point.";
}
function counterexample() {
  const u = H.rng(5), N = 5000, X = Array.from({ length: N }, () => 2 * u() - 1), Y = X.map(x => x * x), R = regress(X, Y);
  H.chart("#conv", { title: `Y = X², X ~ U(−1,1): r = ${H.fmt(R.r, 4)} (n = ${N})`, height: 250, series: [{ name: "(X, Y)", type: "dot", data: X.slice(0, 800).map((x, i) => [x, Y[i]]), color: "var(--s1)", r: 2.2 }, { name: "least-squares line", type: "line", data: [[-1, R.a - R.b], [1, R.a + R.b]], color: "var(--s2)" }], x: { label: "X" }, y: { label: "Y" } });
  const pY = Y.filter(y => y > 0.25).length / N, pYc = Y.filter((y, i) => Math.abs(X[i]) > 0.5 && y > 0.25).length / X.filter(x => Math.abs(x) > 0.5).length;
  H.chart("#convB", { title: "Dependence that r cannot see", height: 250, categories: ["P(Y > ¼)", "P(Y > ¼ | |X| > ½)", "P(Y > ¼ | |X| ≤ ½)"], series: [{ name: "probability", type: "bar", data: [pY, pYc, Y.filter((y, i) => Math.abs(X[i]) <= 0.5 && y > 0.25).length / X.filter(x => Math.abs(x) <= 0.5).length], color: "var(--s3)" }], y: { label: "probability", min: 0, max: 1 } });
  const mx = H.mean(X), my = H.mean(Y), tau2 = H.mean(X.map((x, i) => (x - mx) ** 2 * (Y[i] - my) ** 2)) / (H.variance(X, 0) * H.variance(Y, 0));
  H.$("#convT").innerHTML = `Sample correlation ${H.fmt(R.r, 4)}, inside the noise band of a true correlation of 0, \\(\\pm 1.96\\,\\tau/\\sqrt n = \\pm${H.fmt(1.96 * Math.sqrt(tau2 / N), 3)}\\). The familiar band \\(\\pm1.96/\\sqrt n = \\pm${H.fmt(1.96 / Math.sqrt(N), 3)}\\) assumes independence. For uncorrelated but dependent variables \\(\\sqrt n\\,r \\to \\mathcal N(0, \\tau^2)\\) with \\(\\tau^2 = \\mathbb E[\\tilde X^2\\tilde Y^2]/(\\sigma_X^2\\sigma_Y^2)\\), estimated here as ${H.fmt(tau2, 3)} (exact value 11/7 ≈ 1.571). So even testing "ρ = 0" needs more than uncorrelation. The flat least-squares line explains nothing. Yet conditioning on \\(|X|\\) changes the distribution of \\(Y\\) completely, and Spearman's ρ of \\((|X|, Y)\\) is exactly ${H.fmt(H.spearman(X.map(Math.abs), Y), 3)}. Uncorrelated variables can be perfectly dependent.`;
  if (window.__mathOK) renderMathInElement(H.$("#convT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
for (const id of ["#ds", "#rho", "#n", "#paste"]) H.$(id).oninput = render;
H.themeToggle(); render(); sweep(); anscombe(); counterexample();
