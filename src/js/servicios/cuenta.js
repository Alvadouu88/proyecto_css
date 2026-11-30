// Operaciones de cuenta: usan Usuario y Direccion del diagrama.
import { Usuario, Direccion } from '../modelos/index.js';
import { db } from '../datos/repositorio.js';
import { sesion } from '../store.js';

export async function usuarioActual() {
  const s = sesion.actual();
  return s ? db.usuarios.buscar(s.id) : null;
}

// Direcciones del usuario, la principal primero
export async function direccionesDe(usuarioId) {
  const lista = await db.direcciones.donde((d) => d.usuarioId === usuarioId);
  return lista.sort((a, b) => b.esPrincipal - a.esPrincipal);
}

export async function correoRegistrado(correo) {
  const c = correo.trim().toLowerCase();
  return (await db.usuarios.todos()).some((u) => u.correo === c);
}

// Recorre los usuarios y llama a Usuario.iniciarSesion() hasta encontrar el que coincide
export async function iniciarSesion(correo, contrasena) {
  for (const u of await db.usuarios.todos()) {
    if (await u.iniciarSesion(correo, contrasena)) return u;
  }
  return null;
}

// Crea el Usuario y su primera Direccion (principal) e inicia sesión
export async function registrarUsuario(datos, datosDireccion) {
  const usuario = await Usuario.crear(datos);
  await db.usuarios.guardar(usuario);
  await db.direcciones.guardar(new Direccion({ ...datosDireccion, usuarioId: usuario.id, alias: 'Casa', esPrincipal: true }));
  sesion.iniciar(usuario);
  return usuario;
}
