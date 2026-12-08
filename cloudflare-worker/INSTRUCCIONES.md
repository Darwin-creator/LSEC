# Conectar Chatbot LSEC con Gemini y Cloudflare Workers

## Qué incluye
- `worker.js`: servidor intermediario. La clave de Gemini se guarda como secreto en Cloudflare, nunca en la web.
- `../js/chatbot/chatbot.js`: interfaz del chat.
- `../js/chatbot/chatbot-config.js`: aquí se pega únicamente la URL pública del Worker.

## 1. Crear la clave de Gemini
1. Con ayuda de una persona adulta responsable, abre Google AI Studio e inicia sesión con una cuenta que pueda utilizar la API.
2. Crea una API key para Gemini.
3. Copia la clave temporalmente; no la envíes por el chat, no la compartas y no la pegues en `index.html`, `js/` ni en un repositorio público.
4. Revisa los límites y condiciones de uso que Google muestre para el modelo habilitado en esa cuenta. El plan gratuito tiene límites propios de Gemini; no equivale a 100.000 mensajes diarios.

## 2. Crear el Worker
1. Entra en el panel de Cloudflare y abre **Workers & Pages**. Crea un Worker nuevo.
2. Abre el editor de código del Worker y reemplaza el ejemplo por el contenido completo de `worker.js`.
3. En **Settings → Variables and Secrets**, añade: 
   - **Secret** `GEMINI_API_KEY`: pega la clave creada en Google AI Studio.
   - **Variable** `SITE_ORIGIN`: escribe el origen exacto de la web, sin barra final. Ejemplo: `https://tusitio.edu.ec`. Para una publicación en GitHub Pages, usa el origen `https://usuario.github.io` (no la ruta del proyecto).
   - **Variable** `KNOWLEDGE_URL` (recomendada): dirección completa del archivo `lsec-knowledge.json` publicado con tu web. Ejemplo: `https://tusitio.edu.ec/lsec-knowledge.json`. Si no la pones, el Worker usa `SITE_ORIGIN` + `/lsec-knowledge.json`, que solo funciona si la web está en la raíz del dominio (no en una subcarpeta como GitHub Pages `/LSEC/`).
   - Opcional: **Variable** `GEMINI_MODEL`: por defecto se usa `gemini-3.5-flash-lite`. Si Google no lo habilita en tu cuenta, revisa la lista de modelos disponibles y cambia esta variable por uno disponible en el nivel gratuito.
4. Guarda y pulsa **Deploy**.
5. Copia la dirección `https://...workers.dev` que Cloudflare muestra.

## 3. Conectar la web
1. Abre `js/chatbot/chatbot-config.js`.
2. Sustituye la cadena vacía por la URL del Worker, por ejemplo:
   `window.LSEC_CHATBOT_API_URL = "https://nombre-worker.tu-cuenta.workers.dev";`
3. Guarda y vuelve a publicar la web. No pongas la clave de Gemini en este archivo.
4. Abre `https://nombre-worker.tu-cuenta.workers.dev/health`. Debe mostrar `ok: true`, `configured: true` y `knowledgeItems` mayor que 0 (si es 0, revisa `KNOWLEDGE_URL` y que `lsec-knowledge.json` esté publicado).
5. Abre la web publicada, entra en **Chatbot LSEC** y prueba una pregunta.

## Funciones opcionales de V10
- **Aprendizaje supervisado:** crea un namespace KV en Cloudflare y enlázalo al Worker con el nombre `LSEC_MEMORY`. Si está habilitado, registra preguntas anonimizadas por hasta 120 días para que el equipo las revise en `/admin`. Configura `ADMIN_TOKEN` como secreto de al menos 12 caracteres para proteger el panel. Sin este binding, el chatbot sigue funcionando sin registrar preguntas.
- **Retroalimentación:** enlaza otro namespace KV con el nombre `FEEDBACK_KV` para habilitar `POST /feedback`. Solo se guardan la valoración y una categoría breve; los registros expiran a los 180 días. Sin el binding, este endpoint queda deshabilitado.
- **Estado operativo:** `GET /healthz` devuelve la versión del Worker sin exponer claves ni nombres de bindings.
- **Privacidad:** no solicites datos personales en el chat. La anonimización reduce datos identificables, pero no garantiza eliminarlos si una persona los escribe de otra forma.

## Límites, privacidad y publicación
- El plan gratuito de Cloudflare Workers indica un máximo de **100.000 solicitudes por día**, pero cada mensaje también consume una solicitud a Gemini. Los límites de Gemini son independientes y normalmente son el límite que se alcanza primero.
- El límite gratuito de Gemini depende del modelo, la cuenta y los límites vigentes en AI Studio. No prometemos 100.000 respuestas de Gemini al día.
- El nivel gratuito de Gemini puede usar el contenido enviado para mejorar productos de Google. El chat avisa que no se escriban datos personales o privados.
- El chat no guarda el historial en una base de datos; mantiene el contexto de la conversación solo en memoria mientras la página siga abierta.
- La comprobación de origen (CORS) ayuda a limitar el uso desde otras páginas, pero no impide por sí sola que alguien llame al endpoint con herramientas externas. Antes de difundirlo ampliamente, configura protección antiabuso adicional (por ejemplo, Cloudflare Turnstile o una regla de rate limiting) y revisa los límites del proveedor.
- No compartas la API key en capturas, repositorios, mensajes ni archivos públicos. Si se expone, revócala y crea otra.
- Si el Worker responde 403, revisa `SITE_ORIGIN`; si responde 429, revisa los límites de Gemini; si responde 502, comprueba el modelo habilitado y el estado de la API.

## Fuentes incorporadas en las instrucciones del asistente
- Banet y Matts (2024), estudio sobre enseñanza e historia de la LSEC: https://www.scielo.org.pe/scielo.php?pid=S2413-26592024000100025&script=sci_arttext
- Bossano y Vera (2021), historia gestual y comunidad sorda de Quito: https://www.cuadernosdeantropologia-puce.edu.ec/index.php/antropologia/article/view/242
- CONADIS, Diccionario de Lengua de Señas Ecuatoriano “Gabriel Román”: https://www.consejodiscapacidades.gob.ec/diccionario-de-lengua-de-senas-ecuatoriano-gabriel-roman/
- Federación Mundial de Personas Sordas, preguntas frecuentes: https://wfdeaf.org/contact/faqs/
- Naciones Unidas, Día Internacional de las Lenguas de Señas: https://www.un.org/en/observances/sign-languages-day
- PUCE, proyecto Historias de vida de la comunidad sorda del Ecuador: https://puceinvestiga.puce.edu.ec/es/projects/historias-de-vida-de-la-comunidad-sorda-del-ecuador/

## Versión 3 del chatbot (mente amplia)
- El Worker lee `lsec-knowledge.json` (contenido real de la página: módulos, historia, cultura, proyecto, videos) y se lo da a Gemini en cada pregunta.
- Ese archivo se genera con `node build.js` (o solo `node generar-conocimiento.cjs`). **Cada vez que cambies textos de la página, ejecuta `node build.js` y vuelve a publicar la carpeta.**
- Límites actuales: 2.000 caracteres por mensaje, 40 mensajes de memoria en el Worker (el cliente envía hasta 30), respuestas de hasta ~6.000 tokens. El límite real de uso es la cuota de Gemini.
- Para añadir datos propios (nombres, fechas, premios, datos de la feria) escribe en `TEACHER_NOTES` dentro de `worker.js`.
