# Estado de implementación · Chatbot LSEC

## Integrado en la versión principal
- Se conservó como base la versión más reciente del sitio (`LSEC-San-Agustin-Sin-Buscador.zip`).
- Se añadió «Chatbot LSEC» al menú lateral, inmediatamente antes de «El proyecto».
- Se añadió una tarjeta de acceso al chatbot en la portada.
- Se integró la interfaz conversacional responsive, con preguntas sugeridas, contador, Enter para enviar y Shift+Enter para salto de línea.
- Se integró el cliente JavaScript y el archivo de configuración pública (solo contiene la URL del Worker).
- Se incorporaron los estilos del chatbot sobre la hoja de estilos actual, sin sustituir los rediseños más recientes.
- Se actualizó el Service Worker a `lsec-v23` y se añadieron los dos scripts del chatbot a la precarga.
- Se incluyó el código del Worker de Cloudflare y las instrucciones de configuración.
- El Worker envía la clave a Gemini mediante el encabezado `x-goog-api-key`; la clave permanece como secreto en Cloudflare.

## Pendiente para activar respuestas reales
1. Una persona adulta autorizada o la institución debe crear y administrar la clave de Gemini.
2. Desplegar `cloudflare-worker/worker.js` en el Worker `lsec-chatbot-api` ya creado.
3. En Cloudflare, guardar `GEMINI_API_KEY` como secreto y configurar `SITE_ORIGIN` con el origen exacto del sitio publicado.
4. Copiar la URL HTTPS del Worker a `js/chatbot-config.js`.
5. Publicar la versión actualizada del sitio y probar `/health` y una pregunta real.

## Importante
- La URL del Worker es pública; la clave de Gemini no debe aparecer en archivos de la web.
- CORS restringe navegadores de otros orígenes, pero no bloquea por sí solo llamadas directas automatizadas. Antes de una difusión amplia, conviene configurar protección antiabuso/rate limiting en Cloudflare.
- No escribir datos personales ni privados en el chatbot.
- Las respuestas generadas por IA deben verificarse. No se debe usar el chatbot para certificar la ejecución de señas concretas.
- No se ha desplegado el Worker ni se ha probado una llamada real a Gemini desde este entorno. La interfaz queda integrada, pero la IA no responderá hasta completar la configuración anterior.

## Modelo
El Worker usa `gemini-3.5-flash-lite` como modelo predeterminado. Si no está habilitado para la cuenta que administra la API, se debe seleccionar un modelo disponible en Google AI Studio y configurar `GEMINI_MODEL` en Cloudflare.
