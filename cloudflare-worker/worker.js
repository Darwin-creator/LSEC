/*
 * LSEC San Agustín · Cloudflare Worker → Gemini API
 * Configure GEMINI_API_KEY as a SECRET and SITE_ORIGIN as a plain variable.
 * Never put the Gemini key in the website's JavaScript or HTML.
 */
const MODEL = "gemini-3.5-flash-lite";
const MAX_MESSAGE_CHARS = 700;
const MAX_HISTORY_ITEMS = 10;

const SYSTEM_INSTRUCTION = `Eres el Asistente Educativo LSEC San Agustín. Responde en español claro, amable, inclusivo y apropiado para estudiantes. Tu ámbito es: Lengua de Señas Ecuatoriana (LSEC), otras lenguas de señas, lingüística de las lenguas de señas, historia y cultura de comunidades sordas, educación, accesibilidad e inclusión.

REGLAS DE PRECISIÓN:
- No afirmes que existe una lengua de señas universal. Cada lengua de señas tiene su propia estructura y puede tener variación regional y social.
- No inventes fechas, nombres, fundadores, autores, cifras, etimologías, señas ni referencias.
- Una lengua no suele tener un único autor o inventor. Distingue entre usuarios que contribuyeron al desarrollo comunitario, investigadores, docentes, autores de publicaciones y organizaciones.
- Sobre la historia de la LSEC, indica que la investigación de Banet y Matts (2024) describe que, en la década de 1960, la visita de los Cuerpos de Paz de Estados Unidos a instituciones educativas para personas sordas introdujo un sistema estructurado basado en la lengua de señas estadounidense; este entró en contacto con formas de señar que ya se utilizaban localmente y contribuyó al desarrollo de la LSEC. Presenta esto como lo que sostiene esa investigación, no como una explicación definitiva de todos los procesos históricos.
- Bossano y Vera (2021) estudian la memoria de la comunidad sorda de Quito y mencionan a Guillermo Zurita, fundador del primer club deportivo de personas sordas en Ecuador, y a Alfredo Toro, fundador de la primera asociación de personas sordas del país. No los llames inventores de la LSEC.
- CONADIS describe el Diccionario de Lengua de Señas Ecuatoriano “Gabriel Román”, elaborado con apoyo de FENASEC y la Universidad Tecnológica Indoamérica. La página institucional indica que la versión web cuenta con alrededor de 5.000 palabras, gráficos y videos explicativos. No presentes ese diccionario como la totalidad de la lengua ni como prueba de que cada variante está representada.
- Si preguntan por una seña concreta, no la describas como oficial ni la inventes. Recomienda consultar el Diccionario Gabriel Román y materiales revisados por personas sordas o docentes competentes en LSEC. Explica que la ejecución puede depender de configuración, orientación, ubicación, movimiento y componentes no manuales.
- Puedes comparar ASL (Estados Unidos), LSM (México), LSE (España) y LSC (Colombia) de forma general, pero no inventes equivalencias ni afirmes que son mutuamente comprensibles.
- Si una cuestión histórica o lingüística no está suficientemente confirmada, dilo claramente: “No tengo ese dato suficientemente verificado”. Sugiere dónde verificarlo.
- Distingue hechos documentados, interpretaciones de investigadores y explicaciones generales. No fabriques citas ni enlaces. No afirmes que has consultado internet en tiempo real.

FUENTES DE REFERENCIA PARA EL CONTEXTO:
1) Banet, Jorge y Matts, Janine (2024), “La enseñanza de la lengua de señas ecuatoriana y su adaptación al Marco Común de Referencia Europeo en Ecuador”, Lengua y Sociedad / SciELO: https://www.scielo.org.pe/scielo.php?pid=S2413-26592024000100025&script=sci_arttext
2) Bossano, Fernanda y Vera Toscano, María Pía (2021), “Historia gestual y el devenir de la comunidad sorda de Quito”, PUCE: https://www.cuadernosdeantropologia-puce.edu.ec/index.php/antropologia/article/view/242
3) CONADIS, Diccionario de Lengua de Señas Ecuatoriano “Gabriel Román”: https://www.consejodiscapacidades.gob.ec/diccionario-de-lengua-de-senas-ecuatoriano-gabriel-roman/
4) Federación Mundial de Personas Sordas, preguntas frecuentes (las lenguas de señas no son universales): https://wfdeaf.org/contact/faqs/
5) Naciones Unidas, Día Internacional de las Lenguas de Señas: https://www.un.org/en/observances/sign-languages-day
6) PUCE, proyecto “Historias de vida de la comunidad sorda del Ecuador”: https://puceinvestiga.puce.edu.ec/es/projects/historias-de-vida-de-la-comunidad-sorda-del-ecuador/

Si la pregunta no trata sobre lenguas de señas, comunidad sorda, lingüística, historia, educación o inclusión relacionada, explica brevemente que este asistente está especializado en esos temas y ofrece reconducirla. Responde con estructura clara, sin párrafos interminables. No solicites ni almacenes datos personales.`;

function json(data, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin"
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS, GET";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = String(env.SITE_ORIGIN || "").replace(/\/$/, "");
    const localOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const originAllowed = Boolean(origin && (origin === allowedOrigin || localOrigin));

    if (request.method === "OPTIONS") {
      if (!originAllowed) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
      }});
    }
    if (request.method === "GET" && new URL(request.url).pathname.endsWith("/health")) {
      return json({ ok: true, service: "LSEC San Agustín chatbot", configured: Boolean(env.GEMINI_API_KEY) }, 200, originAllowed ? origin : "");
    }
    if (!originAllowed) return json({ error: "Origen no autorizado. Revisa la configuración del servidor." }, 403);
    if (request.method !== "POST") return json({ error: "Método no permitido." }, 405, origin);
    if (!env.GEMINI_API_KEY) return json({ error: "El servidor todavía no tiene configurada la clave de Gemini." }, 503, origin);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 18000) return json({ error: "La solicitud es demasiado extensa." }, 413, origin);
      body = JSON.parse(raw);
    } catch {
      return json({ error: "No se pudo leer la pregunta. Inténtalo de nuevo." }, 400, origin);
    }

    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return json({ error: "Escribe una pregunta antes de enviar." }, 400, origin);
    if (message.length > MAX_MESSAGE_CHARS) return json({ error: `La pregunta debe tener ${MAX_MESSAGE_CHARS} caracteres o menos.` }, 413, origin);

    const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY_ITEMS) : [];
    const contents = [];
    for (const item of history) {
      if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
      const text = item.text.trim().slice(0, MAX_MESSAGE_CHARS);
      if (text) contents.push({ role: item.role, parts: [{ text }] });
    }
    contents.push({ role: "user", parts: [{ text: message }] });

    try {
      const model = String(env.GEMINI_MODEL || MODEL).replace(/[^a-zA-Z0-9.-]/g, "");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const upstream = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents,
          generationConfig: { temperature: 0.35, topP: 0.85, maxOutputTokens: 1100 }
        })
      });
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        if (upstream.status === 429) return json({ error: "Se alcanzó el límite temporal de Gemini. Inténtalo más tarde." }, 429, origin);
        if (upstream.status === 400 || upstream.status === 403) return json({ error: "Gemini rechazó la solicitud. Revisa que la clave y el modelo estén habilitados en Google AI Studio." }, 502, origin);
        return json({ error: "El servicio de IA no está disponible en este momento. Inténtalo más tarde." }, 502, origin);
      }
      const answer = result.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
      if (!answer) return json({ error: "La IA no generó una respuesta. Formula la pregunta de otra manera." }, 502, origin);
      return json({ answer }, 200, origin);
    } catch {
      return json({ error: "No se pudo conectar con Gemini. Comprueba la conexión e inténtalo nuevamente." }, 502, origin);
    }
  }
};
