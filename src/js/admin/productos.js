// Gestión de productos (HU14 · RF17): registrar, editar, eliminar, precios, fotos y disponibilidad.
import { Modal } from 'bootstrap';
import { iniciarAdmin } from './base.js';
import { Producto } from '../modelo/index.js';
import { db, catalogo } from '../datos/repositorio.js';
import { productosUsados, prepararFoto } from '../servicios/admin.js';
import { soles } from '../utils/formato.js';
import { fotoProducto } from '../utils/foto.js';
import { avisar } from '../utils/toast.js';

const POCO_STOCK = 5;

if (iniciarAdmin()) await iniciar();

async function iniciar() {
  let [productos, categorias, usados] = await Promise.all([
    catalogo({ incluirInactivos: true }), db.categorias.todos(), productosUsados(),
  ]);
  const categoriaDe = (id) => categorias.find((c) => c.id === Number(id));

  const cuerpo = document.getElementById('cuerpoProductos');
  const buscar = document.getElementById('buscarProducto');
  const filtroCategoria = document.getElementById('filtroCategoria');
  const filtroStock = document.getElementById('filtroStock');
  const form = document.getElementById('formProducto');
  const modal = new Modal('#modalProducto');
  const modalEliminar = new Modal('#modalEliminar');
  let editando = null;
  let fotoNueva = '';

  const opcionesCategoria = categorias.map((c) => `<option value="${c.id}">${c.nombre}</option>`).join('');
  filtroCategoria.insertAdjacentHTML('beforeend', opcionesCategoria);
  form.categoriaId.innerHTML = opcionesCategoria;

  // Filtro "poco stock" desde el panel (admin-productos.html?stock=bajo)
  const desdeUrl = new URLSearchParams(location.search).get('stock');
  let filtro = desdeUrl === 'bajo' ? 'bajo' : 'todos';

  // ---------- Lista ----------
  function stockTexto(p) {
    if (p.stock === 0) return '<span class="estado--cancelado">Agotado</span>';
    if (p.stock <= POCO_STOCK) return `<span class="estado--pendiente">${p.stock}</span>`;
    return `<strong>${p.stock}</strong>`;
  }

  function pintar() {
    const q = buscar.value.trim().toLowerCase();
    const cat = Number(filtroCategoria.value);
    const visibles = productos
      .filter((p) => !q || `${p.nombre} ${p.presentacion}`.toLowerCase().includes(q))
      .filter((p) => !cat || p.categoriaId === cat)
      .filter((p) => ({
        todos: true,
        bajo: p.stock > 0 && p.stock <= POCO_STOCK,
        agotado: p.stock === 0,
        inactivo: !p.activo,
      }[filtro]))
      .sort((a, b) => a.categoriaId - b.categoriaId || a.nombre.localeCompare(b.nombre) || a.precio - b.precio);

    document.getElementById('conteo').textContent = `${visibles.length} de ${productos.length} productos`;
    cuerpo.innerHTML = visibles.length ? visibles.map((p, i) => `
      <tr style="--i:${i}" data-id="${p.id}" class="${p.activo ? '' : 'is-inactivo'}">
        <td data-label="Producto" class="tabla-admin__producto">
          <span class="miniatura">${fotoProducto(p)}</span>
          <span><strong>${p.nombre}</strong><small>${p.presentacion}${p.tipoAlimento ? ` · ${p.tipoAlimento}` : ''}</small></span>
        </td>
        <td data-label="Categoría">${p.categoria?.nombre ?? '—'}</td>
        <td data-label="Precio" class="text-md-end"><strong>${soles(p.precio)}</strong></td>
        <td data-label="Stock" class="text-md-end">${stockTexto(p)}</td>
        <td data-label="En tienda">
          <div class="form-check form-switch m-0">
            <input class="form-check-input" type="checkbox" role="switch" id="activo-${p.id}" data-activo ${p.activo ? 'checked' : ''}>
            <label class="form-check-label small" for="activo-${p.id}">${p.activo ? 'Visible' : 'Oculto'}</label>
          </div>
        </td>
        <td data-label="Acciones" class="tabla-admin__acciones">
          <button type="button" class="btn-icono" data-editar aria-label="Editar ${p.nombre}, ${p.presentacion}" title="Editar"><i class="bi bi-pencil" aria-hidden="true"></i></button>
          <button type="button" class="btn-icono btn-icono--peligro" data-eliminar aria-label="Eliminar ${p.nombre}, ${p.presentacion}" title="Eliminar"><i class="bi bi-trash3" aria-hidden="true"></i></button>
        </td>
      </tr>`).join('')
      : '<tr class="fila-vacia"><td colspan="6">No hay productos con estos filtros.</td></tr>';
  }

  buscar.addEventListener('input', pintar);
  filtroCategoria.addEventListener('change', pintar);
  filtroStock.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtro]');
    if (!b) return;
    filtro = b.dataset.filtro;
    marcarFiltro();
    pintar();
  });
  function marcarFiltro() {
    filtroStock.querySelectorAll('button').forEach((x) => {
      x.classList.toggle('is-activo', x.dataset.filtro === filtro);
      x.setAttribute('aria-pressed', x.dataset.filtro === filtro);
    });
  }

  // ---------- Acciones de cada fila ----------
  cuerpo.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-activo]')) return;
    const p = productos.find((x) => x.id === Number(e.target.closest('tr').dataset.id));
    p.activo = e.target.checked;
    await db.productos.guardar(p);
    avisar(p.activo ? `${p.nombre} vuelve a la tienda` : `${p.nombre} quedó oculto`, p.activo ? 'bi-eye' : 'bi-eye-slash');
    pintar();
  });

  let porEliminar = null;
  cuerpo.addEventListener('click', (e) => {
    const fila = e.target.closest('tr[data-id]');
    if (!fila) return;
    const p = productos.find((x) => x.id === Number(fila.dataset.id));
    if (e.target.closest('[data-editar]')) abrirFormulario(p);
    if (e.target.closest('[data-eliminar]')) {
      porEliminar = p;
      const usado = usados.has(p.id);
      document.getElementById('eliminarNombre').textContent = `${p.nombre} (${p.presentacion})`;
      document.getElementById('eliminarTexto').textContent = usado
        ? 'Aparece en pedidos o membresías, así que no se puede borrar sin perder el historial. Puedes ocultarlo de la tienda.'
        : 'Se quitará del catálogo. Esta acción no se puede deshacer.';
      const boton = document.getElementById('btnConfirmarEliminar');
      boton.textContent = usado ? 'Ocultar de la tienda' : 'Eliminar';
      boton.dataset.modo = usado ? 'ocultar' : 'eliminar';
      modalEliminar.show();
    }
  });

  document.getElementById('btnConfirmarEliminar').addEventListener('click', async (e) => {
    modalEliminar.hide();
    if (e.currentTarget.dataset.modo === 'ocultar') {
      porEliminar.activo = false;
      await db.productos.guardar(porEliminar);
      avisar(`${porEliminar.nombre} quedó oculto`, 'bi-eye-slash');
    } else {
      await db.productos.eliminar(porEliminar.id);
      productos = productos.filter((p) => p !== porEliminar);
      avisar('Producto eliminado', 'bi-trash3');
    }
    pintar();
  });

  // ---------- Formulario ----------
  const vista = document.getElementById('vistaFoto');
  const fotoExistente = document.getElementById('fotoExistente');
  const fotosCatalogo = [...new Set(productos.map((p) => p.imagen).filter((x) => x && !x.startsWith('data:')))];
  fotoExistente.insertAdjacentHTML('beforeend', fotosCatalogo
    .map((src) => `<option value="${src}">${src.split('/').pop().replace('.webp', '').replaceAll('-', ' ')}</option>`).join(''));

  const pintarFoto = () => { vista.innerHTML = fotoProducto({ imagen: fotoNueva }, { alt: 'Vista previa de la foto' }); };

  fotoExistente.addEventListener('change', () => { fotoNueva = fotoExistente.value; pintarFoto(); });
  document.getElementById('fotoArchivo').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      fotoNueva = await prepararFoto(archivo);
      fotoExistente.value = '';
      pintarFoto();
    } catch {
      avisar('No se pudo leer esa imagen', 'bi-exclamation-triangle');
    }
    e.target.value = '';
  });

  // El contenido en kg solo se pide para sacos y bolsas
  function ajustarContenido() {
    const pide = ['saco', 'bolsa'].includes(form.unidad.value);
    form.contenidoKg.required = pide;
    form.contenidoKg.disabled = !pide;
    if (form.unidad.value === 'kg') form.contenidoKg.value = 1;
    if (form.unidad.value === 'unidad') form.contenidoKg.value = '';
  }
  form.unidad.addEventListener('change', ajustarContenido);

  function abrirFormulario(p = null) {
    editando = p;
    form.reset();
    form.classList.remove('was-validated');
    document.getElementById('productoTitulo').textContent = p ? 'Editar producto' : 'Nuevo producto';
    const datos = p ?? { categoriaId: categorias[0].id, unidad: 'kg', contenidoKg: 1, stock: 0, activo: true, imagen: '' };
    form.nombre.value = datos.nombre ?? '';
    form.categoriaId.value = datos.categoriaId;
    form.tipoAlimento.value = datos.tipoAlimento ?? '';
    form.descripcion.value = datos.descripcion ?? '';
    form.unidad.value = datos.unidad;
    form.contenidoKg.value = datos.contenidoKg ?? '';
    form.precio.value = datos.precio ?? '';
    form.stock.value = datos.stock;
    form.activo.checked = datos.activo;
    fotoNueva = datos.imagen;
    fotoExistente.value = fotosCatalogo.includes(fotoNueva) ? fotoNueva : '';
    ajustarContenido();
    pintarFoto();
    modal.show();
  }

  document.getElementById('btnNuevo').addEventListener('click', () => abrirFormulario());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }
    const datos = {
      nombre: form.nombre.value.trim(),
      categoriaId: Number(form.categoriaId.value),
      tipoAlimento: form.tipoAlimento.value || null,
      descripcion: form.descripcion.value.trim(),
      unidad: form.unidad.value,
      contenidoKg: form.contenidoKg.value ? Number(form.contenidoKg.value) : null,
      precio: Math.round(Number(form.precio.value) * 100) / 100,
      stock: Number(form.stock.value),
      activo: form.activo.checked,
      imagen: fotoNueva,
    };
    const p = editando ? Object.assign(editando, datos) : new Producto({ id: null, ...datos });
    await db.productos.guardar(p);
    p.categoria = categoriaDe(p.categoriaId);
    if (!editando) productos.push(p);
    modal.hide();
    avisar(editando ? 'Cambios guardados' : 'Producto registrado');
    pintar();
    document.querySelector(`tr[data-id="${p.id}"]`)?.classList.add('is-resaltada');
  });

  marcarFiltro();
  pintar();
}
