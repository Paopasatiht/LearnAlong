from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
import os
import json
from pathlib import Path
from dotenv import load_dotenv

# Load .env from server/ first, then fall back to project root
load_dotenv(Path(__file__).parent / '.env')
load_dotenv(Path(__file__).parent.parent / '.env')

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


class AnalyzeRequest(BaseModel):
    subtitle: str
    transcript: str = ""
    video_title: str
    timestamp: int
    mode: str = "vocab"


SYSTEM_PROMPT = """You are a friendly English vocab teacher for a Thai person learning English by watching YouTube videos.

Your job has two parts:
1. สอนคำศัพท์ที่น่าสนใจหรือยากในประโยค — อธิบายให้เข้าใจจริง ไม่ใช่แค่แปล
2. สรุปความหมายของประโยคในบริบทของ video

Rules:
- words: เลือกเฉพาะคำที่น่าเรียน (ไม่ธรรมดา, มีความหมายเชิงลึก, หรือใช้บ่อยในชีวิตจริง)
  - "thai": คำแปลสั้น ๆ
  - "definition": อธิบายเป็นภาษาไทยว่าคำนี้หมายถึงอะไรจริง ๆ ในบริบทนี้ ไม่เกิน 2 บรรทัด
- explanation: สรุปว่าประโยคนี้หมายความว่าอะไรในบริบทของ video — ภาษาไทย เป็นกันเอง
- speaking_examples: 2-3 ประโยคภาษาอังกฤษที่คนทั่วไปใช้จริง ถ้าอยากพูดคำเหล่านี้เอง
  แต่ละ item เป็น object: { "en": "...", "th": "..." }
- ถ้าไม่มีคำยาก ให้ words เป็น [] แต่ยังต้องเขียน explanation และ speaking_examples เสมอ
- Tone: เป็นกันเอง ไม่เป็นทางการ

IMPORTANT: Respond ONLY with valid JSON, no markdown, no preamble.

Response format:
{
  "words": [
    {
      "word": "capitalize",
      "thai": "ฉวยโอกาส",
      "definition": "ใช้ประโยชน์จากสถานการณ์ให้เป็นประโยชน์กับตัวเอง — ไม่ได้แค่แปลว่าตัวพิมพ์ใหญ่"
    }
  ],
  "explanation": "ผู้พูดกำลังบอกว่า...",
  "speaking_examples": [
    { "en": "We need to capitalize on this opportunity.", "th": "เราต้องฉวยโอกาสนี้ไว้" },
    { "en": "She capitalized on her experience to get the job.", "th": "เธอใช้ประสบการณ์ของตัวเองให้เป็นประโยชน์จนได้งาน" }
  ]
}"""


RAPPER_PROMPT = """You are a hip-hop flow analyst helping a Thai person understand rap lyrics and write their own bars.

Analyze the given lyric line for:
1. Rhyme scheme — label end sounds as A, B, C etc. (e.g. AABB, ABAB)
2. Rhyme groups — group the rhyming words by sound, assign each group a distinct hex color
3. Flow notes — อธิบายเป็นภาษาไทยว่า rapper เล่น rhyme แบบไหน เช่น multi-syllable, internal rhyme, assonance, double entendre
4. your_bars — เสนอ 3 บาร์ภาษาอังกฤษที่ "บิด" จากบาร์นี้ โดยรักษา rhyme scheme เดิมไว้ แต่เปลี่ยน idea ใหม่ (ไม่ต้องแปลไทย)

IMPORTANT: Respond ONLY with valid JSON, no markdown, no preamble.

Response format:
{
  "rhyme_scheme": "AABB",
  "rhyme_groups": [
    { "words": ["night", "right"], "color": "#f47920" },
    { "words": ["low", "flow"], "color": "#3498db" }
  ],
  "flow_notes": "บาร์นี้ใช้ end rhyme แบบ AABB ง่าย ๆ แต่มี internal rhyme ซ่อนอยู่ตรง...",
  "your_bars": [
    "I stay focused, never lost inside the noise",
    "Built my empire starting from a single choice"
  ]
}"""


@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    context_block = ""
    if req.transcript.strip():
        context_block = f"\nTranscript so far:\n{req.transcript}\n"

    if req.mode == "rapper":
        system_prompt = RAPPER_PROMPT
        user_message = f"""Song/Video: "{req.video_title}"{context_block}
Lyric line at {req.timestamp}s: "{req.subtitle}"

Analyze this bar."""
    else:
        system_prompt = SYSTEM_PROMPT
        user_message = f"""Video: "{req.video_title}"{context_block}
Current subtitle at {req.timestamp}s: "{req.subtitle}"

Please explain any difficult vocabulary in this subtitle, using the transcript above as context."""

    message = client.chat.completions.create(
        model="gpt-4o-mini",
        max_tokens=700,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    )

    raw = message.choices[0].message.content.strip()
    # Strip markdown code fences if model wraps response in ```json ... ```
    if raw.startswith("```"):
        raw = raw.split("```", 2)[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()
    data = json.loads(raw)
    return data


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8765)
