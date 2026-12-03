#!/usr/bin/env node
/* ==========================================================================
   CONSTRUIR LA VERSIÓN PARA PUBLICAR · LSEC San Agustín
   --------------------------------------------------------------------------
   Uso (desde la carpeta del proyecto):   node build.js
   Qué hace:
     1. Une los 4 CSS (styles → iconos → visores → movil) en  css/lsec.min.css  (comprimido).
     2. Une los scripts en el orden de index.html en  js/lsec.min.js  y deja tema.js aparte
        en  js/tema.min.js  (debe cargar antes de pintar la página para evitar un destello del modo oscuro).
     2b. Genera lsec-knowledge.json (lo que el chatbot sabe de la página) con generar-conocimiento.cjs.
     3. Sube solo el número VERSION de sw.js (lsec-vNN → lsec-vNN+1) para que los teléfonos descarguen lo nuevo.
        (Si no quieres que lo suba, ejecuta:  node build.js --sin-version)
   Necesita Node.js (https://nodejs.org) e internet la primera vez (usa "esbuild" mediante npx).
   Tus archivos originales NO se modifican: siguen siendo el código fuente.
   ========================================================================== */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = __dirname;
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const CSS = ["css/styles.css", "css/iconos.css", "css/visores.css", "css/movil.css"];
const JS = [
  "js/datos/datos.js", "js/datos/preguntas-actividades.js", "js/chatbot/chatbot-config.js", "js/chatbot/chatbot.js",
  "js/nucleo/app.js", "js/visores/visor-letras.js", "js/visores/visor-glosario.js", "js/nucleo/identidad.js"
];
const TEMA = "js/nucleo/tema.js";

function esbuild(code, loader) {
  const bin = process.env.ESBUILD_BIN;   // opcional: ruta de un esbuild ya instalado
  const r = cp.spawnSync(bin || "npx", [...(bin ? [] : ["--yes", "esbuild"]), "--minify", "--loader=" + loader, "--legal-comments=none"],
    { input: code, encoding: "utf8", shell: process.platform === "win32", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) { console.error(r.stderr || r.error); process.exit(1); }
  return r.stdout;
}
function write(f, txt) { fs.writeFileSync(path.join(root, f), txt); console.log(" ✔", f, (Buffer.byteLength(txt) / 1024).toFixed(1) + " KB"); }

/* 0. Conocimiento del chatbot: genera lsec-knowledge.json con el contenido real de la página */
const gen = cp.spawnSync(process.execPath, [path.join(root, "generar-conocimiento.cjs")], { encoding: "utf8" });
if (gen.status === 0) console.log(gen.stdout.split("\n")[0]); else console.warn(" ! No se pudo generar lsec-knowledge.json:", (gen.stderr || "").split("\n")[0]);

write("css/lsec.min.css", esbuild(CSS.map(read).join("\n"), "css"));
write("js/lsec.min.js", esbuild(JS.map(read).join("\n;\n"), "js"));
write("js/tema.min.js", esbuild(read(TEMA), "js"));

if (!process.argv.includes("--sin-version")) {
  let sw = read("sw.js");
  const m = sw.match(/const VERSION = "lsec-v(\d+)"/);
  if (m) { sw = sw.replace(m[0], 'const VERSION = "lsec-v' + (+m[1] + 1) + '"'); fs.writeFileSync(path.join(root, "sw.js"), sw); console.log(" ✔ sw.js → lsec-v" + (+m[1] + 1)); }
}
console.log("Listo. Publica la carpeta completa.");
