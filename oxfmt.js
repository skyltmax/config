/**
 * Shared oxfmt config. Consumers re-export it from `oxfmt.config.ts`:
 *
 *   import { config } from "@signmax/config/oxfmt"
 *
 *   export default config
 *
 * Projects with Tailwind 4 add their CSS entry so custom utilities sort by their theme position:
 *
 *   export default { ...config, sortTailwindcss: { ...config.sortTailwindcss, stylesheet: "./app/styles/index.css" } }
 *
 * `ignorePatterns` are resolved from the directory of the config file that oxfmt loads, which is the consumer's.
 */
export const config = {
  arrowParens: "avoid",
  bracketSameLine: false,
  bracketSpacing: true,
  embeddedLanguageFormatting: "auto",
  endOfLine: "lf",
  htmlWhitespaceSensitivity: "css",
  jsxSingleQuote: false,
  printWidth: 120,
  proseWrap: "always",
  quoteProps: "as-needed",
  semi: false,
  singleAttributePerLine: false,
  singleQuote: false,
  tabWidth: 2,
  trailingComma: "es5",
  useTabs: false,
  // oxfmt sorts package.json by default; Prettier never did, and the reorder would be churn in every consumer.
  sortPackageJson: false,
  // oxfmt has no regex attribute matching, so every attribute is listed by name.
  sortTailwindcss: {
    attributes: ["class", "className"],
    functions: ["clsx", "cn", "twcn"],
  },
  // Leave pnpm manifests exactly as written to avoid churn from upstream tooling.
  ignorePatterns: ["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml"],
  overrides: [
    {
      files: ["**/*.mdx"],
      options: {
        // If you don't do this, an inline component at the end of a line ends up wrapped, and the next format adds an
        // extra line break.
        proseWrap: "preserve",
        htmlWhitespaceSensitivity: "ignore",
      },
    },
  ],
}

export default config
