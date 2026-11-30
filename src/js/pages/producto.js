import '../main.js';
import { catalogo, configuracion } from '../datos/repositorio.js';
import { pedidoDelCarrito } from '../servicios/compra.js';
import { carrito, favoritos } from '../store.js';
import { tarjetaProducto, activarBotonesAgregar } from '../components/tarjetaProducto.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { avisar } from '../utils/toast.js';
import { iniciarReveal } from '../utils/reveal.js';

const contenedor = document.getElementById('producto');
const migas = document.getElementById('migas');
const id = Number(new URLSearchParams(location.search).get('id'));

const [todos, ajustes] = await Promise.all([catalogo(), configuracion()]);
const p = todos.find((x) => x.id === id);
// Cada presentación (kilo, saco…) es un Producto distinto con el mismo nombre y categoría
const mismaLinea = (x) => x.nombre === p?.nombre && x.categoriaId === p?.categoriaId;

if (!p) {
  contenedor.removeAttribute('aria-busy');
  contenedor.innerHTML = `
    <div class="sin-resultados">
      ${huella('sin-resultados__icono')}
      <p><strong>No encontramos este producto.</strong> Puede que ya no esté disponible.</p>
      <a href="catalogo.html" class="btn btn-primary">Volver al catálogo</a>
    </div>`;
} else {
  pintarProducto();
  pintarRelacionados();
}

// ---------- Disponibilidad ----------
function disponibilidad(producto) {
  const { stock } = producto;
  if (!producto.hayStock()) return '<span class="estado--cancelado">Agotado</span>';
  if (stock <= 5) return `<span class="estado--pendiente">¡Últimas ${stock} unidades!</span>`;
  return `<span class="estado--confirmado">Disponible · ${stock} en stock</span>`;
}

// ---------- Aviso de delivery según lo que ya hay en el carrito ----------
function avisoDelivery() {
  // Pedido.calcularSubtotal() sobre lo que ya hay en el carrito
  const sub = pedidoDelCarrito(todos, ajustes).subtotal;
  const falta = ajustes.deliveryGratisDesde - sub;
  return falta <= 0
    ? `Delivery gratis en tu pedido: el subtotal supera ${soles(ajustes.deliveryGratisDesde)}.`
    : `Te faltan ${soles(falta)} para tener delivery gratis.`;
}

function pintarProducto() {
  document.title = `${p.nombre} – ${p.presentacion} | DancyPet`;
  migas.insertAdjacentHTML('beforeend', `
    <li><a href="catalogo.html?linea=${p.categoria.linea}">${p.categoria.nombre}</a></li>
    <li aria-current="page">${p.nombre} – ${p.presentacion}</li>`);

  const presentaciones = todos.filter(mismaLinea);
  const esFavorito = favoritos.tiene(p.id);

  contenedor.removeAttribute('aria-busy');
  contenedor.innerHTML = `
    <div class="galeria">
      <div class="galeria__principal" id="imagenPrincipal">${huella()}</div>
      <div class="galeria__miniaturas" role="group" aria-label="Vistas del producto">
        ${[1, 2, 3, 4].map((n) => `
          <button type="button" class="galeria__mini${n === 1 ? ' is-activa' : ''}" aria-label="Vista ${n}" aria-pressed="${n === 1}">${huella()}</button>`).join('')}
      </div>
    </div>

    <div class="ficha">
      <p class="ficha__categoria">${p.categoria.nombre}${p.tipoAlimento ? ` · ${p.tipoAlimento[0].toUpperCase()}${p.tipoAlimento.slice(1)}` : ''}</p>
      <h1 class="ficha__titulo">${p.nombre} – ${p.presentacion}</h1>
      ${disponibilidad(p)}
      <p class="ficha__precio">${soles(p.precio)}</p>
      <p class="ficha__descripcion">${p.descripcion}</p>

      ${presentaciones.length > 1 ? `
        <fieldset class="ficha__presentaciones">
          <legend>Otras presentaciones <span>(productos independientes)</span></legend>
          <div class="d-flex flex-wrap gap-2">
            ${presentaciones.map((x) => `
              <a href="producto.html?id=${x.id}" class="presentacion${x.id === p.id ? ' is-actual' : ''}"
                 ${x.id === p.id ? 'aria-current="page"' : ''}>${x.presentacion} · ${soles(x.precio)}</a>`).join('')}
          </div>
        </fieldset>` : ''}

      <form class="ficha__compra" id="formCompra">
        <div class="cantidad">
          <button type="button" class="cantidad__btn" data-paso="-1" aria-label="Quitar uno"><i class="bi bi-dash"></i></button>
          <label for="cantidad" class="visually-hidden">Cantidad</label>
          <input type="number" id="cantidad" class="cantidad__valor" value="1" min="1" max="${p.stock}" inputmode="numeric" ${p.hayStock() ? '' : 'disabled'}>
          <button type="button" class="cantidad__btn" data-paso="1" aria-label="Agregar uno"><i class="bi bi-plus"></i></button>
        </div>
        <button type="submit" class="btn btn-primary" ${p.hayStock() ? '' : 'disabled'}>
          ${p.hayStock() ? 'Agregar al carrito' : 'Sin stock'}
        </button>
        <button type="button" class="favorito${esFavorito ? ' is-activo' : ''}" id="btnFavorito"
                aria-pressed="${esFavorito}" aria-label="Guardar en favoritos">
          <i class="bi ${esFavorito ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i>
        </button>
      </form>

      <p class="ficha__delivery" id="avisoDelivery" aria-live="polite">
        <i class="bi bi-truck" aria-hidden="true"></i><span>${avisoDelivery()}</span>
      </p>
    </div>`;

  activarCompra();
  activarGaleria();
}

function activarCompra() {
  const form = document.getElementById('formCompra');
  const input = form.cantidad;
  const limitar = (n) => Math.min(Math.max(1, n || 1), p.stock);

  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-paso]');
    if (b) input.value = limitar(Number(input.value) + Number(b.dataset.paso));
  });
  input.addEventListener('change', () => { input.value = limitar(Number(input.value)); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cantidad = limitar(Number(input.value));
    carrito.agregar(p.id, cantidad);
    avisar(`${cantidad} × ${p.nombre} agregado al carrito`);
  });

  // Cualquier cambio en el carrito (también desde "relacionados") actualiza el aviso
  const aviso = document.getElementById('avisoDelivery');
  document.addEventListener('carrito:cambio', () => {
    aviso.querySelector('span').textContent = avisoDelivery();
    aviso.classList.remove('is-actualizado');
    void aviso.offsetWidth; // reinicia la animación
    aviso.classList.add('is-actualizado');
  });

  const fav = document.getElementById('btnFavorito');
  fav.addEventListener('click', () => {
    const activo = favoritos.alternar(p.id);
    fav.classList.toggle('is-activo', activo);
    fav.setAttribute('aria-pressed', activo);
    fav.querySelector('i').className = `bi ${activo ? 'bi-heart-fill' : 'bi-heart'}`;
    avisar(activo ? 'Guardado en favoritos' : 'Quitado de favoritos', activo ? 'bi-heart-fill' : 'bi-heart');
  });
}

// Las miniaturas cambian la vista principal (con fotos reales cambiaría el src)
function activarGaleria() {
  const principal = document.getElementById('imagenPrincipal');
  document.querySelector('.galeria__miniaturas').addEventListener('click', (e) => {
    const b = e.target.closest('.galeria__mini');
    if (!b) return;
    document.querySelectorAll('.galeria__mini').forEach((m) => {
      m.classList.toggle('is-activa', m === b);
      m.setAttribute('aria-pressed', m === b);
    });
    principal.classList.remove('is-cambiando');
    void principal.offsetWidth;
    principal.classList.add('is-cambiando');
  });
}

function pintarRelacionados() {
  // Mismo animal, distinto grupo; primero los de la misma línea
  const relacionados = todos
    .filter((x) => x.categoria.tipoAnimal === p.categoria.tipoAnimal && !mismaLinea(x))
    .sort((a, b) => (b.categoriaId === p.categoriaId) - (a.categoriaId === p.categoriaId))
    .slice(0, 4);
  if (!relacionados.length) return;
  const lista = document.getElementById('relacionados');
  lista.innerHTML = relacionados.map(tarjetaProducto).join('');
  document.getElementById('seccionRelacionados').hidden = false;
  activarBotonesAgregar(lista);
  iniciarReveal();
}
