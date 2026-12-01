import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// 8 pantallas del cliente (Figma, página 02) y 5 de la administradora (Sprint 3)
const paginas = [
  'index', 'catalogo', 'producto', 'carrito', 'registro', 'mascotas', 'membresia', 'pedidos',
  'admin', 'admin-productos', 'admin-pedidos', 'admin-membresias', 'admin-tarifas',
];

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
