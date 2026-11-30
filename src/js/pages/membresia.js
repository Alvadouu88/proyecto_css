import '../main.js';
import { Modal } from 'bootstrap';
import { Mascota, Membresia, Direccion } from '../modelos/index.js';
import { db, catalogo, configuracion } from '../datos/repositorio.js';
import { usuarioActual, direccionesDe } from '../servicios/cuenta.js';
import { membresiasDe, vigenteDe, contratar, proximaRenovacion } from '../servicios/membresias.js';
import { tazasTexto, fechasEntrega, fechaCorta } from '../utils/membresia.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';
import { avisar } from '../utils/toast.js';

const [c, todos, usuario] = await Promise.all([configuracion(), catalogo(), usuarioActual()]);
const reglas = c.membresia;

const TAMANOS = { pequeno: 'Pequeño', mediano: 'Mediano', grande: 'Grande' };
const ESPECIES = { perro: 'Perro', gato: 'Gato' };

// ---------- Elementos ----------
const form = document.getElementById('formMembresia');
const listaMascotas = document.getElementById('listaMascotas');
const simulador = document.getElementById('simulador');
const listaTipos = document.getElementById('listaTipos');
const selProducto = document.getElementById('producto');
const calculo = document.getElementById('calculo');
const racion = document.getElementById('racion');
const precio = document.getElementById('precioMensual');
const btn = document.getElementById('btnContratar');

// ---------- Datos del usuario: Mascota, Membresia y Direccion ----------
let misMascotas = [];
let misMembresias = [];
let misDirecciones = [];
if (usuario) {
  misMascotas = (await db.mascotas.donde((m) => m.usuarioId === usuario.id)).filter((m) => m.puedeTenerMembresia());
  misMembresias = await membresiasDe(misMascotas.map((m) => m.id));
  misDirecciones = await direccionesDe(usuario.id);
}

const pedida = Number(new URLSearchParams(location.search).get('mascota'));
const estado = {
  mascotaId: misMascotas.find((m) => m.id === pedida)?.id ?? misMascotas[0]?.id ?? null,
  tipo: 'regular',
};

const buscarProducto = (id) => todos.find((p) => p.id === id);
const vigenteActual = () => vigenteDe(misMembresias, estado.mascotaId);

function mascotaActual() {
  if (usuario && misMascotas.length) return misMascotas.find((m) => m.id === estado.mascotaId);
  // Sin sesión: una Mascota "simulada" con los campos del simulador
  const sim = Object.fromEntries([...simulador.querySelectorAll('[data-sim]')].map((x) => [x.dataset.sim, x.value]));
  return new Mascota({ nombre: 'tu mascota', especie: sim.especie, tamano: sim.tamano, edadMeses: Number(sim.edadMeses) || 1, pesoKg: Number(sim.pesoKg) || 0.2 });
}

// Producto elegido (o uno "de referencia" con el tipo elegido si aún no hay)
const productoActual = () => buscarProducto(Number(selProducto.value)) ?? { tipoAlimento: estado.tipo };

// ---------- 1. Mascotas ----------
function pintarMascotas() {
  if (!usuario || !misMascotas.length) {
    simulador.hidden = false;
    listaMascotas.innerHTML = usuario
      ? `<p class="aviso-sesion"><i class="bi bi-info-circle" aria-hidden="true"></i>
           Aún no registras mascotas. <a href="mascotas.html">Regístrala aquí</a> para contratar; mientras, puedes simular el precio.</p>`
      : '';
    return;
  }
  listaMascotas.innerHTML = misMascotas.map((m) => {
    const vigente = vigenteDe(misMembresias, m.id);
    return `
      <label class="opcion opcion--${m.especie}">
        <input type="radio" name="mascota" value="${m.id}" ${m.id === estado.mascotaId ? 'checked' : ''}>
        <span class="opcion__icono">${huella()}</span>
        <span class="opcion__texto">
          <strong>${m.nombre} ${vigente ? `<span class="${vigente.estado === 'activa' ? 'estado--confirmado' : 'estado--pendiente'}">${vigente.estado === 'activa' ? 'Activa' : 'Pausada'}</span>` : ''}</strong>
          <small>${ESPECIES[m.especie]} ${m.raza.toLowerCase()} · ${TAMANOS[m.tamano].toLowerCase()} · ${m.edadMeses} meses · ${m.pesoKg} kg</small>
        </span>
      </label>`;
  }).join('');
}

// ---------- 2. Tipos y productos ----------
function pintarTipos() {
  listaTipos.innerHTML = Object.entries(reglas.tipos).map(([clave, t]) => `
    <label class="opcion opcion--tipo">
      <input type="radio" name="tipo" value="${clave}" ${clave === estado.tipo ? 'checked' : ''}>
      <span class="opcion__texto">
        <strong class="opcion__nombre">${t.nombre}</strong>
        <span class="opcion__precio">${soles(t.precioKg)} por kg</span>
        <small>${t.nota}</small>
      </span>
    </label>`).join('');
}

function pintarProductos() {
  const m = mascotaActual();
  // Alimentos de la especie y del tipo elegido; un solo Producto por nombre (no repetir kilo y saco)
  const vistos = new Set();
  const opciones = todos.filter((p) => p.categoria.linea === 'alimento' && p.categoria.tipoAnimal === m.especie
    && p.tipoAlimento === estado.tipo && !vistos.has(p.nombre) && vistos.add(p.nombre));
  const anterior = selProducto.value;
  selProducto.innerHTML = opciones.length
    ? opciones.map((p) => `<option value="${p.id}">${p.nombre} (${reglas.tipos[p.tipoAlimento].nombre.toLowerCase()})</option>`).join('')
    : '<option value="">No hay alimento de este tipo para esta especie</option>';
  if (opciones.some((p) => String(p.id) === anterior)) selProducto.value = anterior;
}

// ---------- Precio: Membresia.detallePrecio() / calcularPrecio() ----------
let totalMostrado = 0;

function animarPrecio(hasta) {
  // Cuenta desde el precio anterior hasta el nuevo (requestAnimationFrame)
  const desde = totalMostrado;
  totalMostrado = hasta;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { precio.textContent = soles(hasta); return; }
  const inicio = performance.now();
  const paso = (t) => {
    const avance = Math.min(1, (t - inicio) / 500);
    const suave = 1 - (1 - avance) ** 3;
    precio.textContent = soles(desde + (hasta - desde) * suave);
    if (avance < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
  precio.classList.remove('pulso');
  void precio.offsetWidth;
  precio.classList.add('pulso');
}

function pintarCalculo() {
  const m = mascotaActual();
  const d = Membresia.detallePrecio(c, m, productoActual());
  const fila = (dt, dd, clase = '') => `<div class="${clase}"><dt>${dt}</dt><dd>${dd}</dd></div>`;

  // Tazas dibujadas: una llena por taza entera y la última llena solo en parte (¼, ½, ¾)
  const cuartos = Math.min(32, Math.max(1, Math.round(d.tazas * 4)));
  const llenas = Math.floor(cuartos / 4);
  const resto = cuartos % 4;
  const iconosTaza = '<i class="bi bi-cup-fill"></i>'.repeat(llenas)
    + (resto ? `<span class="taza-parcial" style="--relleno:${resto * 25}%"><i class="bi bi-cup"></i><i class="bi bi-cup-fill"></i></span>` : '');

  racion.innerHTML = `
    <span class="racion__etiqueta">Ración diaria de ${m.nombre}</span>
    <strong class="racion__gramos">${d.gramos} g</strong>
    <span class="racion__tazas" aria-label="${tazasTexto(d.tazas)}">${iconosTaza}</span>
    <span class="racion__texto">≈ ${tazasTexto(d.tazas)} al día · ${d.kgMes} kg al mes</span>`;

  calculo.innerHTML =
    fila('Mascota', `${m.pesoKg} kg · ${reglas.etapas[d.etapa].nombre.toLowerCase()} · ${TAMANOS[m.tamano].toLowerCase()}`)
    + fila(`Alimento ${reglas.tipos[estado.tipo].nombre.toLowerCase()} del mes`, soles(d.alimento), 'calculo__separador')
    + fila('Premios del mes', '<span class="premio-gratis">¡Gratis!</span>', 'calculo__premios')
    + fila(`Delivery (${c.entregasPorMes} entregas)`, soles(d.delivery));
  animarPrecio(d.total);

  const vigente = usuario && vigenteActual();
  btn.textContent = !usuario ? 'Inicia sesión para contratar' : vigente ? 'Cambiar plan desde el próximo mes' : 'Contratar membresía';
  return d;
}

// ---------- 3. Entrega y pago ----------
const iso = (f) => f.toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local (no UTC)
const manana = new Date(); manana.setDate(manana.getDate() + 1);
form.fechaInicio.min = iso(manana);
form.fechaInicio.value = iso(manana);

function pintarDirecciones() {
  form.direccionId.innerHTML = misDirecciones.map((d) => `<option value="${d.id}">${d.alias}: ${d.texto}</option>`).join('')
    + '<option value="nueva">Otra dirección…</option>';
  const vigente = usuario && vigenteActual();
  if (vigente) form.direccionId.value = vigente.direccionId;
  cambiarDireccion();
}

function cambiarDireccion() {
  const nueva = form.direccionId.value === 'nueva';
  form.direccion.hidden = !nueva;
  form.direccion.required = nueva;
}

function pintarEntregas() {
  const span = document.querySelector('#entregas span');
  const vigente = usuario && vigenteActual();
  form.fechaInicio.disabled = !!vigente;
  if (vigente) {
    // Cambiar plan no reinicia la membresía: se aplica al renovar (Membresia.cambioPendiente)
    span.innerHTML = `Ya tiene membresía. El nuevo plan se aplica desde la renovación del <strong>${fechaCorta(proximaRenovacion(vigente, c))}</strong>; las entregas ya pagadas se respetan.`;
    return;
  }
  if (!form.fechaInicio.value) { span.textContent = 'Elige la fecha de la primera entrega.'; return; }
  const [a, b] = fechasEntrega(form.fechaInicio.value, c.diasEntreEntregas, 2).map(fechaCorta);
  span.innerHTML = `Entregas programadas: <strong>${a}</strong> y <strong>${b}</strong>, luego cada ${c.diasEntreEntregas} días.`;
}

function actualizar() {
  pintarProductos();
  pintarCalculo();
}

// Si la mascota ya tiene plan, se parte de ese tipo y producto (o del cambio pendiente)
function usarPlanActual() {
  const vigente = usuario && vigenteActual();
  if (!vigente) return;
  const producto = buscarProducto(Number(vigente.cambioPendiente ?? vigente.productoId));
  if (!producto) return;
  estado.tipo = producto.tipoAlimento;
  pintarTipos();
  pintarProductos();
  selProducto.value = producto.id;
}

// ---------- Eventos ----------
form.addEventListener('change', (e) => {
  if (e.target.name === 'mascota') {
    estado.mascotaId = Number(e.target.value);
    usarPlanActual();
    pintarDirecciones();
    pintarEntregas();
  }
  if (e.target.name === 'tipo') estado.tipo = e.target.value;
  if (e.target.name === 'fechaInicio') pintarEntregas();
  if (e.target.name === 'direccionId') cambiarDireccion();
  if (['mascota', 'tipo'].includes(e.target.name) || e.target.dataset.sim) actualizar();
  if (e.target.name === 'producto') pintarCalculo();
});
simulador.addEventListener('input', (e) => { if (e.target.matches('input')) pintarCalculo(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!usuario) {
    location.href = 'registro.html?next=membresia.html#login';
    return;
  }
  if (!misMascotas.length) {
    location.href = 'mascotas.html';
    return;
  }
  form.classList.add('was-validated');
  if (!form.checkValidity()) {
    form.querySelector('input:invalid, select:invalid')?.focus();
    return;
  }

  const mascota = mascotaActual();
  const producto = productoActual();
  const vigente = vigenteActual();
  if (vigente && Number(vigente.cambioPendiente ?? vigente.productoId) === producto.id) {
    avisar(`Ese ya es el plan de ${mascota.nombre}`, 'bi-info-circle-fill');
    return;
  }

  const direccion = form.direccionId.value === 'nueva'
    ? new Direccion({ usuarioId: usuario.id, alias: 'Otra', direccion: form.direccion.value.trim(), esPrincipal: misDirecciones.length === 0 })
    : misDirecciones.find((d) => d.id === Number(form.direccionId.value));

  const { membresia, nueva } = await contratar({
    c, mascota, producto, direccion, fechaInicio: form.fechaInicio.value, metodo: form.metodoPago.value, vigente,
  });
  if (!misDirecciones.includes(direccion)) misDirecciones.push(direccion);
  if (nueva) misMembresias.push(membresia);

  const d = Membresia.detallePrecio(c, mascota, producto);
  const plan = reglas.tipos[producto.tipoAlimento].nombre;
  document.getElementById('membresiaOkTitulo').textContent = nueva ? '¡Membresía contratada!' : 'Cambio de plan registrado';
  document.getElementById('membresiaOkTexto').innerHTML = nueva
    ? `${mascota.nombre} tiene el plan <strong>${plan}</strong> por <strong>${soles(d.total)} al mes</strong>: ${d.gramos} g de alimento al día y <strong>premios gratis</strong> en cada entrega. La primera llega el <strong>${fechaCorta(membresia.entregas[0].fecha)}</strong>.`
    : `Desde el <strong>${fechaCorta(proximaRenovacion(membresia, c))}</strong> ${mascota.nombre} pasa al plan <strong>${plan}</strong> por <strong>${soles(d.total)} al mes</strong>, con premios gratis en cada entrega. Hasta entonces sigue con su plan actual.`;
  form.classList.remove('was-validated');
  pintarMascotas();
  pintarDirecciones();
  pintarEntregas();
  pintarCalculo();
  new Modal('#modalMembresia').show();
});

// ---------- Inicio ----------
usarPlanActual();
pintarMascotas();
pintarTipos();
if (usuario) pintarDirecciones(); else form.direccionId.closest('.col-md-4').hidden = true;
pintarEntregas();
actualizar();
