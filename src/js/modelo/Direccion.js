// Direccion: un Usuario tiene 1..* direcciones; Pedido y Membresia se entregan en una.
export class Direccion {
  constructor({ id = null, usuarioId, alias = 'Casa', direccion, referencia = '', distrito = 'Villa María del Triunfo', esPrincipal = false }) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.alias = alias;
    this.direccion = direccion;
    this.referencia = referencia;
    this.distrito = distrito;
    this.esPrincipal = esPrincipal;
  }

  // "Av. Principal 123 (frente al mercado), Villa María del Triunfo"
  get texto() {
    return `${this.direccion}${this.referencia ? ` (${this.referencia})` : ''}, ${this.distrito}`;
  }
}
