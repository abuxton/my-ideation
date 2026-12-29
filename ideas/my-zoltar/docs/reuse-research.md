# What we reuse (research, 2026-12-16)

## Existing fortune-teller builds (ideas, not code to fork)
- [Voltara](https://www.hackster.io/news/kevin-mcaleer-s-voltara-is-a-pint-sized-raspberry-pi-powered-zoltar-fortune-teller-replica-ddc65cfc568d): Pi 4 mini cabinet, button + thermal printer, Unix `fortune`. Cabinet/printer ideas.
- [The Oracle](https://github.com/MellowYell/TheOracle): coin-op, ChatGPT horoscope, thermal printer. Printer code.
- [Death fortune-teller](https://github.com/copperdogma/death-fortune-teller): ESP32 animatronic with jaw synced to audio. Animated-head ideas.

## Brain options
- Home Assistant Assist + [Anthropic integration](https://home-assistant.io/integrations/anthropic): persona via Instructions, device control. No long-term memory.
- [Pipecat](https://github.com/pipecat-ai/pipecat): Python voice-agent framework, supports Claude, Whisper, Piper, mem0. **Chosen for the brain.**
- [Project Fronkensteen](https://github.com/mmadalone/Project_Fronkensteen): multi-persona HA setup on a Pi 5. Ideas only.
- [JARVIS memory proxy](https://github.com/zero-bash/jarvis): good memory design (pgvector, fact types, speaker-aware). Ideas only.
- Skipped: Willow (main repo gone), wyoming-satellite (archived), OpenVoiceOS (heavier than needed).

## Speech
- Wake word: [openWakeWord](https://github.com/dscripka/openWakeWord) / [microWakeWord](https://github.com/OHF-Voice/micro-wake-word). "Zoltar" is 2 syllables; "Oh great Zoltar" may be more reliable.
- STT: [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [RealtimeSTT](https://github.com/KoljaB/RealtimeSTT).
- TTS: [Piper](https://github.com/OHF-Voice/piper1-gpl); ElevenLabs for a bigger voice.
- Memory: [mem0](https://github.com/mem0ai/mem0) or [Letta](https://github.com/letta-ai/letta), or a simple SQLite store.

## Home Assistant theatrics
- Lights: `light.turn_on` with transitions; [WLED](https://github.com/wled/WLED) for flicker effects.
- Sound: [Music Assistant](https://github.com/music-assistant/server) or `media_player.play_media`.
- Approach: mmWave sensor → [`assist_satellite.start_conversation`](https://www.home-assistant.io/actions/assist_satellite.start_conversation/).
- Listening light: satellite listening/processing triggers.
- Brain → HA: REST/WebSocket API or HA's [MCP server](https://home-assistant.io/integrations/mcp_server/).
- Presence: [Everything Presence Lite](https://github.com/EverythingSmartHome/everything-presence-lite), Aqara FP2, or LD2410 + ESP32.
- Satellites: [linux-voice-assistant](https://github.com/OHF-Voice/linux-voice-assistant) on a Pi, or [Satellite1](https://github.com/FutureProofHomes/Satellite1-ESPHome).

## Gaps we build
1. Zoltar persona
2. Long-term memory of guests, fortunes and snippets
3. Ambient eavesdropping sidecar (with visible listening light)
4. Brain ↔ Home Assistant glue
5. Booth extras: jaw-sync head, fortune-card printer
