#!/usr/bin/env python3
"""
Zero-dependency Gemini TTS script for Antigravity & Hermes skills.
Uses python standard library (urllib.request, json, struct, base64) - NO external 'google' module required.
Keys from GEMINI_API_KEY (+ GEMINI_API_KEY_2, _3 ... for quota failover). Model: gemini-3.1-flash-tts-preview only.
"""

import argparse
import base64
import json
import os
import re
import struct
import sys
import urllib.request

# Keys come ONLY from the environment (never write a key into a file):
#   GEMINI_API_KEY (required); GEMINI_API_KEY_2, GEMINI_API_KEY_3 ... (optional extra keys for more quota)
PRIMARY_KEYS = [v for k, v in sorted(os.environ.items()) if re.fullmatch(r"GEMINI_API_KEY_[0-9]+", k) and v]

TTS_MODELS = ["gemini-3.1-flash-tts-preview"]
# The 2.5 model voices Puck ~80 Hz lower (a different narrator): only with ALLOW_TTS_FALLBACK=1
if os.environ.get("ALLOW_TTS_FALLBACK") == "1":
    TTS_MODELS.append("gemini-2.5-flash-preview-tts")

def synthesize_speech(text, output_path, voice="Puck", profile="Casual fast-paced YouTuber", director_note=None, api_key=None):
    candidate_keys = []
    if api_key:
        candidate_keys.append(api_key)
    env_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if env_key and env_key not in candidate_keys:
        candidate_keys.append(env_key)
    for k in PRIMARY_KEYS:
        if k not in candidate_keys:
            candidate_keys.append(k)
    if not candidate_keys:
        sys.exit("No Gemini key: export GEMINI_API_KEY=... (a Google AI Studio key) and run again.")

    if not director_note:
        director_note = (
            "Casual, brisk, effortless everyday conversation, brisk and quick speaking pace, "
            "no theatrical pauses, speak naturally with subtle conversational inflection and "
            "quiet curiosity on key reveals, like an intelligent friend telling a fast, fascinating story."
        )

    prompt = f"""Read the following documentary narration text aloud.
Profile: {profile}
Director Note: {director_note}

Text:
{text}"""

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice
                    }
                }
            }
        }
    }

    last_error = None

    # Every key on the FIRST model before any fallback model (2026-10-28): the models voice the same speaker in
    # different registers (gemini-3.1-flash-tts reads Puck ~165-220 Hz, gemini-2.5-flash-tts ~110-130 Hz), so a
    # silent fallback changes the narrator. The old order (key 1 x every model, then key 2) did exactly that.
    for model in TTS_MODELS:
        for key_index, current_key in enumerate(candidate_keys, 1):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={current_key}"
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )

            try:
                with urllib.request.urlopen(req) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                    candidate = data.get("candidates", [{}])[0]
                    part = candidate.get("content", {}).get("parts", [{}])[0]
                    inline_data = part.get("inlineData", {})
                    audio_base64 = inline_data.get("data")
                    mime_type = inline_data.get("mimeType", "audio/wav")

                    if not audio_base64:
                        raise ValueError("No audio payload returned from Gemini API.")

                    raw_bytes = base64.b64decode(audio_base64)

                    rate = 24000
                    for param in mime_type.split(";"):
                        if "rate=" in param.lower():
                            try:
                                rate = int(param.split("=", 1)[1])
                            except (ValueError, IndexError):
                                pass

                    data_size = len(raw_bytes)
                    header = struct.pack(
                        "<4sI4s4sIHHIIHH4sI",
                        b"RIFF",
                        36 + data_size,
                        b"WAVE",
                        b"fmt ",
                        16,
                        1,
                        1,
                        rate,
                        rate * 2,
                        2,
                        16,
                        b"data",
                        data_size,
                    )

                    if not output_path.endswith(".wav"):
                        output_path += ".wav"

                    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
                    with open(output_path, "wb") as f:
                        f.write(header + raw_bytes)

                    if model != TTS_MODELS[0]:
                        print(f"WARNING: fell back to {model}; this model voices the speaker differently (register/timbre). Don't mix it with {TTS_MODELS[0]} takes in one video.", file=sys.stderr)
                    print(f"SUCCESS: Audio generated using Key {key_index} ({model}) and saved to {output_path}")
                    return output_path

            except urllib.error.HTTPError as e:
                err_body = e.read().decode("utf-8", errors="ignore")
                last_error = f"HTTP Error {e.code} on Key {key_index} ({model}): {err_body}"
                if e.code == 429 or "RESOURCE_EXHAUSTED" in err_body:
                    print(f"Quota exceeded on Key {key_index} ({model}). Trying next available key/model fallback...", file=sys.stderr)
                    continue
                else:
                    print(f"API Error on Key {key_index} ({model}): {err_body}", file=sys.stderr)
                    continue
            except Exception as e:
                last_error = f"Exception on Key {key_index} ({model}): {e}"
                continue

    print(f"All API keys and models exhausted. Last error: {last_error}", file=sys.stderr)
    sys.exit(1)

def main():
    parser = argparse.ArgumentParser(description="Zero-dependency Gemini TTS synthesis script with dual-key auto-failover")
    parser.add_argument("--text", type=str, help="Text string to synthesize")
    parser.add_argument("--file", type=str, help="Path to input text or markdown file")
    parser.add_argument("--output", type=str, default="speech.wav", help="Output filename")
    parser.add_argument("--voice", type=str, default="Puck", help="Voice name: Charon, Puck, Kore, Fenrir, Aoede, Ursa")
    parser.add_argument("--profile", type=str, default="Casual fast-paced YouTuber", help="Audio profile description")
    parser.add_argument("--director-note", type=str, default=None, help="Director note instructions")
    parser.add_argument("--key", type=str, default=None, help="Optional specific Gemini API key override")

    args = parser.parse_args()

    text_content = args.text
    if args.file:
        if os.path.exists(args.file):
            with open(args.file, "r", encoding="utf-8") as f:
                text_content = f.read().strip()
        else:
            print(f"Error: File '{args.file}' not found.", file=sys.stderr)
            sys.exit(1)

    if not text_content:
        print("Error: No text provided. Use --text or --file.", file=sys.stderr)
        sys.exit(1)

    synthesize_speech(
        text=text_content,
        output_path=args.output,
        voice=args.voice,
        profile=args.profile,
        director_note=args.director_note,
        api_key=args.key
    )

if __name__ == "__main__":
    main()
