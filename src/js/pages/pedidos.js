import '../main.js';
import { Modal } from 'bootstrap';
import { db, catalogo, configuracion } from '../datos/repositorio.js';
import { pedidosDe } from '../servicios/compra.js';
import { membresiasDe, ponerAlDia, proximasEntregas, proximaRenovacion, guardarMembresia } from '../servicios/membresias.js';
import { sesion } from '../store.js';
import { renderLateralCuenta, exigirSesion } from '../components/lateralCuenta.js';
import { fechaCorta } from '../utils/membresia.js';
import { soles } from '../utils/formato.js';
import { avisar } from '../utils/toast.js';

const contenido = document.querySelector('.area-cliente__contenido');
const usuario = sesion.actual();

if (exigirSesion(contenido)) {
  renderLateralCuenta();
  await iniciar();
}

async function iniciar() {
  const uid = usuario.id;
  const [c, productos, misPedidos, misMascotas] = await Promise.all([
    configuracion(), catalogo({ incluirInactivos: true }), pedidosDe(uid), db.mascotas.donde((m) => m.usuarioId === uid),
  ]);
  const mascotaDe = (m) => misMascotas.find((x) => x.id === m.mascotaId);
  const productoDe = (id) => productos.find((p) => p.id === Number(id));

  // Renovación mensual simulada: programa entregas y registra el pago del mes que empezó
  const misMembresias = await membresiasDe(misMascotas.map((m) => m.id));
  for (const m of misMembresias) await ponerAlDia(m, { c, mascota: mascotaDe(m), productos });

  const PAGOS = { yape: 'Yape', plin: 'Plin', efectivo: 'Efectivo' };
  const ESTADOS_PEDIDO = {
    pendiente: { texto: 'Pendiente', clase: 'estado--pendiente' },
    confirmado: { texto: 'Confirmado', clase: 'estado--confirmado' },
    'en camino': { texto: 'En camino', clase: 'estado--pendiente' },
    entregado: { texto: 'Entregado', clase: 'estado--confirmado' },
    cancelado: { texto: 'Cancelado', clase: 'estado--cancelado' },
  };
  const ESTADOS_MEMBRESIA = {
    activa: { texto: 'Activa', clase: 'estado--confirmado' },
    pausada: { texto: 'Pausada', clase: 'estado--pendiente' },
    cancelada: { texto: 'Cancelada', clase: 'estado--cancelado' },
  };
  const ESTADOS_PAGO = { pendiente: 'por confirmar', confirmado: 'confirmado', rechazado: 'rechazado' };

  // ---------- Membresías ----------
  const lista = document.getElementById('listaMembresias');
  const modal = new Modal('#modalCancelar');
  let porCancelar = null;

  function tarjetaMembresia(m) {
    const mascota = mascotaDe(m);
    const producto = productoDe(m.productoId);
    const pago = m.pagos.at(-1);
    const e = ESTADOS_MEMBRESIA[m.estado];
    const entregas = proximasEntregas(m, c);
    const diasHasta = (f) => Math.round((f - new Date()) / 86400000);
    const cambio = m.cambioPendiente ? productoDe(m.cambioPendiente) : null;

    const avisos = {
      pausada: 'Pausada: no se renovará hasta que la reanudes. Las entregas ya pagadas se respetan.',
      cancelada: 'Cancelada: no se renovará. Te llegan las entregas que ya pagaste.',
    };

    return `
      <article class="panel membresia-activa${m.estado !== 'activa' ? ' is-pausada' : ''}" data-id="${m.id}">
        <header class="membresia-activa__cabecera">
          <h3 class="panel__titulo mb-0">Membresía de ${mascota?.nombre ?? 'tu mascota'}</h3>
          <span class="${e.clase}">${e.texto}</span>
        </header>
        <p class="membresia-activa__detalle">
          ${producto?.nombre ?? 'Alimento'} · alimento ${c.membresia.tipos[producto?.tipoAlimento]?.nombre.toLowerCase() ?? ''} · ${soles(m.precioMensual)} al mes
          ${pago ? `· ${PAGOS[pago.metodo]} (${pago.periodo}: ${ESTADOS_PAGO[pago.estado]})` : ''}
          <span class="premio-gratis premio-gratis--sm"><i class="bi bi-gift-fill" aria-hidden="true"></i> Premios gratis</span>
        </p>
        ${cambio ? `
          <p class="membresia-activa__cambio">
            <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
            Cambio pendiente a <strong>${cambio.nombre}</strong> desde la renovación del <strong>${fechaCorta(proximaRenovacion(m, c))}</strong>.
            <button type="button" class="btn-enlace" data-deshacer>Deshacer</button>
          </p>` : ''}
        ${avisos[m.estado] ? `<p class="membresia-activa__pausa"><i class="bi bi-info-circle" aria-hidden="true"></i> ${avisos[m.estado]}</p>` : ''}
        ${entregas.length ? `
          <ul class="entregas-proximas">
            ${entregas.map((f, i) => {
              const enCamino = i === 0 && !f.renovacion && diasHasta(f.fecha) <= 2;
              return `
                <li>
                  <i class="bi bi-truck" aria-hidden="true"></i>
                  <span><small>${f.renovacion ? 'Al renovar' : 'Próxima entrega'}</small><strong>${f.fecha.toLocaleDateString('es-PE', { weekday: 'short' })} ${fechaCorta(f.fecha)}</strong></span>
                  <span class="chip-entrega ${enCamino ? 'chip-entrega--camino' : ''}">${enCamino ? 'En camino' : 'Programada'}</span>
                </li>`;
            }).join('')}
          </ul>` : ''}
        ${m.estado === 'cancelada' ? '' : `
          <div class="membresia-activa__acciones">
            <a href="membresia.html?mascota=${m.mascotaId}" class="btn btn-outline-primary btn-sm">Cambiar plan</a>
            <button type="button" class="btn btn-outline-primary btn-sm" data-pausar>${m.estado === 'pausada' ? 'Reanudar' : 'Pausar'}</button>
            <button type="button" class="btn btn-link btn-sm" data-cancelar>Cancelar membresía</button>
          </div>`}
      </article>`;
  }

  function pintarMembresias() {
    // Las canceladas se muestran solo mientras les queden entregas ya pagadas
    const visibles = misMembresias.filter((m) => m.estado !== 'cancelada' || proximasEntregas(m, c).length);
    lista.innerHTML = visibles.length
      ? visibles.map(tarjetaMembresia).join('')
      : `<div class="panel membresia-vacia">
           <i class="bi bi-calendar-heart" aria-hidden="true"></i>
           <p><strong>Aún no tienes membresías.</strong> Recibe el alimento de tu mascota cada 15 días, con premios gratis en cada entrega.</p>
           <a href="membresia.html" class="btn btn-naranja">Calcular membresía</a>
         </div>`;
  }

  lista.addEventListener('click', async (e) => {
    const art = e.target.closest('[data-id]');
    if (!art) return;
    const m = misMembresias.find((x) => x.id === Number(art.dataset.id));
    const nombre = mascotaDe(m)?.nombre ?? 'tu mascota';

    if (e.target.closest('[data-pausar]')) {
      const pausar = m.estado !== 'pausada';
      pausar ? m.pausar() : m.reanudar();
      await guardarMembresia(m);
      if (!pausar) await ponerAlDia(m, { c, mascota: mascotaDe(m), productos });
      pintarMembresias();
      avisar(pausar ? `Membresía de ${nombre} pausada` : `Membresía de ${nombre} reanudada`, pausar ? 'bi-pause-circle' : 'bi-play-circle');
    }
    if (e.target.closest('[data-deshacer]')) {
      m.cambiarPlan(productoDe(m.productoId)); // volver al producto actual quita el cambio pendiente
      await guardarMembresia(m);
      pintarMembresias();
      avisar('Se quitó el cambio de plan', 'bi-arrow-counterclockwise');
    }
    if (e.target.closest('[data-cancelar]')) {
      porCancelar = m;
      document.getElementById('cancelarNombre').textContent = nombre;
      modal.show();
    }
  });

  document.getElementById('btnConfirmarCancelar').addEventListener('click', async () => {
    modal.hide();
    porCancelar.cancelar();
    await guardarMembresia(porCancelar);
    pintarMembresias();
    avisar('Membresía cancelada', 'bi-x-circle');
  });

  // ---------- Historial: Pedido + DetallePedido + Pago ----------
  const cuerpo = document.getElementById('cuerpoPedidos');
  const filtro = document.getElementById('filtroEstado');

  function pintarPedidos(estado = 'todos') {
    const visibles = misPedidos.filter((p) => estado === 'todos' || p.estado === estado);
    if (!visibles.length) {
      cuerpo.innerHTML = `<tr class="fila-vacia"><td colspan="6">No hay pedidos ${estado === 'todos' ? 'todavía' : 'con este estado'}. <a href="catalogo.html">Ir al catálogo</a></td></tr>`;
      return;
    }
    cuerpo.innerHTML = visibles.map((p, i) => {
      const e = ESTADOS_PEDIDO[p.estado] ?? ESTADOS_PEDIDO.pendiente;
      const productosTexto = p.detalles
        .map((d) => `${d.cantidad > 1 ? `${d.cantidad} × ` : ''}${d.producto?.nombre ?? 'Producto'} ${d.producto?.presentacion ?? ''}`.trim())
        .join(', ');
      return `
        <tr style="--i:${i}">
          <td data-label="N° pedido"><strong>${p.numero}</strong></td>
          <td data-label="Fecha">${fechaCorta(new Date(p.fecha))}</td>
          <td data-label="Productos" class="tabla-pedidos__productos" title="${productosTexto}">${productosTexto}</td>
          <td data-label="Total" class="text-md-end"><strong>${soles(p.total)}</strong>${p.costoDelivery ? '<small> incl. envío</small>' : ''}</td>
          <td data-label="Pago">${p.pago ? `${PAGOS[p.pago.metodo]}${p.pago.estado !== 'confirmado' ? `<small class="d-block">${ESTADOS_PAGO[p.pago.estado]}</small>` : ''}` : '—'}</td>
          <td data-label="Estado"><span class="${e.clase}">${e.texto}</span></td>
        </tr>`;
    }).join('');
  }

  filtro.addEventListener('click', (e) => {
    const b = e.target.closest('[data-estado]');
    if (!b) return;
    filtro.querySelectorAll('button').forEach((x) => {
      x.classList.toggle('is-activo', x === b);
      x.setAttribute('aria-pressed', x === b);
    });
    pintarPedidos(b.dataset.estado);
  });

  pintarMembresias();
  pintarPedidos();
}
