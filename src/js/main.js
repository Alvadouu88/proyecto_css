// Se importa en todas las páginas: estilos, Bootstrap JS, cabecera, pie y animaciones.
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import '../scss/main.scss';
import 'bootstrap';
import { renderCabecera } from './components/cabecera.js';
import { renderPie } from './components/pie.js';
import { iniciarReveal } from './utils/reveal.js';

renderCabecera();
renderPie();
iniciarReveal();
