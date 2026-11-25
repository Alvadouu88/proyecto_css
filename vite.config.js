import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Las 8 pantallas del cliente (diseño en Figma, página 02)
const paginas = ['index', 'catalogo', 'producto', 'carrito', 'registro', 'mascotas', 'membresia', 'pedidos'];

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: Object.fromEntries(paginas.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])),
    },
  },
  css: {
    preprocessorOptions: {
      // Bootstrap 5 aún usa @import y funciones globales: se silencian sus avisos
      scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions'] },
    },
  },
});
