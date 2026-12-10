import { fileURLToPath } from "node:url"

const ERROR = "error"
const WARN = "warn"

const vitestFiles = ["**/__tests__/**/*", "**/*.test.*", "**/*.spec.*"]
const testFiles = ["**/tests/**", "**/#tests/**", ...vitestFiles]
const playwrightFiles = ["**/e2e/**"]

// oxlint resolves a bare `jsPlugins` specifier from the consumer's config file, where these packages are not installed.
// Resolving them here anchors them to this package's own dependencies, the same reason prettier plugins were resolved
// with import.meta.resolve in 4.x.
const jsPlugin = specifier => fileURLToPath(import.meta.resolve(specifier))

// @eslint/js 10 `recommended`, under oxlint's names. no-undef and no-useless-assignment are left out: oxlint ships them
// in its nursery category only.
const eslintRecommended = {
  "constructor-super": ERROR,
  "for-direction": ERROR,
  "getter-return": ERROR,
  "no-async-promise-executor": ERROR,
  "no-case-declarations": ERROR,
  "no-class-assign": ERROR,
  "no-compare-neg-zero": ERROR,
  "no-cond-assign": ERROR,
  "no-const-assign": ERROR,
  "no-constant-binary-expression": ERROR,
  "no-constant-condition": ERROR,
  "no-control-regex": ERROR,
  "no-debugger": ERROR,
  "no-delete-var": ERROR,
  "no-dupe-class-members": ERROR,
  "no-dupe-else-if": ERROR,
  "no-dupe-keys": ERROR,
  "no-duplicate-case": ERROR,
  "no-empty": ERROR,
  "no-empty-character-class": ERROR,
  "no-empty-pattern": ERROR,
  "no-empty-static-block": ERROR,
  "no-ex-assign": ERROR,
  "no-extra-boolean-cast": ERROR,
  "no-fallthrough": ERROR,
  "no-func-assign": ERROR,
  "no-global-assign": ERROR,
  "no-import-assign": ERROR,
  "no-invalid-regexp": ERROR,
  "no-irregular-whitespace": ERROR,
  "no-loss-of-precision": ERROR,
  "no-misleading-character-class": ERROR,
  "no-new-native-nonconstructor": ERROR,
  "no-nonoctal-decimal-escape": ERROR,
  "no-obj-calls": ERROR,
  "no-prototype-builtins": ERROR,
  "no-redeclare": ERROR,
  "no-regex-spaces": ERROR,
  "no-self-assign": ERROR,
  "no-setter-return": ERROR,
  "no-shadow-restricted-names": ERROR,
  "no-sparse-arrays": ERROR,
  "no-this-before-super": ERROR,
  "no-unassigned-vars": ERROR,
  "no-unexpected-multiline": ERROR,
  "no-unreachable": ERROR,
  "no-unsafe-finally": ERROR,
  "no-unsafe-negation": ERROR,
  "no-unsafe-optional-chaining": ERROR,
  "no-unused-labels": ERROR,
  "no-unused-private-class-members": ERROR,
  "no-unused-vars": ERROR,
  "no-useless-backreference": ERROR,
  "no-useless-catch": ERROR,
  "no-useless-escape": ERROR,
  "no-with": ERROR,
  "preserve-caught-error": ERROR,
  "require-yield": ERROR,
  "use-isnan": ERROR,
  "valid-typeof": ERROR,
}

// typescript-eslint's `eslint-recommended` overrides: core rules the compiler already enforces for TypeScript files,
// and the stricter core rules it turns on instead.
const typescriptEslintRecommendedOverrides = {
  "constructor-super": "off",
  "getter-return": "off",
  "no-class-assign": "off",
  "no-const-assign": "off",
  "no-dupe-class-members": "off",
  "no-dupe-keys": "off",
  "no-func-assign": "off",
  "no-import-assign": "off",
  "no-new-native-nonconstructor": "off",
  "no-obj-calls": "off",
  "no-redeclare": "off",
  "no-setter-return": "off",
  "no-this-before-super": "off",
  "no-unreachable": "off",
  "no-unsafe-negation": "off",
  "no-with": "off",
  "no-var": ERROR,
  "prefer-const": ERROR,
  "prefer-rest-params": ERROR,
  "prefer-spread": ERROR,
}

// typescript-eslint `recommended`.
const typescriptRecommended = {
  "no-array-constructor": ERROR,
  "no-unused-expressions": ERROR,
  "typescript/ban-ts-comment": ERROR,
  "typescript/no-duplicate-enum-values": ERROR,
  "typescript/no-empty-object-type": ERROR,
  "typescript/no-explicit-any": ERROR,
  "typescript/no-extra-non-null-assertion": ERROR,
  "typescript/no-misused-new": ERROR,
  "typescript/no-namespace": ERROR,
  "typescript/no-non-null-asserted-optional-chain": ERROR,
  "typescript/no-require-imports": ERROR,
  "typescript/no-this-alias": ERROR,
  "typescript/no-unnecessary-type-constraint": ERROR,
  "typescript/no-unsafe-declaration-merging": ERROR,
  "typescript/no-unsafe-function-type": ERROR,
  "typescript/no-wrapper-object-types": ERROR,
  "typescript/prefer-as-const": ERROR,
  "typescript/prefer-namespace-keyword": ERROR,
  "typescript/triple-slash-reference": ERROR,
}

// @eslint-react `recommended`, with the 4.x adjustments folded in. `recommended-type-checked` adds only
// no-leaked-conditional-rendering, which needs type information that oxlint does not pass to JS plugins, so TypeScript
// and JSX files share this one set. rules-of-hooks and exhaustive-deps are left to react/* (React's own rules, ported
// natively), so a hook mistake is reported once.
const eslintReact = {
  "@eslint-react/error-boundaries": ERROR,
  "@eslint-react/no-access-state-in-setstate": ERROR,
  "@eslint-react/no-array-index-key": WARN,
  "@eslint-react/no-children-count": WARN,
  "@eslint-react/no-children-for-each": WARN,
  "@eslint-react/no-children-map": WARN,
  "@eslint-react/no-children-only": WARN,
  "@eslint-react/no-children-to-array": WARN,
  "@eslint-react/no-clone-element": WARN,
  "@eslint-react/no-component-will-mount": ERROR,
  "@eslint-react/no-component-will-receive-props": ERROR,
  "@eslint-react/no-component-will-update": ERROR,
  "@eslint-react/no-context-provider": WARN,
  "@eslint-react/no-create-ref": ERROR,
  "@eslint-react/no-direct-mutation-state": ERROR,
  "@eslint-react/no-forward-ref": WARN,
  "@eslint-react/no-missing-key": WARN, // was react/jsx-key
  "@eslint-react/no-nested-component-definitions": ERROR,
  "@eslint-react/no-nested-lazy-component-declarations": ERROR,
  "@eslint-react/no-set-state-in-component-did-mount": WARN,
  "@eslint-react/no-set-state-in-component-did-update": WARN,
  "@eslint-react/no-set-state-in-component-will-update": WARN,
  "@eslint-react/no-unnecessary-use-prefix": WARN,
  "@eslint-react/no-unsafe-component-will-mount": WARN,
  "@eslint-react/no-unsafe-component-will-receive-props": WARN,
  "@eslint-react/no-unsafe-component-will-update": WARN,
  "@eslint-react/no-unused-class-component-members": WARN,
  "@eslint-react/no-use-context": WARN,
  "@eslint-react/purity": WARN,
  "@eslint-react/set-state-in-effect": WARN,
  "@eslint-react/set-state-in-render": ERROR,
  "@eslint-react/static-components": ERROR,
  "@eslint-react/unsupported-syntax": ERROR,
  "@eslint-react/use-memo": ERROR,
  "@eslint-react/use-state": WARN,
  "@eslint-react/jsx-no-children-prop": WARN,
  "@eslint-react/jsx-no-children-prop-with-children": ERROR,
  "@eslint-react/jsx-no-comment-textnodes": WARN,
  "@eslint-react/jsx-no-key-after-spread": ERROR,
  "@eslint-react/jsx-no-leaked-dollar": WARN,
  "@eslint-react/jsx-no-leaked-semicolon": WARN,
  "@eslint-react/jsx-no-namespace": ERROR,
  "@eslint-react/rsc-function-definition": ERROR,
  "@eslint-react/dom-no-dangerously-set-innerhtml": WARN,
  "@eslint-react/dom-no-dangerously-set-innerhtml-with-children": ERROR,
  "@eslint-react/dom-no-find-dom-node": ERROR,
  "@eslint-react/dom-no-flush-sync": ERROR,
  "@eslint-react/dom-no-hydrate": ERROR,
  "@eslint-react/dom-no-render": ERROR,
  "@eslint-react/dom-no-render-return-value": ERROR,
  "@eslint-react/dom-no-script-url": WARN,
  "@eslint-react/dom-no-unsafe-iframe-sandbox": WARN,
  "@eslint-react/dom-no-use-form-state": ERROR,
  "@eslint-react/dom-no-void-elements-with-children": ERROR,
  "@eslint-react/web-api-no-leaked-event-listener": WARN,
  "@eslint-react/web-api-no-leaked-fetch": WARN,
  "@eslint-react/web-api-no-leaked-intersection-observer": WARN,
  "@eslint-react/web-api-no-leaked-interval": WARN,
  "@eslint-react/web-api-no-leaked-resize-observer": WARN,
  "@eslint-react/web-api-no-leaked-timeout": WARN,
  "@eslint-react/naming-convention-context-name": WARN,
  "@eslint-react/naming-convention-id-name": WARN,
  "@eslint-react/naming-convention-ref-name": WARN,

  // Rules we relied on that @eslint-react keeps out of `recommended`. The old names are recorded because consumers
  // have to rename them in their own disable comments.
  "@eslint-react/dom-no-missing-button-type": ERROR, // was react/button-has-type
  "@eslint-react/dom-no-unknown-property": ERROR, // was react/no-unknown-property
  "@eslint-react/dom-no-unsafe-target-blank": ERROR, // was react/jsx-no-target-blank
}

// eslint-plugin-jsx-a11y-x `recommended`, under oxlint's jsx-a11y/* names. Disable comments naming jsx-a11y-x/* keep
// working; oxlint maps that prefix.
const jsxA11yRecommended = {
  "jsx-a11y/alt-text": ERROR,
  "jsx-a11y/anchor-has-content": ERROR,
  "jsx-a11y/anchor-is-valid": ERROR,
  "jsx-a11y/aria-activedescendant-has-tabindex": ERROR,
  "jsx-a11y/aria-props": ERROR,
  "jsx-a11y/aria-proptypes": ERROR,
  "jsx-a11y/aria-role": ERROR,
  "jsx-a11y/aria-unsupported-elements": ERROR,
  "jsx-a11y/autocomplete-valid": ERROR,
  "jsx-a11y/click-events-have-key-events": ERROR,
  "jsx-a11y/heading-has-content": ERROR,
  "jsx-a11y/html-has-lang": ERROR,
  "jsx-a11y/iframe-has-title": ERROR,
  "jsx-a11y/img-redundant-alt": ERROR,
  "jsx-a11y/interactive-supports-focus": [
    ERROR,
    { tabbable: ["button", "checkbox", "link", "searchbox", "spinbutton", "switch", "textbox"] },
  ],
  "jsx-a11y/label-has-associated-control": ERROR,
  "jsx-a11y/media-has-caption": ERROR,
  "jsx-a11y/mouse-events-have-key-events": ERROR,
  "jsx-a11y/no-access-key": ERROR,
  "jsx-a11y/no-autofocus": ERROR,
  "jsx-a11y/no-distracting-elements": ERROR,
  "jsx-a11y/no-interactive-element-to-noninteractive-role": [ERROR, { tr: ["none", "presentation"], canvas: ["img"] }],
  "jsx-a11y/no-noninteractive-element-interactions": [
    ERROR,
    {
      handlers: ["onClick", "onError", "onLoad", "onMouseDown", "onMouseUp", "onKeyPress", "onKeyDown", "onKeyUp"],
      alert: ["onKeyUp", "onKeyDown", "onKeyPress"],
      body: ["onError", "onLoad"],
      dialog: ["onKeyUp", "onKeyDown", "onKeyPress"],
      iframe: ["onError", "onLoad"],
      img: ["onError", "onLoad"],
    },
  ],
  "jsx-a11y/no-noninteractive-element-to-interactive-role": [
    ERROR,
    {
      ul: ["listbox", "menu", "menubar", "radiogroup", "tablist", "tree", "treegrid"],
      ol: ["listbox", "menu", "menubar", "radiogroup", "tablist", "tree", "treegrid"],
      li: ["menuitem", "menuitemradio", "menuitemcheckbox", "option", "row", "tab", "treeitem"],
      table: ["grid"],
      td: ["gridcell"],
      fieldset: ["radiogroup", "presentation"],
    },
  ],
  "jsx-a11y/no-noninteractive-tabindex": [ERROR, { tags: [], roles: ["tabpanel"], allowExpressionValues: true }],
  "jsx-a11y/no-redundant-roles": ERROR,
  "jsx-a11y/no-static-element-interactions": [
    ERROR,
    {
      allowExpressionValues: true,
      handlers: ["onClick", "onMouseDown", "onMouseUp", "onKeyPress", "onKeyDown", "onKeyUp"],
    },
  ],
  "jsx-a11y/role-has-required-aria-props": ERROR,
  "jsx-a11y/role-supports-aria-props": ERROR,
  "jsx-a11y/scope": ERROR,
  "jsx-a11y/tabindex-no-positive": ERROR,
}

// eslint-plugin-testing-library `flat/react` + `flat/dom`, with the 4.x additions.
const testingLibrary = {
  "testing-library/await-async-events": [ERROR, { eventModule: "userEvent" }],
  "testing-library/await-async-queries": ERROR,
  "testing-library/await-async-utils": ERROR,
  "testing-library/no-await-sync-events": [ERROR, { eventModules: ["fire-event"] }],
  "testing-library/no-await-sync-queries": ERROR,
  "testing-library/no-container": ERROR,
  "testing-library/no-debugging-utils": WARN,
  "testing-library/no-dom-import": [ERROR, "react"],
  "testing-library/no-global-regexp-flag-in-query": ERROR,
  "testing-library/no-manual-cleanup": ERROR,
  "testing-library/no-node-access": ERROR,
  "testing-library/no-promise-in-fire-event": ERROR,
  "testing-library/no-render-in-lifecycle": ERROR,
  "testing-library/no-unnecessary-act": [ERROR, { isStrict: false }],
  "testing-library/no-wait-for-multiple-assertions": ERROR,
  "testing-library/no-wait-for-side-effects": ERROR,
  "testing-library/no-wait-for-snapshot": ERROR,
  "testing-library/prefer-find-by": ERROR,
  "testing-library/prefer-presence-queries": ERROR,
  "testing-library/prefer-query-by-disappearance": ERROR,
  "testing-library/prefer-screen-queries": ERROR,
  "testing-library/render-result-naming-convention": ERROR,
}

// eslint-plugin-jest-dom `flat/recommended`.
const jestDomRecommended = {
  "jest-dom/prefer-checked": ERROR,
  "jest-dom/prefer-empty": ERROR,
  "jest-dom/prefer-enabled-disabled": ERROR,
  "jest-dom/prefer-focus": ERROR,
  "jest-dom/prefer-in-document": ERROR,
  "jest-dom/prefer-required": ERROR,
  "jest-dom/prefer-to-have-attribute": ERROR,
  "jest-dom/prefer-to-have-class": ERROR,
  "jest-dom/prefer-to-have-style": ERROR,
  "jest-dom/prefer-to-have-text-content": ERROR,
  "jest-dom/prefer-to-have-value": ERROR,
}

// @vitest/eslint-plugin `recommended`, under oxlint's vitest/* names.
const vitestRecommended = {
  "vitest/expect-expect": ERROR,
  "vitest/no-commented-out-tests": ERROR,
  "vitest/no-conditional-expect": ERROR,
  "vitest/no-disabled-tests": WARN,
  "vitest/no-identical-title": ERROR,
  "vitest/no-import-node-test": ERROR,
  "vitest/no-interpolation-in-snapshots": ERROR,
  "vitest/no-mocks-import": ERROR,
  "vitest/no-standalone-expect": ERROR,
  "vitest/no-unneeded-async-expect-function": ERROR,
  "vitest/prefer-called-exactly-once-with": ERROR,
  "vitest/require-local-test-context-for-concurrent-snapshots": ERROR,
  "vitest/valid-describe-callback": ERROR,
  "vitest/valid-expect": ERROR,
  "vitest/valid-expect-in-promise": ERROR,
  "vitest/valid-title": ERROR,
  // Not autofixed by oxlint (it has no `fixable` option), but reported so a stray `.only` never lands.
  "vitest/no-focused-tests": WARN,
}

/**
 * Shared oxlint config. Consumers extend it from `oxlint.config.ts`:
 *
 *   import { defineConfig } from "oxlint"
 *   import { config } from "@signmax/config/oxlint"
 *
 *   export default defineConfig({ extends: [config] })
 *
 * Every plugin is enabled at the top level and rules are scoped through `overrides`. oxlint ignores the options of a
 * rule set in an override that does not itself enable the rule's plugin, so plugins enabled only inside a shared
 * override would silently drop a consumer's own options for those rules (`assertFunctionNames`, `maxArgs`, …).
 *
 * @type {import("oxlint").OxlintConfig}
 */
export const config = {
  plugins: ["import", "jsx-a11y", "react", "typescript", "vitest"],
  jsPlugins: [
    jsPlugin("@eslint-react/eslint-plugin"),
    jsPlugin("eslint-plugin-testing-library"),
    jsPlugin("eslint-plugin-jest-dom"),
  ],
  // Only the rules listed here run; oxlint's own default `correctness` set is not part of this config.
  categories: { correctness: "off" },
  options: { typeAware: true },
  env: { builtin: true, browser: true, node: true },
  ignorePatterns: [
    "**/.cache/**",
    "**/node_modules/**",
    "**/build/**",
    "**/public/build/**",
    "**/playwright-report/**",
    "**/server-build/**",
    "**/dist/**",
    "**/coverage/**",
  ],
  rules: {
    ...eslintRecommended,
    "no-warning-comments": [ERROR, { terms: ["FIXME"], location: "anywhere" }],
    "import/no-duplicates": [WARN, { "prefer-inline": true }],
  },
  overrides: [
    {
      files: ["**/*.{ts,tsx,jsx}"],
      rules: eslintReact,
    },
    {
      files: ["**/*.{tsx,jsx}"],
      rules: jsxA11yRecommended,
    },
    {
      // React's own hook rules apply to every JS/TS file, but only matter where React is used.
      files: ["**/*.{ts,tsx,js,jsx}"],
      rules: {
        "react/rules-of-hooks": ERROR,
        "react/exhaustive-deps": WARN,
      },
    },
    {
      files: ["**/*.{js,jsx}"],
      rules: {
        "no-unused-vars": [
          ERROR,
          {
            vars: "all",
            args: "after-used",
            argsIgnorePattern: "^_",
            ignoreRestSiblings: true,
            varsIgnorePattern: "^_",
          },
        ],
      },
    },
    {
      files: ["**/*.{ts,tsx}"],
      rules: {
        ...typescriptEslintRecommendedOverrides,
        ...typescriptRecommended,
        "no-unused-vars": [
          WARN,
          { args: "after-used", argsIgnorePattern: "^_", ignoreRestSiblings: true, varsIgnorePattern: "^_" },
        ],
        "typescript/consistent-type-imports": [
          WARN,
          { prefer: "type-imports", disallowTypeAnnotations: true, fixStyle: "inline-type-imports" },
        ],
        "typescript/no-misused-promises": [ERROR, { checksVoidReturn: false }],
        "typescript/no-floating-promises": ERROR,
      },
    },
    {
      // This assumes test files are those which are in the test directory or have *.test.* or *.spec.* in the
      // filename. If a file doesn't match this assumption, then it will not be allowed to import test files.
      files: ["**/*.{ts,tsx,js,jsx}"],
      excludeFiles: testFiles,
      rules: {
        "no-restricted-imports": [
          ERROR,
          { patterns: [{ group: testFiles, message: "Do not import test files in source files" }] },
        ],
      },
    },
    {
      files: testFiles,
      excludeFiles: playwrightFiles,
      rules: {
        ...testingLibrary,
        ...jestDomRecommended,
        ...vitestRecommended,
      },
    },
  ],
}

export default config
