// Ciclo de vida de la membresía usando Membresia, Entrega y Pago del diagrama.
import { Membresia, Pago } from '../modelo/index.js';
import { db } from '../datos/repositorio.js';

const DIA = 86400000;
const hoy = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const iso = (f) => f.toLocaleDateString('en-CA');

// Membresías de las mascotas indicadas, con sus entregas y pagos
export async function membresiasDe(mascotaIds) {
  const [membresias, entregas, pagos] = await Promise.all([
    db.membresias.donde((m) => mascotaIds.includes(m.mascotaId)),
    db.entregas.todos(),
    db.pagos.todos(),
  ]);
  return membresias.map((m) => {
    m.entregas = entregas.filter((e) => e.membresiaId === m.id).sort((a, b) => a.fecha - b.fecha);
    m.pagos = pagos.filter((p) => p.membresiaId === m.id);
    return m;
  });
}

// Membresía vigente (no cancelada) de una mascota
export const vigenteDe = (membresias, mascotaId) =>
  membresias.find((m) => m.mascotaId === mascotaId && m.estado !== 'cancelada') ?? null;

// Número del mes de la membresía en el que cae hoy (0 = primer mes)
const mesActual = (m, c) => Math.floor((hoy() - m.inicioDelMes(0, c.diasPorMes)) / (c.diasPorMes * DIA));

// Simula la renovación mensual. Si la membresía está activa y empezó un mes nuevo:
// aplica el cambio de plan pendiente, programa sus 2 entregas y registra el Pago del mes.
// Las entregas que ya pasaron se marcan como entregadas.
export async function ponerAlDia(m, { c, mascota, productos }) {
  const n = mesActual(m, c);
  const inicio = m.inicioDelMes(n, c.diasPorMes);
  const programado = m.entregas.some((e) => e.fechaProgramada === iso(inicio));

  if (n >= 0 && m.estado === 'activa' && !programado) {
    if (m.cambioPendiente) {
      m.productoId = Number(m.cambioPendiente);
      m.cambioPendiente = null;
    }
    // Al renovar se recalcula con el plan y las tarifas vigentes (la administradora puede cambiarlas, RF21)
    const producto = productos.find((p) => p.id === m.productoId);
    if (n > 0 && mascota && producto?.tipoAlimento) m.calcularPrecio(c, mascota, producto);
    m.programarEntregas(inicio, c.diasEntreEntregas);
    const ultimo = m.pagos.at(-1);
    const pago = new Pago({ membresiaId: m.id, monto: m.precioMensual, metodo: ultimo?.metodo ?? 'yape', periodo: iso(inicio).slice(0, 7) });
    await db.pagos.guardar(pago);
    m.pagos.push(pago);
  }

  m.entregas.filter((e) => e.estado === 'programada' && e.fecha < hoy()).forEach((e) => e.marcarEntregada());
  await guardarMembresia(m);
  return m;
}

// Fecha en que se renueva (empieza el mes siguiente): ahí se aplica un cambio de plan pendiente
export function proximaRenovacion(m, c) {
  return m.inicioDelMes(Math.max(0, mesActual(m, c) + 1), c.diasPorMes);
}

// Próximas entregas: las ya programadas y, si sigue activa, las del mes siguiente (aún por renovar)
export function proximasEntregas(m, c, cuantas = 2) {
  const futuras = m.entregas.filter((e) => e.estado === 'programada' && e.fecha >= hoy())
    .map((e) => ({ fecha: e.fecha, renovacion: false }));
  for (let n = Math.max(0, mesActual(m, c) + 1); m.estado === 'activa' && futuras.length < cuantas; n++) {
    const inicio = m.inicioDelMes(n, c.diasPorMes);
    [0, c.diasEntreEntregas].forEach((dias) => {
      const fecha = new Date(inicio.getTime() + dias * DIA);
      if (futuras.length < cuantas && fecha >= hoy() && !futuras.some((f) => iso(f.fecha) === iso(fecha))) {
        futuras.push({ fecha, renovacion: true });
      }
    });
  }
  return futuras.slice(0, cuantas);
}

// Contrata una membresía nueva, o deja el cambio de plan pendiente si la mascota ya tiene una
export async function contratar({ c, mascota, producto, direccion, fechaInicio, metodo, vigente }) {
  if (direccion.id == null) await db.direcciones.guardar(direccion);

  if (vigente) {
    vigente.cambiarPlan(producto);
    vigente.direccionId = direccion.id;
    if (vigente.estado === 'pausada') vigente.reanudar();
    await guardarMembresia(vigente);
    return { membresia: vigente, nueva: false };
  }

  const m = new Membresia({ mascotaId: mascota.id, productoId: producto.id, direccionId: direccion.id, fechaInicio });
  m.calcularPrecio(c, mascota, producto);
  await db.membresias.guardar(m); // primero, para tener el id
  m.programarEntregas(new Date(`${fechaInicio}T12:00:00`), c.diasEntreEntregas);
  await guardarMembresia(m);
  await db.pagos.guardar(new Pago({ membresiaId: m.id, monto: m.precioMensual, metodo, periodo: fechaInicio.slice(0, 7) }));
  return { membresia: m, nueva: true };
}

// Guarda la membresía y sus entregas (composición)
export async function guardarMembresia(m) {
  await db.membresias.guardar(m);
  for (const e of m.entregas) {
    e.membresiaId = m.id;
    await db.entregas.guardar(e);
  }
}
