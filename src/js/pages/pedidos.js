import '../main.js';
import { Modal } from 'bootstrap';
import { obtener, productos, config } from '../api.js';
import { sesion, mascotas, membresias, pedidos } from '../store.js';
import { renderLateralCuenta, exigirSesion } from '../components/lateralCuenta.js';
import { fechasEntrega, fechaCorta } from '../utils/membresia.js';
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
  const [ajustes, todos, basePedidos] = await Promise.all([config(), productos(), obtener('pedidos')]);
  let misMascotas = await mascotas.de(uid, () => obtener('mascotas'));
  let misMembresias = await membresias.de(uid, () => obtener('membresias'));

  // Pedidos del JSON + los hechos en este navegador, del más nuevo al más antiguo
  const misPedidos = [...pedidos.locales().filter((p) => p.usuarioId === uid), ...basePedidos.filter((p) => p.usuarioId === uid)]
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  const PAGOS = { yape: 'Yape', plin: 'Plin', efectivo: 'Efectivo' };
  const ESTADOS = {
    pendiente: { texto: 'Pendiente', clase: 'estado--pendiente' },
    entregado: { texto: 'Entregado', clase: 'estado--confirmado' },
    cancelado: { texto: 'Cancelado', clase: 'estado--cancelado' },
  };
  const reglas = ajustes.membresia;

  // ---------- Membresías ----------
  const lista = document.getElementById('listaMembresias');
  const modal = new Modal('#modalCancelar');
  let porCancelar = null;

  // Próximas 2 entregas a partir de hoy, cada 15 días desde la fecha de inicio
  function proximasEntregas(inicio) {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return fechasEntrega(inicio, reglas.diasEntreEntregas, 60).filter((f) => f >= hoy).slice(0, 2);
  }

  function tarjetaMembresia(m) {
    const mascota = misMascotas.find((x) => x.id === m.mascotaId);
    const producto = todos.find((p) => p.id === m.productoId);
    const pausada = m.estado === 'pausada';
    const entregas = pausada ? [] : proximasEntregas(m.fechaInicio);
    const diasHasta = (f) => Math.round((f - new Date()) / 86400000);

    return `
      <article class="panel membresia-activa${pausada ? ' is-pausada' : ''}" data-id="${m.id}">
        <header class="membresia-activa__cabecera">
          <h3 class="panel__titulo mb-0">Membresía de ${mascota?.nombre ?? 'tu mascota'}</h3>
          <span class="${pausada ? 'estado--pendiente' : 'estado--confirmado'}">${pausada ? 'Pausada' : 'Activa'}</span>
        </header>
        <p class="membresia-activa__detalle">
          ${producto?.nombre ?? 'Alimento'} · alimento ${reglas.tipos[m.tipo].nombre.toLowerCase()} · ${soles(m.precioMensual)} al mes · ${PAGOS[m.metodoPago]}
        </p>
        ${pausada
          ? '<p class="membresia-activa__pausa"><i class="bi bi-pause-circle" aria-hidden="true"></i> Sin entregas mientras esté pausada. Reanúdala cuando quieras.</p>'
          : `<ul class="entregas-proximas">
              ${entregas.map((f, i) => {
                const enCamino = i === 0 && diasHasta(f) <= 2;
                return `
                  <li>
                    <i class="bi bi-truck" aria-hidden="true"></i>
                    <span><small>Próxima entrega</small><strong>${f.toLocaleDateString('es-PE', { weekday: 'short' })} ${fechaCorta(f)}</strong></span>
                    <span class="chip-entrega ${enCamino ? 'chip-entrega--camino' : ''}">${enCamino ? 'En camino' : 'Programada'}</span>
                  </li>`;
              }).join('')}
            </ul>`}
        <div class="membresia-activa__acciones">
          <a href="membresia.html?mascota=${m.mascotaId}" class="btn btn-outline-primary btn-sm">Cambiar plan</a>
          <button type="button" class="btn btn-outline-primary btn-sm" data-pausar>${pausada ? 'Reanudar' : 'Pausar'}</button>
          <button type="button" class="btn btn-link btn-sm" data-cancelar>Cancelar membresía</button>
        </div>
      </article>`;
  }

  function pintarMembresias() {
    const vigentes = misMembresias.filter((m) => m.estado !== 'cancelada');
    lista.innerHTML = vigentes.length
      ? vigentes.map(tarjetaMembresia).join('')
      : `<div class="panel membresia-vacia">
           <i class="bi bi-calendar-heart" aria-hidden="true"></i>
           <p><strong>Aún no tienes membresías.</strong> Recibe el alimento de tu mascota cada 15 días sin preocuparte.</p>
           <a href="membresia.html" class="btn btn-naranja">Calcular membresía</a>
         </div>`;
  }

  function guardar(m, cambios) {
    misMembresias = misMembresias.map((x) => (x.id === m.id ? { ...x, ...cambios } : x));
    membresias.guardarLista(uid, misMembresias);
    // El estado de la mascota sigue al de su membresía
    const estadoMascota = cambios.estado === 'cancelada' ? null : cambios.estado;
    misMascotas = misMascotas.map((x) => (x.id === m.mascotaId ? { ...x, membresia: estadoMascota } : x));
    mascotas.guardarLista(uid, misMascotas);
  }

  lista.addEventListener('click', (e) => {
    const art = e.target.closest('[data-id]');
    if (!art) return;
    const m = misMembresias.find((x) => x.id === art.dataset.id);
    const nombre = misMascotas.find((x) => x.id === m.mascotaId)?.nombre ?? 'tu mascota';

    if (e.target.closest('[data-pausar]')) {
      const pausar = m.estado !== 'pausada';
      guardar(m, { estado: pausar ? 'pausada' : 'activa' });
      pintarMembresias();
      avisar(pausar ? `Membresía de ${nombre} pausada` : `Membresía de ${nombre} reanudada`, pausar ? 'bi-pause-circle' : 'bi-play-circle');
    }
    if (e.target.closest('[data-cancelar]')) {
      porCancelar = m;
      document.getElementById('cancelarNombre').textContent = nombre;
      modal.show();
    }
  });

  document.getElementById('btnConfirmarCancelar').addEventListener('click', () => {
    const art = lista.querySelector(`[data-id="${porCancelar.id}"]`);
    modal.hide();
    art.classList.add('is-saliendo');
    art.addEventListener('animationend', () => {
      guardar(porCancelar, { estado: 'cancelada' });
      pintarMembresias();
      avisar('Membresía cancelada', 'bi-x-circle');
    }, { once: true });
  });

  // ---------- Historial ----------
  const cuerpo = document.getElementById('cuerpoPedidos');
  const filtro = document.getElementById('filtroEstado');

  function pintarPedidos(estado = 'todos') {
    const visibles = misPedidos.filter((p) => estado === 'todos' || p.estado === estado);
    if (!visibles.length) {
      cuerpo.innerHTML = `<tr class="fila-vacia"><td colspan="6">No hay pedidos ${estado === 'todos' ? 'todavía' : 'con este estado'}. <a href="catalogo.html">Ir al catálogo</a></td></tr>`;
      return;
    }
    cuerpo.innerHTML = visibles.map((p, i) => {
      const e = ESTADOS[p.estado] ?? ESTADOS.pendiente;
      // "Ricocan Adulto Carne 15 kg" → solo nombre + presentación corta
      const productosTexto = p.items.map((it) => (it.cantidad > 1 ? `${it.cantidad} × ` : '') + it.nombre.replace(' – ', ' ')).join(', ');
      return `
        <tr style="--i:${i}">
          <td data-label="N° pedido"><strong>${p.id}</strong></td>
          <td data-label="Fecha">${fechaCorta(new Date(p.fecha))}</td>
          <td data-label="Productos" class="tabla-pedidos__productos" title="${productosTexto}">${productosTexto}</td>
          <td data-label="Total" class="text-md-end"><strong>${soles(p.total)}</strong>${p.delivery ? '<small> incl. envío</small>' : ''}</td>
          <td data-label="Pago">${PAGOS[p.metodoPago] ?? p.metodoPago}</td>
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
