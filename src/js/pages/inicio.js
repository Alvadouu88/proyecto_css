import '../main.js';
import { productos, config, obtener } from '../api.js';
import { tarjetaProducto, activarBotonesAgregar } from '../components/tarjetaProducto.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { iniciarReveal } from '../utils/reveal.js';

async function pintarCategorias() {
  const categorias = await obtener('categorias');
  document.getElementById('lista-categorias').innerHTML = categorias.map((c, i) => `
    <li class="reveal reveal--${i + 1}">
      <a class="categoria" href="catalogo.html?animal=${c.id}">
        <span class="categoria__icono">${huella()}</span>
        ${c.nombre}
      </a>
    </li>`).join('');
}

async function pintarDestacados() {
  const lista = document.getElementById('lista-destacados');
  try {
    const destacados = (await productos()).filter((p) => p.destacado).slice(0, 4);
    lista.innerHTML = destacados.map(tarjetaProducto).join('');
  } catch {
    lista.innerHTML = '<p class="text-danger">No pudimos cargar los productos. Intenta de nuevo.</p>';
  }
  lista.removeAttribute('aria-busy');
  activarBotonesAgregar(lista);
}

async function pintarMembresia() {
  const { ejemploMembresia: e, contacto } = await config();
  document.getElementById('ejemplo-membresia').innerHTML = `
    <p class="mb-1">${e.texto}</p>
    <p class="precio-grande">${soles(e.precio)}</p>
    <p class="mb-0">${e.detalle}</p>`;
  document.getElementById('boton-whatsapp').href = contacto.whatsappLink;
}

await Promise.all([pintarCategorias(), pintarDestacados(), pintarMembresia()]);
iniciarReveal(); // observa las tarjetas recién creadas
