import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      input: ['index.html', 'block.html', 'src/background.ts', 'src/youtube.ts'],
      output: {
        // The manifest names these files, so they cannot carry a hash.
        entryFileNames: ({ name }) =>
          ['background', 'youtube'].includes(name) ? '[name].js' : 'assets/[name]-[hash].js',
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
