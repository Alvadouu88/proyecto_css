import { huella } from './huella.js';

// Foto del producto; si no tiene, la huella. alt vacío cuando el nombre ya está escrito al lado.
export const fotoProducto = (p, { alt = '', lazy = true } = {}) => (p?.imagen
  ? `<img src="${p.imagen}" alt="${alt}" width="800" height="600"${lazy ? ' loading="lazy"' : ''} decoding="async">`
  : huella());
