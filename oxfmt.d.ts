import type { OxfmtConfig } from "oxfmt"

/** The shared oxfmt config. Re-export or spread it from `oxfmt.config.ts`. */
export declare const config: Omit<OxfmtConfig, "ignorePatterns" | "sortTailwindcss"> & {
  ignorePatterns: string[]
  sortTailwindcss: { attributes: string[]; functions: string[] }
}
export default config
