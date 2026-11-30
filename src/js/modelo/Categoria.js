// Categoria: agrupa 0..* productos.
export class Categoria {
  constructor({ id, nombre, tipoAnimal }) {
    this.id = id;
    this.nombre = nombre; // "Alimento para perros", "Premios para gatos"…
    this.tipoAnimal = tipoAnimal; // perro | gato | hamster | ave
  }

  // Línea de producto para los filtros del catálogo: alimento, premios, accesorios o ropa
  get linea() {
    return this.nombre.split(' ')[0].toLowerCase();
  }
}
