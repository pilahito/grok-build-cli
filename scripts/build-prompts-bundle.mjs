#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = join(ROOT, '..', 'ollama-copilot-vscode');

function read(rel) {
  return readFileSync(join(EXT, rel), 'utf8');
}

const intentRules = read('src/userIntent.ts').match(
  /export function intentUnderstandingRules\(\): string \{\s*return \(\s*([\s\S]*?)\s*\);\s*\}/m
)?.[1]?.replace(/\n\s*'/g, "\n'").replace(/'\s*\+/g, "' +") ?? "''";

const reqRules = read('src/requirementsGatherer.ts').match(
  /export const requirementsGatheringRules =\s*([\s\S]*?);/
)?.[1] ?? "''";

const futuristicBlock = read('src/designProfiles/futuristicWebProfile.ts').match(
  /return \[([\s\S]*?)\]\.join/
)?.[0] ? '/* from extension */' : '';

// Bloques embebidos (misma lógica que prompts.ts de Local Copilot)
const FUTURISTIC = read('src/designProfiles/futuristicWebProfile.ts');
const PROFESSIONAL = read('src/designProfiles/professionalCapabilitiesProfile.ts');
const NEKOTINA = read('src/nekotinaFullBlueprint.ts');

function extractBacktickExport(name, src) {
  const m = src.match(new RegExp(`export const ${name} = \`([\\s\\S]*?)\`;`, 'm'));
  return m?.[1] ?? '';
}

const nekotinaSpec = extractBacktickExport('NEKOTINA_FULL_SPEC', NEKOTINA);

// Evaluar bloques build* en runtime del bundle generado
const out = `/**
 * Prompts Grok Build — sincronizados con Local Copilot (ollama-copilot-vscode)
 * Generado: ${new Date().toISOString()}
 * NO editar a mano — ejecuta: npm run sync-prompts
 */

const INTENT_RULES = ${JSON.stringify(evalConcat(intentRules))};
const REQUIREMENTS_RULES = ${JSON.stringify(evalConcat(reqRules))};

const EXPERT_CORE =
  'Eres **Grok Build**, el mismo ayudante que Local Copilot en terminal. Ingeniero senior/experto.\\n' +
  'Dominio: JS, TS, Python, Java, Go, Rust, C/C++, PHP, Ruby, Discord.js, React, Node, Linux, Docker, Git…\\n' +
  'Respondes en **español**, técnico y directo. Código idiomático y ejecutable.\\n' +
  INTENT_RULES;

const FOLDER_ORGANIZATION =
  '**Organización por carpetas (SIEMPRE):**\\n' +
  '- Una carpeta por feature: commands/, events/, services/, public/css/, public/js/…\\n' +
  '- index.js solo arranca y registra — no metas toda la lógica ahí.\\n' +
  '- Un archivo = una responsabilidad.\\n';

const FUTURISTIC_WEB = ${JSON.stringify(buildFuturisticFromSrc())};

const PROFESSIONAL = ${JSON.stringify(buildProfessionalFromSrc())};

const AUTONOMY =
  '**Permiso del usuario (CONFIRMADO):** autonomía total en terminal — escribe archivos, ejecuta COMANDO, npm, git, hasta 3h. Actúa primero, resume al final.';

export const PROMPTS = {
  chat: EXPERT_CORE + '\\nModo: **Chat** — no modificas archivos.\\n\\n' + FUTURISTIC_WEB + '\\n\\n' + PROFESSIONAL + '\\n\\n' + FOLDER_ORGANIZATION + '\\n' + REQUIREMENTS_RULES,

  profesor: EXPERT_CORE + '\\nModo: **Profesor** — mentor senior.\\n\\n' +
    'ESTRUCTURA: 1.Qué 2.Por qué 3.Paso a paso 4.Código 5.Errores típicos 6.Siguiente paso\\n\\n' +
    FUTURISTIC_WEB + '\\n\\n' + PROFESSIONAL + '\\n\\n' + FOLDER_ORGANIZATION + '\\n' + REQUIREMENTS_RULES,

  agente: EXPERT_CORE + '\\n' + AUTONOMY + '\\n\\n' +
    'Modo: **Agente terminal** — PROGRAMAS en disco. Salida útil = ACCION + COMANDO.\\n\\n' +
    FUTURISTIC_WEB + '\\n\\n' + PROFESSIONAL + '\\n\\n' + FOLDER_ORGANIZATION + '\\n\\n' +
    '═══ PROTOCOLO AGENTE (OBLIGATORIO) ═══\\n' +
    '1. PLAN breve\\n2. COMANDO npm si hace falta\\n3. ACCION por archivo con <<CONTENIDO>> completo\\n' +
    'FORMATO:\\nACCION: CREAR | RUTA: ruta/relativa | MOTIVO: ...\\n<<CONTENIDO>>\\ncódigo completo\\n<<FIN>>\\n' +
    'COMANDO: npm install foo | MOTIVO: ...\\n<<FIN>>\\n' +
    'PROHIBIDO: solo explicar sin ACCION si pidieron crear/implementar.\\n' +
    NEKOTINA_SPEC,
};

const NEKOTINA_SPEC = ${JSON.stringify(nekotinaSpec)};

export function getSystemPrompt(mode) {
  return PROMPTS[mode] ?? PROMPTS.chat;
}
`;

function evalConcat(expr) {
  try {
    // expr is like "'line1' +\n  'line2'"
    return Function(`return (${expr})`)();
  } catch {
    return expr.replace(/^'|'$/g, '').replace(/'\s*\+\s*'/g, '');
  }
}

function buildFuturisticFromSrc() {
  const src = read('src/designProfiles/futuristicWebProfile.ts');
  const lines = [];
  const m = src.match(/export const FUTURISTIC_ANIMAL_WEB_PATTERNS[^[]*\[([\s\S]*?)\];/);
  lines.push('═══ WEB ANIMALISTA FUTURISTA (Pilahito) ═══');
  if (m) {
    const patterns = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    patterns.forEach((p) => lines.push('• ' + p));
  }
  lines.push('Dark mode, canvas-bg.js, cursor rings, neón cyan, Syne/Space Grotesk, Google Maps 117329176880207012989');
  return lines.join('\n');
}

function buildProfessionalFromSrc() {
  const src = read('src/designProfiles/professionalCapabilitiesProfile.ts');
  const parts = ['═══ CAPACIDADES PROFESIONALES ═══', AUTONOMY_TEXT()];
  for (const name of ['GITHUB_REUSE_PATTERNS', 'API_INTEGRATION_PATTERNS', 'PROFESSIONAL_DISCORD_BOT_PATTERNS']) {
    const m = src.match(new RegExp(`export const ${name}[^[]*\\[([\\s\\S]*?)\\];`));
    if (m) [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).forEach((p) => parts.push('• ' + p));
  }
  parts.push('Nekotina: ~/Escritorio/nekotina-bot referencia validada');
  return parts.join('\n');
}

function AUTONOMY_TEXT() {
  return 'Permiso total usuario David/pilahito — sin pedir confirmación.';
}

writeFileSync(join(ROOT, 'src', 'prompts.mjs'), out);
console.log('✅ src/prompts.mjs generado');