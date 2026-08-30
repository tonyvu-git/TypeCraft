# Hướng dẫn bảo mật OpenAI API key

**Cập nhật:** 2026-07-22

TypeCraft chỉ đọc OpenAI API key trong .NET backend. Không đưa key vào `frontend`,
`admin-frontend`, AI Edge service, source code, database, log, `appsettings*.json`,
file `.env` được commit hoặc gói Portable DEMO.

## Development trên Windows

Từ thư mục gốc của repository, chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\set_openai_key.ps1
```

Script yêu cầu nhập key ở chế độ ẩn và lưu key vào .NET User Secrets gắn với
`TypeCraft.API.csproj`. Secret nằm ngoài repository và được ASP.NET Core tự động
nạp khi chạy trong môi trường Development.

User Secrets giúp tránh commit nhầm nhưng không phải kho mã hóa cấp production.
Người có quyền truy cập tài khoản Windows vẫn có thể đọc file secret. Chỉ dùng
phương thức này trên máy phát triển cá nhân đáng tin cậy.

Xóa key local:

```powershell
dotnet user-secrets remove "OpenAI:ApiKey" --project .\backend\src\TypeCraft.API
```

Không gửi output của `dotnet user-secrets list` vào chat, issue, log hoặc ảnh chụp
màn hình vì lệnh này hiển thị giá trị secret.

## Production

Lưu key trong secret manager của nền tảng triển khai và inject vào backend process
bằng một trong hai tên:

- `OpenAI__ApiKey`: cấu hình phân cấp chuẩn của ASP.NET Core.
- `OPENAI_API_KEY`: biến môi trường chuẩn của OpenAI, được TypeCraft hỗ trợ làm fallback.

Các lựa chọn phù hợp gồm Azure Key Vault, AWS Secrets Manager, Google Secret
Manager, Docker/Kubernetes Secrets hoặc secret settings của hosting platform.
Không bake key vào Docker image, publish directory, CI artifact hoặc frontend bundle.

Trong CI/CD, chỉ cấp secret cho job deploy cần thiết, không in biến môi trường và
không ghi request header `Authorization` vào log.

## Portable DEMO

Không thể bảo vệ một provider key nếu key được phát hành cùng binary cho người dùng
cuối: người sở hữu máy có thể đọc file, process memory hoặc biến môi trường.

- DEMO chạy trên máy quản trị tin cậy: người vận hành inject key vào backend process
  từ secret store của máy; thư mục DEMO vẫn không chứa key.
- DEMO giao cho học sinh/người dùng cuối: không cấp provider key. Dùng AI Coach
  fallback hoặc gọi một backend TypeCraft được quản trị tập trung.

## Rotation và xử lý sự cố

Nếu key từng xuất hiện trong source, Git history, log, ảnh chụp, artifact hoặc dưới
dạng mã hóa có khóa giải mã đi kèm source/binary, xem key là đã lộ:

1. Revoke key trên OpenAI dashboard.
2. Tạo key mới, giới hạn quyền và phạm vi dự án phù hợp.
3. Cập nhật User Secrets hoặc production secret manager.
4. Khởi động lại backend để process nhận key mới.
5. Kiểm tra Git history, CI logs và artifact cũ; xóa hoặc hạn chế truy cập khi cần.

Xóa key khỏi commit mới nhất không xóa key khỏi Git history, vì vậy rotation luôn là
bước bắt buộc sau sự cố.

## Tài liệu chính thức

- [OpenAI - Best Practices for API Key Safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key)
- [Microsoft - Safe storage of app secrets in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets)
