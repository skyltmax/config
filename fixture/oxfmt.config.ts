import { config } from "@signmax/config/oxfmt"

// Spreads the way a Tailwind 4 consumer extends it (README), so the fixture typecheck covers the exported types.
export default {
  ...config,
  sortTailwindcss: { ...config.sortTailwindcss },
  ignorePatterns: [...config.ignorePatterns],
}
