# 🎮 TypeCraft — Minecraft-Themed Gamified Typing Learning Platform

> **Học gõ phím 10 ngón & tiếng Việt Telex chuẩn qua cơ chế game Minecraft**  
> Kết hợp công nghệ đồ họa game Phaser 3, kiến trúc Clean Architecture .NET 8, và AI Edge Microservice phân tích động lực học gõ phím (Keystroke Dynamics).

---

## 🌟 Tính Năng Nổi Bật

- ⛏️ **4 Chế Độ Chơi Đậm Chất Minecraft**:
  - **Dark Cave / Builder**: Luyện các hàng phím cơ bản, khai thác tài nguyên và xây dựng thế giới khối vuông.
  - **Layered Mining**: Đào sâu qua các tầng địa chất (Than, Sắt, Vàng, Kim Cương, Netherite) bằng nhịp gõ chuẩn xác.
  - **Crafting Survival**: Chiến đấu sinh tồn trước Zombie, Skeleton, Creeper; gõ để né đòn và chế tạo trang bị.
  - **Enchanting Table**: Thử thách từ vựng nâng cao, mở khóa bùa phép tăng tốc độ và sức mạnh.
- 🇻🇳 **Bộ Gõ Tiếng Việt Telex Tích Hợp (In-Game Telex Engine)**:
  - Tích hợp sẵn engine xử lý dấu tiếng Việt chuẩn Telex ngay trong game.
  - Hệ thống **Input Method Guard**: Tự phát hiện xung đột khi người dùng bật Unikey/EVKey song song và đưa ra hướng dẫn điều chỉnh trực quan.
- 🤖 **Kiến Trúc AI 3 Tầng**:
  - **Tầng 1 (Client)**: Thu thập vector động lực học gõ phím (Hold Time, Flight Time, Phím yếu, Nhịp gõ).
  - **Tầng 2 (Edge Microservice - Python)**: Random Forest Classifier phân tích vector 30 chiều thời gian thực, phát hiện tật gõ "mổ cò" (hunt-and-peck) và lưu trữ vector vào **LanceDB**.
  - **Tầng 3 (Cloud LLM - OpenAI gpt-4o-mini)**: Huấn luyện viên ảo **AI Coach Steve** nhận xét, phân tích điểm yếu và động viên sau mỗi màn chơi.
- 🎒 **Hệ Thống RPG & Kinh Tế Hoàn Chỉnh**:
  - Túi đồ cá nhân (Inventory) với mô hình nhân vật Steve 3D tương tác xoay 360°.
  - Bàn chế tạo (Crafting Table 3x3) với công thức chuẩn Minecraft.
  - Cửa hàng (Shop), hệ thống độ bền công cụ (Pickaxe, Sword Durability), thuốc tăng XP (XP Boost Potions).
- 🏫 **Quản Trị Trường Học Multi-Tenant (Admin Portal)**:
  - Quản lý đa trường/cơ sở (Tenants), lớp học, giáo viên và học sinh.
  - Bảng điều khiển phân tích chi tiết tốc độ (WPM), độ chính xác (Accuracy), tiến độ và cảnh báo mổ cò theo thời gian thực.

---

## 🏗️ Kiến Trúc Hệ Thống

```
┌───────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                         │
│  ┌─────────────────────────────┐ ┌──────────────────────────┐ │
│  │    Game Client (Vite/React) │ │ Admin Portal (Vite/React)│ │
│  │   Phaser 3 Engine + Telex   │ │  Management Dashboard    │ │
│  │       Port: 5173            │ │       Port: 5174         │ │
│  └──────────────┬──────────────┘ └────────────┬─────────────┘ │
└─────────────────┼─────────────────────────────┼───────────────┘
                  │                             │
                  ▼                             ▼
┌───────────────────────────────────────────────────────────────┐
│                    BACKEND CORE (.NET 8 Web API)              │
│  - Clean Architecture (Domain, Application, Infrastructure,   │
│    API Controllers, JWT Auth, Multi-Tenant Filter)            │
│  - SQLite Database (typecraft.db) + EF Core Migrations         │
│  - OpenAI Service (AI Coach Steve via gpt-4o-mini)            │
│  - Serves Single-Page App (SPA) via wwwroot in Production     │
│  - Port: 5000                                                 │
└───────────────────────────────┬───────────────────────────────┘
                                │ (Keystroke telemetry)
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                 AI EDGE SERVICE (Python FastAPI)              │
│  - Vectorizer (30-dim Keystroke Dynamics)                     │
│  - Random Forest Classifier (Hunt-and-peck detector)          │
│  - LanceDB (Embedded Vector Store)                            │
│  - Port: 8001                                                 │
└───────────────────────────────────────────────────────────────┘
```

---

## 💻 Yêu Cầu Môi Trường (Prerequisites)

- **Node.js**: Phiên bản `>= 18.x` (khuyến nghị `20.x LTS`)
- **.NET SDK**: Phiên bản `8.0` trở lên
- **Python**: Phiên bản `>= 3.10` (cho AI Edge Service)
- *(Tùy chọn)* **Docker & Docker Compose** (nếu chạy container hóa)

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Nhanh

### Cách 1: Khởi động bằng Scripts (Khuyến nghị trên Windows)

1. **Khởi chạy Backend (.NET 8)**:
   ```cmd
   start_backend.bat
   ```
   *Backend khởi chạy tại `http://localhost:5000` (Swagger UI: `http://localhost:5000/swagger`). Tự động khởi tạo database và nạp dữ liệu mẫu.*

2. **Khởi chạy Frontend (Game + Admin Portal)**:
   ```cmd
   start_frontend.bat
   ```
   - **Game Client**: `http://localhost:5173`
   - **Admin Portal**: `http://localhost:5174`

3. **(Tùy chọn) Khởi chạy AI Edge Microservice**:
   ```cmd
   start_ai.bat
   ```
   *Khởi tạo venv, cài đặt dependencies, huấn luyện model nếu chưa có và chạy FastAPI tại `http://localhost:8001`.*

---

### Cách 2: Chạy Thủ Công (Cross-Platform: Windows / macOS / Linux)

#### 1. Backend
```bash
cd backend/src/TypeCraft.API
dotnet restore
dotnet run
```

#### 2. Game Frontend
```bash
cd frontend
npm install
npm run dev
```

#### 3. Admin Frontend
```bash
cd admin-frontend
npm install
npm run dev
```

#### 4. AI Edge Service
```bash
cd ai-service
python -m venv venv
# Trên Windows: venv\Scripts\activate | Trên Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
python train_model.py
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

---

### Cách 3: Chạy Bằng Docker

TypeCraft hỗ trợ đóng gói toàn bộ Backend + Frontend thành 1 Docker image duy nhất (Multi-stage build):

```bash
docker compose up --build
```
Truy cập ứng dụng ngay tại: `http://localhost:8080`.

---

## 🔑 Tài Khoản Mặc Định (Demo Accounts)

Hệ thống đã nạp sẵn dữ liệu mẫu trong SQLite, bạn có thể đăng nhập ngay:

| Vai trò (Role) | Tên đăng nhập | Mật khẩu | Phạm vi quyền hạn |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin` | `admin123` | Quản trị toàn hệ thống, tạo Tenant, cấu hình toàn cục |
| **Tenant Admin** (Giáo viên) | `teacher1` | `password123` | Quản lý học sinh, bài học, xem báo cáo phân tích |
| **Student** (Học sinh) | `student1` | `password123` | Chơi game, luyện gõ phím, mua đồ, tích lũy XP & Vàng |

---

## ⚙️ Cấu Hình OpenAI API Key (Cho AI Coach Steve)

Để kích hoạt tính năng nhận xét AI Coach Steve sau mỗi bài gõ:
- **Trên Windows PowerShell**:
  ```powershell
  .\set_openai_key.ps1
  ```
  *(Script sẽ lưu key an toàn vào .NET User Secrets mà không lưu văn bản thuần trên file code).*
- Hoặc cấu hình biến môi trường:
  ```bash
  export OpenAI__ApiKey="sk-..."
  ```
- Chi tiết hướng dẫn xem tại: [`Docs/OPENAI_KEY_SETUP.md`](Docs/OPENAI_KEY_SETUP.md).

---

## 📂 Cấu Trúc Thư Mục Dự Án

```
TypeCraft/
├── frontend/               # Ứng dụng Game Client (React + Vite + Phaser 3 + Redux)
├── admin-frontend/         # Cổng thông tin quản trị viên / giáo viên (React + Vite)
├── backend/                # Nền tảng Backend .NET 8 (Clean Architecture)
│   ├── src/
│   │   ├── TypeCraft.Domain/           # Entities, Enums, Domain Interfaces
│   │   ├── TypeCraft.Application/      # DTOs, Business Services Interfaces
│   │   ├── TypeCraft.Infrastructure/   # EF Core DbContext, Migrations, External APIs
│   │   └── TypeCraft.API/              # Web API Controllers, Middlewares, Static Files
│   └── TypeCraft.sln
├── ai-service/             # Python FastAPI Microservice (Random Forest + LanceDB)
├── Docs/                   # Tài liệu chi tiết dự án
│   ├── PRD_Final.md                    # Bản mô tả yêu cầu sản phẩm
│   ├── SystemDesign.md                 # Thiết kế kiến trúc tổng thể
│   ├── DEPLOY_GUIDE.md                 # Cẩm nang triển khai cloud (Render/Vercel/Docker)
│   ├── OPENAI_KEY_SETUP.md             # Hướng dẫn thiết lập OpenAI API Key
│   ├── ai_architecture_audit.md        # Thẩm định kiến trúc AI 3 tầng
│   └── economy_analysis.md             # Phân tích bài toán kinh tế & cân bằng game
├── build_web.bat           # Script đóng gói Web All-in-One (publish_web)
├── Dockerfile              # Multi-stage Docker build
├── docker-compose.yml      # Docker Compose orchestration
└── README.md
```

---

## 🧪 Kiểm Thử & Đóng Gói (Build & Verification)

- **Kiểm tra biên dịch toàn bộ**:
  ```cmd
  test.bat
  ```
- **Đóng gói Web Production**:
  ```cmd
  build_web.bat
  ```
  *(Đóng gói Frontend vào `wwwroot` của .NET 8 API và xuất ra thư mục `publish_web/` sẵn sàng chạy độc lập).*

---

## 📄 Giấy Phép (License)

Dự án này được phát triển cho mục đích giáo dục và nghiên cứu công nghệ giáo dục (EdTech).
Mọi thắc mắc vui lòng tham khảo [`Docs/PRD_Final.md`](Docs/PRD_Final.md) và [`Docs/SystemDesign.md`](Docs/SystemDesign.md).
