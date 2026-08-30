# TypeCraft — Product Requirement Document (PRD)

**Version:** 2.2 (Final Consolidated)
**Ngày cập nhật:** 2026-07-22
**Trạng thái:** Approved

---

## 1. Tổng quan sản phẩm (Product Overview)

### 1.1 Tầm nhìn (Vision)
TypeCraft là một **nền tảng SaaS (B2B)** gamification luyện gõ 10 ngón, lấy cảm hứng từ thế giới Minecraft pixel art. Sản phẩm biến quá trình luyện gõ nhàm chán thành một cuộc phiêu lưu sinh tồn, nơi mỗi phím bấm đúng là một nhát cuốc đào quặng, một viên gạch xây nhà, hay một đòn tấn công quái vật. Hệ thống cũng hỗ trợ rèn luyện gõ tiếng Việt (Telex) thông qua cơ chế "Phù phép" chuyên sâu.

**Mô hình kinh doanh:** Các trung tâm tin học, trường học (Tenant) thuê lại nền tảng, quản lý học sinh và bài giảng riêng biệt trong cùng hệ thống (**Shared Database, Shared Schema**) thông qua `TenantId`. Người dùng tự do (không thuộc trường) cũng có thể đăng ký sử dụng.

### 1.2 Vấn đề cần giải quyết
| Vấn đề | Giải pháp TypeCraft |
|---|---|
| Trẻ em/người mới có tật "mổ cò" (hunt-and-peck) | **AI 3 tầng** phát hiện real-time + hình phạt in-game + AI Coach "Steve" |
| Nhìn bàn phím khi gõ | Chế độ Dark Cave — buộc gõ mù để thắp đuốc |
| Mất động lực luyện tập | Vòng lặp Gamification: XP → Level → Unlock → Craft / Enchant |
| Khó khăn khi gõ tiếng Việt có dấu | Chế độ **Enchanting Table** hiển thị trực quan quá trình "biến hình" chữ cái |
| Mất dữ liệu do thao tác sai | **Soft Delete** toàn hệ thống + **Audit Logging** truy vết mọi thay đổi |
| Trường học cần quản lý riêng | **Multi-tenant SaaS** — mỗi trường có subdomain và dữ liệu cách ly |

### 1.3 Nền tảng mục tiêu
- **Chính:** Desktop/Laptop browsers (Chrome, Firefox, Edge, Safari)
- **Phụ:** Tablet với bàn phím vật lý (iPad + Magic Keyboard, Android tablet + BT keyboard)
- **Không hỗ trợ:** Bàn phím ảo trên điện thoại

### 1.4 Đối tượng người dùng (Target Users)

| Persona | Mô tả | Nhu cầu chính |
|---|---|---|
| **Học sinh (8-15 tuổi)** | Đang học gõ 10 ngón, dễ mất tập trung | Game hấp dẫn, phần thưởng liên tục, AI Coach vui nhộn |
| **Người đi làm** | Muốn cải thiện tốc độ gõ | Thống kê chi tiết, bài tập nâng cao |
| **Giáo viên (TenantAdmin/Teacher)** | Quản lý lớp, theo dõi tiến trình | Dashboard quản trị, báo cáo lớp học, tạo bài học custom |
| **Trung tâm / Trường học (Tenant)** | Thuê nền tảng cho tổ chức | Multi-tenant, subdomain riêng, quản lý users |
| **Admin hệ thống (SystemAdmin)** | Quản lý toàn bộ nền tảng | Admin Portal, quản lý tenants, system config |

---

## 2. Đặc tả tính năng (Feature Specifications)

### 2.1 Module Game Engine

#### 2.1.1 Typing Engine (Hệ thống nhận diện gõ)

**Chỉ số đo lường:**

| Metric | Mô tả | Công thức |
|---|---|---|
| WPM | Words Per Minute | (Tổng ký tự đúng / 5) / thời gian (phút) |
| BPM | Blocks Per Minute (game metric) | Số block đào/xây thành công mỗi phút |
| Accuracy | Độ chính xác (%) | (Ký tự đúng / Tổng ký tự) × 100 |
| Rhythm Score | Điểm đều nhịp (0-100) | Dựa trên độ lệch chuẩn của inter-key intervals |
| Finger Compliance | Tuân thủ đúng ngón | Phát hiện qua keystroke timing patterns |
| **Misplaced Tone Rate** | (Chỉ định cho Telex) | Tỷ lệ gõ phím dấu quá sớm hoặc quá muộn |
| **Confusion Matrix** | (Chỉ định cho Telex) | Các cặp phím hay bị gõ nhầm (VD: `s` - sắc với `x` - ngã) |

**Kiến trúc AI 3 Tầng (phát hiện mổ cò & phân tích):**

| Tầng | Vị trí | Công nghệ | Chức năng | Latency |
|---|---|---|---|---|
| **Local** | Trình duyệt (JS) | Heuristic cơ bản + **Tự viết bộ Telex Engine thuần TypeScript** (Không dùng npm library) | Tính WPM/BPM, buffer keystroke data, xử lý quy tắc Telex | < 1ms |
| **Edge** | Python FastAPI + LanceDB | Random Forest ML | Đối chiếu vector nhịp gõ, phát hiện "mổ cò" real-time | < 20ms |
| **Cloud** | GPT-4o-mini API | LLM nhập vai "Steve" | Cuối màn chơi đọc JSON nhịp gõ & lỗi Telex → gửi lời khuyên | 1-3s |

#### 2.1.2 Game Modes (5 Chế độ chơi)

##### 🕯️ 1. Dark Cave (Hang tối — Luyện phím cơ sở)
- **Mục tiêu học:** Home row keys (ASDF JKL;), gõ mù.
- **Cơ chế:** Màn hình tối, gõ đúng = thắp sáng. Gõ sai 3 lần = quái vật xuất hiện.
- **Unlock:** Level 1

##### ⛏️ 2. Layered Mining (Đào quặng phân tầng — Luyện rướn ngón)
- **Mục tiêu học:** Các hàng phím trên/dưới home row (số, dấu).
- **Cơ chế:** Đào block đất/đá/quặng. Gõ sai = cuốc hỏng.
- **Unlock:** Level 5

##### ⚔️ 3. Crafting & Survival (Chế đồ & Sinh tồn — Luyện từ vựng)
- **Mục tiêu học:** Gõ từ vựng tiếng Anh/Việt hoàn chỉnh.
- **Cơ chế:** Chế đồ dựa trên nguyên liệu thu thập, gõ từ nhanh để đánh quái theo wave.
- **Unlock:** Level 10

##### 🏗️ 4. Command / Builder (Xây nhà — Luyện câu dài)
- **Mục tiêu học:** Gõ câu lệnh, đoạn văn dài, dấu câu.
- **Cơ chế:** Hoàn thành đoạn văn = hoàn thành công trình (nhà, lâu đài).
- **Unlock:** Level 15

##### 🔮 5. Bậc Thầy Phù Phép (Enchanting Table — Luyện gõ Telex)
- **Mục tiêu học:** Rèn luyện kỹ năng gõ tiếng Việt chuẩn Telex, tập trung phản xạ kết hợp phím (nguyên âm + phím dấu/chữ đặc biệt). Yêu cầu phối hợp cực tốt ngón út và áp út để sửa tật mổ cò.
- **Cơ chế Morphing Logic (Biến hình chữ):**
  - Nhấn phím gốc (`a`): Chữ `a` hiện mờ, lơ lửng trên Bàn Phù Phép.
  - Nhấn phím dấu (`s`): Chữ `a` biến thành `á` rực rỡ + Hiệu ứng nổ hạt Particle màu tím/xanh.
  - Gõ sai dấu (`f` thay vì `s`): Chữ `a` rung lắc mạnh, chuyển đỏ + Hiệu ứng khói đen.
- **State Machine:** Quản lý theo từ (`Chờ` → `Biến đổi` → `Hoàn tất`).
- **Hình ảnh (Visuals):** **2D Pixel Art / Emoji** (Đồng nhất với 4 mode còn lại, không dùng 3D Voxel). Môi trường tối, có ánh sáng từ Bàn Phù Phép. Gõ đúng 100% sẽ có hiệu ứng "Enchantment Glint".
- **Âm thanh:** Tiếng "ding" điểm kinh nghiệm (Exp), nhạc nền ambient bí ẩn.
- **Format Dữ Liệu:** Đọc từ `ContentData` JSON (chứa `items_to_enchant` và `spells`).
- **Unlock:** Level 15 (Mở song song với chế độ Builder)

#### 2.1.3 Hệ thống Vật phẩm & Kinh tế

| Thành phần | Chi tiết |
|---|---|
| **Tài nguyên** | Gỗ (`I_WOOD`), Đá (`I_STONE`), Sắt (`I_IRON`), Vàng (`I_GOLD`), Kim cương (`I_DIAMOND`) |
| **Vật phẩm** | Phân loại: Resource, Tool, Skin. Rarity: Common, Rare, Epic, Legendary |
| **Crafting Table** | Kết hợp tài nguyên để chế đồ. |
| **Enchanting** | Cường hóa công cụ kiếm/giáp thông qua việc gõ đúng các "Lời chú" (Spells) Telex. |

#### 2.1.4 Hệ thống XP & Level
- XP thu được qua bài học, bonus từ Accuracy, Speed, Streak, Perfect run.
- Level Curve: `XP_required = 100 × level^1.5`. Max Level: 100.

---

### 2.2 Module Learning Management (LMS)

#### 2.2.1 Curriculum (Chương trình học)

Hệ thống được chia thành 5 Phases chính, tích hợp 3 bài học Telex (phân chia 50 từ vựng Minecraft) vào Phase 4 và 5:

```text
Phase 1: Home Row (Level 1-4) — Dark Cave
Phase 2: Upper Row (Level 5-9) — Layered Mining
Phase 3: Lower Row (Level 10-14) — Crafting & Survival
Phase 4: Advanced Skills (Level 15-19)
├── Bài học Builder: Xây nhà cơ bản (Level 15)
├── Bài học Phù Phép 1: Sơ cấp Telex - Phím dấu cơ bản [15 từ vựng] (Level 15)
├── Bài học Phù Phép 2: Trung cấp Telex - Ký tự đặc biệt [20 từ vựng] (Level 16)
└── ... Mix các mode khác
Phase 5: Mastery (Level 20+)
├── Bài học Phù Phép 3: Cao cấp Telex - Tổ hợp dấu & ký tự khó [15 từ vựng] (Level 20)
└── Tốc độ tự do (60+ WPM target)
```

**Danh sách từ vựng Telex (chia làm 3 Lessons):**
- **Lesson 1 (Sơ cấp - 15 từ):** Táo (T a o s), Cúp (C u p s), Rìu (R i u f)... Tập trung `s, f, r, x, j`.
- **Lesson 2 (Trung cấp - 20 từ):** Đất (d d a a t s), Đá (d d a s), Nhện (n h e e n j)... Tập trung `aw, aa, ee, oo, ow, uw, dd`.
- **Lesson 3 (Cao cấp - 15 từ):** Sắc bén (s a w c s b e n s), Đẩy lùi (d d a a y r l u i f)... Lời chú phức tạp.

#### 2.2.2 Analytics Dashboard & AI Coaching

- **Biểu đồ:** WPM, Heatmap bàn phím, Rhythm Score, Tỷ lệ sử dụng ngón tay.
- **Số liệu Telex mới (Lưu trong JSON của session):** `Misplaced Tone Rate` và `Confusion Matrix` (sai khác dấu).
- **AI Coach "Steve":** Nếu học sinh sai dấu nhiều, GPT-4o-mini sẽ nhắc nhở:
  > _"Nhà thám hiểm ơi! Có vẻ phép thuật 'Hỏi' (r) đang làm khó bạn đúng không? Hãy thử thả lỏng ngón giữa tay trái để vươn tới phím 'r' mượt mà hơn nhé!"_

---

### 2.3 Module Admin Portal

| Đối tượng | Chức năng chính |
|---|---|
| **System Admin** | Quản lý Tenants, User toàn hệ thống, Bài học hệ thống (kèm seed 50 từ vựng Telex), Cấu hình game, Xem Audit Logs. |
| **Tenant Admin** | Quản lý giáo viên/học sinh trong trường, Biên soạn bài học riêng (bao gồm tạo bài Phù phép riêng bằng JSON), Dashboard tiến trình theo lớp, Khôi phục dữ liệu soft-delete. |

---

### 2.4 Cơ chế An toàn Dữ liệu Giáo dục
- **Soft Delete:** Các bảng (Users, Lessons, Inventory, Tenants) sử dụng `IsDeleted` và `DeletedAt`.
- **Audit Logging:** Ghi nhận thay đổi quan trọng (CRUD điểm số, item, bài học) lưu dưới dạng JSONB `OldValues`, `NewValues`.

### 2.5 License Kill-Switch (Bảo vệ bản quyền phần mềm)

Hệ thống tích hợp cơ chế **Kill-Switch** gắn liền với API Key của OpenAI, đảm bảo ứng dụng chỉ hoạt động khi giấy phép còn hợp lệ:

| Thành phần | Chức năng |
|---|---|
| **`LicenseValidationService`** | Định kỳ (mỗi 5 phút) gọi API OpenAI `/v1/models` để xác minh key còn hiệu lực. Cache kết quả để tránh gọi API quá nhiều. |
| **`LicenseMiddleware`** | Middleware chặn **toàn bộ** API traffic. Nếu key bị xóa/hết hạn → trả `HTTP 402 Payment Required`. |
| **Frontend Lock** | `apiService.ts` phát event `api_expired` khi nhận 402. `App.tsx` lắng nghe và khóa toàn bộ giao diện với thông báo liên hệ quản trị viên. |

**Kịch bản hoạt động:**
1. Quản trị viên hệ thống tạo key riêng cho môi trường TypeCraft và inject key vào backend qua secret manager.
2. Giáo viên, học sinh, frontend và gói DEMO không nhận hoặc nhìn thấy key.
3. Khi cần thu hồi quyền sử dụng, quản trị viên revoke key trên OpenAI dashboard và cập nhật secret store.
4. Trong vòng 5 phút, backend phát hiện key không hợp lệ và trả trạng thái khóa theo cơ chế hiện tại.

### 2.6 Quản lý OpenAI API Key

API key chỉ được đọc ở .NET backend và không được lưu trong source, frontend bundle,
`appsettings*.json`, log, database hoặc gói DEMO.

| Môi trường | Phương thức |
|---|---|
| **Development** | .NET User Secrets, cấu hình bằng `set_openai_key.ps1`. Secret nằm ngoài repo và chỉ dành cho máy phát triển. |
| **Production** | Secret manager của nền tảng triển khai; inject qua `OpenAI__ApiKey` hoặc `OPENAI_API_KEY`. |
| **Portable DEMO trên máy tin cậy** | Người vận hành inject biến môi trường vào backend process; không ghi key vào thư mục DEMO. |
| **Bản phân phối cho học sinh/người dùng cuối** | Không kèm provider key. Dùng fallback không Cloud AI hoặc gọi backend TypeCraft được quản trị tập trung. |

Key từng được commit, đóng gói hoặc chia sẻ phải được xem là đã lộ, revoke ngay và thay mới.

---

## 3. Yêu cầu phi chức năng (Non-Functional Requirements)

| Yêu cầu | Chỉ tiêu |
|---|---|
| **Hiệu năng** | Input latency < 16ms (60fps), AI Edge < 20ms |
| **Khả dụng** | 99.5% uptime |
| **Bảo mật** | HTTPS, JWT auth, COPPA compliance, **License Kill-Switch**, **server-side secret management** |
| **Kiến trúc DB** | Tách biệt Tenant data qua `TenantId` + Query Filters |
| **Giao diện** | 2D Pixel Art cho tất cả các mode, không dùng engine 3D |
| **Đa ngôn ngữ** | Hỗ trợ tiếng Việt (có bộ xử lý Telex tự xây dựng) và tiếng Anh |
| **Triển khai** | Hỗ trợ **Portable DEMO** không chứa secret; Cloud AI chỉ bật khi backend tin cậy được cấu hình secret riêng |

---

## 4. Phân kỳ phát triển (Roadmap Cập Nhật)

### Phase 1 — MVP (Hoàn thành)
- Tầng Local & Edge AI (Keystroke Dynamics)
- Dark Cave & Layered Mining
- Analytics & Core framework

### Phase 2 — Core Game & Expansion (Current Focus)
- Crafting & Survival mode
- Builder mode
- **Bậc Thầy Phù Phép (Enchanting Table mode)** với Telex Engine tự viết.
- Inventory, Shop, Skin systems
- Tích hợp 3 bài học Phù Phép (Sơ cấp, Trung cấp, Cao cấp) vào `SeedData.cs`.
- AI Coach GPT-4o-mini tích hợp đánh giá Telex.
- **License Kill-Switch** — backend kiểm tra trạng thái key được inject từ secret store.
- **OpenAI Secret Management** — User Secrets cho development, secret manager/environment cho production.
- **Portable DEMO** — đóng gói self-contained `win-x64`, không chứa provider key; hỗ trợ fallback khi Cloud AI không được cấu hình.

### Phase 3 — Multi-tenant & SaaS
- Tenant management, Subdomain routing, Teacher Dashboard.

### Phase 4 — Social & Advanced
- Leaderboard realtime, PvP typing race.

---

## 5. Metrics thành công (Success Metrics)

| KPI | Mục tiêu (6 tháng sau launch) |
|---|---|
| DAU / MAU ratio | > 30% |
| Avg. session duration | > 15 phút |
| WPM improvement | +40% so với baseline |
| WPM Telex (Phù phép mode) | Đạt trung bình > 35 WPM ở cấp độ Cao cấp |
| User retention (D7 / D30) | > 50% / > 25% |
| Pecking detection accuracy | > 85% (F1-score) |
| Lỗi gõ dấu tiếng Việt | Giảm 60% sau khi qua 3 bài học Phù Phép |

---
**Tài liệu này thay thế toàn bộ cho bản PRD.md (v1.1) và PRD BS.md trước đó.**
