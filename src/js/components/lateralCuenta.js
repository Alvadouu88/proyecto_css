import { sesion } from '../store.js';

// Menú lateral del área de cliente (Mis mascotas, Mis pedidos…)
const opciones = [
  { href: 'registro.html', texto: 'Mi perfil', icono: 'bi-person' },
  { href: 'mascotas.html', texto: 'Mis mascotas', icono: 'bi-heart' },
  { href: 'membresia.html', texto: 'Membresías', icono: 'bi-calendar3' },
  { href: 'pedidos.html', texto: 'Mis pedidos', icono: 'bi-box-seam' },
];

export function renderLateralCuenta(contenedor = document.getElementById('lateralCuenta')) {
  const s = sesion.actual();
  if (!s || !contenedor) return;
  const actual = location.pathname.split('/').pop();
  const iniciales = s.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  contenedor.innerHTML = `
    <div class="lateral-cuenta__usuario">
      <span class="lateral-cuenta__avatar" aria-hidden="true">${iniciales}</span>
      <span><strong>${s.nombre}</strong><small>Cliente</small></span>
    </div>
    <nav>
      <ul>
        ${opciones.map((o) => `
          <li><a href="${o.href}" class="${o.href === actual ? 'is-actual' : ''}" ${o.href === actual ? 'aria-current="page"' : ''}>
            <i class="bi ${o.icono}" aria-hidden="true"></i>${o.texto}</a></li>`).join('')}
        <li><button type="button" data-cerrar-sesion-lateral><i class="bi bi-box-arrow-right" aria-hidden="true"></i>Cerrar sesión</button></li>
      </ul>
    </nav>`;

  contenedor.querySelector('[data-cerrar-sesion-lateral]').addEventListener('click', () => {
    sesion.cerrar();
    location.href = 'index.html';
  });
}

// Si no hay sesión, muestra un aviso en lugar del contenido privado
export function exigirSesion(contenido) {
  if (sesion.actual()) return true;
  const pagina = location.pathname.split('/').pop();
  contenido.innerHTML = `
    <div class="sin-resultados">
      <i class="bi bi-lock sin-resultados__icono" aria-hidden="true"></i>
      <p><strong>Inicia sesión para ver esta sección.</strong></p>
      <div class="d-flex gap-2 flex-wrap justify-content-center">
        <a href="registro.html?next=${pagina}#login" class="btn btn-primary">Iniciar sesión</a>
        <a href="registro.html?next=${pagina}" class="btn btn-outline-primary">Crear cuenta</a>
      </div>
    </div>`;
  return false;
}
