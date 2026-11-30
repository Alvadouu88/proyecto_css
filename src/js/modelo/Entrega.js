// Entrega: una Membresia programa 0..* entregas, dos por mes (numeroQuincena 1 y 2).
export class Entrega {
  constructor({ id = null, membresiaId, fechaProgramada, numeroQuincena, estado = 'programada' }) {
    this.id = id;
    this.membresiaId = membresiaId;
    this.fechaProgramada = fechaProgramada; // "AAAA-MM-DD"
    this.numeroQuincena = numeroQuincena;
    this.estado = estado; // programada | entregada | cancelada
  }

  // + marcarEntregada(): void
  marcarEntregada() { this.estado = 'entregada'; }

  get fecha() { return new Date(`${this.fechaProgramada}T12:00:00`); }
}
