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
  // Suma precio × cantidad usando la lista de productos del JSON
  subtotal(productos) {
    return this.items().reduce((s, i) => s + (productos.find((p) => p.id === i.id)?.precio ?? 0) * i.cantidad, 0);
  },
};

// Pedidos nuevos del cliente (se suman a los de data/pedidos.json)
export const pedidos = {
  locales: () => leer('pedidos', []),
  agregar(pedido) {
    guardar('pedidos', [pedido, ...this.locales()]);
    return pedido;
  },
};

// Último dato de entrega usado, para no volver a escribirlo
export const entrega = {
  leer: () => leer('entrega', null),
  guardar: (datos) => guardar('entrega', datos),
};

// Cuentas creadas en el navegador (se suman a data/usuarios.json)
export const usuarios = {
  locales: () => leer('usuarios', []),
  agregar(usuario) { guardar('usuarios', [...this.locales(), usuario]); },
};

// Sesión actual: solo datos públicos, nunca la contraseña
export const sesion = {
  actual: () => leer('sesion', null),
  iniciar(u) {
    guardar('sesion', { id: u.id, nombre: u.nombre, correo: u.correo });
    document.dispatchEvent(new CustomEvent('sesion:cambio'));
  },
  cerrar() {
    localStorage.removeItem('dp:sesion');
    document.dispatchEvent(new CustomEvent('sesion:cambio'));
  },
};

// Mascotas de cada usuario. La primera vez se copian las de data/mascotas.json
// y desde ahí el CRUD trabaja sobre localStorage.
export const mascotas = {
  clave: (uid) => `mascotas:${uid}`,
  async de(uid, cargarBase) {
    let lista = leer(this.clave(uid), null);
    if (!lista) {
      lista = (await cargarBase()).filter((m) => m.usuarioId === uid);
      guardar(this.clave(uid), lista);
    }
    return lista;
  },
  guardarLista(uid, lista) { guardar(this.clave(uid), lista); },
};

// Membresías de cada usuario (mismo patrón: se copian de data/membresias.json)
export const membresias = {
  clave: (uid) => `membresias:${uid}`,
  async de(uid, cargarBase) {
    let lista = leer(this.clave(uid), null);
    if (!lista) {
      lista = (await cargarBase()).filter((m) => m.usuarioId === uid);
      guardar(this.clave(uid), lista);
    }
    return lista;
  },
  guardarLista(uid, lista) { guardar(this.clave(uid), lista); },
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
