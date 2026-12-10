# Upgrade interactions

The landmines a version bump in this repo can step on. The impact brief (`RUNBOOK.md`) checks every Renovate PR against
this file; when an upgrade goes sideways for a reason not listed here, add the entry.

## 1. The devcontainer image is built in skyltmax/infra; Renovate bumps the pin here

`.devcontainer/docker-compose.yml` points at `harbor.signmax.cloud/library/devcontainer` with bare `<N>` build-counter
tags built in skyltmax/infra. Renovate tracks the pin (regex versioning, `<N>` captured as `patch` so a rebuild is not
major-gated); three things stay manual on an image PR:

- bump `CHANGELOG_DISPLAYED_<N>` in `.devcontainer/boot.sh`, or the new image's changelog never prints;
- on a Ruby change, bump `GEMS_ALREADY_RESET_<N>` too — the `/usr/local/bundle` volume outlives the image, and gems
  built against the old Ruby must be wiped;
- the version choice originates in infra: a stale image is fixed by an infra build, not a pin edit here.

## 2. peerDependencies are the consumer contract

`oxlint ^1.97.0`, `oxfmt ^0.82.0` and `tsrs >=7.1.0-rc.1 <7.2.0` are the whole peer surface. Renovate widens peer ranges
instead of bumping them, so in-range releases raise no PR — they arrive only through `lockFileMaintenance` — and an
out-of-range release surfaces as a widen on the same branch as the root + fixture pin bumps. A caret on a 0.x version
locks the minor, so **every oxfmt minor is a widen PR**: oxfmt is pre-1.0 and a minor can change formatting output.

`typescript` is deliberately **not** a peer (§12): the supported compiler (7.1) is documented in the README and
exercised by the fixture instead. `tsrs` is a peer, not a dependency, because oxlint finds it through the consumer's
`node_modules/.bin` (§13), and its range tracks the TypeScript minor it ports.

**Raising a floor or narrowing a range is a breaking change of this package** (2.0.0 shipped one as a major with
`feat!:` entries), never routine maintenance. A peer-CLI major is only mergeable once the JS plugins still load under it
(§3) — the widen PR carries just the CLI and CI decides.

## 3. The rule list is the product, and oxlint.js names every rule

`oxlint.js` lists each rule by name with its severity and options. Nothing is read from a plugin's preset at runtime, so
a plugin's preset changing upstream changes nothing here until someone ports it — and a renamed or removed **rule** is
the failure mode: oxlint refuses the whole config (`Failed to parse oxlint configuration file`), so every consumer's
`oxlint` exits before linting. The same happens when an oxlint release drops a rule **option** the config passes (4.x's
`fixable` and `includeRoles` were both rejected during the 5.0 migration). `pnpm lint` here is the cheap check.

The rules come from two places:

| source                                           | rules                                                                        |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| oxlint native (versioned with the `oxlint` peer) | ESLint core, `typescript/*`, `react/*`, `jsx-a11y/*`, `import/*`, `vitest/*` |
| JS plugins (exact pins in `dependencies`)        | `@eslint-react/*`, `testing-library/*`, `jest-dom/*`                         |

The native rules port typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-jsx-a11y-x, eslint-plugin-import-x and
@vitest/eslint-plugin; the comments in `oxlint.js` name which preset each block reproduces. A port can differ from its
source in defaults or options; check a port's rule page against the original before trusting that a 4.x behaviour
carried over.

**A JS plugin that fails to load does not fail the run.** oxlint reports an empty `0:0` warning for the file and drops
every JS-plugin diagnostic in it, including other plugins'. The cause in the 5.0 migration was one rule calling
typescript-eslint's `getParserServices` — oxlint gives JS plugins no type information, which is why
`@eslint-react/no-leaked-conditional-rendering` is off and type-aware JS plugin rules can never be enabled. The `ci.yml`
fixture job asserts one diagnostic per JS plugin, so a silently dead plugin fails CI; `tests/configs.test.js` asserts
the roster and that each path imports.

Each plugin arrives in its own PR for every update type — deliberately no group: each can only break on its own. On an
`oxlint` bump, read the changelog for renamed rules and options; on a JS plugin bump, check it still loads under the
`eslint` pinned in `dependencies` (the plugins peer on it) and under TypeScript 6 (§12).

## 4. JS plugins are resolved from this package, not the consumer

`oxlint.js` passes each JS plugin as an absolute path (`fileURLToPath(import.meta.resolve(…))`) anchored on this
package. oxlint resolves a bare `jsPlugins` name from the consumer's config file, where these packages are not
installed, and fails with `Cannot find module` — the same phantom-dependency problem 2.0.0 removed for Prettier plugins.
`tests/configs.test.js` asserts every entry is an absolute, existing, importable path.

Two copies of this package in one lint run register the same plugin name twice
(`Plugin name '@eslint-react' is already registered`). That is why the root `lint` script passes
`--config oxlint.config.ts`: without it oxlint also loads `fixture/oxlint.config.ts`, whose `@signmax/config` is a
separate `file:..` copy. A consumer monorepo resolving one version for every workspace has one copy; two versions side
by side would hit the same error.

oxfmt needs no plugins. Its `ignorePatterns` (the pnpm manifests, formerly the vendored `ignored` Prettier parser)
resolve from the directory of the config file oxfmt loads, which is the consumer's, so a spread shared object works.
Tailwind sorting is built into oxfmt; a consumer on Tailwind 4 with custom tokens sets `sortTailwindcss.stylesheet`, and
with it set, ds9 classes sorted identically to prettier-plugin-tailwindcss in phase-1 trials.

Both tools also pick up nested config files, and a nested oxfmt config wins over the root's `ignorePatterns`: a plain
`oxfmt` at the root formats `fixture/` with `fixture/oxfmt.config.ts` and erases its deliberate formatting errors. The
root `format` script therefore passes `--config oxfmt.config.ts` too, which turns nested lookup off.

The Oxc VS Code extension (devcontainer build 42 onwards) discovers nested configs the same way and fails with the same
`already registered` error in its output channel. `.devcontainer/devcontainer.json` sets `oxc.configPath` and
`oxc.fmt.configPath` to the root configs, the editor's equivalent of the two `--config` flags; change them together. Two
traps: the Coder template merges `customizations.vscode.settings` into the machine settings with a strict JSON parser,
so a comment anywhere in `devcontainer.json` silently skips the merge (`devcontainer.json unreadable` in
`/tmp/coder-script-*.log`); and the paths stay relative, because extension 1.64.2 hands `${workspaceFolder}` to the
language server unexpanded.

## 5. Merging ≠ releasing, and one release is two artifacts

A merged PR only changes `main`. Consumers get it when a GitHub Release is cut: `release.yml` publishes
`@signmax/config` to npm **and** `skyltmax_config` to RubyGems; `ci.yml`'s `version-sync` job keeps `package.json` and
`lib/skyltmax_config/version.rb` equal, and `release.yml` verifies both match the tag. Renovate touches neither version,
so:

- keep `CHANGELOG.md` → `### Unreleased` current as PRs merge (hand-maintained — which is also why dependency commits
  are `chore(deps):`, leaving `fix:` to mean a config behaviour fix);
- a bump that changes lint/format output for consumers is a release note, not silent maintenance;
- validate risky batches with a prerelease: tag `v<base>-<pre>.<n>` → npm `canary` dist-tag + prerelease gem, try in a
  consumer, then release stable.

## 6. The gemspec is invisible to Renovate

The bundler manager only reads `Gemfile` — it has no gemspec support — so the gemspec's floors
(`rubocop >= 1.84.2, < 2`, `rubocop-performance >= 1.26.0, < 2`, `rubocop-rails >= 2.33.0, < 3`, `rake ~> 13.0`) are
tracked by nothing. The Gemfile's own entries are version-less, and with the blanket `rangeStrategy: replace` there is
nothing to rewrite, so no individual gem PRs exist at all.

The only Renovate path for the Ruby side is the weekly `lockFileMaintenance` PR (`bundler lock --update` — a full
re-resolution including the `gemspec` directive): every gem moves within its declared range, and the constraints
themselves never move except by hand. Consequences:

- **rubocop 2.0 will never open a PR.** The `< 2` caps hold silently — watch rubocop releases yourself, or the gem
  quietly caps consumers out of the next major.
- **Floors are the consumer contract.** Raise one deliberately — when the configs reference a cop the floor version
  lacks, or to force a bugfix onto consumers (0.0.14/0.0.15 did, over rubocop#14867) — and put it in the CHANGELOG: it
  forces every consumer to upgrade.
- `NewCops: disable` keeps new cops inert, so a rubocop bump in the lock-maintenance PR is about behaviour changes to
  existing cops; `bundle exec rubocop` in CI is the check. Review that PR's `Gemfile.lock` diff — all gem movement hides
  there.
- If a **versioned** Gemfile entry is ever added, per-gem PRs return and the rubocop set must move together (extensions
  pin their own rubocop floors). Re-add
  `{ matchManagers: ["bundler"], matchPackageNames: ["rubocop", "rubocop-performance", "rubocop-rails"], groupName: "rubocop stack" }`.

## 7. The fixture is a second workspace root whose pins must match the root's

`fixture/` has its own `pnpm-workspace.yaml`, lockfile and `allowBuilds`; it consumes this package as `file:..` (skipped
by Renovate) and pins `oxlint`, `oxfmt` and `tsrs` at the same exact versions as the root, plus `typescript` at the 7.1
version the root's `typescript7` alias resolves (§12). The `ci.yml` fixture job asserts specific lint/type errors are
still reported, so pin drift means CI verifies a different toolchain than the one the package ships against.

`file:..` is materialized as a **snapshot copy**, not a live symlink: after changing anything in the root package, run
`pnpm install` in `fixture/` before its checks mean anything locally (CI installs fresh, so it always sees the change).

Renovate updates a dependency across every file it appears in on one branch (per update type), so a toolchain PR touches
both `package.json` files with no rule needed. The lockfiles are a different story: the fixture lockfile snapshots the
root's entire dependency tree through `file:..`, which Renovate skips, so a bump that only touches the root
`package.json` (any roster dependency) leaves `fixture/pnpm-lock.yaml` stale. pnpm ≤11 tolerated that; pnpm 12's frozen
install rejects it (`local dependency "@signmax/config" at ".." is outdated` — PR #57). A `postUpgradeTasks` rule in
`renovate.json5` re-runs `pnpm install --lockfile-only` in the root and in `fixture/` on every npm branch. Its commands
only run if they match `allowedCommands` in the CE server config (skyltmax/infra `terraform/main/renovate.tf`); a
mismatch surfaces as an artifact error on the PR, and the fallback is the same two commands run by hand on the branch.
Check both lockfiles on every npm PR either way; `fixture/` is excluded from the root's `oxlint.config.ts` and
`oxfmt.config.ts` and easy to forget.

The same rule also covers pnpm's `packageManagerDependencies` document (the first YAML document in both lockfiles,
pinning pnpm itself). Renovate's lockfile-maintenance run has been dropping it (PR #59; the pnpm 12 bump in #56 arrived
without it too), and CI's frozen install then fails with `ERR_PNPM_FROZEN_LOCKFILE_WITH_OUTDATED_LOCKFILE`. A local
`pnpm install --lockfile-only` writes it back, even from a deleted lockfile with Renovate's exact flags, so the cause
lives in Renovate's runtime and is not yet identified. If a lockfile-maintenance PR still arrives without it, the
post-upgrade task did not repair it. The fixture's expected errors are _deliberate failures_: a plugin bump that stops
reporting one fails CI, and the fix is usually the fixture source, not the dependency.

## 8. pnpm build-script allowlist

Both `pnpm-workspace.yaml` files carry `allowBuilds` — the allowlist of packages whose install scripts may run; pnpm
fails the install otherwise. A bump that introduces or renames a build-script dependency must update the allowlist in
the same PR.

## 9. CI toolchain versions in `with:` blocks are tracked, and need a cross-check

The github-actions manager extracts `with:` values as depType `uses-with` — `node-version: "24"` and
`ruby-version: "4.0"` — and raises ordinary bump PRs for them. (pnpm is not among them: pnpm/action-setup carries no
`version` input and reads the `packageManager` field, which Renovate tracks as a normal npm dep — §10.) Both mirror
something owned elsewhere: the devcontainer image (§1) provides the local toolchain, and `engines.node` is the floor
consumers must satisfy. The brief's question is "does this match what the image ships?".

`ruby-version` stays at minor precision on purpose: `"4.0"` makes ruby/setup-ruby install the latest 4.0.x, so CI floats
patches with the image instead of pinning one — `renovate.json5` disables patch updates for it (Renovate would rewrite
it to `4.0.6`). A minor still PRs, proposed as a full version; trim it back to `X.Y` on the branch.

An `engines` floor-raise only ever surfaces as a major (in-range releases satisfy the range), so it queues on the
dashboard; raising it drops consumers on older Node and is a breaking release. Untracked entirely: `TargetRubyVersion`
in `rubocop.yml`, `TargetRailsVersion` in `rubocop.rails.yml`, `required_ruby_version` in the gemspec — hand-edit these
consumer-facing claims when the floor moves.

## 10. Renovate's settle time does not govern lockfile maintenance — pnpm's does

Renovate's `minimumReleaseAge` only filters the update candidates Renovate itself proposes. Lockfile maintenance is
performed by the package manager, so the weekly PR can pull a transitive published hours ago — and pnpm's own
supply-chain check (24h `minimumReleaseAge` by default in v11, re-applied to every lockfile entry on install) then fails
CI on it. PR #22 was exactly this: the worker resolved `get-tsconfig@4.14.2` at ~21h old, and both pnpm jobs died with
`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`. That class of failure is transient (entries only age), but the fix is to
enforce the policy where resolution happens:

- both `pnpm-workspace.yaml` files set `minimumReleaseAge: 4320` (3 days, matching Renovate's npm settle) — any pnpm ≥11
  resolving this workspace, including Renovate's worker, refuses younger versions outright;
- `trustLockfile: true` skips re-verification of committed entries on install — entries resolved before the policy can
  be younger than the cutoff, and every commit lands via a reviewed PR, so the lockfile is the trusted base;
- `packageManager: "pnpm@<version>"` in both `package.json` files pins the resolver: CI's pnpm/action-setup reads it (no
  `version` input — the action errors when both disagree) and Renovate's worker installs it, so the same pnpm applies
  the same policy everywhere. Renovate tracks the field as an ordinary npm dep; keep the two copies on one branch like
  every other root+fixture pair (§7).

Consequence to remember: a release younger than 3 days is invisible to the whole pipeline — Renovate won't propose it
and pnpm won't resolve it. For a deliberate early adoption (e.g. an urgent fix), add a temporary
`minimumReleaseAgeExclude` entry rather than lowering the global cutoff.

## 11. Abandonment flags are a prompt, and each one of ours has a standing verdict

**5.0.0 removed ESLint and Prettier.** The `eslint-plugin-jsx-a11y` and `eslint-plugin-react` verdicts below are
history: oxlint's native `jsx-a11y/*` and `react/*` rules replaced `eslint-plugin-jsx-a11y-x` and
`eslint-plugin-react-hooks`, and `@eslint-react` continues as a JS plugin (§3). The notes on how `eslint.js` wired them
describe 4.x.

The dashboard's **Abandoned Dependencies** list is release-inactivity detection (`abandonmentThreshold`, 1 year), not a
deprecation notice: nothing is wrong with the installed version, and npm carries no notice for any of these. Re-check a
flag with the registry and the upstream default branch, not the flag itself:

```sh
npm view <pkg> time.modified dist-tags versions            # was there a release, or only commits?
gh api repos/<owner>/<repo>/compare/<latest-tag>...HEAD -q .ahead_by
```

Verdicts as of 2026-08-17 (`eslint-plugin-jsx-a11y` and `@total-typescript/ts-reset` revisited 2026-11-11), one per
flagged package. None is a _keep_ any more, so `renovate.json5` mutes nothing; a future settled _keep_ gets a 10-year
`abandonmentThreshold` entry there so the next genuinely new flag stays visible.

| package                      | upstream state                                                      | verdict                       |
| ---------------------------- | ------------------------------------------------------------------- | ----------------------------- |
| `prettier-plugin-ignored`    | 1 release ever (2024-08-30), 3 stars, single maintainer, 20 LOC     | **vendored**, dependency gone |
| `@total-typescript/ts-reset` | 0.7.0 on `main`, publish failed 2026-04-01; npm stuck at 0.6.1      | **vendored** in 4.0.0         |
| `eslint-plugin-jsx-a11y`     | 2 years, eslint-10 PRs (#1079, #1081) unreviewed since 2026-02      | **replaced** in 4.0.0         |
| `eslint-plugin-react`        | 16 months, 38 unreleased commits incl. the eslint-10 fix we shimmed | **replaced** in 3.0.0         |

**`@total-typescript/ts-reset` — vendored as `ts-reset.d.ts` in 4.0.0.** The 2026-08-17 _keep_ rested on "stale, not
obsolete": types-only, zero runtime, and every augmentation still changed behaviour on TS 6.0.3. That stopped holding
once 0.6.1 was shown to ship a bug upstream had already fixed: its `promise-catch` overload makes `.catch()`/`.then()`
on a `Promise<A> | Promise<B>` union a hard TS2349 error (ts-reset#209), reproduced against TS 6.0.3. 0.7.0 drops it
from `recommended`, but the 2026-04-01 npm publish failed and nothing has shipped since — so the fix only reaches
consumers by vendoring. What the vendored file is, and what a future edit has to preserve:

- **source**: upstream `src/entrypoints/` at commit `81b3b26` (0.7.0), the `/dom` set — `recommended` + `storage` +
  `clone-node` — with every declaration verified identical to upstream after normalising formatting, except the one
  deviation below. The MIT notice is in the file header.
- **deviation (4.0.1)**: `filter-boolean` returns `NoInfer<NonFalsy<S>>[]`, not upstream's `NonFalsy<NoInfer<S>>[]`.
  4.0.0 shipped upstream's verbatim and it broke `.filter(Boolean)` narrowing for every object element type: TS keeps
  the `NoInfer` wrapper on object types, so `NonFalsy` never distributes — `(Obj | null)[]` stayed
  `NoInfer<Obj | null>[]`, correct inline arguments and generic `(U | null)[]` were rejected, and only primitive unions
  narrowed. The 4.0.0 test missed it because it only asserted a primitive union. Of the candidates probed on TS 5.9.3
  and 6.0.3, only the outer `NoInfer` passes all of: object/mixed/readonly/generic narrowing, the #233 inline check,
  correct inline arguments, union-of-arrays with a normal predicate, and generic consumers (`takeFirst(xs.filter(…))`).
  0.6.1's `NonFalsy<S>` brings #233 back; a non-generic `NonFalsy<T>` breaks `.filter(x => …)` on `string[] | number[]`.
  Cosmetic cost: hovers read `NoInfer<Obj>[]`. Re-check this if upstream ever changes its signature.
- **left out**: `promise-catch` (above) and the new 0.7.0 `map-groupby`/`object-groupby`. Those two declare
  `Map.groupBy`/`Object.groupBy` outright, so under `typescript.json`'s ES2022 lib they typecheck instead of reporting
  TS2550 — they would widen the target check, not refine a type.
- **a global script**: no top-level `import`/`export`, or the interface merges stop reaching the lib types. `reset.d.ts`
  pulls it in with `/// <reference path>`, which resolves relative to the file, so it needs no `exports` entry;
  `files: ["*.d.ts"]` ships it, and `npm pack --dry-run` is the check if that list is ever narrowed (same as §4).
- **`tests/reset.types.ts`** asserts each vendored behaviour plus both exclusions, under `pnpm typecheck` — for
  `filter-boolean`, object, mixed, readonly and generic element types as well as primitives; it fails against both the
  4.0.0 and the 0.6.1 signature. Caveat: the root `tsconfig.json` includes `**/*.ts`, so the repo typecheck loads
  `ts-reset.d.ts` directly, not through `reset.d.ts`; the reference path itself was verified once from a packed tarball
  in a consumer project.
- **way back**: if upstream publishes again, swap the reference for `import "@total-typescript/ts-reset/dom"` and
  re-check `promise-catch`/groupBy membership in that release's `/dom`.

**`eslint-plugin-jsx-a11y` — replaced by `eslint-plugin-jsx-a11y-x` in 4.0.0.** The 2026-08-17 _keep_ rested on the
rules still running under eslint 10 with only stale peer metadata. By 2026-11-11 the last release (6.10.2) was two years
old, the last push was dev-dep pins (2026-01-06), and two passing eslint-10 PRs had gone nine months without a
maintainer reply — no fix was coming. The fork lives under `eslint-community` (moved from `es-tooling`), peers
`^9 || ^10`, and replaces the ljharb polyfill tree with plain deps (~100 fewer packages for consumers). Before the swap,
0.2.0 was probed against 6.10.2 under eslint 10.14.0: `recommended` is the same 34 rules with identical severities and
options, and a 20-violation sample produced the same 24 reports at the same positions (only message wording and doc URLs
differ). What a future bump has to preserve:

- **`configs.recommended`, not `flatConfigs.recommended`**, and the config carries no `files` key — it is scoped to
  `**/*.tsx`/`**/*.jsx` at the call site in `eslint.js`.
- **the plugin key is `jsx-a11y-x`**, so rule IDs and the `settings` key are `jsx-a11y-x/…` / `"jsx-a11y-x"`. Consumers'
  `jsx-a11y/` disable comments and rule overrides broke with 4.0.0 (`docs/migrations/4.0.0.md`).
- **`accessible-emoji`, `label-has-for` and `no-onchange` do not exist** in the fork (all deprecated upstream, none in
  `recommended`).
- **unreleased on the fork's `main` after 0.2.0**: rules with fixed options start rejecting unknown properties (#108),
  so the bump that carries it can break consumers passing stray options to `jsx-a11y-x/*` rules.
- `fixture/src/ui/avatar.tsx` carries one deliberate violation, and the `ci.yml` fixture job asserts
  `jsx-a11y-x/alt-text` is reported.

`@htmlacademy/eslint-plugin-jsx-a11y` (single release, 0 stars) was not a candidate. Moving a11y linting to another
linter (oxlint, Biome) remains the only other option, and is not a dependency decision.

**`eslint-plugin-react` — replaced by `@eslint-react/eslint-plugin` in 3.0.0** (#36). Rule IDs changed, so consumers'
inline `eslint-disable` comments break: it shipped as `feat!:`, never as a Renovate PR. How `eslint.js` wires it, and
what a future bump has to preserve:

- **the configs carry no `files` key**, so each one is scoped at the call site. `**/*.ts?(x)` gets
  `recommended-type-checked`, `**/*.jsx` gets `recommended` — the difference is `no-leaked-conditional-rendering`, the
  one rule needing type information, and `projectService` is only wired for `**/*.ts?(x)`. **`.jsx` therefore has no
  leaked-render check**; wiring `projectService` for `.jsx` would mean requiring `allowJs` from every consumer.
- **one plugin key, `@eslint-react`**, for all six rule families — the `dom-`, `web-api-`, `jsx-` and
  `naming-convention-` prefixes are rule-name prefixes, not separate plugins. The roster test asserts that single key.
- **`rules-of-hooks` and `exhaustive-deps` are turned `OFF`** because `eslint-plugin-react-hooks` (React's own, still
  actively released) owns them here; both enabled reports the same line twice. Ignore
  `disable-conflict-eslint-plugin- react-hooks` — it disables the wrong side, silencing react-hooks in favour of
  eslint-react.
- **three rules are enabled by hand** because `recommended` omits them: `dom-no-missing-button-type`,
  `dom-no-unknown-property`, `dom-no-unsafe-target-blank`. A version that finally folds them into `recommended` makes
  those lines redundant, not wrong.
- **the rule count roughly tripled** (~22 → 65+): `recommended` brings the React-correctness set the old config never
  had (`purity`, `set-state-in-render`, `static-components`, `use-memo`, `web-api-no-leaked-*`, `naming-convention-*`).
  Consumer noise from those is a config decision, not a bug in the swap.
- **gone with no replacement:** `jsx-boolean-value`, `no-unescaped-entities`, `require-render-return`, and the
  `formComponents`/`linkComponents` settings — nothing else read them, so custom `<Link>` components are no longer
  checked for unsafe `target="_blank"`. `prop-types` is absent by design, which matched our `OFF`.
- `fixture/src/ui/card.tsx` carries one deliberate violation per migrated rule, and the `ci.yml` fixture job asserts
  both a plain rule and the type-aware one — that pair is what proves the parser-services wiring above.

## 12. Two TypeScripts: a private 6.0 for the JS plugins, 7.1 everywhere else

TypeScript 7 has no classic compiler API. `@eslint-react` (and typescript-eslint's utils under it and under
eslint-plugin-testing-library) reads that API when it loads — with 7.1 as the only `typescript` installed it fails with
`Cannot read properties of undefined (reading 'Intrinsic')`. So this package ships

- **`"typescript": "npm:@typescript/typescript6@6.0.2"` in `dependencies`.** pnpm resolves the JS plugins' `typescript`
  peer from their parent, which is this package, so they get 6.0 while the consumer's own `tsc` is 7.1. Verified in a
  consumer-shaped tree: plugin loads, consumer `tsc -v` is 7.1.1-rc.
- **no `typescript` peer.** pnpm treats a name listed in both `dependencies` and `peerDependencies` as a peer, which
  would hand the plugins the consumer's 7.1 again.
- **`"typescript7": "npm:typescript@7.1.1-rc"` in `devDependencies`** for this repo's own `tsc` (the compat package's
  binary is `tsc6`, so `tsc` is 7.1). Not named `@typescript/native`: typescript-eslint has an optional peer of that
  name, which pnpm would satisfy with it.

`@typescript/typescript6` trails (6.0.2 vs 6.0.3), and Renovate sees an aliased dependency as the target package
(`packageName` `@typescript/typescript6`, `depName` `typescript`). `renovate.json5` gives it its own branch and holds
every update for Dependency Dashboard approval, because each bump changes the compiler the JS plugins load in every
consumer. The 7.1 side (`typescript7`, the fixture's `typescript`, both `tsrs` pins) is one group, and a new TypeScript
minor there waits for approval too: it moves the supported compiler and widens the `tsrs` peer, a breaking release (§2).
Rules for the fixture's `typescript` match by file, since the root's `typescript` is the 6.0 alias. Drop the alias once
`@eslint-react` and the typescript-eslint utils load against TypeScript 7's API, and then restore a `typescript` peer.

## 13. oxlint and oxfmt behaviours that bite

Found during the 5.0 migration; each is either encoded in `oxlint.js` or asserted by a test.

- **Extglobs silently match nothing.** `**/*.ts?(x)` in an override applies to no file. Use brace globs; a test rejects
  extglob syntax in `oxlint.js`.
- **Override options need the plugin enabled.** A rule's options in an override are ignored unless that override or the
  top level enables the rule's plugin. `oxlint.js` enables every plugin at the top level so consumers' own overrides
  (`assertFunctionNames`, `maxArgs`) take effect; a test asserts no override enables plugins.
- **`no-restricted-imports` and `@typescript-eslint/no-restricted-imports` are one rule.** A consumer setting both keeps
  only the later one.
- **tsrs must be in the consumer's `node_modules/.bin`.** oxlint finds the type-aware executable (`tsrs-lint` or
  `tsgolint`) there or through `OXLINT_TSGOLINT_PATH`; it cannot come from this package's dependencies.
- **`typeAware` in an extended config works.** The docs say root config only; `extends` merges it into the root, and the
  fixture's `no-floating-promises` assertion proves it.
- **`@oxlint/migrate` output does not load as-is**: it emits options oxlint rejects, keeps extglobs and drops `ignores`
  inside entries instead of writing `excludeFiles`. Port by hand.
- **oxfmt sorts `package.json` by default** (`sortPackageJson: false` here) and has no regex Tailwind attributes.
