/* =====================================================================
   assets/js/charts.js — dependency-free interactive SVG charts
   Statistics for Cybersecurity · Homework 1–10 · A.Y. 2026/27

   H.chart(target, opts)    line / step / area / dot / hist / bar charts
   H.heatmap(target, opts)  matrices with a colour bar
   H.seq(t), H.div(t)       sequential and diverging colour ramps
   H.color(i), H.css(name)  series colours and CSS custom properties

   Every chart: hover, touch or keyboard (focus + ← →) tooltips, a crosshair,
   a collapsible data table, and a redraw when its container changes width.
   Colours are CSS variables, so charts follow the light/dark theme.
   Requires stats.js (H.fmt) and ui.js (H.$, H.el).
   ===================================================================== */
(function (H) {
  "use strict";
  H.css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  H.color = i => `var(--s${(i % 4) + 1})`;

  // ---------- tooltip ----------
  let tip;
  function showTip(html, ev) {
    if (!tip) { tip = H.el("div", { id: "viz-tip" }); document.body.appendChild(tip); }
    tip.innerHTML = html; tip.style.display = "block";
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
    if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { if (tip) tip.style.display = "none"; }
  H.hideTip = hideTip;
  addEventListener("scroll", hideTip, { passive: true });
  document.addEventListener("pointerdown", ev => { if (ev.pointerType !== "mouse" && !(ev.target.closest && ev.target.closest(".chart-svg"))) hideTip(); }, { passive: true });

  // ---------- scales ----------
  function niceStep(span, n) {
    const raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  }
  function ticks(lo, hi, n) {
    if (hi === lo) return [lo];
    const s = niceStep(hi - lo, n), out = [];
    for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-9; v += s) out.push(+v.toPrecision(12));
    return out;
  }
  function tickFmt(v) {
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(0).replace("-", "−");
    return (+v.toPrecision(6)).toString().replace("-", "−");
  }

  /* H.chart(target, opts)
     opts.series: [{name, type:'line'|'step'|'dot'|'hist'|'bar'|'area', data, color, dash, width, r, opacity}]
       line/step/dot/area: data = [[x,y],...]   hist: [[x0,x1,y],...]   bar (categorical): [y0,y1,...]
     opts.x/y: {label, min, max, fmt, ticks}; opts.categories: [...] for 'bar'
     opts.hlines/vlines: [{v, label, dash}]  */
  H.chart = function (target, o) {
    const root = typeof target === "string" ? H.$(target) : target;
    const W = o.width || Math.max(320, Math.min(980, root.clientWidth || 720)), Hh = o.height || 300;
    const m = Object.assign({ t: 14, r: 18, b: 46, l: 62 }, o.margin || {});
    const pw = W - m.l - m.r, ph = Hh - m.t - m.b;
    const series = o.series.filter(s => s && s.data && s.data.length);
    const cats = o.categories;
    let xmin = o.x && o.x.min, xmax = o.x && o.x.max, ymin = o.y && o.y.min, ymax = o.y && o.y.max;
    if (!cats && (xmin === undefined || xmax === undefined)) {
      let a = Infinity, b = -Infinity;
      for (const s of series) for (const d of s.data) { if (s.type === "hist") { a = Math.min(a, d[0]); b = Math.max(b, d[1]); } else { a = Math.min(a, d[0]); b = Math.max(b, d[0]); } }
      if (xmin === undefined) xmin = a; if (xmax === undefined) xmax = b;
    }
    if (ymin === undefined || ymax === undefined) {
      let a = Infinity, b = -Infinity;
      for (const s of series) for (const d of s.data) { const y = s.type === "hist" ? d[2] : s.type === "bar" ? d : d[1]; if (isFinite(y)) { a = Math.min(a, y); b = Math.max(b, y); } }
      if (series.some(s => s.type === "hist" || s.type === "bar")) a = Math.min(a, 0);
      const pad = (b - a) * 0.06 || 1;
      if (ymin === undefined) ymin = a >= 0 && a - pad < 0 ? 0 : a - pad;
      if (ymax === undefined) ymax = b + pad;
    }
    const X = cats ? (i => m.l + (i + 0.5) * pw / cats.length) : (v => m.l + (v - xmin) / (xmax - xmin) * pw);
    const Y = v => m.t + ph - (v - ymin) / (ymax - ymin) * ph;
    const ns = "http://www.w3.org/2000/svg";
    let s = `<svg class="chart-svg" viewBox="0 0 ${W} ${Hh}" xmlns="${ns}" role="img" tabindex="0" aria-label="${(o.title || "chart").replace(/"/g, "")}">`;
    // grid + y ticks
    const yt = (o.y && o.y.ticks) || ticks(ymin, ymax, 5), yf = (o.y && o.y.fmt) || tickFmt;
    for (const v of yt) s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)" stroke-width="1"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${yf(v)}</text>`;
    // x ticks
    if (cats) {
      const every = Math.ceil(cats.length / Math.floor(pw / 34));
      cats.forEach((c, i) => { if (i % every === 0) s += `<text x="${X(i)}" y="${m.t + ph + 16}" text-anchor="middle">${c}</text>`; });
    } else {
      const xt = (o.x && o.x.ticks) || ticks(xmin, xmax, Math.max(4, Math.floor(pw / 70))), xf = (o.x && o.x.fmt) || tickFmt;
      for (const v of xt) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${m.t + ph}" y2="${m.t + ph + 4}" stroke="var(--axis)"/><text x="${X(v)}" y="${m.t + ph + 16}" text-anchor="middle">${xf(v)}</text>`;
    }
    s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${m.t + ph}" y2="${m.t + ph}" stroke="var(--axis)"/>`;
    if (o.x && o.x.label) s += `<text class="axis-title" x="${m.l + pw / 2}" y="${Hh - 8}" text-anchor="middle">${o.x.label}</text>`;
    if (o.y && o.y.label) s += `<text class="axis-title" transform="translate(14 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">${o.y.label}</text>`;
    s += `<clipPath id="clip${++H._cid}"><rect x="${m.l}" y="${m.t - 2}" width="${pw}" height="${ph + 4}"/></clipPath><g clip-path="url(#clip${H._cid})">`;
    // series
    const nb = series.filter(q => q.type === "bar").length; let bi = 0;
    series.forEach((q, si) => {
      const col = q.color || H.color(si), op = q.opacity === undefined ? 1 : q.opacity;
      if (q.type === "hist") {
        for (const d of q.data) {
          const x0 = X(d[0]), x1 = X(d[1]), gap = Math.min(2, (x1 - x0) * 0.15);
          const y0 = Y(Math.max(ymin, 0)), y1 = Y(d[2]);
          s += `<rect x="${x0 + gap / 2}" y="${Math.min(y0, y1)}" width="${Math.max(0.5, x1 - x0 - gap)}" height="${Math.abs(y0 - y1)}" fill="${col}" fill-opacity="${q.opacity === undefined ? 0.85 : op}" rx="${Math.min(2, (x1 - x0) / 4)}"/>`;
        }
      } else if (q.type === "bar") {
        const bw = pw / cats.length * 0.8 / nb, off = -pw / cats.length * 0.4 + bi * bw;
        q.data.forEach((v, i) => {
          const x0 = X(i) + off, y0 = Y(Math.max(ymin, 0)), y1 = Y(v);
          s += `<rect x="${x0 + 1}" y="${Math.min(y0, y1)}" width="${Math.max(0.5, bw - 2)}" height="${Math.abs(y0 - y1)}" fill="${col}" rx="${Math.min(3, bw / 4)}"/>`;
        });
        bi++;
      } else if (q.type === "dot") {
        const r = q.r || 3;
        for (const d of q.data) s += `<circle cx="${X(d[0])}" cy="${Y(d[1])}" r="${r}" fill="${col}" fill-opacity="${q.opacity === undefined ? 0.75 : op}"/>`;
      } else {
        let path = "", brk = true;                 // a non-finite y breaks the line (starts a new sub-path)
        q.data.forEach((d, i) => {
          if (!isFinite(d[1])) { brk = true; return; }
          if (q.type === "step" && i > 0 && !brk) path += `L${X(d[0])},${Y(q.data[i - 1][1])}`;
          path += (brk ? "M" : "L") + X(d[0]) + "," + Y(d[1]); brk = false;
        });
        if (q.type === "area") s += `<path d="${path}L${X(q.data[q.data.length - 1][0])},${Y(Math.max(ymin, 0))}L${X(q.data[0][0])},${Y(Math.max(ymin, 0))}Z" fill="${col}" fill-opacity="0.15"/>`;
        s += `<path d="${path}" fill="none" stroke="${col}" stroke-width="${q.width || 2}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round" ${q.dash ? `stroke-dasharray="${q.dash}"` : ""}/>`;
      }
    });
    for (const h of o.hlines || []) s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${Y(h.v)}" y2="${Y(h.v)}" stroke="${h.color || "var(--text-secondary)"}" stroke-width="1.5" stroke-dasharray="${h.dash || "5 4"}"/>` + (h.label ? `<text x="${m.l + pw - 4}" y="${Y(h.v) - 5}" text-anchor="end">${h.label}</text>` : "");
    for (const v of o.vlines || []) s += `<line x1="${X(v.v)}" x2="${X(v.v)}" y1="${m.t}" y2="${m.t + ph}" stroke="${v.color || "var(--text-secondary)"}" stroke-width="1.5" stroke-dasharray="${v.dash || "5 4"}"/>` + (v.label ? `<text x="${X(v.v) + 4}" y="${m.t + 10 + (v.dy || 0)}">${v.label}</text>` : "");
    s += `</g><line class="xh" x1="0" x2="0" y1="${m.t}" y2="${m.t + ph}" stroke="var(--axis)" stroke-width="1" visibility="hidden"/>`;
    s += `<rect class="hit" x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="transparent"/></svg>`;
    // legend
    const named = series.filter(q => q.name);
    let leg = "";
    if (named.length >= 2 || o.legend) leg = `<div class="legend">${named.map(q => {
      const col = q.color || H.color(series.indexOf(q));
      const shape = q.type === "hist" || q.type === "bar" ? "sq" : q.dash ? "dash" : "";
      return `<span style="color:${col}"><i class="${shape}" style="background:${col}"></i><span style="color:var(--text-primary)">${q.name}</span></span>`;
    }).join("")}</div>`;
    let tbl = "";
    if (o.table !== false) {
      const rows = [];
      for (const q of series) {
        const take = q.data.length > 120 ? q.data.filter((_, i) => i % Math.ceil(q.data.length / 120) === 0) : q.data;
        for (const d of take) rows.push(`<tr><td class="txt">${q.name || ""}</td><td>${q.type === "bar" ? cats[q.data.indexOf(d)] : q.type === "hist" ? `[${H.fmt(d[0], 3)}, ${H.fmt(d[1], 3)})` : H.fmt(d[0], 4)}</td><td>${H.fmt(q.type === "hist" ? d[2] : q.type === "bar" ? d : d[1], 5)}</td></tr>`);
      }
      tbl = `<details class="dataview"><summary>Data table</summary><div class="scroll"><table class="data"><thead><tr><th class="l">series</th><th>${(o.x && o.x.label) || "x"}</th><th>${(o.y && o.y.label) || "y"}</th></tr></thead><tbody>${rows.join("")}</tbody></table></div></details>`;
    }
    root.innerHTML = `<figure class="chart">${o.title ? `<div class="ttl">${o.title}</div>` : ""}${leg}${s}${tbl}${o.caption ? `<figcaption>${o.caption}</figcaption>` : ""}</figure>`;
    // hover
    const svg = root.querySelector("svg"), hit = svg.querySelector(".hit"), xh = svg.querySelector(".xh");
    const xf = (o.x && o.x.fmt) || (v => H.fmt(v, 4)), yfm = (o.y && o.y.fmt) || (v => H.fmt(v, 4));
    const track = ev => {
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      let html = "";
      if (cats) {
        const i = Math.max(0, Math.min(cats.length - 1, Math.floor((p.x - m.l) / pw * cats.length)));
        html = `<b>${cats[i]}</b>` + series.map(q => `<br>${q.name ? q.name + ": " : ""}${yfm(q.data[i])}`).join("");
        xh.setAttribute("visibility", "hidden");
      } else {
        const xv = xmin + (p.x - m.l) / pw * (xmax - xmin);
        const dots = series.filter(q => q.type === "dot");
        if (dots.length && series.every(q => q.type === "dot")) {
          let best = null, bd = 1e9;
          for (const q of dots) for (const d of q.data) { const dd = (X(d[0]) - p.x) ** 2 + (Y(d[1]) - p.y) ** 2; if (dd < bd) { bd = dd; best = [q, d]; } }
          if (best && bd < 400) html = `${best[0].name ? `<b>${best[0].name}</b><br>` : ""}${(o.x && o.x.label) || "x"}: ${xf(best[1][0])}<br>${(o.y && o.y.label) || "y"}: ${yfm(best[1][1])}${best[1][2] !== undefined ? `<br>${best[1][2]}` : ""}`;
          xh.setAttribute("visibility", "hidden");
        } else {
          const parts = [];
          for (const q of series) {
            if (q.type === "hist") { const d = q.data.find(d => xv >= d[0] && xv < d[1]); if (d) parts.push(`${q.name ? q.name + " " : ""}[${xf(d[0])}, ${xf(d[1])}): <b>${yfm(d[2])}</b>`); }
            else if (q.type !== "dot" && !q.noTip) {
              let best = null, bd = Infinity; for (const d of q.data) { const dd = Math.abs(d[0] - xv); if (dd < bd) { bd = dd; best = d; } }
              if (best) parts.push(`${q.name ? q.name + ": " : ""}<b>${yfm(best[1])}</b> <span class="muted">(${(o.x && o.x.label) || "x"} = ${xf(best[0])})</span>`);
            }
          }
          html = parts.join("<br>");
          xh.setAttribute("x1", p.x); xh.setAttribute("x2", p.x); xh.setAttribute("visibility", "visible");
        }
      }
      if (html) showTip(html, ev); else hideTip();
    };
    const clear = () => { hideTip(); xh.setAttribute("visibility", "hidden"); };
    hit.addEventListener("pointermove", track);
    hit.addEventListener("pointerdown", track);
    hit.addEventListener("pointerleave", ev => { if (ev.pointerType === "mouse") clear(); });
    // keyboard: focus the chart, then ← → (Home/End) move the cursor; Esc hides it
    const allDots = series.length && series.every(q => q.type === "dot");
    const pts = allDots ? series.flatMap(q => q.data.map(d => [X(d[0]), Y(d[1])])).sort((a, b) => a[0] - b[0]) : null;
    const steps = allDots ? pts.length : cats ? cats.length : 60;
    let k = -1;
    svg.addEventListener("keydown", ev => {
      if (ev.key === "Escape") { clear(); k = -1; return; }
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key) || !steps) return;
      ev.preventDefault();
      k = ev.key === "Home" ? 0 : ev.key === "End" ? steps - 1 : Math.max(0, Math.min(steps - 1, k + (ev.key === "ArrowRight" ? 1 : k < 0 ? steps : -1)));
      const px = allDots ? pts[k][0] : m.l + (k + 0.5) * pw / steps, py = allDots ? pts[k][1] : m.t + ph / 2;
      const r = svg.getBoundingClientRect(), sc = r.width / W;
      track({ clientX: r.left + px * sc, clientY: r.top + py * sc });
    });
    svg.addEventListener("blur", () => { clear(); k = -1; });
    // responsive: redraw at the new width when the container is resized (rotation, window, hidden → shown)
    root.__chart = { o, W, svg };
    if (!o.width && typeof ResizeObserver === "function" && !root.__ro) {
      root.__ro = new ResizeObserver(() => {
        clearTimeout(root.__rt);
        root.__rt = setTimeout(() => {
          const c = root.__chart; if (!c || !root.isConnected || !root.contains(c.svg)) return;
          const w = Math.max(320, Math.min(980, root.clientWidth || 720));
          if (Math.abs(w - c.W) < 24) return;
          const d = root.querySelector("details.dataview"), open = d && d.open;
          H.chart(root, c.o);
          if (open) root.querySelector("details.dataview").open = true;
        }, 150);
      });
      root.__ro.observe(root);
    }
  };
  H._cid = 0;

  // sequential blue ramp (light -> dark); diverging blue <-> red with grey midpoint
  const RAMP = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];
  function hex2rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
  function lerpRamp(ramp, t) {
    t = Math.max(0, Math.min(1, t)); const f = t * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(f)), u = f - i;
    const a = hex2rgb(ramp[i]), b = hex2rgb(ramp[i + 1]);
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * u)).join(",")})`;
  }
  H.seq = t => lerpRamp(RAMP, t);
  H.div = t => t < 0.5 ? lerpRamp(["#0e3d7e", "#338ced", "#9dc8f7", "#efefef"], t * 2) : lerpRamp(["#efefef", "#f5a3a3", "#ec4647", "#a51d1e"], (t - 0.5) * 2);

  /* H.heatmap(target, {matrix, rowLabels, colLabels, min, max, title, caption, xLabel, yLabel, fmt, diverging}) */
  H.heatmap = function (target, o) {
    const root = typeof target === "string" ? H.$(target) : target;
    root.__chart = null;
    const R = o.matrix.length, C = o.matrix[0].length;
    let mn = o.min, mx = o.max;
    if (mn === undefined || mx === undefined) { const all = o.matrix.flat(); if (mn === undefined) mn = Math.min(...all); if (mx === undefined) mx = Math.max(...all); }
    const cell = Math.max(10, Math.min(44, Math.floor(640 / C))), ml = 64, mt = 10, mb = 44;
    const W = ml + C * cell + 90, Hh = mt + R * cell + mb, fmt = o.fmt || (v => H.fmt(v, 3));
    let s = `<svg class="chart-svg" viewBox="0 0 ${W} ${Hh}" style="max-width:${W}px" role="img" aria-label="${o.title || "heatmap"}">`;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const v = o.matrix[i][j], t = (v - mn) / (mx - mn || 1);
      s += `<rect data-i="${i}" data-j="${j}" x="${ml + j * cell + 1}" y="${mt + i * cell + 1}" width="${cell - 2}" height="${cell - 2}" rx="2" fill="${o.diverging ? H.div(t) : H.seq(t)}"/>`;
      if (o.showValues && cell >= 34) s += `<text x="${ml + j * cell + cell / 2}" y="${mt + i * cell + cell / 2 + 4}" text-anchor="middle" style="fill:${t > 0.55 && !o.diverging ? "#fff" : "#191919"};font-size:10px;pointer-events:none">${fmt(v)}</text>`;
    }
    const every = Math.ceil(C / 24);
    (o.colLabels || []).forEach((l, j) => { if (j % every === 0) s += `<text x="${ml + j * cell + cell / 2}" y="${mt + R * cell + 14}" text-anchor="middle">${l}</text>`; });
    const everyR = Math.ceil(R / 24);
    (o.rowLabels || []).forEach((l, i) => { if (i % everyR === 0) s += `<text x="${ml - 6}" y="${mt + i * cell + cell / 2 + 4}" text-anchor="end">${l}</text>`; });
    if (o.xLabel) s += `<text class="axis-title" x="${ml + C * cell / 2}" y="${Hh - 6}" text-anchor="middle">${o.xLabel}</text>`;
    if (o.yLabel) s += `<text class="axis-title" transform="translate(12 ${mt + R * cell / 2}) rotate(-90)" text-anchor="middle">${o.yLabel}</text>`;
    // colour bar
    const bx = ml + C * cell + 26, bh = R * cell;
    for (let k = 0; k < 40; k++) s += `<rect x="${bx}" y="${mt + bh - (k + 1) * bh / 40}" width="12" height="${bh / 40 + 0.5}" fill="${o.diverging ? H.div(k / 39) : H.seq(k / 39)}"/>`;
    s += `<text x="${bx + 16}" y="${mt + 9}">${fmt(mx)}</text><text x="${bx + 16}" y="${mt + bh}">${fmt(mn)}</text></svg>`;
    root.innerHTML = `<figure class="chart">${o.title ? `<div class="ttl">${o.title}</div>` : ""}${s}${o.caption ? `<figcaption>${o.caption}</figcaption>` : ""}</figure>`;
    root.querySelectorAll("rect[data-i]").forEach(r => {
      const show = ev => { const i = +r.dataset.i, j = +r.dataset.j; showTip(`${o.yLabel || "row"}: <b>${(o.rowLabels || [])[i] ?? i}</b><br>${o.xLabel || "col"}: <b>${(o.colLabels || [])[j] ?? j}</b><br>value: <b>${fmt(o.matrix[i][j])}</b>`, ev); };
      r.addEventListener("pointermove", show); r.addEventListener("pointerdown", show);
      r.addEventListener("pointerleave", ev => { if (ev.pointerType === "mouse") hideTip(); });
    });
  };
})(window.H = window.H || {});
