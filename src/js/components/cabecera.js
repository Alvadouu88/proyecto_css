import { carrito, sesion } from '../store.js';

const enlaces = [
  { href: 'index.html', texto: 'Inicio' },
  { href: 'catalogo.html', texto: 'Catálogo' },
  { href: 'membresia.html', texto: 'Membresías' },
  { href: '#contacto', texto: 'Contacto' },
];

const cuenta = [
  { href: 'registro.html', texto: 'Mi cuenta', icono: 'bi-person' },
  { href: 'mascotas.html', texto: 'Mis mascotas', icono: 'bi-heart' },
  { href: 'pedidos.html', texto: 'Mis pedidos', icono: 'bi-box-seam' },
];

const paginaActual = () => location.pathname.split('/').pop() || 'index.html';

const buscador = (id) => `
  <form class="buscador" role="search" action="catalogo.html">
    <label for="${id}" class="visually-hidden">Buscar productos</label>
    <i class="bi bi-search" aria-hidden="true"></i>
    <input id="${id}" name="q" type="search" class="form-control" placeholder="Buscar productos…">
  </form>`;

const menu = () => enlaces.map(({ href, texto }) => {
  const activo = href === paginaActual();
  return `<li class="nav-item"><a class="nav-link${activo ? ' active' : ''}" href="${href}"${activo ? ' aria-current="page"' : ''}>${texto}</a></li>`;
}).join('');

// Opciones de cuenta según haya sesión o no
function itemsCuenta(movil = false) {
  const s = sesion.actual();
  const clase = movil ? 'nav-link' : 'dropdown-item';
  const li = movil ? 'nav-item' : '';
  const enlace = (c) => `<li class="${li}"><a class="${clase}" href="${c.href}"><i class="bi ${c.icono} me-2" aria-hidden="true"></i>${c.texto}</a></li>`;
  if (!s) {
    return enlace({ href: 'registro.html#login', texto: 'Iniciar sesión', icono: 'bi-box-arrow-in-right' })
      + enlace({ href: 'registro.html', texto: 'Crear cuenta', icono: 'bi-person-plus' });
  }
  // La administradora ve primero el acceso a su panel
  const admin = s.rol === 'administradora'
    ? enlace({ href: 'admin.html', texto: 'Panel de administración', icono: 'bi-speedometer2' })
    : '';
  return `${movil ? '' : `<li><h2 class="dropdown-header">Hola, ${s.nombre.split(' ')[0]}</h2></li>`}`
    + admin
    + cuenta.map(enlace).join('')
    + `<li class="${li}"><button type="button" class="${clase}" data-cerrar-sesion><i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>Cerrar sesión</button></li>`;
}

const totalItems = () => carrito.items().reduce((s, i) => s + i.cantidad, 0);

export function renderCabecera(contenedor = document.getElementById('cabecera')) {
  contenedor.classList.add('cabecera');
  contenedor.innerHTML = `
    <a class="saltar visually-hidden-focusable" href="#contenido">Saltar al contenido</a>
    <p class="cabecera__aviso">
      <i class="bi bi-truck" aria-hidden="true"></i>
      Delivery gratis por compras desde S/ 30<span class="d-none d-md-inline"> · Tablada de Lurín, VMT · Lun a Sáb 8:00 a.m. – 8:00 p.m.</span>
    </p>
    <nav class="navbar navbar-expand-lg navbar-dark cabecera__barra" aria-label="Navegación principal">
      <div class="container">
        <button class="navbar-toggler border-0" type="button" data-bs-toggle="offcanvas" data-bs-target="#menuMovil" aria-controls="menuMovil" aria-label="Abrir menú">
          <i class="bi bi-list" aria-hidden="true"></i>
        </button>

        <a class="navbar-brand marca" href="index.html">
          <img src="img/logo.png" alt="" width="44" height="44">
          <span><strong>DancyPet</strong><small>La casa de la mascota</small></span>
        </a>

        <ul class="navbar-nav mx-auto d-none d-lg-flex">${menu()}</ul>

        <div class="d-none d-lg-block me-3">${buscador('buscar-escritorio')}</div>

        <div class="cabecera__acciones">
          <a href="carrito.html" class="icono-btn" aria-label="Carrito de compras">
            <i class="bi bi-cart3" aria-hidden="true"></i>
            <span class="contador" data-contador-carrito>${totalItems()}</span>
          </a>
          <div class="dropdown d-none d-lg-block">
            <button class="icono-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Mi cuenta">
              <i class="bi bi-person" aria-hidden="true"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end" id="menuCuenta">${itemsCuenta()}</ul>
          </div>
        </div>
      </div>
    </nav>

    <div class="offcanvas offcanvas-start" tabindex="-1" id="menuMovil" aria-labelledby="menuMovilTitulo">
      <div class="offcanvas-header">
        <h2 class="offcanvas-title h5" id="menuMovilTitulo">Menú</h2>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Cerrar menú"></button>
      </div>
      <div class="offcanvas-body">
        ${buscador('buscar-movil')}
        <ul class="navbar-nav menu-movil mt-3">${menu()}</ul>
        <hr>
        <ul class="navbar-nav menu-movil" id="menuCuentaMovil">${itemsCuenta(true)}</ul>
      </div>
    </div>`;

  // "Contacto" en el menú móvil cierra el offcanvas antes de bajar al pie
  contenedor.querySelectorAll('.menu-movil a[href^="#"]').forEach((a) =>
    a.setAttribute('data-bs-dismiss', 'offcanvas'));

  // Sesión: repinta las opciones de cuenta y permite cerrarla desde cualquier página
  document.addEventListener('sesion:cambio', () => {
    contenedor.querySelector('#menuCuenta').innerHTML = itemsCuenta();
    contenedor.querySelector('#menuCuentaMovil').innerHTML = itemsCuenta(true);
  });
  contenedor.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar-sesion]')) sesion.cerrar();
  });

  // Actualiza el contador y hace rebotar el ícono cuando cambia el carrito
  document.addEventListener('carrito:cambio', () => {
    const contador = contenedor.querySelector('[data-contador-carrito]');
    const boton = contador.parentElement;
    contador.textContent = totalItems();
    boton.classList.remove('rebote');
    void boton.offsetWidth; // reinicia la animación
    boton.classList.add('rebote');
  });
}
