# DancyPet · La casa de la mascota

Tienda web de DancyPet (Tablada de Lurín): catálogo de alimento y accesorios, carrito con delivery,
cuentas de cliente, registro de mascotas, membresía mensual de alimento y área de gestión para la administradora.
Proyecto del curso **CSS avanzado**, maquetado a partir del diseño en Figma
([DancyPet – Diseño de entorno](https://www.figma.com/design/CiFY5xsFf0kLEwCXqN7xdZ)).

## Tecnologías

| Herramienta | Uso |
|---|---|
| **HTML5 semántico** | 13 páginas con `header`, `main`, `nav`, `section`, `article`, `fieldset`, tablas con `caption` |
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

**Cuentas de prueba:**

| Rol | Correo | Contraseña |
|---|---|---|
| Cliente | `maria@correo.com` | `dancypet123` |
| Administradora | `admin@dancypet.pe` | `admin2026` |

Los otros clientes de ejemplo (`luis@`, `rosa@`, `carlos@`, `ana@`, `jorge@correo.com`) usan `dancypet123`.

## Pantallas

| Página | Qué hace |
|---|---|
| `index.html` | Portada, categorías, productos destacados y banda de membresía |
| `catalogo.html` | Búsqueda, filtros (animal, categoría, presentación, precio), orden y paginación; filtros en la URL |
| `producto.html?id=` | Detalle, presentaciones del mismo alimento, cantidad, favoritos y relacionados |
| `carrito.html` | Carrito editable, datos de entrega, Yape/Plin/efectivo, delivery gratis desde S/ 30 |
| `registro.html` | Crear cuenta e iniciar sesión (contraseñas guardadas como hash SHA-256) |
| `mascotas.html` | Registrar, editar y eliminar mascotas (requiere sesión) |
| `membresia.html` | Calcula la ración (gramos y tazas) y el precio mensual, con premios gratis, y contrata |
| `pedidos.html` | Membresías con próximas entregas (pausar, reanudar, cancelar) e historial de pedidos |

### Área de gestión (Sprint 3 · HU14–HU17)

Solo se ve con una sesión de rol `administradora` (RNF08); cualquier otra sesión ve un aviso de acceso restringido.
Al iniciar sesión con la cuenta de administración se entra directo al panel, y el menú de cuenta de la tienda muestra "Panel de administración".

| Página | Requerimiento | Qué hace |
|---|---|---|
| `admin.html` | RF20 | Indicadores (ingresos cobrados, pedidos, ticket promedio, membresías activas) con variación frente al periodo anterior; gráfico de ingresos por día o semana, productos más vendidos y pedidos por estado; filtro 7 días / 30 días / este mes / 90 días; lista "Por atender" |
| `admin-productos.html` | RF17 | Registrar, editar, ocultar y eliminar productos; precio, stock, tipo de alimento y foto (del catálogo o subida, recortada a 800 × 600 con `<canvas>`). Un producto con pedidos no se borra: se oculta |
| `admin-pedidos.html` | RF18, RN07 | Filtros y búsqueda; confirmar o rechazar pagos Yape/Plin con su número de operación; cambiar el estado. Cancelar devuelve el stock; marcar como entregado cobra el efectivo |
| `admin-membresias.html` | RF19, RN02 | Membresías activas, pausadas y canceladas; entregas de cada quincena (1–15 y 16–fin de mes) con los kg a preparar por alimento y el botón "Marcar entregada" |
| `admin-tarifas.html` | RF21 | Delivery, costo por entrega, precio por kg de cada tipo de alimento y factores de ración, con vista previa del precio; se guarda en `localStorage` y la usan el carrito, la calculadora y la portada |

## Estructura

```
├─ *.html                 8 páginas del cliente + 5 de administración (entradas de Vite)
├─ public/
│  ├─ data/*.json         base de datos simulada
│  └─ img/productos/      fotos de productos (WebP 800 × 600) y CREDITOS.md
└─ src/
   ├─ js/
   │  ├─ main.js          se carga en todas las páginas (estilos, cabecera, pie, animaciones)
   │  ├─ modelo/          clases del diagrama de clases (Usuario, Pedido, Membresia…)
   │  ├─ datos/           repositorio: lee los JSON (tablas del ER) y devuelve objetos de las clases
   │  ├─ servicios/       operaciones que combinan clases: cuenta, compra, ciclo de la membresía
   │  ├─ store.js         estado de la interfaz: carrito, sesión y favoritos
   │  ├─ components/      cabecera, pie, tarjeta de producto, menú lateral de cuenta
   │  ├─ pages/           un archivo por página del cliente
   │  ├─ admin/           páginas de la administradora, su menú lateral y los gráficos
   │  └─ utils/           formato, toasts, scroll reveal, hash de clave, tazas
   └─ scss/               arquitectura 7-1
      ├─ abstracts/       variables (tokens de Figma), mapas, funciones, mixins
      ├─ vendors/         Bootstrap personalizado
      ├─ base/  layout/  components/  pages/  animations/
      └─ main.scss
```

## Base de datos simulada y diagrama de clases

La lógica sigue el diagrama de clases (`docs/DancyPet_diagrama_clases.drawio`) y el ER (`docs/DancyPet_diagrama_ER.drawio`):

| Clase (`src/js/modelo/`) | Tabla (`public/data/`) | Métodos del diagrama |
|---|---|---|
| `Usuario` | `usuarios.json` | `iniciarSesion()`, `cerrarSesion()`, `esAdministradora()` |
| `Direccion` | `direcciones.json` | — (un usuario tiene 1..* direcciones) |
| `Mascota` | `mascotas.json` | `obtenerEtapaVida()`, `puedeTenerMembresia()` |
| `Categoria` | `categorias.json` | — (agrupa productos; tiene `tipoAnimal`) |
| `Producto` | `productos.json` | `hayStock()`, `descontarStock()` |
| `Pedido` | `pedidos.json` | `agregarProducto()`, `calcularSubtotal()`, `calcularDelivery(c)`, `calcularTotal()`, `cambiarEstado()` |
| `DetallePedido` | `detallesPedido.json` | `calcularSubtotal()` |
| `Pago` | `pagos.json` | `confirmar()`, `rechazar()` |
| `Membresia` | `membresias.json` | `calcularPrecio(c)`, `cambiarPlan(p)`, `pausar()`, `reanudar()`, `cancelar()`, `programarEntregas(mes)` |
| `Entrega` | `entregas.json` | `marcarEntregada()` |
| `Configuracion` | `config.json` | parámetros que reciben `calcularDelivery(c)` y `calcularPrecio(c)`; la administradora los cambia en *Tarifas* |

- `datos/repositorio.js` funciona como la base de datos: lee cada tabla con `fetch` y, la primera vez que algo cambia, la copia a `localStorage` (prefijo `dp:db:`) y sigue trabajando ahí. Asigna ids autoincrementales como una base de datos real.
- Las clases guardan solo sus atributos (`toJSON()`): las composiciones (detalles del pedido, entregas de la membresía) van en su propia tabla, igual que en el ER.
- **Cambio de plan:** `cambiarPlan()` deja el nuevo producto en `cambioPendiente`, que se aplica al renovar el mes siguiente. Pausar y cancelar respetan las entregas ya pagadas.
- **Renovación mensual simulada:** al abrir *Mis pedidos*, cada membresía activa que empezó un mes nuevo programa sus 2 entregas y registra el `Pago` del mes; las entregas pasadas se marcan como entregadas.
- Para hacer un pedido hay que iniciar sesión, porque en el diagrama todo `Pedido` pertenece a un `Usuario`.
- **Al renovar**, el precio de la membresía se recalcula con las tarifas vigentes, así un cambio de tarifas se aplica desde el mes siguiente (RN08).
- Los datos de ejemplo traen 6 clientes, 49 pedidos (septiembre a noviembre de 2026) y 5 membresías para que el panel tenga qué mostrar.
  Cuando cambian los JSON se sube `VERSION_DATOS` en `repositorio.js` y el navegador descarta sus copias locales.
- Para empezar de cero: en la consola del navegador, `localStorage.clear()`.

### Reglas de negocio (`config.json`)

- **RN01** Delivery gratis desde S/ 30; si no, S/ 5.
- **Membresía:** ración diaria = peso × factor de tamaño × factor de etapa (en gramos, de 5 en 5);
  precio mensual = alimento del mes (ración × 30 días × precio por kg del tipo) + S/ 5 × 2 entregas.
  **Los premios no se cobran:** van de regalo en cada entrega (salen del delivery).
  Al cliente no se le muestra la fórmula: ve la ración en gramos y en tazas (1 taza ≈ 100 g), el costo del alimento, "Premios: ¡Gratis!" y el delivery.
  Ejemplo: perro adulto mediano de 12 kg, alimento regular → 300 g al día (3 tazas) → **S/ 91.00 al mes**.

## Técnicas de CSS avanzado usadas

- **Sass:** `@use`/`@forward`, mapas anidados con `@each` (colores de estado, especies), `@for` (retardos escalonados, barra de fuerza de contraseña), `%placeholder` + `@extend`, funciones propias (`rem()`, `aclarar()`, `oscurecer()`), mixins (`respond()`, `fluid-type()`, `focus-ring`, `tarjeta-hover`), variables CSS generadas desde Sass.
- **Bootstrap desde Sass:** cambio de variables antes de importar, `$theme-colors` ampliado (genera `.btn-naranja`, `.text-confirmado`…), importación por módulos.
- **Layout:** CSS Grid (`auto-fill` + `minmax`, `grid-template-areas` en el carrito), Flexbox, `position: sticky`, `offcanvas-lg` para filtros.
- **Selectores modernos:** `:has()` para resaltar la opción elegida, `:focus-visible`, `attr()` + `data-label` para convertir la tabla de pedidos en tarjetas en celular, contadores CSS en los pasos.
- **Tipografía fluida** con `clamp()`; `font-variant-numeric: tabular-nums` en precios.
- **Gráficos solo con HTML y CSS** en el panel: la altura de cada barra es `calc(var(--v) * 100%)`, crecen con `scaleY` y un retardo `calc(var(--i) * 15ms)`, tooltip con `:hover`/`:focus-visible` y vista de tabla en `<details>`.
- **Lupa** en la foto del producto: `transform-origin: var(--x) var(--y)` actualizado con `pointermove`; solo en dispositivos con `@media (hover: hover)`.
- **Animaciones:** `@keyframes` (entrada, flotar, latido, sacudir, pulso), transiciones con curva de rebote, scroll reveal con `IntersectionObserver`, variable `--i` para escalonar, contador de precio con `requestAnimationFrame`, QR de ejemplo dibujado con CSS Grid.
- **Responsive:** mobile first, probado a 375 px (celular) y 1366/1440 px (escritorio). El menú de la administradora es un `offcanvas-lg`: panel deslizable en celular y columna fija desde 992 px (`:has()` quita esa columna cuando no hay sesión).

## Accesibilidad (RNF04)

- Contraste WCAG 2.1 AA verificado (blanco sobre ciruela 5.2:1). El verde de estado se oscureció un 15 % respecto al Figma y se agregó `$naranja-texto` para textos pequeños, porque los originales no llegaban a 4.5:1.
- Enlace "Saltar al contenido", foco visible en todos los controles (también sobre la cabecera ciruela), etiquetas en todos los campos, `aria-live` en resultados y avisos.
- `prefers-reduced-motion` desactiva las animaciones.

## Fotos de productos

Fotos genéricas con licencia libre (Creative Commons o dominio público) de Wikimedia Commons, recortadas a 4:3 y
convertidas a WebP (17–130 kB). Ilustran el tipo de producto, no la marca real. Autor y licencia de cada una en
[`public/img/productos/CREDITOS.md`](public/img/productos/CREDITOS.md). Si no hay foto, se muestra la huella.

## Pendiente

- Reemplazar `public/img/logo.png` (recorte provisional) por el logo exportado de Figma.
- Pantallas de la administradora en Figma (página 03), para que el diseño acompañe a lo ya programado.
