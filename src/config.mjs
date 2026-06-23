import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const DIR = join(homedir(), '.grok-build');
const FILE = join(DIR, 'config.json');

const DEFAULTS = {
  ollamaUrl: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
  model: process.env.GROK_BUILD_MODEL || 'qwen2.5-coder:14b',
  mode: 'chat',
  cwd: process.cwd(),
  autonomy: true,
  confirmActions: false,
};

export function loadConfig() {
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  if (!existsSync(FILE)) {
    writeFileSync(FILE, JSON.stringify(DEFAULTS, null, 2));
    return { ...DEFAULTS };
  }
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(FILE, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveConfig(patch) {
  const cfg = { ...loadConfig(), ...patch };
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(cfg, null, 2));
  return cfg;
}

export function configPath() {
  return FILE;
}