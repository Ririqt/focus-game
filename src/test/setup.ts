import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  // Absent in the files that run without a DOM.
  globalThis.localStorage?.clear()
})
