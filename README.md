# Statistics for Cybersecurity · Homework 1–10 (A.Y. 2026/27)

Interactive homework site for the *Statistics for Cybersecurity* course. Each page contains the theory and proofs for one assignment, together with the simulations, statistical tests and charts that run on them. Everything runs in the browser from a fixed seed, so every number on a page can be reproduced and checked.

**Live site:** <https://deltanove.github.io/sapienza_statistics_26-27/>

| | Homework | Topics | Page |
|---|---|---|---|
| 1.1 | Private key → public key | EC scalar multiplication on y² = x³ + 7 (mod 17), one-way functions, statistical tests of the output | [homework/01-1/](https://deltanove.github.io/sapienza_statistics_26-27/homework/01-1/) |
| 1.2 | Wallet seed → Ethereum address | BIP-39, BIP-32/44, secp256k1, Keccak-256, EIP-55, six statistical experiments | [homework/01-2/](https://deltanove.github.io/sapienza_statistics_26-27/homework/01-2/) |
| 2 | Toy EC-ElGamal vs Caesar | Statistical cryptanalysis, effectiveness vs ciphertext length, restricted-key attacks | [homework/02/](https://deltanove.github.io/sapienza_statistics_26-27/homework/02/) |
| 3 | Penetration processes as random walks | Bernoulli/Rademacher walks, LLN, CLT, extremes over m attackers | [homework/03/](https://deltanove.github.io/sapienza_statistics_26-27/homework/03/) |
| 4 | Welford; sampling mean and variance | Online recurrences, numerical stability, sampling distributions of x̄ and s² | [homework/04/](https://deltanove.github.io/sapienza_statistics_26-27/homework/04/) |
| 5 | Riemann vs Lebesgue; Φ(z) | Pathological integrands, six numerical methods for the normal CDF, tail cancellation | [homework/05/](https://deltanove.github.io/sapienza_statistics_26-27/homework/05/) |
| 6 | Contingency tables | Expected counts, Pearson's χ², permutation test, effect size, association vs causation | [homework/06/](https://deltanove.github.io/sapienza_statistics_26-27/homework/06/) |
| 7 | Convergence; Bayes | Modes of convergence, counterexamples, heavy tails, IDS base rates, sequential updating | [homework/07/](https://deltanove.github.io/sapienza_statistics_26-27/homework/07/) |
| 8 | Correlation and regression | Both regression lines, r as their geometric mean, Anscombe, independence ⇒ uncorrelation | [homework/08/](https://deltanove.github.io/sapienza_statistics_26-27/homework/08/) |
| 9 | Poisson, parabola, Cauchy–Schwarz | Poisson process, quadratic regression and R², Cauchy–Schwarz and Hölder | [homework/09/](https://deltanove.github.io/sapienza_statistics_26-27/homework/09/) |
| 10 | GBM, OU, Poisson limit, Markov/Chebyshev | Brownian limits, Ornstein–Uhlenbeck, multinomial → Poisson, tightness of the bounds | [homework/10/](https://deltanove.github.io/sapienza_statistics_26-27/homework/10/) |

The home page is a dashboard. It shows a live preview of each homework's model, lets you filter by topic and search, and has a topic-coverage matrix and per-page counts.

## Technology stack

| Component | Technology | Use |
|---|---|---|
| Site structure | **HTML5** | Pages, sections, formulas and tables, using semantic markup (`main`, `article`, `section`, `nav`, `figure`, `table`, `details`) |
| Styling | **CSS3** | Dashboard, colour tokens (custom properties) with a light/dark theme, responsive grids, print styles |
| Programming | **JavaScript (vanilla)** | Algorithms, simulations and statistical computations, with no framework and no build step |
| Charts | **JavaScript + SVG / Canvas** | Interactive visualisations: tooltips, a crosshair, data tables and redraw on resize |
| Documentation | **Markdown** | This `README.md` |
| Publishing | **GitHub Pages** | Public access by URL, served directly from `main` (root folder) |
| Math typesetting | KaTeX 0.16.9, **self-hosted** (MIT) | The only third-party asset. It is vendored in `assets/vendor/katex/`, so no CDN is involved |

There is no `package.json`, bundler or transpiler. The files in this repository are exactly the files the browser runs.

## Repository structure

```
.
├── index.html                  dashboard (home page)
├── 404.html                    GitHub Pages "not found" page
├── README.md
├── .nojekyll                   serve files as-is (no Jekyll processing)
├── assets/
│   ├── css/
│   │   ├── site.css            shared design system: tokens, typography, components, responsive, print
│   │   └── dashboard.css       home-page layout: KPI tiles, filter chips, cards, coverage panels
│   ├── js/
│   │   ├── stats.js            numerical core: PRNG, descriptive stats, special functions, tests
│   │   ├── charts.js           SVG chart engine: line/step/area/dot/hist/bar charts, heatmaps
│   │   ├── ui.js               DOM helpers, theme, KaTeX bootstrap, responsive tables and formulas
│   │   └── home.js             dashboard previews (SVG + Canvas), filter, search, coverage matrix
│   ├── img/favicon.svg
│   └── vendor/katex/           KaTeX 0.16.9 (JS, CSS, fonts, LICENSE)
├── homework/
│   └── NN/                     01-1, 01-2, 02 … 10
│       ├── index.html          content: theory, proofs, controls, chart placeholders
│       ├── main.js             page logic: the simulations and analyses of that homework
│       ├── page.css            page-specific styles (only where needed)
│       └── corpus.js           HW 2 only: n-gram training/test corpora (public-domain texts)
└── tests/
    └── stats.test.mjs          unit tests for stats.js (node --test)
```

### How a page loads

Every homework page loads, in order and with `defer`:

```
katex.min.js → auto-render.min.js → stats.js → charts.js → ui.js → [corpus.js] → main.js
```

The shared scripts attach their functions to one global namespace, `H`. `main.js` runs once the document has been parsed. `ui.js` then typesets every formula on `DOMContentLoaded` and watches the page with a `MutationObserver`. Output that a simulation writes later, including formulas in asynchronous experiments, is typeset automatically, and any table it adds is wrapped in a horizontal scroll box.

## JavaScript API (`H`)

**`stats.js`**: pure functions with no DOM access. It also loads in Node.

| Function | Description |
|---|---|
| `H.rng(seed)` | Seeded PRNG (mulberry32). Returns `() => u ∈ [0, 1)` |
| `H.randn(u)`, `H.randexp(u, rate)` | Standard normal (Box–Muller) and exponential variates |
| `H.sum`, `H.mean`, `H.variance(a, ddof = 1)`, `H.sd` | Descriptive statistics. The variance uses Welford's recurrence |
| `H.pearson(x, y)`, `H.spearman(x, y)`, `H.rank(a)` | Correlation. Ranks use average ranks for ties |
| `H.quantile(sorted, q)`, `H.hist(data, bins, lo, hi)` | Interpolated quantiles and histogram binning |
| `H.lnGamma`, `H.gammaP`, `H.gammaQ`, `H.logFact` | Lanczos log-gamma and the regularised incomplete gamma (series and Lentz continued fraction) |
| `H.erf`, `H.erfc`, `H.normCdf`, `H.normPdf` | Normal distribution, accurate in the far tails |
| `H.chi2sf(x, k)`, `H.chi2test(obs, exp, ddofExtra)` | χ² survival function and goodness-of-fit test |
| `H.ks(data, cdf)`, `H.ksPvalue(D, n)` | Kolmogorov–Smirnov test (asymptotic, Stephens' correction) |
| `H.fmt(v, digits)`, `H.p(v)` | Number and p-value formatting (typographic minus, exponent switch) |

**`charts.js`**

| Function | Description |
|---|---|
| `H.chart(target, opts)` | `opts.series: [{name, type: 'line'│'step'│'area'│'dot'│'hist'│'bar', data, color, dash, width}]`, with `opts.x/y: {label, min, max, fmt, ticks}`, `opts.categories`, `opts.hlines/vlines`, `opts.title`, `opts.caption` |
| `H.heatmap(target, opts)` | `{matrix, rowLabels, colLabels, min, max, diverging, showValues, title, caption}` |
| `H.seq(t)`, `H.div(t)`, `H.color(i)`, `H.css(name)` | Colour ramps, series colours and CSS custom properties |

Every chart is an accessible `<svg role="img">` and has:

- a tooltip and crosshair that work with the mouse, touch or keyboard (focus the chart with Tab, move with ← → / Home / End, close with Esc);
- a collapsible **Data table** with the plotted values;
- a redraw when its container changes width (window resize, phone rotation, or a hidden panel being shown).

Colours are CSS variables, so charts follow the light/dark theme without being redrawn.

**`ui.js`**

| Function | Description |
|---|---|
| `H.$(selector)`, `H.el(tag, attrs, html)` | Query and create elements |
| `H.esc(value)` | HTML-escapes any user-supplied text before it is placed in `innerHTML` |
| `H.table(target, headers, rows, {leftCols, scroll})` | Result table, always horizontally scrollable |
| `H.themeToggle()` | Light/dark switch. It follows the OS until the reader chooses, and the choice is remembered per browser |
| `H.showSource(target, fns)` | Prints the source of the functions that actually run, so the displayed code is the executed code |
| `H.math(el)`, `H.fitMath(el)`, `H.wrapTables(el)` | Typesetting, overflow handling for long inline formulas, and table wrapping. All three run automatically |

## Reproducibility

- Statistical simulations draw from `H.rng(seed)` with fixed seeds. On HW 3, 4, 7 and 9 the seed is a control on the page. Changing it gives a new run that is just as reproducible.
- Cryptographic randomness is deliberately not seeded. HW 1.2 generates BIP-39 mnemonics and HW 2 generates EC-ElGamal keys with `crypto.getRandomValues`, as real software does, so those values change on every run.
- The numerical core (`stats.js`) is covered by unit tests against reference values:

```bash
node --test            # Node 18+, no dependencies
```

## Running locally

Serve the folder over HTTP. Opening the files with `file://` does not work: the Content-Security-Policy only allows scripts from the same origin, and a `file://` page has none.

```bash
git clone https://github.com/deltanove/sapienza_statistics_26-27.git
cd sapienza_statistics_26-27
python3 -m http.server 8000
# open http://localhost:8000/
```

## Publishing (GitHub Pages)

The site is served from **Settings → Pages → Deploy from a branch → `main` / `(root)`**. A push to `main` usually goes live within a few minutes. `.nojekyll` makes Pages serve the files as they are, and `404.html` handles unknown addresses.

## Security

Every page carries the same restrictive policy:

```
default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self';
img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'
```

- **No inline scripts and no third-party origins.** All JavaScript is in files under this repository, so `script-src 'self'` blocks injected scripts. `'unsafe-inline'` is allowed for styles only, because the charts set computed colours and sizes in `style` attributes.
- **No network access at runtime** (`connect-src 'none'`). The pages cannot send anything anywhere, including the mnemonics typed into HW 1.2.
- `referrer: no-referrer`, `base-uri 'none'`, `form-action 'none'`, `object-src 'none'`.
- Any user-supplied text is escaped with `H.esc` before it reaches `innerHTML`.
- KaTeX 0.16.9 is served from this repository (`assets/vendor/katex`), so no third-party code is loaded at runtime.
- GitHub Pages does not allow custom HTTP headers, so the CSP is delivered with `<meta http-equiv>` and `frame-ancestors` cannot be set. HTTPS and HSTS are enforced by GitHub Pages itself.

## Accessibility and responsive design

- Semantic landmarks, a skip link, a breadcrumb, a table of contents and previous/next navigation on every page.
- All formulas render as KaTeX HTML with hidden MathML for screen readers.
- Charts can be used from the keyboard, and each one has a data-table alternative.
- Layouts collapse to one column under 760 px. Wide tables and long formulas scroll inside their own box, so the page never scrolls sideways (checked at 390 px on every page).
- The pages respect `prefers-color-scheme` and `prefers-reduced-motion`, and have print styles.

## Adding a homework page

1. Copy an existing `homework/NN/` folder, then replace the content of `index.html` (keep the `<head>` and its script order) and the logic in `main.js`.
2. Use `H.chart`, `H.table` and the `\( … \)` / `$$ … $$` delimiters. Typesetting, theming and responsiveness are handled for you.
3. Add a card to `index.html` and a preview function to `PREVIEWS` in `assets/js/home.js`.

## Credits and licences

- KaTeX © Khan Academy and contributors, MIT licence (`assets/vendor/katex/LICENSE`).
- HW 2 corpora: Jane Austen, *Persuasion* (1817), and Lewis Carroll, *Alice's Adventures in Wonderland* (1865). Both are in the public domain (Project Gutenberg).
- Test vectors (BIP-39/32/44, Keccak-256, SHA-3, EIP-55) come from the respective specifications cited on each page.
