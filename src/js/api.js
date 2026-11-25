// "Base de datos" simulada: lee los JSON de public/data y los guarda en caché.
const cache = new Map();
const base = import.meta.env.BASE_URL;

export async function obtener(recurso) {
  if (!cache.has(recurso)) {
    cache.set(recurso, fetch(`${base}data/${recurso}.json`).then((r) => {
      if (!r.ok) throw new Error(`No se pudo cargar ${recurso}`);
      return r.json();
    }));
  }
  return cache.get(recurso);
}

export const productos = () => obtener('productos');
export const config = () => obtener('config');
