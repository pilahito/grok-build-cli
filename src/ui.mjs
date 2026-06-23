/** Interfaz terminal en español — estilo Grok Build */

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  magenta: '\x1b[35m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
};

export function banner() {
  console.log(`
${C.cyan}${C.bold}╔══════════════════════════════════════════════════════════╗
║  🤖 Grok Build — Ayudante IA Local (Ollama)              ║
║  Mismos prompts que Local Copilot · Interfaz en español  ║
║  por DavidPilahito7 (pilahito)                           ║
╚══════════════════════════════════════════════════════════╝${C.reset}`);
}

export function modeLabel(mode) {
  const m = { chat: '💬 Chat', profesor: '📚 Profesor', agente: '⚡ Agente' };
  return m[mode] ?? mode;
}

export function helpText() {
  return `
${C.bold}Comandos:${C.reset}
  ${C.green}/ayuda${C.reset}              — esta ayuda
  ${C.green}/modo chat|profesor|agente${C.reset} — cambiar modo
  ${C.green}/modelo [nombre]${C.reset}    — ver o cambiar modelo Ollama
  ${C.green}/carpeta [ruta]${C.reset}    — carpeta de trabajo (agente)
  ${C.green}/limpiar${C.reset}            — borrar historial
  ${C.green}/salir${C.reset}              — salir

${C.bold}Modos:${C.reset}
  ${C.cyan}chat${C.reset}     — conversación (no escribe archivos)
  ${C.cyan}profesor${C.reset} — enseña paso a paso
  ${C.cyan}agente${C.reset}   — crea/modifica archivos y ejecuta comandos

${C.dim}Ejemplo: "Crea un bot Discord estilo Nekotina"${C.reset}
`;
}

export function info(msg) {
  console.log(`${C.blue}ℹ${C.reset} ${msg}`);
}

export function ok(msg) {
  console.log(`${C.green}✅${C.reset} ${msg}`);
}

export function warn(msg) {
  console.log(`${C.yellow}⚠${C.reset} ${msg}`);
}

export function err(msg) {
  console.log(`${C.red}❌${C.reset} ${msg}`);
}

export function userPrompt() {
  process.stdout.write(`\n${C.magenta}${C.bold}Tú ›${C.reset} `);
}

export function assistantStart(mode) {
  process.stdout.write(`\n${C.cyan}${C.bold}Grok Build${C.reset} ${C.dim}[${modeLabel(mode)}]${C.reset}\n`);
}

export function token(chunk) {
  process.stdout.write(chunk);
}