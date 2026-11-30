import { DetallePedido } from './DetallePedido.js';

const redondear = (n) => Math.round(n * 100) / 100;
export const ESTADOS_PEDIDO = ['pendiente', 'confirmado', 'en camino', 'entregado', 'cancelado'];

// Pedido: un Usuario realiza 0..* pedidos; cada pedido contiene 1..* DetallePedido y se paga con 1..* Pago.
export class Pedido {
  constructor({ id = null, numero = null, usuarioId = null, direccionId = null, fecha = new Date().toISOString(), subtotal = 0, costoDelivery = 0, total = 0, estado = 'pendiente' } = {}) {
    this.id = id;
    this.numero = numero;
    this.usuarioId = usuarioId;
    this.direccionId = direccionId;
    this.fecha = fecha;
    this.subtotal = subtotal;
    this.costoDelivery = costoDelivery;
    this.total = total;
    this.estado = estado;
    this.detalles = []; // composición con DetallePedido
  }

  // + agregarProducto(p: Producto, cantidad: int): void
  agregarProducto(p, cantidad) {
    const existente = this.detalles.find((d) => d.productoId === p.id);
    if (existente) {
      existente.cantidad += cantidad;
    } else {
      const detalle = new DetallePedido({ productoId: p.id, cantidad, precioUnitario: p.precio });
      detalle.producto = p;
      this.detalles.push(detalle);
    }
  }

  // + calcularSubtotal(): double
  calcularSubtotal() {
    this.subtotal = redondear(this.detalles.reduce((s, d) => s + d.calcularSubtotal(), 0));
    return this.subtotal;
  }

  // + calcularDelivery(c: Configuracion): double → RN01: gratis desde S/ 30
  calcularDelivery(c) {
    const subtotal = this.calcularSubtotal();
    this.costoDelivery = subtotal === 0 || subtotal >= c.deliveryGratisDesde ? 0 : c.costoDelivery;
    return this.costoDelivery;
  }

  // + calcularTotal(): double
  calcularTotal() {
    this.total = redondear(this.subtotal + this.costoDelivery);
    return this.total;
  }

  // + cambiarEstado(estado: String): void
  cambiarEstado(estado) {
    if (!ESTADOS_PEDIDO.includes(estado)) throw new Error(`Estado de pedido no válido: ${estado}`);
    this.estado = estado;
  }

  get unidades() { return this.detalles.reduce((s, d) => s + d.cantidad, 0); }

  // Los detalles se guardan en su propia tabla (detallesPedido.json)
  toJSON() {
    const { detalles, pago, ...datos } = this;
    return datos;
  }
}
