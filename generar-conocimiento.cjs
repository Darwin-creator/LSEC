/* Genera lsec-knowledge.json a partir del contenido real del sitio.
   Uso (en la carpeta del proyecto):  node generar-conocimiento.cjs  (o simplemente: node build.js) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), "utf8");

const noop = () => {};
const el = () => new Proxy(function(){}, {
  get: (t, k) => k === "dataset" || k === "classList" || k === "style" ? el() : (k === Symbol.toPrimitive ? () => "" : (k === "length" ? 0 : el())),
  apply: () => el(), set: () => true
});
const ctx = {
  console, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, requestIdleCallback: noop,
  Image: function(){}, Map, Set, Object, Array, JSON, Math, Date, String, Number, RegExp, Promise, Event: function(){},
  navigator: {}, localStorage: { getItem: () => null, setItem: noop },
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  document: el(), location: { hash: "" }, addEventListener: noop, IntersectionObserver: function(){ this.observe = noop; }
};
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
const files = ["js/datos/datos.js", "js/datos/preguntas-actividades.js", "js/nucleo/app.js"];
for (const f of files) { try { vm.runInContext(read(f), ctx, { filename: f }); } catch (e) { console.warn("Aviso en", f, e.message); } }
// pageIntro y chatbotPage se usan dentro de las plantillas
const run = code => vm.runInContext(code, ctx);

const clean = html => String(html || "")
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(p|li|h[1-6]|article|div|tr|summary)>/gi, "\n")
  .replace(/<br\s*\/?>/gi, "\n")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

const items = [];
const add = (section, title, text, url) => { text = clean(text); if (text.length > 25) items.push({ section, title: clean(title), text, ...(url ? { url } : {}) }); };

// 1) Módulos «Aprende LSEC»
try {
  const mods = run("getTheoryModules()");
  mods.forEach((t, i) => {
    const prompts = (run("typeof theoryPrompts!=='undefined'?theoryPrompts:[]")[i]) || [];
    add("Aprende LSEC", `${t[0]}. ${t[1]}`, [t[2], t[3] || "", prompts.length ? "Preguntas para conversar: " + prompts.join(" ") : ""].join("\n"));
  });
} catch (e) { console.warn("Módulos:", e.message); }

// 2) Secciones HTML completas: se dividen por tarjetas/artículos
function splitPage(section, html) {
  const parts = String(html).split(/<(?=article|div class="notice|div class="culture-banner|div class="section-head)/i);
  let lastHead = section;
  parts.forEach((p, idx) => {
    if (idx > 0) p = "<" + p; // el split quita el "<" inicial: se restituye para que clean() elimine bien la etiqueta
    const h = p.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
    const title = h ? clean(h[1]) : lastHead;
    if (h) lastHead = title;
    add(section, title, p);
  });
}
for (const [sec, fn] of [["Aprende LSEC (historia)", "theoryPage()"], ["Cultura e inclusión", "cultura()"], ["El proyecto", "proyecto()"], ["Inicio", "home()"]]) {
  try { splitPage(sec, run(fn)); } catch (e) { console.warn(sec, e.message); }
}

// 3) Videoteca
try {
  const vids = run("videos");
  const list = vids.map(v => `• ${v[0]} (video en la Videoteca): ${v[2]}`).join("\n");
  add("Videoteca", "Videos de la Videoteca LSEC", "La sección Videoteca contiene estos videos tutoriales de LSEC:\n" + list);
  run("extraVideoResources").forEach(v => add("Videoteca", v[0], `${v[1]}. ${v[2]}`, v[3]));
} catch (e) { console.warn("Videos:", e.message); }

// 4) Abecedario
try {
  const a = run("alphabet");
  add("Abecedario", "Abecedario LSEC (alfabeto manual)", `La sección Abecedario muestra una imagen de cada letra del alfabeto manual ecuatoriano: ${a.join(", ")} (${a.length} letras, incluye CH, LL, Ñ y RR). Hay también un video tutorial en la Videoteca.`);
} catch (e) {}

// 5) Preguntas de actividades (temas que se practican)
try {
  const text = fs.readFileSync(path.join(root, "js/datos/preguntas-actividades.js"), "utf8").slice(0, 0);
  add("Actividades", "Actividades de la plataforma", "La sección Actividades ofrece cuestionarios y retos para practicar lo aprendido sobre LSEC, cultura sorda, historia y lengua de señas, con preguntas que cambian cada vez.");
} catch (e) {}

// Eliminar duplicados exactos y limitar tamaño
const seen = new Set();
const out = items.filter(i => { const k = i.title + i.text.slice(0, 80); if (seen.has(k)) return false; seen.add(k); return true; })
  .map(i => ({ ...i, text: i.text.slice(0, 3500) }));
fs.writeFileSync(path.join(root, "lsec-knowledge.json"), JSON.stringify({ generated: new Date().toISOString(), items: out }, null, 1));
console.log("✔ lsec-knowledge.json:", out.length, "fragmentos");
const bySec = {}; out.forEach(i => bySec[i.section] = (bySec[i.section] || 0) + 1); console.log(bySec);
