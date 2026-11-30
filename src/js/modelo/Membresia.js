import { Entrega } from './Entrega.js';

const redondear = (n) => Math.round(n * 100) / 100;
const fechaISO = (f) => f.toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local
const sumarDias = (fecha, dias) => {
  const f = new Date(fecha);
  f.setDate(f.getDate() + dias);
  return f;
};

// Membresia: una Mascota está suscrita a 0..1 membresía activa. Se entrega en una Direccion,
// usa un Producto como alimento, programa 0..* Entrega y se paga con Pago mensuales.
export class Membresia {
  constructor({ id = null, mascotaId, productoId, direccionId, fechaInicio, estado = 'activa', precioMensual = 0, cambioPendiente = null }) {
    this.id = id;
    this.mascotaId = mascotaId;
    this.productoId = productoId;
    this.direccionId = direccionId;
    this.fechaInicio = fechaInicio; // "AAAA-MM-DD"
    this.estado = estado; // activa | pausada | cancelada
    this.precioMensual = precioMensual;
    this.cambioPendiente = cambioPendiente; // id del producto del nuevo plan (se aplica al renovar)
    this.entregas = []; // composición con Entrega
  }

  // Desglose del precio para mostrarlo al cliente (sin fórmulas): ración en gramos, alimento y delivery.
  // Los premios no se cobran: van de regalo en cada entrega.
  static detallePrecio(c, mascota, producto) {
    const reglas = c.membresia;
    const etapa = mascota.obtenerEtapaVida(c);
    const factor = reglas.racionPorTamano[mascota.tamano] * reglas.etapas[etapa].factor;
    const gramos = Math.max(5, Math.round((mascota.pesoKg * factor * 1000) / 5) * 5); // de 5 en 5 g
    const kgMes = redondear((gramos * reglas.diasPorMes) / 1000);
    const alimento = redondear(kgMes * reglas.tipos[producto.tipoAlimento].precioKg);
    const delivery = c.costoPorEntrega * c.entregasPorMes;
    return {
      etapa, gramos, tazas: gramos / reglas.gramosPorTaza, kgMes, alimento, premios: 0, delivery,
      total: redondear(alimento + delivery),
    };
  }

  // + calcularPrecio(c: Configuracion): double
  calcularPrecio(c, mascota, producto) {
    this.precioMensual = Membresia.detallePrecio(c, mascota, producto).total;
    return this.precioMensual;
  }

  // + cambiarPlan(p: Producto): void → queda pendiente hasta el siguiente mes
  cambiarPlan(p) {
    this.cambioPendiente = p.id === this.productoId ? null : String(p.id);
  }

  // + pausar(), reanudar(), cancelar(): las entregas ya programadas (mes pagado) se respetan
  pausar() { this.estado = 'pausada'; }
  reanudar() { this.estado = 'activa'; }
  cancelar() {
    this.estado = 'cancelada';
    this.cambioPendiente = null;
  }

  // + programarEntregas(mes: Date): void → crea las 2 entregas de ese mes (quincena 1 y 2)
  programarEntregas(mes, diasEntreEntregas = 15) {
    [1, 2].forEach((quincena) => {
      const fechaProgramada = fechaISO(sumarDias(mes, (quincena - 1) * diasEntreEntregas));
      if (!this.entregas.some((e) => e.fechaProgramada === fechaProgramada)) {
        this.entregas.push(new Entrega({ membresiaId: this.id, fechaProgramada, numeroQuincena: quincena }));
      }
    });
  }

  // Fecha en que empieza el mes número n de la membresía (0 = primer mes)
  inicioDelMes(n, diasPorMes = 30) {
    return sumarDias(new Date(`${this.fechaInicio}T12:00:00`), n * diasPorMes);
  }

  toJSON() {
    const { entregas, pagos, ...datos } = this; // las entregas y pagos van en sus propias tablas
    return datos;
  }
}
