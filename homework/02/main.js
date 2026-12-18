/* Homework 2 — Toy EC-ElGamal, Caesar cipher, statistical cryptanalysis, restricted-key attacks
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ================= secp256k1 with BigInt =================
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
const G = [0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n, 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n];
const md = a => { const r = a % P; return r >= 0n ? r : r + P; };
function powP(b, e) { let r = 1n; b = md(b); while (e > 0n) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; }
function invP(a) { let [r0, r1] = [md(a), P], [s0, s1] = [1n, 0n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return md(s0); }
const INF = [0n, 1n, 0n];
function jDouble([X, Y, Z]) {
  if (Y === 0n || Z === 0n) return INF;
  const A = md(X * X), B = md(Y * Y), C = md(B * B), D = md(2n * (md((X + B) * (X + B)) - A - C)), E = md(3n * A), F = md(E * E), X3 = md(F - 2n * D);
  return [X3, md(E * (D - X3) - 8n * C), md(2n * Y * Z)];
}
function jAddAffine(Pj, [x2, y2]) {           // Jacobian + affine (mixed addition)
  const [X1, Y1, Z1] = Pj; if (Z1 === 0n) return [x2, y2, 1n];
  const Z1Z1 = md(Z1 * Z1), U2 = md(x2 * Z1Z1), S2 = md(y2 * Z1 * Z1Z1), Hh = md(U2 - X1), r = md(2n * (S2 - Y1));
  if (Hh === 0n) return r === 0n ? jDouble(Pj) : INF;
  const HH = md(Hh * Hh), I = md(4n * HH), J = md(Hh * I), V = md(X1 * I), X3 = md(r * r - J - 2n * V);
  return [X3, md(r * (V - X3) - 2n * Y1 * J), md(md((Z1 + Hh) * (Z1 + Hh)) - Z1Z1 - HH)];
}
const toAff = ([X, Y, Z]) => { if (Z === 0n) return null; const zi = invP(Z), z2 = md(zi * zi); return [md(X * z2), md(Y * z2 * zi)]; };
const neg = A => A && [A[0], md(-A[1])];
function mul(k, A) { let R = INF; for (const bit of k.toString(2)) { R = jDouble(R); if (bit === "1") R = jAddAffine(R, A); } return toAff(R); }
const add = (A, B) => A === null ? B : B === null ? A : toAff(jAddAffine([A[0], A[1], 1n], B));
const eq = (A, B) => A && B && A[0] === B[0] && A[1] === B[1];
const hx = (x, w = 64) => x.toString(16).padStart(w, "0");
const short = A => A ? `(${hx(A[0]).slice(0, 12)}…, ${hx(A[1]).slice(0, 12)}…)` : "𝒪";
const randBig = bytes => BigInt("0x" + Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, "0")).join(""));

// ================= Koblitz encoding and EC-ElGamal =================
const QR_EXP = (P - 1n) / 2n, SQRT_EXP = (P + 1n) / 4n;   // p ≡ 3 (mod 4)
function encodeBlock(bytes) {                              // ≤ 29 bytes → point (x < 2^248 < p)
  let m = 0n; for (const b of bytes) m = (m << 8n) | BigInt(b);
  m = (m << 8n) | BigInt(bytes.length);                     // remember the length (leading zero bytes)
  for (let j = 0n; j < 256n; j++) {
    const x = (m << 8n) + j, rhs = md(x * x * x + 7n);
    if (powP(rhs, QR_EXP) === 1n) return [x, powP(rhs, SQRT_EXP)];
  }
  throw new Error("no point found (probability 2^-256)");
}
function decodePoint(M) {
  let m = M[0] >> 8n; const len = Number(m & 255n); m >>= 8n;
  const out = new Uint8Array(len); for (let i = len - 1; i >= 0; i--) { out[i] = Number(m & 255n); m >>= 8n; } return out;
}
function encrypt(text, Q, rFixed) {
  const bytes = new TextEncoder().encode(text), blocks = [];
  for (let i = 0; i < bytes.length; i += 29) {
    const M = encodeBlock(bytes.slice(i, i + 29)), r = rFixed || (randBig(32) % (N - 1n) + 1n);
    blocks.push({ M, r, C1: mul(r, G), C2: add(M, mul(r, Q)) });
  }
  return blocks;
}
function decrypt(d, blocks) {
  const parts = blocks.map(b => decodePoint(add(b.C2, neg(mul(d, b.C1)))));
  return new TextDecoder().decode(new Uint8Array(parts.flatMap(p => Array.from(p))));
}

// ================= §1 UI =================
let KEY = null, CT = null;
function keygen() {
  const b = Math.max(4, Math.min(48, +H.$("#kb").value | 0));
  const d = (randBig(8) % (2n ** BigInt(b))) + 1n, Q = mul(d, G); KEY = { b, d, Q };
  H.$("#keys").innerHTML = `<b>private key d</b><span>${d} <span class="muted">(${d.toString(2).length} bits; hidden from the attacker in §6)</span></span><b>public key Q = dG</b><span>04${hx(Q[0])}${hx(Q[1])}</span>`;
  doEncrypt(); H.$("#atkRes").innerHTML = ""; H.$("#atkDec").textContent = "";
}
function doEncrypt() {
  if (!KEY) return; const t0 = performance.now();
  CT = encrypt(H.$("#msg").value, KEY.Q);
  H.table("#ctab", ["block", "plaintext point M (x)", "ephemeral r", "C₁ = rG", "C₂ = M + rQ"], CT.map((b, i) => [i + 1, hx(b.M[0]).slice(0, 18) + "…", hx(b.r).slice(0, 12) + "…", short(b.C1), short(b.C2)]), { scroll: true });
  H.$("#encInfo").textContent = `${CT.length} block(s), ${H.fmt(performance.now() - t0, 0)} ms`;
  H.$("#decOut").textContent = ""; leakage();
}
H.$("#keygen").onclick = keygen;
H.$("#enc").onclick = doEncrypt;
H.$("#dec").onclick = () => { if (CT) H.$("#decOut").textContent = decrypt(KEY.d, CT); };

// ================= §2 Caesar =================
const caesar = (s, k) => s.replace(/[a-z]/gi, ch => { const base = ch <= "Z" ? 65 : 97; return String.fromCharCode((ch.charCodeAt(0) - base + ((k % 26) + 26)) % 26 + base); });
const AB = "abcdefghijklmnopqrstuvwxyz".split("");
const counts = s => { const c = new Array(26).fill(0); for (const ch of s.toLowerCase()) { const i = ch.charCodeAt(0) - 97; if (i >= 0 && i < 26) c[i]++; } return c; };
function caesarUI() {
  const k = +H.$("#ck").value, m = H.$("#msg").value, c = caesar(m, k); H.$("#ckv").textContent = k;
  H.$("#cOut").textContent = c; H.$("#cDec").textContent = caesar(c, -k);
  const cp = counts(m), cc = counts(c);
  H.chart("#cFreq", { title: `Letter counts: plaintext vs ciphertext (k = ${k}). The ciphertext histogram is the plaintext histogram shifted by k`, height: 230, categories: AB,
    series: [{ name: "plaintext", type: "bar", data: cp, color: "var(--s1)" }, { name: "ciphertext", type: "bar", data: cc, color: "var(--s2)" }], y: { label: "count" } });
  leakage();
}
H.$("#ck").oninput = caesarUI; H.$("#msg").oninput = caesarUI;

// ================= §3 leakage comparison =================
function leakage() {
  if (!CT) return;
  const text = TEST.slice(0, 6000), k = +H.$("#ck").value, cc = counts(caesar(text, k)), L = H.sum(cc);
  H.chart("#leakC", { title: "Caesar ciphertext letters (6,000 chars of Alice)", height: 220, categories: AB, series: [{ name: "ciphertext", type: "bar", data: cc.map(v => v / L), color: "var(--s2)" }], y: { label: "relative frequency" }, table: false });
  const blocks = encrypt(text.slice(0, 1500), KEY.Q), bytes = [];
  for (const b of blocks) for (const A of [b.C1, b.C2]) { const h = hx(A[0]); for (let i = 0; i < 64; i += 2) bytes.push(parseInt(h.slice(i, i + 2), 16)); }
  const bh = new Array(16).fill(0); bytes.forEach(v => bh[v >> 4]++);
  H.chart("#leakE", { title: `EC-ElGamal ciphertext: x-coordinate bytes (${bytes.length} bytes, 16 bins)`, height: 220, categories: bh.map((_, i) => (i * 16).toString(16).padStart(2, "0") + "–"),
    series: [{ name: "bytes", type: "bar", data: bh.map(v => v / bytes.length), color: "var(--s1)" }], y: { label: "relative frequency", min: 0 }, hlines: [{ v: 1 / 16, label: "uniform" }], table: false });
  const chiC = H.chi2test(cc, cc.map(() => L / 26)), chiE = H.chi2test(bh, bh.map(() => bytes.length / 16));
  H.$("#leakT").innerHTML = `χ² against uniformity: Caesar ciphertext letters χ² = ${H.fmt(chiC.stat, 1)} (df 25, p ${H.p(chiC.p)}), strongly non-uniform, carrying the shifted English fingerprint. EC-ElGamal ciphertext bytes: χ² = ${H.fmt(chiE.stat, 1)} (df 15, p ${H.p(chiE.p)}), consistent with uniform. The same plaintext encrypted twice gives a different ElGamal ciphertext but the same Caesar ciphertext.`;
}

// ================= §4 corpus model and attack =================
// TRAIN and TEST (n-gram training and test corpora) are defined in corpus.js
const letters = s => { const a = []; for (const ch of s.toLowerCase()) { const i = ch.charCodeAt(0) - 97; if (i >= 0 && i < 26) a.push(i); } return a; };
function trainModel(text) {
  const L = letters(text), uni = new Float64Array(26).fill(0.5), bi = new Float64Array(676).fill(0.5), tri = new Float64Array(17576).fill(0.5);
  for (let i = 0; i < L.length; i++) { uni[L[i]]++; if (i > 0) bi[L[i - 1] * 26 + L[i]]++; if (i > 1) tri[(L[i - 2] * 26 + L[i - 1]) * 26 + L[i]]++; }
  const f = Array.from(uni, v => v / H.sum(uni)), lu = f.map(Math.log);
  const lb = new Float64Array(676), lt = new Float64Array(17576);
  for (let a = 0; a < 26; a++) { let s = 0; for (let b = 0; b < 26; b++) s += bi[a * 26 + b]; for (let b = 0; b < 26; b++) lb[a * 26 + b] = Math.log(bi[a * 26 + b] / s); }
  for (let ab = 0; ab < 676; ab++) { let s = 0; for (let c = 0; c < 26; c++) s += tri[ab * 26 + c]; for (let c = 0; c < 26; c++) lt[ab * 26 + c] = Math.log(tri[ab * 26 + c] / s); }
  return { n: L.length, f, lu, lb, lt };
}
const MODEL = trainModel(TRAIN);
const METHODS = {
  "most frequent = e": (y, M) => { const c = new Array(26).fill(0); y.forEach(v => c[v]++); const top = c.indexOf(Math.max(...c)); return Array.from({ length: 26 }, (_, k) => (top - 4 - k + 52) % 26 === 0 ? 1 : 0); },
  "χ² (minimise)": (y, M) => Array.from({ length: 26 }, (_, k) => { const c = new Array(26).fill(0); y.forEach(v => c[(v - k + 26) % 26]++); let x = 0; for (let l = 0; l < 26; l++) { const e = y.length * M.f[l]; x += (c[l] - e) ** 2 / e; } return -x; }),
  "unigram log-lik.": (y, M) => Array.from({ length: 26 }, (_, k) => y.reduce((s, v) => s + M.lu[(v - k + 26) % 26], 0)),
  "bigram log-lik.": (y, M) => Array.from({ length: 26 }, (_, k) => { let s = M.lu[(y[0] - k + 26) % 26]; for (let i = 1; i < y.length; i++) s += M.lb[((y[i - 1] - k + 26) % 26) * 26 + (y[i] - k + 26) % 26]; return s; }),
  "trigram log-lik.": (y, M) => Array.from({ length: 26 }, (_, k) => { const x = y.map(v => (v - k + 26) % 26); let s = M.lu[x[0]] + (x.length > 1 ? M.lb[x[0] * 26 + x[1]] : 0); for (let i = 2; i < x.length; i++) s += M.lt[(x[i - 2] * 26 + x[i - 1]) * 26 + x[i]]; return s; }),
};
const argmax = a => a.indexOf(Math.max(...a));
function corpusUI() {
  H.$("#corpusInfo").innerHTML = `Training letters: <b>${MODEL.n.toLocaleString("en")}</b>; test letters: <b>${letters(TEST).length.toLocaleString("en")}</b>. Top 6 letters: ${MODEL.f.map((v, i) => [AB[i], v]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([l, v]) => `${l} ${H.fmt(100 * v, 2)}%`).join(", ")}.`;
  const ft = counts(TEST), Lt = H.sum(ft);
  H.chart("#freqChart", { title: "English letter frequencies: training corpus (Austen) vs held-out text (Carroll)", height: 240, categories: AB,
    series: [{ name: "Persuasion (train)", type: "bar", data: MODEL.f, color: "var(--s1)" }, { name: "Alice (test)", type: "bar", data: ft.map(v => v / Lt), color: "var(--s3)" }], y: { label: "relative frequency" } });
}
function attackUI() {
  const raw = H.$("#atk").value, y = letters(raw); if (y.length < 1) return;
  const scores = {}; for (const [name, fn] of Object.entries(METHODS)) scores[name] = fn(y, MODEL);
  const chi = scores["χ² (minimise)"].map(v => -v), tri = scores["trigram log-lik."];
  H.chart("#atkChart", { title: `χ² of each candidate decryption (${y.length} letters): the true key is the deep minimum`, height: 220, categories: AB.map((_, k) => String(k)),
    series: [{ name: "χ²", type: "bar", data: chi, color: "var(--s1)" }], y: { label: "χ² (lower = more English)" } });
  const order = Array.from({ length: 26 }, (_, k) => k).sort((a, b) => tri[b] - tri[a]);
  H.table("#atkTable", ["rank", "key", "trigram log-lik. per letter", "χ²", "decryption (first 70 chars)"], order.slice(0, 8).map((k, r) => [r + 1, k, H.fmt(tri[k] / y.length, 3), H.fmt(chi[k], 1), `<span style="font-family:var(--mono)">${H.esc(caesar(raw, -k).slice(0, 70))}</span>`]), { leftCols: [4] });
  H.$("#atkInfo").textContent = "Key per method: " + Object.entries(scores).map(([n, s]) => `${n}: ${argmax(s)}`).join(" · ");
}
H.$("#atkBtn").onclick = attackUI;
H.$("#atkShort").onclick = () => { H.$("#atk").value = caesar("the queen said off with", 11); attackUI(); };

// ================= §5 experiment =================
function snippet(u, L) {                    // random passage of the test text containing exactly L letters
  const start = Math.floor(u() * (TEST.length - 6 * L - 10)); let s = "", n = 0;
  for (let i = start; n < L; i++) { s += TEST[i]; if (TEST[i] !== " ") n++; }
  return s;
}
function wilson(k, n) { const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [c - h, c + h]; }
async function experiment() {
  const lens = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 60, 100], T = 400, u = H.rng(2026), res = {};
  for (const m in METHODS) res[m] = [];
  for (const L of lens) {
    H.$("#expInfo").textContent = `L = ${L}…`; await new Promise(r => setTimeout(r, 0));
    const ok = {}; for (const m in METHODS) ok[m] = 0;
    for (let t = 0; t < T; t++) {
      const k = Math.floor(u() * 26), y = letters(caesar(snippet(u, L), k));
      for (const [m, fn] of Object.entries(METHODS)) { const s = fn(y, MODEL), best = Math.max(...s), ties = s.filter(v => v === best).length; if (s[k] === best) ok[m] += 1 / ties; }
    }
    for (const m in METHODS) res[m].push(ok[m]);
  }
  const names = Object.keys(METHODS);
  H.chart("#succ", { title: `Key-recovery success rate vs number of ciphertext letters (${T} trials per point; ties split)`, height: 300,
    series: [...names.map((m, i) => ({ name: m, type: "line", data: lens.map((L, j) => [Math.log2(L), res[m][j] / T]), color: ["var(--s4)", "var(--s2)", "var(--s1)", "var(--s3)", "var(--text-primary)"][i] })),
             { name: "random guess (1/26)", type: "line", data: [[1, 1 / 26], [Math.log2(100), 1 / 26]], color: "var(--axis)", dash: "3 4", width: 1.5 }],
    x: { label: "ciphertext length L (letters, log scale)", ticks: lens.filter(L => [2, 3, 4, 6, 10, 15, 25, 40, 60, 100].includes(L)).map(Math.log2), fmt: v => Math.round(2 ** v) }, y: { label: "success rate", min: 0, max: 1 } });
  H.table("#succTab", ["L", ...names], lens.map((L, j) => [L, ...names.map(m => { const w = wilson(res[m][j], T); return `${H.fmt(100 * res[m][j] / T, 1)}% <span class="muted">[${H.fmt(100 * w[0], 0)}–${H.fmt(100 * w[1], 0)}]</span>`; })]), { scroll: true });
  const need = m => { const j = res[m].findIndex(v => v / T >= 0.95); return j < 0 ? ">100" : lens[j]; };
  H.$("#succT").innerHTML = `<b>Findings.</b> Letters needed for ≥ 95% success: ${names.map(m => `${m} ${need(m)}`).join("; ")}. ` +
    `<b>Effectiveness.</b> Likelihood scoring dominates χ² at short lengths. χ² divides by expected counts \\(L f_\\ell\\) that are far below 5 for rare letters, so a single <em>z</em> or <em>q</em> produces a huge term. This is the textbook validity condition of the χ² test failing. The log-likelihood is the optimal statistic (Neyman–Pearson) under the unigram model and degrades gracefully. Higher-order n-grams win further because they use dependence between letters, which a frequency histogram ignores. The trigram model needs only a handful of letters, the same order of magnitude as the unicity distance of the Caesar cipher (key entropy / redundancy ≈ 4.7 / 3.2 ≈ 1.5 letters in theory). ` +
    `<b>Limitations.</b> (i) For very short texts several keys can give genuine English (the ciphertext <code>JOLLY</code> decrypts to <code>CHEER</code> with \\(k=7\\) and to itself with \\(k=0\\)), so the problem is ambiguous, not just hard. (ii) The model must match the language: an Italian plaintext scored with an English model peaks at a wrong key more often, and atypical texts (lists of names, lipograms, numbers, technical jargon) break the frequency assumption. (iii) The attack needs a fingerprint. It works because Caesar is deterministic and letter-wise, and it would fail on a randomised cipher, which is exactly the ECC case.`;
  H.$("#expInfo").textContent = "done";
  if (window.__mathOK) renderMathInElement(H.$("#succT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
}
H.$("#expBtn").onclick = experiment;

// ================= §6 attacks on the restricted key =================
let RATE = { bf: null, bsgs: null };
async function bruteForce() {
  if (!KEY) return; const Q = KEY.Q, lim = 2n ** BigInt(KEY.b), out = H.$("#atkRes"), prog = H.$("#prog");
  if (KEY.b > 24) { out.innerHTML = `<b>skipped</b><span>b = ${KEY.b}: expected 2^${KEY.b - 1} steps. Use baby-step giant-step.</span>`; return; }
  let R = [G[0], G[1], 1n], j = 1n; const t0 = performance.now();
  while (j <= lim) {
    for (let s = 0; s < 65536 && j <= lim; s++, j++) {
      const z2 = md(R[2] * R[2]);
      if (R[0] === md(Q[0] * z2) && R[1] === md(Q[1] * z2 * R[2])) {
        const dt = (performance.now() - t0) / 1000; RATE.bf = Number(j) / dt;
        out.innerHTML = `<b>method</b><span>exhaustive search</span><b>recovered d</b><span>${j} ${j === KEY.d ? '<span class="pass">= true d</span>' : '<span class="fail">≠ true d</span>'}</span><b>steps</b><span>${j.toLocaleString("en")} of ${lim.toLocaleString("en")} (expected ${(lim / 2n).toLocaleString("en")})</span><b>time</b><span>${H.fmt(dt, 3)} s · ${H.fmt(RATE.bf / 1e6, 2)} M keys/s</span>`;
        H.$("#atkDec").textContent = decrypt(j, CT); prog.value = 1; scaleChart(); return;
      }
      R = jAddAffine(R, G);
    }
    prog.value = Number(j) / Number(lim); await new Promise(r => setTimeout(r, 0));
  }
  out.innerHTML = "<b>result</b><span>not found in range</span>";
}
function batchX(pts) {                       // Montgomery's trick: one inversion for the whole batch
  const n = pts.length, pre = new Array(n); let acc = 1n;
  const Z = i => pts[i][2] === 0n ? 1n : pts[i][2];          // the point at infinity must not zero the product
  for (let i = 0; i < n; i++) { pre[i] = acc; acc = md(acc * Z(i)); }
  let inv = invP(acc); const xs = new Array(n);
  for (let i = n - 1; i >= 0; i--) { const zi = md(inv * pre[i]); inv = md(inv * Z(i)); xs[i] = pts[i][2] === 0n ? -1n : md(pts[i][0] * zi * zi); }
  return xs;
}
const key52 = x => Number(x & 0xFFFFFFFFFFFFFn);
async function bsgs(target, bits, progress) {
  const m = BigInt(Math.ceil(Math.sqrt(2 ** bits))), table = new Map(), t0 = performance.now(), CH = 2048;
  let R = [G[0], G[1], 1n], j = 1n, ops = 0;
  while (j <= m) {                            // baby steps: x(jG) -> j
    const chunk = []; for (let s = 0; s < CH && j <= m; s++, j++) { chunk.push(R); R = jAddAffine(R, G); }
    const xs = batchX(chunk); xs.forEach((x, i) => table.set(key52(x), j - BigInt(chunk.length) + BigInt(i))); ops += chunk.length;
    if (progress) { progress(Number(j) / Number(m) / 2); await new Promise(r => setTimeout(r, 0)); }
  }
  const mG = mul(m, G), negMG = neg(mG);
  let Gm = [target[0], target[1], 1n];
  for (let i = 0n; i <= m;) {                 // giant steps: Q - i·mG
    const chunk = [], idx = []; for (let s = 0; s < CH && i <= m; s++, i++) { chunk.push(Gm); idx.push(i); Gm = jAddAffine(Gm, negMG); }
    const xs = batchX(chunk); ops += chunk.length;
    for (let c = 0; c < xs.length; c++) {
      const jj = table.get(key52(xs[c]));
      if (jj !== undefined) for (const cand of [idx[c] * m + jj, idx[c] * m - jj]) if (cand > 0n && eq(mul(cand, G), target)) return { d: cand, ops, dt: (performance.now() - t0) / 1000, m, mem: table.size };
    }
    if (progress) { progress(0.5 + Number(i) / Number(m) / 2); await new Promise(r => setTimeout(r, 0)); }
  }
  return { d: null, ops, dt: (performance.now() - t0) / 1000, m, mem: table.size };
}
H.$("#bfBtn").onclick = bruteForce;
H.$("#bsgsBtn").onclick = async () => {
  if (!KEY) return; const prog = H.$("#prog");
  const r = await bsgs(KEY.Q, KEY.b, v => prog.value = v); prog.value = 1; RATE.bsgs = r.ops / r.dt;
  H.$("#atkRes").innerHTML = `<b>method</b><span>baby-step giant-step, m = ${r.m.toLocaleString("en")}</span><b>recovered d</b><span>${r.d} ${r.d === KEY.d ? '<span class="pass">= true d</span>' : '<span class="fail">≠ true d</span>'}</span><b>group operations</b><span>${r.ops.toLocaleString("en")} (vs ≈ ${(2 ** (KEY.b - 1)).toLocaleString("en")} for brute force)</span><b>table size</b><span>${r.mem.toLocaleString("en")} entries</span><b>time</b><span>${H.fmt(r.dt, 3)} s</span>`;
  if (r.d) H.$("#atkDec").textContent = decrypt(r.d, CT); scaleChart();
};

// ================= §7 scaling =================
function scaleChart() {
  const bf = RATE.bf || 2e6, bg = RATE.bsgs || 1e6, bits = Array.from({ length: 65 }, (_, i) => i * 4);
  const lg = x => Math.log10(x);
  H.chart("#scale", { title: "Expected attack time vs private-key size, at the speed measured in this browser", height: 320,
    series: [{ name: "exhaustive search, 2^(b−1) steps", type: "line", data: bits.map(b => [b, lg(2 ** (b - 1) / bf)]), color: "var(--s2)" },
             { name: "BSGS / Pollard, ≈ 2·2^(b/2) steps", type: "line", data: bits.map(b => [b, lg(2 * 2 ** (b / 2) / bg)]), color: "var(--s1)" }],
    x: { label: "key bits b", min: 0, max: 256 }, y: { label: "log₁₀(seconds)", min: -6, max: 80 },
    hlines: [{ v: 0, label: "1 second" }, { v: lg(86400 * 365.25), label: "1 year" }, { v: lg(4.35e17), label: "age of the universe" }],
    vlines: [{ v: KEY ? KEY.b : 20, label: "toy key" }, { v: 256, label: "secp256k1" }] });
  const tFull = 2 * 2 ** 128 / bg / (86400 * 365.25);
  H.$("#scaleT").innerHTML = `Measured here: exhaustive search ${RATE.bf ? H.fmt(bf / 1e6, 2) + " M keys/s" : "≈ " + H.fmt(bf / 1e6, 1) + " M keys/s (assumed until you run it)"}; BSGS ${RATE.bsgs ? H.fmt(bg / 1e6, 2) + " M group operations/s" : "≈ 1 M group operations/s (assumed until you run it)"}. A toy key of ${KEY ? KEY.b : 20} bits falls in well under a second. For a full-size key, even the square-root algorithms need about \\(2^{129}\\) operations: ${H.fmt(tFull, 2)} years at this speed, and still about \\(10^{19}\\) years for a hypothetical machine doing \\(10^{12}\\) operations per second. BSGS would also need about \\(2^{128}\\) table entries, more memory than exists. Pollard's rho removes the memory cost but not the time. Shrinking the key from 256 to \\(b\\) bits is not a small weakening: the work drops by a factor of \\(2^{(256-b)/2}\\).`;
  if (window.__mathOK) renderMathInElement(H.$("#scaleT"), { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
}

// ================= §8 demos =================
H.$("#reuseBtn").onclick = () => {
  if (!KEY) return; const r = randBig(32) % (N - 1n) + 1n;
  const m1 = "Pay 100 EUR to acct 1234", m2 = "Launch code: 7-ALPHA-ZULU";
  const c1 = encrypt(m1, KEY.Q, r)[0], c2 = encrypt(m2, KEY.Q, r)[0];
  const diff = add(c2.C2, neg(c1.C2));                       // = M2 - M1
  const M2 = add(diff, encodeBlock(new TextEncoder().encode(m1)));   // attacker knows m1
  H.$("#demoOut").innerHTML = `<p>Two messages encrypted with the <b>same</b> \\(r\\): the attacker sees that \\(C_1 = C_1'\\) (${c1.C1[0] === c2.C1[0] ? "<b>equal</b>" : "different"}), so \\(rQ\\) is shared. Knowing the first plaintext "<code>${m1}</code>", they compute \\(M' = (C_2' - C_2) + M\\):</p><div class="out">${new TextDecoder().decode(decodePoint(M2))}</div><p>No private key was used, and the attack works identically for a full 256-bit \\(d\\). This is a design or usage flaw, independent of the key space. The 2010 PlayStation 3 ECDSA break was the signature analogue (constant nonce).</p>`;
  if (window.__mathOK) renderMathInElement(H.$("#demoOut"), { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
};
H.$("#smallRBtn").onclick = async () => {
  if (!KEY) return; const out = H.$("#demoOut"); out.textContent = "running BSGS on C₁…";
  const rSmall = randBig(4) % (2n ** 20n) + 1n, ct = encrypt("Meeting moved to Friday 9pm", KEY.Q, rSmall)[0];
  const res = await bsgs(ct.C1, 20);
  const M = add(ct.C2, neg(mul(res.d, KEY.Q)));
  out.innerHTML = `<p>The sender's RNG produced \\(r &lt; 2^{20}\\). BSGS on \\(C_1 = rG\\) found \\(r = ${res.d}\\) (${res.d === rSmall ? "correct" : "wrong"}) in ${H.fmt(res.dt, 3)} s. Then \\(M = C_2 - rQ\\) uses only the <em>public</em> key:</p><div class="out">${new TextDecoder().decode(decodePoint(M))}</div><p>Restricting <em>any</em> secret scalar (\\(d\\) or \\(r\\)) to a small range is equally fatal.</p>`;
  if (window.__mathOK) renderMathInElement(out, { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
};

// ================= start =================
H.themeToggle();
corpusUI(); keygen(); caesarUI();
H.$("#atk").value = caesar("It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness", 17);
attackUI(); scaleChart(); experiment().then(bruteForce).then(() => H.$("#bsgsBtn").click());
