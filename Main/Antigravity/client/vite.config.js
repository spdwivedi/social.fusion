import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Allows any host (Great for ngrok testing, but disable before production!)
    allowedHosts: true, 
    // If 'true' throws an error on your Vite version, use this instead:
    // allowedHosts: ['.ngrok-free.dev'] 
  }
})
