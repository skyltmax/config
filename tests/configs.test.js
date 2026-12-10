import { existsSync } from "node:fs"
import { isAbsolute } from "node:path"
import { describe, expect, test } from "vitest"

import { config as oxfmtConfig } from "../oxfmt.js"
import { config as oxlintConfig } from "../oxlint.js"

// Every JS plugin oxlint.js loads, by package. All of them resolve from this package's own dependencies, so a missing
// entry means a dependency or a path in oxlint.js broke — never a consumer misconfiguration.
const EXPECTED_JS_PLUGINS = ["@eslint-react/eslint-plugin", "eslint-plugin-jest-dom", "eslint-plugin-testing-library"]

// Rule prefix → the plugin that provides it. Core rules have no prefix.
const RULE_PREFIX_PLUGINS = {
  "@eslint-react": "@eslint-react/eslint-plugin",
  import: "import",
  "jest-dom": "eslint-plugin-jest-dom",
  "jsx-a11y": "jsx-a11y",
  react: "react",
  "testing-library": "eslint-plugin-testing-library",
  typescript: "typescript",
  vitest: "vitest",
}

const allRuleNames = [
  ...Object.keys(oxlintConfig.rules),
  ...oxlintConfig.overrides.flatMap(override => Object.keys(override.rules ?? {})),
]

const prefixOf = rule => {
  const slash = rule.lastIndexOf("/")
  return slash === -1 ? undefined : rule.slice(0, slash)
}

describe("oxlint config", () => {
  test("JS plugins are absolute paths inside this package's dependencies, not bare names", async () => {
    for (const plugin of oxlintConfig.jsPlugins) {
      // A bare name would be resolved from the consumer's config file, where these packages are not installed.
      expect(isAbsolute(plugin), `${plugin} is absolute`).toBe(true)
      expect(existsSync(plugin), `${plugin} exists`).toBe(true)
      await expect(import(plugin)).resolves.toBeDefined()
    }
  })

  test("loads exactly the expected JS plugins", () => {
    const loaded = EXPECTED_JS_PLUGINS.filter(name => oxlintConfig.jsPlugins.some(path => path.includes(`/${name}/`)))
    expect(loaded).toEqual(EXPECTED_JS_PLUGINS)
    expect(oxlintConfig.jsPlugins).toHaveLength(EXPECTED_JS_PLUGINS.length)
  })

  // oxlint ignores a rule's options in an override that does not itself enable the rule's plugin. Consumers set options
  // on shared rules from their own overrides, so every plugin must be enabled at the top level.
  test("every plugin a rule needs is enabled at the top level", () => {
    const enabled = new Set(oxlintConfig.plugins)
    for (const name of EXPECTED_JS_PLUGINS) enabled.add(name)

    for (const override of oxlintConfig.overrides) {
      expect(override.plugins, `override for ${override.files} enables plugins`).toBeUndefined()
      expect(override.jsPlugins, `override for ${override.files} enables JS plugins`).toBeUndefined()
    }

    const prefixes = new Set(allRuleNames.map(prefixOf).filter(Boolean))
    for (const prefix of prefixes) {
      expect(RULE_PREFIX_PLUGINS[prefix], `unknown rule prefix ${prefix}`).toBeDefined()
      expect(enabled.has(RULE_PREFIX_PLUGINS[prefix]), `plugin for ${prefix}/* rules`).toBe(true)
    }
  })

  // oxlint's glob matcher has no extglob support, and an unsupported pattern silently matches nothing.
  test("override globs use no extglob syntax", () => {
    const globs = oxlintConfig.overrides.flatMap(override => [...override.files, ...(override.excludeFiles ?? [])])
    for (const glob of globs) expect(glob, `glob ${glob}`).not.toMatch(/[?*+@!]\(/)
  })

  test("source files may not import test files, and test files are exempt", () => {
    const guard = oxlintConfig.overrides.find(override => override.rules?.["no-restricted-imports"])
    const [, { patterns }] = guard.rules["no-restricted-imports"]
    expect(guard.excludeFiles).toEqual(patterns[0].group)
  })

  test("the type-aware React rule that oxlint cannot run is not enabled", () => {
    expect(allRuleNames).not.toContain("@eslint-react/no-leaked-conditional-rendering")
  })
})

describe("oxfmt config", () => {
  test("pnpm manifests are left as written", () => {
    expect(oxfmtConfig.ignorePatterns).toEqual(["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml"])
  })

  test("Tailwind classes are sorted in class attributes and class helpers", () => {
    expect(oxfmtConfig.sortTailwindcss).toEqual({
      attributes: ["class", "className"],
      functions: ["clsx", "cn", "twcn"],
    })
  })

  test("package.json files are not reordered", () => {
    expect(oxfmtConfig.sortPackageJson).toBe(false)
  })
})
