# 📊 Phân tích Hệ thống Vật phẩm & Kinh tế (Item & Economy System)

Dựa trên việc kiểm tra chéo giữa bản **PRD.md** và mã nguồn thực tế (Tầng Domain & Services của Backend .NET), dưới đây là báo cáo phân tích chi tiết về trạng thái triển khai và các lỗ hổng kiến trúc, cùng với đề xuất cải tiến.

---

## 1. So sánh PRD và Hiện trạng Codebase

### ✅ Các tính năng đã triển khai đúng PRD
- **Tài nguyên & Vật phẩm:** Bảng `Item` đã có đủ các thuộc tính `ItemId`, `ItemType` (Resource, Tool, Skin), và `Rarity` (Common, Rare, Epic, Legendary).
- **Hệ thống Shop:** `ShopService.cs` đã xử lý tốt logic mua bán (`BuyAsync`, `SellAsync`). Tính toán giá trị dựa trên `BuyPrice` và `SellPrice`.
- **Hệ thống Skin:** Hỗ trợ tính năng thay đổi giao diện bàn phím (`ActiveSkinId` trong bảng `User`), và có logic xác thực (verify) người dùng phải sở hữu skin đó trong kho đồ mới được trang bị.
- **Hệ thống Crafting:** Bảng `CraftingRecipe` hỗ trợ công thức chế tạo linh hoạt bằng JSON (`Requirements` và `TypingChallenge`).

### ⚠️ Các tính năng sai lệch hoặc chưa hoàn thiện so với PRD

| Yêu cầu trong PRD | Hiện trạng Code | Vấn đề |
|---|---|---|
| **Inventory Slot & Stack:** Giới hạn 36 -> 63 slot (mở rộng theo level) và Stack max 64. | Frontend (`Inventory.tsx`) đã triển khai rất tốt logic chia Stack 64 và render tối đa 63 slot. Tuy nhiên, bảng `UserInventory` trên Backend lại không có bất kỳ logic validate nào. | **Thiếu Server-side Validation:** Người chơi có thể bypass giao diện Frontend, gọi thẳng API để nhận vô hạn số lượng vật phẩm (vượt 63 slot) vì Backend đang tin tưởng tuyệt đối vào Frontend. |
| **Tiền tệ (Gold):** Dùng để mua bán trong Shop. | Gold đang được lưu dưới dạng một vật phẩm bình thường (`ItemId = "I_GOLD"`) trong `UserInventory`. | Tiền tệ sẽ chiếm mất 1 slot trong kho đồ. Mỗi lần update/truy vấn tiền phải filter bảng Inventory thay vì đọc trực tiếp từ bảng User. |
| **TypingChallenge khi Craft:** Phải gõ phím để chế đồ. | API `/crafting/craft` (DTO `CraftItemRequest`) chỉ nhận vào tham số `RecipeId`. | Thiếu bảo mật (Anti-cheat). Backend không hề verify xem người chơi đã thực sự vượt qua bài gõ hay chưa, chỉ cần gọi API là chế được đồ. |

---

## 2. Ý kiến cải tiến & Đề xuất kiến trúc

Để giúp TypeCraft hoạt động ổn định, bảo mật và đúng chất gamification của Minecraft hơn, tôi đề xuất 5 điểm cải tiến sau:

### 💡 Cải tiến 1: Tách biệt "Gold" ra khỏi Inventory (Ưu tiên cao)
Việc lưu trữ Gold như một Item (`I_GOLD`) gây ra nhiều overhead trong database khi tính toán giao dịch.
- **Giải pháp:** Thêm cột `public int GoldBalance { get; set; } = 0;` trực tiếp vào entity `User`.
- **Lợi ích:** Đọc/ghi số dư tiền tệ cực kỳ nhanh (O(1)), dễ dàng hiển thị trên UI ở mọi màn hình mà không cần query bảng Inventory, giải phóng 1 slot kho đồ cho người chơi.

### 💡 Cải tiến 2: Cơ chế Anti-Cheat cho Crafting Table (Ưu tiên cao)
Hiện tại việc chế đồ quá dễ bị hack bằng cách gọi API trực tiếp qua Postman/Console.
- **Giải pháp:**
  1. Khi người chơi bắt đầu chế đồ, gọi API `POST /crafting/start` để backend sinh ra một `ChallengeToken`.
  2. Khi gõ xong, gọi `POST /crafting/complete` truyền vào `{ RecipeId, ChallengeToken, WPM, Accuracy }`.
  3. Backend chỉ trừ nguyên liệu và cấp vật phẩm nếu `WPM` và `Accuracy` đạt yêu cầu của Recipe đó.

### 💡 Cải tiến 3: Chuyển logic Slot & Stack Size xuống Backend (Ưu tiên trung bình)
Ở phiên làm việc trước, bạn đã triển khai thành công tính năng **tăng số lượng Slot theo Level (Max 63)** và **Stack tài nguyên (Max 64)** ở dưới Frontend (`Inventory.tsx`). Tuy nhiên, về mặt kiến trúc hệ thống, Backend không được phép tin tưởng Frontend 100%.
- **Giải pháp:**
  - Bổ sung trường `MaxStackSize` (int) vào bảng `Item`.
  - Copy logic giới hạn `UserInventories.Count() < (36 + (Level/5)*9)` và logic tách bản ghi (split stack > 64) xuống `GameService` và `ShopService` của Backend.
  - Báo lỗi HTTP 400 `"Inventory Full"` nếu người chơi gọi API nhận đồ mà kho đã đầy, ngăn chặn hoàn toàn việc cheat bằng Postman.

### 💡 Cải tiến 4: Hệ thống độ bền của Tool (Tool Durability)
Trong chế độ *Layered Mining*, PRD có nhắc đến: *"Gõ sai = cuốc bị hỏng (mất thời gian sửa)"*. Hiện tại code chưa track độ bền.
- **Giải pháp:** Thêm thuộc tính `Durability` (int) vào `UserInventory`. Mỗi lần dùng Tool đi đào khoáng hoặc đánh quái, trừ dần độ bền. Khi độ bền về 0, Tool bị vỡ. Điều này tạo động lực cho người dùng phải liên tục chế tạo Tool mới.

### 💡 Cải tiến 5: Thiết kế "Gold Sink" (Tránh lạm phát tiền tệ)
Hiện tại, người chơi có thể farm Gold liên tục từ việc đào quặng đem bán. Tuy nhiên, shop chỉ bán Skin (mua 1 lần là xong). Khi người chơi đã mua hết Skin, Gold sẽ mất giá trị.
- **Giải pháp:** Thêm các mặt hàng tiêu hao vào Shop:
  - Mua *Bình thuốc tăng XP (XP Boost)* trong 30 phút (giúp cày level nhanh).
  - Trả Gold để sửa chữa độ bền cho Tool (Repair anvil).
  - Trả Gold để mua vé tham gia chế độ Boss ẩn (Raid).

### 💡 Cải tiến 6: Nền kinh tế giữa người chơi (Player-driven Marketplace / Auction House) (Ưu tiên tùy chọn)
Hiện tại người chơi chỉ giao dịch một chiều với hệ thống (NPC Shop), dẫn đến việc định giá tài nguyên bị cố định cứng trong code.
- **Giải pháp:** Xây dựng một Chợ giao dịch (Marketplace), cho phép học sinh treo bán các vật phẩm dư thừa (ví dụ: tài nguyên thừa, trang bị cũ) cho các học sinh khác trong cùng một lớp học (Tenant) để lấy Gold. Hệ thống có thể thu thuế 5-10% mỗi giao dịch để tiếp tục thu hồi Gold.
- **Lợi ích:** Tạo sự tương tác xã hội trong lớp học, kích thích động lực cày cuốc đồ hiếm để làm giàu, và giúp nền kinh tế tự điều tiết cung cầu một cách tự nhiên.

### 💡 Cải tiến 7: Hệ thống Năng lượng (Stamina / Energy System) (Ngăn chặn cày cuốc quá mức)
Với các game mang tính giáo dục, việc học sinh gõ phím liên tục nhiều giờ liền không chỉ gây mỏi tay mà còn dẫn đến lạm phát tài nguyên quá nhanh.
- **Giải pháp:** Thêm chỉ số `Energy` (tối đa 100). Mỗi lần bắt đầu màn chơi (Session) hoặc chế đồ sẽ tiêu hao 1 lượng Energy nhất định. Energy sẽ tự động hồi lại theo thời gian thực (ví dụ 10 Energy/giờ) hoặc hồi đầy vào mỗi nửa đêm.
- **Lợi ích:** Kiểm soát chặt chẽ tốc độ lạm phát tài nguyên, khuyến khích học sinh duy trì thói quen luyện gõ đều đặn, điều độ mỗi ngày thay vì cày liên tục trong một khoảng thời gian ngắn.

---

## 3. Nguyên tắc Cân bằng Giá cả hiện hành (Updated Pricing Economics)

Để giải quyết tình trạng "Lỗ vốn khi chế đồ" và thiếu hụt "Gold Sink", hệ thống kinh tế của TypeCraft hiện đã được chuẩn hóa theo 3 nguyên tắc định giá sau (đã áp dụng vào `SeedData.cs`):

1. **Nguyên tắc "Tỷ giá Mua/Bán" (Buy/Sell Ratio):** 
   - Giá Mua (Buy Price) tại Shop luôn đắt gấp **3 lần** Giá Bán (Sell Price).
   - Ví dụ: Bán 1 cục Đá được 2 Gold, nhưng mua lại 1 cục Đá tốn 6 Gold. Tránh tình trạng lạm dụng mua đi bán lại.

2. **Nguyên tắc "Lợi nhuận Chế tạo" (Crafting Profitability):**
   - Giá trị bán ra của một vật phẩm đã qua chế tạo (Crafted Items) luôn **lớn hơn 1.5 đến 2 lần** tổng giá bán của các nguyên liệu thô cấu thành nên nó.
   - Ví dụ: Chế Cúp Gỗ tốn 3 Gỗ (3x1) + 2 Đá (2x2) = 7 Gold. Cúp Gỗ bán được 15 Gold. 
   - **Mục đích:** Kích thích người chơi thực hiện các bài tập gõ phím (Typing Challenge) trong tính năng Crafting để sinh lời, thay vì lười biếng bán nguyên liệu thô.

3. **Nguyên tắc "Tiêu hao Vàng" (Gold Sink):**
   - Skin Bàn phím và Bình thuốc (XP Potions) được đẩy giá lên cực cao (Vài trăm đến hàng nghìn Gold).
   - Tuy nhiên, người chơi mới (New Users) sẽ được tặng miễn phí 1 combo Potions (Minor, Major, Grand) khi vừa tạo tài khoản để trải nghiệm "dùng thử", kích thích nhu cầu cày cuốc mua lại sau này.
