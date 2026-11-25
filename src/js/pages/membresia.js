import '../main.js';
import { Modal } from 'bootstrap';
import { obtener, productos, config } from '../api.js';
import { sesion, mascotas, membresias, entrega } from '../store.js';
import { calcularMembresia, fechasEntrega, fechaCorta } from '../utils/membresia.js';
import { soles } from '../utils/formato.js';
import { huella } from '../utils/huella.js';

const [ajustes, todos] = await Promise.all([config(), productos()]);
const reglas = ajustes.membresia;
const usuario = sesion.actual();

const TAMANOS = { pequeno: 'Pequeño', mediano: 'Mediano', grande: 'Grande' };
const ESPECIES = { perro: 'Perro', gato: 'Gato' };
const ANIMAL = { perro: 'perros', gato: 'gatos' };

// ---------- Elementos ----------
const form = document.getElementById('formMembresia');
const listaMascotas = document.getElementById('listaMascotas');
const simulador = document.getElementById('simulador');
const listaTipos = document.getElementById('listaTipos');
const selProducto = document.getElementById('producto');
const calculo = document.getElementById('calculo');
const precio = document.getElementById('precioMensual');
const btn = document.getElementById('btnContratar');

// ---------- Datos del usuario ----------
let misMascotas = [];
let misMembresias = [];
if (usuario) {
  misMascotas = await mascotas.de(usuario.id, () => obtener('mascotas'));
  misMembresias = await membresias.de(usuario.id, () => obtener('membresias'));
}

const pedida = Number(new URLSearchParams(location.search).get('mascota'));
const estado = {
  mascotaId: misMascotas.find((m) => m.id === pedida)?.id ?? misMascotas[0]?.id ?? null,
  tipo: 'regular',
};

const mascotaActual = () => {
  if (usuario && misMascotas.length) return misMascotas.find((m) => m.id === estado.mascotaId);
  // Sin sesión: mascota "simulada" con los campos del simulador
  const sim = Object.fromEntries([...simulador.querySelectorAll('[data-sim]')].map((c) => [c.dataset.sim, c.value]));
  return { nombre: 'tu mascota', especie: sim.especie, tamano: sim.tamano, edadMeses: Number(sim.edadMeses) || 1, pesoKg: Number(sim.pesoKg) || 0.2 };
};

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
  listaMascotas.innerHTML = misMascotas.map((m) => `
    <label class="opcion opcion--${m.especie}">
      <input type="radio" name="mascota" value="${m.id}" ${m.id === estado.mascotaId ? 'checked' : ''}>
      <span class="opcion__icono">${huella()}</span>
      <span class="opcion__texto">
        <strong>${m.nombre} ${m.membresia === 'activa' ? '<span class="estado--confirmado">Activa</span>' : ''}</strong>
        <small>${ESPECIES[m.especie]} ${m.raza.toLowerCase()} · ${TAMANOS[m.tamano].toLowerCase()} · ${m.edadMeses} meses · ${m.pesoKg} kg</small>
      </span>
    </label>`).join('');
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
  // Un producto por "grupo" (no repetir kilo y saco del mismo alimento)
  const vistos = new Set();
  const opciones = todos.filter((p) => p.linea === 'alimento' && p.animal === ANIMAL[m.especie] && p.tipo === estado.tipo
    && !vistos.has(p.grupo) && vistos.add(p.grupo));
  const anterior = selProducto.value;
  selProducto.innerHTML = opciones.length
    ? opciones.map((p) => `<option value="${p.id}">${p.nombre} (${reglas.tipos[p.tipo].nombre.toLowerCase()})</option>`).join('')
    : '<option value="">No hay alimento de este tipo para esta especie</option>';
  if (opciones.some((p) => String(p.id) === anterior)) selProducto.value = anterior;
}

// ---------- Detalle del cálculo ----------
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
  const c = calcularMembresia(m, estado.tipo, reglas, ajustes.costoPorEntregaMembresia, ajustes.entregasPorMes);
  const fila = (dt, dd, clase = '') => `<div class="${clase}"><dt>${dt}</dt><dd>${dd}</dd></div>`;
  calculo.innerHTML =
    fila(`Peso de ${m.nombre}`, `${m.pesoKg} kg`)
    + fila('Etapa de vida', `${reglas.etapas[c.etapa].nombre} (× ${c.factorEtapa.toFixed(2)})`)
    + fila('Tamaño de raza', `${TAMANOS[m.tamano]} (× ${c.factorTamano})`)
    + fila('Ración diaria', `${c.racion.toFixed(2)} kg`)
    + fila(`Alimento: ${c.racion.toFixed(2)} kg × ${reglas.diasPorMes} días × ${soles(c.precioKg)}`, soles(c.alimento), 'calculo__separador')
    + fila('Premios del mes', soles(c.premios))
    + fila(`Delivery: S/ ${ajustes.costoPorEntregaMembresia} × ${ajustes.entregasPorMes} entregas`, soles(c.delivery));
  animarPrecio(c.total);

  const tieneActiva = usuario && m.membresia === 'activa';
  btn.textContent = !usuario ? 'Inicia sesión para contratar' : tieneActiva ? 'Actualizar plan' : 'Contratar membresía';
  return c;
}

// ---------- 3. Entregas ----------
const iso = (f) => f.toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local (no UTC)
const manana = new Date(); manana.setDate(manana.getDate() + 1);
form.fechaInicio.min = iso(manana);
form.fechaInicio.value = iso(manana);
form.direccion.value = entrega.leer()?.direccion ?? '';

function pintarEntregas() {
  const span = document.querySelector('#entregas span');
  if (!form.fechaInicio.value) { span.textContent = 'Elige la fecha de la primera entrega.'; return; }
  const [a, b] = fechasEntrega(form.fechaInicio.value, reglas.diasEntreEntregas, 2).map(fechaCorta);
  span.innerHTML = `Entregas programadas: <strong>${a}</strong> y <strong>${b}</strong>, luego cada ${reglas.diasEntreEntregas} días.`;
}

function actualizar() {
  pintarProductos();
  pintarCalculo();
}

// ---------- Eventos ----------
form.addEventListener('change', (e) => {
  if (e.target.name === 'mascota') {
    estado.mascotaId = Number(e.target.value);
    usarPlanActual();
  }
  if (e.target.name === 'tipo') estado.tipo = e.target.value;
  if (e.target.name === 'fechaInicio') pintarEntregas();
  if (['mascota', 'tipo'].includes(e.target.name) || e.target.dataset.sim) actualizar();
});
simulador.addEventListener('input', (e) => { if (e.target.matches('input')) pintarCalculo(); });

form.addEventListener('submit', (e) => {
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

  const m = mascotaActual();
  const c = calcularMembresia(m, estado.tipo, reglas, ajustes.costoPorEntregaMembresia, ajustes.entregasPorMes);
  const nueva = {
    id: `M-${String(Date.now()).slice(-6)}`,
    usuarioId: usuario.id,
    mascotaId: m.id,
    tipo: estado.tipo,
    productoId: Number(selProducto.value),
    precioMensual: c.total,
    fechaInicio: form.fechaInicio.value,
    direccion: form.direccion.value.trim(),
    metodoPago: form.metodoPago.value,
    estado: 'activa',
  };
  // Si la mascota ya tenía membresía, el plan nuevo la reemplaza
  misMembresias = [...misMembresias.filter((x) => x.mascotaId !== m.id || x.estado === 'cancelada'), nueva];
  membresias.guardarLista(usuario.id, misMembresias);
  misMascotas = misMascotas.map((x) => (x.id === m.id ? { ...x, membresia: 'activa' } : x));
  mascotas.guardarLista(usuario.id, misMascotas);

  const [primera] = fechasEntrega(nueva.fechaInicio, reglas.diasEntreEntregas, 1).map(fechaCorta);
  document.getElementById('membresiaOkTexto').innerHTML =
    `${m.nombre} tiene el plan <strong>${reglas.tipos[estado.tipo].nombre}</strong> por <strong>${soles(c.total)} al mes</strong>. La primera entrega llega el <strong>${primera}</strong>.`;
  form.classList.remove('was-validated');
  pintarMascotas();
  pintarCalculo();
  new Modal('#modalMembresia').show();
});

// Si la mascota ya tiene plan, se parte de ese tipo y producto
function usarPlanActual() {
  const plan = misMembresias.find((x) => x.mascotaId === estado.mascotaId && x.estado === 'activa');
  if (!plan) return;
  estado.tipo = plan.tipo;
  pintarTipos();
  pintarProductos();
  selProducto.value = plan.productoId;
}

// ---------- Inicio ----------
usarPlanActual();
pintarMascotas();
pintarTipos();
pintarEntregas();
actualizar();
