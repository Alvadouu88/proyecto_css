// Reglas de negocio de la membresía (RN02 a RN05). Función pura: mismos datos → mismo precio.
// Los factores vienen de data/config.json → "membresia".
const redondear = (n) => Math.round(n * 100) / 100;

export function etapaDe(meses, reglas) {
  return Object.entries(reglas.etapas).find(([, e]) => meses <= e.hastaMeses)[0];
}

export function calcularMembresia(mascota, tipo, reglas, costoPorEntrega, entregasPorMes) {
  const etapa = etapaDe(mascota.edadMeses, reglas);
  const factorEtapa = reglas.etapas[etapa].factor;
  const factorTamano = reglas.racionPorTamano[mascota.tamano];
  const precioKg = reglas.tipos[tipo].precioKg;

  // Ración diaria = peso × factor de tamaño × factor de etapa de vida
  const racion = redondear(mascota.pesoKg * factorTamano * factorEtapa);
  const alimento = redondear(racion * reglas.diasPorMes * precioKg);
  const premios = reglas.premiosPorTamano[mascota.tamano];
  const delivery = costoPorEntrega * entregasPorMes;

  return {
    etapa,
    factorEtapa,
    factorTamano,
    precioKg,
    racion,
    alimento,
    premios,
    delivery,
    total: redondear(alimento + premios + delivery),
  };
}

// Fechas de las entregas del primer mes: inicio y +15 días
export function fechasEntrega(inicio, dias, cantidad) {
  const base = new Date(`${inicio}T12:00:00`);
  return Array.from({ length: cantidad }, (_, i) => {
    const f = new Date(base);
    f.setDate(f.getDate() + i * dias);
    return f;
  });
}

export const fechaCorta = (f) => f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
