import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    emptyOutDir: true,
    outDir: 'tilda-export/.build',
    cssCodeSplit: false,
    lib: {
      entry: resolve(__dirname, 'tilda/entry.jsx'),
      formats: ['es'],
      fileName: () => 'feedbacker.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: 'feedbacker[extname]',
      },
    },
  },
})
