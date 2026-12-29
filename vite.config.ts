/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Genera dist/sw.js con la lista de todos los archivos del build, para que
 * la app (incluidas las pantallas que se cargan después y jsPDF) funcione
 * sin internet. El hash cambia en cada versión y el navegador se actualiza.
 */
function serviceWorker(): Plugin {
  return {
    name: 'libreria-pos-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const archivos = Object.keys(bundle).filter((f) => !f.endsWith('.map'))
      const publicos = ['index.html', 'manifest.webmanifest', 'icono.svg', 'icono-192.png', 'icono-512.png']
      const lista = [...new Set([...publicos, ...archivos])].map((f) => `/${f}`)
      const plantilla = readFileSync('scripts/sw-plantilla.js', 'utf8')
      const version = createHash('sha256').update(plantilla + lista.join('|')).digest('hex').slice(0, 12)
      const codigo = plantilla
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(lista, null, 2))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: codigo })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    env: {
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_ANON_KEY: 'llave-de-prueba',
    },
  },
})
