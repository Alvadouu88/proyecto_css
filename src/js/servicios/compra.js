// Compra: arma un Pedido con sus DetallePedido desde el carrito y lo registra con su Pago.
import { Pedido, Pago } from '../modelos/index.js';
import { db, catalogo } from '../datos/repositorio.js';
import { carrito } from '../store.js';

// Pedido en memoria (sin guardar) con lo que hay en el carrito
export function pedidoDelCarrito(productos, c) {
  const pedido = new Pedido();
  for (const { id, cantidad } of carrito.items()) {
    const p = productos.find((x) => x.id === id);
    if (p) pedido.agregarProducto(p, cantidad);
  }
  pedido.calcularDelivery(c); // también calcula el subtotal
  pedido.calcularTotal();
  return pedido;
}

// Guarda Direccion (si es nueva), Pedido, DetallePedido, Pago y descuenta el stock
export async function registrarPedido({ pedido, usuario, direccion, metodo, numeroOperacion }) {
  for (const d of pedido.detalles) {
    if (!d.producto.hayStock(d.cantidad)) throw new Error(`Solo quedan ${d.producto.stock} de ${d.producto.nombre}`);
  }
  if (direccion.id == null) await db.direcciones.guardar(direccion);

  Object.assign(pedido, { usuarioId: usuario.id, direccionId: direccion.id, fecha: new Date().toISOString() });
  pedido.cambiarEstado('pendiente');
  await db.pedidos.guardar(pedido);
  pedido.numero = `DP-${String(pedido.id).padStart(5, '0')}`;
  await db.pedidos.guardar(pedido);

  for (const d of pedido.detalles) {
    d.pedidoId = pedido.id;
    await db.detallesPedido.guardar(d);
    d.producto.descontarStock(d.cantidad);
    await db.productos.guardar(d.producto);
  }

  // Yape/Plin quedan "pendiente" hasta que se verifica la operación; efectivo, hasta la entrega
  const pago = new Pago({ pedidoId: pedido.id, monto: pedido.total, metodo, numeroOperacion: numeroOperacion || null });
  await db.pagos.guardar(pago);

  carrito.vaciar();
  return { pedido, pago };
}

// Pedidos del usuario con sus detalles (y el producto de cada uno) y su pago
export async function pedidosDe(usuarioId) {
  const [pedidos, detalles, pagos, productos] = await Promise.all([
    db.pedidos.donde((p) => p.usuarioId === usuarioId),
    db.detallesPedido.todos(),
    db.pagos.todos(),
    catalogo({ incluirInactivos: true }),
  ]);
  return pedidos
    .map((p) => {
      p.detalles = detalles.filter((d) => d.pedidoId === p.id)
        .map((d) => Object.assign(d, { producto: productos.find((x) => x.id === d.productoId) }));
      p.pago = pagos.filter((x) => x.pedidoId === p.id).at(-1) ?? null;
      return p;
    })
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}
