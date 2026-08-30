# Kế hoạch đóng gói bản DEMO Portable

**Cập nhật:** 2026-07-22 — Loại OpenAI API key khỏi artifact và cấu hình runtime an toàn

Để học sinh hoặc giáo viên có thể chạy game dễ dàng mà không cần cài đặt phức tạp (không cần gõ lệnh `npm` hay `dotnet`), tôi đề xuất đóng gói toàn bộ ứng dụng thành bản **Production (Bản phát hành chính thức)** thay vì bản Development.

## Proposed Changes

Tôi sẽ thực hiện các bước sau để tạo thư mục `DEMO` hoàn chỉnh:

### 1. Build Game Client (Frontend)
- Build toàn bộ mã nguồn React của `frontend` thành các file HTML/JS/CSS tĩnh đã được tối ưu hóa (Production build).
- Đặt các file tĩnh này vào thư mục `wwwroot` của Backend. Nhờ vậy, Backend C# sẽ kiêm luôn vai trò máy chủ web (Web Server) phục vụ game cho người chơi.

### 2. Đóng gói Backend C# (.NET)
- Build (Publish) toàn bộ mã nguồn Backend C# thành một ứng dụng độc lập duy nhất (`win-x64`). 
- Chép file database hiện tại (`typecraft.db`) và file `appsettings.json` chỉ chứa cấu hình không nhạy cảm vào thư mục DEMO.
- Không chép OpenAI API key, User Secrets, `.env`, ciphertext hoặc khóa giải mã vào artifact.

### 3. Tạo file `run.bat` (1-click start)
Tạo file `DEMO\run.bat` thực hiện các thao tác:
- Tự động chạy Backend (`TypeCraft.Api.exe`).
- Đợi 2-3 giây để server khởi động.
- Tự động mở trình duyệt web mặc định của Windows trỏ tới `http://localhost:5000` (Giao diện game).
- Nếu chạy trên máy quản trị tin cậy, backend nhận key từ `OpenAI__ApiKey` hoặc `OPENAI_API_KEY` đã được cấu hình ngoài thư mục DEMO.
- Nếu phân phối cho học sinh/người dùng cuối, không cấp provider key; AI Coach dùng fallback hoặc gọi backend TypeCraft được host tập trung.

### 4. Cấu trúc thư mục DEMO dự kiến:
```text
TypeCraft/
└── DEMO/
    ├── TypeCraft.Api.exe        (File chạy chính)
    ├── typecraft.db             (Database chứa tiến trình, vật phẩm)
    ├── appsettings.json         (Cấu hình không nhạy cảm, không chứa API key)
    ├── wwwroot/                 (Chứa giao diện game đã build)
    └── run.bat                  (Click đúp để chơi game)
```

## User Review Required

> [!NOTE]
> Kế hoạch này tập trung vào việc đóng gói **Game Client (Frontend)** để học sinh chơi. Đối với **Admin Portal**, do nó là một dự án riêng, nếu đóng gói chung vào `wwwroot/admin` sẽ cần chỉnh sửa lại Router của Admin khá nhiều. 
> 
> Vì đây là bản DEMO đưa cho học sinh/người dùng cuối, artifact không được chứa OpenAI provider key dưới bất kỳ dạng nào. Mã hóa key bằng passphrase nằm trong source/binary không được xem là secret storage an toàn.
