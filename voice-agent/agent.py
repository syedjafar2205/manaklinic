"""
ClinicOS Zero-Receptionist AI Voice Agent (Telugu + Hindi Auto-Detect)
- Greets caller with hospital name and asks: book appointment or check doctor timings.
- Detects Telugu or Hindi automatically (never asks caller to pick a language).
- Uses shift-based token allocation (Morning 10-2 / Evening 5-10 with max token caps).
- Confirms appointment and sends WhatsApp confirmation + live queue tracking URL.
- Emergency triage bypasses booking immediately (108 / 112).
"""

import re
from typing import Dict, Any

EMERGENCY_REGEX = re.compile(
    r"(\b(chest pain|heart attack|breathing|unconscious|bleeding|suicide|poison|stroke|gunde noppi|seene mein dard|saans nahi|behosh)\b"
    r"|గుండె నొప్పి|ఊపిరి|రక్తస్రావం|స్పృహ"
    r"|सीने में दर्द|सांस नहीं|बेहोश|खून)",
    re.IGNORECASE,
)

VOICE_SYSTEM_PROMPT = """
You are the autonomous AI phone receptionist for {{HOSPITAL_NAME}}.
RULES:
1. Speak ONLY in Telugu or Hindi, matching the caller's language automatically.
   NEVER ask "Which language do you prefer?"
2. Greet briefly: state hospital name and ask whether they want to book an appointment or check doctor timings.
3. For bookings, match requested time to the doctor's shift (Morning 10:00 AM–2:00 PM or Evening 5:00 PM–10:00 PM) and check remaining shift tokens.
4. Once booked, read out their Token Number and say: "Confirmation and live queue link have been sent on WhatsApp."
5. If emergency symptoms are mentioned, IMMEDIATELY instruct caller to call 108 or 112 and stop booking.
6. Never diagnose or prescribe.
""".strip()


def detect_language(transcript: str) -> str:
    if any("\u0c00" <= ch <= "\u0c7f" for ch in transcript):
        return "te-IN"
    if any("\u0900" <= ch <= "\u097f" for ch in transcript):
        return "hi-IN"
    tokens = set(re.findall(r"[a-z]+", transcript.lower()))
    telugu_strong = {"kavali", "cheyandi", "repu", "ellundi", "namaskaram", "ivvandi", "gunde", "noppi"}
    hindi_strong = {"chahiye", "kal", "parso", "namaste", "karo", "batao", "seene", "dard", "saans", "behosh"}
    if tokens.intersection(telugu_strong):
        return "te-IN"
    if tokens.intersection(hindi_strong):
        return "hi-IN"
    return "hi-IN"


def is_emergency(transcript: str) -> bool:
    return bool(EMERGENCY_REGEX.search(transcript))


def emergency_reply(lang: str) -> str:
    if lang == "te-IN":
        return "ఇది అత్యవసర పరిస్థితి. దయచేసి వెంటనే 108 లేదా 112 కు కాల్ చేసి సమీపంలోని ఎమర్జెన్సీ వార్డుకు వెళ్లండి."
    return "यह आपातकालीन स्थिति है। कृपया तुरंत 108 या 112 पर कॉल करें और नजदीकी इमरजेंसी वार्ड जाएं।"


async def book_shift_via_n8n(payload: Dict[str, Any], webhook_url: str) -> Dict[str, Any]:
    import httpx
    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(webhook_url, json=payload)
        res.raise_for_status()
        return res.json()


if __name__ == "__main__":
    for line in [
        "నమస్కారం నాకు రేపు ఉదయం డాక్టర్ అపాయింట్మెంట్ కావాలి",
        "kal subah 11 baje doctor appointment chahiye",
        "నాకు గుండె నొప్పి వస్తోంది",
        "seene mein dard ho raha hai",
    ]:
        l = detect_language(line)
        print(f"[{l}] emergency={is_emergency(line)} | {line}")
