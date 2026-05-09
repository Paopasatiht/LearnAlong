# LearnAlong

ดู YouTube ภาษาอังกฤษแล้วไม่รู้เรื่อง? **กด pause แค่ครั้งเดียว** — LearnAlong จะอธิบายคำศัพท์และบริบทเป็นภาษาไทยให้เลย

มี 2 โหมด:
- **📖 Vocab** — อธิบายคำยาก + สรุปความหมายประโยค + ตัวอย่างการใช้จริง
- **🎤 Rapper** — วิเคราะห์ rhyme scheme, flow, และเสนอบาร์ให้ลองเขียนเอง

---

## วิธีติดตั้ง

ต้องทำ 2 ส่วน: **Server (Python)** และ **Chrome Extension**

### ที่ต้องมีก่อน

- Python 3.10 ขึ้นไป
- Google Chrome (หรือ Chromium-based browser)
- OpenAI API key — สมัครได้ที่ [platform.openai.com](https://platform.openai.com)

---

### 1. Clone & ตั้งค่า

```bash
git clone https://github.com/Paopasatiht/LearnAlong.git
cd LearnAlong
```

---

### 2. ติดตั้ง Python server

```bash
cd server
pip install -r requirements.txt
```

สร้างไฟล์ `.env` ใน root ของโปรเจค:

```bash
cp .env.example .env
```

แล้วเปิดไฟล์ `.env` ใส่ API key ของตัวเอง:

```
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxx
```

รัน server:

```bash
python server.py
```

Server จะรันที่ `http://localhost:8765` — ทิ้งหน้าต่างนี้ไว้ให้มันรันตลอดที่ใช้งาน

---

### 3. ติดตั้ง Chrome Extension

1. เปิด Chrome แล้วไปที่ `chrome://extensions/`
2. เปิด **Developer mode** (มุมขวาบน)
3. คลิก **"Load unpacked"**
4. เลือกโฟลเดอร์ `extension/` ในโปรเจคนี้
5. Extension จะปรากฏขึ้นใน Chrome แล้ว

---

### 4. ใช้งาน

1. ตรวจสอบว่า Python server รันอยู่ (`python server.py`)
2. เปิด YouTube แล้วเปิดวิดีโอที่มี **subtitle ภาษาอังกฤษ** (เปิด CC ด้วย)
3. คลิกไอคอน LearnAlong บน toolbar แล้วกด toggle เปิด
4. เลือกโหมด Vocab หรือ Rapper
5. **กด pause** ตอนไหนก็ได้ที่อยากรู้ศัพท์ — card จะโผล่ขึ้นมาเอง
6. กด play เพื่อปิด card และเล่นต่อ

---

## โครงสร้างโปรเจค

```
LearnAlong/
├── extension/          # Chrome Extension files
│   ├── manifest.json
│   ├── background.js
│   ├── content_script.js
│   ├── popup.html
│   ├── popup.js
│   ├── styles.css
│   └── icon.png
├── server/             # Python FastAPI backend
│   ├── server.py
│   └── requirements.txt
├── .env.example        # Template สำหรับ API key
└── README.md
```

---

## หมายเหตุ

- Extension ต้องการ subtitle เปิดอยู่ใน YouTube ถึงจะทำงานได้
- ใช้ OpenAI `gpt-4o-mini` — ค่าใช้จ่ายต่ำมาก ประมาณ $0.01-0.02 ต่อการใช้งาน 1 ชั่วโมง
- ไฟล์ `.env` อย่า commit ขึ้น Git เด็ดขาด — มี `.gitignore` กันไว้ให้แล้ว
