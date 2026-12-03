# Rediseño LSEC San Agustín · registro de avance

## Terminado
- [x] Dirección visual: barra lateral verde profundo con franja tricolor, motivo de arco (ventana de vitral), Alegreya + Atkinson Hyperlegible.
- [x] `css/styles.css` reescrito por módulos (fichas de color → base → estructura → componentes → secciones → movimiento).
- [x] `css/iconos.css`, `css/visores.css`, `css/movil.css`.
- [x] Modo claro y oscuro (fichas de color en `:root` y `html[data-theme=dark]`).
- [x] Acento por sección (`html:has(.nav-link.active[data-page=…])`).
- [x] Animaciones conservadas: elevar al pasar, hundir al presionar, entrada de página, fundido de tema, frases, modal.
- [x] Imágenes de San Agustín integradas: medallón (barra lateral), vitral y cuadro (frases), retrato (El proyecto).
- [x] `sw.js`: versión `lsec-v6` y archivos nuevos en la lista; JS de la plataforma sin cambios.
- [x] Pruebas con navegador en escritorio, tablet y teléfono (claro/oscuro).

## Pendiente / ideas
- Cuando tengas los PNG con fondo transparente del colegio, colócalos en `assets/images/` y úsalos como `background-image` de `.hero-art::before` o `.sa-quotes-inner::before`.
- Las tipografías vienen de Google Fonts; sin internet se usa la serifa del sistema.

## Tercera mejora (galería agustiniana)
- [x] «Palabras de San Agustín»: el marco en arco ahora es una galería de 5 figuras (`.sa-gallery`, creada en `js/nucleo/identidad.js`), con fundido suave, puntos, flechas del teclado y deslizamiento táctil; las frases siguen separadas.
- [x] Zonas táctiles ampliadas en los puntos del carrusel; `sw.js` en `lsec-v9` con las imágenes nuevas.
- [ ] Completar autor/licencia en `assets/images/san-agustin/CREDITOS.md`.
