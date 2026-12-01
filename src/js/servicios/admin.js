// Operaciones de la administradora (Sprint 3: HU14–HU17). Usan las mismas clases y tablas que el cliente.
import { Membresia } from '../modelo/index.js';
import { db, catalogo, configuracion } from '../datos/repositorio.js';
import { membresiasDe, ponerAlDia, guardarMembresia } from './membresias.js';

const DIA = 86400000;
export const iso = (f) => f.toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local

// ---------- Pedidos (RF18) ----------

// Todos los pedidos con sus detalles, pago, cliente y dirección (del más reciente al más antiguo)
export async function pedidosCompletos() {
  const [pedidos, detalles, pagos, productos, usuarios, direcciones] = await Promise.all([
    db.pedidos.todos(), db.detallesPedido.todos(), db.pagos.todos(),
    catalogo({ incluirInactivos: true }), db.usuarios.todos(), db.direcciones.todos(),
  ]);
  return pedidos
    .map((p) => Object.assign(p, {
      detalles: detalles.filter((d) => d.pedidoId === p.id)
        .map((d) => Object.assign(d, { producto: productos.find((x) => x.id === d.productoId) })),
      pago: pagos.filter((x) => x.pedidoId === p.id).at(-1) ?? null,
      usuario: usuarios.find((u) => u.id === p.usuarioId) ?? null,
      direccion: direcciones.find((d) => d.id === p.direccionId) ?? null,
    }))
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

// Cambia el estado del pedido aplicando sus efectos:
// - cancelado: devuelve el stock y rechaza el pago si aún no estaba confirmado
// - entregado: el pago en efectivo se cobra al entregar, así que se confirma
export async function cambiarEstadoPedido(pedido, estado) {
  const anterior = pedido.estado;
  pedido.cambiarEstado(estado);
  await db.pedidos.guardar(pedido);

  if (estado === 'cancelado' && anterior !== 'cancelado') {
    for (const d of pedido.detalles) {
      const p = await db.productos.buscar(d.productoId);
      if (p) { p.stock += d.cantidad; await db.productos.guardar(p); }
    }
    if (pedido.pago?.estado === 'pendiente') { pedido.pago.rechazar(); await db.pagos.guardar(pedido.pago); }
  }
  if (estado === 'entregado' && pedido.pago?.metodo === 'efectivo' && pedido.pago.estado === 'pendiente') {
    pedido.pago.confirmar();
    await db.pagos.guardar(pedido.pago);
  }
}

// RN07: la administradora confirma (o rechaza) el pago con el número de operación
export async function confirmarPago(pago, confirmar = true) {
  confirmar ? pago.confirmar() : pago.rechazar();
  await db.pagos.guardar(pago);
}

// ---------- Membresías (RF19) ----------

// Todas las membresías, puestas al día (renovación simulada), con mascota, cliente, producto y dirección
export async function membresiasCompletas() {
  const [c, productos, mascotas, usuarios, direcciones] = await Promise.all([
    configuracion(), catalogo({ incluirInactivos: true }), db.mascotas.todos(), db.usuarios.todos(), db.direcciones.todos(),
  ]);
  const lista = await membresiasDe(mascotas.map((m) => m.id));
  for (const m of lista) {
    const mascota = mascotas.find((x) => x.id === m.mascotaId);
    await ponerAlDia(m, { c, mascota, productos });
    Object.assign(m, {
      mascota,
      usuario: usuarios.find((u) => u.id === mascota?.usuarioId) ?? null,
      producto: productos.find((p) => p.id === m.productoId) ?? null,
      direccion: direcciones.find((d) => d.id === m.direccionId) ?? null,
    });
    // Ración actual: sirve para saber cuántos kg preparar por entrega
    m.racion = mascota && m.producto?.tipoAlimento ? Membresia.detallePrecio(c, mascota, m.producto) : null;
  }
  return { c, membresias: lista };
}

// Quincena que contiene la fecha: del 1 al 15 o del 16 a fin de mes
export function quincenaDe(fecha) {
  const f = new Date(fecha.getFullYear(), fecha.getMonth(), 1, 12);
  const primera = fecha.getDate() <= 15;
  const desde = primera ? f : new Date(f.getFullYear(), f.getMonth(), 16, 12);
  const hasta = primera ? new Date(f.getFullYear(), f.getMonth(), 15, 12) : new Date(f.getFullYear(), f.getMonth() + 1, 0, 12);
  return { desde, hasta, numero: primera ? 1 : 2 };
}

// Entregas de una membresía entre dos fechas: las ya programadas y, si sigue activa,
// las que tendrá al renovarse (se marcan como "por renovar").
export function entregasEntre(m, c, desde, hasta) {
  const lista = m.entregas
    .filter((e) => e.estado !== 'cancelada' && e.fecha >= desde && e.fecha <= hasta)
    .map((e) => ({ fecha: e.fecha, entrega: e, porRenovar: false }));
  if (m.estado !== 'activa') return lista;
  for (let n = 0; ; n++) {
    const inicio = m.inicioDelMes(n, c.diasPorMes);
    if (inicio > hasta) break;
    [0, c.diasEntreEntregas].forEach((dias) => {
      const fecha = new Date(inicio.getTime() + dias * DIA);
      if (fecha >= desde && fecha <= hasta && !lista.some((x) => iso(x.fecha) === iso(fecha))
          && !m.entregas.some((e) => e.fechaProgramada === iso(fecha))) {
        lista.push({ fecha, entrega: null, porRenovar: true });
      }
    });
  }
  return lista.sort((a, b) => a.fecha - b.fecha);
}

export { guardarMembresia };

// ---------- Productos (RF17) ----------

// Ids de productos que aparecen en algún pedido o membresía: esos no se eliminan, se desactivan
export async function productosUsados() {
  const [detalles, membresias] = await Promise.all([db.detallesPedido.todos(), db.membresias.todos()]);
  return new Set([...detalles.map((d) => d.productoId), ...membresias.map((m) => m.productoId)]);
}

// Reduce una foto subida a 800 × 600 (recorte 4:3 centrado) y la devuelve como data URL WebP
export function prepararFoto(archivo) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 600 });
      const escala = Math.max(800 / img.width, 600 / img.height);
      const w = 800 / escala;
      const h = 600 / escala;
      canvas.getContext('2d').drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, 800, 600);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/webp', 0.75));
    };
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = URL.createObjectURL(archivo);
  });
}
