// Gestión de pedidos (HU15 · RF18 · RN07): ver pedidos, confirmar pagos y cambiar el estado.
import { Modal } from 'bootstrap';
import { iniciarAdmin } from './base.js';
import { ESTADOS_PEDIDO } from '../modelo/index.js';
import { pedidosCompletos, cambiarEstadoPedido, confirmarPago } from '../servicios/admin.js';
import { soles } from '../utils/formato.js';
import { fotoProducto } from '../utils/foto.js';
import { avisar } from '../utils/toast.js';

const POR_PAGINA = 15;
const NOMBRES = { pendiente: 'Pendiente', confirmado: 'Confirmado', 'en camino': 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' };
const CLASES = { pendiente: 'pendiente', confirmado: 'confirmado', 'en camino': 'pendiente', entregado: 'confirmado', cancelado: 'cancelado' };
const METODOS = { yape: 'Yape', plin: 'Plin', efectivo: 'Efectivo' };
const ESTADO_PAGO = { pendiente: 'Por confirmar', confirmado: 'Confirmado', rechazado: 'Rechazado' };

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const fecha = (f) => new Date(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }).replace('.', '');
const hora = (f) => new Date(f).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

if (iniciarAdmin()) await iniciar();

async function iniciar() {
  const pedidos = await pedidosCompletos();
  const cuerpo = document.getElementById('cuerpoPedidos');
  const buscar = document.getElementById('buscarPedido');
  const filtros = document.getElementById('filtroPedidos');
  const btnMas = document.getElementById('btnMas');
  const modalDetalle = new Modal('#modalDetalle');
  const modalCancelar = new Modal('#modalCancelar');

  const params = new URLSearchParams(location.search);
  let filtro = params.get('pago') === 'pendiente' ? 'pago' : params.get('estado') ?? 'todos';
  let mostrar = POR_PAGINA;

  // Pago con Yape/Plin que la administradora debe verificar (RN07). El efectivo se confirma al entregar.
  const pagoPorConfirmar = (p) => p.pago?.estado === 'pendiente' && p.pago.metodo !== 'efectivo' && p.estado !== 'cancelado';

  const CRITERIOS = {
    todos: () => true,
    pago: pagoPorConfirmar,
    'por-despachar': (p) => ['pendiente', 'confirmado'].includes(p.estado),
    'en camino': (p) => p.estado === 'en camino',
    entregado: (p) => p.estado === 'entregado',
    cancelado: (p) => p.estado === 'cancelado',
  };

  function pintarResumen() {
    const n = (criterio) => pedidos.filter(CRITERIOS[criterio]).length;
    const hoy = new Date().toDateString();
    const deHoy = pedidos.filter((p) => new Date(p.fecha).toDateString() === hoy);
    document.getElementById('resumenPedidos').innerHTML = `
      <button type="button" class="resumen-chip resumen-chip--aviso" data-ir="pago"><strong>${n('pago')}</strong> ${n('pago') === 1 ? 'pago' : 'pagos'} por confirmar</button>
      <button type="button" class="resumen-chip" data-ir="por-despachar"><strong>${n('por-despachar')}</strong> por despachar</button>
      <button type="button" class="resumen-chip" data-ir="en camino"><strong>${n('en camino')}</strong> en camino</button>
      <span class="resumen-chip resumen-chip--info"><strong>${deHoy.length}</strong> ${deHoy.length === 1 ? 'pedido' : 'pedidos'} hoy · ${soles(deHoy.reduce((s, p) => s + p.total, 0))}</span>`;
  }

  function celdaPago(p) {
    if (!p.pago) return '—';
    const { pago } = p;
    return `
      <span class="pago">
        <span class="pago__metodo pago__metodo--${pago.metodo}">${METODOS[pago.metodo]}</span>
        ${pago.numeroOperacion ? `<small>Op. ${pago.numeroOperacion}</small>` : ''}
        <small class="pago__estado pago__estado--${pago.estado}">${ESTADO_PAGO[pago.estado]}</small>
        ${pagoPorConfirmar(p) ? `
          <span class="pago__acciones">
            <button type="button" class="btn btn-confirmado btn-sm" data-pago="confirmar">Confirmar</button>
            <button type="button" class="btn btn-link btn-sm p-0" data-pago="rechazar">Rechazar</button>
          </span>` : ''}
      </span>`;
  }

  function selectorEstado(p) {
    if (p.estado === 'cancelado') return `<span class="estado--cancelado">Cancelado</span>`;
    return `
      <label class="visually-hidden" for="estado-${p.id}">Estado del pedido ${p.numero}</label>
      <select class="form-select form-select-sm selector-estado selector-estado--${CLASES[p.estado]}" id="estado-${p.id}" data-estado>
        ${ESTADOS_PEDIDO.map((e) => `<option value="${e}" ${e === p.estado ? 'selected' : ''}>${NOMBRES[e]}</option>`).join('')}
      </select>`;
  }

  function pintar() {
    const q = buscar.value.trim().toLowerCase();
    const visibles = pedidos
      .filter(CRITERIOS[filtro] ?? CRITERIOS.todos)
      .filter((p) => !q || `${p.numero} ${p.usuario?.nombre ?? ''}`.toLowerCase().includes(q));
    document.getElementById('conteo').textContent = plural(visibles.length, 'pedido', 'pedidos');
    btnMas.hidden = visibles.length <= mostrar;

    cuerpo.innerHTML = visibles.length ? visibles.slice(0, mostrar).map((p, i) => {
      const productos = p.detalles.map((d) => `${d.cantidad} × ${d.producto?.nombre ?? 'Producto'} ${d.producto?.presentacion ?? ''}`).join(', ');
      return `
        <tr style="--i:${Math.min(i, 10)}" data-id="${p.id}">
          <td data-label="Pedido">
            <button type="button" class="btn-enlace fw-bold" data-detalle>${p.numero}</button>
            <small class="d-block">${fecha(p.fecha)} · ${hora(p.fecha)}</small>
          </td>
          <td data-label="Cliente">${p.usuario?.nombre ?? '—'}<small class="d-block">${p.direccion?.direccion ?? ''}</small></td>
          <td data-label="Productos" class="tabla-pedidos__productos" title="${productos}">${productos}</td>
          <td data-label="Total" class="text-md-end"><strong>${soles(p.total)}</strong>${p.costoDelivery ? '<small class="d-block">incl. envío</small>' : ''}</td>
          <td data-label="Pago">${celdaPago(p)}</td>
          <td data-label="Estado">${selectorEstado(p)}</td>
        </tr>`;
    }).join('') : '<tr class="fila-vacia"><td colspan="6">No hay pedidos con este filtro.</td></tr>';
  }

  function elegirFiltro(nuevo) {
    filtro = nuevo;
    mostrar = POR_PAGINA;
    filtros.querySelectorAll('button').forEach((x) => {
      x.classList.toggle('is-activo', x.dataset.filtro === filtro);
      x.setAttribute('aria-pressed', x.dataset.filtro === filtro);
    });
    pintar();
  }

  filtros.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtro]');
    if (b) elegirFiltro(b.dataset.filtro);
  });
  document.getElementById('resumenPedidos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b) elegirFiltro(b.dataset.ir);
  });
  buscar.addEventListener('input', () => { mostrar = POR_PAGINA; pintar(); });
  btnMas.addEventListener('click', () => { mostrar += POR_PAGINA; pintar(); });

  const pedidoDe = (el) => pedidos.find((p) => p.id === Number(el.closest('[data-id]').dataset.id));

  // ---------- Pagos ----------
  cuerpo.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pago]');
    if (b) {
      const p = pedidoDe(b);
      const confirmar = b.dataset.pago === 'confirmar';
      await confirmarPago(p.pago, confirmar);
      // Con el pago confirmado, el pedido pendiente pasa a confirmado
      if (confirmar && p.estado === 'pendiente') await cambiarEstadoPedido(p, 'confirmado');
      avisar(confirmar ? `Pago de ${p.numero} confirmado` : `Pago de ${p.numero} rechazado`, confirmar ? 'bi-check-circle-fill' : 'bi-x-circle');
      pintarResumen();
      pintar();
    }
    if (e.target.closest('[data-detalle]')) abrirDetalle(pedidoDe(e.target));
  });

  // ---------- Estado ----------
  let porCancelar = null;
  cuerpo.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-estado]')) return;
    const p = pedidoDe(e.target);
    if (e.target.value === 'cancelado') {
      porCancelar = p;
      e.target.value = p.estado; // se aplica solo si confirma
      document.getElementById('cancelarNumero').textContent = p.numero;
      modalCancelar.show();
      return;
    }
    await cambiarEstadoPedido(p, e.target.value);
    avisar(`${p.numero}: ${NOMBRES[p.estado].toLowerCase()}`, 'bi-truck');
    pintarResumen();
    pintar();
  });

  document.getElementById('btnConfirmarCancelar').addEventListener('click', async () => {
    modalCancelar.hide();
    await cambiarEstadoPedido(porCancelar, 'cancelado');
    avisar(`${porCancelar.numero} cancelado`, 'bi-x-circle');
    pintarResumen();
    pintar();
  });

  // ---------- Detalle ----------
  function abrirDetalle(p) {
    document.getElementById('detalleTitulo').innerHTML = `Pedido ${p.numero} <span class="estado--${CLASES[p.estado]} ms-2">${NOMBRES[p.estado]}</span>`;
    const tel = p.usuario?.telefono ?? '';
    document.getElementById('detalleCuerpo').innerHTML = `
      <dl class="detalle-pedido">
        <div><dt>Fecha</dt><dd>${new Date(p.fecha).toLocaleString('es-PE', { dateStyle: 'long', timeStyle: 'short' })}</dd></div>
        <div><dt>Cliente</dt><dd>${p.usuario?.nombre ?? '—'}<br><small>${p.usuario?.correo ?? ''}</small></dd></div>
        <div><dt>Teléfono</dt><dd>${tel ? `<a href="https://wa.me/51${tel}" target="_blank" rel="noopener">${tel} <i class="bi bi-whatsapp" aria-hidden="true"></i><span class="visually-hidden">(abre WhatsApp)</span></a>` : '—'}</dd></div>
        <div><dt>Entrega en</dt><dd>${p.direccion?.texto ?? '—'}</dd></div>
        <div><dt>Pago</dt><dd>${p.pago ? `${METODOS[p.pago.metodo]}${p.pago.numeroOperacion ? ` · Op. ${p.pago.numeroOperacion}` : ''} · ${ESTADO_PAGO[p.pago.estado].toLowerCase()}` : '—'}</dd></div>
      </dl>
      <ul class="detalle-pedido__items">
        ${p.detalles.map((d) => `
          <li>
            <span class="miniatura">${fotoProducto(d.producto)}</span>
            <span><strong>${d.producto?.nombre ?? 'Producto'}</strong><small>${d.producto?.presentacion ?? ''} · ${d.cantidad} × ${soles(d.precioUnitario)}</small></span>
            <strong>${soles(d.calcularSubtotal())}</strong>
          </li>`).join('')}
      </ul>
      <dl class="detalle-pedido__totales">
        <div><dt>Subtotal</dt><dd>${soles(p.subtotal)}</dd></div>
        <div><dt>Delivery</dt><dd>${p.costoDelivery ? soles(p.costoDelivery) : 'Gratis'}</dd></div>
        <div class="is-total"><dt>Total</dt><dd>${soles(p.total)}</dd></div>
      </dl>`;
    modalDetalle.show();
  }

  pintarResumen();
  elegirFiltro(filtro);
}
