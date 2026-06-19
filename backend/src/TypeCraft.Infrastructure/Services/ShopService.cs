using Microsoft.EntityFrameworkCore;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Entities;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class ShopService : IShopService
{
    private readonly AppDbContext _db;

    public ShopService(AppDbContext db) => _db = db;

    public async Task<List<ShopItemDto>> GetShopItemsAsync()
    {
        return await _db.Items
            .Where(i => i.BuyPrice != null || i.SellPrice != null)
            .Select(i => new ShopItemDto(
                i.ItemId, i.Name, i.Description,
                i.BuyPrice, i.SellPrice,
                i.ItemType.ToString(), i.Rarity.ToString()))
            .ToListAsync();
    }

    public async Task<ShopTransactionDto> BuyAsync(Guid userId, BuyRequest request)
    {
        var item = await _db.Items.FindAsync(request.ItemId)
            ?? throw new InvalidOperationException("Item not found");

        if (item.BuyPrice == null)
            throw new InvalidOperationException("This item is not for sale");

        var totalCost = item.BuyPrice.Value * request.Quantity;

        // Check user has enough Gold
        var user = await _db.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found");

        if (user.GoldBalance < totalCost)
            throw new InvalidOperationException($"Not enough Gold. Need {totalCost}, have {user.GoldBalance}.");

        // Check inventory slot capacity
        var existing = await _db.UserInventories
            .FirstOrDefaultAsync(i => i.UserId == userId && i.ItemId == request.ItemId);

        if (existing == null)
        {
            // Need a new slot — check capacity
            var maxSlots = Math.Min(63, 36 + (user.CurrentLevel / 5) * 9);
            var currentSlots = await _db.UserInventories.CountAsync(i => i.UserId == userId);
            if (currentSlots >= maxSlots)
                throw new InvalidOperationException("Inventory full! Sell or use items to make room.");
        }

        // Deduct gold
        user.GoldBalance -= totalCost;

        // Add or increment item
        if (existing != null)
        {
            existing.Quantity += request.Quantity;
        }
        else
        {
            existing = new UserInventory
            {
                UserId = userId,
                ItemId = request.ItemId,
                Quantity = request.Quantity,
            };
            _db.UserInventories.Add(existing);
        }

        await _db.SaveChangesAsync();
        return new ShopTransactionDto(
            new InventoryItemDto(existing.InventoryId, existing.ItemId, item.Name, existing.Quantity, item.MaxStackSize),
            user.GoldBalance
        );
    }

    public async Task<ShopTransactionDto> SellAsync(Guid userId, SellRequest request)
    {
        var item = await _db.Items.FindAsync(request.ItemId)
            ?? throw new InvalidOperationException("Item not found");

        if (item.SellPrice == null)
            throw new InvalidOperationException("This item cannot be sold");

        // Check user has enough of this item
        var userItem = await _db.UserInventories
            .FirstOrDefaultAsync(i => i.UserId == userId && i.ItemId == request.ItemId);

        if (userItem == null || userItem.Quantity < request.Quantity)
            throw new InvalidOperationException($"Not enough {item.Name}. Have {userItem?.Quantity ?? 0}, trying to sell {request.Quantity}.");

        var totalEarning = item.SellPrice.Value * request.Quantity;

        // Deduct items
        userItem.Quantity -= request.Quantity;
        if (userItem.Quantity <= 0)
            _db.UserInventories.Remove(userItem);

        // Add gold to user balance
        var user = await _db.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found");
        user.GoldBalance += totalEarning;

        await _db.SaveChangesAsync();
        // Return updated user gold info
        return new ShopTransactionDto(
            new InventoryItemDto(userItem.InventoryId, userItem.ItemId, item.Name, userItem.Quantity, item.MaxStackSize),
            user.GoldBalance
        );
    }

    public async Task<UserDto> EquipSkinAsync(Guid userId, string? skinId)
    {
        var user = await _db.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found");

        if (skinId != null)
        {
            // Verify user owns the skin
            var skinInv = await _db.UserInventories
                .FirstOrDefaultAsync(i => i.UserId == userId && i.ItemId == skinId);
            if (skinInv == null)
                throw new InvalidOperationException("You don't own this skin");

            var skinItem = await _db.Items.FindAsync(skinId);
            if (skinItem?.ItemType != TypeCraft.Domain.Enums.ItemType.Skin)
                throw new InvalidOperationException("This item is not a skin");
        }

        user.ActiveSkinId = skinId;
        await _db.SaveChangesAsync();

        return new UserDto(user.UserId, user.Username, user.DisplayName, user.Role,
            user.TotalXP, user.CurrentLevel, user.StreakDays, user.GoldBalance, user.ActiveSkinId, user.ActivePickaxeId, user.ActiveSwordId, user.ActiveXpBoostMultiplier, user.XpBoostEndTime);
    }

    public async Task<AnalyticsDto> GetAnalyticsAsync(Guid userId)
    {
        var sessions = await _db.TypingSessions
            .Where(s => s.UserId == userId && s.EndTime != null)
            .OrderByDescending(s => s.StartTime)
            .Take(20)
            .ToListAsync();

        var totalSessions = sessions.Count;
        var avgWPM = totalSessions > 0 ? sessions.Average(s => s.AverageBPM) : 0;
        var avgAccuracy = totalSessions > 0 ? sessions.Average(s => s.Accuracy) : 0;

        var recent = sessions.Take(10).Select(s => new SessionHistoryDto(
            s.StartTime, s.AverageBPM, s.Accuracy, (int)(s.AverageBPM * s.Accuracy / 10)
        )).ToList();

        var user = await _db.Users.FindAsync(userId);
        var heatmap = new Dictionary<string, int>();
        if (user != null && !string.IsNullOrEmpty(user.KeyboardHeatmap))
        {
            try
            {
                heatmap = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, int>>(user.KeyboardHeatmap);
            }
            catch { }
        }

        return new AnalyticsDto(totalSessions, Math.Round(avgWPM, 1), Math.Round(avgAccuracy, 1), recent, heatmap);
    }
}
