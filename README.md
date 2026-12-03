
SUPER IMPORTANTE ANTES DE HACER CUALQUIER CAMBIO
-------------------------------------------------------------------------------------
1. La página publicada usa los archivos COMPRIMIDOS `css/lsec.min.css`, `js/lsec.min.js` y `js/tema.min.js`.
   Si cambias un archivo de `css/` o `js/`, tienes que volver a generarlos (ver «Cómo generar la versión para publicar», más abajo). Si no, tu cambio NO se verá.
2. Si cambias el código, sube el número VERSION en las primeras líneas de `sw.js` (el comando de generar lo hace solo).
3. Si cambias o reemplazas una IMAGEN, sube también `IMG_VERSION` en `sw.js` (por ejemplo de "i1" a "i2"). Si no, los teléfonos que ya visitaron la página pueden seguir viendo la imagen vieja.
-------------------------------------------------------------------------------------

# LSEC San Agustín

Plataforma educativa de la Unidad Educativa San Agustín para acercarse a la Lengua de Señas Ecuatoriana (LSEC). Está hecha con HTML, CSS y JavaScript puro: no requiere React, npm, cuentas ni base de datos. Node.js solo se usa (una vez, al terminar de editar) para generar los archivos comprimidos que se publican.

## Abrir la web
1. Extrae la carpeta del proyecto.
2. Ábrela en Visual Studio Code.
3. Abre `index.html` en el navegador o usa Live Server.
4. Para reproducir los videos y cargar las tipografías necesitas conexión a internet.

## Estructura del proyecto

```
LSEC-main/
├─ index.html               Estructura de la página (única página; el contenido se dibuja con JavaScript)
├─ sw.js                    Modo sin conexión (service worker). Debe quedar en la raíz
├─ build.js                 Script que genera la versión comprimida para publicar (ver más abajo)
├─ manifest.webmanifest     Datos para «Instalar / Añadir a la pantalla de inicio»
├─ README.md                Esta guía
│
├─ css/                     Estilos
│  ├─ styles.css            Generales: colores, tipografía, estructura, componentes y secciones
│  ├─ iconos.css            Íconos (máscaras SVG) de menú, tarjetas y temas
│  ├─ visores.css           Glosario con zoom/pantalla completa y visor ampliado del abecedario
│  ├─ movil.css             Teléfono y tablet (se carga al final)
│  └─ lsec.min.css          GENERADO: los 4 de arriba unidos y comprimidos. Es el que usa la página
│
├─ js/                      Código, agrupado por función
│  ├─ nucleo/               tema.js (modo claro/oscuro) · app.js (navegación y páginas) · identidad.js (frases y lema)
│  ├─ datos/                datos.js (TODO el contenido) · preguntas-actividades.js (banco de preguntas)
│  ├─ chatbot/              chatbot.js (interfaz) · chatbot-config.js (URL pública del Worker)
│  ├─ visores/              visor-letras.js (abecedario ampliado) · visor-glosario.js (lector del glosario)
│  ├─ lsec.min.js           GENERADO: todos los scripts unidos y comprimidos (menos tema.js). Es el que usa la página
│  └─ tema.min.js           GENERADO: tema.js comprimido (se carga aparte para evitar un destello al abrir en modo oscuro)
│
├─ assets/                  Imágenes y recursos
│  ├─ images/
│  │  ├─ logos/             Escudo del colegio e íconos de la app
│  │  ├─ ilustraciones/     Ilustraciones sueltas
│  │  ├─ san-agustin/       Retratos, vitrales y pinturas de San Agustín (con CREDITOS.md). La portada de Inicio tiene 5 tamaños (portada-vitral-800/1400/1940 en AVIF y WebP)
│  │  └─ alfabeto/          Una imagen por letra en .webp (los .png son los originales; mini/ tiene las versiones livianas)
│  ├─ fondos/
│  │  ├─ arcos/             Trama de arcos (Inicio)
│  │  ├─ tramas/            Una trama de fondo por sección (incluye la de robots del Chatbot)
│  │  ├─ ilustraciones/     Ilustración SVG de cada sección
│  │  └─ adornos/           Rayos, adorno de sección y trama del menú
│  └─ documentos/paginas/   Las páginas del glosario como imágenes (pNN grande, m/pNN para teléfono, tNN miniatura)
│
├─ cloudflare-worker/       Servidor del chatbot (worker.js) e INSTRUCCIONES.md
└─ docs/                    Notas internas del proyecto (estado del chatbot, progreso del rediseño)
```

Para editar, los scripts fuente deben unirse en este orden (así lo hace `build.js`): `datos/datos.js` → `datos/preguntas-actividades.js` → `chatbot/chatbot-config.js` → `chatbot/chatbot.js` → `nucleo/app.js` → `visores/visor-letras.js` → `visores/visor-glosario.js` → `nucleo/identidad.js`. `nucleo/tema.js` va aparte (`tema.min.js`), primero y sin `defer`.

## Cómo editar el contenido
- **Textos, videos, módulos de «Aprende LSEC» y preguntas:** edita solo `js/datos/datos.js`.
- **Secciones del glosario:** lista `SECTIONS` al inicio de `js/visores/visor-glosario.js`.
- **Colores y estilos:** `css/styles.css` (las fichas de color están en la sección 0, arriba del archivo). Orden en que se unen: `styles.css` → `iconos.css` → `visores.css` → `movil.css`. Después de editar, genera de nuevo la versión para publicar.
- **Imágenes de San Agustín:** `assets/images/san-agustin/` (`retrato.webp`, `vitral.webp`, `escritorio.webp`, `medallon.webp`, `portada-vitral*.avif/.webp` = pintura de la portada, fundida con el fondo mediante máscaras CSS; si la cambias, hay que generar de nuevo sus 5 tamaños). Para cambiar una, reemplaza el archivo conservando el nombre; las ventanas en arco recortan la imagen sin deformarla.
- **Imagen de una letra:** la página usa los `.webp` (`a.webp`, `ch.webp`, `ñ.webp`…) y, en `mini/`, sus miniaturas. Para cambiar una, conviértela a WebP **sin pérdida** (por ejemplo en squoosh.app) y reemplaza el archivo conservando el nombre exacto, tanto en `alfabeto/` como (reducida a ~200 px de ancho) en `alfabeto/mini/`. Luego sube `IMG_VERSION` en `sw.js`. Si existe `assets/images/alfabeto/hd/<letra>.png`, el visor la usa automáticamente. Los `.png` antiguos se conservan como originales pero la página ya no los pide.
- **Escudo:** `assets/images/logos/logo-san-agustin.png` es el original en alta resolución (980 × 1090, fondo transparente). La página usa `logo-san-agustin-144.webp` (≈ 5 KB, para el menú y las frases) y `logo-san-agustin-256.png` (ícono de pestaña). Si cambias el escudo, genera de nuevo esas dos copias.

## Funciones
- Navegación entre secciones desde el menú lateral y las tarjetas de inicio.
- Abecedario con 30 fichas (incluye CH, LL y RR), selección, vista ampliada y botones anterior/siguiente.
- Videoteca con miniaturas, reproductores bajo demanda, buscador por tema y enlace alternativo a YouTube.
- 30 módulos en «Aprende LSEC» que se abren en ventanas de lectura, con «Para conversar en clase» (3 preguntas propias por lectura, en `theoryPrompts` de `js/datos/datos.js`) y actividad breve.
- Actividades: tres juegos con ícono propio (Verdadero o falso, Opción múltiple y Adivina la seña). Cada partida sortea 10 al azar de un banco de 100 en Verdadero o falso y en Opción múltiple (en Adivina la seña, 10 de las 30 letras; las preguntas adicionales están en `js/datos/preguntas-actividades.js`), mezcla las respuestas y evita repetir las de la partida anterior. Para cambiar el tamaño de la partida, edita `ACTIVITY_ROUND_SIZE` en `js/nucleo/app.js`.
- Cultura e inclusión (seis temas) y «El proyecto» (propósito, objetivos, dedicatoria y agradecimientos).
- Glosario LSEC: las 50 páginas del PDF por secciones, con zoom y pantalla completa.
- Buscador general, modo oscuro, modo clase, menú adaptable a celular e impresión.

## Cómo generar la versión para publicar
Tus archivos de `css/` y `js/` son el **código fuente** (los que tú editas). La página publicada usa una copia unida y comprimida de ellos, que se genera con un solo comando.

1. Instala Node.js una sola vez (https://nodejs.org, versión «LTS»). Hace falta internet la primera vez.
2. Abre una terminal dentro de la carpeta del proyecto (en Visual Studio Code: menú Terminal → Nueva terminal).
3. Escribe: `node build.js` y pulsa Enter.
4. Verás la lista de archivos generados (`css/lsec.min.css`, `js/lsec.min.js`, `js/tema.min.js`) y el nuevo número de VERSION de `sw.js`. Sube la carpeta completa a tu hosting.

Notas:
- No modifica tus archivos fuente. Puedes ejecutarlo todas las veces que quieras.
- Si no quieres que suba el número de VERSION: `node build.js --sin-version`.
- Si cambias una imagen, sube a mano `IMG_VERSION` en `sw.js`.
- Si no puedes usar Node.js, pídele a alguien que lo ejecute, o vuelve a pedírmelo con tus cambios.

## Rendimiento
- Carga inicial: 4 hojas de estilo + 8 scripts se reemplazaron por 1 CSS + 2 JS comprimidos (el JS pequeño de `tema.min.js` se carga aparte para evitar un destello). La portada de Inicio se pide desde el principio (`preload`) y se entrega en AVIF/WebP del tamaño que necesita cada pantalla.
- La portada pasó de 392 KB a ~35–90 KB en teléfono (hasta ~160 KB en pantallas grandes). Las letras del abecedario siguen idénticas (WebP sin pérdida, −38 %) y sus miniaturas pesan ~70 KB en total en lugar de ~260 KB. Las páginas del glosario para teléfono (`m/`) pesan ~40 % menos.
- Precarga inteligente: solo cuando el navegador está libre (`requestIdleCallback`) y de 3 en 3, primero las miniaturas del abecedario, luego las láminas, y las primeras miniaturas y la primera página del glosario. No se precarga nada si la persona activó «ahorro de datos» o tiene conexión muy lenta.
- El modo sin conexión (`sw.js`) ahora guarda solo lo esencial al instalarse (8 archivos, ~340 KB, antes ~170 archivos y ~3 MB). El resto se guarda la primera vez que se usa. Subir `VERSION` ya no vuelve a descargar las imágenes: solo subir `IMG_VERSION` lo hace.
- Teléfono y tablet (no cambia nada en computador): la entrada de cada sección es un fundido corto en lugar de animar cada tarjeta, sombras grandes más cortas, sin desenfoque de fondo en el lector del glosario, sin parpadeo decorativo del robot en reposo, toque inmediato (`touch-action: manipulation`) y botones de mínimo 44 px.
- Los estilos propios de cada sección se activan con `html[data-seccion=…]` en lugar de `:has()` (mismo aspecto, menos trabajo del navegador al cambiar de sección).
- El marcador de carga ocupa toda la altura para que el pie de página no «salte» al dibujar la página.
- Se mantiene lo anterior: sin mensaje de «Cargando» visible (aparece solo si tarda más de ~1,2 s), altura dinámica del navegador móvil (`dvh`), zonas seguras (notch) y tipografías de Google sin bloquear (`font-display: swap`).
- En el glosario, las páginas vecinas se precargan después de que la actual termine de cargar.
- Archivos que ya no usa la página (se dejaron por si los quieres): `assets/images/san-agustin/pintura-hero-vitral.webp` y `pintura-hero.webp`, `alfabeto/*.png`. Puedes borrarlos cuando quieras sin que la página cambie.

## Precisión de LSEC
Los recortes representan la lámina aportada por el equipo; no se presentan como validación oficial. Las palabras del diccionario son etiquetas de vocabulario en español y no incluyen señas inventadas. Para confirmar formas, movimientos, variantes y equivalencias, consulta el Diccionario de Lengua de Señas Ecuatoriano «Gabriel Román» y valida el material con docentes de LSEC o personas sordas de Ecuador.

No reemplaces las ilustraciones de categoría por fotos descargadas sin comprobar su procedencia. Para añadir una imagen real de una seña, usa material autorizado y validado por docentes de LSEC o personas sordas ecuatorianas.

## Fuentes externas
- CONADIS, Diccionario de Lengua de Señas Ecuatoriano «Gabriel Román»: https://www.consejodiscapacidades.gob.ec/diccionario-de-lengua-de-senas-ecuatoriano-gabriel-roman/
- WikiInclusion, Videos Lengua de Señas Ecuatoriana: https://www.wikinclusion.org/index.php/VIDEOS_LENGUA_DE_SE%C3%91AS_ECUATORIANA
- FENASEC: https://fenasec-ecu.wixsite.com/fenasec/bienvenido-a-web
- FENASEC, Nuestra Historia: https://fenasec-ecu.wixsite.com/fenasec/historia
- MILSEC: https://milsecoficial.org/produccion/
- Cultura Sorda, Ecuador – Atlas Sordo: https://www.cultura-sorda.org/ecuador-atlas-sordo/
- Banet y Matts (2024), «La enseñanza de la lengua de señas ecuatoriana y su adaptación al Marco Común de Referencia Europeo en Ecuador», SciELO: https://www.scielo.org.pe/scielo.php?pid=S2413-26592024000100025&script=sci_arttext
- Unidad Educativa San Agustín: https://www.sanagustin.edu.ec/

## Si aparece la interfaz sin contenido
El contenido se genera con JavaScript. Si ves el menú pero el centro vacío:
1. Abre el `index.html` de la carpeta recién extraída, no un acceso directo antiguo.
2. Comprueba que `index.html`, `css/`, `js/` y `assets/` estén en la misma carpeta.
3. Recarga con `Ctrl + F5`.
4. Si un script falla, la página muestra un panel de diagnóstico; también puedes abrir F12 → Console.
- Abecedario y visor ampliado: las 30 imágenes se precargan en memoria, así que con clics rápidos en «Siguiente/Anterior» la letra cambia al instante.
- Glosario: la página actual y las cercanas quedan guardadas en memoria y la tira de miniaturas ya no se reconstruye en cada paso.
- Teléfono y tablet: el modo oscuro cambia al instante (sin animar todos los elementos), el salto arriba al cambiar de sección es inmediato y los botones responden sin espera de doble toque. En computadora se conserva el fundido del modo oscuro.
- Glosario en teléfono y tablet: se muestra la versión liviana de cada página (carpeta `m/`) y, al acercar con zoom, se carga automáticamente la grande. En computadora siempre se usa la grande.
- Modo sin conexión (`sw.js`): tras la primera visita, la plataforma abre al instante y funciona sin internet (las páginas del glosario se guardan al verlas; los videos de YouTube sí necesitan conexión). Solo se activa con https o localhost. **Si cambias cualquier archivo, sube el número de `VERSION` en `sw.js`** (por ejemplo `lsec-v3`) para que los teléfonos descarguen la versión nueva.
- Botón de modo oscuro en teléfono: ya no se queda «presionado» después de tocarlo (los efectos de hover de ese botón ahora solo se aplican con mouse) y, en vertical, es un botón redondo de 44 × 44 px.
- Efectos hover (`:hover`) en TODOS los botones, tarjetas y enlaces: ahora solo se aplican con mouse (`@media (hover: hover)`). En el teléfono ya no se quedan «pegados» después de tocar. En computadora se ven exactamente igual.

----------------------------------------------------------------------





## Chatbot LSEC (integración añadida)
La sección Chatbot LSEC se integró en la versión actual sin reemplazar el diseño ni los módulos más recientes.
- Entrada en el menú lateral, justo debajo de «Actividades», y tarjeta de acceso desde Inicio.
- Interfaz en `js/chatbot/chatbot.js`; la URL pública del Worker se configura en `js/chatbot/chatbot-config.js`.
- La clave de Gemini debe permanecer como secreto `GEMINI_API_KEY` en Cloudflare.
- Código del servidor e instrucciones: `cloudflare-worker/`.
- Tras integrar el chatbot, `sw.js` utiliza la versión `lsec-v23`.

La conexión con el Worker y las respuestas de Gemini fueron comprobadas en la prueba realizada durante la integración. Esta copia contiene la URL del Worker en `js/chatbot/chatbot-config.js`. Antes de publicar esta versión, confirma que el Worker desplegado tenga `SITE_ORIGIN` configurado con el dominio exacto de la web. Consulta `CHATBOT_LSEC_ESTADO.md` y `cloudflare-worker/INSTRUCCIONES.md`.
