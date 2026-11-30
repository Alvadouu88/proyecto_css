import { configuracion } from '../datos/repositorio.js';

const tienda = [
  { href: 'catalogo.html', texto: 'Catálogo' },
  { href: 'membresia.html', texto: 'Membresías' },
  { href: 'registro.html', texto: 'Mi cuenta' },
  { href: 'pedidos.html', texto: 'Mis pedidos' },
];

export async function renderPie(contenedor = document.getElementById('pie')) {
  const { contacto, pagos } = await configuracion();
  contenedor.classList.add('pie');
  contenedor.id = 'contacto';
  contenedor.innerHTML = `
    <div class="container">
      <div class="row gy-4">
        <div class="col-12 col-lg-4">
          <img src="img/logo.png" alt="DancyPet, la casa de la mascota" class="pie__logo" width="64" height="64">
          <p class="mt-3 mb-0">Alimento, premios y accesorios para perros, gatos, hámsteres y aves de crianza.</p>
        </div>

        <nav class="col-6 col-md-3 col-lg-2" aria-labelledby="pie-tienda">
          <h2 class="pie__titulo" id="pie-tienda">Tienda</h2>
          <ul class="pie__lista">
            ${tienda.map((e) => `<li><a href="${e.href}">${e.texto}</a></li>`).join('')}
          </ul>
        </nav>

        <div class="col-6 col-md-5 col-lg-3">
          <h2 class="pie__titulo">Contacto</h2>
          <ul class="pie__lista">
            <li><a href="${contacto.whatsappLink}" target="_blank" rel="noopener"><i class="bi bi-whatsapp me-1" aria-hidden="true"></i>WhatsApp: ${contacto.whatsapp}</a></li>
            <li><i class="bi bi-geo-alt me-1" aria-hidden="true"></i>${contacto.direccion}</li>
            <li><i class="bi bi-clock me-1" aria-hidden="true"></i>${contacto.horario}</li>
          </ul>
        </div>

        <div class="col-12 col-md-4 col-lg-3">
          <h2 class="pie__titulo">Pagos aceptados</h2>
          <ul class="pie__lista">${pagos.map((p) => `<li>${p}</li>`).join('')}</ul>
        </div>
      </div>
      <p class="pie__legal">© ${new Date().getFullYear()} DancyPet · La casa de la mascota</p>
    </div>`;
}
