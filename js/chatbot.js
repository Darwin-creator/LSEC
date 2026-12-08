/* ==========================================================================
   CHATBOT LSEC · interfaz del asistente educativo
   La clave de Gemini permanece exclusivamente en el Worker de Cloudflare.
   ========================================================================== */
(function () {
  const MAX_INPUT = 2000;
  const MAX_HISTORY = 24;
  const ROBOT = '<svg class="robot-face" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path d="M24 14V9.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    '<circle cx="24" cy="7" r="2.8" fill="currentColor"/>' +
    '<rect x="9" y="14" width="30" height="25" rx="9.5" fill="none" stroke="currentColor" stroke-width="2.8"/>' +
    '<path d="M5 23.5v8M43 23.5v8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>' +
    '<ellipse cx="18" cy="25.5" rx="2.7" ry="3.1" fill="currentColor"/>' +
    '<ellipse cx="30" cy="25.5" rx="2.7" ry="3.1" fill="currentColor"/>' +
    '<path d="M18.2 32c3.5 2.5 7.9 2.5 11.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    "</svg>";
  let history = [];
  let sending = false;

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  }
  function formatAnswer(value) {
    return escapeHTML(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  }
  function configured() { return Boolean(window.LSEC_CHATBOT_API_URL && /^https:\/\//i.test(window.LSEC_CHATBOT_API_URL)); }

  window.chatbotPage = function chatbotPage() {
    return `${pageIntro("PREGUNTA, EXPLORA Y APRENDE", "Chatbot LSEC", "Un asistente educativo para conocer la Lengua de Señas Ecuatoriana y descubrir otras lenguas de señas, sus historias y sus comunidades.", "Asistente educativo")}
      <section class="chatbot-shell" aria-label="Asistente de lengua de señas">
        <div class="chatbot-heading"><div class="chatbot-avatar" aria-hidden="true">${ROBOT}</div><div><strong>Asistente LSEC San Agustín</strong><span><i class="chatbot-status-dot"></i> ${configured() ? "Conexión configurada · Gemini" : "Interfaz preparada · conexión pendiente"}</span></div><span class="chatbot-model-tag">IA EDUCATIVA</span></div>
        <div class="chatbot-messages" id="chatbotMessages" aria-live="polite" aria-label="Conversación">
          <article class="chat-message assistant"><div class="chat-message-label">ASISTENTE LSEC</div><p>¡Hola! Soy el asistente educativo de LSEC San Agustín. Puedes preguntarme sobre la historia de la LSEC, otras lenguas de señas, cultura sorda, lingüística e inclusión.</p><p class="chatbot-hint">Puedo explicar y orientar, pero no sustituyo a docentes ni a instructores sordos. Para aprender una seña concreta, consulta materiales validados por la comunidad sorda.</p></article>
        </div>
        <div class="chatbot-suggestions" aria-label="Preguntas sugeridas">
          <button type="button" data-chat-suggestion="¿Cómo surgió la Lengua de Señas Ecuatoriana?">Historia de la LSEC</button>
          <button type="button" data-chat-suggestion="¿Las lenguas de señas son universales?">¿Son universales?</button>
          <button type="button" data-chat-suggestion="¿En qué se diferencian la LSEC, la ASL y la LSE?">Comparar lenguas</button>
          <button type="button" data-chat-suggestion="¿Qué es la cultura sorda?">Cultura sorda</button>
        </div>
        <form class="chatbot-form" id="chatbotForm">
          <label class="sr-only" for="chatbotInput">Escribe tu pregunta</label>
          <textarea id="chatbotInput" maxlength="${MAX_INPUT}" rows="1" placeholder="Escribe tu pregunta sobre las lenguas de señas…" required></textarea>
          <button class="btn btn-primary chatbot-send" id="chatbotSend" type="submit" aria-label="Enviar pregunta">Enviar <span aria-hidden="true">➤</span></button>
          <div class="chatbot-input-meta"><span>Enter para enviar · Shift + Enter para nueva línea</span><span id="chatbotCount">0/${MAX_INPUT}</span></div>
        </form>
        <div class="chatbot-privacy"><span aria-hidden="true">ⓘ</span><p>No escribas nombres completos, direcciones, contraseñas, datos personales ni información privada. Las preguntas se envían a un servicio externo de IA para generar respuestas.</p></div>
      </section>
      <div class="chatbot-source-note"><strong>Compromiso con la información:</strong> el asistente prioriza fuentes académicas e institucionales. Si un dato histórico no está suficientemente documentado, debe indicarlo en lugar de inventarlo. Las respuestas de IA pueden contener errores; verifica la información importante.</div>`;
  };

  function addMessage(role, text, pending = false) {
    const list = document.getElementById("chatbotMessages");
    if (!list) return null;
    const article = document.createElement("article");
    article.className = `chat-message ${role}${pending ? " is-pending" : ""}`;
    const label = document.createElement("div"); label.className = "chat-message-label"; label.textContent = role === "user" ? "TÚ" : "ASISTENTE LSEC";
    const body = document.createElement("p"); body.innerHTML = pending ? "Estoy preparando una respuesta…" : formatAnswer(text);
    article.append(label, body); list.append(article); list.scrollTop = list.scrollHeight;
    return article;
  }
  function setBusy(busy) {
    sending = busy;
    const send = document.getElementById("chatbotSend"), input = document.getElementById("chatbotInput");
    if (send) { send.disabled = busy; send.innerHTML = busy ? "Consultando…" : 'Enviar <span aria-hidden="true">➤</span>'; }
    if (input) input.disabled = busy;
  }

  function addFeedbackControls(article) {
    if (!article || article.querySelector(".chatbot-feedback")) return;
    const wrap = document.createElement("div");
    wrap.className = "chatbot-feedback";
    wrap.setAttribute("aria-label", "Valora esta respuesta");
    const prompt = document.createElement("span");
    prompt.textContent = "¿Te resultó útil?";
    const yes = document.createElement("button");
    yes.type = "button"; yes.dataset.chatFeedback = "helpful";
    yes.textContent = "👍 Sí"; yes.setAttribute("aria-label", "Respuesta útil");
    const no = document.createElement("button");
    no.type = "button"; no.dataset.chatFeedback = "not_helpful";
    no.textContent = "👎 No"; no.setAttribute("aria-label", "Respuesta no útil");
    const status = document.createElement("span");
    status.className = "chatbot-feedback-status"; status.setAttribute("aria-live", "polite");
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
      const endpoint = `${window.LSEC_CHATBOT_API_URL.replace(/\/$/, "")}/feedback`;
      const response = await fetch(endpoint, {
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
    const clean = question.trim();
    if (!clean || sending) return;
    if (clean.length > MAX_INPUT) { addMessage("assistant", `La pregunta es demasiado larga. Usa un máximo de ${MAX_INPUT} caracteres.`); return; }
    if (!configured()) { addMessage("assistant", "La interfaz ya está preparada, pero todavía falta conectar el servidor de Cloudflare. Cuando se publique el Worker, coloca su URL en js/chatbot-config.js. No necesitas poner aquí tu clave de Gemini."); return; }
    addMessage("user", clean);
    const input = document.getElementById("chatbotInput"); if (input) input.value = "";
    const count = document.getElementById("chatbotCount"); if (count) count.textContent = `0/${MAX_INPUT}`;
    const pending = addMessage("assistant", "", true);
    setBusy(true);
    try {
      const response = await fetch(window.LSEC_CHATBOT_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, history: history.slice(-MAX_HISTORY) })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || (response.status === 429 ? "Se alcanzó el límite temporal de consultas. Inténtalo más tarde." : "No se pudo obtener una respuesta."));
      const answer = String(data.answer || "No recibí una respuesta válida. Inténtalo de nuevo.").slice(0, 9000);
      if (pending) {
        pending.classList.remove("is-pending");
        pending.querySelector("p").innerHTML = formatAnswer(answer);
        addFeedbackControls(pending);
      }
      history.push({ role: "user", text: clean }, { role: "model", text: answer });
      history = history.slice(-MAX_HISTORY);
    } catch (error) {
      if (pending) pending.remove();
      addMessage("assistant", error.message || "Hubo un problema de conexión. Inténtalo nuevamente más tarde.");
    } finally {
      setBusy(false);
      document.getElementById("chatbotInput")?.focus();
    }
  }

  document.addEventListener("click", event => {
    const feedback = event.target.closest("[data-chat-feedback]");
    if (feedback) { sendFeedback(feedback); return; }
    const suggestion = event.target.closest("[data-chat-suggestion]");
    if (suggestion) { const input = document.getElementById("chatbotInput"); if (input) { input.value = suggestion.dataset.chatSuggestion; input.focus(); input.dispatchEvent(new Event("input", { bubbles: true })); } }
  });
  document.addEventListener("input", event => {
    if (event.target.id === "chatbotInput") { const count = document.getElementById("chatbotCount"); if (count) count.textContent = `${event.target.value.length}/${MAX_INPUT}`; }
  });
  document.addEventListener("keydown", event => {
    if (event.target.id === "chatbotInput" && event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendQuestion(event.target.value); }
  });
  document.addEventListener("submit", event => {
    if (event.target.id === "chatbotForm") { event.preventDefault(); sendQuestion(document.getElementById("chatbotInput")?.value || ""); }
  });
})();
