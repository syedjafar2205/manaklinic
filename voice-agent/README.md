# ClinicOS AI Voice Agent (Telugu + English Auto-Detect)

This folder hosts the **zero-receptionist AI phone agent** using open-source **Pipecat** + **Sarvam AI** (Telugu STT `Saaras` + TTS `Bulbul`) + **LiveKit** transport.

## Local Smoke Test (₹0, lightweight on M1 Air)
```bash
python3 agent.py
```

## Production Setup
1. Rent a compliant Indian `+91` virtual number from **Plivo** or **Exotel** and route inbound SIP/WebSocket audio to LiveKit Cloud Free (1,000 mins/mo) or self-hosted LiveKit on Oracle Cloud Always Free.
2. Set `SARVAM_API_KEY`, `LLM_API_KEY`, and `N8N_BOOK_URL` in `.env`.
3. Install `pipecat-ai[silero,sarvam,openai,livekit]` inside a Python 3.11+ venv on your VPS.
