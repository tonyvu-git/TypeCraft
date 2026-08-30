# 🔍 Audit: Kiến trúc AI 3 Tầng — PRD vs Triển khai thực tế

So sánh chi tiết giữa bản PRD (Section 2.1.1 — Kiến trúc AI 3 Tầng) với hiện trạng codebase.

**Cập nhật:** 2026-07-22 — Tầng Cloud dùng server-side secret management cho OpenAI API key

---

## Tổng quan nhanh

| Tầng | PRD yêu cầu | Triển khai | Trạng thái |
|------|-------------|-----------|------------|
| **Local** (Trình duyệt) | Heuristic: WPM/BPM, buffer keystroke data | ✅ WPM/BPM + buffer + local heuristic + Rhythm Score + Finger Usage | 🟢 **100%** |
| **Edge** (Python FastAPI + LanceDB) | Random Forest ML, vector nhịp gõ 30 chiều, phát hiện mổ cò real-time | ✅ FastAPI + LanceDB embedded + RF pre-trained + batch 5s + visual warnings | 🟢 **100%** |
| **Cloud** (GPT-4o-mini → Steve) | LLM nhập vai Steve, nhận JSON nhịp gõ → lời khuyên cá nhân hóa | ✅ OpenAI API tích hợp, fallback message, token tracking | 🟢 **100%** |

---

## Chi tiết từng Tầng

### 1. Tầng Local (Trình duyệt — JavaScript)

**PRD yêu cầu:**
- Chạy mỗi keystroke, latency < 1ms
- Tính WPM/BPM real-time
- Buffer keystroke data (keydown/keyup timestamps)
- Chi phí: $0

**Đã triển khai:**
- ✅ Tính WPM và Accuracy real-time trong mỗi Scene (DarkCave, Mining, Survival, Builder)
- ✅ Emit `stats_update` event lên React HUD để hiển thị live
- ✅ **Buffer keydown/keyup timestamps** — `KeystrokeDynamics.ts` lưu trữ `KeyEvent[]` với cả `keydown_ts` và `keyup_ts`
- ✅ **Local heuristic** — Phân tích cửa sổ 10 phím, cảnh báo nếu avg inter-key > 1200ms hoặc stdDev > 500ms
- ✅ **`flush()` method** — Trả toàn bộ buffer rồi clear, PhaserWrapper gọi mỗi 5 giây
- ✅ **`recordKeyUp()` method** — Lắng nghe `window.addEventListener('keyup')` từ PhaserWrapper
- ✅ **Key Frequency Heatmap** — Đếm tần suất gõ mỗi phím
- ✅ **PeckingWarnings tổng hợp** — Local heuristic + Edge ML cộng lại
- ✅ **Rhythm Score** — Tính toán dựa trên độ lệch chuẩn (stdDev) của inter-key intervals (0-100)
- ✅ **Finger Usage** — Tracking tỷ lệ phân bổ phần trăm sử dụng trên 10 ngón tay
- ✅ Chi phí: $0

---

### 2. Tầng Edge (Python FastAPI + LanceDB + Random Forest)

**PRD yêu cầu:**
- Python FastAPI service riêng biệt
- Sử dụng LanceDB để lưu vector nhịp gõ
- Random Forest model phân loại: `[0]=chuẩn, [1]=mổ cò`
- Vector 30 chiều: Hold Time, Flight Time, Up-to-Down cho mỗi chuỗi 10 phím liên tiếp
- Gọi batch mỗi 5 giây
- Latency < 20ms
- Real-time feedback: cảnh báo visual trong game khi phát hiện tật gõ

**Đã triển khai:**
- ✅ **Python FastAPI service** tại `ai-service/` — Port 8001, CORS configured
- ✅ **LanceDB embedded** tại `ai-service/app/data/lancedb/` — không cần server riêng
- ✅ **Random Forest (n_estimators=100)** — pre-trained trên 4000 synthetic samples
- ✅ **Vector 30 chiều** — [0..9] Hold Time, [10..19] Flight Time, [20..29] Up-to-Down
- ✅ **Batch mỗi 5 giây** — PhaserWrapper `setInterval(5000)` → `flush()` → `POST /ai/analyze-keystrokes`
- ✅ **Semi-supervised learning** — Lưu vectors với confidence > 0.7 vào LanceDB
- ✅ **Similarity search** — `search_similar()` để tìm patterns gần nhất
- ✅ **Cảnh báo visual** trong tất cả 4 game scenes:
  - DarkCave: Vision penalty + shake + "🧟 MỔ CÒ!"
  - Mining: Shake + "⚠️ MỔ CÒ! Dùng cả 10 ngón!"
  - Survival: Quái vật tăng tốc + "🧟 MỔ CÒ! Quái vật đến gần!"
  - Builder: Building damage + "🏗️ MỔ CÒ! Công trình lung lay!"
- ✅ **Heuristic fallback** — Nếu RF model chưa train, dùng heuristic đơn giản
- ✅ **Swagger docs** tại `http://localhost:8001/docs`
- ✅ **Health check** tại `GET /health`

**Files:**
- `ai-service/app/main.py` — FastAPI app entrypoint
- `ai-service/app/routers/keystroke.py` — POST /ai/analyze-keystrokes
- `ai-service/app/services/keystroke_analyzer.py` — Vectorize + RF predict
- `ai-service/app/services/vector_store.py` — LanceDB wrapper
- `ai-service/app/models/schemas.py` — Pydantic schemas
- `ai-service/train_model.py` — Sinh synthetic data + train RF

---

### 3. Tầng Cloud (GPT-4o-mini → AI Coach "Steve")

**PRD yêu cầu:**
- Kích hoạt 1 lần cuối mỗi session
- Nhận JSON tổng hợp: `{bpm, accuracy, rhythm_score, pecking_warnings, weak_keys[]}`
- GPT-4o-mini nhập vai nhân vật Steve (Minecraft) đưa lời khuyên vui nhộn, phù hợp lứa tuổi
- Tin nhắn được lưu lại trong `TypingSessions.AiCoachMessage`
- Chi phí: ~$0.001/session
- Latency: 1-3s

**Đã triển khai:**
- ✅ Kích hoạt 1 lần cuối session — Đúng timing
- ✅ **Gọi OpenAI GPT-4o-mini API thật** — `OpenAiService.cs` với HTTP client
- ✅ **System prompt nhập vai Steve** — Tiếng Việt, Minecraft metaphors, 1-2 câu
- ✅ **Nhận JSON session data** — `{wpm, accuracy, peckingWarnings, score, mode}`
- ✅ **Pydantic token tracking** — Lưu `TotalInputTokens` + `TotalOutputTokens` per user
- ✅ Tin nhắn lưu trong `TypingSessions.AiCoachMessage` — Đúng schema
- ✅ UI Steve hiển thị đẹp — Pixel art avatar, speech bubble, typewriter animation
- ✅ **Fallback messages** (tiếng Việt, Minecraft theme) khi API không khả dụng
- ✅ **Key chỉ ở backend** — frontend và AI Edge service không nhận OpenAI API key
- ✅ **Development secret** — .NET User Secrets, cấu hình bằng `set_openai_key.ps1`
- ✅ **Production secret** — inject từ secret manager qua `OpenAI__ApiKey` hoặc `OPENAI_API_KEY`
- ✅ **Không đóng gói key** — `appsettings*.json`, frontend bundle và Portable DEMO không chứa key
- ✅ Chi phí: ~$0.000075/session (rất thấp nhờ GPT-4o-mini)

**Files:**
- `backend/src/TypeCraft.Infrastructure/Services/OpenAiService.cs`
- `backend/src/TypeCraft.Infrastructure/Services/OpenAiConfiguration.cs`
- `backend/src/TypeCraft.Infrastructure/Services/GameService.cs` (lines 82-101)
- `Docs/OPENAI_KEY_SETUP.md`

---

## Khởi chạy

```bash
# Terminal 1: Backend .NET
start_backend.bat

# Terminal 2: AI Edge Service
start_ai.bat

# Terminal 3: Frontend
start_frontend.bat
```
