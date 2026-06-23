#!/usr/bin/env node
/**
 * Sincroniza prompts desde ollama-copilot-vscode → grok-build-cli
 */
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = join(ROOT, '..', 'ollama-copilot-vscode');

function readExt(rel) {
  return readFileSync(join(EXT, rel), 'utf8');
}

/** Extrae bloques export const X = `...` o concatenados simplificados */
function extractPrompts() {
  const promptsTs = readExt('src/prompts.ts');
  const futuristic = readExt('src/designProfiles/futuristicWebProfile.ts');
  const professional = readExt('src/designProfiles/professionalCapabilitiesProfile.ts');
  const nekotina = readExt('src/nekotinaFullBlueprint.ts');
  const userIntent = readExt('src/userIntent.ts');
  const requirements = readExt('src/requirementsGatherer.ts');

  const nekotinaSpec = nekotina.match(/export const NEKOTINA_FULL_SPEC = `([\s\S]*?)`;/m)?.[1] ?? '';

  return {
    syncedAt: new Date().toISOString(),
    source: 'ollama-copilot-vscode',
    files: { promptsTs, futuristic, professional, nekotina, userIntent, requirements },
    nekotinaSpec,
  };
}

const bundle = extractPrompts();
writeFileSync(join(ROOT, 'src', 'prompts-source.json'), JSON.stringify(bundle, null, 2));
console.log('✅ prompts-source.json sincronizado desde extensión');
execSync(`node "${join(ROOT, 'scripts', 'build-prompts-bundle.mjs')}"`, { stdio: 'inherit' });