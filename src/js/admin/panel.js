// Panel administrativo (HU17 · RF20): indicadores y gráficos filtrables por periodo.
import { iniciarAdmin } from './base.js';
import { db, catalogo } from '../datos/repositorio.js';
import { pedidosCompletos, membresiasCompletas, entregasEntre } from '../servicios/admin.js';
import { sesion } from '../store.js';
import { soles } from '../utils/formato.js';
import { graficoBarras, barrasHorizontales } from './graficos.js';

const DIA = 86400000;
const ESTADOS = [
  { id: 'pendiente', texto: 'Pendiente', clase: 'pendiente' },
  { id: 'confirmado', texto: 'Confirmado', clase: 'confirmado' },
  { id: 'en camino', texto: 'En camino', clase: 'pendiente' },
  { id: 'entregado', texto: 'Entregado', clase: 'confirmado' },
  { id: 'cancelado', texto: 'Cancelado', clase: 'cancelado' },
];
const numero = (n) => n.toLocaleString('es-PE');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const finDelDia = (f) => { const d = new Date(f); d.setHours(23, 59, 59, 999); return d; };
const inicioDelDia = (f) => { const d = new Date(f); d.setHours(0, 0, 0, 0); return d; };

if (iniciarAdmin()) await iniciar();

async function iniciar() {
  document.getElementById('saludo').textContent = `Hola, ${sesion.actual().nombre.split(' ')[0]}. Así va DancyPet.`;

  // Membresías primero: ponerlas al día registra los pagos de los meses que empezaron
  const { c, membresias } = await membresiasCompletas();
  const [pedidos, pagos, productos] = await Promise.all([pedidosCompletos(), db.pagos.todos(), catalogo({ incluirInactivos: true })]);
  const hoy = new Date();

  // ---------- Periodo ----------
  function ventana(periodo) {
    const hasta = finDelDia(hoy);
    if (periodo === 'mes') {
      const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      const dias = hoy.getDate();
      const antDesde = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
      return { desde, hasta, antDesde, antHasta: finDelDia(new Date(antDesde.getTime() + (dias - 1) * DIA)), dias, nombre: 'el mismo tramo del mes anterior' };
    }
    const dias = Number(periodo);
    const desde = inicioDelDia(new Date(hoy.getTime() - (dias - 1) * DIA));
    return { desde, hasta, antDesde: new Date(desde.getTime() - dias * DIA), antHasta: new Date(desde.getTime() - 1), dias, nombre: `los ${dias} días anteriores` };
  }

  const entre = (fecha, desde, hasta) => { const f = new Date(fecha); return f >= desde && f <= hasta; };

  function cifras(desde, hasta) {
    const cobrados = pagos.filter((p) => p.estado === 'confirmado' && entre(p.fecha, desde, hasta));
    const validos = pedidos.filter((p) => p.estado !== 'cancelado' && entre(p.fecha, desde, hasta));
    const ventas = validos.reduce((s, p) => s + p.total, 0);
    return {
      ingresos: cobrados.reduce((s, p) => s + p.monto, 0),
      deMembresias: cobrados.filter((p) => p.membresiaId).reduce((s, p) => s + p.monto, 0),
      pedidos: validos.length,
      ticket: validos.length ? ventas / validos.length : 0,
      cobrados, validos,
    };
  }

  // ---------- Indicadores ----------
  function variacion(actual, anterior, nombre) {
    if (!anterior) return `<span class="kpi__variacion">Sin datos de ${nombre}</span>`;
    const pct = Math.round(((actual - anterior) / anterior) * 100);
    const sube = pct >= 0;
    return `<span class="kpi__variacion kpi__variacion--${sube ? 'sube' : 'baja'}">
      <i class="bi bi-arrow-${sube ? 'up' : 'down'}-right" aria-hidden="true"></i>
      <span class="visually-hidden">${sube ? 'Subió' : 'Bajó'}</span> ${Math.abs(pct)} % <span class="kpi__vs">vs. ${nombre}</span></span>`;
  }

  const kpi = ({ icono, etiqueta, valor, detalle, i }) => `
    <article class="kpi reveal reveal--${i + 1}">
      <span class="kpi__icono" aria-hidden="true"><i class="bi ${icono}"></i></span>
      <h3 class="kpi__etiqueta">${etiqueta}</h3>
      <p class="kpi__valor">${valor}</p>
      ${detalle}
    </article>`;

  function pintarKpis(v, act, ant) {
    const activas = membresias.filter((m) => m.estado === 'activa');
    const recurrente = activas.reduce((s, m) => s + m.precioMensual, 0);
    document.getElementById('kpis').innerHTML = [
      { icono: 'bi-cash-coin', etiqueta: 'Ingresos cobrados', valor: soles(act.ingresos), detalle: variacion(act.ingresos, ant.ingresos, v.nombre) },
      { icono: 'bi-bag-check', etiqueta: 'Pedidos', valor: numero(act.pedidos), detalle: variacion(act.pedidos, ant.pedidos, v.nombre) },
      { icono: 'bi-receipt', etiqueta: 'Ticket promedio', valor: soles(act.ticket), detalle: variacion(act.ticket, ant.ticket, v.nombre) },
      { icono: 'bi-calendar2-heart', etiqueta: 'Membresías activas', valor: numero(activas.length), detalle: `<span class="kpi__variacion">${soles(recurrente)} al mes</span>` },
    ].map((k, i) => kpi({ ...k, i })).join('');
  }

  // ---------- Ingresos por día (o por semana en 90 días) ----------
  function pintarIngresos(v, act) {
    const porSemana = v.dias > 31;
    const paso = (porSemana ? 7 : 1) * DIA;
    const grupos = [];
    for (let t = v.desde.getTime(); t <= v.hasta.getTime(); t += paso) {
      const desde = new Date(t);
      const hasta = new Date(Math.min(t + paso - 1, v.hasta.getTime()));
      const monto = act.cobrados.filter((p) => entre(p.fecha, desde, hasta)).reduce((s, p) => s + p.monto, 0);
      const corta = desde.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
      grupos.push({
        etiqueta: porSemana ? corta : String(desde.getDate()),
        detalle: porSemana ? `Semana del ${corta}` : desde.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }),
        valor: Math.round(monto * 100) / 100,
      });
    }
    document.getElementById('ingresosNota').textContent = `${porSemana ? 'Por semana' : 'Por día'} · pedidos y membresías con pago confirmado`;
    document.getElementById('graficoIngresos').innerHTML = graficoBarras(grupos, { formato: soles, nombre: 'Ingresos cobrados' });
  }

  // ---------- Más vendidos (unidades de pedidos no cancelados) ----------
  function pintarMasVendidos(act) {
    const totales = new Map();
    for (const p of act.validos) {
      for (const d of p.detalles) {
        const t = totales.get(d.productoId) ?? { producto: d.producto, unidades: 0, monto: 0 };
        t.unidades += d.cantidad;
        t.monto += d.calcularSubtotal();
        totales.set(d.productoId, t);
      }
    }
    const top = [...totales.values()].sort((a, b) => b.unidades - a.unidades || b.monto - a.monto).slice(0, 5);
    document.getElementById('masVendidos').innerHTML = top.length
      ? barrasHorizontales(top.map((t) => ({
        etiqueta: `${t.producto?.nombre ?? 'Producto'} <small>${t.producto?.presentacion ?? ''}</small>`,
        imagen: t.producto?.imagen,
        valor: t.unidades,
        texto: `${t.unidades} ${t.unidades === 1 ? 'unid.' : 'unids.'}`,
        detalle: soles(t.monto),
      })), { nombre: 'Unidades vendidas' })
      : '<p class="panel-vacio">No hubo ventas en este periodo.</p>';
  }

  // ---------- Pedidos por estado ----------
  function pintarPorEstado(v) {
    const delPeriodo = pedidos.filter((p) => entre(p.fecha, v.desde, v.hasta));
    const max = Math.max(1, ...ESTADOS.map((e) => delPeriodo.filter((p) => p.estado === e.id).length));
    document.getElementById('porEstado').innerHTML = delPeriodo.length ? `
      <ul class="lista-estados">
        ${ESTADOS.map((e) => {
          const n = delPeriodo.filter((p) => p.estado === e.id).length;
          return `
            <li style="--v:${n / max}">
              <span class="estado--${e.clase}">${e.texto}</span>
              <span class="lista-estados__barra lista-estados__barra--${e.clase}" aria-hidden="true"></span>
              <strong>${n}</strong>
            </li>`;
        }).join('')}
      </ul>
      <p class="panel-pie">${delPeriodo.length} pedidos en el periodo · <a href="admin-pedidos.html">Gestionar pedidos</a></p>`
      : '<p class="panel-vacio">No hubo pedidos en este periodo.</p>';
  }

  // ---------- Membresías ----------
  function pintarMembresias() {
    const cuenta = (estado) => membresias.filter((m) => m.estado === estado).length;
    const total = membresias.length || 1;
    const filas = [
      { id: 'activa', texto: 'Activas', clase: 'confirmado' },
      { id: 'pausada', texto: 'Pausadas', clase: 'pendiente' },
      { id: 'cancelada', texto: 'Canceladas', clase: 'cancelado' },
    ];
    document.getElementById('resumenMembresias').innerHTML = `
      <ul class="lista-estados">
        ${filas.map((f) => `
          <li style="--v:${cuenta(f.id) / total}">
            <span class="estado--${f.clase}">${f.texto}</span>
            <span class="lista-estados__barra lista-estados__barra--${f.clase}" aria-hidden="true"></span>
            <strong>${cuenta(f.id)}</strong>
          </li>`).join('')}
      </ul>
      <p class="panel-pie">Total histórico: ${membresias.length} · <a href="admin-membresias.html">Ver entregas</a></p>`;
  }

  // ---------- Por atender (no depende del periodo) ----------
  function pintarPorAtender() {
    const pagosPendientes = pagos.filter((p) => p.estado === 'pendiente' && p.metodo !== 'efectivo'
      && (!p.pedidoId || pedidos.find((x) => x.id === p.pedidoId)?.estado !== 'cancelado'));
    const porDespachar = pedidos.filter((p) => ['pendiente', 'confirmado'].includes(p.estado));
    const semana = finDelDia(new Date(hoy.getTime() + 6 * DIA));
    const entregas = membresias.flatMap((m) => entregasEntre(m, c, inicioDelDia(hoy), semana)
      .filter((e) => !e.entrega || e.entrega.estado === 'programada'));
    const stockBajo = productos.filter((p) => p.activo && p.stock <= 5).sort((a, b) => a.stock - b.stock);


    const item = (icono, clase, titulo, texto, href) => `
      <li class="lista-atender__item lista-atender__item--${clase}">
        <span class="lista-atender__icono" aria-hidden="true"><i class="bi ${icono}"></i></span>
        <span><strong>${titulo}</strong><small>${texto}</small></span>
        <a href="${href}" class="stretched-link" aria-label="${titulo}: ir a gestionar"></a>
      </li>`;

    document.getElementById('porAtender').innerHTML = [
      item('bi-phone', pagosPendientes.length ? 'aviso' : 'ok', plural(pagosPendientes.length, 'pago por confirmar', 'pagos por confirmar'), 'Yape y Plin: revisa el número de operación', 'admin-pedidos.html?pago=pendiente'),
      item('bi-truck', porDespachar.length ? 'aviso' : 'ok', plural(porDespachar.length, 'pedido por despachar', 'pedidos por despachar'), 'Pendientes y confirmados', 'admin-pedidos.html?estado=por-despachar'),
      item('bi-calendar-check', 'info', plural(entregas.length, 'entrega de membresía', 'entregas de membresía'), 'En los próximos 7 días', 'admin-membresias.html#entregas'),
      item('bi-exclamation-triangle', stockBajo.length ? 'alerta' : 'ok', plural(stockBajo.length, 'producto con poco stock', 'productos con poco stock'),
        stockBajo.length ? stockBajo.slice(0, 2).map((p) => `${p.nombre} (${p.stock})`).join(', ') + (stockBajo.length > 2 ? '…' : '') : 'Todo en orden',
        'admin-productos.html?stock=bajo'),
    ].join('');
  }

  // ---------- Filtro ----------
  function pintar(periodo) {
    const v = ventana(periodo);
    const act = cifras(v.desde, v.hasta);
    const ant = cifras(v.antDesde, v.antHasta);
    pintarKpis(v, act, ant);
    pintarIngresos(v, act);
    pintarMasVendidos(act);
    pintarPorEstado(v);
    document.querySelectorAll('.kpi.reveal').forEach((k) => k.classList.add('is-visible'));
  }

  const filtro = document.getElementById('filtroPeriodo');
  filtro.addEventListener('click', (e) => {
    const b = e.target.closest('[data-periodo]');
    if (!b) return;
    filtro.querySelectorAll('button').forEach((x) => {
      x.classList.toggle('is-activo', x === b);
      x.setAttribute('aria-pressed', x === b);
    });
    pintar(b.dataset.periodo);
  });

  pintar('30');
  pintarMembresias();
  pintarPorAtender();
}
