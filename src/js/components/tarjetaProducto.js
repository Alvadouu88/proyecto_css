import { carrito } from '../store.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { avisar } from '../utils/toast.js';

// Componente "tarjeta de producto" (Figma 4:5). Recibe un objeto Producto con su Categoria.
export const tarjetaProducto = (p, i = 0) => `
  <article class="tarjeta-producto reveal reveal--${(i % 4) + 1}">
    <a href="producto.html?id=${p.id}" class="tarjeta-producto__imagen" aria-label="Ver ${p.nombre}, ${p.presentacion}">
      ${p.imagen ? `<img src="${p.imagen}" alt="" loading="lazy">` : huella()}
    </a>
    <div class="tarjeta-producto__cuerpo">
      <p class="tarjeta-producto__categoria">${p.categoria.nombre}</p>
      <h3 class="tarjeta-producto__nombre"><a href="producto.html?id=${p.id}">${p.nombre}</a></h3>
      <span class="chip">${p.presentacion}</span>
      <div class="tarjeta-producto__pie">
        <p class="tarjeta-producto__precio">${soles(p.precio)}</p>
        ${p.hayStock()
          ? `<button type="button" class="btn btn-primary btn-sm" data-agregar="${p.id}">Agregar</button>`
          : '<span class="estado--cancelado">Agotado</span>'}
      </div>
    </div>
  </article>`;

// Un solo listener para todos los botones "Agregar" de la página (delegación de eventos)
export function activarBotonesAgregar(raiz = document) {
  raiz.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-agregar]');
    if (!boton) return;
    carrito.agregar(Number(boton.dataset.agregar));
    avisar('Producto agregado al carrito');
  });
}
