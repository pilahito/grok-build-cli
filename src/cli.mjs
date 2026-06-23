#!/usr/bin/env node
/**
 * Grok Build CLI — ayudante terminal con Ollama (mismos prompts que Local Copilot)
 */
import * as readline from 'readline';
import { loadConfig, saveConfig } from './config.mjs';
import { getSystemPrompt } from './prompts.mjs';
import { chatStream, checkOllama, listModels } from './ollama.mjs';
import { parseActions, applyActions, runCommands, summarizeExecution } from './agent.mjs';
import {
  banner, helpText, info, ok, warn, err, userPrompt, assistantStart, token, modeLabel,
} from './ui.mjs';

const args = process.argv.slice(2);

async function runOnce(prompt, mode, cfg) {
  const system = getSystemPrompt(mode);
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: prompt },
  ];
  assistantStart(mode);
  const raw = await chatStream({
    baseUrl: cfg.ollamaUrl,
    model: cfg.model,
    messages,
    onToken: token,
  });
  console.log('\n');

  if (mode === 'agente') {
    const { actions, commands } = parseActions(raw);
    if (actions.length || commands.length) {
      const ar = applyActions(actions, cfg.cwd, { dryRun: cfg.confirmActions });
      const cr = runCommands(commands, cfg.cwd, { dryRun: cfg.confirmActions });
      console.log(summarizeExecution(actions, commands, ar, cr));
    }
  }
  return raw;
}

async function interactive() {
  let cfg = loadConfig();
  const history = [];

  if (!(await checkOllama(cfg.ollamaUrl))) {
    err(`Ollama no disponible en ${cfg.ollamaUrl}`);
    err('Arranca Ollama: systemctl start ollama  o  ollama serve');
    process.exit(1);
  }

  banner();
  info(`Modelo: ${cfg.model}`);
  info(`Modo: ${modeLabel(cfg.mode)} | Carpeta: ${cfg.cwd}`);
  info(`Config: ~/.grok-build/config.json`);
  console.log(helpText());

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const ask = () => {
    userPrompt();
    rl.question('', async (line) => {
      const input = line.trim();
      if (!input) { ask(); return; }

      if (input === '/salir' || input === '/exit' || input === '/quit') {
        ok('¡Hasta luego!');
        rl.close();
        return;
      }
      if (input === '/ayuda' || input === '/help') {
        console.log(helpText());
        ask();
        return;
      }
      if (input.startsWith('/modo')) {
        const m = input.split(/\s+/)[1];
        if (['chat', 'profesor', 'agente'].includes(m)) {
          cfg = saveConfig({ mode: m });
          ok(`Modo → ${modeLabel(m)}`);
        } else warn('Usa: /modo chat|profesor|agente');
        ask();
        return;
      }
      if (input.startsWith('/modelo')) {
        const m = input.split(/\s+/).slice(1).join(' ');
        if (!m) {
          const models = await listModels(cfg.ollamaUrl);
          info(`Modelos: ${models.join(', ')}`);
        } else {
          cfg = saveConfig({ model: m });
          ok(`Modelo → ${m}`);
        }
        ask();
        return;
      }
      if (input.startsWith('/carpeta')) {
        const p = input.split(/\s+/).slice(1).join(' ') || process.cwd();
        cfg = saveConfig({ cwd: p });
        ok(`Carpeta → ${p}`);
        ask();
        return;
      }
      if (input === '/limpiar') {
        history.length = 0;
        ok('Historial limpiado');
        ask();
        return;
      }

      try {
        cfg = loadConfig();
        const system = getSystemPrompt(cfg.mode);
        const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: input }];
        assistantStart(cfg.mode);
        let raw = '';
        raw = await chatStream({
          baseUrl: cfg.ollamaUrl,
          model: cfg.model,
          messages,
          onToken: token,
        });
        console.log('\n');
        history.push({ role: 'user', content: input }, { role: 'assistant', content: raw });
        if (history.length > 20) history.splice(0, 2);

        if (cfg.mode === 'agente') {
          const { actions, commands } = parseActions(raw);
          if (actions.length || commands.length) {
            const ar = applyActions(actions, cfg.cwd);
            const cr = runCommands(commands, cfg.cwd);
            console.log(summarizeExecution(actions, commands, ar, cr));
          }
        }
      } catch (e) {
        err(e.message);
      }
      ask();
    });
  };

  ask();
}

async function main() {
  if (args.includes('--help') || args.includes('-h')) {
    banner();
    console.log(helpText());
    console.log('Uso: grok-build [--modo chat|profesor|agente] [--modelo NAME] [pregunta]');
    return;
  }

  let cfg = loadConfig();
  const modeIdx = args.indexOf('--modo');
  if (modeIdx >= 0 && args[modeIdx + 1]) cfg.mode = args[modeIdx + 1];
  const modelIdx = args.indexOf('--modelo');
  if (modelIdx >= 0 && args[modelIdx + 1]) cfg.model = args[modelIdx + 1];
  saveConfig(cfg);

  const promptParts = args.filter((a, i) => {
    if (a.startsWith('--')) return false;
    if (modeIdx >= 0 && i === modeIdx + 1) return false;
    if (modelIdx >= 0 && i === modelIdx + 1) return false;
    return true;
  });

  if (promptParts.length) {
    if (!(await checkOllama(cfg.ollamaUrl))) {
      err('Ollama no disponible');
      process.exit(1);
    }
    await runOnce(promptParts.join(' '), cfg.mode, cfg);
    return;
  }

  await interactive();
}

main().catch((e) => {
  err(e.message);
  process.exit(1);
});