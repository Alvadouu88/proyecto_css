// Datos que cambia el usuario (carrito, sesión…) se guardan en localStorage.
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
  vaciar: () => guardar('carrito', []),
};
