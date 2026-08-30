# TypeCraft — System Design Document

**Version:** 1.3
**Ngày tạo:** 2026-05-07  
**Cập nhật:** 2026-07-22 — Chuyển OpenAI API key sang User Secrets/secret manager
**Trạng thái:** Draft — Chờ phê duyệt

---

## 1. Kiến trúc tổng quan (High-Level Architecture)

```mermaid
graph TB
    subgraph Client["🖥️ Client Browser"]
        LocalAI["Tầng 1: Local Heuristic JS"]
        ReactApp["React App TypeScript"]
        PhaserGame["Phaser.js Game Engine"]
        Redux["Redux Toolkit"]
        LocalAI --> Redux
        ReactApp <--> Redux
        PhaserGame <--> Redux
    end

    subgraph Gateway["🌐 API Gateway"]
        Nginx["Nginx / YARP + Subdomain Router"]
    end

    subgraph Backend[".NET 8 Backend"]
        TenantMW["Tenant Resolution Middleware"]
        LicenseMW["License Kill-Switch Middleware"]
        SecretConfig["Server-side Secret Configuration"]
        AuthAPI["Auth Service"]
        GameAPI["Game API"]
        LMSAPI["LMS API"]
        AdminAPI["Admin API"]
        AuditMW["Audit Logging Middleware"]
        SignalRHub["SignalR Hub"]
        TenantMW --> LicenseMW --> AuthAPI & GameAPI & LMSAPI & AdminAPI
        AuditMW --> AuthAPI & GameAPI & LMSAPI & AdminAPI
        SecretConfig --> GameAPI
    end

    subgraph AI["🐍 AI Microservice - Tầng 2 Edge"]
        FastAPI["FastAPI Python"]
        RFModel["Random Forest Model"]
        LanceDB["LanceDB Vector Store"]
        FastAPI --> RFModel
        RFModel --> LanceDB
    end

    subgraph CloudAI["☁️ Tầng 3 Cloud AI"]
        GPT4["GPT-4o-mini Coach Steve"]
    end

    subgraph Data["💾 Data Layer"]
        PostgreSQL["PostgreSQL + Soft Delete"]
        Redis["Redis Cache + Session"]
        BlobStorage["Blob Storage Assets"]
    end

    Client -- HTTPS --> Gateway
    Gateway --> Backend
    Gateway --> AI
    Client -- WebSocket --> SignalRHub
    Backend --> Data
    Backend --> CloudAI
    AI --> PostgreSQL
```

---

## 2. Multi-tenant Architecture

### 2.1 Tenant Resolution

```
Request Flow:
truongA.typecraft.com → Nginx → Tenant Resolution Middleware
                                  ├── Extract subdomain "truongA"
                                  ├── Lookup Tenants table (cached in Redis)
                                  ├── Set HttpContext.Items["TenantId"] = UUID
                                  └── All downstream queries auto-filter by TenantId
```

### 2.2 Data Isolation Strategy

| Aspect | Approach |
|---|---|
| **Model** | Shared Database, Shared Schema |
| **Isolation** | `TenantId` (UUID, FK) trên mọi bảng tenant-scoped |
| **DB Level** | PostgreSQL Row-Level Security (RLS) policies |
| **App Level** | Global query filter trong EF Core: `.HasQueryFilter(e => e.TenantId == currentTenant)` |
| **Free users** | `TenantId = NULL` — không thuộc trường nào |

### 2.3 Soft Delete & Audit Infrastructure

**Soft Delete** — Interface chung cho tất cả entity:
```csharp
public interface ISoftDeletable {
    bool IsDeleted { get; set; }
    DateTime? DeletedAt { get; set; }
}
// EF Core global filter: .HasQueryFilter(e => !e.IsDeleted)
// Hard delete job: chạy hàng đêm, xóa records IsDeleted=true && DeletedAt < 90 ngày
```

**Audit Logging** — EF Core SaveChanges interceptor tự động ghi log mọi mutation:
```csharp
// Override SaveChangesAsync → detect Added/Modified/Deleted
// → Insert AuditLogs record với OldValues/NewValues (JSONB)
// Áp dụng cho: Users, Inventory, TypingSessions, Lessons, UserProgress
```

---

## 3. Chi tiết từng Layer

### 3.1 Frontend Architecture

```
src/
├── app/                    # App setup, store, router
├── features/
│   ├── auth/               # Login, Register, JWT, tenant-aware
│   ├── game/
│   │   ├── engine/         # Typing engine + LOCAL heuristic (Tầng 1)
│   │   ├── scenes/         # DarkCave, Mining, Survival, Builder
│   │   ├── systems/        # Inventory, crafting, XP
│   │   └── PhaserWrapper.tsx
│   ├── dashboard/          # Analytics + AI Coach messages
│   ├── shop/
│   ├── inventory/
│   ├── admin/              # SystemAdmin pages
│   └── tenant-admin/       # TenantAdmin pages (class mgmt, custom lessons)
├── shared/
├── assets/
└── styles/
```

### 3.2 Backend Architecture (.NET 8 — Clean Architecture)

```
TypeCraft.Backend/
├── src/
│   ├── TypeCraft.Domain/
│   │   ├── Entities/
│   │   │   ├── Tenant.cs           # NEW
│   │   │   ├── User.cs             # + TenantId, ISoftDeletable
│   │   │   ├── TypingSession.cs    # renamed from GameSession
│   │   │   ├── Item.cs             # NEW - item catalog
│   │   │   ├── UserInventory.cs    # renamed
│   │   │   ├── UserProgress.cs     # NEW
│   │   │   ├── Lesson.cs           # + TenantId
│   │   │   ├── CraftingRecipe.cs
│   │   │   ├── Achievement.cs
│   │   │   └── AuditLog.cs         # NEW
│   │   ├── Interfaces/
│   │   │   └── ISoftDeletable.cs   # NEW
│   │   └── Enums/
│   │
│   ├── TypeCraft.Application/
│   │   ├── Interfaces/
│   │   │   ├── ITenantService.cs   # NEW
│   │   │   ├── IAuditService.cs    # NEW
│   │   │   └── ...
│   │   ├── Services/
│   │   └── DTOs/
│   │
│   ├── TypeCraft.Infrastructure/
│   │   ├── Data/
│   │   │   ├── AppDbContext.cs      # + Soft Delete filters, Audit interceptor
│   │   │   ├── TenantQueryFilter.cs # NEW
│   │   │   └── Migrations/
│   │   ├── Caching/
│   │   └── Services/
│   │       ├── OpenAiService.cs          # GPT-4o-mini integration
│   │       ├── OpenAiConfiguration.cs    # Resolve key từ server-side config
│   │       └── LicenseValidationService.cs
│   │
│   └── TypeCraft.API/
│       ├── Controllers/
│       │   ├── AuthController.cs
│       │   ├── GameController.cs
│       │   ├── LessonController.cs
│       │   ├── AnalyticsController.cs
│       │   ├── InventoryController.cs
│       │   ├── AdminController.cs
│       │   └── TenantController.cs  # NEW
│       ├── Hubs/
│       │   └── LeaderboardHub.cs
│       └── Middleware/
│           ├── TenantResolutionMiddleware.cs  # NEW
│           ├── LicenseMiddleware.cs           # NEW - Kill-Switch
│           ├── JwtMiddleware.cs
│           └── RateLimitMiddleware.cs
│
└── tests/
```

### 3.3 AI Microservice (Python FastAPI — Tầng Edge)

```
ai-service/
├── app/
│   ├── main.py
│   ├── routers/
│   │   └── keystroke.py        # POST /analyze-keystrokes
│   ├── services/
│   │   ├── keystroke_analyzer.py   # Random Forest + LanceDB lookup
│   │   └── vector_store.py         # LanceDB read/write
│   ├── models/
│   │   ├── schemas.py
│   │   └── rf_model.pkl            # Pre-trained Random Forest
│   └── data/
│       └── lancedb/                # LanceDB embedded storage
├── requirements.txt
└── Dockerfile
```

---

## 4. Database Schema (Hybrid: PostgreSQL + LanceDB)

### 4.1 PostgreSQL — Nhóm 1: Multi-tenant & Users

```mermaid
erDiagram
    Tenants {
        uuid TenantId PK
        string Name
        string Domain "subdomain"
        bool IsActive
        datetime CreatedAt
        bool IsDeleted
        datetime DeletedAt
    }

    Users {
        uuid UserId PK
        uuid TenantId FK "nullable for free users"
        string Username
        string PasswordHash
        string DisplayName
        enum Role "SystemAdmin|TenantAdmin|Teacher|Student"
        int TotalXP
        int CurrentLevel
        int StreakDays
        bool IsDeleted
        datetime DeletedAt
    }

    AuditLogs {
        uuid LogId PK
        uuid UserId FK
        string Action
        string TableName
        uuid RecordId
        jsonb OldValues
        jsonb NewValues
        datetime CreatedAt
    }

    Tenants ||--o{ Users : "contains"
    Users ||--o{ AuditLogs : "performs"
```

### 4.2 PostgreSQL — Nhóm 2: Lộ trình & Nội dung

```mermaid
erDiagram
    Lessons {
        uuid LessonId PK
        uuid TenantId FK "null = system lesson"
        string Title
        enum GameMode "DarkCave|Mining|Survival|Builder"
        jsonb ContentData "monsters, words, recipes"
        int TargetBPM
        int RequiredLevel
        bool IsDeleted
    }

    UserProgress {
        uuid ProgressId PK
        uuid UserId FK
        uuid LessonId FK
        enum Status "Locked|Unlocked|Passed|Mastered"
        int HighestBPM
        float HighestAccuracy
        int StarsEarned
    }

    Lessons ||--o{ UserProgress : "tracks"
```

### 4.3 PostgreSQL — Nhóm 3: Kinh tế Gamification

```mermaid
erDiagram
    Items {
        string ItemId PK "e.g. I_WOOD, I_DIAMOND_PICKAXE"
        string Name
        enum ItemType "Resource|Tool|Skin"
        enum Rarity "Common|Rare|Epic|Legendary"
    }

    UserInventory {
        uuid InventoryId PK
        uuid UserId FK
        string ItemId FK
        int Quantity
    }

    CraftingRecipes {
        string RecipeId PK
        string ResultItemId FK
        jsonb Requirements "e.g. I_WOOD: 2, I_IRON: 3"
        jsonb TypingChallenge "word list to type"
    }

    Items ||--o{ UserInventory : "stored in"
    Items ||--o{ CraftingRecipes : "produces"
```

### 4.4 PostgreSQL — Nhóm 4: Sessions

```mermaid
erDiagram
    TypingSessions {
        uuid SessionId PK "also FK to LanceDB"
        uuid UserId FK
        uuid LessonId FK
        datetime StartTime
        datetime EndTime
        int AverageBPM
        float Accuracy
        int PeckingWarnings "AI detections count"
        string AiCoachMessage "GPT Steve message"
    }

    Users ||--o{ TypingSessions : "plays"
    Lessons ||--o{ TypingSessions : "practiced in"
```

### 4.5 LanceDB — Keystroke Vectors

| Column | Type | Mô tả |
|---|---|---|
| `vector` | `Array[Float32]` dim=30 | 30 features: Hold Time, Flight Time, Up-to-Down cho 10 phím liên tiếp |
| `session_id` | String | Map với `TypingSessions.SessionId` trong PostgreSQL |
| `user_id` | String | User ID |
| `label` | Int8 | `0`=chuẩn 10 ngón, `1`=mổ cò (dùng train lại model) |
| `timestamp` | Datetime | Thời điểm ghi nhận |

> LanceDB chạy embedded trong AI microservice container — không cần server riêng, giảm chi phí vận hành.

---

## 5. API Design

### 5.1 REST Endpoints

#### Auth
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký (tenant-aware qua subdomain) |
| POST | `/api/auth/login` | Đăng nhập → JWT |
| POST | `/api/auth/refresh` | Refresh token |

#### Game
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/game/sessions` | Bắt đầu session mới |
| PUT | `/api/game/sessions/{id}` | Kết thúc session → trigger AI Coach |
| POST | `/api/game/sessions/{id}/keystrokes` | Batch keystroke data (mỗi 5s) |

#### LMS
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/lessons` | Bài học (system + tenant-scoped) |
| GET | `/api/lessons/{id}` | Chi tiết bài học |
| GET | `/api/progress` | Tiến trình user |
| GET | `/api/analytics/summary` | Tổng hợp thống kê |
| GET | `/api/analytics/heatmap` | Keyboard heatmap |
| GET | `/api/analytics/history?range=7d` | Lịch sử WPM/accuracy |

#### Inventory & Shop
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/inventory` | Kho đồ user |
| POST | `/api/crafting/craft` | Chế tạo vật phẩm |
| GET | `/api/shop/items` | Danh sách shop |
| POST | `/api/shop/purchase` | Mua vật phẩm |

#### Tenant Admin (NEW)
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/tenant/users` | Users trong tenant (Teacher/TenantAdmin) |
| POST | `/api/tenant/users` | Tạo user cho tenant |
| CRUD | `/api/tenant/lessons` | Bài học riêng của tenant |
| GET | `/api/tenant/reports` | Báo cáo lớp học |
| POST | `/api/tenant/restore/{table}/{id}` | Restore soft-deleted record |

#### System Admin (NEW)
| Method | Endpoint | Mô tả |
|---|---|---|
| CRUD | `/api/admin/tenants` | Quản lý tenants |
| GET | `/api/admin/audit-logs` | Xem audit logs (paginated, filterable) |
| GET | `/api/admin/users` | Users toàn hệ thống |
| PUT | `/api/admin/config` | Game config |

### 5.2 AI Service Endpoints

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/ai/analyze-keystrokes` | Tầng Edge: vector → Random Forest → pecking detection |
| POST | `/ai/coach-message` | Tầng Cloud: session JSON → GPT-4o-mini → Steve message |

### 5.3 SignalR Hubs

```csharp
// LeaderboardHub — tenant-scoped groups
// Client: ReceiveLeaderboardUpdate, ReceiveRaceUpdate
// Server: JoinLeaderboard(period), JoinRace(raceId), SubmitRaceProgress(...)
```

---

## 6. Key Data Flows

### 6.1 Game Session (3-Tier AI Pipeline)

```mermaid
sequenceDiagram
    participant U as Browser
    participant L as Tầng 1 Local JS
    participant API as .NET API
    participant E as Tầng 2 Edge FastAPI
    participant DB as PostgreSQL
    participant V as LanceDB
    participant C as Tầng 3 GPT-4o-mini

    U->>API: POST /game/sessions
    API->>DB: Insert TypingSession
    API-->>U: session_id

    loop Mỗi keystroke
        U->>L: keydown/keyup
        L->>L: Tính WPM BPM local
        L->>L: Buffer keystroke data
    end

    L->>API: POST /keystrokes batch mỗi 5s
    API->>E: POST /ai/analyze-keystrokes
    E->>E: Vectorize 30-dim
    E->>V: Similarity search
    E->>E: Random Forest predict
    E-->>API: pecking=true/false confidence=0.87
    E->>V: Store vector with label
    API->>DB: Update PeckingWarnings
    API-->>U: Real-time feedback

    U->>API: PUT /sessions/id kết thúc
    API->>C: POST /ai/coach-message session JSON
    C-->>API: Steve message
    API->>DB: Save AiCoachMessage + final stats
    API-->>U: XP, level, items, Steve message
```

---

## 7. Caching Strategy

| Data | Cache Layer | TTL | Invalidation |
|---|---|---|---|
| Tenant resolution | Redis | 1 hour | On tenant update |
| JWT Session | Redis | 15 min / 7 days | On logout |
| Leaderboard | Redis Sorted Set | 30 seconds | On session end |
| Lesson content | Redis | 1 hour | On admin update |
| User profile | Redis | 5 minutes | On profile change |
| Game config | In-memory | Until restart | Reload endpoint |

---

## 8. Security

| Concern | Solution |
|---|---|
| Authentication | JWT (access + refresh tokens) |
| Authorization | RBAC: SystemAdmin, TenantAdmin, Teacher, Student |
| Tenant Isolation | Middleware + EF Core query filters + PostgreSQL RLS |
| Soft Delete | `ISoftDeletable` interface, global query filter |
| Audit Trail | EF Core SaveChanges interceptor → AuditLogs table |
| Password | Argon2 / PBKDF2 hashing |
| **License Kill-Switch** | `LicenseMiddleware` chặn toàn bộ API traffic khi OpenAI key bị xóa/hết hạn → HTTP 402. `LicenseValidationService` kiểm tra định kỳ 5 phút với cache. Frontend lắng nghe `api_expired` event để khóa UI. |
| **OpenAI API Key** | Chỉ backend đọc key. Development dùng .NET User Secrets; production dùng secret manager qua `OpenAI__ApiKey` hoặc `OPENAI_API_KEY`. Không lưu key trong source, config, frontend hay artifact build. |
| COPPA | Parental consent flow for users < 13 |
| Rate Limiting | Redis sliding window, 100 req/min/user |
| Input Validation | FluentValidation (.NET), Pydantic (Python) |
| CORS | Whitelist `*.typecraft.com` |

### 8.1 OpenAI API key lifecycle

**Nguồn cấu hình theo môi trường:**

| Môi trường | Nguồn key | Phạm vi tin cậy |
|---|---|---|
| Development | `.NET User Secrets` với key cấu hình `OpenAI:ApiKey` | Tài khoản OS của developer |
| Production | Secret manager inject `OpenAI__ApiKey` | Backend process/service identity |
| Tương thích OpenAI | Biến `OPENAI_API_KEY` làm fallback | Backend process/service identity |

`OpenAiConfiguration.ResolveApiKey()` đọc cấu hình theo thứ tự trên và chỉ trả key
cho `OpenAiService` và `LicenseValidationService`. Không có API endpoint, admin UI
hoặc response DTO nào được phép đọc/trả key. Header `Authorization` và giá trị cấu
hình secret không được ghi log.

**Rotation:** revoke key cũ trên OpenAI dashboard, cập nhật secret store, restart
backend và xác minh health/application flow. Key từng nằm trong Git history hoặc
artifact được xem là đã lộ dù giá trị trong commit hiện tại đã bị xóa.

---

## 9. Deployment Architecture

```mermaid
graph TB
    subgraph Cloud["Cloud - Azure/AWS"]
        LB["Load Balancer"]
        subgraph App["App Tier"]
            NET1[".NET API x2"]
            AI1["AI Service FastAPI + LanceDB embedded"]
        end
        subgraph DB["Data Tier"]
            PG["PostgreSQL Managed + RLS"]
            RD["Redis Cluster"]
            Blob["Blob Storage"]
        end
        CDN["CDN"]
    end
    Users --> CDN --> SPA["React SPA"]
    Users --> LB --> NET1 & AI1
    NET1 --> PG & RD
    AI1 --> PG
    SPA --> LB
```

**CI/CD:** GitHub Actions → Docker → Container Registry → App Service (3 pipelines: Frontend CDN, Backend .NET, AI Python)

### 9.2 Portable DEMO Deployment (Classroom / USB)

Ngoài mô hình SaaS Cloud, hệ thống hỗ trợ **chế độ Portable DEMO** trong lớp học.
Artifact không chứa OpenAI API key. Khi chạy hoàn toàn offline, AI Coach sử dụng
fallback local; Cloud AI chỉ hoạt động nếu game gọi backend được quản trị tập trung
hoặc backend chạy trên máy tin cậy đã được inject secret.

```mermaid
graph TB
    subgraph DEMO["\U0001F4E6 Portable DEMO Folder"]
        EXE["TypeCraft.API.exe\nSelf-contained win-x64"]
        CFG["appsettings.json\nKhông chứa API Key"]
        DB["typecraft.db\nSQLite Database"]
        WWW["wwwroot/\nFrontend Production Build"]
        BAT["run.bat\n1-click start"]
        EXE --> CFG
        EXE --> DB
        EXE --> WWW
        BAT --> EXE
    end

    subgraph Security["\U0001F512 Trusted Host Only"]
        SecretStore["User Secrets / Secret manager /\nEnvironment"]
        KS["LicenseMiddleware\nKill-Switch"]
    end

    SecretStore --> EXE
    EXE --> KS
    KS -->|X\u00E1c minh 5 ph\u00FAt| OpenAI["\u2601\uFE0F OpenAI API"]
```

**Cấu trúc thư mục:**
```text
TypeCraft/
└── DEMO/
    ├── TypeCraft.API.exe        (Self-contained, không cần .NET runtime)
    ├── appsettings.json         (Không chứa API Key)
    ├── typecraft.db             (Database + dữ liệu seed)
    ├── wwwroot/                 (Frontend đã build production)
    └── run.bat                  (Click đúp để chơi game)
```

**Quy trình đóng gói:**
1. `npm run build` (Frontend) → Copy vào `wwwroot/`
2. `dotnet publish -c Release -r win-x64 --self-contained` → Xuất ra DEMO/
3. Dùng `appsettings.Production.json` không chứa secret
4. Xóa `appsettings.Development.json` khỏi artifact
5. Trên máy quản trị tin cậy, inject key vào backend process từ secret manager/environment; không thực hiện bước này trên máy học sinh
6. Copy `typecraft.db` vào DEMO/

Nếu DEMO được giao cho người dùng cuối, không thể coi binary, file mã hóa hoặc biến
môi trường trên máy đó là nơi giữ provider key an toàn. Chọn fallback không Cloud AI
hoặc route request tới backend TypeCraft do đơn vị vận hành kiểm soát.

---

## 10. Scalability

| Aspect | Strategy |
|---|---|
| **Horizontal** | Stateless .NET behind LB |
| **Database** | Read replicas for analytics; RLS for tenant isolation |
| **Keystroke Data** | LanceDB embedded per AI instance; archive > 90 days |
| **Multi-tenant** | TenantId + RLS; subdomain routing at Nginx |
| **Assets** | CDN for sprites, audio, fonts |
| **WebSocket** | Redis backplane for SignalR scale-out |
| **AI Edge** | LanceDB embedded = no external DB dependency, horizontal with AI instances |

---

## 11. Monitoring & Observability

| Tool | Purpose |
|---|---|
| **Sentry / App Insights** | Error tracking, performance |
| **Serilog** | Structured logging |
| **Health Checks** | `/health` per service |
| **Grafana + Prometheus** | System metrics |
| **Custom Metrics** | DAU, session duration, WPM distribution, pecking detection rate |
| **Audit Logs UI** | Admin portal — truy vết mọi thay đổi dữ liệu |
