# my-zoltar 🔮

A listening, remembering fortune-teller. Zoltar talks with Claude, hears you when you walk up or say his name, remembers guests and past fortunes, and sometimes works overheard bits of conversation into his predictions. It starts on a laptop and grows into a physical booth.

## Plan

1. **Brain on a laptop.** Zoltar persona on Claude, speech in and out, a "Zoltar" wake word, and memory of guests, fortunes and overheard snippets.
2. **Hardware.** Move the brain onto a Raspberry Pi 5 with a far-field mic array, a speaker and a presence sensor.
3. **Home mode.** Ambient listening plus Home Assistant for lights, sounds and presence triggers, with a visible "listening" light.
4. **The booth.** Cabinet, lights, an animated head, maybe a fortune-card printer.

## Building blocks

See [docs/reuse-research.md](docs/reuse-research.md) for what we reuse and what we build.

- Brain: Python with [Pipecat](https://github.com/pipecat-ai/pipecat) + Claude, local Whisper speech-to-text, Piper voice
- Wake word: custom "Zoltar" model with [openWakeWord](https://github.com/dscripka/openWakeWord)
- Stage manager: [Home Assistant](https://www.home-assistant.io/) for lights, sounds and presence
- Memory and eavesdropping: our own code

## Status

Planning. Nothing to run yet.
