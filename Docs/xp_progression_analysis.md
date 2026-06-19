# Thống kê XP và Phân tích Lộ trình học (TypeCraft Progression Analysis)

Dựa trên mã nguồn hiện tại của hệ thống, tôi đã trích xuất các công thức tính toán và lập bảng thống kê chi tiết về cơ chế Level, XP cũng như lộ trình phát triển của một học sinh thông thường khi chơi TypeCraft.

## 1. Cơ chế tính điểm XP (Kinh nghiệm)
Khác với Score (điểm thưởng trong màn chơi dùng để rớt đồ), **TotalXP** quyết định Level của học sinh và được tính **hoàn toàn dựa trên Tốc độ (BPM) và Độ chính xác (Accuracy)**. 
Công thức tại `GameService.cs`:
`XP_Nhận_Được = BPM * 5 * (Accuracy / 100)`

> [!TIP]
> **Ví dụ:** Nếu một học sinh gõ được **30 BPM** với **90%** chính xác:
> `XP = 30 * 5 * 0.9 = 135 XP` cho một màn chơi (session).

## 2. Bảng XP theo Level (Tối đa Lv 20)
Công thức tính Level: `Level = (TotalXP / 100) ^ (2/3)`
Tương đương: `TotalXP = 100 * (Level ^ 1.5)`

| Level | Tổng XP Tích Luỹ (TotalXP) | XP cần để lên Level tiếp theo | Đánh giá trình độ tương ứng |
|:---:|:---:|:---|:---|
| 1 | 100 | + 182 | Bắt đầu làm quen (Home Row) |
| 2 | 282 | + 237 | Bắt đầu làm quen |
| 3 | 519 | + 281 | Bắt đầu làm quen |
| 4 | 800 | + 318 | Bắt đầu làm quen |
| **5** | **1118** | + 351 | **Mở khoá: Đào Mỏ (QWERTY)** |
| 6 | 1469 | + 383 | Tập gõ hàng trên |
| 7 | 1852 | + 410 | Tập gõ hàng trên |
| 8 | 2262 | + 438 | Tập gõ hàng trên |
| 9 | 2700 | + 462 | Tập gõ hàng trên |
| **10** | **3162** | + 486 | **Mở khoá: Crafting & Survival** |
| 11 | 3648 | + 508 | Tăng tốc độ, quen tay |
| 12 | 4156 | + 531 | Tăng tốc độ, quen tay |
| 13 | 4687 | + 551 | Tăng tốc độ, quen tay |
| 14 | 5238 | + 571 | Tăng tốc độ, quen tay |
| **15** | **5809** | + 591 | **Mở khoá: Command Builder** |
| **16** | **6400** | + 609 | **Mở khoá: Bậc Thầy Phù Phép 1 (Sơ cấp)** |
| 17 | 7009 | + 627 | Luyện gõ Telex có dấu |
| **18** | **7636** | + 645 | **Mở khoá: Bậc Thầy Phù Phép 2 (Trung cấp)** |
| 19 | 8281 | + 663 | Thành thạo Telex |
| **20** | **8944** | - | **Mở khoá: Bậc Thầy Phù Phép 3 (Cao cấp)** |

---

## 3. Thống kê Điểm số (Score) trong từng Game Mode

Mặc dù Score không ảnh hưởng trực tiếp đến Level, nhưng nó quyết định số lượng tài nguyên (Gỗ, Đá, Sắt, Vàng...) rơi ra.
Mỗi màn chơi trung bình kéo dài từ **1.5 đến 2 phút**.

* **Dark Cave (Basic):** 
  * Cách tính: `10 + (combo * 2)`
  * Điểm TB / màn: ~300 - 500 điểm
* **Mining (QWERTY):**
  * Cách tính: `10 + Min(combo, 10) * 5`
  * Điểm TB / màn: ~700 - 1,200 điểm
* **Survival (Crafting):**
  * Cách tính: `15 + combo * 3`
  * Điểm TB / màn: ~800 - 1,500 điểm
* **Builder (Command):**
  * Cách tính: `20 + combo * 5`
  * Điểm TB / màn: ~1,500 - 2,500 điểm
* **Enchanting Table (Telex):**
  * Cách tính: `10 + Min(combo, 20)` và +50 cho mỗi chữ hoàn thành.
  * Điểm TB / màn: ~1,000 - 2,000 điểm

---

## 4. Phân tích Lộ trình học (Learning Path) dự kiến

Dựa trên XP và Target BPM của từng bài học, một học sinh ở độ tuổi 8-12 có thể trải qua lộ trình như sau:

> [!IMPORTANT]
> **Giả định:** 
> - Mỗi ngày học sinh chơi **30 phút** (Tương đương khoảng 10 màn chơi).
> - Sự tiến bộ về BPM tăng dần từ 15 BPM -> 40 BPM qua thời gian.

### Giai đoạn 1: Khởi động (Lvl 1 - Lvl 5)
* **Nội dung:** Chơi `Dark Cave` (Home Row).
* **Mức XP/Màn:** ~40 XP (Với tốc độ 15 BPM, 85% Accuracy).
* **Số màn chơi cần thiết:** `1118 XP / 40 = 28 màn`.
* **Thời gian thực tế:** Khoảng **3 ngày** chơi (mỗi ngày 30 phút).

### Giai đoạn 2: Bứt tốc & Kỹ năng Sinh tồn (Lvl 5 - Lvl 10)
* **Nội dung:** Chơi `Mining` (Hàng chữ trên) & ôn tập.
* **Mức XP/Màn:** ~65 XP (Với tốc độ 25 BPM, 85% Accuracy).
* **Số màn chơi cần thiết:** `(3162 - 1118) / 65 = 32 màn`.
* **Thời gian thực tế:** Khoảng **3 - 4 ngày**.

### Giai đoạn 3: Thành thạo & Xây dựng (Lvl 10 - Lvl 15)
* **Nội dung:** Chơi `Survival` (Các cụm từ tiếng Anh) và `Builder` (câu lệnh).
* **Mức XP/Màn:** ~85 XP (Với tốc độ 30 BPM, 90% Accuracy).
* **Số màn chơi cần thiết:** `(5809 - 3162) / 85 = 31 màn`.
* **Thời gian thực tế:** Khoảng **3 - 4 ngày**.

### Giai đoạn 4: Thử thách Phù Thủy - Gõ tiếng Việt (Lvl 16 - Lvl 20)
* **Nội dung:** Chơi `Enchanting Table` (Gõ Telex từ đơn đến câu dài).
* **Mức XP/Màn:** ~100 XP (Với tốc độ 35-40 BPM, 95% Accuracy).
* **Số màn chơi cần thiết:** `(8944 - 5809) / 100 = 31 màn`.
* **Thời gian thực tế:** Khoảng **3 - 4 ngày**.

### Kết luận Lộ trình
Để hoàn thành toàn bộ chương trình và đạt Level 20 để mở khoá chế độ Phù Phép Cao Cấp cuối cùng, một học sinh thông thường sẽ mất khoảng **120 màn chơi**.
Nếu mỗi ngày bé dành ra **20-30 phút**, thì lộ trình này sẽ kéo dài khoảng **2 tuần (14 ngày)**. 

Đây là một thời lượng cực kỳ lý tưởng để hình thành "Trí nhớ cơ bắp" (Muscle Memory) vĩnh viễn cho kỹ năng gõ mười ngón. Lộ trình không quá dài gây chán nản, nhưng đủ lặp lại để tay có phản xạ tự nhiên.
