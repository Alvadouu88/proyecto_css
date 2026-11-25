// Las contraseñas nunca se guardan en texto plano: se guarda su hash SHA-256.
// (En un sistema real esto se hace en el servidor con sal y un algoritmo lento como bcrypt.)
export async function hashClave(texto) {
  const datos = new TextEncoder().encode(texto);
  const hash = await crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Puntaje de 0 a 4 para la barra de fuerza
export function fuerzaClave(clave) {
  let puntos = 0;
  if (clave.length >= 8) puntos++;
  if (/[a-z]/i.test(clave) && /\d/.test(clave)) puntos++;
  if (/[A-Z]/.test(clave) && /[a-z]/.test(clave)) puntos++;
  if (/[^a-z\d]/i.test(clave) || clave.length >= 12) puntos++;
  return puntos;
}
