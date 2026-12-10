import { defineConfig } from "oxlint"

import { config } from "./oxlint.js"

export default defineConfig({
  extends: [config],
  // fixture/ is linted from its own directory, against the published entry points.
  ignorePatterns: ["fixture/**"],
})
