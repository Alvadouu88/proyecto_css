// Gestión de membresías (HU16 · RF19 · RN02): estado de cada membresía y entregas de cada quincena.
import { iniciarAdmin } from './base.js';
import { membresiasCompletas, entregasEntre, quincenaDe, guardarMembresia, confirmarPago } from '../servicios/admin.js';
import { proximasEntregas } from '../servicios/membresias.js';
import { soles } from '../utils/formato.js';
import { fotoProducto } from '../utils/foto.js';
import { huella } from '../utils/huella.js';
import { avisar } from '../utils/toast.js';

const ESTADOS = {
  activa: { texto: 'Activa', clase: 'confirmado' },
  pausada: { texto: 'Pausada', clase: 'pendiente' },
  cancelada: { texto: 'Cancelada', clase: 'cancelado' },
};
const METODOS = { yape: 'Yape', plin: 'Plin', efectivo: 'Efectivo' };
const kg = (n) => `${n.toLocaleString('es-PE', { maximumFractionDigits: 2 })} kg`;
const diaLargo = (f) => f.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
const diaCorto = (f) => f.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');

if (iniciarAdmin()) await iniciar();

async function iniciar() {
  const { c, membresias } = await membresiasCompletas();
  const hoy = new Date();
  hoy.setHours(12, 0, 0, 0);

  // Kg de alimento que lleva cada entrega: ración diaria × días entre entregas
  const kgPorEntrega = (m) => (m.racion ? (m.racion.gramos * c.diasEntreEntregas) / 1000 : 0);
  // 1.ª o 2.ª entrega del mes de la membresía (para las que aún no se programan)
  const numeroQuincena = (m, fecha) => {
    const dias = Math.round((fecha - m.inicioDelMes(0, c.diasPorMes)) / 86400000);
    return dias % c.diasPorMes < c.diasEntreEntregas ? 1 : 2;
  };

  // ---------- Resumen ----------
  const cuenta = (estado) => membresias.filter((m) => m.estado === estado).length;
  const recurrente = membresias.filter((m) => m.estado === 'activa').reduce((s, m) => s + m.precioMensual, 0);
  document.getElementById('resumenMembresias').innerHTML = `
    ${['activa', 'pausada', 'cancelada'].map((e) => `<span class="resumen-chip"><strong>${cuenta(e)}</strong> ${e}${cuenta(e) === 1 ? '' : 's'}</span>`).join('')}
    <span class="resumen-chip resumen-chip--info"><strong>${soles(recurrente)}</strong> al mes en membresías activas</span>`;

  // ---------- Quincena ----------
  let referencia = new Date(hoy);
  const lista = document.getElementById('listaEntregas');

  function pintarQuincena() {
    const q = quincenaDe(referencia);
    const mes = q.desde.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
    document.getElementById('quincenaRango').textContent = `${q.numero === 1 ? 'Primera' : 'Segunda'} quincena: del ${q.desde.getDate()} al ${q.hasta.getDate()} de ${mes}`;

    const entregas = membresias.flatMap((m) => entregasEntre(m, c, q.desde, q.hasta).map((e) => ({ ...e, m })))
      .sort((a, b) => a.fecha - b.fecha || a.m.mascota.nombre.localeCompare(b.m.mascota.nombre));

    // Qué preparar: kg por producto de las entregas que faltan
    const faltan = entregas.filter((e) => !e.entrega || e.entrega.estado === 'programada');
    // Se agrupa por alimento (nombre), no por presentación: lo que importa es cuántos kg pesar
    const porProducto = new Map();
    for (const e of faltan) {
      const clave = e.m.producto?.nombre ?? 'Alimento';
      const t = porProducto.get(clave) ?? { producto: e.m.producto, kg: 0, entregas: 0 };
      t.kg += kgPorEntrega(e.m);
      t.entregas += 1;
      porProducto.set(clave, t);
    }
    const totalKg = [...porProducto.values()].reduce((s, t) => s + t.kg, 0);
    document.getElementById('preparar').innerHTML = `
      <h3 class="quincena__subtitulo">Para preparar</h3>
      <p class="quincena__total"><strong>${faltan.length}</strong> ${faltan.length === 1 ? 'entrega' : 'entregas'} · <strong>${kg(totalKg)}</strong> de alimento</p>
      ${porProducto.size ? `
        <ul class="quincena__productos">
          ${[...porProducto.values()].map((t) => `
            <li>
              <span class="miniatura">${fotoProducto(t.producto)}</span>
              <span><strong>${t.producto?.nombre ?? 'Alimento'}</strong><small>${t.entregas} ${t.entregas === 1 ? 'entrega' : 'entregas'}</small></span>
              <strong>${kg(t.kg)}</strong>
            </li>`).join('')}
        </ul>
        <p class="quincena__premios"><i class="bi bi-gift-fill" aria-hidden="true"></i> Incluye premios de regalo en cada entrega.</p>`
      : '<p class="panel-vacio">Nada pendiente en esta quincena.</p>'}`;

    if (!entregas.length) {
      lista.innerHTML = '<li class="panel-vacio">No hay entregas programadas en esta quincena.</li>';
      return;
    }
    const dias = [...new Set(entregas.map((e) => e.fecha.toDateString()))];
    lista.innerHTML = dias.map((dia) => {
      const delDia = entregas.filter((e) => e.fecha.toDateString() === dia);
      const f = delDia[0].fecha;
      const esHoy = dia === hoy.toDateString();
      return `
        <li class="quincena__dia${esHoy ? ' is-hoy' : ''}">
          <h3 class="quincena__fecha">${esHoy ? 'Hoy, ' : ''}${diaLargo(f)}</h3>
          <ul class="entregas-admin">
            ${delDia.map((e) => {
              const estado = e.porRenovar ? 'por renovar' : e.entrega.estado;
              return `
                <li class="entrega-admin entrega-admin--${e.m.mascota.especie}" data-membresia="${e.m.id}" data-fecha="${e.entrega?.fechaProgramada ?? ''}">
                  <span class="entrega-admin__icono" aria-hidden="true">${huella()}</span>
                  <span class="entrega-admin__datos">
                    <strong>${e.m.mascota.nombre} <small>· ${e.m.usuario?.nombre ?? ''}</small></strong>
                    <small>${e.m.direccion?.texto ?? 'Sin dirección'}</small>
                    <small>${e.m.producto?.nombre ?? 'Alimento'} · <strong>${kg(kgPorEntrega(e.m))}</strong> + premios · ${e.entrega?.numeroQuincena ?? numeroQuincena(e.m, e.fecha)}.ª del mes</small>
                  </span>
                  ${estado === 'programada'
                    ? `<button type="button" class="btn btn-outline-primary btn-sm" data-entregar>Marcar entregada</button>`
                    : `<span class="chip-entrega ${estado === 'entregada' ? 'chip-entrega--hecha' : ''}">${estado === 'entregada' ? '<i class="bi bi-check2" aria-hidden="true"></i> Entregada' : 'Por renovar'}</span>`}
                </li>`;
            }).join('')}
          </ul>
        </li>`;
    }).join('');
  }

  lista.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-entregar]');
    if (!b) return;
    const li = b.closest('[data-membresia]');
    const m = membresias.find((x) => x.id === Number(li.dataset.membresia));
    const entrega = m.entregas.find((x) => x.fechaProgramada === li.dataset.fecha);
    entrega.marcarEntregada();
    await guardarMembresia(m);
    avisar(`Entrega de ${m.mascota.nombre} marcada como entregada`, 'bi-truck');
    pintarQuincena();
    pintarTabla();
  });

  const moverQuincena = (paso) => {
    const q = quincenaDe(referencia);
    referencia = paso > 0 ? new Date(q.hasta.getTime() + 86400000) : new Date(q.desde.getTime() - 86400000);
    pintarQuincena();
  };
  document.getElementById('quincenaAnterior').addEventListener('click', () => moverQuincena(-1));
  document.getElementById('quincenaSiguiente').addEventListener('click', () => moverQuincena(1));

  // ---------- Tabla ----------
  const cuerpo = document.getElementById('cuerpoMembresias');
  const filtro = document.getElementById('filtroMembresias');
  let estadoFiltro = 'todas';

  function pintarTabla() {
    const visibles = membresias
      .filter((m) => estadoFiltro === 'todas' || m.estado === estadoFiltro)
      .sort((a, b) => Object.keys(ESTADOS).indexOf(a.estado) - Object.keys(ESTADOS).indexOf(b.estado));
    cuerpo.innerHTML = visibles.length ? visibles.map((m, i) => {
      const pago = m.pagos.at(-1);
      const proxima = proximasEntregas(m, c, 1)[0];
      const e = ESTADOS[m.estado];
      return `
        <tr style="--i:${i}" data-id="${m.id}">
          <td data-label="Mascota">
            <strong>${m.mascota?.nombre ?? '—'}</strong>
            <small class="d-block">${m.mascota ? `${m.mascota.especie} · ${m.mascota.pesoKg} kg · ${m.racion?.gramos ?? '—'} g/día` : ''}</small>
          </td>
          <td data-label="Cliente">${m.usuario?.nombre ?? '—'}<small class="d-block">${m.usuario?.telefono ?? ''}</small></td>
          <td data-label="Plan">${m.producto?.nombre ?? '—'}<small class="d-block">${c.membresia.tipos[m.producto?.tipoAlimento]?.nombre ?? ''} · desde ${diaCorto(new Date(`${m.fechaInicio}T12:00:00`))}</small></td>
          <td data-label="Al mes" class="text-md-end"><strong>${soles(m.precioMensual)}</strong></td>
          <td data-label="Pago del mes">
            ${pago ? `<span class="pago">
              <span class="pago__metodo pago__metodo--${pago.metodo}">${METODOS[pago.metodo]}</span>
              <small>${pago.periodo}${pago.numeroOperacion ? ` · Op. ${pago.numeroOperacion}` : ''}</small>
              <small class="pago__estado pago__estado--${pago.estado}">${{ pendiente: 'Por confirmar', confirmado: 'Confirmado', rechazado: 'Rechazado' }[pago.estado]}</small>
              ${pago.estado === 'pendiente' ? '<button type="button" class="btn btn-confirmado btn-sm" data-confirmar>Confirmar</button>' : ''}
            </span>` : '—'}
          </td>
          <td data-label="Próxima entrega">${proxima ? `${diaCorto(proxima.fecha)}${proxima.renovacion ? '<small class="d-block">al renovar</small>' : ''}` : '—'}</td>
          <td data-label="Estado"><span class="estado--${e.clase}">${e.texto}</span>${m.cambioPendiente ? '<small class="d-block">cambio de plan pendiente</small>' : ''}</td>
        </tr>`;
    }).join('') : '<tr class="fila-vacia"><td colspan="7">No hay membresías con este estado.</td></tr>';
  }

  cuerpo.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-confirmar]')) return;
    const m = membresias.find((x) => x.id === Number(e.target.closest('tr').dataset.id));
    await confirmarPago(m.pagos.at(-1));
    avisar(`Pago de la membresía de ${m.mascota.nombre} confirmado`);
    pintarTabla();
  });

  filtro.addEventListener('click', (e) => {
    const b = e.target.closest('[data-estado]');
    if (!b) return;
    estadoFiltro = b.dataset.estado;
    filtro.querySelectorAll('button').forEach((x) => {
      x.classList.toggle('is-activo', x === b);
      x.setAttribute('aria-pressed', x === b);
    });
    pintarTabla();
  });

  pintarQuincena();
  pintarTabla();
}
