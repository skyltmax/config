import { config } from "./oxfmt.js"

export default {
  ...config,
  // fixture/ carries deliberate formatting errors that CI expects oxfmt to report.
  ignorePatterns: [...config.ignorePatterns, "fixture/**"],
}
