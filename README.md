# Grok Build CLI

Ayudante de IA en **terminal** con **Ollama** — misma personalidad y prompts que [Local Copilot](https://github.com/pilahito/ollama-copilot-vscode), interfaz 100% en **español**.

Para cuando no tienes el asistente en el IDE: crea bots, webs, APIs y proyectos desde la consola.

## Requisitos

- Node.js 18+
- [Ollama](https://ollama.com) en marcha (`ollama serve`)
- Modelo recomendado: `ollama pull qwen2.5-coder:14b`

## Instalación

```bash
git clone https://github.com/pilahito/grok-build-cli.git
cd grok-build-cli
npm link
```

## Uso

```bash
# Modo interactivo (Chat por defecto)
grok-build

# Una pregunta rápida
grok-build "¿Cómo estructuro un bot Discord con música?"

# Modo agente — escribe archivos y ejecuta comandos
grok-build --modo agente "Crea public/index.html para web animalista futurista"

# Modo profesor
grok-build --modo profesor "Explícame discord.js slash commands"
```

### Comandos dentro del chat

| Comando | Descripción |
|---------|-------------|
| `/modo chat\|profesor\|agente` | Cambiar modo |
| `/modelo qwen2.5-coder:14b` | Cambiar modelo |
| `/carpeta ~/mi-proyecto` | Carpeta de trabajo (agente) |
| `/limpiar` | Borrar historial |
| `/ayuda` | Ayuda |
| `/salir` | Salir |

## Modos

- **Chat** — conversación, no modifica archivos
- **Profesor** — enseña paso a paso (misma estructura que Local Copilot)
- **Agente** — parsea `ACCION:` y `COMANDO:` como la extensión VS Code y aplica cambios en disco

## Configuración

`~/.grok-build/config.json`:

```json
{
  "ollamaUrl": "http://127.0.0.1:11434",
  "model": "qwen2.5-coder:14b",
  "mode": "chat",
  "cwd": "/home/tu/proyecto",
  "autonomy": true
}
```

## Prompts

Los system prompts están sincronizados con Local Copilot:

- Web animalista futurista (Pilahito)
- Bots profesionales / Nekotina
- APIs gratis (memes, anime, trivia…)
- Permiso de autonomía del usuario

Actualizar desde la extensión: `npm run sync-prompts`

## Autor

**DavidPilahito7** ([@pilahito](https://github.com/pilahito)) — MIT License