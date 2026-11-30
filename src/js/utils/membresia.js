// Utilidades de formato para la membresía. El cálculo del precio está en modelos/Membresia.js.

// 3 → "3 tazas", 1.5 → "1 ½ tazas", 0.75 → "¾ de taza" (redondeado al cuarto más cercano)
export function tazasTexto(tazas) {
  const cuartos = Math.max(1, Math.round(tazas * 4));
  const enteras = Math.floor(cuartos / 4);
  const fraccion = ['', '¼', '½', '¾'][cuartos % 4];
  if (!enteras) return `${fraccion} de taza`;
  const numero = fraccion ? `${enteras} ${fraccion}` : `${enteras}`;
  return `${numero} ${enteras === 1 && !fraccion ? 'taza' : 'tazas'}`;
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
