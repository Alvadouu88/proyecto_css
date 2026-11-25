import { Toast } from 'bootstrap';

// Muestra un aviso corto abajo a la derecha (por ejemplo, "Agregado al carrito").
export function avisar(mensaje, icono = 'bi-check-circle-fill') {
  let zona = document.getElementById('zona-avisos');
  if (!zona) {
    zona = document.createElement('div');
    zona.id = 'zona-avisos';
    zona.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    zona.setAttribute('aria-live', 'polite');
    document.body.append(zona);
  }
  const el = document.createElement('div');
  el.className = 'toast aviso align-items-center border-0';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body"><i class="bi ${icono} me-2" aria-hidden="true"></i>${mensaje}</div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
    </div>`;
  zona.append(el);
  el.addEventListener('hidden.bs.toast', () => el.remove());
  new Toast(el, { delay: 2500 }).show();
}
