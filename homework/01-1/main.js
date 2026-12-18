/* Homework 1.1 — Private key → public key: EC scalar multiplication on y² = x³ + 7 (mod 17)
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ======================= toy ECC over F_p with Number arithmetic =======================
// All intermediate products are < p^2 <= 4e12 < 2^53, so Number arithmetic is exact for p <= 2e6.
const mod = (a, p) => ((a % p) + p) % p;
function modInv(a, p) {            // extended Euclid: returns a^{-1} mod p
  let r0 = mod(a, p), r1 = p, s0 = 1, s1 = 0;
  while (r1 !== 0) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  if (r0 !== 1) throw new Error("not invertible");
  return mod(s0, p);
}
function ecAdd(P, Q, c, info) {    // P, Q: [x, y] or null (= point at infinity O)
  if (P === null) return Q;
  if (Q === null) return P;
  const p = c.p, [x1, y1] = P, [x2, y2] = Q;
  if (x1 === x2 && mod(y1 + y2, p) === 0) { if (info) info.vertical = true; return null; } // P + (-P) = O
  const lambda = (x1 === x2 && y1 === y2)
    ? mod(mod(3 * x1 * x1 + c.a, p) * modInv(2 * y1, p), p)        // tangent (doubling)
    : mod(mod(y2 - y1, p) * modInv(x2 - x1, p), p);                // chord
  const x3 = mod(lambda * lambda - x1 - x2, p);
  const y3 = mod(lambda * mod(x1 - x3, p) - y1, p);
  if (info) { info.lambda = lambda; info.nu = mod(y1 - lambda * x1, p); info.Rstar = [x3, mod(p - y3, p)]; }
  return [x3, y3];
}
function scalarMul(k, P, c, trace) { // left-to-right double-and-add, k >= 1
  const bits = k.toString(2);
  let R = P;                                   // the leading bit is always 1
  if (trace) trace.push({ bit: "1", op: "start R = G", R });
  for (const bit of bits.slice(1)) {
    R = ecAdd(R, R, c);
    if (trace) trace.push({ bit, op: "double", R });
    if (bit === "1") { R = ecAdd(R, P, c); if (trace) trace.push({ bit, op: "add G", R }); }
  }
  return R;
}
function onCurve(P, c) { return P === null || mod(P[1] * P[1] - mod(P[0] * P[0], c.p) * P[0] - c.a * P[0] - c.b, c.p) === 0; }

// ----- curve set-up: point counting via a square-root table, O(p) -----
function isPrime(n) { if (n < 2 || n % 1) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function factor(n) { const f = []; for (let d = 2; d * d <= n; d++) while (n % d === 0) { if (!f.includes(d)) f.push(d); n /= d; } if (n > 1) f.push(n); return f; }
function makeCurve(p, a = 0, b = 7) {
  const root = new Int32Array(p).fill(-1);
  for (let y = 0; y <= (p - 1) / 2; y++) root[(y * y) % p] = y;     // smaller square root of each QR
  let N = 1; const firstPts = [];
  for (let x = 0; x < p; x++) {
    const v = mod(mod(x * x, p) * x + a * x + b, p);
    if (v === 0) { N += 1; if (firstPts.length < 40) firstPts.push([x, 0]); }
    else if (root[v] >= 0) { N += 2; if (firstPts.length < 40) firstPts.push([x, root[v]], [x, p - root[v]]); }
  }
  return { p, a, b, N, root, firstPts, Nfac: factor(N) };
}
function pointOrder(P, c) {  // ord(P) divides #E: strip prime factors while (ord/q)P = O
  let ord = c.N;
  for (const q of c.Nfac) while (ord % q === 0 && scalarMul(ord / q, P, c) === null) ord /= q;
  return ord;
}
function orbit(G, c) {       // all multiples kG, k = 1..n-1 (stops at O)
  const xs = [], ys = []; let Q = G;
  while (Q !== null) { xs.push(Q[0]); ys.push(Q[1]); Q = ecAdd(Q, G, c); }
  return { xs: Int32Array.from(xs), ys: Int32Array.from(ys), n: xs.length + 1 };
}

// ======================= UI: §3 calculator =======================
let C = null, G = null, nG = 0;
const fmtP = P => P === null ? "𝒪" : `(${P[0]}, ${P[1]})`;
function setupCurve() {
  const sel = H.$("#curveSel").value;
  H.$("#customWrap").style.display = sel === "custom" ? "" : "none";
  let p = sel === "custom" ? +H.$("#customP").value : +sel;
  if (!isPrime(p) || p > 2e6 || p < 5) { H.$("#curveFacts").innerHTML = `<div class="stat"><div class="k">error</div><div class="v">p must be a prime in [5, 2·10⁶]</div></div>`; return false; }
  C = makeCurve(p);
  const gs = H.$("#gSel"); gs.innerHTML = "";
  const list = p <= 61 ? C.firstPts : C.firstPts.slice(0, 24);
  list.forEach((P, i) => { const o = H.el("option", { value: i }, `${fmtP(P)} · ord ${pointOrder(P, C)}`); gs.appendChild(o); });
  if (p === 17) gs.value = String(list.findIndex(P => P[0] === 1 && P[1] === 5));
  return true;
}
function compute() {
  if (!C) return;
  const list = C.p <= 61 ? C.firstPts : C.firstPts.slice(0, 24);
  G = list[+H.$("#gSel").value]; nG = pointOrder(G, C);
  const k = Math.max(1, Math.floor(+H.$("#kIn").value || 1));
  const tr = []; const Q = scalarMul(k, G, C, tr);
  H.$("#curveFacts").innerHTML =
    `<div class="stat"><div class="k">#E(F_p)</div><div class="v">${C.N}</div><div class="s">= ${C.Nfac.length === 1 && C.Nfac[0] === C.N ? "prime" : factorString(C.N)} · p mod 3 = ${C.p % 3}</div></div>` +
    `<div class="stat"><div class="k">base point G</div><div class="v">${fmtP(G)}</div><div class="s">on curve: ${onCurve(G, C) ? "yes" : "NO"}</div></div>` +
    `<div class="stat"><div class="k">n = ord(G)</div><div class="v">${nG}</div><div class="s">kG depends only on k mod ${nG}</div></div>`;
  H.$("#pubKey").textContent = Q === null ? "𝒪 (point at infinity: k is a multiple of ord(G), invalid key)" : `(${Q[0]}, ${Q[1]})`;
  H.$("#pubNote").textContent = `k = ${k} (binary ${k.toString(2)}), k mod n = ${k % nG}; on curve: ${onCurve(Q, C) ? "yes" : "NO"}; double-and-add used ${tr.length - 1} group operations vs ${k - 1} for repeated addition.`;
  // repeated addition table
  const rows = []; let R = null; const lim = Math.min(k, 200);
  for (let i = 1; i <= lim; i++) {
    const info = {}; const prev = R; R = ecAdd(R, G, C, info);
    const op = i === 1 ? "G" : prev === null ? "𝒪 + G" : info.vertical ? "vertical line ⇒ 𝒪" : (prev[0] === G[0] && prev[1] === G[1]) ? `tangent, λ = ${info.lambda}` : `chord, λ = ${info.lambda}`;
    rows.push([i + "G", fmtP(R), op]);
  }
  if (k > lim) rows.push(["…", `(showing first ${lim})`, ""]);
  H.table("#seqTable", ["multiple", "point", "operation"], rows, { scroll: true, leftCols: [2] });
  H.table("#daTable", ["step", "bit", "operation", "R"], tr.map((t, i) => [i + 1, t.bit, t.op, fmtP(t.R)]), { scroll: true });
  resetViz();
}
function factorString(N) { const f = []; let m = N; for (let d = 2; d * d <= m; d++) { let e = 0; while (m % d === 0) { m /= d; e++; } if (e) f.push(e > 1 ? `${d}^${e}` : d); } if (m > 1) f.push(m); return f.join("·"); }

// ======================= §4 animation =======================
const cv = H.$("#viz"), ctx = cv.getContext("2d");
let anim = { i: 1, phase: 0, cur: null, timer: null, walk: [] };
function resetViz() { stopViz(); anim = { i: 1, phase: 0, cur: null, timer: null, walk: [] }; drawViz(); H.$("#vizlog").textContent = C && C.p <= 61 ? "Press Play or Step." : "Animation available for p ≤ 61. Select p = 17 or a small custom prime."; H.$("#walkList").innerHTML = ""; }
function stopViz() { if (anim.timer) clearInterval(anim.timer); anim.timer = null; H.$("#vPlay").textContent = "▶ Play"; }
function gridXY(x, y) { const p = C.p, m = 70, s = (cv.width - 2 * m) / (p - 1 || 1); return [m + x * s, cv.height - m - y * s]; }
function dot(x, y, r, col, ring) { const [X, Y] = gridXY(x, y); ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); if (ring) { ctx.lineWidth = 4; ctx.strokeStyle = H.css("--surface-1"); ctx.stroke(); } }
function drawViz(step) {
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (!C || C.p > 61) return;
  const p = C.p, grid = H.css("--grid"), axis = H.css("--axis"), txt = H.css("--text-secondary");
  ctx.lineWidth = 1.5; ctx.strokeStyle = grid; ctx.fillStyle = txt; ctx.font = `${p > 30 ? 16 : 22}px system-ui`;
  for (let v = 0; v < p; v++) {
    const [x0, y0] = gridXY(v, 0), [, y1] = gridXY(v, p - 1), [xa] = gridXY(0, v), [xb] = gridXY(p - 1, v), [, yv] = gridXY(0, v);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.moveTo(xa, yv); ctx.lineTo(xb, yv); ctx.stroke();
    if (p <= 31 || v % 5 === 0) { ctx.textAlign = "center"; ctx.fillText(v, x0, y0 + 34); ctx.textAlign = "right"; ctx.fillText(v, xa - 16, yv + 7); }
  }
  ctx.textAlign = "center"; ctx.fillText("x", cv.width / 2, cv.height - 8); ctx.save(); ctx.translate(18, cv.height / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("y", 0, 0); ctx.restore();
  const R0 = p > 30 ? 7 : 11;
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - mod(x * x, p) * x - 7, p) === 0) dot(x, y, R0 * 0.7, H.css("--text-secondary"));
  for (const W of anim.walk) if (W) dot(W[0], W[1], R0 * 0.75, H.css("--s3"));
  if (!step) return;
  if (step.line) for (let x = 0; x < p; x++) { const [X, Y] = gridXY(x, mod(step.lambda * x + step.nu, p)); ctx.beginPath(); ctx.arc(X, Y, R0 * 0.9, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = axis; ctx.stroke(); }
  if (step.vertical) { const [X, Y0] = gridXY(step.P[0], 0), [, Y1] = gridXY(step.P[0], p - 1); ctx.setLineDash([10, 8]); ctx.strokeStyle = axis; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, Y0); ctx.lineTo(X, Y1); ctx.stroke(); ctx.setLineDash([]); }
  if (step.P) dot(step.P[0], step.P[1], R0 * 1.25, H.css("--s1"), true);
  if (step.Q) dot(step.Q[0], step.Q[1], R0 * 1.25, H.css("--s1"), true);
  if (step.Rstar) dot(step.Rstar[0], step.Rstar[1], R0 * 1.2, H.css("--s2"), true);
  if (step.R) {
    const [X, Ya] = gridXY(step.R[0], step.Rstar[1]), [, Yb] = gridXY(step.R[0], step.R[1]);
    ctx.setLineDash([8, 8]); ctx.strokeStyle = H.css("--s2"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, Ya); ctx.lineTo(X, Yb); ctx.stroke(); ctx.setLineDash([]);
    dot(step.R[0], step.R[1], R0 * 1.35, H.css("--s3"), true);
  }
}
function vizStep() {
  if (!C || C.p > 61 || !G) return;
  const P = anim.cur, i = anim.i, info = {};
  if (anim.phase === 0) {
    if (i === 1) { anim.cur = G; anim.walk = [G]; anim.i = 2; drawViz({ P: G }); H.$("#vizlog").textContent = `1G = G = ${fmtP(G)}`; listWalk(); return; }
    if (P === null) { anim.cur = G; anim.walk.push(G); drawViz({ P: G }); H.$("#vizlog").textContent = `${i}G = 𝒪 + G = G — the walk has wrapped around (ord(G) = ${nG}).`; anim.i++; listWalk(); return; }
    drawViz({ P, Q: G }); H.$("#vizlog").textContent = `${i}G = ${i - 1}G + G\noperands ${fmtP(P)} and ${fmtP(G)}` + (P[0] === G[0] && P[1] === G[1] ? "  (same point ⇒ tangent)" : ""); anim.phase = 1; return;
  }
  const R = ecAdd(P, G, C, info);
  if (anim.phase === 1) {
    if (info.vertical) { drawViz({ P, Q: G, vertical: true }); H.$("#vizlog").textContent += `\nx₁ = x₂ and y₁ = −y₂ ⇒ vertical line ⇒ ${i}G = 𝒪`; anim.phase = 0; anim.cur = null; anim.walk.push(null); anim.i++; listWalk(); return; }
    drawViz({ P, Q: G, line: true, lambda: info.lambda, nu: info.nu }); H.$("#vizlog").textContent += `\nline y ≡ ${info.lambda}·x + ${info.nu} (mod ${C.p}),  λ = ${info.lambda}`; anim.phase = 2; return;
  }
  if (anim.phase === 2) { drawViz({ P, Q: G, line: true, lambda: info.lambda, nu: info.nu, Rstar: info.Rstar }); H.$("#vizlog").textContent += `\nthird intersection R* = ${fmtP(info.Rstar)}`; anim.phase = 3; return; }
  drawViz({ P, Q: G, line: true, lambda: info.lambda, nu: info.nu, Rstar: info.Rstar, R }); H.$("#vizlog").textContent += `\nreflect: ${i}G = −R* = ${fmtP(R)}`;
  anim.walk.push(R); anim.cur = R; anim.phase = 0; anim.i++; listWalk();
}
function listWalk() { H.$("#walkList").innerHTML = "<b>Walk so far:</b> " + anim.walk.map((W, j) => `${j + 1}G=${fmtP(W)}`).join(" → "); H.$("#vInfo").textContent = `step ${anim.i - 1}`; }
H.$("#vStep").onclick = () => { stopViz(); vizStep(); };
H.$("#vReset").onclick = resetViz;
H.$("#vPlay").onclick = () => { if (anim.timer) { stopViz(); return; } H.$("#vPlay").textContent = "❚❚ Pause"; anim.timer = setInterval(vizStep, 2650 - +H.$("#vSpeed").value); };
H.$("#vSpeed").oninput = () => { if (anim.timer) { stopViz(); H.$("#vPlay").click(); } };
document.addEventListener("themechange", () => drawViz());

// ======================= §5 statistical exploration =======================
async function runStats() {
  if (!C || !G) return;
  H.$("#statInfo").textContent = "computing…";
  await new Promise(r => setTimeout(r, 20));
  const t0 = performance.now(), p = C.p, O = orbit(G, C), n = O.n, m = Math.ceil(Math.log2(p)); // bits per coordinate
  const K = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const xs = Array.from(O.xs), ys = Array.from(O.ys);
  H.$("#statFacts").innerHTML =
    `<div class="stat"><div class="k">sample</div><div class="v">${n - 1} points</div><div class="s">whole orbit of G, p = ${p}</div></div>` +
    `<div class="stat"><div class="k">distinct x / distinct y</div><div class="v">${new Set(xs).size} / ${new Set(ys).size}</div><div class="s">collisions in (x,y): ${n - 1 - new Set(xs.map((x, i) => x * p + ys[i])).size}</div></div>` +
    `<div class="stat"><div class="k">coordinate size</div><div class="v">${m} bits</div><div class="s">0 ≤ x, y &lt; p</div></div>`;

  // ---- 5.1 histograms + chi-square vs U{0..p-1}
  const B = Math.min(p, 32);
  function binned(vals) {
    const obs = new Array(B).fill(0), cnt = new Array(B).fill(0);
    for (let v = 0; v < p; v++) cnt[Math.floor(v * B / p)]++;
    for (const v of vals) obs[Math.floor(v * B / p)]++;
    const exp = cnt.map(c => c / p * vals.length);
    return { obs, exp, edges: cnt.map((_, j) => [Math.ceil(j * p / B), Math.ceil((j + 1) * p / B)]) };
  }
  const bx = binned(xs), by = binned(ys);
  const draw = (id, b, name, col) => H.chart(id, {
    title: `${name}-coordinate frequency (${B} bins)`, height: 250,
    series: [{ name: "observed", type: "hist", data: b.edges.map((e, j) => [e[0], e[1], b.obs[j]]), color: col },
             { name: "uniform on {0,…,p−1}", type: "step", data: b.edges.map((e, j) => [e[0], b.exp[j]]).concat([[p, b.exp[B - 1]]]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }],
    x: { label: name, min: 0, max: p }, y: { label: "count" }
  });
  draw("#hx", bx, "x", "var(--s1)"); draw("#hy", by, "y", "var(--s2)");
  const cx = H.chi2test(bx.obs, bx.exp), cy = H.chi2test(by.obs, by.exp), minExp = Math.min(...bx.exp);
  const multX = {}, multY = {}; const cX = {}, cY = {};
  xs.forEach(x => cX[x] = (cX[x] || 0) + 1); ys.forEach(y => cY[y] = (cY[y] || 0) + 1);
  Object.values(cX).forEach(c => multX[c] = (multX[c] || 0) + 1); Object.values(cY).forEach(c => multY[c] = (multY[c] || 0) + 1);
  const mults = [...new Set([...Object.keys(multX), ...Object.keys(multY)])].sort((a, b) => a - b);
  H.table("#multTable", ["value occurs exactly … times", ...mults.map(String)], [
    ["# distinct x values", ...mults.map(t => multX[t] || 0)], ["# distinct y values", ...mults.map(t => multY[t] || 0)]], { leftCols: [0] });
  const valid = minExp >= 5;
  // If every value that occurs appears exactly t times (and ~1/t of all values occur), bin counts are t × Binomial(w, 1/t):
  // variance w(t−1) instead of w, so the χ² statistic is inflated by (t − 1). Correct for it before reading the p-value.
  const modeOf = o => +Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
  const tx = modeOf(multX), ty = modeOf(multY);
  const adj = valid && (tx > 2 || ty > 2) ? ` <b>Multiplicity correction.</b> If every value that occurs appears exactly \\(t\\) times and about a fraction \\(1/t\\) of values occur, each bin count is \\(t \\times \\mathrm{Bin}(w, 1/t)\\), with variance \\(w(t-1)\\) instead of \\(w\\). The χ² statistic is then inflated by \\(t-1\\): by 1 for \\(x\\) (\\(t=${tx}\\)) and by ${ty - 1} for \\(y\\) (\\(t=${ty}\\)). Corrected: \\(x\\): χ²/${Math.max(1, tx - 1)} = ${H.fmt(cx.stat / Math.max(1, tx - 1), 2)} (p-value ${H.p(H.chi2sf(cx.stat / Math.max(1, tx - 1), cx.df))}); \\(y\\): χ²/${Math.max(1, ty - 1)} = ${H.fmt(cy.stat / Math.max(1, ty - 1), 2)} (p-value ${H.p(H.chi2sf(cy.stat / Math.max(1, ty - 1), cy.df))}). The raw "rejection" for \\(y\\) comes from dependent draws (copies of the same value), not from a non-uniform support. This is a reminder that the χ² test assumes independent observations.` : "";
  H.$("#txt51").innerHTML = `χ² goodness-of-fit against the uniform distribution on \\(\\{0,\\dots,p-1\\}\\): x: χ² = ${H.fmt(cx.stat, 2)} (df ${cx.df}, p-value ${H.p(cx.p)}); y: χ² = ${H.fmt(cy.stat, 2)} (df ${cy.df}, p-value ${H.p(cy.p)}). ` +
    (valid ? "Expected counts are ≥ 5, so the asymptotic χ² approximation is valid. " : `<b>Expected counts are below 5 (min ${H.fmt(minExp, 2)}), so the χ² approximation is not valid here; read the exact multiplicities instead.</b> `) +
    `The multiplicity table shows the algebra behind the histogram. Every \\(x\\) occurs with both \\(\\pm y\\), so each \\(x\\) value in a full orbit occurs twice and only about half of \\(\\mathbb{F}_p\\) appears as an \\(x\\). ` +
    (p % 3 === 1 ? `Because \\(p \\equiv 1 \\pmod 3\\) there is a cube root of unity \\(\\beta\\), and \\((x,y)\\mapsto(\\beta x,y)\\) maps the curve to itself, so each \\(y\\) occurs three times.` :
      `Because \\(p \\equiv 2 \\pmod 3\\), every \\(y\\) has exactly one \\(x\\) with \\(x^3 = y^2 - 7\\), so in the full group each \\(y\\) occurs exactly once: the \\(y\\)-coordinate is <em>perfectly</em> uniform, which a random function would almost never be.`) +
    " At coarse resolution the histograms look flat. At full resolution the support and multiplicities are fixed by the curve equation." + adj;

  // ---- 5.2 bit balance
  const bitObs = (vals, j) => vals.reduce((s, v) => s + ((v >> j) & 1), 0) / vals.length;
  const bitExp = j => { let c = 0; for (let v = 0; v < p; v++) c += (v >> j) & 1; return c / p; };
  const cats = Array.from({ length: m }, (_, j) => "bit " + j);
  const ex = cats.map((_, j) => bitObs(xs, j)), ey = cats.map((_, j) => bitObs(ys, j)), eu = cats.map((_, j) => bitExp(j));
  H.chart("#bitChart", { title: "Fraction of 1-bits per bit position (bit 0 = least significant)", height: 260, categories: cats,
    series: [{ name: "x observed", type: "bar", data: ex, color: "var(--s1)" }, { name: "y observed", type: "bar", data: ey, color: "var(--s2)" }, { name: "uniform on {0,…,p−1}", type: "bar", data: eu, color: "var(--s3)" }],
    y: { label: "P(bit = 1)", min: 0, max: 1 }, hlines: [{ v: 0.5, label: "0.5" }] });
  const allBits = xs.length * 2 * m, monobit = (H.sum(ex) + H.sum(ey)) * xs.length;
  const z = (monobit - allBits / 2) / Math.sqrt(allBits / 4);
  H.$("#txt52").innerHTML = `Monobit test on all ${allBits} coordinate bits: ${monobit} ones, z = ${H.fmt(z, 2)} (two-sided p-value ${H.p(2 * (1 - H.normCdf(Math.abs(z))))}). ` +
    `The top bit \\(b_{${m - 1}}\\) is biased for a structural reason: \\(2^{${m - 1}} = ${2 ** (m - 1)} \\le p - 1 = ${p - 1} &lt; 2^{${m}}\\), so even a perfectly uniform value in \\(\\{0,\\dots,p-1\\}\\) has \\(P(b_{${m - 1}} = 1) = ${H.fmt(eu[m - 1], 4)}\\), the green bar. That is encoding bias, not a weakness of the map. Compare the observed bars with the green bars, not with 0.5. ` +
    `For secp256k1 \\(p = 2^{256} - 2^{32} - 977\\), so the same bias is about \\(2^{-224}\\) and invisible. ` +
    (n - 1 === C.N - 1 ? `The least significant bit of \\(y\\) is balanced exactly, because \\(y\\) and \\(p-y\\) (opposite parity, \\(p\\) odd) both occur. This "sign" bit is what the 02/03 prefix of a compressed public key encodes.` : "");

  // ---- 5.3 correlations + structural tests
  const sub = Math.max(1, Math.floor((n - 1) / 2500));
  const sc = K.filter((_, i) => i % sub === 0).map(k => [k, xs[k - 1]]);
  H.chart("#scKX", { title: "input k vs output x(kG)", height: 260, series: [{ name: "points", type: "dot", data: sc, r: n < 60 ? 5 : 2, color: "var(--s1)" }], x: { label: "k", min: 0, max: n }, y: { label: "x(kG)", min: 0, max: p } });
  const sc2 = K.slice(0, -1).filter((_, i) => i % sub === 0).map(k => [xs[k - 1], xs[k]]);
  H.chart("#scXX", { title: "serial: x(kG) vs x((k+1)G)", height: 260, series: [{ name: "pairs", type: "dot", data: sc2, r: n < 60 ? 5 : 2, color: "var(--s2)" }], x: { label: "x(kG)", min: 0, max: p }, y: { label: "x((k+1)G)", min: 0, max: p } });
  const ci = 1.96 / Math.sqrt(n - 1);
  const pr = [["k vs x(kG)", H.pearson(K, xs), H.spearman(K, xs)], ["k vs y(kG)", H.pearson(K, ys), H.spearman(K, ys)],
              ["x(kG) vs x((k+1)G)", H.pearson(xs.slice(0, -1), xs.slice(1)), H.spearman(xs.slice(0, -1), xs.slice(1))],
              ["k mod 2 vs y(kG) mod 2", H.pearson(K.map(k => k % 2), ys.map(y => y % 2)), NaN]];
  let symX = 0, symY = 0; for (let k = 1; k < n; k++) { if (xs[k - 1] === xs[n - k - 1]) symX++; if (ys[k - 1] === mod(p - ys[n - k - 1], p)) symY++; }
  const u = H.rng(7); let homo = 0; const T = 2000;
  for (let t = 0; t < T; t++) { const a = 1 + Math.floor(u() * (n - 1)), b = 1 + Math.floor(u() * (n - 1)); const L = scalarMul((a + b) % n || n, G, C), Rr = ecAdd(scalarMul(a, G, C), scalarMul(b, G, C), C); if ((L === null && Rr === null) || (L && Rr && L[0] === Rr[0] && L[1] === Rr[1])) homo++; }
  H.table("#corrTable", ["pair", "Pearson r", "Spearman ρ", "|r| inside ±1.96/√N?"], pr.map(r => [r[0], H.fmt(r[1], 5), H.fmt(r[2], 5), Math.abs(r[1]) < ci ? '<span class="pass">yes</span>' : '<span class="fail">no</span>']).concat([
    ["symmetry x((n−k)G) = x(kG)", `${symX}/${n - 1}`, "", symX === n - 1 ? '<span class="fail">exact structure</span>' : ""],
    ["symmetry y((n−k)G) = p − y(kG)", `${symY}/${n - 1}`, "", symY === n - 1 ? '<span class="fail">exact structure</span>' : ""],
    ["homomorphism (a+b)G = aG + bG", `${homo}/${T}`, "", homo === T ? '<span class="fail">exact structure</span>' : ""]]), { leftCols: [0] });
  H.$("#txt53").innerHTML = `Linear and rank correlations between input and output are inside the ±${H.fmt(ci, 4)} band expected for unrelated data, and the serial scatter plot shows no pattern. ` +
    `Note the Pearson coefficient between \\(k\\) and \\(x(kG)\\): it is zero <em>to machine precision</em>, far below the \\(\\approx 1/\\sqrt{N}\\) fluctuation a random function would show. The cause is the exact symmetry \\((n-k)G = -kG\\), which gives \\(x_{n-k} = x_k\\). Then \\(x\\) is symmetric about \\(k = n/2\\) while \\(k - n/2\\) is antisymmetric, so the covariance cancels term by term. ` +
    `The last three rows hold with probability 1. They are the group structure that a hash function must not have and that elliptic-curve cryptography relies on. Correlation coefficients only see linear or monotone dependence, so they cannot detect this structure. "No correlation" ≠ "independence".`;

  // ---- 5.4 avalanche vs SHA-256
  const nb = Math.floor(Math.log2(n - 1)) + 1, outBits = 2 * m, S = Math.min(1500, 40 * (n - 1));
  const u2 = H.rng(11), hamEC = [], hamSH = [], posEC = new Array(nb).fill(0), posCnt = new Array(nb).fill(0);
  const sac = Array.from({ length: nb }, () => new Array(outBits).fill(0));
  const enc = P => { const b = []; for (let j = m - 1; j >= 0; j--) b.push((P[0] >> j) & 1); for (let j = m - 1; j >= 0; j--) b.push((P[1] >> j) & 1); return b; };
  const shaBits = async k => { const buf = new Uint8Array(4); new DataView(buf.buffer).setUint32(0, k); const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buf)); const b = []; for (let i = 0; i < outBits; i++) b.push((h[i >> 3] >> (7 - (i & 7))) & 1); return b; };
  const shaOK = !!(window.crypto && crypto.subtle);
  const posSH = new Array(nb).fill(0);
  for (let s = 0; s < S; s++) {
    const k = 1 + Math.floor(u2() * (n - 1)), e0 = enc(scalarMul(k, G, C)), h0 = shaOK ? await shaBits(k) : null;
    for (let i = 0; i < nb; i++) {
      const k2 = k ^ (1 << i); if (k2 < 1 || k2 >= n) continue;
      const e1 = enc(scalarMul(k2, G, C)); let d = 0;
      for (let j = 0; j < outBits; j++) if (e0[j] !== e1[j]) { d++; sac[i][j]++; }
      hamEC.push(d); posEC[i] += d / outBits; posCnt[i]++;
      if (shaOK) { const h1 = await shaBits(k2); let dh = 0; for (let j = 0; j < outBits; j++) if (h0[j] !== h1[j]) dh++; hamSH.push(dh); posSH[i] += dh / outBits; }
    }
  }
  const binom = d => Math.exp(H.logFact(outBits) - H.logFact(d) - H.logFact(outBits - d) - outBits * Math.LN2);
  const hh = arr => Array.from({ length: outBits + 1 }, (_, d) => [d - 0.5, d + 0.5, arr.filter(v => v === d).length / arr.length]);
  H.chart("#avHam", { title: `Hamming distance of the ${outBits}-bit output after a 1-bit input flip`, height: 260,
    series: [{ name: "EC scalar mult.", type: "hist", data: hh(hamEC), color: "var(--s1)" }, ...(shaOK ? [{ name: "SHA-256 (truncated)", type: "line", data: hh(hamSH).map(d => [(d[0] + d[1]) / 2, d[2]]), color: "var(--s2)" }] : []),
             { name: `Binomial(${outBits}, ½)`, type: "line", data: Array.from({ length: outBits + 1 }, (_, d) => [d, binom(d)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }],
    x: { label: "bits changed", min: -0.5, max: outBits + 0.5 }, y: { label: "relative frequency" } });
  const live = posCnt.map((c, i) => c > 0 ? i : -1).filter(i => i >= 0);   // input bits with at least one valid flip
  const posCats = live.map(i => "k bit " + i);
  H.chart("#avPos", { title: "Mean fraction of output bits flipped, per flipped input bit", height: 260, categories: posCats,
    series: [{ name: "EC scalar mult.", type: "bar", data: live.map(i => posEC[i] / posCnt[i]), color: "var(--s1)" }, ...(shaOK ? [{ name: "SHA-256", type: "bar", data: live.map(i => posSH[i] / posCnt[i]), color: "var(--s2)" }] : [])],
    y: { label: "fraction flipped", min: 0, max: 1 }, hlines: [{ v: 0.5, label: "ideal 0.5" }] });
  const sacM = live.map(i => sac[i].map(v => v / posCnt[i]));
  H.heatmap("#avSac", { title: "Strict avalanche criterion matrix: P(output bit j flips | input bit i flipped), ideal 0.5", matrix: sacM, min: 0, max: 1,
    rowLabels: posCats.map(s => s.replace("k bit ", "")), colLabels: Array.from({ length: outBits }, (_, j) => j < m ? "x" + (m - 1 - j) : "y" + (2 * m - 1 - j)), xLabel: "output bit (x then y, MSB first)", yLabel: "input bit i of k" });
  const meanEC = H.mean(hamEC) / outBits, meanSH = shaOK ? H.mean(hamSH) / outBits : NaN;
  const qTop = eu[m - 1];
  H.$("#txt54").innerHTML = `Mean fraction of output bits flipped: EC ${H.fmt(meanEC, 4)}${shaOK ? `, SHA-256 ${H.fmt(meanSH, 4)}` : ""}, from ${hamEC.length} single-bit flips. ` +
    `EC scalar multiplication shows avalanche-like behaviour because flipping bit \\(i\\) of \\(k\\) adds \\(\\pm 2^iG\\), which lands on an unrelated-looking point. In the SAC matrix the columns \\(x_{${m - 1}}\\) and \\(y_{${m - 1}}\\) are dark at the low end. Their flip probability is bounded by \\(2q(1-q) = ${H.fmt(2 * qTop * (1 - qTop), 3)}\\) with \\(q = P(\\text{top bit}=1)\\), which is again the encoding bias of §5.2. ` +
    `Avalanche is a design criterion for hashes and block ciphers. For a one-way group map it is a side effect, and passing the test says nothing about ECDLP hardness. A map like \\(k \\mapsto k^{-1} \\bmod q\\) also "avalanches", yet it is trivially invertible.`;

  // ---- 5.5 base points
  const cand = (p <= 61 ? C.firstPts : C.firstPts.slice(0, 10));
  const rows = [];
  for (const P of cand) {
    const o = pointOrder(P, C); if (o > 200000 && P !== G) { rows.push([fmtP(P), o, "–", "–", "–", "–"]); continue; }
    const Ob = orbit(P, C), xx = Array.from(Ob.xs), yy = Array.from(Ob.ys), kk = xx.map((_, i) => i + 1);
    const bb = binned(yy), ch = H.chi2test(bb.obs, bb.exp);
    rows.push([fmtP(P) + (P === G ? " ← G" : ""), o, new Set(xx).size, new Set(yy).size, xx.length > 2 ? H.fmt(H.pearson(kk, yy), 4) : "–", Math.min(...bb.exp) >= 5 ? H.p(ch.p) : "n/a (exp. < 5)"]);
  }
  H.table("#bpTable", ["base point", "ord", "distinct x", "distinct y", "r(k, y)", "χ² p-value (y)"], rows, { scroll: rows.length > 12 });
  H.$("#txt55").innerHTML = p === 17 ? `On \\(p=17\\) the group is \\(\\mathbb{Z}_{18}\\), so a base point can have order 2, 3, 6, 9 or 18. Only the six generators of order 18 reach all 17 affine points. \\(G=(1,5)\\) reaches 8 points, so half of the curve can never be a public key for it. \\((3,0)\\) has order 2 and reaches only itself, giving a key space of size 1. The choice of base point decides the size of the key space, which is why standards fix \\(G\\) with <em>prime</em> order \\(n\\) and small cofactor \\(h = \\#E/n\\). For secp256k1 \\(h = 1\\).` :
    (C.Nfac.length === 1 ? `Here \\(\\#E\\) is prime, so every point except \\(\\mathcal{O}\\) is a generator of order \\(\\#E\\). All base points produce the same set of public keys, in a different order. The statistics are therefore identical up to relabelling of \\(k\\), as the table shows. This is the situation of secp256k1 (cofactor 1).` : `\\(\\#E = ${factorString(C.N)}\\) is composite, so base-point orders differ, and so does the size of the reachable key space.`);
  H.$("#statInfo").textContent = `done in ${H.fmt((performance.now() - t0) / 1000, 2)} s`;
  if (window.__mathOK) for (const id of ["txt51", "txt52", "txt53", "txt54", "txt55"]) renderMathInElement(document.getElementById(id), { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
}

// ======================= §7 real secp256k1 with BigInt =======================
const SECP = { p: 2n ** 256n - 2n ** 32n - 977n, a: 0n, n: 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n,
  G: [0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n, 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n] };
const bmod = (a, m) => ((a % m) + m) % m;
function bInv(a, m) { let [r0, r1] = [bmod(a, m), m], [s0, s1] = [1n, 0n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return bmod(s0, m); }
function bAdd(P, Q) {
  if (!P) return Q; if (!Q) return P; const p = SECP.p;
  if (P[0] === Q[0] && bmod(P[1] + Q[1], p) === 0n) return null;
  const l = P[0] === Q[0] ? bmod(3n * P[0] * P[0] * bInv(2n * P[1], p), p) : bmod((Q[1] - P[1]) * bInv(Q[0] - P[0], p), p);
  const x = bmod(l * l - P[0] - Q[0], p); return [x, bmod(l * (P[0] - x) - P[1], p)];
}
function bMul(k, P) { let R = P; for (const bit of k.toString(2).slice(1)) { R = bAdd(R, R); if (bit === "1") R = bAdd(R, P); } return R; }
H.$("#bigBtn").onclick = () => {
  const out = H.$("#bigOut");
  try {
    const k = BigInt("0x" + H.$("#bigK").value.trim().replace(/^0x/i, ""));
    if (k < 1n || k >= SECP.n) throw new Error("k must satisfy 1 ≤ k < n");
    const t0 = performance.now(), Q = bMul(k, SECP.G), dt = performance.now() - t0;
    const hx = Q[0].toString(16).padStart(64, "0"), hy = Q[1].toString(16).padStart(64, "0");
    out.innerHTML = `x = ${hx}<br>y = ${hy}<br>uncompressed (65 B) = 04${hx}${hy}<br>compressed (33 B) = 0${Q[1] % 2n ? 3 : 2}${hx}<br><span class="muted">${k.toString(2).length} bits of k, computed in ${H.fmt(dt, 1)} ms; the Ethereum address is the last 20 bytes of Keccak-256(x‖y), see Homework 1.2.</span>`;
  } catch (e) { out.textContent = "Error: " + e.message; }
};

// ======================= wiring =======================
H.$("#curveSel").onchange = () => { if (setupCurve()) compute(); };
H.$("#customP").onchange = () => { if (setupCurve()) compute(); };
H.$("#gSel").onchange = compute; H.$("#goBtn").onclick = compute; H.$("#kIn").onchange = compute;
H.$("#statBtn").onclick = runStats;
H.showSource("#src", [mod, modInv, ecAdd, scalarMul, makeCurve, pointOrder, orbit]);
H.themeToggle();
setupCurve(); compute(); H.$("#bigBtn").click(); runStats();
