// Se importa en todas las páginas de la administradora: estilos, Bootstrap JS, menú lateral y control de acceso.
// Las vistas de administración solo se muestran con una sesión de rol "administradora" (RNF08).
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import '../../scss/main.scss';
import 'bootstrap';
import { sesion } from '../store.js';
import { iniciarReveal } from '../utils/reveal.js';

const opciones = [
  { href: 'admin.html', texto: 'Panel', icono: 'bi-speedometer2' },
  { href: 'admin-productos.html', texto: 'Productos', icono: 'bi-box2-heart' },
  { href: 'admin-pedidos.html', texto: 'Pedidos', icono: 'bi-receipt' },
  { href: 'admin-membresias.html', texto: 'Membresías', icono: 'bi-calendar2-heart' },
  { href: 'admin-tarifas.html', texto: 'Tarifas', icono: 'bi-sliders' },
];

const actual = () => location.pathname.split('/').pop() || 'admin.html';

function pintarLateral(s) {
  const lateral = document.getElementById('lateralAdmin');
  const iniciales = s.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  lateral.innerHTML = `
    <div class="offcanvas-body lateral-admin__cuerpo">
      <div class="lateral-admin__cabecera">
        <a class="lateral-admin__marca" href="admin.html">
          <img src="img/logo.png" alt="" width="40" height="40">
          <span><strong>DancyPet</strong><small>Administración</small></span>
        </a>
        <button type="button" class="btn-close btn-close-white d-lg-none" data-bs-dismiss="offcanvas" data-bs-target="#lateralAdmin" aria-label="Cerrar menú"></button>
      </div>
      <nav aria-label="Menú de administración">
        <ul>
          ${opciones.map((o) => {
            const activo = o.href === actual();
            return `<li><a href="${o.href}" class="${activo ? 'is-actual' : ''}"${activo ? ' aria-current="page"' : ''}>
              <i class="bi ${o.icono}" aria-hidden="true"></i>${o.texto}</a></li>`;
          }).join('')}
        </ul>
      </nav>
      <div class="lateral-admin__pie">
        <a href="index.html"><i class="bi bi-shop" aria-hidden="true"></i>Ver la tienda</a>
        <div class="lateral-admin__usuario">
          <span class="lateral-admin__avatar" aria-hidden="true">${iniciales}</span>
          <span><strong>${s.nombre}</strong><small>Administradora</small></span>
          <button type="button" class="lateral-admin__salir" data-salir aria-label="Cerrar sesión" title="Cerrar sesión">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>`;

  lateral.querySelector('[data-salir]').addEventListener('click', () => {
    sesion.cerrar();
    location.href = 'registro.html#login';
  });
}

// Insertar el menú lateral y la barra superior; devuelve false si no hay sesión de administradora
export function iniciarAdmin() {
  const s = sesion.actual();
  const contenido = document.getElementById('contenido');
  const barra = document.getElementById('barraAdmin');

  barra.innerHTML = `
    <a class="saltar visually-hidden-focusable" href="#contenido">Saltar al contenido</a>
    <button class="admin-barra__menu d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#lateralAdmin" aria-controls="lateralAdmin" aria-label="Abrir menú">
      <i class="bi bi-list" aria-hidden="true"></i>
    </button>
    <p class="admin-barra__fecha">${new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
    <a href="index.html" class="admin-barra__tienda d-none d-sm-inline-flex"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i> Ver tienda</a>`;

  if (s?.rol !== 'administradora') {
    document.getElementById('lateralAdmin').remove();
    barra.querySelector('.admin-barra__menu')?.remove();
    contenido.innerHTML = `
      <div class="sin-resultados admin-bloqueo">
        <i class="bi bi-shield-lock sin-resultados__icono" aria-hidden="true"></i>
        <h1 class="h4">Área solo para la administradora</h1>
        <p>${s ? `Iniciaste sesión como <strong>${s.nombre}</strong>, que es una cuenta de cliente.` : 'Inicia sesión con la cuenta de administración para continuar.'}</p>
        <div class="d-flex gap-2 flex-wrap justify-content-center">
          <a href="registro.html?next=${actual()}#login" class="btn btn-primary">Iniciar sesión</a>
          <a href="index.html" class="btn btn-outline-primary">Ir a la tienda</a>
        </div>
      </div>`;
    return false;
  }

  pintarLateral(s);
  iniciarReveal();
  return true;
}
