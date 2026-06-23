/**
 * Ejecutor agente — parsea ACCION/COMANDO como Local Copilot
 */
import { execSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync, readFileSync, unlinkSync } from 'fs';
import { dirname, join, resolve, isAbsolute } from 'path';

export function parseActions(raw) {
  const actions = [];
  const commands = [];

  const actionRe =
    /ACCION:\s*(CREAR|MODIFICAR|ELIMINAR)\s*\|\s*RUTA:\s*(.+?)\s*\|\s*MOTIVO:\s*(.+?)\n<<CONTENIDO>>([\s\S]*?)<<FIN>>/gi;
  let m;
  while ((m = actionRe.exec(raw)) !== null) {
    let content = m[4].trim();
    if (content.startsWith('```')) {
      content = content.replace(/^```[\w-]*\n?/, '').replace(/\n?```$/, '');
    }
    actions.push({ type: m[1].toUpperCase(), path: m[2].trim(), reason: m[3].trim(), content });
  }

  const cmdRe = /COMANDO:\s*(.+?)\s*\|\s*MOTIVO:\s*(.+?)(?:\n<<FIN>>|$)/gi;
  while ((m = cmdRe.exec(raw)) !== null) {
    commands.push({ cmd: m[1].trim(), reason: m[2].trim() });
  }

  return { actions, commands };
}

export function applyActions(actions, cwd, { dryRun = false } = {}) {
  const results = [];
  for (const a of actions) {
    const rel = a.path.replace(/^\/+/, '');
    const full = isAbsolute(rel) ? rel : resolve(cwd, rel);
    if (a.type === 'ELIMINAR') {
      if (!dryRun && existsSync(full)) unlinkSync(full);
      results.push({ ok: true, path: rel, type: a.type });
      continue;
    }
    const dir = dirname(full);
    if (!dryRun) mkdirSync(dir, { recursive: true });
    const prev = existsSync(full) ? readFileSync(full, 'utf8') : null;
    if (!dryRun) writeFileSync(full, a.content, 'utf8');
    results.push({
      ok: true,
      path: rel,
      type: a.type,
      bytes: a.content.length,
      modified: prev !== null,
    });
  }
  return results;
}

export function runCommands(commands, cwd, { dryRun = false } = {}) {
  const results = [];
  for (const c of commands) {
    if (dryRun) {
      results.push({ ok: true, cmd: c.cmd, dryRun: true });
      continue;
    }
    try {
      const out = execSync(c.cmd, { cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 300_000 });
      results.push({ ok: true, cmd: c.cmd, output: out.slice(0, 500) });
    } catch (e) {
      results.push({ ok: false, cmd: c.cmd, error: e.stderr?.slice(0, 300) || e.message });
    }
  }
  return results;
}

export function summarizeExecution(actions, commands, actionResults, cmdResults) {
  const lines = [];
  if (actions.length) {
    lines.push(`📁 ${actionResults.filter((r) => r.ok).length}/${actions.length} archivo(s) aplicado(s)`);
    actionResults.forEach((r) => {
      lines.push(`  ${r.ok ? '✅' : '❌'} ${r.type} ${r.path}${r.bytes ? ` (${r.bytes} bytes)` : ''}`);
    });
  }
  if (commands.length) {
    lines.push(`⚙️ ${cmdResults.filter((r) => r.ok).length}/${commands.length} comando(s)`);
    cmdResults.forEach((r) => {
      lines.push(`  ${r.ok ? '✅' : '❌'} ${r.cmd}`);
    });
  }
  if (!actions.length && !commands.length) {
    lines.push('ℹ️ Sin bloques ACCION/COMANDO — solo respuesta de chat.');
  }
  return lines.join('\n');
}