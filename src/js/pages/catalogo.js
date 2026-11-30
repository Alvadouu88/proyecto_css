import '../main.js';
import { Offcanvas } from 'bootstrap';
import { catalogo, configuracion } from '../datos/repositorio.js';
import { tarjetaProducto, activarBotonesAgregar } from '../components/tarjetaProducto.js';
import { huella } from '../utils/huella.js';
import { iniciarReveal } from '../utils/reveal.js';

const POR_PAGINA = 9;

// Opciones de cada grupo de filtros (valor → texto visible)
const OPCIONES = {
  animal:  { perro: 'Perros', gato: 'Gatos', hamster: 'Hámsteres', ave: 'Aves de crianza' },
  linea:   { alimento: 'Alimento', premios: 'Premios', accesorios: 'Accesorios', ropa: 'Ropa' },
  formato: { kilo: 'Por kilo', saco: 'Saco', unidad: 'Unidad' },
};

// Valor de cada filtro según el Producto y su Categoria (diagrama de clases)
const VALOR = {
  animal: (p) => p.categoria.tipoAnimal,
  linea: (p) => p.categoria.linea,
  formato: (p) => p.formato,
};
let destacados = [];

// Quita tildes y mayúsculas para que "hamster" encuentre "Hámster"
const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const ORDENES = {
  relevancia:    (a, b) => destacados.includes(b.id) - destacados.includes(a.id) || a.id - b.id,
  'precio-asc':  (a, b) => a.precio - b.precio,
  'precio-desc': (a, b) => b.precio - a.precio,
  nombre:        (a, b) => a.nombre.localeCompare(b.nombre, 'es'),
};

// ---------- Elementos ----------
const form = document.getElementById('formFiltros');
const buscar = document.getElementById('buscarCatalogo');
const orden = document.getElementById('orden');
const lista = document.getElementById('listaProductos');
const paginacion = document.getElementById('paginacion');
const conteo = document.getElementById('conteo');
const numFiltros = document.getElementById('numFiltros');
const errorPrecio = document.getElementById('errorPrecio');
const panel = document.getElementById('panelFiltros');

// ---------- Estado (se guarda en la URL para poder compartir el enlace) ----------
function estadoDesdeURL() {
  const u = new URLSearchParams(location.search);
  const lista = (k) => new Set((u.get(k) || '').split(',').filter((v) => v in OPCIONES[k]));
  return {
    q: u.get('q') || '',
    animal: lista('animal'),
    linea: lista('linea'),
    formato: lista('formato'),
    min: u.get('min') || '',
    max: u.get('max') || '',
    orden: u.get('orden') in ORDENES ? u.get('orden') : 'relevancia',
    pagina: Math.max(1, Number(u.get('pagina')) || 1),
  };
}

function guardarEnURL(e) {
  const u = new URLSearchParams();
  if (e.q) u.set('q', e.q);
  for (const k of Object.keys(OPCIONES)) if (e[k].size) u.set(k, [...e[k]].join(','));
  if (e.min) u.set('min', e.min);
  if (e.max) u.set('max', e.max);
  if (e.orden !== 'relevancia') u.set('orden', e.orden);
  if (e.pagina > 1) u.set('pagina', e.pagina);
  history.replaceState(null, '', u.size ? `?${u}` : location.pathname);
}

let estado = estadoDesdeURL();
let todos = [];

// ---------- Pintar controles ----------
function pintarOpciones() {
  for (const [grupo, opciones] of Object.entries(OPCIONES)) {
    form.querySelector(`[data-opciones="${grupo}"]`).innerHTML = Object.entries(opciones).map(([valor, texto]) => `
      <div class="form-check">
        <input class="form-check-input" type="checkbox" name="${grupo}" value="${valor}" id="f-${grupo}-${valor}" ${estado[grupo].has(valor) ? 'checked' : ''}>
        <label class="form-check-label" for="f-${grupo}-${valor}">${texto} <span class="filtros__cuenta" data-cuenta="${grupo}:${valor}"></span></label>
      </div>`).join('');
  }
  form.min.value = estado.min;
  form.max.value = estado.max;
  buscar.value = estado.q;
  orden.value = estado.orden;
}

function leerFormulario() {
  const marcados = (k) => new Set([...form.querySelectorAll(`[name="${k}"]:checked`)].map((c) => c.value));
  return { ...estado, animal: marcados('animal'), linea: marcados('linea'), formato: marcados('formato'), min: form.min.value, max: form.max.value, pagina: 1 };
}

// ---------- Filtrar ----------
function cumple(p, e, ignorar = null) {
  const q = normalizar(e.q.trim());
  return (!q || normalizar(`${p.nombre} ${p.categoria.nombre} ${p.presentacion}`).includes(q))
    && (ignorar === 'animal' || !e.animal.size || e.animal.has(VALOR.animal(p)))
    && (ignorar === 'linea' || !e.linea.size || e.linea.has(VALOR.linea(p)))
    && (ignorar === 'formato' || !e.formato.size || e.formato.has(VALOR.formato(p)))
    && (!e.min || p.precio >= Number(e.min))
    && (!e.max || p.precio <= Number(e.max));
}

// Muestra cuántos productos quedarían al marcar cada opción
function actualizarCuentas() {
  for (const grupo of Object.keys(OPCIONES)) {
    const base = todos.filter((p) => cumple(p, estado, grupo));
    for (const valor of Object.keys(OPCIONES[grupo])) {
      const n = base.filter((p) => VALOR[grupo](p) === valor).length;
      form.querySelector(`[data-cuenta="${grupo}:${valor}"]`).textContent = `(${n})`;
    }
  }
}

function render({ animar = true } = {}) {
  const resultado = todos.filter((p) => cumple(p, estado)).sort(ORDENES[estado.orden]);
  const paginas = Math.max(1, Math.ceil(resultado.length / POR_PAGINA));
  estado.pagina = Math.min(estado.pagina, paginas);
  const visibles = resultado.slice((estado.pagina - 1) * POR_PAGINA, estado.pagina * POR_PAGINA);

  conteo.textContent = resultado.length === 1 ? 'Mostrando 1 producto' : `Mostrando ${resultado.length} productos`;

  const activos = estado.animal.size + estado.linea.size + estado.formato.size + (estado.min || estado.max ? 1 : 0);
  numFiltros.hidden = !activos;
  numFiltros.textContent = activos;

  const pintar = () => {
    lista.innerHTML = visibles.length
      ? visibles.map(tarjetaProducto).join('')
      : `<div class="sin-resultados">
           ${huella('sin-resultados__icono')}
           <p><strong>No encontramos productos</strong> con esos filtros.</p>
           <button type="button" class="btn btn-outline-primary" data-limpiar>Limpiar filtros</button>
         </div>`;
    lista.classList.remove('actualizando');
    lista.removeAttribute('aria-busy');
    iniciarReveal(lista);
  };

  // Desvanece la cuadrícula antes de cambiar su contenido
  if (animar && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lista.classList.add('actualizando');
    setTimeout(pintar, 180);
  } else {
    pintar();
  }

  pintarPaginacion(paginas);
  actualizarCuentas();
  guardarEnURL(estado);
}

function pintarPaginacion(paginas) {
  if (paginas <= 1) { paginacion.innerHTML = ''; return; }
  const boton = (n, contenido, etiqueta, desactivado = false) => `
    <li><button type="button" class="paginacion__boton${n === estado.pagina && !etiqueta ? ' is-actual' : ''}" data-pagina="${n}"
      ${desactivado ? 'disabled' : ''} ${etiqueta ? `aria-label="${etiqueta}"` : `aria-label="Página ${n}"`}
      ${n === estado.pagina && !etiqueta ? 'aria-current="page"' : ''}>${contenido}</button></li>`;
  paginacion.innerHTML =
    boton(estado.pagina - 1, '<i class="bi bi-chevron-left"></i>', 'Página anterior', estado.pagina === 1)
    + Array.from({ length: paginas }, (_, i) => boton(i + 1, i + 1)).join('')
    + boton(estado.pagina + 1, '<i class="bi bi-chevron-right"></i>', 'Página siguiente', estado.pagina === paginas);
}

function precioValido() {
  const ok = !form.min.value || !form.max.value || Number(form.min.value) <= Number(form.max.value);
  errorPrecio.hidden = ok;
  form.min.classList.toggle('is-invalid', !ok);
  form.max.classList.toggle('is-invalid', !ok);
  return ok;
}

function limpiar() {
  form.querySelectorAll('[type="checkbox"]').forEach((c) => { c.checked = false; });
  form.min.value = '';
  form.max.value = '';
  buscar.value = '';
  estado = { ...leerFormulario(), q: '' };
  precioValido();
  render();
}

// ---------- Eventos ----------
form.addEventListener('change', (e) => {
  if (e.target.type === 'number') return; // el precio se aplica con el botón
  estado = leerFormulario();
  render();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!precioValido()) return;
  estado = leerFormulario();
  render();
  Offcanvas.getInstance(panel)?.hide();
});

form.addEventListener('click', (e) => {
  if (e.target.closest('[data-limpiar]')) limpiar();
});

let espera;
buscar.addEventListener('input', () => {
  clearTimeout(espera);
  espera = setTimeout(() => { // espera a que el usuario deje de escribir
    estado = { ...estado, q: buscar.value, pagina: 1 };
    render();
  }, 250);
});

orden.addEventListener('change', () => {
  estado = { ...estado, orden: orden.value, pagina: 1 };
  render();
});

paginacion.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pagina]');
  if (!b || b.disabled) return;
  estado.pagina = Number(b.dataset.pagina);
  render();
  document.querySelector('.catalogo__resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

lista.addEventListener('click', (e) => {
  if (e.target.closest('[data-limpiar]')) limpiar();
});

activarBotonesAgregar(lista);

// ---------- Inicio ----------
pintarOpciones();
try {
  const c = await configuracion();
  destacados = c.destacados;
  todos = await catalogo();
  render({ animar: false });
} catch {
  lista.innerHTML = '<p class="text-danger">No pudimos cargar el catálogo. Intenta de nuevo.</p>';
  conteo.textContent = '';
}
