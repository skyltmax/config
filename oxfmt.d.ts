import type { OxfmtConfig } from "oxfmt"

// A key-remapping mapped type, not Omit: OxfmtConfig has a string index signature, and Omit over it keeps only the
// signature, which turns every option (printWidth, overrides, …) into `unknown` for consumers.
type OxfmtConfigWithoutSharedKeys = {
  [K in keyof OxfmtConfig as K extends "ignorePatterns" | "sortTailwindcss" ? never : K]: OxfmtConfig[K]
}

/** The shared oxfmt config. Re-export or spread it from `oxfmt.config.ts`. */
export declare const config: OxfmtConfigWithoutSharedKeys & {
  ignorePatterns: string[]
  sortTailwindcss: { attributes: string[]; functions: string[] }
}
export default config
