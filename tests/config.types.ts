// Typechecked by `pnpm typecheck`, never run: the exported config types have to stay usable the way consumers use them.
import type { OxfmtConfig } from "oxfmt"
import type { OxlintConfig } from "oxlint"

import { config as oxfmtConfig } from "../oxfmt.js"
import { config as oxlintConfig } from "../oxlint.js"

// Options keep their real types rather than collapsing to `unknown`.
const printWidth: number | undefined = oxfmtConfig.printWidth
const overrides: OxfmtConfig["overrides"] = oxfmtConfig.overrides

// A Tailwind 4 consumer spreads the config and adds its stylesheet (README).
const withStylesheet: OxfmtConfig = {
  ...oxfmtConfig,
  sortTailwindcss: { ...oxfmtConfig.sortTailwindcss, stylesheet: "./app/styles/index.css" },
}

// Passing the options to oxfmt's `format()` API drops the file-selection keys.
const { ignorePatterns: _ignorePatterns, overrides: _overrides, ...formatOptions } = oxfmtConfig
const asFormatOptions: OxfmtConfig = formatOptions

const lintConfig: OxlintConfig = { extends: [oxlintConfig] }

export { printWidth, overrides, withStylesheet, asFormatOptions, lintConfig }
