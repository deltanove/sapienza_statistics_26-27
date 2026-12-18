// Unit tests for assets/js/stats.js — run from the repository root with:  node --test
// No dependencies: node:test + node:assert, Node 18 or later.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

vm.runInThisContext(readFileSync(new URL("../assets/js/stats.js", import.meta.url), "utf8"));
const H = globalThis.H;
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} got ${a}, expected ${b} ± ${tol}`);
const rel = (a, b, tol, msg) => close(a, b, Math.abs(b) * tol, msg);

test("seeded PRNG is deterministic and in [0, 1)", () => {
  const a = H.rng(42), b = H.rng(42), c = H.rng(43);
  const xa = [a(), a(), a()], xb = [b(), b(), b()];
  assert.deepEqual(xa, xb);
  assert.notDeepEqual(xa, [c(), c(), c()]);
  const u = H.rng(7);
  for (let i = 0; i < 1e5; i++) { const v = u(); assert.ok(v >= 0 && v < 1); }
});

test("Gaussian and exponential samplers have the right moments", () => {
  const u = H.rng(1), z = Array.from({ length: 200000 }, () => H.randn(u));
  close(H.mean(z), 0, 0.01, "mean");
  close(H.variance(z), 1, 0.02, "variance");
  const e = Array.from({ length: 200000 }, () => H.randexp(u, 2));
  close(H.mean(e), 0.5, 0.01, "exp mean");
});

test("descriptive statistics", () => {
  const x = [2, 4, 4, 4, 5, 5, 7, 9];
  assert.equal(H.sum(x), 40);
  assert.equal(H.mean(x), 5);
  close(H.variance(x), 32 / 7, 1e-12);
  close(H.variance(x, 0), 4, 1e-12);
  close(H.sd(x, 0), 2, 1e-12);
  assert.equal(H.quantile([1, 2, 3, 4], 0.5), 2.5);
  assert.deepEqual(H.rank([10, 20, 20, 30]), [1, 2.5, 2.5, 4]);
  const h = H.hist([0, 0.1, 0.5, 0.9, 1], 2, 0, 1);
  assert.deepEqual(h.counts, [2, 3]);
});

test("Welford variance stays exact where the textbook formula cancels", () => {
  const x = [4, 7, 13, 16].map(v => 1e9 + v);
  close(H.variance(x), 30, 1e-6, "Welford");
  const n = x.length, s = H.sum(x), ss = x.reduce((a, v) => a + v * v, 0);
  const naive = (ss - s * s / n) / (n - 1);
  assert.ok(Math.abs(naive - 30) > 1, "the naive formula should fail on this input");
});

test("correlation", () => {
  const x = [1, 2, 3, 4, 5];
  close(H.pearson(x, x.map(v => 3 * v - 1)), 1, 1e-12);
  close(H.pearson(x, x.map(v => -v)), -1, 1e-12);
  close(H.spearman(x, x.map(v => Math.exp(v))), 1, 1e-12, "monotone ⇒ ρ = 1");
  assert.ok(H.pearson(x, x.map(v => Math.exp(v))) < 1);
});

test("special functions against reference values", () => {
  close(H.lnGamma(10), Math.log(362880), 1e-12);
  close(H.lnGamma(0.5), 0.5 * Math.log(Math.PI), 1e-12);
  close(H.gammaP(1, 2), 1 - Math.exp(-2), 1e-13);
  close(H.gammaP(3, 5) + H.gammaQ(3, 5), 1, 1e-13);
  close(H.erf(1), 0.8427007929497149, 1e-13);
  close(H.erfc(2), 0.004677734981047266, 1e-15);
  assert.equal(H.logFact(0), H.lnGamma(1));
});

test("normal distribution", () => {
  assert.equal(H.normCdf(0), 0.5);
  close(H.normCdf(1.959963984540054), 0.975, 1e-12);
  rel(H.normCdf(-8), 6.22096057427178e-16, 1e-9, "far tail without cancellation");
  close(H.normPdf(0), 1 / Math.sqrt(2 * Math.PI), 1e-15);
});

test("χ² tail and test", () => {
  close(H.chi2sf(3.841458820694124, 1), 0.05, 1e-12);
  close(H.chi2sf(18.307038053275146, 10), 0.05, 1e-12);
  const r = H.chi2test([10, 20, 30], [10, 20, 30]);
  assert.equal(r.stat, 0); assert.equal(r.df, 2); close(r.p, 1, 1e-12);
});

test("Kolmogorov–Smirnov accepts uniform data and rejects shifted data", () => {
  const u = H.rng(5), x = Array.from({ length: 2000 }, () => u());
  const F = t => Math.min(1, Math.max(0, t));
  assert.ok(H.ks(x, F).p > 0.01);
  assert.ok(H.ks(x.map(v => v * 0.9), F).p < 1e-6);
});

test("number formatting", () => {
  assert.equal(H.fmt(-0.5), "−0.5");
  assert.equal(H.fmt(NaN), "–");
  assert.equal(H.fmt(Infinity), "∞");
  assert.match(H.fmt(1234567), /e\+6$/);
  assert.equal(H.p(1e-6), "< 0.0001");
});
