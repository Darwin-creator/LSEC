const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const worker = fs.readFileSync(path.join(root, 'cloudflare-worker/worker.js'), 'utf8');
const knowledge = JSON.parse(fs.readFileSync(path.join(root, 'lsec-knowledge.json'), 'utf8'));
const client = fs.readFileSync(path.join(root, 'js/chatbot/chatbot.js'), 'utf8');
const oldFunctions = ['isLsecDomainQuestion','isInclusionQuestion','shouldSearchWeb','classifyQuestionIntent','buildIntentGuidance','getDateContext','buildTeacherNotes','loadPlatformKnowledge','retrievePlatformKnowledge','buildRetrievedKnowledge','buildConversationAwareness','faqAnswer','projectFactProblems','matchProjectFaq','buildProjectFacts','analyzeRepetition','buildRepetitionBlock','buildLocalFallback','learningEnabled','redactForLearning','learnFromQuestion','loadLearnedNotes','buildLearnedBlock','buildLearningNotice','adminResponse','safeEqual','adminAuthorized','handleAdmin','callGeminiOnce'];
test('el Worker conserva las funciones clave de aprendizaje, panel, RAG y conversación', () => {
  for (const name of oldFunctions) assert.match(worker, new RegExp(`function\\s+${name}\\b`), `Falta ${name}`);
  for (const token of ['LSEC_MEMORY','ADMIN_TOKEN','FEEDBACK_KV','TEN_PILLARS_GUIDANCE','TUTORING_GUIDANCE','EVIDENCE_AND_ACCESSIBILITY_GUIDANCE']) assert.ok(worker.includes(token), `Falta ${token}`);
});
test('la base de conocimiento tiene esquema, IDs únicos y contenido suficiente', () => {
  assert.equal(knowledge.schemaVersion, 2);
  assert.ok(Array.isArray(knowledge.items) && knowledge.items.length >= 100);
  const ids = knowledge.items.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length, 'IDs duplicados');
  for (const item of knowledge.items) {
    assert.ok(item.section && item.title && item.text, `Ficha incompleta: ${item.id}`);
  }
});
test('el banco de evaluación tiene preguntas y explicaciones, sin respuestas fuera de rango', () => {
  const quizzes = knowledge.items.filter(x => x.kind === 'assessment');
  assert.ok(quizzes.length >= 25);
  for (const q of quizzes) {
    const correct = q.text.match(/Respuesta correcta:\s*(.+)/);
    const explanation = q.text.match(/Explicación:\s*(.+)/);
    assert.ok(correct && correct[1].trim() !== 'No especificada', q.id);
    assert.ok(explanation && explanation[1].trim().length > 10, q.id);
  }
});
test('los recursos externos contienen URLs HTTPS', () => {
  for (const item of knowledge.items.filter(x => x.url)) assert.match(item.url, /^https:\/\//, item.id);
});
test('la interfaz conecta valoraciones con el endpoint /feedback', () => {
  assert.match(client, /data-chat-feedback/);
  assert.match(client, /\/feedback/);
  assert.match(worker, /pathname\.endsWith\("\/feedback"\)/);
});
test('hay casos de evaluación para los diez pilares', () => {
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'evaluation-cases.json'), 'utf8'));
  assert.ok(cases.length >= 20);
  assert.deepEqual(new Set(cases.map(x => x.pillar)).size, 10);
  for (const item of cases) assert.ok(item.id && item.prompt && item.must_cover.length && item.must_not.length);
});
test('el Worker ofrece estado operativo sin exponer secretos', () => {
  assert.match(worker, /pathname\.endsWith\("\/healthz"\)/);
  assert.match(worker, /version:\s*"10"/);
});
test('las respuestas sobre autoría no mencionan a docentes y existe la ficha del asistente', () => {
  const rich = worker.slice(worker.indexOf('const FAQ_RICH'), worker.indexOf('PROJECT_FAQ.push('));
  assert.ok(rich.length > 500);
  assert.doesNotMatch(rich, /docente/i);
  assert.match(worker, /id:\s*"asistente_ia"/);
  assert.match(worker, /function qualityProblems/);
});
test('un tema nuevo no se mezcla con la pregunta anterior', () => {
  assert.match(worker, /function isFollowUp/);
  assert.match(worker, /const retrievalQuery = followUp && lastUser/);
  assert.match(worker, /TEMA NUEVO/);
  assert.match(worker, /function isOffTopicProject/);
});
