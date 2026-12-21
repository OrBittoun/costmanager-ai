import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-dom',
              test: /node_modules[\\/]react-dom[\\/]/,
              priority: 20,
            },
            {
              name: 'mui-x-data-grid',
              test: /node_modules[\\/]@mui[\\/]x-data-grid[\\/]/,
              includeDependenciesRecursively: false,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
