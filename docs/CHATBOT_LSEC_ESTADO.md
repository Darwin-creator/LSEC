# Estado de implementación · Chatbot LSEC

## Integrado en esta versión
- «Chatbot LSEC» está en el menú lateral, justo antes de «El proyecto».
- Hay una tarjeta de acceso desde Inicio.
- Interfaz conversacional adaptable, preguntas sugeridas, contador, Enter para enviar y Shift+Enter para nueva línea.
- Cliente JavaScript y configuración pública con la URL del Worker.
- La clave de Gemini permanece en Cloudflare como secreto; no está en HTML ni JavaScript de la página.
- El Service Worker precarga el cliente/configuración del chatbot y usa `lsec-v24`.
- Código del Worker e instrucciones de despliegue incluidos en `cloudflare-worker/`.

## Pruebas registradas en la integración
- Se comprobó que el Worker respondía correctamente a una solicitud de prueba.
- Se corrigió el modelo Gemini en Cloudflare y se volvió a probar.
- Gemini respondió a una pregunta educativa sobre los cinco parámetros formativos de las lenguas de señas.
- La prueba se hizo en la conversación de integración; no se pudo repetir desde este entorno porque no tiene acceso a la red.

## Verificación antes de publicar esta copia
1. Confirma que `SITE_ORIGIN` en Cloudflare coincide exactamente con el dominio publicado, sin barra final.
2. Publica la carpeta del sitio.
3. Abre la sección Chatbot LSEC y envía una pregunta sugerida.
4. Si falla, revisa F12 → Console y el mensaje del chatbot. Un error 403 normalmente indica un origen no permitido; 429 indica límite temporal; 502 indica un problema del servicio/modelo.
5. Si los dispositivos ya visitaron el sitio, el cambio a `lsec-v24` fuerza la actualización del caché del Service Worker.

## Seguridad y uso responsable
- No coloques la clave API de Gemini en la web; debe ser un secreto del Worker.
- No escribas nombres completos, direcciones, contraseñas ni información privada.
- CORS restringe navegadores de otros orígenes, pero no evita por sí solo solicitudes automatizadas. Antes de una difusión amplia, conviene activar límites/protección antiabuso en Cloudflare.
- Verifica las respuestas de IA y consulta materiales validados por docentes o personas sordas para aprender señas concretas.

## Revisión y mejoras (1 dic 2026 · caché `lsec-v25`)
- Icono: el botón del menú y la tarjeta de Inicio no tenían definida su máscara de icono (por eso se veía un bloque raro). Ahora usan una cara de robot (`--ic-robot` en `css/iconos.css`) con los mismos efectos que los demás botones y modo oscuro.
- El encabezado del chat tiene un robot animado (parpadea, la antena late y "piensa" mientras responde; se desactiva con «reducir movimiento»).
- La conversación ya no se pierde al cambiar de sección, hay botón «Borrar conversación» y las respuestas de Gemini se muestran con listas, negritas y títulos (texto escapado, sin HTML inyectable).
- El estado de conexión ya no es un texto fijo: consulta `/health` del Worker y muestra Conectado / Sin clave / Sin conexión.
- Modo oscuro: el texto dorado del chat tenía poco contraste; corregido.
- Se limpió un comentario CSS con `\n` literales.

## Versión 3 (caché `lsec-v36`)
- Worker: mente amplia (responde cualquier tema seguro), anti-repetición con análisis del historial, conocimiento ampliado (ÁREAS 21-23), proyecto completo con reparto de créditos y lectura de `lsec-knowledge.json`.
- Cliente: límites ampliados (1.500 caracteres, 30 mensajes de memoria), enlaces Markdown clicables, enlaces internos `lsec://` que abren la sección, saludo y sugerencias nuevas.
- `build.js` ahora también genera `lsec-knowledge.json`.

## Worker V7 (5 dic 2026)
- Se conserva la versión 6 de los hechos verificados y se mejora la organización del contexto.
- El núcleo conversacional se aplica a todas las consultas; la biblioteca extensa de LSEC se agrega cuando el tema corresponde, y los hechos del proyecto solo se incluyen en preguntas sobre el proyecto o la plataforma.
- La recuperación de `lsec-knowledge.json` usa una puntuación tipo BM25, prioriza títulos y se apoya en sinónimos para encontrar materiales pertinentes.
- Se clasifica la intención de la pregunta (seguimiento, comparación, ejemplo, procedimiento, resumen, lista, definición o verificación).
- La búsqueda web se activa para datos actuales, fuentes y hechos específicos que requieren comprobación; no se ejecuta en todas las preguntas.
- El historial se limita por cantidad y tamaño total para conservar continuidad sin enviar conversaciones excesivamente grandes.
- La anti-repetición evita copiar respuestas, pero no obliga a inventar ni añadir datos irrelevantes.
- Modelo principal: `gemini-3.5-flash-lite`. Respaldo predeterminado: `gemini-3.8-flash`. Las variables `GEMINI_MODEL` y `GEMINI_FALLBACK_MODELS` pueden reemplazar esta configuración.
- Se conserva el cliente `chatbot.js`, su configuración y los estilos: esta actualización modifica el Worker y este documento, no la interfaz.
- La continuidad conversacional depende del historial que el navegador envía mientras la conversación está abierta. No se entrena un modelo con conversaciones personales. El registro opcional de preguntas y su retención se describen abajo; para añadir conocimiento permanente al sitio, se actualiza el contenido fuente y se regenera `lsec-knowledge.json`.
- Verificación realizada en este entorno: sintaxis JavaScript del Worker, cliente y `build.js`; pruebas simuladas de recuperación, respuesta general, consulta LSEC, búsqueda selectiva, respuesta verificada del proyecto y respaldo tras un HTTP 429. No se ejecutó una llamada real a Gemini ni se publicó en Cloudflare.

## Worker V10 y conocimiento actualizado (5 dic 2026)
- Se actualizó `cloudflare-worker/worker.js` con guía de tutoría, evaluación formativa y accesibilidad; también incorpora `/healthz` y retroalimentación anónima opcional en `/feedback`.
- Se renovó `lsec-knowledge.json` con 178 materiales basados en la plataforma, incluidos cuestionarios con respuestas y explicaciones.
- La interfaz ahora permite valorar cada respuesta; los bundles publicados se regeneraron y el Service Worker pasó a `lsec-v38`.
- El aprendizaje supervisado sigue siendo opcional: solo se activa si Cloudflare tiene configurado el binding `LSEC_MEMORY`. Revisa y valida las notas antes de guardarlas; no se guardan respuestas libres ni historiales de conversación.
- Las valoraciones requieren el binding opcional `FEEDBACK_KV`; almacena solo la valoración y una categoría, con caducidad. Sin el binding, el chatbot muestra que no pudo guardar la valoración.
- Para desplegar esta actualización, publica el Worker en Cloudflare y conserva `KNOWLEDGE_URL` apuntando al `lsec-knowledge.json` actualizado. No se hizo despliegue ni prueba en vivo.

## Correcciones posteriores del Worker V10 (5 dic 2026)
- Las respuestas sobre la autoría del proyecto distinguen las clases de la plataforma y atribuyen el trabajo a los estudiantes, sin adjudicarlo a docentes, autoridades o familias.
- Se añadieron respuestas verificadas sobre quién desarrolló la plataforma, qué es el asistente y los cursos/contenidos impartidos.
- El Worker distingue seguimientos reales de preguntas que cambian de tema; evita arrastrar contexto previo y evita que proyectos escolares no relacionados activen respuestas sobre el proyecto LSEC.
- Se reforzaron los controles de repetición y una revisión de calidad para respuestas demasiado breves cuando se pide una explicación; las solicitudes explícitas de brevedad se respetan.
- Las pruebas V10 cubren estas correcciones además de la integración existente. Para aplicarlas en producción, despliega `cloudflare-worker/worker.js` en Cloudflare; publicar el sitio por sí solo no actualiza el Worker.
