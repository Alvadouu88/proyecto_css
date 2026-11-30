import { hashClave } from '../utils/clave.js';
import { sesion } from '../store.js';

// Usuario (diagrama de clases). La contraseña se guarda como hash SHA-256, nunca en texto plano.
export class Usuario {
  constructor({ id = null, nombre, correo, telefono, contrasena, rol = 'cliente', fechaRegistro = new Date().toISOString().slice(0, 10) }) {
    this.id = id;
    this.nombre = nombre;
    this.correo = correo.trim().toLowerCase();
    this.telefono = telefono;
    this.contrasena = contrasena; // hash
    this.rol = rol;
    this.fechaRegistro = fechaRegistro;
  }

  // Crea un usuario nuevo a partir de la contraseña escrita (la convierte en hash)
  static async crear(datos) {
    return new Usuario({ ...datos, contrasena: await hashClave(datos.contrasena) });
  }

  // + iniciarSesion(correo, contrasena): boolean
  async iniciarSesion(correo, contrasena) {
    const coincide = this.correo === correo.trim().toLowerCase() && this.contrasena === await hashClave(contrasena);
    if (coincide) sesion.iniciar(this);
    return coincide;
  }

  // + cerrarSesion(): void
  cerrarSesion() {
    sesion.cerrar();
  }

  // + esAdministradora(): boolean
  esAdministradora() {
    return this.rol === 'administradora';
  }

  get primerNombre() { return this.nombre.split(' ')[0]; }
}
