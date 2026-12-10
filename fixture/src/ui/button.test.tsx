import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import { Button } from "./button"

// Lint fixture only, never run. Each assertion trips one JS-plugin rule, so CI notices if oxlint stops loading them.
test("renders its label", () => {
  const { container } = render(<Button>Save</Button>)

  // testing-library/no-container
  expect(container.querySelector("button")).not.toBeNull()
  // jest-dom/prefer-in-document
  expect(screen.queryByText("Save")).toBeNull()
})
