LSEC SAN AGUSTÍN — VERSIÓN 10
================================

Esta entrega parte del Worker V9 integrado (5.804 líneas) y conserva el
aprendizaje supervisado LSEC_MEMORY, panel /admin, hechos verificados,
recuperación RAG, historial, control de repetición, búsqueda selectiva,
respaldo de Gemini y protecciones ya presentes. V10 añade la base RAG
construida desde los datos reales del sitio, tutoría/evaluación formativa
reforzada, pautas de evidencia y accesibilidad, estado /healthz y valoración
👍/👎 conectada desde la interfaz.

ARCHIVOS IMPORTANTES
- cloudflare-worker/worker.js: Worker completo.
- lsec-knowledge.json: RAG con módulos y actividades del sitio + fuentes
  institucionales. No es un diccionario exhaustivo ni valida señas concretas.
- js/chatbot.js: interfaz conectada a /feedback y límites compatibles.
- tests/: pruebas automatizadas locales.

CLOUDFLARE: VARIABLES Y BINDINGS
Obligatorio:
- GEMINI_API_KEY: Secret con la clave de Gemini.
- SITE_ORIGIN: origen exacto del sitio (sin rutas), por ejemplo
  https://usuario.github.io. Si el sitio está en subruta, configura además
  KNOWLEDGE_URL con la URL HTTPS completa del JSON publicado.

Opcionales que conservan funciones existentes:
- GEMINI_MODEL: modelo principal; si no existe se usa el valor del Worker.
- GEMINI_FALLBACK_MODELS: lista separada por comas.
- ENABLE_SEARCH: true/false. La búsqueda requiere que el modelo y el
  proyecto de Gemini tengan disponible Google Search grounding.
- LSEC_MEMORY: binding KV para registro de preguntas y notas aprobadas.
- ADMIN_TOKEN: Secret de al menos 12 caracteres para /admin.
- FEEDBACK_KV: binding KV para guardar valoraciones anónimas.

KV: crea namespaces separados para LSEC_MEMORY y FEEDBACK_KV y enlázalos
con esos nombres exactos. Si FEEDBACK_KV no está configurado, el chatbot
responde normalmente pero las valoraciones no se almacenan.

PUBLICACIÓN
1. Haz copia de seguridad del repositorio y del Worker actual.
2. Reemplaza los archivos del repositorio por los del ZIP, conservando
   la carpeta LSEC-main y su estructura.
3. Publica lsec-knowledge.json en la raíz pública de la web.
4. En Cloudflare pega cloudflare-worker/worker.js y configura variables
   y bindings antes de desplegar.
5. Abre GET /healthz: debe devolver {"ok":true,"version":"10"}.
6. Comprueba que la URL pública de lsec-knowledge.json devuelve JSON con
   schemaVersion=2 e items.
7. Prueba el chatbot, las valoraciones y /admin desde el origen autorizado.

SEGURIDAD Y PRIVACIDAD
- No publiques GEMINI_API_KEY ni ADMIN_TOKEN en GitHub.
- El endpoint de valoración guarda solo rating, categoría y fecha; no envía
  pregunta, respuesta ni IP desde el navegador.
- Configura reglas de Cloudflare Rate Limiting/WAF en el endpoint del Worker
  para proteger el consumo de Gemini. La protección por cuota de Cloudflare
  debe configurarse en el panel; este paquete no puede crearla por ti.
- El aprendizaje de preguntas sigue siendo supervisado: solo notas aprobadas
  por el equipo se incorporan como conocimiento.

ALCANCE DE LA EVALUACIÓN
Las pruebas locales verifican sintaxis, estructura JSON, integridad de
referencias, funciones críticas conservadas y conexión de la interfaz. No
son una certificación lingüística, una auditoría de seguridad externa ni
una prueba de llamadas reales a Gemini/Cloudflare. El contenido de LSEC
debe seguir revisándose con personas sordas, docentes e investigadores
competentes en Ecuador.

PRUEBAS LOCALES
- Requiere Node.js instalado. Desde la carpeta LSEC-main ejecuta:
  node --test tests/v10.test.cjs
- evaluation-cases.json es un banco de escenarios para evaluación; no se ejecuta automáticamente contra Gemini.

CORRECCIONES POSTERIORES AL WORKER
- Respuestas sobre quién hizo el proyecto/plataforma: completas, argumentadas y sin mencionar docentes.
- Nuevas fichas verificadas: «quién te creó / qué eres» y «docentes en el proyecto».
- Mejor reconocimiento de preguntas del proyecto («¿para quién fue diseñado?», «¿qué se enseñó en las clases?»).
- Control de calidad: si una respuesta es demasiado breve para una pregunta de explicación, se reescribe con más desarrollo.
- Instrucciones generales de precisión siempre activas (cualquier tema).
- Cambio de tema: solo los seguimientos reales («¿y por qué?», «dame otro ejemplo») se mezclan con la pregunta anterior; una pregunta nueva se responde como consulta independiente, sin historial arrastrado ni falsa «repetición».
- Detección de repetición más estricta y guardas para que «mi proyecto de ciencias» o «San Agustín de Hipona» no activen la ficha del proyecto.
- Respuestas algo más completas: respuesta directa + porqué/cómo + ejemplo + matiz, solo sobre lo preguntado (sin temas extra); si piden brevedad se respeta.
