/* ==========================================================================
   CHATBOT LSEC · interfaz del asistente educativo
   La clave de Gemini permanece exclusivamente en el Worker de Cloudflare.
   ========================================================================== */
(function () {
  "use strict";

  const MAX_INPUT = 1500;
  const MAX_HISTORY = 30;
  const MAX_TRANSCRIPT = 120;
  const REQUEST_TIMEOUT = 70000;
  const HEALTH_TIMEOUT = 8000;
  const HEALTH_TTL = 60000;

  let history = [];      // contexto que se envía a Gemini
  let transcript = [];   // mensajes visibles (se conservan al cambiar de sección)
  let sending = false;
  let status = "checking";
  let lastCheck = 0;

  const STATUS_TEXT = {
    checking: "Comprobando conexión…",
    ok: "Conectado · Gemini",
    nokey: "Servidor sin clave de Gemini",
    down: "Sin conexión con el servidor",
    off: "Conexión pendiente de configurar"
  };

  const ROBOT = '<svg class="robot-face" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path d="M24 14V9.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    '<circle class="rb-tip" cx="24" cy="7" r="2.8" fill="currentColor"/>' +
    '<rect x="9" y="14" width="30" height="25" rx="9.5" fill="none" stroke="currentColor" stroke-width="2.8"/>' +
    '<path d="M5 23.5v8M43 23.5v8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>' +
    '<ellipse class="rb-eye" cx="18" cy="25.5" rx="2.7" ry="3.1" fill="currentColor"/>' +
    '<ellipse class="rb-eye" cx="30" cy="25.5" rx="2.7" ry="3.1" fill="currentColor"/>' +
    '<path d="M18.2 32c3.5 2.5 7.9 2.5 11.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    "</svg>";

  const GREETING = '<p>¡Hola! Soy el asistente educativo de LSEC San Agustín. Puedo conversar sobre la LSEC, las lenguas de señas del mundo, la historia y la cultura sorda, la inclusión y este proyecto, y también ayudarte con otras preguntas y tareas.</p>' +
    '<p class="chatbot-hint">Puedo explicar y orientar, pero no sustituyo a docentes ni a instructores sordos. Para aprender una seña concreta, consulta materiales validados por la comunidad sorda.</p>';

  /* ---------- Utilidades ---------- */
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  const INTERNAL_PAGES = { alfabeto: 1, videoteca: 1, teoria: 1, glosario: 1, actividades: 1, cultura: 1, proyecto: 1, inicio: 1 };
  function linkHTML(label, url) {
    const text = escapeHTML(String(label).replace(/\*+/g, ""));
    const internal = /^lsec:\/\/([a-z]+)$/i.exec(url);
    if (internal) {
      const page = internal[1].toLowerCase();
      return INTERNAL_PAGES[page] ? '<a href="#" class="chat-link chat-link-int" data-lsec-go="' + page + '">' + text + " →</a>" : text;
    }
    if (!/^https:\/\//i.test(url)) return text;
    return '<a class="chat-link" href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">' + text + " ↗</a>";
  }
  function inline(text) {
    const links = [];
    const hold = (label, url) => { links.push([label, url]); return "\u0000L" + (links.length - 1) + "\u0000"; };
    let s = String(text)
      .replace(/\[([^\]]{1,200})\]\(((?:https?:\/\/|lsec:\/\/)[^\s)]{1,700})\)/g, (m, label, url) => hold(label, url))
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (m, pre, url) => pre + hold(url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0], url));
    s = escapeHTML(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)([^*]+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
    return s.replace(/\u0000L(\d+)\u0000/g, (m, i) => linkHTML(links[+i][0], links[+i][1]));
  }
  /* Convierte el texto de Gemini (Markdown sencillo) en HTML seguro y bien presentado:
     primer párrafo destacado, subtítulos, listas, ejemplos e ideas clave en recuadros. */
  const CALLOUTS = [
    [/^\**\s*(ejemplo|ejemplos|por ejemplo)\s*:?\**\s*:?/i, "chat-callout chat-example"],
    [/^\**\s*(idea clave|en resumen|conclusi[oó]n|lo esencial|recuerda)\s*:?\**\s*:?/i, "chat-callout chat-key"],
    [/^\**\s*(ojo|ten en cuenta|importante|aclaraci[oó]n|error com[uú]n|mito)\s*:?\**\s*:?/i, "chat-callout chat-note"],
    [/^\**\s*(para seguir investigando|fuentes consultadas[^:]*|fuentes|recursos)\s*:?\**\s*:?\s*$/i, "chat-more-label"]
  ];
  function formatAnswer(value) {
    const out = [];
    let para = [], raw = [], list = null, first = true;
    const flushP = () => {
      if (!para.length) return;
      const html = para.join("<br>"), head = raw[0] || "";
      const hit = CALLOUTS.find(c => c[0].test(head));
      let cls = hit ? hit[1] : (first ? "chat-lead" : "");
      if (hit && hit[1] === "chat-more-label") out.push('<p class="chat-more-label">' + html + "</p>");
      else out.push("<p" + (cls ? ' class="' + cls + '"' : "") + ">" + html + "</p>");
      first = false; para = []; raw = [];
    };
    const flushL = () => { if (list) { out.push("<" + list.t + ' class="chat-list">' + list.items.map(i => "<li>" + i + "</li>").join("") + "</" + list.t + ">"); list = null; first = false; } };
    String(value).replace(/\r/g, "").split("\n").forEach(rawLine => {
      const line = rawLine.trim();
      let m;
      if (!line) { flushP(); flushL(); return; }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { flushP(); flushL(); out.push('<hr class="chat-hr">'); return; }
      if ((m = line.match(/^#{1,6}\s+(.*)$/))) { flushP(); flushL(); out.push('<h4 class="chat-h">' + inline(m[1].replace(/\*+/g, "")) + "</h4>"); first = false; return; }
      if ((m = line.match(/^[*\-•]\s+(.*)$/))) { flushP(); if (!list || list.t !== "ul") { flushL(); list = { t: "ul", items: [] }; } list.items.push(inline(m[1])); return; }
      if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { flushP(); if (!list || list.t !== "ol") { flushL(); list = { t: "ol", items: [] }; } list.items.push(inline(m[1])); return; }
      flushL(); para.push(inline(line)); raw.push(line);
    });
    flushP(); flushL();
    return out.join("");
  }
  function apiBase() { return String(window.LSEC_CHATBOT_API_URL || "").replace(/\/+$/, ""); }
  function configured() { return /^https:\/\//i.test(apiBase()); }

  /* El Worker puede devolver las fuentes dentro de answer (Markdown) y también
     en data.sources. Esta función aprovecha el segundo formato sin duplicar
     enlaces que ya estén incluidos en la respuesta. Solo acepta direcciones HTTPS. */
  function includeWorkerSources(answer, sources) {
    let result = String(answer || "").trim();
    if (!Array.isArray(sources) || !sources.length) return result;

    const known = new Set();
    const foundUrls = result.match(/https:\/\/[^\s)<>]+/gi) || [];
    foundUrls.forEach(url => known.add(url.replace(/[.,;:!?]+$/, "")));

    const additions = [];
    sources.slice(0, 8).forEach(source => {
      const uri = String(source && (source.uri || source.url) || "").trim();
      if (!/^https:\/\//i.test(uri) || known.has(uri)) return;
      try {
        const parsed = new URL(uri);
        if (parsed.protocol !== "https:" || !parsed.hostname) return;
      } catch (_) { return; }
      known.add(uri);
      const title = String(source.title || parsedTitle(uri)).replace(/[\[\]()*]/g, "").trim().slice(0, 120) || "Fuente consultada";
      additions.push(`- [${title}](${uri})`);
    });

    if (!additions.length) return result;
    if (/fuentes consultadas en internet/i.test(result)) return result;
    return (result ? result + "\n\n" : "") + "Fuentes consultadas en internet:\n" + additions.join("\n");
  }

  function parsedTitle(uri) {
    try { return new URL(uri).hostname.replace(/^www\./i, ""); }
    catch (_) { return "Fuente consultada"; }
  }

  function messageHTML(role, text, opts) {
    const o = opts || {};
    const label = role === "user" ? "TÚ" : "ASISTENTE LSEC";
    const body = o.pending
      ? '<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Estoy preparando una respuesta…</span>'
      : (role === "user" ? "<p>" + escapeHTML(text).replace(/\n/g, "<br>") + "</p>" : formatAnswer(text));
    return '<article class="chat-message ' + role + (o.pending ? " is-pending" : "") + (o.error ? " is-error" : "") + '">' +
      '<div class="chat-message-label">' + label + '</div><div class="chat-body">' + body + "</div></article>";
  }

  /* ---------- Sugerencias: cada vez que se entra a la sección se muestran 4 distintas ---------- */
  const SUGGESTIONS = [
    ["Historia de la LSEC", "¿Cómo surgió la Lengua de Señas Ecuatoriana?"],
    ["¿Son universales?", "¿Las lenguas de señas son universales?"],
    ["Comparar lenguas", "¿En qué se diferencian la LSEC, la ASL y la LSE?"],
    ["Cultura sorda", "¿Qué es la cultura sorda?"],
    ["Señas y gestos", "¿Cuál es la diferencia entre una seña y un gesto?"],
    ["Expresión facial", "¿Por qué la expresión del rostro es importante en las lenguas de señas?"],
    ["Dactilología", "¿Qué es el alfabeto manual o dactilología y para qué se usa?"],
    ["Aprender LSEC", "¿Cómo puedo empezar a aprender LSEC de forma respetuosa?"],
    ["Mitos sobre la sordera", "¿Cuáles son los mitos más comunes sobre las personas sordas?"],
    ["Inclusión en el colegio", "¿Cómo podemos hacer más inclusivo nuestro colegio para estudiantes sordos?"],
    ["¿Es un idioma real?", "¿Por qué la lengua de señas es considerada una lengua completa?"],
    ["Intérpretes", "¿Qué hace un intérprete de lengua de señas?"],
    ["Sordo o sordomudo", "¿Por qué no se debe decir «sordomudo»?"],
    ["Gramática de señas", "¿Cómo funciona la gramática de las lenguas de señas?"],
    ["Lengua de señas en el mundo", "¿Cuántas lenguas de señas existen en el mundo?"],
    ["Derechos de personas sordas", "¿Qué derechos tienen las personas sordas en Ecuador?"],
    ["Comunicarme con una persona sorda", "¿Qué consejos hay para comunicarme con una persona sorda?"],
    ["Los números en señas", "¿Cómo se expresan los números y las cantidades en lengua de señas?"],
    ["Señas con nombre propio", "¿Qué es la seña-nombre y cómo se asigna en la comunidad sorda?"],
    ["Tecnología y accesibilidad", "¿Qué tecnologías ayudan a la comunicación de las personas sordas?"],
    ["¿Qué es una persona sorda?", "¿Qué es una persona sorda y cómo se comunica?"],
    ["Sobre este proyecto", "¿De qué trata el proyecto LSEC San Agustín y quién lo hizo?"],
    ["Historia mundial", "¿Cuáles fueron las primeras escuelas para personas sordas en el mundo?"],
    ["Personajes importantes", "¿Quiénes son los autores y personajes más importantes de la historia de las lenguas de señas?"],
    ["Primera lengua", "¿Por qué es importante que un niño sordo aprenda una lengua de señas desde pequeño?"]
  ];
  function pickSuggestions(n) {
    const pool = SUGGESTIONS.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, n);
  }
  function suggestionsHTML() {
    return pickSuggestions(4).map(([label, question]) =>
      '<button type="button" data-chat-suggestion="' + escapeHTML(question) + '">' + escapeHTML(label) + "</button>").join("\n          ");
  }

  /* ---------- Página ---------- */
  window.chatbotPage = function chatbotPage() {
    setTimeout(() => checkHealth(false), 0);
    const saved = transcript.map(m => messageHTML(m.role, m.text, { error: m.error })).join("");
    const pend = sending ? messageHTML("assistant", "", { pending: true }) : "";
    const dis = sending ? " disabled" : "";
    return `${pageIntro("PREGUNTA, EXPLORA Y APRENDE", "Chatbot LSEC", "Un asistente educativo para conocer la Lengua de Señas Ecuatoriana y descubrir otras lenguas de señas, sus historias y sus comunidades.", "Asistente educativo")}
      <section class="chatbot-shell${sending ? " is-thinking" : ""}" aria-label="Asistente de lengua de señas">
        <div class="chatbot-heading" data-state="${configured() ? status : "off"}"><div class="chatbot-avatar" aria-hidden="true">${ROBOT}</div><div><strong>Asistente LSEC San Agustín</strong><span role="status"><i class="chatbot-status-dot"></i> <b id="chatbotStatus" style="font-weight:inherit">${STATUS_TEXT[configured() ? status : "off"]}</b></span></div><span class="chatbot-model-tag">IA EDUCATIVA</span></div>
        <div class="chatbot-messages" id="chatbotMessages" aria-live="polite" aria-label="Conversación">
          <article class="chat-message assistant"><div class="chat-message-label">ASISTENTE LSEC</div><div class="chat-body">${GREETING}</div></article>${saved}${pend}
        </div>
        <div class="chatbot-suggestions" aria-label="Preguntas sugeridas">
          ${suggestionsHTML()}
        </div>
        <form class="chatbot-form" id="chatbotForm">
          <label class="sr-only" for="chatbotInput">Escribe tu pregunta</label>
          <textarea id="chatbotInput" maxlength="${MAX_INPUT}" rows="1" placeholder="Escribe tu pregunta sobre lenguas de señas, el proyecto o cualquier tema…" required${dis}></textarea>
          <button class="btn btn-primary chatbot-send" id="chatbotSend" type="submit" aria-label="Enviar pregunta"${dis}>${sending ? "Consultando…" : 'Enviar <span aria-hidden="true">➤</span>'}</button>
          <div class="chatbot-input-meta"><span>Enter para enviar · Shift + Enter para nueva línea</span><span><button type="button" class="chatbot-clear" id="chatbotClear">Borrar conversación</button> · <span id="chatbotCount">0/${MAX_INPUT}</span></span></div>
        </form>
        <div class="chatbot-privacy"><span aria-hidden="true">ⓘ</span><p>No escribas nombres completos, direcciones, contraseñas, datos personales ni información privada. Las preguntas se envían a un servicio externo de IA para generar respuestas.</p></div>
      </section>
      <div class="chatbot-source-note"><strong>Compromiso con la información:</strong> el asistente prioriza fuentes académicas e institucionales. Si un dato histórico no está suficientemente documentado, debe indicarlo en lugar de inventarlo. Las respuestas de IA pueden contener errores; verifica la información importante.</div>`;
  };

  /* Al volver a la sección con una conversación en curso, la página baja sola hasta el final del chat:
     último mensaje del asistente + cuadro para escribir, listos para seguir conversando.
     Se calcula con posiciones reales (offsetTop, que ignora la animación de entrada) y se corrige un par de
     veces mientras cargan las tipografías y termina la animación. Si la persona mueve la página, se detiene. */
  let scrollGuard = null;
  window.chatbotScrollToLast = function chatbotScrollToLast() {
    if (scrollGuard) scrollGuard();
    if (document.querySelectorAll("#chatbotMessages .chat-message").length < 2) return;
    const top = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    let alive = true;
    const timers = [];
    const stop = () => { alive = false; timers.forEach(clearTimeout); ["wheel", "touchstart", "keydown", "mousedown"].forEach(t => window.removeEventListener(t, stop)); scrollGuard = null; };
    scrollGuard = stop;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(t => window.addEventListener(t, stop, { passive: true }));
    const jump = () => {
      if (!alive) return;
      const form = document.getElementById("chatbotForm");
      if (!form) { stop(); return; }
      const target = top(form) + form.offsetHeight - window.innerHeight + 28;
      window.scrollTo({ top: Math.max(0, target), behavior: "instant" });
    };
    requestAnimationFrame(jump);
    [150, 450, 900].forEach(ms => timers.push(setTimeout(jump, ms)));
    timers.push(setTimeout(stop, 1200));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(jump);
    if (!window.matchMedia("(pointer: coarse)").matches) document.getElementById("chatbotInput")?.focus({ preventScroll: true });
  };

  /* ---------- Estado de la conexión (consulta /health del Worker) ---------- */
  function paintStatus() {
    const head = document.querySelector(".chatbot-heading");
    const label = document.getElementById("chatbotStatus");
    const s = configured() ? status : "off";
    if (head) head.dataset.state = s;
    if (label) label.textContent = STATUS_TEXT[s];
  }
  async function checkHealth(force) {
    if (!configured()) { paintStatus(); return; }
    if (!force && status !== "checking" && Date.now() - lastCheck < HEALTH_TTL) { paintStatus(); return; }
    lastCheck = Date.now();
    status = "checking"; paintStatus();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), HEALTH_TIMEOUT);
    try {
      const res = await fetch(apiBase() + "/health", { signal: ctrl.signal, cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      status = data && data.ok ? (data.configured ? "ok" : "nokey") : "down";
    } catch (e) {
      status = "down";
    } finally {
      clearTimeout(timer);
      paintStatus();
    }
  }

  /* ---------- Mensajes ---------- */
  function list() { return document.getElementById("chatbotMessages"); }
  /* Al enviar una pregunta la página NO baja hasta el final: se queda donde está y solo desciende
     un poco (animación suave) para dejar a la vista el comienzo del mensaje del asistente.
     Nunca sube, y no se mueve si ese comienzo ya se ve bien. */
  function scrollToStart(el) {
    if (!el) return;
    const bar = document.querySelector(".topbar");
    const want = Math.max((bar ? bar.offsetHeight : 0) + 16, window.innerHeight * 0.32);
    const delta = el.getBoundingClientRect().top - want;
    if (delta <= 0) return;
    window.scrollBy({ top: delta, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function store(role, text, error) {
    transcript.push({ role, text, error: Boolean(error) });
    if (transcript.length > MAX_TRANSCRIPT) transcript = transcript.slice(-MAX_TRANSCRIPT);
  }
  function addMessage(role, text, opts) {
    const l = list();
    if (!l) return;
    l.insertAdjacentHTML("beforeend", messageHTML(role, text, opts));
    const message = l.lastElementChild;
    if (role === "assistant") scrollToStart(message);
    return message;
  }
  function removePending() { document.querySelectorAll("#chatbotMessages .chat-message.is-pending").forEach(el => el.remove()); }

  function setBusy(busy) {
    sending = busy;
    const send = document.getElementById("chatbotSend"), input = document.getElementById("chatbotInput");
    if (send) { send.disabled = busy; send.innerHTML = busy ? "Consultando…" : 'Enviar <span aria-hidden="true">➤</span>'; }
    if (input) input.disabled = busy;
    document.querySelector(".chatbot-shell")?.classList.toggle("is-thinking", busy);
  }
  function friendly(error) {
    if (error && error.name === "AbortError") return "La respuesta tardó demasiado. Inténtalo de nuevo en unos segundos.";
    if (error && error.userMessage) return error.userMessage;
    return "No se pudo conectar con el servidor del chatbot. Comprueba tu conexión a internet e inténtalo de nuevo.";
  }

  function addFeedbackControls(article) {
    if (!article || article.querySelector(".chatbot-feedback")) return;
    const wrap = document.createElement("div");
    wrap.className = "chatbot-feedback";
    wrap.setAttribute("aria-label", "Valora esta respuesta");
    const prompt = document.createElement("span");
    prompt.textContent = "¿Te resultó útil?";
    const yes = document.createElement("button");
    yes.type = "button";
    yes.dataset.chatFeedback = "helpful";
    yes.textContent = "👍 Sí";
    yes.setAttribute("aria-label", "Respuesta útil");
    const no = document.createElement("button");
    no.type = "button";
    no.dataset.chatFeedback = "not_helpful";
    no.textContent = "👎 No";
    no.setAttribute("aria-label", "Respuesta no útil");
    const status = document.createElement("span");
    status.className = "chatbot-feedback-status";
    status.setAttribute("aria-live", "polite");
    wrap.append(prompt, yes, no, status);
    article.append(wrap);
  }

  async function sendFeedback(button) {
    const wrap = button.closest(".chatbot-feedback");
    if (!wrap || wrap.dataset.sent === "true") return;
    const status = wrap.querySelector(".chatbot-feedback-status");
    const buttons = wrap.querySelectorAll("button");
    buttons.forEach(item => { item.disabled = true; });
    try {
      const response = await fetch(apiBase() + "/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: button.dataset.chatFeedback, category: "respuesta-educativa" })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo guardar la valoración.");
      wrap.dataset.sent = "true";
      if (status) status.textContent = "Gracias por tu valoración.";
    } catch (error) {
      buttons.forEach(item => { item.disabled = false; });
      if (status) status.textContent = error.message || "Valoración no disponible.";
    }
  }

  async function sendQuestion(question) {
    const clean = String(question || "").trim();
    if (!clean || sending) return;
    if (clean.length > MAX_INPUT) { addMessage("assistant", `La pregunta es demasiado larga. Usa un máximo de ${MAX_INPUT} caracteres.`, { error: true }); return; }
    if (!configured()) { addMessage("assistant", "La interfaz está lista, pero falta conectar el servidor de Cloudflare. Coloca la URL del Worker en js/chatbot/chatbot-config.js (nunca la clave de Gemini).", { error: true }); return; }

    store("user", clean);
    addMessage("user", clean);
    const input = document.getElementById("chatbotInput"); if (input) { input.value = ""; input.style.height = ""; }
    const count = document.getElementById("chatbotCount"); if (count) count.textContent = `0/${MAX_INPUT}`;
    addMessage("assistant", "", { pending: true });
    setBusy(true);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT);
    try {
      const response = await fetch(apiBase(), {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ message: clean, history: history.slice(-MAX_HISTORY) })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const err = new Error("http");
        err.userMessage = data.error || (response.status === 429 ? "Se alcanzó el límite temporal de consultas. Inténtalo más tarde." : "No se pudo obtener una respuesta.");
        throw err;
      }
      const answer = includeWorkerSources(
        String(data.answer || "No recibí una respuesta válida. Inténtalo de nuevo."),
        data.sources
      ).slice(0, 16000);
      history.push({ role: "user", text: clean }, { role: "model", text: answer });
      history = history.slice(-MAX_HISTORY);
      store("assistant", answer);
      removePending();
      addFeedbackControls(addMessage("assistant", answer));
      status = "ok"; lastCheck = Date.now(); paintStatus();
    } catch (error) {
      const text = friendly(error);
      store("assistant", text, true);
      removePending();
      addMessage("assistant", text, { error: true });
      if (!error || !error.userMessage) checkHealth(true);
    } finally {
      clearTimeout(timer);
      setBusy(false);
      if (!window.matchMedia("(pointer: coarse)").matches) document.getElementById("chatbotInput")?.focus({ preventScroll: true });
    }
  }

  /* ---------- Eventos (delegados: sobreviven a cada render de la página) ---------- */
  document.addEventListener("click", event => {
    const feedback = event.target.closest("[data-chat-feedback]");
    if (feedback) { sendFeedback(feedback); return; }
    const internal = event.target.closest("[data-lsec-go]");
    if (internal) {
      event.preventDefault();
      if (typeof window.go === "function") window.go(internal.dataset.lsecGo);
      return;
    }
    const suggestion = event.target.closest("[data-chat-suggestion]");
    if (suggestion) {
      const input = document.getElementById("chatbotInput");
      if (input && !input.disabled) { input.value = suggestion.dataset.chatSuggestion; input.focus(); input.dispatchEvent(new Event("input", { bubbles: true })); }
      return;
    }
    if (event.target.closest("#chatbotClear")) {
      if (sending) return;
      history = []; transcript = [];
      const l = list();
      if (l) l.querySelectorAll(".chat-message:not(:first-child)").forEach(el => el.remove());
    }
  });
  document.addEventListener("input", event => {
    if (event.target.id !== "chatbotInput") return;
    const t = event.target, count = document.getElementById("chatbotCount");
    if (count) count.textContent = `${t.value.length}/${MAX_INPUT}`;
    t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 140) + "px";
  });
  document.addEventListener("keydown", event => {
    if (event.target.id === "chatbotInput" && event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      sendQuestion(event.target.value);
    }
  });
  document.addEventListener("submit", event => {
    if (event.target.id === "chatbotForm") { event.preventDefault(); sendQuestion(document.getElementById("chatbotInput")?.value || ""); }
  });
  /* Teléfono: cuando se abre el teclado, el cuadro de escribir se mantiene a la vista (no toca el scroll de los mensajes). */
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      const active = document.activeElement;
      if (active && active.id === "chatbotInput") requestAnimationFrame(() => active.scrollIntoView({ block: "nearest" }));
    });
  }
})();
