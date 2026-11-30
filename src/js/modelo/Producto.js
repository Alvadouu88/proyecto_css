// Producto: cada presentación (por kilo, saco…) es un producto distinto.
export class Producto {
  constructor({ id, categoriaId, nombre, descripcion = '', imagen = '', unidad, contenidoKg = null, precio, stock, tipoAlimento = null, activo = true }) {
    this.id = id;
    this.categoriaId = categoriaId;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.imagen = imagen;
    this.unidad = unidad; // kg | saco | bolsa | unidad
    this.contenidoKg = contenidoKg;
    this.precio = precio;
    this.stock = stock;
    this.tipoAlimento = tipoAlimento; // basico | regular | premium (solo alimentos)
    this.activo = activo;
    this.categoria = null; // asociación "agrupa": la pone el repositorio
  }

  // + hayStock(cantidad): boolean
  hayStock(cantidad = 1) {
    return this.activo && this.stock >= cantidad;
  }

  // + descontarStock(cantidad): void
  descontarStock(cantidad) {
    if (!this.hayStock(cantidad)) throw new Error(`No hay stock suficiente de ${this.nombre}`);
    this.stock -= cantidad;
  }

  // Texto de la presentación a partir de unidad y contenidoKg
  get presentacion() {
    const peso = (kg) => (kg >= 1 ? `${kg} kg` : `${Math.round(kg * 1000)} g`);
    if (this.unidad === 'kg') return 'Por kilo (1 kg)';
    if (this.unidad === 'saco') return `Saco ${peso(this.contenidoKg)}`;
    if (this.unidad === 'bolsa') return `Bolsa ${peso(this.contenidoKg)}`;
    return 'Unidad';
  }

  // Formato para el filtro del catálogo: kilo | saco | unidad
  get formato() {
    return this.unidad === 'kg' ? 'kilo' : this.unidad === 'saco' ? 'saco' : 'unidad';
  }

  // El repositorio guarda solo los atributos (sin la asociación a Categoria)
  toJSON() {
    const { categoria, ...datos } = this;
    return datos;
  }
}
