// Añade .is-visible a los elementos .reveal cuando entran en pantalla.
// Se puede llamar otra vez después de pintar contenido que llega del JSON.
const observer = new IntersectionObserver((entradas) => {
  entradas.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('is-visible');
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

export function iniciarReveal(raiz = document) {
  raiz.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => observer.observe(el));
}
