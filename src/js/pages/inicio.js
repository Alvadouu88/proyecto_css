import '../main.js';
import { catalogo, configuracion } from '../datos/repositorio.js';
import { tarjetaProducto, activarBotonesAgregar } from '../components/tarjetaProducto.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { iniciarReveal } from '../utils/reveal.js';

// Accesos rápidos al catálogo (por tipo de animal o línea de la Categoria)
const ACCESOS = [
  { nombre: 'Perros', filtro: 'animal=perro' },
  { nombre: 'Gatos', filtro: 'animal=gato' },
  { nombre: 'Hámsteres', filtro: 'animal=hamster' },
  { nombre: 'Aves de crianza', filtro: 'animal=ave' },
  { nombre: 'Premios', filtro: 'linea=premios' },
  { nombre: 'Accesorios y ropa', filtro: 'linea=accesorios,ropa' },
];

function pintarCategorias() {
  document.getElementById('lista-categorias').innerHTML = ACCESOS.map((c, i) => `
    <li class="reveal reveal--${i + 1}">
      <a class="categoria" href="catalogo.html?${c.filtro}">
        <span class="categoria__icono">${huella()}</span>
        ${c.nombre}
      </a>
    </li>`).join('');
}

async function pintarDestacados() {
  const lista = document.getElementById('lista-destacados');
  try {
    const [productos, c] = await Promise.all([catalogo(), configuracion()]);
    const destacados = c.destacados.map((id) => productos.find((p) => p.id === id)).filter(Boolean);
    lista.innerHTML = destacados.map(tarjetaProducto).join('');
  } catch {
    lista.innerHTML = '<p class="text-danger">No pudimos cargar los productos. Intenta de nuevo.</p>';
  }
  lista.removeAttribute('aria-busy');
  activarBotonesAgregar(lista);
}

async function pintarMembresia() {
  const { ejemploMembresia: e, contacto } = await configuracion();
  document.getElementById('ejemplo-membresia').innerHTML = `
    <p class="mb-1">${e.texto}</p>
    <p class="precio-grande">${soles(e.precio)}</p>
    <p class="mb-2">${e.detalle}</p>
    <span class="premio-gratis"><i class="bi bi-gift-fill" aria-hidden="true"></i> Premios gratis</span>`;
  document.getElementById('boton-whatsapp').href = contacto.whatsappLink;
}

await Promise.all([pintarCategorias(), pintarDestacados(), pintarMembresia()]);
iniciarReveal(); // observa las tarjetas recién creadas
