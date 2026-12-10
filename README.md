# 👮 Skyltmax Config

[![CI](https://github.com/skyltmax/config/actions/workflows/ci.yml/badge.svg)](https://github.com/skyltmax/config/actions/workflows/ci.yml)

**Reasonable oxlint, oxfmt, TypeScript, and Rubocop configs.**

Based on <a href="https://github.com/epicweb-dev/config">@epic-web/config</a>.

## Installation

### JavaScript/TypeScript

```bash
pnpm add -D @signmax/config oxlint oxfmt tsrs typescript@7.1.1-rc
```

The four CLIs live in your project root so their binaries and your editor's Oxc extension can find them. `oxlint`,
`oxfmt` and `tsrs` are peer dependencies with version ranges (see [`peerDependencies`](package.json)). `tsrs` runs
oxlint's type-aware rules on its own TypeScript 7.1 compiler; oxlint looks for it in your project's `node_modules/.bin`.

The supported TypeScript is **7.1**. It is not declared as a peer: this package has a private `typescript` dependency
(TypeScript 6, for the `@eslint-react` plugin, which still needs the classic compiler API), and pnpm would treat a peer
of the same name as that dependency. The fixture in this repo typechecks against 7.1 in CI. 5.0.0 ships ahead of
TypeScript 7.1 stable, on `7.1.1-rc` and tsrs `7.1.0-rc`; once 7.1 is stable, install `typescript@7.1` instead. The
`tsrs` peer range already accepts the stable 7.1 releases.

Every lint plugin is a regular dependency of this package and resolves from here — consumers never declare plugins.
Plugin versions are owned and tested in this repo and arrive via ordinary `@signmax/config` releases. Upgrading from
4.x: [docs/migrations/5.0.0.md](docs/migrations/5.0.0.md).

### Ruby

Include the gem in your `Gemfile`:

```rb
gem "skyltmax_config"
```

## Usage

### Rubocop

Inherit the configs from the gem in your `.rubocop.yml`:

```yml
inherit_gem:
  skyltmax_config:
    - rubocop.yml
    - rubocop.rails.yml
```

### oxfmt

Create an `oxfmt.config.ts` file in your project root:

```ts
import { config } from "@signmax/config/oxfmt"

export default config
```

Run `oxfmt` to format and `oxfmt --check` in CI.

<details>
  <summary>Customizing oxfmt</summary>

The config is a plain object; spread it and override what you need. With Tailwind 4, point class sorting at your CSS
entry so custom utilities and theme tokens sort by their real position:

```ts
import { config } from "@signmax/config/oxfmt"

export default {
  ...config,
  sortTailwindcss: { ...config.sortTailwindcss, stylesheet: "./app/styles/index.css" },
  ignorePatterns: [...config.ignorePatterns, "app/api/generated/**"],
}
```

`ignorePatterns` resolve from your config file's directory. See the
[oxfmt config reference](https://oxc.rs/docs/guide/usage/formatter/config-file-reference.html).

</details>

### TypeScript

Create a `tsconfig.json` file in your project root with the following content:

```json
{
  "extends": ["@signmax/config/typescript"],
  "include": ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx"],
  "compilerOptions": {
    "paths": {
      "#app/*": ["./app/*"],
      "#tests/*": ["./tests/*"]
    }
  }
}
```

Create a `reset.d.ts` file in your project with these contents:

```typescript
import "@signmax/config/reset.d.ts"
```

<details>
  <summary>Customizing TypeScript</summary>

Learn more from [the TypeScript docs here](https://www.typescriptlang.org/tsconfig/#extends).

</details>

### oxlint

Create an `oxlint.config.ts` file in your project root:

```ts
import { config } from "@signmax/config/oxlint"
import { defineConfig } from "oxlint"

export default defineConfig({ extends: [config] })
```

Run `oxlint --max-warnings 0`. Type-aware rules (`typescript/no-floating-promises`, `typescript/no-misused-promises`)
read your `tsconfig.json` through tsrs.

<details>
  <summary>Customizing oxlint</summary>

Add your own `rules`, `overrides` and `ignorePatterns` next to `extends`. Use `excludeFiles` (not `ignores`) to skip
files inside an override, and brace globs (`**/*.{ts,tsx}`) — oxlint's glob matcher has no `?(x)`-style extglobs, and an
unsupported pattern silently matches nothing.

```ts
export default defineConfig({
  extends: [config],
  ignorePatterns: ["app/api/generated/**"],
  overrides: [
    {
      files: ["**/*.test.{ts,tsx}"],
      rules: { "vitest/expect-expect": ["error", { assertFunctionNames: ["expect", "expect*"] }] },
    },
  ],
})
```

`eslint-disable` comments keep working, including the `@typescript-eslint/` and `jsx-a11y-x/` rule prefixes. See the
[oxlint config reference](https://oxc.rs/docs/guide/usage/linter/config-file-reference.html).

</details>

There are endless rules we could enable. However, we want to keep our configurations minimal and only enable rules that
catch real problems (the kind that are likely to happen). This keeps our linting faster and reduces the number of false
positives.

## Publishing

This repo publishes a Ruby gem (skyltmax_config) and an npm package (@signmax/config) whenever a GitHub Release is
published. A manual run is also available.

Setup (one-time):

- In rubygems and npmjs configure trusted publishing.
- Ensure package and gem versions match. The workflow verifies that the git tag version equals both versions.

How to release:

1. Update versions:
   - `package.json`: `"version": "x.y.z"`
   - `lib/skyltmax_config/version.rb`: `VERSION = "x.y.z"`
   - `Gemfile.lock`: run `bundle lock` so the path gem's version matches, or CI's frozen bundle install fails
2. Commit and push changes.
3. Create a Git tag vX.Y.Z and a GitHub Release for that tag (or run the "Publish release" workflow with that ref).

What the workflow does:

- Verifies tag version matches package.json and version.rb
- Publishes the npm package with provenance enabled
- Builds and pushes the gem to RubyGems

## License

MIT
