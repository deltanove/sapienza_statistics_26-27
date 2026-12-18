/* Homework 6 — Contingency tables, χ² test, association vs causation
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
// ---------- built-in data: R datasets::Titanic, counts by Class × Sex × Age × Survived ----------
const TITANIC_COUNTS = [ // [Class, Sex, Age, Survived, count]
  ["1st","Male","Child","No",0],["2nd","Male","Child","No",0],["3rd","Male","Child","No",35],["Crew","Male","Child","No",0],
  ["1st","Female","Child","No",0],["2nd","Female","Child","No",0],["3rd","Female","Child","No",17],["Crew","Female","Child","No",0],
  ["1st","Male","Adult","No",118],["2nd","Male","Adult","No",154],["3rd","Male","Adult","No",387],["Crew","Male","Adult","No",670],
  ["1st","Female","Adult","No",4],["2nd","Female","Adult","No",13],["3rd","Female","Adult","No",89],["Crew","Female","Adult","No",3],
  ["1st","Male","Child","Yes",5],["2nd","Male","Child","Yes",11],["3rd","Male","Child","Yes",13],["Crew","Male","Child","Yes",0],
  ["1st","Female","Child","Yes",1],["2nd","Female","Child","Yes",13],["3rd","Female","Child","Yes",14],["Crew","Female","Child","Yes",0],
  ["1st","Male","Adult","Yes",57],["2nd","Male","Adult","Yes",14],["3rd","Male","Adult","Yes",75],["Crew","Male","Adult","Yes",192],
  ["1st","Female","Adult","Yes",140],["2nd","Female","Adult","Yes",80],["3rd","Female","Adult","Yes",76],["Crew","Female","Adult","Yes",20]];
const titanicRecords = () => { const R = []; for (const [c, s, a, v, k] of TITANIC_COUNTS) for (let i = 0; i < k; i++) R.push({ Class: c, Sex: s, Age: a, Survived: v }); return R; };
let DATA = { records: titanicRecords(), cols: ["Class", "Sex", "Age", "Survived"], name: "Titanic" };

// ---------- core: contingency table from raw records ----------
function contingency(records, X, Y) {
  const rows = [...new Set(records.map(r => r[X]))].sort(), cols = [...new Set(records.map(r => r[Y]))].sort();
  const ri = new Map(rows.map((v, i) => [v, i])), ci = new Map(cols.map((v, j) => [v, j]));
  const O = rows.map(() => new Array(cols.length).fill(0));
  for (const r of records) O[ri.get(r[X])][ci.get(r[Y])]++;          // one pass over the records
  const rs = O.map(row => H.sum(row)), cs = cols.map((_, j) => H.sum(O.map(row => row[j]))), n = H.sum(rs);
  return { rows, cols, O, rs, cs, n };
}
function chiSquare(T) {
  const E = T.O.map((row, i) => row.map((_, j) => T.rs[i] * T.cs[j] / T.n));
  let x2 = 0, g2 = 0; T.O.forEach((row, i) => row.forEach((o, j) => { x2 += (o - E[i][j]) ** 2 / E[i][j]; if (o > 0) g2 += 2 * o * Math.log(o / E[i][j]); }));
  const df = (T.rows.length - 1) * (T.cols.length - 1), V = Math.sqrt(x2 / (T.n * Math.min(T.rows.length - 1, T.cols.length - 1)));
  return { E, x2, g2, df, p: H.chi2sf(x2, df), pg: H.chi2sf(g2, df), V, minE: Math.min(...E.flat()), small: E.flat().filter(e => e < 5).length };
}
function permutationTest(records, X, Y, B, u) {
  const xs = records.map(r => r[X]), ys = records.map(r => r[Y]), obs = chiSquare(contingency(records, X, Y)).x2, stats = [];
  const recs = xs.map((x, i) => ({ [X]: x, [Y]: ys[i] }));
  for (let b = 0; b < B; b++) {
    for (let i = ys.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [ys[i], ys[j]] = [ys[j], ys[i]]; }   // Fisher–Yates
    recs.forEach((r, i) => r[Y] = ys[i]); stats.push(chiSquare(contingency(recs, X, Y)).x2);
  }
  return { obs, stats, p: (1 + stats.filter(s => s >= obs).length) / (B + 1) };
}

// ---------- UI ----------
const pct = v => H.fmt(100 * v, 1) + "%";
function fillSelectors() {
  const opts = DATA.cols.map(c => `<option>${c}</option>`).join("");
  H.$("#vx").innerHTML = opts; H.$("#vy").innerHTML = opts; H.$("#vz").innerHTML = `<option value="">(none)</option>` + opts;
  if (DATA.name === "Titanic") { H.$("#vx").value = "Class"; H.$("#vy").value = "Survived"; H.$("#vz").value = "Sex"; }
  else { H.$("#vx").value = DATA.cols[0]; H.$("#vy").value = DATA.cols[Math.min(1, DATA.cols.length - 1)]; }
  H.$("#dsInfo").textContent = `${DATA.name}: ${DATA.records.length.toLocaleString("en")} records, categorical columns: ${DATA.cols.join(", ")}`;
}
function render() {
  const X = H.$("#vx").value, Y = H.$("#vy").value, Z = H.$("#vz").value;
  if (X === Y) { H.$("#tObs").innerHTML = '<p class="fail">Choose two different variables.</p>'; return; }
  const T = contingency(DATA.records, X, Y), C = chiSquare(T);
  H.table("#tObs", [`${X} \\ ${Y}`, ...T.cols, "row total"], T.rows.map((r, i) => [r, ...T.O[i], T.rs[i]]).concat([["column total", ...T.cs, T.n]]), { leftCols: [0] });
  H.table("#tJoint", [X, ...T.cols, "P(X)"], T.rows.map((r, i) => [r, ...T.O[i].map(o => H.fmt(o / T.n, 4)), H.fmt(T.rs[i] / T.n, 4)]).concat([["P(Y)", ...T.cs.map(c => H.fmt(c / T.n, 4)), "1"]]), { leftCols: [0] });
  H.table("#tCond", [X, ...T.cols.map(c => `P(${c} | X)`)], T.rows.map((r, i) => [r, ...T.O[i].map(o => pct(o / T.rs[i]))]).concat([["marginal P(Y)", ...T.cs.map(c => pct(c / T.n))]]), { leftCols: [0] });
  H.chart("#cChart", { title: `Conditional distribution of ${Y} given ${X} (row profiles). Under independence all bars of a colour would have equal height`, height: 240, categories: T.rows,
    series: T.cols.slice(0, 4).map((c, j) => ({ name: `P(${Y} = ${c} | ${X})`, type: "bar", data: T.O.map((row, i) => row[j] / T.rs[i]), color: H.color(j) })), y: { label: "conditional proportion", min: 0, max: 1 } });
  H.$("#t3").innerHTML = `Under independence every row profile would equal the marginal row \\(P(Y)\\). ` + (T.cols.length > 4 ? "(Only the first four Y categories are plotted.) " : "") + `Large differences between rows are the descriptive sign of association that §4 tests formally.`;
  H.table("#tExp", [`${X} \\ ${Y}`, ...T.cols], T.rows.map((r, i) => [r, ...C.E[i].map(e => e < 5 ? `<span class="fail">${H.fmt(e, 2)}</span>` : H.fmt(e, 2))]), { leftCols: [0] });
  // adjusted (standardised) residuals: approximately N(0,1) under H0, so |r| > 2 flags the cells that drive the association
  const resid = T.O.map((row, i) => row.map((o, j) => (o - C.E[i][j]) / Math.sqrt(C.E[i][j] * (1 - T.rs[i] / T.n) * (1 - T.cs[j] / T.n)))), mx = Math.max(2, ...resid.flat().map(Math.abs));
  H.heatmap("#resid", { title: "Adjusted residuals (≈ N(0,1) under H₀; |r| > 2 is notable): red = more than expected, blue = fewer", matrix: resid, min: -mx, max: mx, diverging: true, rowLabels: T.rows, colLabels: T.cols, xLabel: Y, yLabel: X, showValues: true, fmt: v => H.fmt(v, 1) });
  H.$("#stats").innerHTML = `<div class="stat"><div class="k">Pearson χ²</div><div class="v">${H.fmt(C.x2, 2)}</div><div class="s">df = (${T.rows.length}−1)(${T.cols.length}−1) = ${C.df}</div></div>
    <div class="stat" style="margin-top:.5rem"><div class="k">p-value P(χ²_${C.df} ≥ observed)</div><div class="v">${H.p(C.p)}</div><div class="s">likelihood-ratio G² = ${H.fmt(C.g2, 2)}, p ${H.p(C.pg)}</div></div>
    <div class="stat" style="margin-top:.5rem"><div class="k">Cramér's V</div><div class="v">${H.fmt(C.V, 3)}</div><div class="s">0 = independent … 1 = perfectly associated</div></div>
    ${T.rows.length === 2 && T.cols.length === 2 ? (() => { const [[a, b], [c, d]] = T.O, or = (a * d) / (b * c), se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d), yat = T.O.flat().reduce((s, o, k) => s + (Math.max(0, Math.abs(o - C.E.flat()[k]) - 0.5)) ** 2 / C.E.flat()[k], 0);
      return `<div class="stat" style="margin-top:.5rem"><div class="k">2×2: odds ratio (${T.rows[0]} vs ${T.rows[1]}, odds of ${T.cols[0]})</div><div class="v">${H.fmt(or, 3)}</div><div class="s">95% CI [${H.fmt(Math.exp(Math.log(or) - 1.96 * se), 3)}, ${H.fmt(Math.exp(Math.log(or) + 1.96 * se), 3)}] (Woolf); Yates-corrected χ² = ${H.fmt(yat, 2)}, p ${H.p(H.chi2sf(yat, 1))}</div></div>`; })() : ""}
    <div class="stat" style="margin-top:.5rem"><div class="k">validity</div><div class="v" style="font-size:.95rem">${C.small ? `${C.small} cell(s) with E < 5 (min ${H.fmt(C.minE, 2)})` : "all E ≥ 5"}</div><div class="s">${C.small ? "rely on the permutation test in §5" : "asymptotic χ² approximation adequate"}</div></div>`;
  // permutation
  const perm = permutationTest(DATA.records.length > 30000 ? DATA.records.slice(0, 30000) : DATA.records, X, Y, DATA.records.length > 30000 ? 300 : 2000, H.rng(6));
  const hi = Math.max(H.quantile(perm.stats.slice().sort((a, b) => a - b), 0.999) * 1.1, C.df * 3), hh = H.hist(perm.stats, 40, 0, hi);
  H.chart("#perm", { title: `Null distribution of χ² from label permutations vs the χ²_${C.df} density`, height: 260, series: [{ name: "permutation χ²", type: "hist", data: hh.bins.map(b => [b[0], b[1], b[2] / perm.stats.length / hh.w]), color: "var(--s1)" },
    { name: `χ²_${C.df} density`, type: "line", data: Array.from({ length: 200 }, (_, t) => { const x = (t + 0.5) * hi / 200; return [x, Math.exp((C.df / 2 - 1) * Math.log(x) - x / 2 - (C.df / 2) * Math.LN2 - H.lnGamma(C.df / 2))]; }), color: "var(--text-primary)", dash: "5 4", width: 1.5 }],
    x: { label: "χ² under H₀" }, y: { label: "density" }, vlines: perm.obs <= hi ? [{ v: perm.obs, label: "observed" }] : [] });
  H.$("#t5").innerHTML = `Observed χ² = ${H.fmt(perm.obs, 2)} ${perm.obs > hi ? `lies far to the right of the plotted range (maximum over ${perm.stats.length} shuffles: ${H.fmt(Math.max(...perm.stats), 2)})` : ""}; permutation p-value = ${H.fmt(perm.p, 4)}${perm.p <= 1 / (perm.stats.length + 1) + 1e-12 ? " (the minimum attainable, i.e. no shuffle reached it)" : ""}. The histogram of shuffled statistics matches the χ²<sub>${C.df}</sub> density, which confirms that the asymptotic approximation is adequate for these margins. Cramér's V = ${H.fmt(C.V, 3)} measures the <em>strength</em> of the association on a 0–1 scale, independently of \\(n\\). The p-value only says whether it is distinguishable from zero.`;
  // stratified analysis
  if (Z && Z !== X && Z !== Y) {
    const levels = [...new Set(DATA.records.map(r => r[Z]))].sort(), yRef = T.cols[T.cols.length - 1];
    const prop = recs => { const t = contingency(recs, X, Y), j = t.cols.indexOf(yRef); return T.rows.map(r => { const i = t.rows.indexOf(r); return i < 0 || j < 0 ? NaN : t.O[i][j] / t.rs[i]; }); };
    const overall = prop(DATA.records), strata = levels.map(l => ({ l, p: prop(DATA.records.filter(r => r[Z] === l)), n: DATA.records.filter(r => r[Z] === l).length }));
    const rowsT = T.rows.map((r, i) => [r, pct(overall[i]), ...strata.map(s => isNaN(s.p[i]) ? "–" : pct(s.p[i])), ...levels.map(l => { const k = DATA.records.filter(rr => rr[X] === r && rr[Z] === l).length; return pct(k / T.rs[i]); })]);
    H.table("#strat", [X, `P(${Y}=${yRef}) overall`, ...levels.map(l => `… within ${Z} = ${l}`), ...levels.map(l => `share of ${X} with ${Z} = ${l}`)], rowsT, { leftCols: [0] });
    let story = "";
    if (DATA.name === "Titanic" && X === "Class" && Y === "Survived" && Z === "Sex") {
      const c = T.rows.indexOf("Crew"), t3 = T.rows.indexOf("3rd");
      story = `<b>Simpson's paradox in the data.</b> Overall, 3rd-class passengers survived slightly more often than crew (${pct(overall[t3])} vs ${pct(overall[c])}). Within <em>each</em> sex the order reverses: male crew ${pct(strata[1].p[c])} vs male 3rd class ${pct(strata[1].p[t3])}, female crew ${pct(strata[0].p[c])} vs female 3rd class ${pct(strata[0].p[t3])}. The reason is the last columns: the crew was 97% male, and "women and children first" made sex the dominant driver of survival. Sex confounds the class–survival association, so a marginal table alone would support the wrong conclusion. Even the stratified table is associational. Class did not "cause" survival as such; deck location, access to lifeboats and the order of evacuation are the mechanisms, and they are not in the data.`;
    } else story = `Compare the overall column with the within-stratum columns. If the X–Y pattern changes in size or direction after conditioning on ${Z}, then ${Z} is (part of) a confounder or an effect modifier. If the strata look like the overall table, ${Z} does not explain the association, though unmeasured variables still might.`;
    H.$("#t6").innerHTML = story;
  } else { H.$("#strat").innerHTML = ""; H.$("#t6").innerHTML = "Choose a stratification variable in §2 to see how a third variable changes the X–Y association."; }
  if (window.__mathOK) for (const id of ["#t3", "#t5"]) renderMathInElement(H.$(id), { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
}
// CSV loading (local only): categorical columns = columns with 2..50 distinct values or non-numeric values; top-12 categories kept
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length), split = l => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); };
  const clean = v => v.replace(/[<>&"'`]/g, "");   // the CSV is untrusted: markup characters are dropped before any value reaches the page
  const head = split(lines[0]).map(clean), rows = lines.slice(1).map(l => split(l).map(clean)).filter(r => r.length === head.length);
  const cats = head.filter((h, k) => { const vals = new Set(rows.slice(0, 5000).map(r => r[k])); const numeric = rows.slice(0, 500).every(r => r[k] === "" || !isNaN(+r[k])); return vals.size >= 2 && (vals.size <= 50 || !numeric) && vals.size < rows.length * 0.5; });
  const top = {}; for (const h of cats) { const k = head.indexOf(h), cnt = new Map(); rows.forEach(r => cnt.set(r[k], (cnt.get(r[k]) || 0) + 1)); top[h] = new Set([...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(e => e[0])); }
  const records = rows.map(r => { const o = {}; for (const h of cats) { const v = r[head.indexOf(h)] || "(blank)"; o[h] = top[h].has(v) ? v : "other"; } return o; });
  return { records, cols: cats };
}
H.$("#ds").onchange = () => { const csv = H.$("#ds").value === "csv"; H.$("#fileWrap").style.display = csv ? "" : "none"; if (!csv) { DATA = { records: titanicRecords(), cols: ["Class", "Sex", "Age", "Survived"], name: "Titanic" }; fillSelectors(); render(); } };
H.$("#file").onchange = async e => { const f = e.target.files[0]; if (!f) return; const p = parseCSV(await f.text()); if (p.cols.length < 2) { H.$("#dsInfo").textContent = "Need at least two categorical columns."; return; } DATA = { records: p.records, cols: p.cols, name: f.name }; fillSelectors(); render(); };
for (const id of ["#vx", "#vy", "#vz"]) H.$(id).onchange = render;
H.showSource("#src", [contingency, chiSquare, permutationTest]);
H.themeToggle(); fillSelectors(); render();
