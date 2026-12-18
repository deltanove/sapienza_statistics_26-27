/* =====================================================================
   assets/js/ui.js — DOM helpers, theme, math typesetting, responsive tables
   Statistics for Cybersecurity · Homework 1–10 · A.Y. 2026/27

   H.$ / H.el / H.esc ........ query, create, escape (escape ALL user input before innerHTML)
   H.table ................... result tables (always horizontally scrollable)
   H.themeToggle ............. light/dark switch, remembered per browser
   H.showSource .............. prints the source of the running functions
   H.math(el) ................ typesets \( … \) and $$ … $$ with the self-hosted KaTeX

   Formulas added after load (simulations, async experiments) are typeset
   automatically by a MutationObserver, so a page never shows raw TeX.
   ===================================================================== */
(function (H) {
  "use strict";
  const THEME_KEY = "sfc-theme";
  try { const t = localStorage.getItem(THEME_KEY); if (t === "dark" || t === "light") document.documentElement.dataset.theme = t; } catch (e) { /* storage unavailable */ }

  H.$ = s => document.querySelector(s);
  H.esc = v => String(v).replace(/[&<>"'`]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]));   // for any user-supplied text put into innerHTML
  H.el = function (tag, attrs = {}, html) {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html !== undefined) e.innerHTML = html; return e;
  };
  H.table = function (target, headers, rows, opts = {}) {
    const t = typeof target === "string" ? H.$(target) : target;
    const cls = opts.leftCols || [];
    let h = `<table class="data"><thead><tr>${headers.map((x, i) => `<th class="${cls.includes(i) ? "l" : ""}">${x}</th>`).join("")}</tr></thead><tbody>`;
    for (const r of rows) h += `<tr>${r.map((x, i) => `<td class="${cls.includes(i) ? "txt" : ""}">${x}</td>`).join("")}</tr>`;
    t.innerHTML = `<div class="${opts.scroll ? "scroll" : "tscroll"}">` + h + "</tbody></table></div>";   // always scroll-wrapped (narrow screens)
  };

  // theme toggle (respects OS setting until the reader chooses)
  H.themeToggle = function () {
    if (document.querySelector(".theme-toggle")) return;
    const b = H.el("button", { class: "ghost theme-toggle", "aria-label": "Toggle dark mode" }, "◐");
    b.onclick = () => {
      const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.dataset.theme = cur === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, document.documentElement.dataset.theme); } catch (e) { /* storage unavailable */ }
      document.dispatchEvent(new Event("themechange"));
    };
    document.body.appendChild(b);
  };
  // show the exact source of running functions (so displayed code == executed code)
  H.showSource = function (target, fns) {
    const t = typeof target === "string" ? H.$(target) : target;
    t.innerHTML = "<pre><code>" + fns.map(f => f.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;")).join("\n\n") + "</code></pre>";
  };

  // ---------- math typesetting (KaTeX, self-hosted in assets/vendor/katex) ----------
  const MATH = { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false };
  const HAS_TEX = /\\\(|\$\$/;
  H.math = function (el) {
    if (el && typeof window.renderMathInElement === "function") window.renderMathInElement(el, MATH);
  };

  // ---------- long inline formulas: scroll inside their own box instead of widening the page ----------
  H.fitMath = function (root) {
    const ks = [...(root || document).querySelectorAll(".katex")].filter(k => !k.closest(".katex-display, .katex-wide .katex"));
    for (const k of ks) k.classList.remove("katex-wide");
    const wide = ks.filter(k => k.parentElement && k.getBoundingClientRect().width > k.parentElement.clientWidth + 1);
    for (const k of wide) k.classList.add("katex-wide");
  };

  // ---------- responsive tables: every table scrolls horizontally inside its own box ----------
  H.wrapTables = function (root) {
    const list = root.matches && root.matches("table") ? [root] : root.querySelectorAll ? root.querySelectorAll("table") : [];
    for (const t of list) {
      if (t.closest(".scroll, .tscroll, .katex")) continue;
      const w = document.createElement("div"); w.className = "tscroll";
      t.parentNode.insertBefore(w, t); w.appendChild(t);
    }
  };

  // Pages set window.__mathOK = 1 checks before typesetting their own output; keep that contract.
  window.__mathOK = 0;
  function boot() {
    const scope = document.querySelector("main") || document.body;
    H.math(document.body);
    window.__mathOK = typeof window.renderMathInElement === "function" ? 1 : 0;
    H.wrapTables(scope);
    H.fitMath(scope);
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => H.fitMath(scope), 200); });
    if (typeof MutationObserver !== "function") return;
    const pending = new Set(); let queued = false;
    const flush = () => {
      queued = false;
      for (const el of pending) {
        if (!el.isConnected || el.closest("pre, code, .katex, svg")) continue;
        H.wrapTables(el);
        if (window.__mathOK && HAS_TEX.test(el.textContent)) H.math(el);
        if (el.querySelector && el.querySelector(".katex")) H.fitMath(el);
      }
      pending.clear();
    };
    new MutationObserver(muts => {
      for (const mu of muts) for (const n of mu.addedNodes) {
        const el = n.nodeType === 1 ? n : n.parentElement;
        if (el) pending.add(el);
      }
      if (pending.size && !queued) { queued = true; requestAnimationFrame(flush); }
    }).observe(scope, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})(window.H = window.H || {});
