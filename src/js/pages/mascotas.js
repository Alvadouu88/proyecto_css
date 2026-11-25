import '../main.js';
import { Modal } from 'bootstrap';
import { obtener } from '../api.js';
import { sesion, mascotas } from '../store.js';
import { renderLateralCuenta, exigirSesion } from '../components/lateralCuenta.js';
import { huella } from '../utils/huella.js';
import { avisar } from '../utils/toast.js';

const contenido = document.querySelector('.area-cliente__contenido');
const usuario = sesion.actual();

if (exigirSesion(contenido)) {
  renderLateralCuenta();
  await iniciar();
}

async function iniciar() {
  const uid = usuario.id;
  let lista = await mascotas.de(uid, () => obtener('mascotas'));

  const ul = document.getElementById('listaMascotas');
  const form = document.getElementById('formMascota');
  const panel = document.getElementById('panelFormulario');
  const titulo = document.getElementById('formMascotaTitulo');
  const modal = new Modal('#modalEliminar');
  let porEliminar = null;

  const TAMANOS = { pequeno: 'Pequeño', mediano: 'Mediano', grande: 'Grande' };
  const ESPECIES = { perro: 'Perro', gato: 'Gato' };

  // 8 → "8 meses (cachorro)", 36 → "3 años (adulto)"
  function edadTexto(meses) {
    const etapa = meses < 12 ? 'cachorro' : meses > 84 ? 'senior' : 'adulto';
    const texto = meses < 12 ? `${meses} ${meses === 1 ? 'mes' : 'meses'}`
      : `${Math.floor(meses / 12)} ${Math.floor(meses / 12) === 1 ? 'año' : 'años'}`;
    return `${texto} (${etapa})`;
  }

  const estadoMembresia = (m) => ({
    activa: '<span class="estado--confirmado">Activa</span>',
    pausada: '<span class="estado--pendiente">Pausada</span>',
  })[m.membresia] ?? '<span class="sin-membresia">Sin membresía</span>';

  const tarjeta = (m, i) => `
    <li class="tarjeta-mascota tarjeta-mascota--${m.especie}" style="--i:${i}" data-id="${m.id}">
      <div class="tarjeta-mascota__cabecera">
        <span class="tarjeta-mascota__icono">${huella()}</span>
        <div>
          <h2 class="tarjeta-mascota__nombre">${m.nombre}</h2>
          <p class="tarjeta-mascota__especie">${ESPECIES[m.especie]} · ${m.raza || 'Mestizo'}</p>
        </div>
      </div>
      <ul class="tarjeta-mascota__datos" aria-label="Datos de ${m.nombre}">
        <li class="chip">${TAMANOS[m.tamano]}</li>
        <li class="chip">${edadTexto(m.edadMeses)}</li>
        <li class="chip">${m.pesoKg} kg</li>
      </ul>
      <p class="tarjeta-mascota__membresia">Membresía: ${estadoMembresia(m)}</p>
      <div class="tarjeta-mascota__acciones">
        <button type="button" class="btn btn-outline-primary btn-sm" data-editar>Editar</button>
        <button type="button" class="btn btn-link btn-sm" data-eliminar>Eliminar</button>
      </div>
      ${m.membresia ? '' : `<a href="membresia.html?mascota=${m.id}" class="btn btn-naranja btn-sm w-100">Contratar membresía</a>`}
    </li>`;

  function pintar() {
    ul.innerHTML = lista.map(tarjeta).join('') + `
      <li>
        <button type="button" class="agregar-mascota" data-agregar-mascota>
          <span class="agregar-mascota__mas" aria-hidden="true"><i class="bi bi-plus-lg"></i></span>
          Agregar mascota
        </button>
      </li>`;
  }

  function abrirFormulario(m = null, { enfocar = true } = {}) {
    form.reset();
    form.classList.remove('was-validated');
    form.mascotaId.value = m?.id ?? '';
    if (m) for (const campo of ['nombre', 'especie', 'raza', 'tamano', 'edadMeses', 'pesoKg']) form[campo].value = m[campo];
    titulo.textContent = m ? `Editar a ${m.nombre}` : 'Registrar mascota';
    document.getElementById('btnGuardar').textContent = m ? 'Guardar cambios' : 'Guardar mascota';
    if (!enfocar) return;
    panel.classList.remove('resaltar');
    void panel.offsetWidth; // reinicia la animación
    panel.classList.add('resaltar');
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form.nombre.focus({ preventScroll: true });
  }

  // ---------- Eventos ----------
  ul.addEventListener('click', (e) => {
    if (e.target.closest('[data-agregar-mascota]')) return abrirFormulario();
    const li = e.target.closest('[data-id]');
    if (!li) return;
    const m = lista.find((x) => x.id === Number(li.dataset.id));
    if (e.target.closest('[data-editar]')) abrirFormulario(m);
    if (e.target.closest('[data-eliminar]')) {
      porEliminar = m;
      document.getElementById('eliminarNombre').textContent = m.nombre;
      modal.show();
    }
  });

  document.getElementById('btnConfirmarEliminar').addEventListener('click', () => {
    const li = ul.querySelector(`[data-id="${porEliminar.id}"]`);
    modal.hide();
    li.classList.add('is-saliendo');
    li.addEventListener('animationend', () => {
      lista = lista.filter((x) => x.id !== porEliminar.id);
      mascotas.guardarLista(uid, lista);
      avisar(`${porEliminar.nombre} fue eliminado`, 'bi-trash3');
      pintar();
    }, { once: true });
  });

  document.getElementById('btnCancelar').addEventListener('click', () => abrirFormulario());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      form.querySelector('input:invalid, select:invalid')?.focus();
      return;
    }
    const datos = {
      nombre: form.nombre.value.trim(),
      especie: form.especie.value,
      raza: form.raza.value.trim() || 'Mestizo',
      tamano: form.tamano.value,
      edadMeses: Number(form.edadMeses.value),
      pesoKg: Number(form.pesoKg.value),
    };
    const id = Number(form.mascotaId.value);
    if (id) {
      lista = lista.map((m) => (m.id === id ? { ...m, ...datos } : m));
      avisar(`Datos de ${datos.nombre} actualizados`);
    } else {
      lista = [...lista, { id: Date.now(), usuarioId: uid, membresia: null, ...datos }];
      avisar(`${datos.nombre} se unió a la familia`, 'bi-heart-fill');
    }
    mascotas.guardarLista(uid, lista);
    pintar();
    abrirFormulario(null, { enfocar: false });
    ul.lastElementChild.previousElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  pintar();
}
