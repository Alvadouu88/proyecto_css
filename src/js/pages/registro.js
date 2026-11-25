import '../main.js';
import { Tab } from 'bootstrap';
import { obtener } from '../api.js';
import { usuarios, sesion, entrega } from '../store.js';
import { hashClave, fuerzaClave } from '../utils/clave.js';
import { avisar } from '../utils/toast.js';

const formRegistro = document.getElementById('formRegistro');
const formLogin = document.getElementById('formLogin');
const destino = new URLSearchParams(location.search).get('next');

// Todos los usuarios: los del JSON + los creados en este navegador
const todosLosUsuarios = async () => [...await obtener('usuarios'), ...usuarios.locales()];
const normalizarCorreo = (c) => c.trim().toLowerCase();

// ---------- Pestañas ----------
const irA = (cual) => Tab.getOrCreateInstance(document.getElementById(`tab-${cual}`)).show();
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) irA(b.dataset.ir);
});
const tabDesdeHash = () => irA(location.hash === '#login' ? 'login' : 'registro');
tabDesdeHash();
window.addEventListener('hashchange', tabDesdeHash); // p. ej. "Iniciar sesión" del menú estando aquí

// ---------- Mostrar / ocultar contraseña ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ver-clave]');
  if (!b) return;
  const input = b.previousElementSibling;
  const ver = input.type === 'password';
  input.type = ver ? 'text' : 'password';
  b.querySelector('i').className = `bi ${ver ? 'bi-eye-slash' : 'bi-eye'}`;
  b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
});

// ---------- Fuerza de la contraseña ----------
const NIVELES = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Muy segura'];
const barra = document.getElementById('fuerzaBarra');
const textoFuerza = document.getElementById('fuerzaTexto');

function validarClaves() {
  const { clave, confirmar } = formRegistro;
  const valida = clave.value.length >= 8 && /[a-z]/i.test(clave.value) && /\d/.test(clave.value);
  clave.setCustomValidity(valida ? '' : 'Mínimo 8 caracteres con letras y números');
  const coincide = !confirmar.value || confirmar.value === clave.value;
  confirmar.setCustomValidity(coincide ? '' : 'No coinciden');
  document.getElementById('errorConfirmar').hidden = coincide;
}

formRegistro.clave.addEventListener('input', () => {
  const v = formRegistro.clave.value;
  const nivel = fuerzaClave(v);
  barra.dataset.nivel = v ? nivel : '';
  textoFuerza.textContent = v ? `Seguridad: ${NIVELES[nivel]}` : 'Mínimo 8 caracteres, con letras y números.';
  validarClaves();
});
formRegistro.confirmar.addEventListener('input', validarClaves);
formRegistro.correo.addEventListener('input', () => formRegistro.correo.setCustomValidity(''));

function mostrarAlerta(id, mensaje) {
  const alerta = document.getElementById(id);
  alerta.textContent = mensaje;
  alerta.hidden = !mensaje;
}

// ---------- Crear cuenta ----------
formRegistro.addEventListener('submit', async (e) => {
  e.preventDefault();
  validarClaves();
  mostrarAlerta('alertaRegistro', '');

  const correo = normalizarCorreo(formRegistro.correo.value);
  const existentes = await todosLosUsuarios();
  if (existentes.some((u) => u.correo === correo)) {
    formRegistro.correo.setCustomValidity('Ya existe');
    document.getElementById('errorCorreo').textContent = 'Ya hay una cuenta con este correo. Inicia sesión.';
  } else {
    document.getElementById('errorCorreo').textContent = 'Escribe un correo válido.';
  }

  formRegistro.classList.add('was-validated');
  if (!formRegistro.checkValidity()) {
    mostrarAlerta('alertaRegistro', 'Revisa los campos marcados en rojo.');
    formRegistro.querySelector('input:invalid')?.focus();
    return;
  }

  const nuevo = {
    id: Date.now(),
    nombre: formRegistro.nombre.value.trim(),
    correo,
    telefono: formRegistro.telefono.value.replace(/\s/g, ''),
    direccion: formRegistro.direccion.value.trim(),
    claveHash: await hashClave(formRegistro.clave.value),
    rol: 'cliente',
  };
  usuarios.agregar(nuevo);
  entrega.guardar({ nombre: nuevo.nombre, telefono: nuevo.telefono, direccion: nuevo.direccion, referencia: '' });
  sesion.iniciar(nuevo);
  avisar(`¡Bienvenida/o, ${nuevo.nombre.split(' ')[0]}! Tu cuenta fue creada.`);
  setTimeout(() => { location.href = destino || 'mascotas.html'; }, 1200);
});

// ---------- Iniciar sesión ----------
formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  formLogin.classList.add('was-validated');
  mostrarAlerta('alertaLogin', '');
  if (!formLogin.checkValidity()) return;

  const correo = normalizarCorreo(formLogin.correo.value);
  const hash = await hashClave(formLogin.clave.value);
  const usuario = (await todosLosUsuarios()).find((u) => u.correo === correo && u.claveHash === hash);

  if (!usuario) {
    // Mismo mensaje para correo o clave incorrectos: no revela qué cuentas existen
    mostrarAlerta('alertaLogin', 'Correo o contraseña incorrectos.');
    formLogin.classList.remove('sacudir'); // reinicia la animación de "sacudida"
    void formLogin.offsetWidth;
    formLogin.classList.add('sacudir');
    return;
  }

  sesion.iniciar(usuario);
  // Los datos de entrega del carrito pasan a ser los de esta cuenta
  entrega.guardar({ nombre: usuario.nombre, telefono: usuario.telefono, direccion: usuario.direccion, referencia: '' });
  avisar(`¡Hola, ${usuario.nombre.split(' ')[0]}!`);
  if (destino) setTimeout(() => { location.href = destino; }, 900);
});

// ---------- Vista según la sesión ----------
function pintarSesion() {
  const s = sesion.actual();
  document.getElementById('zonaFormularios').hidden = !!s;
  document.getElementById('zonaSesion').hidden = !s;
  if (!s) return;
  document.getElementById('avatar').textContent = s.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  document.getElementById('sesion-titulo').textContent = `Hola, ${s.nombre.split(' ')[0]}`;
  document.getElementById('sesionCorreo').textContent = s.correo;
}

document.getElementById('btnSalir').addEventListener('click', () => {
  sesion.cerrar();
  formLogin.reset();
  formLogin.classList.remove('was-validated');
  avisar('Cerraste sesión', 'bi-box-arrow-right');
});

document.addEventListener('sesion:cambio', pintarSesion);
pintarSesion();
