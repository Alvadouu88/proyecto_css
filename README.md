# DancyPet · La casa de la mascota

Tienda web de DancyPet (Tablada de Lurín): catálogo de alimento y accesorios, carrito con delivery,
cuentas de cliente, registro de mascotas y membresía mensual de alimento.
Proyecto del curso **CSS avanzado**, maquetado a partir del diseño en Figma
([DancyPet – Diseño de entorno](https://www.figma.com/design/CiFY5xsFf0kLEwCXqN7xdZ)).

## Tecnologías

| Herramienta | Uso |
|---|---|
| **HTML5 semántico** | 8 páginas con `header`, `main`, `nav`, `section`, `article`, `fieldset`, tablas con `caption` |
| **Sass (SCSS)** | Arquitectura 7-1, módulos `@use`/`@forward`, mapas, mixins, funciones, bucles |
| **Bootstrap 5.3** | Personalizado desde Sass (variables y `$theme-colors`), solo los módulos usados |
| **Bootstrap Icons** | Íconos (la huella es un SVG propio) |
| **JavaScript (módulos ES)** | Lógica de cada página, sin frameworks |
| **JSON** | Base de datos simulada en `public/data/` + `localStorage` para lo que cambia el usuario |
| **Vite** | Servidor de desarrollo, compilación de Sass y build multipágina |

> Tailwind también se vio en el curso, pero no se usó: combinarlo con Bootstrap duplica utilidades,
> genera choques de clases y aumenta el CSS. Se eligió un solo framework, personalizado con Sass.

## Cómo ejecutarlo

Requiere Node.js 20.19 o superior (lo pide Vite 8).

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera la carpeta dist/
npm run preview   # sirve dist/ en http://localhost:4173
```

Los JSON se leen con `fetch`, por eso hay que abrir el proyecto con un servidor (Vite) y no con doble clic en el HTML.

**Cuenta de prueba:** `maria@correo.com` / `dancypet123`

## Pantallas

| Página | Qué hace |
|---|---|
| `index.html` | Portada, categorías, productos destacados y banda de membresía |
| `catalogo.html` | Búsqueda, filtros (animal, categoría, presentación, precio), orden y paginación; filtros en la URL |
| `producto.html?id=` | Detalle, presentaciones del mismo alimento, cantidad, favoritos y relacionados |
| `carrito.html` | Carrito editable, datos de entrega, Yape/Plin/efectivo, delivery gratis desde S/ 30 |
| `registro.html` | Crear cuenta e iniciar sesión (contraseñas guardadas como hash SHA-256) |
| `mascotas.html` | Registrar, editar y eliminar mascotas (requiere sesión) |
| `membresia.html` | Calculadora paso a paso del precio mensual y contratación |
| `pedidos.html` | Membresías con próximas entregas (pausar, reanudar, cancelar) e historial de pedidos |

## Estructura

```
├─ *.html                 8 páginas (entradas de Vite)
├─ public/
│  ├─ data/*.json         base de datos simulada
│  └─ img/
└─ src/
   ├─ js/
   │  ├─ main.js          se carga en todas las páginas (estilos, cabecera, pie, animaciones)
   │  ├─ api.js           lee los JSON con fetch y los guarda en caché
   │  ├─ store.js         carrito, sesión, mascotas, membresías y pedidos en localStorage
   │  ├─ components/      cabecera, pie, tarjeta de producto, menú lateral de cuenta
   │  ├─ pages/           un archivo por página
   │  └─ utils/           formato, toasts, scroll reveal, hash de clave, cálculo de membresía
   └─ scss/               arquitectura 7-1
      ├─ abstracts/       variables (tokens de Figma), mapas, funciones, mixins
      ├─ vendors/         Bootstrap personalizado
      ├─ base/  layout/  components/  pages/  animations/
      └─ main.scss
```

## Base de datos simulada

- `public/data/*.json` son los datos "del servidor": productos, categorías, usuarios, mascotas, membresías, pedidos y `config.json` (reglas del negocio).
- Lo que crea o cambia el usuario se guarda en `localStorage` con el prefijo `dp:`. Las mascotas y membresías se copian del JSON la primera vez y desde ahí se editan.
- Para empezar de cero: en la consola del navegador, `localStorage.clear()`.

### Reglas de negocio (`config.json`)

- **RN01** Delivery gratis desde S/ 30; si no, S/ 5.
- **Membresía:** ración diaria = peso × factor de tamaño × factor de etapa;
  alimento = ración × 30 días × precio por kg del tipo; + premios del mes según tamaño; + S/ 5 × 2 entregas.
  Ejemplo: perro adulto mediano de 12 kg, alimento regular → **S/ 96.40 al mes**.

## Técnicas de CSS avanzado usadas

- **Sass:** `@use`/`@forward`, mapas anidados con `@each` (colores de estado, especies), `@for` (retardos escalonados, barra de fuerza de contraseña), `%placeholder` + `@extend`, funciones propias (`rem()`, `aclarar()`, `oscurecer()`), mixins (`respond()`, `fluid-type()`, `focus-ring`, `tarjeta-hover`), variables CSS generadas desde Sass.
- **Bootstrap desde Sass:** cambio de variables antes de importar, `$theme-colors` ampliado (genera `.btn-naranja`, `.text-confirmado`…), importación por módulos.
- **Layout:** CSS Grid (`auto-fill` + `minmax`, `grid-template-areas` en el carrito), Flexbox, `position: sticky`, `offcanvas-lg` para filtros.
- **Selectores modernos:** `:has()` para resaltar la opción elegida, `:focus-visible`, `attr()` + `data-label` para convertir la tabla de pedidos en tarjetas en celular, contadores CSS en los pasos.
- **Tipografía fluida** con `clamp()`; `font-variant-numeric: tabular-nums` en precios.
- **Animaciones:** `@keyframes` (entrada, flotar, latido, sacudir, pulso), transiciones con curva de rebote, scroll reveal con `IntersectionObserver`, variable `--i` para escalonar, contador de precio con `requestAnimationFrame`, QR de ejemplo dibujado con CSS Grid.
- **Responsive:** mobile first, probado a 375 px (celular) y 1440 px (escritorio).

## Accesibilidad (RNF04)

- Contraste WCAG 2.1 AA verificado (blanco sobre ciruela 5.2:1). El verde de estado se oscureció un 15 % respecto al Figma y se agregó `$naranja-texto` para textos pequeños, porque los originales no llegaban a 4.5:1.
- Enlace "Saltar al contenido", foco visible en todos los controles (también sobre la cabecera ciruela), etiquetas en todos los campos, `aria-live` en resultados y avisos.
- `prefers-reduced-motion` desactiva las animaciones.

## Pendiente

- Reemplazar `public/img/logo.png` (recorte provisional) por el logo exportado de Figma.
- Fotos reales de productos (hoy se muestra la huella).
- Pantallas de la administradora (fuera del alcance de esta entrega).
