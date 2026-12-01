// Gráficos del panel hechos con HTML y CSS (sin librerías): la altura de cada barra sale de la variable --v.
// Cada barra se puede enfocar con el teclado y muestra un tooltip; cada gráfico trae su vista de tabla.

// Máximo "redondo" del eje: 1, 2, 2.5 o 5 × 10^n
function maximoEje(valor) {
  if (valor <= 0) return 1;
  const base = 10 ** Math.floor(Math.log10(valor));
  return [1, 2, 2.5, 5, 10].map((m) => m * base).find((m) => m >= valor);
}

// Columnas verticales de una sola serie (ingresos por día o semana)
export function graficoBarras(grupos, { formato = String, nombre = 'Valor' } = {}) {
  const max = maximoEje(Math.max(...grupos.map((g) => g.valor)));
  const pico = grupos.reduce((a, g, i) => (g.valor > grupos[a].valor ? i : a), 0);
  const cada = Math.ceil(grupos.length / 10); // etiquetas del eje X sin chocar
  const total = grupos.reduce((s, g) => s + g.valor, 0);

  return `
    <figure class="grafico" style="--n:${grupos.length}">
      <div class="grafico__area">
        <div class="grafico__guias" aria-hidden="true">
          ${[1, 0.5, 0].map((t) => `<span style="--t:${t}">${formato(max * t).replace('.00', '')}</span>`).join('')}
        </div>
        <ol class="grafico__barras" aria-label="${nombre}, total ${formato(total)}">
          ${grupos.map((g, i) => `
            <li class="grafico__col${i === pico && g.valor ? ' is-pico' : ''}" tabindex="0" style="--v:${g.valor / max}; --i:${i}"
                aria-label="${g.detalle}: ${formato(g.valor)}">
              ${i === pico && g.valor ? `<span class="grafico__valor" aria-hidden="true">${formato(g.valor)}</span>` : ''}
              <span class="grafico__barra" aria-hidden="true"></span>
              <span class="grafico__tip" aria-hidden="true">${g.detalle}<strong>${formato(g.valor)}</strong></span>
            </li>`).join('')}
        </ol>
      </div>
      <div class="grafico__eje-x" aria-hidden="true">
        ${grupos.map((g, i) => `<span>${i % cada === 0 ? g.etiqueta : ''}</span>`).join('')}
      </div>
      <figcaption class="visually-hidden">${nombre}</figcaption>
      ${tabla(grupos.map((g) => [g.detalle, formato(g.valor)]), ['Periodo', nombre])}
    </figure>`;
}

// Barras horizontales con etiqueta y valor escritos (ranking de productos)
export function barrasHorizontales(filas, { nombre = 'Valor' } = {}) {
  const max = Math.max(...filas.map((f) => f.valor), 1);
  return `
    <ol class="ranking" aria-label="${nombre}">
      ${filas.map((f, i) => `
        <li class="ranking__fila" style="--v:${f.valor / max}; --i:${i}">
          <span class="ranking__foto" aria-hidden="true">${f.imagen ? `<img src="${f.imagen}" alt="" loading="lazy">` : ''}</span>
          <span class="ranking__nombre">${f.etiqueta}</span>
          <span class="ranking__pista" aria-hidden="true"><span class="ranking__barra"></span></span>
          <span class="ranking__valor"><strong>${f.texto}</strong><small>${f.detalle}</small></span>
        </li>`).join('')}
    </ol>`;
}

function tabla(filas, encabezados) {
  return `
    <details class="grafico__tabla">
      <summary>Ver como tabla</summary>
      <table>
        <thead><tr>${encabezados.map((e, i) => `<th scope="col"${i ? ' class="text-end"' : ''}>${e}</th>`).join('')}</tr></thead>
        <tbody>${filas.map((f) => `<tr>${f.map((c, i) => (i ? `<td class="text-end">${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody>
      </table>
    </details>`;
}
