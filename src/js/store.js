// Estado de la interfaz en localStorage: carrito, sesión y favoritos.
// Los datos del negocio (usuarios, pedidos, membresías…) están en datos/repositorio.js.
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
  cambiar(id, cantidad) {
    const items = this.items().map((i) => (i.id === id ? { ...i, cantidad } : i));
    guardar('carrito', items);
    document.dispatchEvent(new CustomEvent('carrito:cambio'));
  },
  quitar(id) {
    guardar('carrito', this.items().filter((i) => i.id !== id));
    document.dispatchEvent(new CustomEvent('carrito:cambio'));
  },
  vaciar() {
    guardar('carrito', []);
    document.dispatchEvent(new CustomEvent('carrito:cambio'));
  },
};

// Sesión actual: solo datos públicos del Usuario, nunca la contraseña
export const sesion = {
  actual: () => leer('sesion', null),
  esAdministradora: () => leer('sesion', null)?.rol === 'administradora',
  iniciar(u) {
    guardar('sesion', { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol });
    document.dispatchEvent(new CustomEvent('sesion:cambio'));
  },
  cerrar() {
    localStorage.removeItem('dp:sesion');
    document.dispatchEvent(new CustomEvent('sesion:cambio'));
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
