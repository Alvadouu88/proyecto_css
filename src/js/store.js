// Datos que cambia el usuario (carrito, favoritos, sesión…) se guardan en localStorage,
// encima de los datos fijos de public/data/*.json.
const leer = (k, def) => JSON.parse(localStorage.getItem(`dp:${k}`)) ?? def;
const guardar = (k, v) => localStorage.setItem(`dp:${k}`, JSON.stringify(v));

export const carrito = {
  items: () => leer('carrito', []),
  agregar(id, cantidad = 1) {
    const items = this.items();
    const item = items.find((i) => i.id === id);
    item ? (item.cantidad += cantidad) : items.push({ id, cantidad });
    guardar('carrito', items);
    document.dispatchEvent(new CustomEvent('carrito:cambio'));
  },
  vaciar() {
    guardar('carrito', []);
    document.dispatchEvent(new CustomEvent('carrito:cambio'));
  },
  // Suma precio × cantidad usando la lista de productos del JSON
  subtotal(productos) {
    return this.items().reduce((s, i) => s + (productos.find((p) => p.id === i.id)?.precio ?? 0) * i.cantidad, 0);
  },
};

export const favoritos = {
  ids: () => leer('favoritos', []),
  tiene(id) { return this.ids().includes(id); },
  alternar(id) {
    const ids = this.ids();
    const nuevo = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    guardar('favoritos', nuevo);
    return nuevo.includes(id);
  },
};
