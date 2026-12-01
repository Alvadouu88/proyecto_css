import '../main.js';
import { Modal } from 'bootstrap';
import { Direccion } from '../modelo/index.js';
import { catalogo, configuracion } from '../datos/repositorio.js';
import { pedidoDelCarrito, registrarPedido } from '../servicios/compra.js';
import { usuarioActual, direccionesDe } from '../servicios/cuenta.js';
import { carrito } from '../store.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { fotoProducto } from '../utils/foto.js';
import { avisar } from '../utils/toast.js';

const [todos, ajustes, usuario] = await Promise.all([catalogo(), configuracion(), usuarioActual()]);
const direcciones = usuario ? await direccionesDe(usuario.id) : [];
const buscar = (id) => todos.find((p) => p.id === id);

// ---------- Elementos ----------
const form = document.getElementById('formCompra');
const lista = document.getElementById('listaCarrito');
const cantidadTitulo = document.getElementById('carritoCantidad');
const pasos = document.getElementById('pasosCompra');
const pagoQR = document.getElementById('pagoQR');
const pagoEfectivo = document.getElementById('pagoEfectivo');
const errorMetodo = document.getElementById('errorMetodo');
const res = {
  subtotal: document.getElementById('resSubtotal'),
  delivery: document.getElementById('resDelivery'),
  nota: document.getElementById('resNota'),
  barra: document.getElementById('barraDelivery'),
  total: document.getElementById('resTotal'),
  boton: document.getElementById('btnConfirmar'),
};

// ---------- Cálculos: Pedido.calcularSubtotal(), calcularDelivery(c) y calcularTotal() ----------
function calcular() {
  const pedido = pedidoDelCarrito(todos, ajustes);
  const { subtotal, costoDelivery: delivery, total } = pedido;
  return { pedido, subtotal, delivery, total, gratis: subtotal >= ajustes.deliveryGratisDesde };
}

// ---------- Entrega: Direccion del usuario ----------
function pintarEntrega() {
  document.getElementById('avisoSesion').hidden = !!usuario;
  document.getElementById('zonaEntrega').hidden = !usuario;
  if (!usuario) {
    res.boton.textContent = 'Inicia sesión para pedir';
    return;
  }
  document.getElementById('recibe').innerHTML =
    `<i class="bi bi-person" aria-hidden="true"></i> Recibe: <strong>${usuario.nombre}</strong> · ${usuario.telefono}`;
  document.getElementById('listaDirecciones').innerHTML = direcciones.map((d, i) => `
    <label class="opcion">
      <input type="radio" name="direccionId" value="${d.id}" ${i === 0 ? 'checked' : ''}>
      <span class="opcion__icono opcion__icono--lugar"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i></span>
      <span class="opcion__texto"><strong>${d.alias}${d.esPrincipal ? ' <span class="chip">Principal</span>' : ''}</strong><small>${d.texto}</small></span>
    </label>`).join('') + `
    <label class="opcion">
      <input type="radio" name="direccionId" value="nueva" ${direcciones.length ? '' : 'checked'}>
      <span class="opcion__icono opcion__icono--lugar"><i class="bi bi-plus-lg" aria-hidden="true"></i></span>
      <span class="opcion__texto"><strong>Otra dirección</strong><small>Se guarda en tu cuenta</small></span>
    </label>`;
  cambiarDireccion();
}

function cambiarDireccion() {
  const nueva = form.direccionId?.value === 'nueva';
  document.getElementById('nuevaDireccion').hidden = !nueva;
  form.direccion.required = nueva;
  document.getElementById('errorDireccion').hidden = true;
}

// ---------- Lista del carrito ----------
function pintarLista() {
  const items = carrito.items().filter((i) => buscar(i.id));
  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  cantidadTitulo.textContent = unidades ? `(${unidades} ${unidades === 1 ? 'producto' : 'productos'})` : '';

  if (!items.length) {
    lista.innerHTML = `
      <li class="carrito-vacio">
        ${huella('sin-resultados__icono')}
        <p><strong>Tu carrito está vacío.</strong> Agrega productos desde el catálogo.</p>
        <a href="catalogo.html" class="btn btn-primary">Ir al catálogo</a>
      </li>`;
    return;
  }

  lista.innerHTML = items.map(({ id, cantidad }) => {
    const p = buscar(id);
    return `
      <li class="item-carrito" data-id="${id}">
        <a href="producto.html?id=${id}" class="item-carrito__imagen" tabindex="-1" aria-hidden="true">${fotoProducto(p)}</a>
        <div class="item-carrito__info">
          <a href="producto.html?id=${id}" class="item-carrito__nombre">${p.nombre}</a>
          <span class="item-carrito__presentacion">${p.presentacion} · ${soles(p.precio)} c/u</span>
        </div>
        <div class="cantidad cantidad--sm">
          <button type="button" class="cantidad__btn" data-paso="-1" aria-label="Quitar uno de ${p.nombre}"><i class="bi bi-dash"></i></button>
          <label class="visually-hidden" for="cant-${id}">Cantidad de ${p.nombre}</label>
          <input type="number" class="cantidad__valor" id="cant-${id}" value="${cantidad}" min="1" max="${p.stock}" inputmode="numeric">
          <button type="button" class="cantidad__btn" data-paso="1" aria-label="Agregar uno de ${p.nombre}"><i class="bi bi-plus"></i></button>
        </div>
        <span class="item-carrito__total">${soles(p.precio * cantidad)}</span>
        <button type="button" class="item-carrito__quitar" data-quitar aria-label="Quitar ${p.nombre} del carrito"><i class="bi bi-trash3"></i></button>
      </li>`;
  }).join('');
}

// ---------- Resumen ----------
function pintarResumen() {
  const { subtotal, delivery, gratis, total } = calcular();
  res.subtotal.textContent = soles(subtotal);
  res.delivery.textContent = subtotal === 0 ? '—' : gratis ? 'Gratis' : soles(delivery);
  res.delivery.classList.toggle('text-confirmado', gratis);
  res.nota.textContent = subtotal === 0 ? ''
    : gratis ? `Delivery gratis porque tu subtotal es mayor o igual a ${soles(ajustes.deliveryGratisDesde)}.`
    : `Agrega ${soles(ajustes.deliveryGratisDesde - subtotal)} más y el delivery es gratis.`;
  res.nota.classList.toggle('is-gratis', gratis);
  // Barra de progreso hacia el delivery gratis (usa una variable CSS)
  res.barra.style.setProperty('--progreso', Math.min(1, subtotal / ajustes.deliveryGratisDesde));
  res.total.textContent = soles(total);
  res.boton.disabled = subtotal === 0;

  // Texto del QR con el monto actualizado
  const metodo = form.metodo.value;
  if (metodo === 'yape' || metodo === 'plin') {
    const nombre = metodo === 'yape' ? 'Yapea' : 'Plinea';
    document.getElementById('instruccionQR').textContent =
      `${nombre} ${soles(total)} al ${ajustes.contacto.whatsapp} (DancyPet) e ingresa el número de operación. Tu pedido queda pendiente hasta que confirmemos el pago.`;
  }
  actualizarPasos();
}

function actualizarTodo() {
  pintarLista();
  pintarResumen();
}

// ---------- Indicador de pasos ----------
function actualizarPasos(confirmado = false) {
  const entregaLista = !!usuario && !!form.direccionId?.value && form.direccion.checkValidity();
  // Tras confirmar, el carrito queda vacío pero todos los pasos están completos
  const estado = confirmado ? { carrito: true, entrega: true, pago: true, confirmacion: true } : {
    carrito: carrito.items().length > 0,
    entrega: entregaLista,
    pago: !!form.metodo.value && form.operacion.checkValidity() && form.pagaCon.checkValidity(),
    confirmacion: false,
  };
  const actual = Object.keys(estado).find((k) => !estado[k]) ?? 'confirmacion';
  pasos.querySelectorAll('li').forEach((li) => {
    li.classList.toggle('is-hecho', estado[li.dataset.paso]);
    li.classList.toggle('is-actual', li.dataset.paso === actual);
    li.toggleAttribute('aria-current', li.dataset.paso === actual);
  });
}

// ---------- QR de ejemplo (dibujado con CSS Grid) ----------
function pintarQR() {
  const n = 21;
  const esquina = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => {
    const dx = x - a; const dy = y - b;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
    return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5);
  });
  const enEsquina = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x - a >= 0 && x - a <= 7 && y - b >= 0 && y - b <= 7);
  let celdas = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const lleno = enEsquina(x, y) ? esquina(x, y) : ((x * 7 + y * 13 + x * y) % 5) < 2;
      celdas += `<span${lleno ? ' class="on"' : ''}></span>`;
    }
  }
  document.getElementById('qr').innerHTML = celdas;
}

// ---------- Método de pago ----------
function cambiarMetodo() {
  const metodo = form.metodo.value;
  const conQR = metodo === 'yape' || metodo === 'plin';
  pagoQR.hidden = !conQR;
  pagoEfectivo.hidden = metodo !== 'efectivo';
  form.operacion.required = conQR;
  if (metodo !== 'efectivo') { form.pagaCon.value = ''; form.pagaCon.setCustomValidity(''); }
  errorMetodo.hidden = true;
  form.querySelectorAll('.metodo').forEach((m) => m.classList.toggle('is-elegido', m.querySelector('input').checked));
  pintarResumen();
}

// ---------- Eventos de la lista ----------
lista.addEventListener('click', (e) => {
  const item = e.target.closest('.item-carrito');
  if (!item) return;
  const id = Number(item.dataset.id);
  const p = buscar(id);
  const input = item.querySelector('.cantidad__valor');

  const paso = e.target.closest('[data-paso]');
  if (paso) {
    const nueva = Math.min(Math.max(1, Number(input.value) + Number(paso.dataset.paso)), p.stock);
    if (nueva !== Number(input.value)) carrito.cambiar(id, nueva);
  }

  if (e.target.closest('[data-quitar]')) {
    // Animación de salida antes de borrar
    item.classList.add('is-saliendo');
    item.addEventListener('animationend', () => carrito.quitar(id), { once: true });
  }
});

lista.addEventListener('change', (e) => {
  const item = e.target.closest('.item-carrito');
  if (!item) return;
  const p = buscar(Number(item.dataset.id));
  carrito.cambiar(p.id, Math.min(Math.max(1, Number(e.target.value) || 1), p.stock));
});

document.addEventListener('carrito:cambio', actualizarTodo);

// ---------- Eventos del formulario ----------
form.addEventListener('change', (e) => {
  if (e.target.name === 'metodo') cambiarMetodo();
  if (e.target.name === 'direccionId') cambiarDireccion();
});
form.addEventListener('input', () => actualizarPasos());

form.pagaCon.addEventListener('input', () => {
  const { total } = calcular();
  const valor = Number(form.pagaCon.value);
  form.pagaCon.setCustomValidity(form.pagaCon.value && valor < total ? 'Monto menor al total' : '');
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!usuario) {
    location.href = 'registro.html?next=carrito.html#login';
    return;
  }
  form.classList.add('was-validated');
  errorMetodo.hidden = !!form.metodo.value;

  if (!form.checkValidity() || !carrito.items().length) {
    // Lleva al usuario al primer campo con error
    form.querySelector('input:invalid')?.focus(); // (los fieldset también cumplen :invalid)
    return;
  }
  confirmarPedido();
});

async function confirmarPedido() {
  const { pedido } = calcular();
  // Direccion: una guardada o una nueva que se agrega a la cuenta
  const direccion = form.direccionId.value === 'nueva'
    ? new Direccion({
      usuarioId: usuario.id,
      alias: form.alias.value.trim() || 'Otra',
      direccion: form.direccion.value.trim(),
      referencia: form.referencia.value.trim(),
      distrito: form.distrito.value,
      esPrincipal: direcciones.length === 0,
    })
    : direcciones.find((d) => d.id === Number(form.direccionId.value));

  let pago;
  try {
    ({ pago } = await registrarPedido({
      pedido, usuario, direccion, metodo: form.metodo.value, numeroOperacion: form.operacion.value,
    }));
  } catch (error) {
    avisar(error.message, 'bi-exclamation-triangle-fill');
    return;
  }

  const lineas = pedido.detalles.map((d) => `• ${d.cantidad} × ${d.producto.nombre} (${d.producto.presentacion}): ${soles(d.calcularSubtotal())}`).join('\n');
  const mensaje = `Hola DancyPet, soy ${usuario.nombre}. Hice el pedido ${pedido.numero}:\n${lineas}\nTotal: ${soles(pedido.total)} (${pago.metodo})\nDirección: ${direccion.texto}`;
  document.getElementById('btnWhatsapp').href = `${ajustes.contacto.whatsappLink}?text=${encodeURIComponent(mensaje)}`;
  document.getElementById('confirmacionTexto').innerHTML =
    `Tu pedido <strong>${pedido.numero}</strong> por <strong>${soles(pedido.total)}</strong> quedó <span class="estado--pendiente">pendiente</span>. Te avisaremos por WhatsApp cuando salga a reparto.`;

  form.classList.remove('was-validated');
  actualizarPasos(true);
  new Modal('#modalConfirmacion').show();
}

// ---------- Inicio ----------
pintarEntrega();
pintarQR();
actualizarTodo();
