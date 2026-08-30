# Hướng Dẫn Triển Khai TypeCraft Lên Web (Deployment Guide)

Tài liệu này hướng dẫn chi tiết các cách đưa ứng dụng TypeCraft lên môi trường Web từ miễn phí (Free Tier) đến máy chủ riêng (VPS/Cloud).

---

## Mục lục
1. [Cách 1: Triển khai All-in-One bằng Docker trên Render.com (Khuyến nghị - Miễn phí)](#cách-1-triển-khai-all-in-one-bằng-docker-trên-rendercom-khuyến-nghị---miễn-phí)
2. [Cách 2: Triển khai trên Railway.app](#cách-2-triển-khai-trên-railwayapp)
3. [Cách 3: Triển khai trên Fly.io](#cách-3-triển-khai-trên-flyio)
4. [Cách 4: Triển khai Tách biệt (Vercel Frontend + Render/Railway Backend)](#cách-4-triển-khai-tách-biệt-vercel-frontend--backend)
5. [Cách 5: Triển khai trên VPS Ubuntu / Linux Server](#cách-5-triển-khai-trên-vps-ubuntu--linux-server)
6. [Tài khoản Mặc định & Cấu hình AI](#tài-khoản-mặc-định--cấu-hình-ai)

---

## Cách 1: Triển khai All-in-One bằng Docker trên Render.com (Khuyến nghị - Miễn phí)

Render hỗ trợ build và deploy từ `Dockerfile` hoàn toàn tự động chỉ với việc kết nối Git repository.

### Các bước thực hiện:
1. **Đẩy mã nguồn lên GitHub/GitLab**:
   ```bash
   git add .
   git commit -m "feat: simplify config for web deployment"
   git push origin main
   ```
2. **Tạo Web Service trên Render**:
   - Truy cập [dashboard.render.com](https://dashboard.render.com/) -> Đăng nhập.
   - Nhấn **New +** -> Chọn **Web Service**.
   - Chọn repository **TypeCraft** của bạn.
3. **Cấu hình Web Service**:
   - **Name**: `typecraft-game` (hoặc tên tùy thích).
   - **Language / Environment**: Chọn **Docker** (Render sẽ tự động đọc file `Dockerfile` ở thư mục gốc).
   - **Region**: Singapore (gần Việt Nam nhất, độ trễ thấp).
   - **Instance Type**: Chọn **Free** (0.5 CPU, 512 MB RAM).
4. **Cấu hình Biến Môi Trường (Environment Variables)**:
   - Thêm các biến (nếu muốn):
     - `ASPNETCORE_ENVIRONMENT` = `Production`
     - `OPENAI_API_KEY` = `sk-...` *(Tùy chọn: Nếu muốn Steve Coach sử dụng GPT-4o-mini)*
5. **Nhấn "Create Web Service"**:
   - Render sẽ tự động build frontend, compile backend và cấp phát một đường link HTTPS công khai dạng: `https://typecraft-game.onrender.com`.
   - Mở link trên trình duyệt là có thể chơi ngay!

---

## Cách 2: Triển khai trên Railway.app

1. Đăng nhập [railway.app](https://railway.app/).
2. Nhấn **New Project** -> **Deploy from GitHub repo**.
3. Chọn repo `TypeCraft`. Railway sẽ tự động phát hiện `Dockerfile` và build container.
4. Trong tab **Settings** của service trên Railway:
   - Tại mục **Networking**, nhấn **Generate Domain** để nhận domain công khai dạng `xxx.up.railway.app`.
5. Trong tab **Variables**:
   - Thêm `PORT` = `8080` (hoặc để Railway tự inject).
   - Thêm `OPENAI_API_KEY` nếu có.

---

## Cách 3: Triển khai trên Fly.io

1. Cài đặt Fly CLI (`flyctl`):
   - Windows: `powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"`
   - macOS/Linux: `curl -L https://fly.io/install.sh | sh`
2. Đăng nhập và khởi tạo app trong thư mục TypeCraft:
   ```bash
   fly auth login
   fly launch --no-deploy
   ```
3. Chỉnh sửa file `fly.toml` đảm bảo port trỏ về `8080`:
   ```toml
   [http_service]
     internal_port = 8080
     force_https = true
   ```
4. Deploy lên cloud:
   ```bash
   fly deploy
   ```

---

## Cách 4: Triển khai Tách biệt (Vercel Frontend + Backend)

Nếu bạn muốn frontend được phân phối toàn cầu qua Vercel CDN:

### Bước 4.1: Deploy Backend lên Render/Railway
- Đưa backend lên Render/Railway theo hướng dẫn ở trên, nhận domain backend: `https://typecraft-api.onrender.com`.

### Bước 4.2: Deploy Frontend lên Vercel
1. Đăng nhập [vercel.com](https://vercel.com/) -> **Add New Project**.
2. Chọn repo `TypeCraft`.
3. Trong phần cấu hình:
   - **Root Directory**: Chọn `frontend`.
   - **Framework Preset**: `Vite`.
4. Trong phần **Environment Variables**:
   - Thêm biến `VITE_API_URL` = `https://typecraft-api.onrender.com/api`
5. Nhấn **Deploy**. Vercel sẽ cấp link web frontend cho bạn.

---

## Cách 5: Triển khai trên VPS Ubuntu / Linux Server

### Cách 5A: Dùng Docker & Docker Compose
1. Cài đặt Docker trên VPS:
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
2. Clone repo về máy chủ:
   ```bash
   git clone <repo-url> /opt/typecraft
   cd /opt/typecraft
   ```
3. Chạy bằng Docker Compose:
   ```bash
   docker compose up -d --build
   ```
4. Truy cập qua IP máy chủ: `http://<IP_VPS>:8080`.

### Cách 5B: Dùng file Build đóng gói sẵn
1. Trên máy phát triển (Windows), chạy file:
   ```cmd
   build_web.bat
   ```
2. Copy thư mục `publish_web/` lên VPS qua SCP/SFTP.
3. Trên VPS (đã cài .NET 8 Runtime):
   ```bash
   cd publish_web
   ASPNETCORE_URLS=http://0.0.0.0:80 dotnet TypeCraft.API.dll
   ```

---

## Tài khoản Mặc định & Cấu hình AI

### 1. Tài khoản mặc định trong Database (Auto-Seed)
| Vai trò | Tên đăng nhập | Mật khẩu | Mô tả |
|---|---|---|---|
| **System Admin** | `admin` | `admin123` | Quản trị toàn hệ thống, quản lý trường học/tenant |
| **Teacher / Tenant Admin** | `teacher1` | `password123` | Quản lý lớp học, học sinh, bài giảng |
| **Student** | `student1` | `password123` | Tài khoản học sinh (đã có sẵn một số đồ khởi đầu) |

*(Bạn có thể đăng ký tài khoản mới trực tiếp từ màn hình Login trên Web).*

### 2. Cấu hình AI Coach Steve
- **Khi không có OpenAI API Key**: Hệ thống tự động sử dụng **Local Heuristic Steve Engine** (các câu thoại Steve theo ngữ cảnh chơi, mổ cò, nhịp gõ) -> Game vận hành 100% không phát sinh chi phí và không bị lỗi.
- **Khi có OpenAI API Key**: Đặt biến môi trường `OPENAI_API_KEY=sk-...` trong thiết lập hosting để kích hoạt Steve Coach tương tác theo ngôn ngữ tự nhiên từ GPT-4o-mini.
