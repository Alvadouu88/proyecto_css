// Pago: paga un Pedido o un mes (periodo) de una Membresia. Yape y Plin quedan pendientes
// hasta que la administradora confirma el número de operación.
export class Pago {
  constructor({ id = null, pedidoId = null, membresiaId = null, monto, fecha = new Date().toISOString(), metodo, numeroOperacion = null, estado = 'pendiente', periodo = null }) {
    this.id = id;
    this.pedidoId = pedidoId;
    this.membresiaId = membresiaId;
    this.monto = monto;
    this.fecha = fecha;
    this.metodo = metodo; // yape | plin | efectivo
    this.numeroOperacion = numeroOperacion;
    this.estado = estado; // pendiente | confirmado | rechazado
    this.periodo = periodo; // "2026-12" (solo membresías)
  }

  // + confirmar(): void
  confirmar() { this.estado = 'confirmado'; }

  // + rechazar(): void
  rechazar() { this.estado = 'rechazado'; }
}
