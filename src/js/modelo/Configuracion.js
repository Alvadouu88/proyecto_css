// Configuracion: parámetros del negocio que usan Pedido.calcularDelivery() y Membresia.calcularPrecio().
// Se carga desde public/data/config.json.
export class Configuracion {
  constructor(datos) {
    this.deliveryGratisDesde = datos.deliveryGratisDesde; // RN01
    this.costoDelivery = datos.costoDelivery;
    this.costoPorEntrega = datos.costoPorEntregaMembresia;
    this.entregasPorMes = datos.entregasPorMes;
    this.membresia = datos.membresia; // tipos, ración por tamaño, etapas, gramos por taza…
    this.contacto = datos.contacto;
    this.pagos = datos.pagos;
    this.destacados = datos.destacados ?? [];
    this.ejemploMembresia = datos.ejemploMembresia;
  }

  get diasPorMes() { return this.membresia.diasPorMes; }
  get diasEntreEntregas() { return this.membresia.diasEntreEntregas; }

  // Mismo formato que config.json (la administradora la guarda desde "Tarifas")
  toJSON() {
    const { costoPorEntrega, ...datos } = this;
    return { ...datos, costoPorEntregaMembresia: costoPorEntrega };
  }
}
