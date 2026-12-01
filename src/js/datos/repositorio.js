// "Base de datos" simulada. Cada tabla del diagrama ER es un JSON en public/data/.
// La primera vez que algo cambia, la tabla se copia a localStorage y desde ahí se lee y escribe.
// Lo que sale de aquí son objetos de las clases del diagrama (src/js/modelo).
import {
  Configuracion, Usuario, Direccion, Mascota, Categoria, Producto,
  Pedido, DetallePedido, Pago, Membresia, Entrega,
} from '../modelo/index.js';

const BASE = import.meta.env.BASE_URL;
const PREFIJO = 'dp:db:';
const jsonCache = new Map();

async function leerJSON(nombre) {
  if (!jsonCache.has(nombre)) {
    jsonCache.set(nombre, fetch(`${BASE}data/${nombre}.json`).then((r) => {
      if (!r.ok) throw new Error(`No se pudo cargar ${nombre}.json`);
      return r.json();
    }));
  }
  return structuredClone(await jsonCache.get(nombre));
}

class Tabla {
  constructor(nombre, Clase) {
    this.nombre = nombre;
    this.Clase = Clase;
  }

  async filas() {
    const local = localStorage.getItem(PREFIJO + this.nombre);
    return local ? JSON.parse(local) : leerJSON(this.nombre);
  }

  async todos() { return (await this.filas()).map((f) => new this.Clase(f)); }
  async buscar(id) { return (await this.todos()).find((x) => x.id === id) ?? null; }
  async donde(condicion) { return (await this.todos()).filter(condicion); }

  // Inserta (asigna id autoincremental) o actualiza
  async guardar(objeto) {
    const filas = await this.filas();
    if (objeto.id == null) objeto.id = filas.reduce((max, f) => Math.max(max, f.id), 0) + 1;
    const fila = JSON.parse(JSON.stringify(objeto)); // usa toJSON(): sin asociaciones
    const i = filas.findIndex((f) => f.id === objeto.id);
    i >= 0 ? (filas[i] = fila) : filas.push(fila);
    localStorage.setItem(PREFIJO + this.nombre, JSON.stringify(filas));
    return objeto;
  }

  async eliminar(id) {
    const filas = (await this.filas()).filter((f) => f.id !== id);
    localStorage.setItem(PREFIJO + this.nombre, JSON.stringify(filas));
  }
}

export const db = {
  usuarios: new Tabla('usuarios', Usuario),
  direcciones: new Tabla('direcciones', Direccion),
  mascotas: new Tabla('mascotas', Mascota),
  categorias: new Tabla('categorias', Categoria),
  productos: new Tabla('productos', Producto),
  pedidos: new Tabla('pedidos', Pedido),
  detallesPedido: new Tabla('detallesPedido', DetallePedido),
  pagos: new Tabla('pagos', Pago),
  membresias: new Tabla('membresias', Membresia),
  entregas: new Tabla('entregas', Entrega),
};

// Configuracion: config.json, o la versión que guardó la administradora (RF21) en localStorage
let configCache;
export async function configuracion() {
  const local = localStorage.getItem(`${PREFIJO}config`);
  configCache ??= (local ? Promise.resolve(JSON.parse(local)) : leerJSON('config')).then((d) => new Configuracion(d));
  return configCache;
}

export async function guardarConfiguracion(c) {
  localStorage.setItem(`${PREFIJO}config`, JSON.stringify(c));
  configCache = Promise.resolve(c);
}

// Productos activos con su Categoria asociada (relación "agrupa")
export async function catalogo({ incluirInactivos = false } = {}) {
  const [productos, categorias, originales] = await Promise.all([db.productos.todos(), db.categorias.todos(), leerJSON('productos')]);
  return productos
    .filter((p) => incluirInactivos || p.activo)
    .map((p) => {
      // Copias guardadas antes de que existieran las fotos: toman la imagen del JSON original
      p.imagen ||= originales.find((o) => o.id === p.id)?.imagen ?? '';
      return Object.assign(p, { categoria: categorias.find((c) => c.id === p.categoriaId) });
    });
}

// Limpia datos de la versión anterior del proyecto (antes de usar las clases del diagrama)
for (const clave of Object.keys(localStorage)) {
  if (/^dp:(usuarios|pedidos|entrega|mascotas:|membresias:)/.test(clave)) localStorage.removeItem(clave);
}

// Cuando cambian los JSON de ejemplo (p. ej. al sumar la cuenta de administradora y más pedidos
// en el Sprint 3) se descartan las copias locales para que se carguen los datos nuevos.
const VERSION_DATOS = '4';
if (localStorage.getItem('dp:version-datos') !== VERSION_DATOS) {
  for (const clave of Object.keys(localStorage)) {
    if (clave.startsWith(PREFIJO) || clave === 'dp:sesion') localStorage.removeItem(clave);
  }
  localStorage.setItem('dp:version-datos', VERSION_DATOS);
}
