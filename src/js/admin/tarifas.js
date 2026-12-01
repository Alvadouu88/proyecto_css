// Configuración de tarifas (HU14 · RF21): la administradora cambia los valores de config.json sin tocar el código.
import { iniciarAdmin } from './base.js';
import { Configuracion, Mascota, Membresia } from '../modelo/index.js';
import { configuracion, guardarConfiguracion } from '../datos/repositorio.js';
import { soles } from '../utils/formato.js';
import { avisar } from '../utils/toast.js';

const TAMANOS = { pequeno: 'Pequeño', mediano: 'Mediano', grande: 'Grande' };

if (iniciarAdmin()) await iniciar();

async function iniciar() {
  let original = await configuracion(); // última versión guardada: sirve para mostrar el "antes"
  const form = document.getElementById('formTarifas');
  const reglas = original.membresia;

  const campo = ({ id, etiqueta, valor, prefijo = '', sufijo = '', paso = '0.1', min = '0', ayuda = '' }) => `
    <div class="col-sm-4">
      <label for="${id}" class="form-label">${etiqueta}</label>
      <div class="input-group">
        ${prefijo ? `<span class="input-group-text">${prefijo}</span>` : ''}
        <input id="${id}" name="${id}" type="number" class="form-control" value="${valor}" min="${min}" step="${paso}" required inputmode="decimal">
        ${sufijo ? `<span class="input-group-text">${sufijo}</span>` : ''}
      </div>
      ${ayuda ? `<div class="form-text">${ayuda}</div>` : ''}
    </div>`;

  document.getElementById('camposTipos').innerHTML = Object.entries(reglas.tipos)
    .map(([k, t]) => campo({ id: `tipo-${k}`, etiqueta: t.nombre, valor: t.precioKg, prefijo: 'S/', sufijo: '/ kg', min: '0.1' })).join('');
  document.getElementById('camposTamanos').innerHTML = Object.entries(reglas.racionPorTamano)
    .map(([k, v]) => campo({ id: `tamano-${k}`, etiqueta: TAMANOS[k], valor: Math.round(v * 1000), sufijo: 'g/kg', paso: '1', min: '1' })).join('');
  document.getElementById('camposEtapas').innerHTML = Object.entries(reglas.etapas)
    .map(([k, e]) => campo({ id: `etapa-${k}`, etiqueta: e.nombre, valor: e.factor, prefijo: '×', paso: '0.05', min: '0.1' })).join('');

  form.deliveryGratisDesde.value = original.deliveryGratisDesde;
  form.costoDelivery.value = original.costoDelivery;
  form.costoPorEntrega.value = original.costoPorEntrega;

  // Configuracion nueva con lo que hay en el formulario
  function leerFormulario() {
    const n = (nombre) => Number(form.elements[nombre].value);
    const c = new Configuracion(JSON.parse(JSON.stringify(original)));
    c.deliveryGratisDesde = n('deliveryGratisDesde');
    c.costoDelivery = n('costoDelivery');
    c.costoPorEntrega = n('costoPorEntrega');
    Object.keys(c.membresia.tipos).forEach((k) => { c.membresia.tipos[k].precioKg = n(`tipo-${k}`); });
    Object.keys(c.membresia.racionPorTamano).forEach((k) => { c.membresia.racionPorTamano[k] = n(`tamano-${k}`) / 1000; });
    Object.keys(c.membresia.etapas).forEach((k) => { c.membresia.etapas[k].factor = n(`etapa-${k}`); });
    return c;
  }

  // Ejemplo de la portada: perro adulto mediano de 12 kg
  const ejemplo = new Mascota({ nombre: 'Ejemplo', especie: 'perro', tamano: 'mediano', edadMeses: 36, pesoKg: 12 });
  const cambio = (antes, ahora, fmt) => (antes === ahora ? '' : `<small class="tarifas__antes">antes ${fmt(antes)}</small>`);

  function vistaPrevia() {
    if (!form.checkValidity()) return;
    const c = leerFormulario();
    const filas = Object.entries(c.membresia.tipos).map(([k, t]) => {
      const nuevo = Membresia.detallePrecio(c, ejemplo, { tipoAlimento: k });
      const antes = Membresia.detallePrecio(original, ejemplo, { tipoAlimento: k });
      return `<tr><th scope="row">${t.nombre}</th><td class="text-end"><strong>${soles(nuevo.total)}</strong>${cambio(antes.total, nuevo.total, soles)}</td></tr>`;
    }).join('');
    const det = Membresia.detallePrecio(c, ejemplo, { tipoAlimento: 'regular' });
    document.getElementById('vistaPrevia').innerHTML = `
      <p class="tarifas__regla"><i class="bi bi-cart3" aria-hidden="true"></i>
        Compras desde <strong>${soles(c.deliveryGratisDesde)}</strong>: delivery gratis. Si no, <strong>${soles(c.costoDelivery)}</strong>.</p>
      <p class="tarifas__ejemplo">Perro adulto mediano de 12 kg · ${det.gramos} g al día (${det.kgMes} kg al mes)</p>
      <table class="tarifas__tabla">
        <caption class="visually-hidden">Precio mensual de la membresía del ejemplo según el tipo de alimento</caption>
        <tbody>${filas}</tbody>
      </table>
      <p class="tarifas__nota">Incluye ${soles(c.costoPorEntrega * c.entregasPorMes)} por las ${c.entregasPorMes} entregas. Premios gratis.</p>`;
  }

  form.addEventListener('input', vistaPrevia);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }
    const c = leerFormulario();
    c.ejemploMembresia = { ...c.ejemploMembresia, precio: Membresia.detallePrecio(c, ejemplo, { tipoAlimento: 'regular' }).total };
    await guardarConfiguracion(c);
    original = c;
    avisar('Tarifas guardadas');
    vistaPrevia();
  });

  document.getElementById('btnRestaurar').addEventListener('click', () => {
    localStorage.removeItem('dp:db:config');
    avisar('Se restauraron los valores de config.json', 'bi-arrow-counterclockwise');
    setTimeout(() => location.reload(), 900);
  });

  vistaPrevia();
}
