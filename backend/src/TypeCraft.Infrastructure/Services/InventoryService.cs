using Microsoft.EntityFrameworkCore;
using System.Collections.Concurrent;
using System.Text.Json;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Entities;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class InventoryService : IInventoryService
{
    private readonly AppDbContext _db;

    // In-memory store for pending craft challenges (token -> recipeId + userId + expiry)
    private static readonly ConcurrentDictionary<string, CraftChallenge> _pendingCrafts = new();

    private record CraftChallenge(string RecipeId, Guid UserId, DateTime ExpiresAt);

    public InventoryService(AppDbContext db) => _db = db;

    public async Task<List<InventoryItemDto>> GetByUserAsync(Guid userId)
    {
        return await _db.UserInventories
            .Where(i => i.UserId == userId)
            .Include(i => i.Item)
            .Select(i => new InventoryItemDto(i.InventoryId, i.ItemId, i.Item.Name, i.Quantity, i.Item.MaxStackSize, i.Durability, i.Item.MaxDurability))
            .ToListAsync();
    }

    public async Task<List<CraftingRecipeDto>> GetRecipesAsync()
    {
        return await _db.CraftingRecipes
            .Include(r => r.ResultItem)
            .Select(r => new CraftingRecipeDto(
                r.RecipeId,
                r.ResultItemId,
                r.ResultItem.Name,
                r.Requirements,
                r.TypingChallenge))
            .ToListAsync();
    }

    // =============================================
    //  CRAFTING STEP 1: Start — Validate & Issue Token
    // =============================================

    public async Task<CraftStartResponse> StartCraftAsync(Guid userId, string recipeId)
    {
        var recipe = await _db.CraftingRecipes
            .Include(r => r.ResultItem)
            .FirstOrDefaultAsync(r => r.RecipeId == recipeId)
            ?? throw new InvalidOperationException("Recipe not found");

        // Parse requirements: {"I_WOOD": 3, "I_STONE": 2}
        var requirements = JsonSerializer.Deserialize<Dictionary<string, int>>(recipe.Requirements)
            ?? throw new InvalidOperationException("Invalid recipe requirements");

        // Check user has enough resources
        var userItems = await _db.UserInventories
            .Where(i => i.UserId == userId)
            .ToListAsync();

        foreach (var (itemId, qty) in requirements)
        {
            var owned = userItems.FirstOrDefault(i => i.ItemId == itemId);
            if (owned == null || owned.Quantity < qty)
                throw new InvalidOperationException($"Not enough {itemId}. Need {qty}, have {owned?.Quantity ?? 0}.");
        }

        // Parse typing challenge
        var challenge = JsonSerializer.Deserialize<string[]>(recipe.TypingChallenge) ?? Array.Empty<string>();

        // Generate token (expires in 5 minutes)
        var token = Guid.NewGuid().ToString("N");
        _pendingCrafts[token] = new CraftChallenge(recipeId, userId, DateTime.UtcNow.AddMinutes(5));

        // Cleanup expired tokens
        var expired = _pendingCrafts.Where(kvp => kvp.Value.ExpiresAt < DateTime.UtcNow).Select(kvp => kvp.Key).ToList();
        foreach (var key in expired) _pendingCrafts.TryRemove(key, out _);

        return new CraftStartResponse(token, challenge, recipe.ResultItem.Name);
    }

    // =============================================
    //  CRAFTING STEP 2: Complete — Verify & Grant Item
    // =============================================

    public async Task<InventoryItemDto> CompleteCraftAsync(Guid userId, CraftCompleteRequest request)
    {
        // Validate token
        if (!_pendingCrafts.TryRemove(request.Token, out var challenge))
            throw new InvalidOperationException("Invalid or expired craft token.");

        if (challenge.UserId != userId)
            throw new InvalidOperationException("Token does not belong to this user.");

        if (challenge.ExpiresAt < DateTime.UtcNow)
            throw new InvalidOperationException("Craft token has expired. Please start again.");

        // Verify typing performance (anti-cheat: must actually type)
        if (request.WPM < 10)
            throw new InvalidOperationException("Typing speed too low. Please type the challenge words.");

        if (request.Accuracy < 50)
            throw new InvalidOperationException("Accuracy too low. Please type more carefully.");

        // Re-fetch recipe and validate resources (could have changed since start)
        var recipe = await _db.CraftingRecipes
            .Include(r => r.ResultItem)
            .FirstOrDefaultAsync(r => r.RecipeId == challenge.RecipeId)
            ?? throw new InvalidOperationException("Recipe not found");

        var requirements = JsonSerializer.Deserialize<Dictionary<string, int>>(recipe.Requirements)
            ?? throw new InvalidOperationException("Invalid recipe requirements");

        var userItems = await _db.UserInventories
            .Where(i => i.UserId == userId)
            .ToListAsync();

        foreach (var (itemId, qty) in requirements)
        {
            var owned = userItems.FirstOrDefault(i => i.ItemId == itemId);
            if (owned == null || owned.Quantity < qty)
                throw new InvalidOperationException($"Not enough {itemId}. Need {qty}, have {owned?.Quantity ?? 0}.");
        }

        // Deduct resources
        foreach (var (itemId, qty) in requirements)
        {
            var owned = userItems.First(i => i.ItemId == itemId);
            owned.Quantity -= qty;
            if (owned.Quantity <= 0)
                _db.UserInventories.Remove(owned);
        }

        // Check inventory slot capacity
        var user = await _db.Users.FindAsync(userId);
        var maxSlots = Math.Min(63, 36 + ((user?.CurrentLevel ?? 1) / 5) * 9);

        var existing = userItems.FirstOrDefault(i => i.ItemId == recipe.ResultItemId);
        if (existing != null)
        {
            existing.Quantity += 1;
        }
        else
        {
            // Need a new slot
            var currentSlots = await _db.UserInventories.CountAsync(i => i.UserId == userId);
            if (currentSlots >= maxSlots)
                throw new InvalidOperationException("Inventory full! Sell or use items to make room.");

            existing = new UserInventory
            {
                UserId = userId,
                ItemId = recipe.ResultItemId,
                Quantity = 1,
                Durability = recipe.ResultItem.MaxDurability
            };
            _db.UserInventories.Add(existing);
        }

        await _db.SaveChangesAsync();

        return new InventoryItemDto(existing.InventoryId, existing.ItemId, recipe.ResultItem.Name, existing.Quantity, recipe.ResultItem.MaxStackSize, existing.Durability, recipe.ResultItem.MaxDurability);
    }

    public async Task MergeItemsAsync(Guid userId, Guid sourceId, Guid targetId)
    {
        if (sourceId == targetId) return;

        var source = await _db.UserInventories
            .Include(i => i.Item)
            .FirstOrDefaultAsync(i => i.InventoryId == sourceId && i.UserId == userId);
        var target = await _db.UserInventories
            .Include(i => i.Item)
            .FirstOrDefaultAsync(i => i.InventoryId == targetId && i.UserId == userId);

        if (source == null || target == null)
            throw new InvalidOperationException("Item not found");

        if (source.ItemId != target.ItemId)
            throw new InvalidOperationException("Cannot merge different items");

        // Validate MaxStackSize
        var maxStack = source.Item.MaxStackSize;
        if (target.Quantity + source.Quantity > maxStack)
            throw new InvalidOperationException($"Cannot merge: exceeds max stack size of {maxStack}.");

        target.Quantity += source.Quantity;
        _db.UserInventories.Remove(source);

        await _db.SaveChangesAsync();
    }

    public async Task<UserDto> UseItemAsync(Guid userId, string itemId)
    {
        var user = await _db.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found");

        var userItem = await _db.UserInventories
            .Include(i => i.Item)
            .FirstOrDefaultAsync(i => i.UserId == userId && i.ItemId == itemId);

        if (userItem == null || userItem.Quantity <= 0)
            throw new InvalidOperationException("You do not own this item");

        var item = userItem.Item;
        if (item.ItemType != TypeCraft.Domain.Enums.ItemType.Consumable)
            throw new InvalidOperationException("This item cannot be used");

        // Apply potion effect
        if (itemId == "I_POTION_XP_30") user.ActiveXpBoostMultiplier = 0.3f;
        else if (itemId == "I_POTION_XP_50") user.ActiveXpBoostMultiplier = 0.5f;
        else if (itemId == "I_POTION_XP_80") user.ActiveXpBoostMultiplier = 0.8f;
        else throw new InvalidOperationException("Unknown consumable effect");

        user.XpBoostEndTime = DateTime.UtcNow.AddMinutes(10);

        // Deduct 1 item
        userItem.Quantity -= 1;
        if (userItem.Quantity <= 0)
        {
            _db.UserInventories.Remove(userItem);
        }

        await _db.SaveChangesAsync();

        return new UserDto(user.UserId, user.Username, user.DisplayName, user.Role,
            user.TotalXP, user.CurrentLevel, user.StreakDays, user.GoldBalance, user.ActiveSkinId, user.ActivePickaxeId, user.ActiveSwordId, user.ActiveXpBoostMultiplier, user.XpBoostEndTime);
    }
    public async Task<UserDto> EquipToolAsync(Guid userId, Guid inventoryId)
    {
        var user = await _db.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found");

        var inventoryItem = await _db.UserInventories
            .Include(i => i.Item)
            .FirstOrDefaultAsync(i => i.InventoryId == inventoryId && i.UserId == userId);

        if (inventoryItem == null || inventoryItem.Quantity <= 0)
            throw new InvalidOperationException("You do not own this item");

        var itemType = inventoryItem.Item.ItemType;
        if (itemType != TypeCraft.Domain.Enums.ItemType.Tool && itemType != TypeCraft.Domain.Enums.ItemType.Weapon)
            throw new InvalidOperationException("This item cannot be equipped as a tool or weapon");

        // Simple logic: if it's a pickaxe (Tool), equip it to pickaxe slot
        // If it's a sword (Weapon), equip it to sword slot
        if (itemType == TypeCraft.Domain.Enums.ItemType.Tool)
        {
            if (user.ActivePickaxeId == inventoryId) user.ActivePickaxeId = null; // unequip
            else user.ActivePickaxeId = inventoryId;
        }
        else if (itemType == TypeCraft.Domain.Enums.ItemType.Weapon)
        {
            if (user.ActiveSwordId == inventoryId) user.ActiveSwordId = null; // unequip
            else user.ActiveSwordId = inventoryId;
        }

        await _db.SaveChangesAsync();
        return new UserDto(user.UserId, user.Username, user.DisplayName, user.Role,
            user.TotalXP, user.CurrentLevel, user.StreakDays, user.GoldBalance, user.ActiveSkinId, user.ActivePickaxeId, user.ActiveSwordId, user.ActiveXpBoostMultiplier, user.XpBoostEndTime);
    }
}
