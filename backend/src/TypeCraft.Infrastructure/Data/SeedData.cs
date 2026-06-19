using Microsoft.EntityFrameworkCore;
using TypeCraft.Domain.Entities;
using TypeCraft.Domain.Enums;
using TypeCraft.Infrastructure.Data;
using System.Security.Cryptography;

namespace TypeCraft.Infrastructure.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext db)
    {
        await db.Database.EnsureCreatedAsync();

        var hasUsers = await db.Users.AnyAsync();

        // Tenant
        var tenant = new Tenant
        {
            TenantId = Guid.Parse("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"),
            Name = "Demo School",
            Domain = "demo",
        };
        if (!hasUsers)
        {
            db.Tenants.Add(tenant);
        }

        // Users (password: "password123")
        var sysAdmin = new User
        {
            UserId = Guid.Parse("00000000-0000-0000-0000-000000000001"),
            TenantId = null,
            Username = "admin",
            PasswordHash = HashPassword("admin123"),
            DisplayName = "System Admin",
            Role = UserRole.SystemAdmin,
        };
        var tenantAdmin = new User
        {
            UserId = Guid.Parse("00000000-0000-0000-0000-000000000002"),
            TenantId = tenant.TenantId,
            Username = "teacher1",
            PasswordHash = HashPassword("password123"),
            DisplayName = "Demo Teacher",
            Role = UserRole.TenantAdmin,
        };
        var user = new User
        {
            UserId = Guid.Parse("11111111-2222-3333-4444-555555555555"),
            TenantId = tenant.TenantId,
            Username = "student1",
            PasswordHash = HashPassword("password123"),
            DisplayName = "Alex Miner",
            Role = UserRole.Student,
            TotalXP = 0,
            CurrentLevel = 1,
            StreakDays = 0,
            GoldBalance = 0,
        };
        if (!hasUsers)
        {
            db.Users.AddRange(sysAdmin, tenantAdmin, user);
        }

        // Items — Resources (with shop prices)
        var items = new[]
        {
            new Item { ItemId = "I_WOOD", Name = "Wood", Description = "Basic building material", ItemType = ItemType.Resource, Rarity = Rarity.Common, MaxStackSize = 64, BuyPrice = 3, SellPrice = 1, SpriteCol = 4, SpriteRow = 0 },
            new Item { ItemId = "I_STONE", Name = "Stone", Description = "Sturdy rock for construction", ItemType = ItemType.Resource, Rarity = Rarity.Common, MaxStackSize = 64, BuyPrice = 6, SellPrice = 2, SpriteCol = 1, SpriteRow = 0 },
            new Item { ItemId = "I_IRON", Name = "Iron", Description = "Strong metal for tools", ItemType = ItemType.Resource, Rarity = Rarity.Rare, MaxStackSize = 64, BuyPrice = 15, SellPrice = 5, SpriteCol = 11, SpriteRow = 1 },
            new Item { ItemId = "I_GOLD", Name = "Gold", Description = "Shiny precious metal", ItemType = ItemType.Resource, Rarity = Rarity.Epic, MaxStackSize = 64, BuyPrice = 30, SellPrice = 10, SpriteCol = 12, SpriteRow = 1 },
            new Item { ItemId = "I_DIAMOND", Name = "Diamond", Description = "The rarest gem in the world", ItemType = ItemType.Resource, Rarity = Rarity.Legendary, MaxStackSize = 64, BuyPrice = 60, SellPrice = 20, SpriteCol = 13, SpriteRow = 1 },
            // Tools (sell only, non-stackable)
            new Item { ItemId = "I_WOODEN_PICKAXE", Name = "Wooden Pickaxe", Description = "A basic pickaxe", ItemType = ItemType.Tool, Rarity = Rarity.Common, MaxStackSize = 1, MaxDurability = 50, SellPrice = 15, SpriteCol = 0, SpriteRow = 2 },
            new Item { ItemId = "I_STONE_PICKAXE", Name = "Stone Pickaxe", Description = "Sturdier than wood", ItemType = ItemType.Tool, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 131, SellPrice = 25, SpriteCol = 5, SpriteRow = 2 },
            new Item { ItemId = "I_IRON_PICKAXE", Name = "Iron Pickaxe", Description = "Professional mining tool", ItemType = ItemType.Tool, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 250, SellPrice = 35, SpriteCol = 15, SpriteRow = 2 },
            new Item { ItemId = "I_WOODEN_SWORD", Name = "Wooden Sword", Description = "Better than bare fists", ItemType = ItemType.Weapon, Rarity = Rarity.Common, MaxStackSize = 1, MaxDurability = 50, SellPrice = 10, SpriteCol = 25, SpriteRow = 1 },
            new Item { ItemId = "I_STONE_SWORD", Name = "Stone Sword", Description = "A warrior's basic weapon", ItemType = ItemType.Weapon, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 131, SellPrice = 20, SpriteCol = 3, SpriteRow = 2 },
            new Item { ItemId = "I_IRON_SWORD", Name = "Iron Sword", Description = "A strong sword", ItemType = ItemType.Weapon, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 250, SellPrice = 40, SpriteCol = 13, SpriteRow = 2 },
            new Item { ItemId = "I_DIAMOND_SWORD", Name = "Diamond Sword", Description = "The ultimate weapon", ItemType = ItemType.Weapon, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 1561, BuyPrice = 450, SellPrice = 150, SpriteCol = 18, SpriteRow = 2 },
            new Item { ItemId = "I_DIAMOND_PICKAXE", Name = "Diamond Pickaxe", Description = "The best pickaxe", ItemType = ItemType.Tool, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 1561, BuyPrice = 300, SellPrice = 100, SpriteCol = 20, SpriteRow = 2 },
            // Armor Sets
            new Item { ItemId = "I_IRON_HELMET", Name = "Iron Helmet", Description = "Protects your head", ItemType = ItemType.Armor, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 165, BuyPrice = 120, SellPrice = 40, SpriteCol = 12, SpriteRow = 3 },
            new Item { ItemId = "I_IRON_CHESTPLATE", Name = "Iron Chestplate", Description = "Sturdy body armor", ItemType = ItemType.Armor, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 240, BuyPrice = 195, SellPrice = 65, SpriteCol = 13, SpriteRow = 3 },
            new Item { ItemId = "I_IRON_LEGGINGS", Name = "Iron Leggings", Description = "Leg protection", ItemType = ItemType.Armor, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 225, BuyPrice = 165, SellPrice = 55, SpriteCol = 14, SpriteRow = 3 },
            new Item { ItemId = "I_IRON_BOOTS", Name = "Iron Boots", Description = "Protects your feet", ItemType = ItemType.Armor, Rarity = Rarity.Rare, MaxStackSize = 1, MaxDurability = 195, BuyPrice = 105, SellPrice = 35, SpriteCol = 15, SpriteRow = 3 },
            new Item { ItemId = "I_GOLD_HELMET", Name = "Gold Helmet", Description = "Shiny head protection", ItemType = ItemType.Armor, Rarity = Rarity.Epic, MaxStackSize = 1, MaxDurability = 77, BuyPrice = 240, SellPrice = 80, SpriteCol = 8, SpriteRow = 3 },
            new Item { ItemId = "I_GOLD_CHESTPLATE", Name = "Gold Chestplate", Description = "Shiny body armor", ItemType = ItemType.Armor, Rarity = Rarity.Epic, MaxStackSize = 1, MaxDurability = 112, BuyPrice = 390, SellPrice = 130, SpriteCol = 9, SpriteRow = 3 },
            new Item { ItemId = "I_GOLD_LEGGINGS", Name = "Gold Leggings", Description = "Shiny leg protection", ItemType = ItemType.Armor, Rarity = Rarity.Epic, MaxStackSize = 1, MaxDurability = 105, BuyPrice = 330, SellPrice = 110, SpriteCol = 10, SpriteRow = 3 },
            new Item { ItemId = "I_GOLD_BOOTS", Name = "Gold Boots", Description = "Shiny foot protection", ItemType = ItemType.Armor, Rarity = Rarity.Epic, MaxStackSize = 1, MaxDurability = 91, BuyPrice = 195, SellPrice = 65, SpriteCol = 11, SpriteRow = 3 },
            new Item { ItemId = "I_DIAMOND_HELMET", Name = "Diamond Helmet", Description = "Ultimate head protection", ItemType = ItemType.Armor, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 363, BuyPrice = 480, SellPrice = 160, SpriteCol = 16, SpriteRow = 3 },
            new Item { ItemId = "I_DIAMOND_CHESTPLATE", Name = "Diamond Chestplate", Description = "Ultimate body armor", ItemType = ItemType.Armor, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 528, BuyPrice = 750, SellPrice = 250, SpriteCol = 17, SpriteRow = 3 },
            new Item { ItemId = "I_DIAMOND_LEGGINGS", Name = "Diamond Leggings", Description = "Ultimate leg protection", ItemType = ItemType.Armor, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 495, BuyPrice = 660, SellPrice = 220, SpriteCol = 18, SpriteRow = 3 },
            new Item { ItemId = "I_DIAMOND_BOOTS", Name = "Diamond Boots", Description = "Ultimate foot protection", ItemType = ItemType.Armor, Rarity = Rarity.Legendary, MaxStackSize = 1, MaxDurability = 429, BuyPrice = 390, SellPrice = 130, SpriteCol = 19, SpriteRow = 3 },
            // Keyboard Skins (buy only, non-stackable)
            new Item { ItemId = "I_SKIN_LAVA", Name = "Lava Keyboard", Description = "\uD83D\uDD25 Fiery red-orange keys with ember glow", ItemType = ItemType.Skin, Rarity = Rarity.Epic, MaxStackSize = 1, BuyPrice = 1000 },
            new Item { ItemId = "I_SKIN_ICE", Name = "Ice Keyboard", Description = "\u2744\uFE0F Frozen blue-cyan keys with frost effect", ItemType = ItemType.Skin, Rarity = Rarity.Rare, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_GOLD", Name = "Golden Keyboard", Description = "\uD83D\uDC51 Luxurious golden keys with shimmer", ItemType = ItemType.Skin, Rarity = Rarity.Legendary, MaxStackSize = 1, BuyPrice = 2500 },
            // Character Skins (buy only, non-stackable, 500 Gold each)
            new Item { ItemId = "I_SKIN_STEVE", Name = "Steve Character Skin", Description = "Classic Minecraft adventurer character skin", ItemType = ItemType.Skin, Rarity = Rarity.Common, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_ALEX", Name = "Alex Character Skin", Description = "Classic Minecraft heroine character skin", ItemType = ItemType.Skin, Rarity = Rarity.Common, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_IRONMAN", Name = "Hero Armor Character Skin", Description = "Crimson red and gold high-tech armored character skin", ItemType = ItemType.Skin, Rarity = Rarity.Epic, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_CREEPER", Name = "Creeper Boy Character Skin", Description = "Sneaky green hoodie creeper-themed character skin", ItemType = ItemType.Skin, Rarity = Rarity.Rare, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_BUILDER", Name = "Builder Character Skin", Description = "Red flannel shirt and yellow safety helmet character skin", ItemType = ItemType.Skin, Rarity = Rarity.Rare, MaxStackSize = 1, BuyPrice = 500 },
            new Item { ItemId = "I_SKIN_CHICKEN", Name = "Chicken Suit Character Skin", Description = "Humorous white feathered chicken costume character skin", ItemType = ItemType.Skin, Rarity = Rarity.Legendary, MaxStackSize = 1, BuyPrice = 500 },
            // XP Boost Potions (Consumables)
            new Item { ItemId = "I_POTION_XP_30", Name = "Minor XP Potion", Description = "🧪 +30% XP for 10 minutes", ItemType = ItemType.Consumable, Rarity = Rarity.Common, MaxStackSize = 64, BuyPrice = 150, SellPrice = 50, SpriteCol = 14, SpriteRow = 10 },
            new Item { ItemId = "I_POTION_XP_50", Name = "Major XP Potion", Description = "🧪 +50% XP for 10 minutes", ItemType = ItemType.Consumable, Rarity = Rarity.Rare, MaxStackSize = 64, BuyPrice = 600, SellPrice = 200, SpriteCol = 18, SpriteRow = 10 },
            new Item { ItemId = "I_POTION_XP_80", Name = "Grand XP Potion", Description = "🧪 +80% XP for 10 minutes", ItemType = ItemType.Consumable, Rarity = Rarity.Epic, MaxStackSize = 64, BuyPrice = 2000, SellPrice = 700, SpriteCol = 25, SpriteRow = 11 },
        };

        foreach (var item in items)
        {
            if (!await db.Items.AnyAsync(i => i.ItemId == item.ItemId))
            {
                db.Items.Add(item);
            }
        }

        // User Inventory (give user some starting Gold + resources)
        if (!hasUsers)
        {
            db.UserInventories.AddRange(
                new UserInventory { UserId = user.UserId, ItemId = "I_WOOD", Quantity = 20 },
                new UserInventory { UserId = user.UserId, ItemId = "I_STONE", Quantity = 15 },
                new UserInventory { UserId = user.UserId, ItemId = "I_IRON", Quantity = 5 },
                new UserInventory { UserId = user.UserId, ItemId = "I_WOODEN_PICKAXE", Quantity = 1, Durability = 50 },
                new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_30", Quantity = 1 },
                new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_50", Quantity = 1 },
                new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_80", Quantity = 1 },
                new UserInventory { UserId = user.UserId, ItemId = "I_SKIN_STEVE", Quantity = 1 }
            );
        }

        // Lessons (system-level, TenantId = null)
        var lessons = new[]
        {
            new Lesson { Title = "Home Row Basics (ASDF JKL;)", GameMode = GameMode.DarkCave, TargetBPM = 20, RequiredLevel = 1 },
            new Lesson { Title = "Upper Row (QWERTY)", GameMode = GameMode.Mining, TargetBPM = 30, RequiredLevel = 5 },
            new Lesson { Title = "Crafting & Survival", GameMode = GameMode.Survival, TargetBPM = 25, RequiredLevel = 10 },
            new Lesson { Title = "Command Builder", GameMode = GameMode.Builder, TargetBPM = 35, RequiredLevel = 15 },
            new Lesson { Title = "Bậc Thầy Phù Phép 1: Sơ cấp", GameMode = GameMode.EnchantingTable, TargetBPM = 25, RequiredLevel = 16, ContentData = BuildEnchanting1() },
            new Lesson { Title = "Bậc Thầy Phù Phép 2: Trung cấp", GameMode = GameMode.EnchantingTable, TargetBPM = 30, RequiredLevel = 18, ContentData = BuildEnchanting2() },
            new Lesson { Title = "Bậc Thầy Phù Phép 3: Cao cấp", GameMode = GameMode.EnchantingTable, TargetBPM = 35, RequiredLevel = 20, ContentData = BuildEnchanting3() }
        };
        foreach (var l in lessons)
        {
            if (!await db.Lessons.AnyAsync(existing => existing.Title == l.Title))
            {
                db.Lessons.Add(l);
            }
        }

        // Crafting Recipes
        var recipes = new[]
        {
            new CraftingRecipe
            {
                RecipeId = "R_WOODEN_PICKAXE",
                ResultItemId = "I_WOODEN_PICKAXE",
                Requirements = "{\"I_WOOD\": 3, \"I_STONE\": 2}",
                TypingChallenge = "[\"wood\", \"stone\", \"craft\", \"pickaxe\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_STONE_PICKAXE",
                ResultItemId = "I_STONE_PICKAXE",
                Requirements = "{\"I_STONE\": 5, \"I_WOOD\": 2}",
                TypingChallenge = "[\"stone\", \"pickaxe\", \"mining\", \"cobblestone\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_IRON_PICKAXE",
                ResultItemId = "I_IRON_PICKAXE",
                Requirements = "{\"I_IRON\": 3, \"I_WOOD\": 2}",
                TypingChallenge = "[\"iron\", \"ingot\", \"smelt\", \"furnace\", \"pickaxe\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_WOODEN_SWORD",
                ResultItemId = "I_WOODEN_SWORD",
                Requirements = "{\"I_WOOD\": 4}",
                TypingChallenge = "[\"sword\", \"attack\", \"defend\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_STONE_SWORD",
                ResultItemId = "I_STONE_SWORD",
                Requirements = "{\"I_STONE\": 4, \"I_WOOD\": 1}",
                TypingChallenge = "[\"stone\", \"blade\", \"warrior\", \"combat\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_POTION_XP_30",
                ResultItemId = "I_POTION_XP_30",
                Requirements = "{\"I_WOOD\": 10, \"I_STONE\": 10}",
                TypingChallenge = "[\"brew\", \"potion\", \"minor\", \"experience\", \"boost\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_POTION_XP_50",
                ResultItemId = "I_POTION_XP_50",
                Requirements = "{\"I_POTION_XP_30\": 2, \"I_IRON\": 5}",
                TypingChallenge = "[\"alchemy\", \"major\", \"knowledge\", \"enhance\", \"catalyst\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_POTION_XP_80",
                ResultItemId = "I_POTION_XP_80",
                Requirements = "{\"I_POTION_XP_50\": 2, \"I_DIAMOND\": 2}",
                TypingChallenge = "[\"grand\", \"mastery\", \"elixir\", \"ultimate\", \"transmute\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_IRON_HELMET",
                ResultItemId = "I_IRON_HELMET",
                Requirements = "{\"I_IRON\": 5}",
                TypingChallenge = "[\"iron\", \"helmet\", \"armor\", \"protect\", \"head\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_IRON_CHESTPLATE",
                ResultItemId = "I_IRON_CHESTPLATE",
                Requirements = "{\"I_IRON\": 8}",
                TypingChallenge = "[\"iron\", \"chestplate\", \"armor\", \"sturdy\", \"body\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_IRON_LEGGINGS",
                ResultItemId = "I_IRON_LEGGINGS",
                Requirements = "{\"I_IRON\": 7}",
                TypingChallenge = "[\"iron\", \"leggings\", \"armor\", \"legs\", \"guard\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_IRON_BOOTS",
                ResultItemId = "I_IRON_BOOTS",
                Requirements = "{\"I_IRON\": 4}",
                TypingChallenge = "[\"iron\", \"boots\", \"armor\", \"feet\", \"walk\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_GOLD_HELMET",
                ResultItemId = "I_GOLD_HELMET",
                Requirements = "{\"I_GOLD\": 5}",
                TypingChallenge = "[\"gold\", \"helmet\", \"shiny\", \"protect\", \"head\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_GOLD_CHESTPLATE",
                ResultItemId = "I_GOLD_CHESTPLATE",
                Requirements = "{\"I_GOLD\": 8}",
                TypingChallenge = "[\"gold\", \"chestplate\", \"shiny\", \"sturdy\", \"body\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_GOLD_LEGGINGS",
                ResultItemId = "I_GOLD_LEGGINGS",
                Requirements = "{\"I_GOLD\": 7}",
                TypingChallenge = "[\"gold\", \"leggings\", \"shiny\", \"legs\", \"guard\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_GOLD_BOOTS",
                ResultItemId = "I_GOLD_BOOTS",
                Requirements = "{\"I_GOLD\": 4}",
                TypingChallenge = "[\"gold\", \"boots\", \"shiny\", \"feet\", \"walk\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_DIAMOND_HELMET",
                ResultItemId = "I_DIAMOND_HELMET",
                Requirements = "{\"I_DIAMOND\": 5}",
                TypingChallenge = "[\"diamond\", \"helmet\", \"legendary\", \"crystal\", \"head\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_DIAMOND_CHESTPLATE",
                ResultItemId = "I_DIAMOND_CHESTPLATE",
                Requirements = "{\"I_DIAMOND\": 8}",
                TypingChallenge = "[\"diamond\", \"chestplate\", \"legendary\", \"sturdy\", \"body\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_DIAMOND_LEGGINGS",
                ResultItemId = "I_DIAMOND_LEGGINGS",
                Requirements = "{\"I_DIAMOND\": 7}",
                TypingChallenge = "[\"diamond\", \"leggings\", \"legendary\", \"legs\", \"guard\"]",
            },
            new CraftingRecipe
            {
                RecipeId = "R_DIAMOND_BOOTS",
                ResultItemId = "I_DIAMOND_BOOTS",
                Requirements = "{\"I_DIAMOND\": 4}",
                TypingChallenge = "[\"diamond\", \"boots\", \"legendary\", \"feet\", \"walk\"]",
            }
        };

        foreach (var r in recipes)
        {
            if (!await db.CraftingRecipes.AnyAsync(existing => existing.RecipeId == r.RecipeId))
            {
                db.CraftingRecipes.Add(r);
            }
        }

        await db.SaveChangesAsync();
    }

    private static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return Convert.ToBase64String(salt) + ":" + Convert.ToBase64String(hash);
    }

    // ── Spell helper: word|sequence → JSON fragment ──
    private static string S(string w, string seq) => $"{{\"word\":\"{w}\",\"sequence\":\"{seq}\"}}";

    private static string BuildItem(string itemId, string displayName, IEnumerable<string> spells)
        => $"{{\"item_id\":\"{itemId}\",\"display_name\":\"{displayName}\",\"spells\":[{string.Join(",", spells)}]}}";

    private static string Wrap(params string[] items)
        => $"{{\"mode\":\"EnchantingTable\",\"language\":\"VN_Telex\",\"items_to_enchant\":[{string.Join(",", items)}]}}";

    // ═══════════════════════════════════════════════════
    //  Sơ cấp — basic vowels (a,e,i,o,u) + tones (s,f,r,x,j)
    // ═══════════════════════════════════════════════════
    private static string BuildEnchanting1()
    {
        var item1 = BuildItem("I_WOODEN_SWORD", "Kiếm Gỗ", new[] {
            S("Táo","t a o s"), S("Cúp","c u p s"), S("Rìu","r i u f"),
            S("Cát","c a t s"), S("Kính","k i n h s"), S("Cá","c a s"),
            S("Lá","l a s"), S("Má","m a s"), S("Bé","b e s"),
            S("Bí","b i s"), S("Gà","g a f"), S("Bà","b a f"),
            S("Mì","m i f"), S("Bò","b o f"), S("Cò","c o f"),
            S("Cỏ","c o r"), S("Hổ","h o r"), S("Nhỏ","n h o r"),
            S("Mũ","m u x"), S("Gõ","g o x"), S("Vẽ","v e x"),
            S("Mẹ","m e j"), S("Bọ","b o j"), S("Họ","h o j"),
            S("Vụ","v u j")
        });
        var item2 = BuildItem("I_WOODEN_PICKAXE", "Cúp Gỗ", new[] {
            S("Mỏ","m o r"), S("Sói","s o i s"), S("Lúa","l u a s"),
            S("Núi","n u i s"), S("Gió","g i o s"), S("Tím","t i m s"),
            S("Nóng","n o n g s"), S("Bóng","b o n g s"), S("Sáng","s a n g s"),
            S("Lính","l i n h s"), S("Tính","t i n h s"), S("Tối","t o i s"),
            S("Muối","m u o i s"), S("Cuối","c u o i s"), S("Phí","p h i s"),
            S("Tàu","t a u f"), S("Bài","b a i f"), S("Quà","q u a f"),
            S("Mùi","m u i f"), S("Hòa","h o a f"), S("Nổi","n o i r"),
            S("Mỏi","m o i r"), S("Tuổi","t u o i r"), S("Vải","v a i r"),
            S("Quả","q u a r")
        });
        var item3 = BuildItem("I_STONE_SWORD", "Kiếm Đá", new[] {
            S("Làng","l a n g f"), S("Bánh","b a n h s"), S("Phá","p h a s"),
            S("Máu","m a u s"), S("Tàu","t a u f"), S("Có","c o s"),
            S("Tú","t u s"), S("Hè","h e f"), S("Hà","h a f"),
            S("Cài","c a i f"), S("Tài","t a i f"), S("Khỏi","k h o i r"),
            S("Bãi","b a i x"), S("Muỗi","m u o i x"), S("Gãi","g a i x"),
            S("Lũ","l u x"), S("Lạnh","l a n h j"), S("Ngọn","n g o n j"),
            S("Bụi","b u i j"), S("Cọ","c o j"), S("Cúi","c u i s"),
            S("Hỏi","h o i r"), S("Vỏ","v o r"), S("Ngõ","n g o x"),
            S("Thí","t h i s")
        });
        return Wrap(item1, item2, item3);
    }

    // ═══════════════════════════════════════════════════
    //  Trung cấp — dd, ee, oo, ow, uw, aa, aw + tones
    // ═══════════════════════════════════════════════════
    private static string BuildEnchanting2()
    {
        var item1 = BuildItem("I_STONE_PICKAXE", "Cúp Đá", new[] {
            S("Đất","d d a a t s"), S("Đá","d d a s"), S("Sắt","s a w t s"),
            S("Gỗ","g o o x"), S("Nhện","n h e e n j"), S("Đèn","d d e e n f"),
            S("Đỏ","d d o r"), S("Đen","d d e n"), S("Đói","d d o i s"),
            S("Đũa","d d u x a"), S("Cắt","c a w t s"), S("Tắt","t a w t s"),
            S("Mắt","m a w t s"), S("Bắt","b a w t s"), S("Năm","n a w m"),
            S("Tấm","t a a m s"), S("Lần","l a a n f"), S("Gần","g a a n f"),
            S("Mới","m o w i s"), S("Tôi","t o o i"), S("Đôi","d d o o i"),
            S("Hên","h e e n"), S("Mênh","m e e n h"), S("Rắn","r a w n s"),
            S("Đắng","d d a w n g s")
        });
        var item2 = BuildItem("I_IRON_SWORD", "Kiếm Sắt", new[] {
            S("Mực","m u w c j"), S("Đêm","d d e e m"), S("Nấm","n a a m s"),
            S("Đồng","d d o o n g f"), S("Sữa","s u w a x"), S("Đường","d d u o w n g f"),
            S("Trứng","t r u w n g s"), S("Lửa","l u w a r"), S("Bưởi","b u w o w i r"),
            S("Cửa","c u w a r"), S("Nước","n u w o w c s"), S("Tươi","t u w o w i"),
            S("Được","d d u w o w c j"), S("Chữ","c h u w x"), S("Thư","t h u w"),
            S("Mưa","m u w a"), S("Cầu","c a a u f"), S("Đầu","d d a a u f"),
            S("Sân","s a a n"), S("Tần","t a a n f"), S("Xương","x u w o w n g"),
            S("Cắn","c a w n s"), S("Bắc","b a w c s"), S("Lắc","l a w c s"),
            S("Nắm","n a w m s")
        });
        var item3 = BuildItem("I_IRON_PICKAXE", "Cúp Sắt", new[] {
            S("Vàng","v a n g f"), S("Thịt","t h i t j"), S("Cây","c a a y"),
            S("Lợn","l o w n j"), S("Đảo","d d a o r"), S("Đấu","d d a a u s"),
            S("Hơi","h o w i"), S("Bơi","b o w i"), S("Rơi","r o w i"),
            S("Mơ","m o w"), S("Lơi","l o w i"), S("Tơ","t o w"),
            S("Ơn","o w n"), S("Sợi","s o w i j"), S("Nơi","n o w i"),
            S("Cốc","c o o c s"), S("Hộp","h o o p j"), S("Tốt","t o o t s"),
            S("Dốc","d o o c s"), S("Lộc","l o o c j"), S("Rồng","r o o n g f"),
            S("Bông","b o o n g"), S("Sông","s o o n g"), S("Đông","d d o o n g"),
            S("Công","c o o n g")
        });
        var item4 = BuildItem("I_DIAMOND_SWORD", "Kiếm Kim Cương", new[] {
            S("Ếch","e e c h s"), S("Giáp","g i a p s"), S("Biển","b i e e n r"),
            S("Suối","s u o o i s"), S("Lửa","l u w a r"), S("Đường","d d u o w n g f"),
            S("Bước","b u w o w c s"), S("Lượng","l u w o w n g j"), S("Hướng","h u w o w n g s"),
            S("Vượt","v u w o w t j"), S("Xuống","x u o o n g s"), S("Ruộng","r u o o n g j"),
            S("Thước","t h u w o w c s"), S("Trước","t r u w o w c s"), S("Chước","c h u w o w c s"),
            S("Ướt","u w o w t s"), S("Mượt","m u w o w t j"), S("Cước","c u w o w c s"),
            S("Giường","g i u w o w n g f"), S("Chưa","c h u w a"), S("Thưa","t h u w a"),
            S("Vừa","v u w a f"), S("Xưa","x u w a"), S("Chừng","c h u w n g f"),
            S("Lấy","l a a y s")
        });
        return Wrap(item1, item2, item3, item4);
    }

    // ═══════════════════════════════════════════════════
    //  Cao cấp — two-syllable phrases (space-separated)
    // ═══════════════════════════════════════════════════
    private static string BuildEnchanting3()
    {
        var item1 = BuildItem("I_DIAMOND_PICKAXE", "Cúp Kim Cương", new[] {
            S("Sắc bén","s a w c s space b e n s"), S("Đẩy lùi","d d a a y r space l u i f"),
            S("Bảo vệ","b a o r space v e e j"), S("Gia tài","g i a space t a i f"),
            S("Chậm rơi","c h a a m j space r o w i"), S("Đào sâu","d d a o space s a a u"),
            S("Thần tốc","t h a a n f space t o o c s"), S("Phá hủy","p h a s space h u r y"),
            S("Tìm vàng","t i m f space v a n g f"), S("Phép lạ","p h e p s space l a j"),
            S("Đào mỏ","d d a o space m o r"), S("Quặng đỏ","q u a w n g j space d d o r"),
            S("Kim cương","k i m space c u w o w n g"), S("Nấu chảy","n a a u s space c h a r y"),
            S("Bền vững","b e e n f space v u w n g x"), S("Cứng rắn","c u w n g s space r a w n s"),
            S("Khai phá","k h a i space p h a s"), S("Mạnh mẽ","m a n h j space m e x"),
            S("Dẻo dai","d e o r space d a i"), S("Bất diệt","b a a t s space d i e e t j"),
            S("Chói lọi","c h o i s space l o j i"), S("Kho báu","k h o space b a u s"),
            S("Quý hiếm","q u y s space h i e e m s"), S("Đá quý","d d a s space q u y s"),
            S("Siêu cấp","s i e e u space c a a p s")
        });
        var item2 = BuildItem("I_DIAMOND_SWORD", "Kiếm Kim Cương", new[] {
            S("Tàng hình","t a n g f space h i n h f"), S("Xuyên thấu","x u y e e n space t h a a u s"),
            S("Sức mạnh","s u w c s space m a n h j"), S("Lửa rực","l u w a r space r u w c j"),
            S("Vô tận","v o o space t a a n j"), S("Chém nhanh","c h e m s space n h a n h"),
            S("Phản đòn","p h a n r space d d o n f"), S("Sấm sét","s a a m s space s e s t s"),
            S("Bão lửa","b a x o space l u w a r"), S("Đóng băng","d d o n g s space b a w n g"),
            S("Độc tố","d d o o c j space t o o s"), S("Hút máu","h u t s space m a u s"),
            S("Chí mạng","c h i s space m a n g j"), S("Linh hồn","l i n h space h o o n f"),
            S("Cuồng nộ","c u o o n g f space n o o j"), S("Thiên lôi","t h i e e n space l o o i"),
            S("Tối thượng","t o o i s space t h u w o w n g j"), S("Kiếm khí","k i e e m s space k h i s"),
            S("Hỗn loạn","h o o n x space l o a j n"), S("Vũ bão","v u x space b a x o"),
            S("Sát thương","s a t s space t h u w o w n g"), S("Phong ấn","p h o n g space a a n s"),
            S("Kiên cường","k i e e n space c u w o w n g f"), S("Bùng nổ","b u n g f space n o o r"),
            S("Thép gai","t h e p s space g a i")
        });
        var item3 = BuildItem("I_DIAMOND_CHESTPLATE", "Giáp Kim Cương", new[] {
            S("Phân liệt","p h a a n space l i e e t j"), S("Tầm đánh","t a a m f space d d a n h s"),
            S("Gắn bó","g a w n s space b o s"), S("Nhịp độ","n h i p j space d d o o j"),
            S("Kháng cự","k h a n g s space c u w j"), S("Phòng thủ","p h o n g f space t h u r"),
            S("Chống đỡ","c h o o n g s space d d o x"), S("Hấp thụ","h a a p s space t h u j"),
            S("Giáp sắt","g i a p s space s a w t s"), S("Tường lửa","t u w o w n g f space l u w a r"),
            S("Mạng nhện","m a n g j space n h e e n j"), S("Bất tử","b a a t s space t u w r"),
            S("Thần hộ","t h a a n f space h o o j"), S("Khiên chắn","k h i e e n space c h a w n s"),
            S("Rào cản","r a o f space c a n r"), S("Né tránh","n e s space t r a n h s"),
            S("Bọc thép","b o j c space t h e p s"), S("Che chắn","c h e space c h a w n s"),
            S("Phản hồi","p h a n r space h o o i f"), S("Lá chắn","l a s space c h a w n s"),
            S("Hộ thể","h o o j space t h e e r"), S("Áo giáp","a o s space g i a p s"),
            S("Cứu hộ","c u w u s space h o o j"), S("Toàn năng","t o a n f space n a w n g"),
            S("Vững chãi","v u w n g x space c h a x i")
        });
        return Wrap(item1, item2, item3);
    }
}
