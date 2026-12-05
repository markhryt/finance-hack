import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The server serves the built screen under /screen/ (and its models under /screen/models/), so the build uses that base.
// The dev server stays at / so http://localhost:5173 keeps working.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/screen/' : '/',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5173 },
}))
