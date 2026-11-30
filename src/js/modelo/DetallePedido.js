// DetallePedido: línea de un pedido (composición: no existe sin su Pedido).
export class DetallePedido {
  constructor({ id = null, pedidoId = null, productoId, cantidad, precioUnitario }) {
    this.id = id;
    this.pedidoId = pedidoId;
    this.productoId = productoId;
    this.cantidad = cantidad;
    this.precioUnitario = precioUnitario; // se guarda el precio del momento de la compra
    this.producto = null; // asociación con Producto (para mostrar el nombre)
  }

  // + calcularSubtotal(): double
  calcularSubtotal() {
    return Math.round(this.cantidad * this.precioUnitario * 100) / 100;
  }

  toJSON() {
    const { producto, ...datos } = this;
    return datos;
  }
}
