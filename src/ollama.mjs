/**
 * Cliente Ollama — streaming compatible con Grok Build
 */

export async function listModels(baseUrl) {
  const res = await fetch(`${baseUrl}/api/tags`);
  if (!res.ok) throw new Error(`Ollama no responde en ${baseUrl}`);
  const data = await res.json();
  return (data.models ?? []).map((m) => m.name);
}

export async function chatStream({ baseUrl, model, messages, onToken }) {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Ollama error ${res.status}: ${err.slice(0, 200)}`);
  }

  let full = '';
  const reader = res.body.getReader();
  const dec = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const line of dec.decode(value, { stream: true }).split('\n').filter(Boolean)) {
      try {
        const j = JSON.parse(line);
        if (j.message?.content) {
          full += j.message.content;
          onToken?.(j.message.content);
        }
        if (j.done) return full;
      } catch { /* línea parcial */ }
    }
  }
  return full;
}

export async function checkOllama(baseUrl) {
  try {
    await listModels(baseUrl);
    return true;
  } catch {
    return false;
  }
}