// Mascota: un Usuario registra 0..* mascotas; cada mascota está suscrita a 0..1 membresía.
export class Mascota {
  constructor({ id = null, usuarioId, nombre, especie, raza = 'Mestizo', tamano, edadMeses, pesoKg }) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.nombre = nombre;
    this.especie = especie; // perro | gato
    this.raza = raza;
    this.tamano = tamano; // pequeno | mediano | grande
    this.edadMeses = Number(edadMeses);
    this.pesoKg = Number(pesoKg);
  }

  // + obtenerEtapaVida(): String → "cachorro", "adulto" o "senior" según config.json
  obtenerEtapaVida(c) {
    return Object.entries(c.membresia.etapas).find(([, e]) => this.edadMeses <= e.hastaMeses)[0];
  }

  // + puedeTenerMembresia(): boolean → solo perros y gatos con peso válido
  puedeTenerMembresia() {
    return ['perro', 'gato'].includes(this.especie) && this.pesoKg > 0;
  }
}
