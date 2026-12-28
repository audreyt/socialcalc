# SocialCalc

SocialCalc is an in-browser spreadsheet engine and editor with formula evaluation,
formatting, sheet commands, save/load support, and the UI used by
[EtherCalc](https://github.com/audreyt/ethercalc). This repository publishes the
`socialcalc` npm package.

See it in action at [ethercalc.net](https://ethercalc.net/).

Version **3.4.0** adds element-wise range operators (`+`, `-`, `*`, `/`, `^`,
`&`, `<`, `<=`, `=`, `>=`, `>`, `<>`, and unary `+`/`-`/`%`) with scalar and
`R×1`/`1×C` broadcasting, bare range spills (`=A1:A3`), spill-range references
(`A1#`), negative `TAKE`/`DROP`, array support in `INDEX`/`ROWS`/`COLUMNS`,
in-page data-validation notices (zero `alert()`/`confirm()`), locked-cell
refusals on `set`/`erase`, and bounded per-formula regex and `LAMBDA` step
budgets. Independent checks cover the four Bend 2 kernels (284 proved laws
across `array-shape`, `formula-ref`, `spill-pivot`, and `workday`), and CI
enforces an adapter-mutant gate across all four host adapters
(`vp run check:adapter-mutants`, 52/52 mutants killed). Consumers do not need
the proof tools.

### Upgrade notes for 3.4.0 (hosts on `^3.3.3`)

- **Range-operator formulas (273 changed values in the 1,377-formula corpus):**
  In `3.1.0`–`3.3.3`, binary operators over ranges (for example
  `=SUM(A1:A3*B1:B3)`, `=SUM(A1:A3+2)`, `=MAX(A1:A3*B1:B3)`,
  `=AVERAGE(A1:A3-B1:B3)`, or `=SUM(A1:A3+B1:B2)`) evaluated only one element
  and left the remaining range cells on the formula stack, which enclosing
  aggregates silently summed to wrong numbers (e.g. `65` instead of `140` for
  `SUM(A1:A3*B1:B3)`). In `3.4.0` those expressions perform true element-wise
  array arithmetic (211 formulas move from the stack-leak artifact to the true
  element-wise value; 60 shape-mismatched range operations and 2 array-mask
  calls to scalar `AND`/`OR` now return `#VALUE!` instead of a silent wrong
  number). Scalar text functions (`LEN`, `LOWER`, `TRIM`, `REPT`, `TEXT`,
  `SPLIT`, `TEXTSPLIT`, `HYPERLINK`, `IMAGE`, `BUTTON`, etc.) given an array
  operand now return `#VALUE!` instead of stringifying `[object Object]` (or
  its length `15`), while variadic joiners (`CONCAT`, `CONCATENATE`,
  `TEXTJOIN`, `JOIN`) flatten arrays in row-major order.
- **Per-formula vs. sheet-wide work budgets:** Standalone SocialCalc enforces
  bounded per-formula regex and shared `LAMBDA` step limits (`#VALUE!` /
  `#NUM!`), but does **not** impose a sheet-wide recalculation time budget —
  hundreds of heavy formulas in a single sheet can still run for tens of
  seconds in standalone mode. Multi-tenant hosts such as EtherCalc layer a
  sheet-wide recalculation budget around the engine.

## Install and requirements

```bash
npm install socialcalc jquery
```

- Browser rendering requires jQuery supplied by the host application.
- Node.js consumers require Node **22 or newer**. CI exercises packed release
  tarballs under Node 22 and 24; older releases are best-effort only.
- The package is CommonJS. Native ESM consumers use its default export.

## Usage

### CommonJS

```js
const SocialCalc = require("socialcalc");

const control = new SocialCalc.SpreadsheetControl();
control.InitializeSpreadsheetControl(element /*, height, width, spacebelow */);
```

### Native ESM

```js
import SocialCalc from "socialcalc";

const control = new SocialCalc.SpreadsheetControl();
```

The supported ESM surface is the **default import**. Do not depend on native
named imports: the UMD bundle assigns `module.exports` dynamically, so Node's
static CommonJS named-export detection cannot discover those names reliably.

### Browser global

```html
<script src="node_modules/jquery/dist/jquery.min.js"></script>
<script src="node_modules/socialcalc/dist/SocialCalc.js"></script>
<script>
  const control = new SocialCalc.SpreadsheetControl();
</script>
```

For production browser delivery, `socialcalc/dist/SocialCalc.min.js` exposes the
same `SocialCalc` global and CommonJS value.

The formula, command, and save/load APIs also work without a DOM in Node.js.
`InitializeSpreadsheetControl` is only needed for rendering the editor.

### Dynamic arrays

Dynamic arrays are a deliberate first-class spill substrate, not merely a set
of commands. The supported formulas are:

- `SORT(range_or_array, [sort_column], [is_ascending], [sort_column2, is_ascending2, ...])`
  Omitted column and direction default to the first column ascending; negative
  directions sort descending. Sort order is numbers, then text (case-insensitive,
  ties preserve source order), then logical values (`FALSE` before `TRUE`,
  ranked distinctly from numbers `0`/`1`), then errors; blank cells remain blank
  and always sort last in both ascending and descending order (following Google
  Sheets where Excel fills spilled blanks with `0`).
- `UNIQUE(range_or_array, [by_column], [exactly_once])`
  Comparison is case-sensitive on text (following Google Sheets where Excel
  folds case), keeps logical values (`TRUE`/`FALSE`) distinct from numbers
  (`1`/`0`), merges equal numbers across display formats (`1`, `$1`, `100%`),
  and preserves blanks as blank.
- `FILTER(array, include, [if_empty])` `include`'s height or width must match
  `array`; a nonzero/error `include` element keeps/propagates, a zero or
  blank element drops. An empty result returns `if_empty`, or `#CALC!` if
  `if_empty` was omitted.
- `SEQUENCE(rows, [columns], [start], [step])` `columns`/`start`/`step`
  default to 1; `rows`/`columns` must be positive integers.
- `TRANSPOSE(array)`
- `SORTBY(array, by_array1, [sort_order1], [by_array2, sort_order2, ...])`
  Each `by_array` must match `array`'s row or column count (all key pairs
  share one orientation); omitted `sort_order` defaults to ascending (`1`),
  `-1` descends, and ties preserve source order.
- `CHOOSECOLS(array, col_num1, [col_num2, ...])` /
  `CHOOSEROWS(array, row_num1, [row_num2, ...])` Negative indices count from
  the end; `0` or an out-of-range index is `#VALUE!`.
- `TAKE(array, rows, [columns])` / `DROP(array, rows, [columns])` Negative
  counts operate from the end. `TAKE` clamps to the available extent; `DROP`
  returns `#CALC!` if it would remove every row/column on an axis.
- `HSTACK(array1, [array2, ...])` / `VSTACK(array1, [array2, ...])` Pads
  shorter columns/rows with `#N/A`; bare scalars are accepted alongside
  ranges.
- `TOCOL(array, [ignore], [scan_by_column])` /
  `TOROW(array, [ignore], [scan_by_column])` `ignore` is `0` (keep all),
  `1` (skip blanks), `2` (skip errors), or `3` (skip both); `scan_by_column`
  reads column-first when true.
- `WRAPROWS(vector, wrap_count, [pad_with])` /
  `WRAPCOLS(vector, wrap_count, [pad_with])` `vector` must be a single row
  or column; the final wrap is padded with `pad_with` (default `#N/A`).
- `EXPAND(array, rows, [columns], [pad_with])` `rows`/`columns` must each be
  at least `array`'s corresponding extent; new cells are padded with
  `pad_with` (default `#N/A`).
- Array operators: unary (`-`, `+`, `%`) and binary (`+`, `-`, `*`, `/`, `^`,
  `&`, `<`, `<=`, `=`, `>=`, `>`, `<>`) operators evaluate element-wise over
  dynamic arrays and ranges with scalar and `R×1` / `1×C` broadcasting;
  incompatible dimensions return `#VALUE!` and results above the spill limit
  return `#NUM!`.
- `INDEX`, `ROWS`, and `COLUMNS` accept dynamic arrays as well as ranges, and
  bare range formulas (such as `=A1:A3`) spill their values when evaluated as a
  cell formula.
- Spill range references (`A1#`, `Sheet2!A1#`) resolve to the live spilled
  rectangle of an anchor cell, propagate `#SPILL!` when the anchor is blocked,
  and return `#REF!` on non-spilling cells.

Each result spills from its anchor. A collision with a non-empty, merged, or
user-owned cell returns `#SPILL!` and preserves the blocking cells. Spills are
limited to the `ZZ` column, 65,536 rows, and 100,000 cells. Spill children can
be selected and rendered, but are formula-owned and not directly editable.
Set, paste, fill, sort, move, and merge operations protect spill ownership;
structural inserts and deletes rebuild spills. Full saves preserve spill state.
Copying a range copies an anchor and re-spills it, while copying a spill child
copies its scalar value. For `UNIQUE(..., ..., TRUE)`, no matching result
follows the existing `#N/A` policy.

### Conditional formatting

`sheet.condfmtRules` is an ordered array of rules (index 0 = highest
priority) attached to a range, evaluated in priority order for every
candidate cell. Supported rule types:

- `cellis` — numeric/lexical comparison against `value1` (or `value1`..`value2`
  for `op: "between"`) using operators `gt`, `ge`, `lt`, `le`, `eq`, `ne`,
  `between`.
- `textcontains`, `textbegins`, `textends` — substring match against `value1`.
- `blank`, `nonblank` — cell value-type test.
- `duplicate`, `unique` — occurrence count within the rule's own range.
- `formula` — a custom boolean formula, relative-adjusted per target cell the
  same way a copied/filled formula would be (via `OffsetFormulaCoords`), using
  the rule's range top-left as the anchor.

Each rule's `style` is `{font, color, bgcolor, bt, br, bb, bl}` — the same
palette-index fields as a cell's own `font`/`color`/`bgcolor`/border
attributes (`0` means unset), resolved only through `sheet.fonts`/
`sheet.colors`/`sheet.borderstyles`. Style values are never raw CSS text.

A rule with `stopIfTrue: true` halts evaluation for that cell once matched;
a rule with `stopIfTrue: false` still contributes any style field a
higher-priority matching rule left unset, and evaluation continues to the
next rule. Rendering overlays the resolved style onto the cell's computed
CSS without mutating the underlying cell object, so it never interferes with
the cell's own persisted formatting and re-evaluates automatically on every
recalc/value change and re-render.

Rules are managed with the `condfmt` sheet command:

- `condfmt add <id> <range>\t<type>\t<op>\t<value1>\t<value2>\t<formula>\t<stopIfTrue>\t<font>\t<color>\t<bgcolor>\t<bt>\t<br>\t<bb>\t<bl>`
- `condfmt update <id> <same tab-delimited fields>`
- `condfmt delete <id>`
- `condfmt move <id> up|down`

All four are full undo/redo-integrated commands, and a rule's `range` and
`formula` are rewritten automatically by copy/fill/insert/delete/move
operations, exactly like a cell's own formula. Rules persist through
save/load as `condfmt:` lines, with palette references translated through
the same compaction pass as cell/sheet style attributes. The bundled
`SpreadsheetControl`'s "Conditional Formatting" toolbar tab provides a rule
list plus an add/edit/delete/reorder editor form built entirely on this
command surface.

### LET, LAMBDA, and lambda-array functions

`LET` and `LAMBDA` add Excel-compatible local bindings and user-defined
functions on top of the existing formula engine, with real lexical scope,
closures, and callable named lambdas:

- `LET(name1, value1, [name2, value2, ...], calculation)` binds one or more
  names to values sequentially (each later value/the final `calculation` can
  reference every earlier name), evaluates each value exactly once, and
  returns `calculation`. A later name of the same spelling shadows the
  earlier one (innermost binding wins). Names may not be blank, a reserved
  builtin function name used as the sole occupant of a scope frame without a
  call, or shaped like a cell coordinate (`A1`, `$B$2`, ...) — the latter
  keeps every formula-reference rewrite (copy/fill/move/insert/delete)
  coord-only, so a bound name is never mistaken for a cell reference.
- `LAMBDA([param1, param2, ...], calculation)` defines a function value.
  Called immediately as `LAMBDA(...)(arg1, arg2, ...)`, bound to a name via
  `LET` and invoked through that name (`LET(f, LAMBDA(x,x*x), f(4))`), or
  stored in a workbook name (Name Manager / `sheet.names`) and called as
  `MYFUNC(arg1, ...)` from any formula. A `LAMBDA` closes over its defining
  `LET` scope, so nested/recursive/mutually-recursive definitions work
  (`=LAMBDA(n,IF(n<=1,1,n*FACT(n-1)))` bound to the name `FACT`). Calling
  with the wrong number of arguments is `#VALUE!`; a `LAMBDA` written as a
  cell's entire formula without ever being invoked is also `#VALUE!` (it
  isn't a plottable/storable scalar). Recursion depth is bounded (fails fast
  with `#NUM!` well before the host JS call stack) rather than unbounded.
- `MAP(array1, [array2, ...], lambda)` applies `lambda` element-wise across
  one or more same-shaped arrays/ranges, producing a result of the same
  shape.
- `REDUCE(initial_value, array, lambda)` accumulates `lambda(accumulator,
  value)` left-to-right/top-to-bottom over `array`, starting from
  `initial_value`, and returns the final accumulator.
- `SCAN(initial_value, array, lambda)` is `REDUCE` but returns every
  intermediate accumulator as an array the same shape as `array`, instead of
  only the final value.
- `BYROW(array, lambda)` / `BYCOL(array, lambda)` apply `lambda` to each row
  (as a 1-row array) or column (as a 1-column array) of `array` and return a
  single column/row of per-row/per-column results.
- `MAKEARRAY(rows, cols, lambda)` builds a `rows` x `cols` array by calling
  `lambda(row, col)` (1-based) for every cell. `rows`/`cols` must be positive
  integers.

Every lambda-array function's result is a dynamic array and flows through
the same spill pipeline as `SORT`/`UNIQUE` above (anchor cell, `#SPILL!` on
collision, formula-owned spill children, save/copy/move semantics).

## Trust boundary and host security

SocialCalc has two rendering modes. The legacy mode preserves historical output
for trusted workbooks; the opt-in mode applies a security policy to content from
untrusted or third-party sheets.

### Legacy mode: trusted workbooks only

`SocialCalc.Callbacks.untrustedContent` defaults to `false`. In this mode,
SocialCalc preserves pre-3.1.0 rendering behavior:

- `text-html` and the `@r` custom-format placeholder can emit raw HTML.
- `Callbacks.expand_wiki` / `Callbacks.expand_markup` output and text-custom
  format templates can emit markup.
- `text-url`, `text-image`, `text-link`, and the `@u` custom placeholder can
  create links or images without scheme validation.

Treat workbook cells and save strings as hostile input unless the host has
already established their trust. Legacy mode is not safe for arbitrary uploads,
shared documents, or API-provided sheets.

### Opt-in untrusted-content mode

Enable the policy before rendering an untrusted workbook:

```js
SocialCalc.Callbacks.untrustedContent = true;
```

With the policy enabled:

- Raw-HTML sinks are escaped by default.
- A host-supplied `sanitizeHtml` callback may return safe rich HTML.
- Non-`data:` link and image URLs are checked against
  `allowedUrlSchemes`, whose default is `['http:', 'https:', 'mailto:']`.
- `data:` URLs are checked separately and only against
  `allowedDataMimeTypes`, whose default is `[]`; therefore all `data:` URLs
  are rejected until the host explicitly allows MIME types.
- The formula-widget `cell_html` path is disabled because its sheet-authored,
  event-capable markup cannot be safely escaped field by field.

Example host policy:

```js
SocialCalc.Callbacks.untrustedContent = true;
SocialCalc.Callbacks.securityPolicy = {
  allowedUrlSchemes: ["http:", "https:", "mailto:"],
  allowedDataMimeTypes: ["image/png", "image/jpeg"],
  sanitizeHtml(html) {
    return DOMPurify.sanitize(html);
  },
};
```

The sanitizer contract is `(html: string) => string`. SocialCalc does not bundle
or validate a sanitizer; the host owns its correctness. The sanitizer is used
only for raw-HTML sinks while untrusted-content mode is active. URL validation
remains separate.

`SocialCalc.SafeUrlForRender(rawurl, policy?)` and
`SocialCalc.EscapeUntrustedHtml(html, policy?)` are exported for host-created
markup. `SafeUrlForRender` returns an **HTML-attribute-escaped** string: for
example, `&` becomes `&amp;`. Use that result only inside markup that an HTML
parser will parse. Do not persist it in a sheet or assign it directly to
`Element.href` / `Element.src`, where the entity would remain literal.

The complete sink inventory and policy disposition live in
[`docs/security-sink-inventory.md`](docs/security-sink-inventory.md). Regardless
of mode, the host must still apply an appropriate Content Security Policy and
sanitize any content rendered outside SocialCalc's enumerated sinks.

## Package and distribution contract

`package.json` declares `"type": "commonjs"`, with:

- `main`: `dist/SocialCalc.js`
- `types`: `dist/SocialCalc.d.ts`
- normal and minified UMD bundles
- the generated stylesheet and source stylesheet
- public declaration files
- license and README files

`prepack` always runs `vp build --minify`; a package archive never relies on a
stale local minified bundle. `dist/SocialCalc.min.js` is generated and
Git-ignored. The tracked `dist/SocialCalc.js` and `dist/socialcalc.css` are also
generated artifacts: change their `js/` or `css/` inputs, then regenerate them
rather than editing generated output by hand.

`vp run test:package-contract` packs a fresh tarball and checks the pinned
21-member allowlist, package-size ceilings, declaration consumption, and
behavior/API-shape parity across:

1. root CommonJS `require("socialcalc")`;
2. deep minified CommonJS loading;
3. native ESM default import;
4. normal browser-global execution; and
5. minified browser-global execution.

The release workflow packs twice and requires byte-identical archives before it
retains one candidate artifact.

## Development

### Prerequisites

- [`vp` (Vite+)](https://viteplus.dev/) for dependency management, builds,
  Vitest, formatting, linting, and the managed Node/Bun toolchain.
- Install the lockfile with `vp install --frozen-lockfile` for release-equivalent
  work, or `vp install` during ordinary local development.
- Bun 1.3.14 is pinned by `bun.lock` and managed by Vite+; use `vp install`,
  `vp add`, `vp remove`, and `vp update` instead of direct `bun` package commands.
- Dafny on `PATH` for Dafny checks; CI uses Dafny 4.9.0.
- Full Lean builds additionally need Lean 4.24.0 and sibling checkouts at
  `../velvet`, `../loom`, and `../LemmaScript`. Lake pins Z3 4.15.4 and cvc5
  1.3.1.

### Common commands

| Command                             | Contract                                                                                                                                                                           |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vp build`                          | Build the ordered UMD bundle and CSS; canonicalize tracked `dist/SocialCalc.js`.                                                                                                   |
| `vp build --minify`                 | Build normal and minified UMD bundles.                                                                                                                                             |
| `vp check --fix`                    | Apply repository formatting and safe lint fixes, then typecheck.                                                                                                                   |
| `vp check`                          | Check formatting, warning-free type-aware lint, and types without modifying files.                                                                                                 |
| `vp dev`                            | Open the local browser workbench at the repository root. It uses tracked `dist/SocialCalc.js`, so run `vp build` after changing JavaScript source before refreshing the workbench. |
| `vp run typecheck:strict`           | Check the narrower strict build configuration.                                                                                                                                     |
| `vp test`                           | Build a fresh instrumented UMD, run Vitest, and enforce 100/100/100/100 Istanbul coverage.                                                                                         |
| `vp run test`                       | Build the plain shipping bundle first, then run the default Istanbul test gate.                                                                                                    |
| `bun run test:bun`                  | Run the same corpus in isolated native Bun workers; no authoritative coverage aggregate.                                                                                           |
| `vp run check:test-credibility`     | Reject tautologies and unexplained code-free catches in tracked Vitest and Playwright tests.                                                                                       |
| `vp run check:coverage-attribution` | Prove source-map attribution remains monotonic and does not duplicate the bundle.                                                                                                  |
| `vp run test:coverage`              | Run the explicit source-attributed V8 diagnostic with shared release floors.                                                                                                       |
| `vp run test:coverage:merged`       | Merge unit V8 coverage with real Chromium V8 coverage and enforce the merged floors.                                                                                               |
| `vp run test:browser`               | Run Playwright against Chromium, Firefox, and WebKit.                                                                                                                              |
| `vp run test:package-contract`      | Pack and exercise the exact npm consumer contract.                                                                                                                                 |
| `vp run test:ethercalc-canary`      | Networked release-only canary against the pinned EtherCalc checkout.                                                                                                               |
| `vp pm pack --out <file.tgz>`       | Run `prepack` and create the candidate npm archive.                                                                                                                                |

For the local workbench, run `vp build` and then `vp dev`. The root page opens
the editable spreadsheet workbench and loads the tracked `dist/SocialCalc.js`;
rebuild with `vp build` after JavaScript source changes before using `vp dev`
again.

### Source and build model

The shipping implementation under `js/` is **global-script TypeScript**, not an
ES-module graph. All files share the factory-local `SocialCalc` namespace.
`build.ts` exports the Vite plugin configured by `vite.config.ts`, owns the
ordered source list, prefers `.ts` implementations, strips types with Oxc,
preserves license preambles, and wraps the result as UMD. Its wrapper strings
are inline because they are not standalone source modules.

Default `vp test` global setup builds `dist/SocialCalc.instrumented.js` from
the current source tree before workers start. The shared loader executes that
UMD through `vm.Script`; Istanbul collects its source counters and enforces
**100 / 100 / 100 / 100** statements, branches, functions, and lines across
all sixteen shipping modules and the twenty LemmaScript facades.

`vp run test:coverage` remains the explicit V8 diagnostic. Its build appends a
source-map reference to the generated UMD so V8 ranges can be attributed back
to `js/*.ts`; plain builds remove stale coverage maps and instrumented bundles.
The V8 and merged-browser thresholds live in `coverage-thresholds.mjs`:

- unit V8 global floors: **98 / 80 / 98 / 98**;
- merged unit + Chromium floors: **98 / 84 / 98 / 98**;
- per-file floors for the seven critical shipping sources listed there.

Bun runs the complete corpus through `bun run test:bun`, but Bun's native
coverage does not collect the `vm.Script` UMD and has no statement or branch
metrics. It is an execution-compatibility check, not the release coverage gate.

### Test architecture

Vitest files import from `vite-plus/test`. `test/helpers/socialcalc.ts` compiles
the generated UMD bundle once per isolated test worker and shares one SocialCalc
instance within that file. Default runs load the fresh instrumented UMD; explicit
`SOCIALCALC_COVERAGE=1` V8 runs load the plain UMD plus its sourcemap. Tests must
install and restore mutable state in their own hooks. Do not restore
cache-busting dynamic imports: Vite transforms each query as another copy of the
roughly 720 KB bundle and can exhaust worker memory.

Use the narrowest layer that proves the behavior:

- Pure helpers: direct unit tests.
- Sheet commands and undo/redo: `ScheduleSheetCommands` / `loadSocialCalc()`
  scenarios with observable cells, formulas, names, and status transitions.
- DOM behavior that the fake DOM models faithfully: Vitest UI helpers.
- Layout, native browser parsing, active-content safety, keyboard/mouse
  interaction, and normal/minified parity: Playwright.
- Cross-version compatibility: the pinned, offline
  `test/fixtures/oracle-3.0.8` fixture. Tests never fetch the oracle at runtime.
- Package delivery: the tarball-first package contract and EtherCalc canary.

The credibility guard scans tracked `test/**/*.test.ts` and
e2e `e2e/**/*.spec.ts`. A cleanup-only catch may contain comments only when the
comment gives a real explanation; a placeholder annotation is not an escape
hatch.

## Formula-reference compatibility

`core/formula-ref/kernel.bend` (emitted as `js/formula-ref-kernel.generated.js`)
decides reference rewrites for `OffsetFormulaCoords`, `AdjustFormulaCoords`,
and `ReplaceFormulaCoords`. `js/formula-ref.ts` is the TypeScript host
(tokenizing, `ROW_LIMIT` marshaling, and printing) and keeps A1 coordinate
algebra and `RewriteSheetNameInFormula`. The compatibility oracle is the pinned
`socialcalc@3.0.8` fixture and the test suite, unless a command-level
spreadsheet scenario proves a bug.

Required matrix for formula-reference changes:

```bash
vp build
vp test run test/core-generated.test.ts test/differential/reference-rewriting-generated.test.ts test/formula-rewrite-cases.test.ts test/formula-rewrite-regressions.test.ts
vp check
```

If you edit `core/formula-ref/`, run `vp run core:build` and `vp run core:check`
first (see [`core/README.md`](core/README.md)).

Compatibility rules:

- `$` markers lock copy/fill movement, not structural insert/delete.
- Sheet-qualified ranges intentionally keep `sheetref` sticky through `:`.
- The supported maximum column is `ZZ` (702); shifts past it become `#REF!`.
- Rectangular fills increment independently per row or column.
- Interactive fills must capture `range2` before clearing it.
- Delete undo restores changed named-reference definitions as well as formulas.
- Command behavior requires command-level tests; helper-only assertions are not
  sufficient evidence.

The primary fixtures and regressions are:

- `test/core-generated.test.ts`
- `test/differential/reference-rewriting-generated.test.ts`
- `test/fixtures/formula-rewrite-cases.json`
- `test/formula-rewrite-cases.test.ts`
- `test/formula-rewrite-regressions.test.ts`
- `test/command-boundary-regressions.test.ts`
- `test/filldown-persistence.test.ts`
- `test/sheet-coverage-b.test.ts`

## Formal verification

### Bend 2 kernels

Four pure algorithmic policy surfaces live in proved Bend 2 kernels under
`core/`, each with `kernel.bend`, `LAWS.bend`, and `PROOF.bend`:

| Core          | Host module(s)                      | Emitted global script                | Policy surface                                                                     |
| ------------- | ----------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------- |
| `formula-ref` | `js/formula-ref.ts`                 | `js/formula-ref-kernel.generated.js` | `OffsetFormulaCoords`, `AdjustFormulaCoords`, `ReplaceFormulaCoords` decisions     |
| `workday`     | `js/formula1.ts`                    | `js/workday-kernel.generated.js`     | `WORKDAY` / `NETWORKDAYS` stepping policies (with `WORKDAY_NAT_LIMIT` host guards) |
| `array-shape` | `js/formula1.ts`                    | `js/array-shape-kernel.generated.js` | Dynamic-array shape planning policies                                              |
| `spill-pivot` | `js/pivot.ts`, `js/socialcalc-3.ts` | `js/spill-pivot-kernel.generated.js` | Spill and pivot pure policies (with `pivotRectArgs`/`pivotOrderPair` host guards)  |

`vp run core:build` proves all four kernels with Bend 2.0.41, emits the
`js/*-kernel.generated.js` global scripts, and updates `core/core.lock.json`;
`vp run core:check` re-proves and verifies the emitted output. Both the Bend
and release workflows also check the emitted formula JS against Bend, check the
four kernels' 260 Bend declarations with AnTT (153 universally quantified laws,
36 finite-domain enumerations, and 71 concrete worked examples — see
[core/README.md](core/README.md#independent-checks)), run the host
adapter-mutant gate (`vp run check:adapter-mutants`), and require two named
kernel mutation refutations.

### LemmaScript facades (sampled against the shipping bundle)

`lsc` 0.5.13 extracts top-level `function` declarations without `export`, but
silently skips function expressions assigned to a property (`F.name = function`),
which is how shipping `js/*.ts` files attach APIs. The 20 files listed in
`LemmaScript-files.txt` (`lemma/*.ts`) are standalone facades that are neither
bundled into `dist/SocialCalc.js` nor published to npm. Dafny and Lean check
specifications of those standalone facades only; Vitest compares them with
`dist/SocialCalc.js` by **sampled testing**, not by formal proof. Nothing in
that sampled comparison proves equivalence with the shipping bundle, DOM, or
command system.

| Command                     | Purpose                                                             |
| --------------------------- | ------------------------------------------------------------------- |
| `vp run verify:dafny:gen`   | Generate `.dfy.gen` models.                                         |
| `vp run verify:dafny:regen` | Three-way merge regenerated models into proof-bearing `.dfy` files. |
| `vp run verify:dafny`       | Check all manifest facades with Dafny.                              |
| `vp run verify:lean`        | Generate Lean artifacts and assert the required set is non-empty.   |
| `vp run verify:lean:build`  | Run `lake build`; requires sibling repositories and solvers.        |
| `vp run verify:both`        | Dafny check plus Lean generation smoke; not a full Lake build.      |

Hand-maintained artifacts are `lemma/*.ts`, `lemma/*.dfy`,
`lemma/*.proof.lean`, and `lemma/a1.spec.lean`. Files ending in `.dfy.gen`,
`.types.lean`, and `.def.lean` are generated. Do not copy generated Dafny files
over proof-bearing models; use the regeneration command so proof bodies survive.

## Mutation testing

Stryker mutates all sixteen shipping modules with no mutator exclusions.
String, regex, CSS, and format-table mutations remain observable behavior and
are scored rather than filtered.

Stryker builds one all-mutant UMD in each sandbox. The native Vitest runner
keeps isolated workers alive and uses per-test coverage for runtime mutants.
`formatnumber2.ts` and `socialcalcconstants.ts` use isolated command runs so
each active mutant re-evaluates their top-level tables and defaults in a fresh
test process without rebuilding or racing on the bundle. Because shipping
sources are concatenated into a `vm.Script` bundle, source-to-test selection
comes from `stryker-file.mjs`, not Vitest's import graph.

In mutation runs only, Vitest tries the selected spreadsheet-control
constructor, sheet static-table, or formula metadata contract before the
heavier suites. The sequencer changes order without dropping tests.

Modes:

- `MUTATE_SCOPE=critical vp run mutate`: PR gate for `formula-parse.ts`,
  `formula-operand.ts`, and `formula-ref.ts` against a deterministic test set.
- `MUTATE_TARGET=js/<module>.ts vp run mutate`: one module with its owned tests.
- `vp run mutate:all`: fresh local measurement. It clears prior leg reports
  and incremental caches, runs the CI matrix sequentially, then applies the
  release gate to this run's reports.
- `vp run mutate:file js/<module>.ts [start-end]`: sandboxed local iteration.
  A line-range run writes to `<module>-partial`, uses an exact-range cache,
  disables the full-module break floor, and cannot be release evidence.
- `vp run mutate:release-gate`: check existing reports against the registered
  module baselines without running mutants.

CI runs the same 29 legs, up to 20 at once. Its release gate accepts only
artifacts from that `run_attempt`, merges shards per module, and matches the
scored mutant identities against whole-file instrumentation. The
[shard cuts](AGENTS.md#release-shards) and scheduling estimates do not measure
a score or wall time; a new release result requires a fresh full candidate run.

Registered baselines (from `stryker-mutation-baseline.json`,
exact-module measurements from 2026-07-14 through 2026-12-27):

| Module                            |   Score | Floor | Mutants | Measured   |
| --------------------------------- | ------: | ----: | ------: | ---------- |
| `socialcalcconstants.ts`          | 100.00% |   100 |     679 | 2026-07-14 |
| `formula-parse.ts`                |  97.80% |    97 |     636 | 2026-07-14 |
| `formula-ref.ts`                  |  95.15% |    95 |     515 | 2026-12-27 |
| `formula-operand.ts`              |  94.36% |    94 |     337 | 2026-07-14 |
| `formatnumber2.ts`                |  93.86% |    93 |   1,433 | 2026-12-27 |
| `socialcalcdatavalidation.ts`     |  91.62% |    91 |     358 | 2026-12-27 |
| `workbook.ts`                     |  82.21% |    82 |     680 | 2026-12-27 |
| `workbook-ui.ts`                  |  80.69% |    80 |     233 | 2026-12-27 |
| `formula1.ts`                     |  78.11% |    78 |  13,766 | 2026-07-23 |
| `pivot.ts`                        |  76.17% |    76 |   1,192 | 2026-12-27 |
| `socialcalcviewer.ts`             |  72.16% |    72 |     388 | 2026-12-27 |
| `socialcalcpopup.ts`              |  61.90% |    61 |     937 | 2026-07-14 |
| `socialcalc-3.ts`                 |  57.39% |    57 |   7,273 | 2026-07-14 |
| `chart.ts`                        |  56.81% |    56 |   1,218 | 2026-07-19 |
| `socialcalcspreadsheetcontrol.ts` |  53.80% |    53 |   2,987 | 2026-07-14 |
| `socialcalctableeditor.ts`        |  45.28% |    45 |   5,711 | 2026-07-14 |

The corrected build-once lifecycle initially invalidated the prior
`formula1.ts` floor of 95: its 2026-07-14 exact report scored 61.44% under a
narrower owned-test map. On 2026-07-23 an expanded ownership map remeasured the
full module at 78.11% (13,766 mutants) from two complementary line-range shards
with no survivors filtered or dispositioned away; the floor ratchets to 78.

Floors are the integer floor of a real isolated measurement. `minimumMutants`
pins each report's complete-module denominator, so a narrowed report cannot
pass. These are honest ratchets, not claims that low scores are desirable.
Reports live under `reports/mutation/<scope>/`. Equivalent critical mutants
require explicit, source-specific proofs in `stryker-mutation-disposition.json`;
the registry is not an exclusion list.

## Release process

A push of `v<package.json version>` starts five independent gates in
`.github/workflows/release.yml`:

1. core typecheck/lint/build/test/credibility/formal/audit checks;
2. merged coverage;
3. full sixteen-module mutation testing (29 matrix legs);
4. Chromium/Firefox/WebKit Playwright tests; and
5. the pinned EtherCalc candidate-tarball canary.

Packaging waits for all five, reruns the package contract, packs twice, rejects
non-deterministic archives, and records SHA-256 plus npm integrity for one exact
artifact. A tag push **does not publish**.

To publish, select **the same tag** for a manual `release.yml` dispatch. Set
`confirm` to exactly `PUBLISH` and `candidate_run_id` to the Actions run ID of
the successful **tag push**. Leaving both inputs blank validates again but
produces no promotable candidate. Eligibility starts with the first tag that
contains this protocol; it does not apply retroactively. Finish promotion
before the earliest full-matrix report expires (30-day retention), even though
the release artifact is retained for 90 days.

Review the read-only `preflight` summary before approving `npm-publish`.
Preflight checks that all required jobs succeeded in one `run_attempt` and
that the candidate and every mutation report came from that attempt. A partial
rerun cannot reuse earlier legs. It downloads the full ZIP, checks its digest
and entries, verifies the manifest against the tarball bytes, and checks the
packed name and version. A wrong repository, workflow, tag or commit, a skipped gate, or
missing, expired or ambiguous evidence stops promotion without repacking.

After approval, the job verifies a fresh download against the approved identity
and tarball SHA-256 before staging the draft. Before npm Trusted Publishing
(OIDC, no stored token), it rechecks the live tag and GitHub's stored SHA-256
for the raw `.tgz` and manifest; matching unpacked contents alone is not enough.
It then verifies release immutability and checks npm's `latest` metadata every
30 seconds for 15 minutes before the first registry install. If propagation
takes longer, do not publish again. Once `npm view socialcalc version` shows
the new version, run `node scripts/verify-registry-smoke.mjs <version>`.
The workflow header lists the required repository and npm settings.

The blocking audit rejects high/critical findings (currently 0 high, 0
critical). Nine accepted moderate, development-only advisories across five
packages (`uuid`, `minimatch`, `qs`, `semver`, `postcss`) are documented with
owners and expiry conditions in `docs/security-disposition.json`; no advisory
package is included in the npm tarball.

## Licensing

The aggregate package license is
`(CPAL-1.0 AND Artistic-2.0 AND MPL-2.0 AND Apache-2.0)`.
File headers remain authoritative.

### Common Public Attribution License 1.0

- `socialcalcspreadsheetcontrol.ts`
- `socialcalctableeditor.ts`
- `socialcalcviewer.ts`

### Artistic License 2.0

- `formatnumber2.ts`
- `formula-parse.ts`
- `formula-operand.ts`
- `formula-ref.ts`
- `formula1.ts`
- `socialcalc-3.ts`
- `socialcalcconstants.ts`
- `socialcalcpopup.ts`

### Mozilla Public License 2.0

- `images/sc_*.png`

### Apache License 2.0

- `js/formula-ref-kernel.generated.js`
- `js/workday-kernel.generated.js`
- `js/array-shape-kernel.generated.js`
- `js/spill-pivot-kernel.generated.js`

(runtime helper functions emitted by
[Bend](https://github.com/bendlang/bend) 2.0.41, bundled into
`dist/SocialCalc.js` and `dist/SocialCalc.min.js`; Copyright 2026
HigherOrderCO; see `LICENSE.txt` and `LEGAL.txt`)
