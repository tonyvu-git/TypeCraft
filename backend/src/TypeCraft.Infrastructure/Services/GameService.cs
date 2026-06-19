using Microsoft.EntityFrameworkCore;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Entities;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class GameService : IGameService
{
    private readonly AppDbContext _db;
    private readonly IOpenAiService _openAiService;

    public GameService(AppDbContext db, IOpenAiService openAiService)
    {
        _db = db;
        _openAiService = openAiService;
    }

    public async Task<SessionDto> StartSessionAsync(Guid userId, StartSessionRequest request)
    {
        var user = await _db.Users.FindAsync(userId);
        float appliedBoost = 0f;
        if (user != null && user.XpBoostEndTime.HasValue && user.XpBoostEndTime.Value > DateTime.UtcNow)
        {
            appliedBoost = user.ActiveXpBoostMultiplier;
        }

        var session = new TypingSession
        {
            UserId = userId,
            LessonId = request.LessonId,
            AppliedXpBoostMultiplier = appliedBoost
        };
        _db.TypingSessions.Add(session);
        await _db.SaveChangesAsync();
        return ToDto(session);
    }

    public async Task<SessionDto> EndSessionAsync(Guid sessionId, EndSessionRequest request)
    {
        var session = await _db.TypingSessions
            .Include(s => s.Lesson)
            .Include(s => s.User)
            .FirstOrDefaultAsync(s => s.SessionId == sessionId)
            ?? throw new KeyNotFoundException("Session not found");

        session.EndTime = DateTime.UtcNow;
        session.AverageBPM = request.AverageBPM;
        session.Accuracy = request.Accuracy;
        session.PeckingWarnings = request.PeckingWarnings;

        if (request.TelexAnalytics != null)
        {
            session.TelexAnalytics = System.Text.Json.JsonSerializer.Serialize(request.TelexAnalytics);
        }

        // Calculate XP: BPM * 5 * accuracy%
        var xpGained = (int)(request.AverageBPM * 5 * (request.Accuracy / 100.0f));
        var user = await _db.Users.FindAsync(session.UserId);
        int newTotalXP = 0;
        int newLevel = 1;
        if (user != null)
        {
            if (session.AppliedXpBoostMultiplier > 0f)
            {
                xpGained = (int)(xpGained * (1.0f + session.AppliedXpBoostMultiplier));
            }

            user.TotalXP += xpGained;
            // Simple level calculation: level = floor(sqrt(totalXP / 100))
            user.CurrentLevel = Math.Max(1, (int)Math.Floor(Math.Pow(user.TotalXP / 100.0, 1.0 / 1.5)));
            newTotalXP = user.TotalXP;
            newLevel = user.CurrentLevel;
        }

        // Loot Generation
        var lootResult = GenerateLoot(session.Lesson?.GameMode ?? TypeCraft.Domain.Enums.GameMode.DarkCave, request.Score);
        var loot = lootResult.Items;
        
        // Gold goes directly to User.GoldBalance
        if (lootResult.GoldAmount > 0 && user != null)
        {
            user.GoldBalance += lootResult.GoldAmount;
            loot["Gold"] = lootResult.GoldAmount; // For display in UI overlay
        }

        // Slot validation: 36 base + 9 per 5 levels, max 63
        var maxSlots = Math.Min(63, 36 + ((user?.CurrentLevel ?? 1) / 5) * 9);
        var currentSlotCount = await _db.UserInventories
            .CountAsync(i => i.UserId == session.UserId);

        foreach (var drop in lootResult.Items.Where(d => d.Key != "Gold"))
        {
            var invItem = await _db.UserInventories
                .FirstOrDefaultAsync(i => i.UserId == session.UserId && i.ItemId == drop.Key);
            
            if (invItem != null)
            {
                invItem.Quantity += drop.Value;
            }
            else if (currentSlotCount < maxSlots)
            {
                _db.UserInventories.Add(new UserInventory
                {
                    UserId = session.UserId,
                    ItemId = drop.Key,
                    Quantity = drop.Value
                });
                currentSlotCount++;
            }
            // else: inventory full, item is lost (Gold was already added)
        }

        // Durability Loss
        string? brokenToolMessage = null;
        if (user != null)
        {
            var gameMode = session.Lesson?.GameMode ?? TypeCraft.Domain.Enums.GameMode.DarkCave;
            Guid? activeToolId = null;

            if (gameMode == TypeCraft.Domain.Enums.GameMode.Mining) activeToolId = user.ActivePickaxeId;
            else if (gameMode == TypeCraft.Domain.Enums.GameMode.Survival) activeToolId = user.ActiveSwordId;

            if (activeToolId.HasValue)
            {
                var tool = await _db.UserInventories.Include(i => i.Item).FirstOrDefaultAsync(i => i.InventoryId == activeToolId.Value);
                if (tool != null && tool.Durability.HasValue)
                {
                    int loss = 1 + request.PeckingWarnings;
                    tool.Durability -= loss;
                    if (tool.Durability <= 0)
                    {
                        brokenToolMessage = $"Oh no! Your {tool.Item.Name} has broken into pieces!";
                        _db.UserInventories.Remove(tool);
                        if (gameMode == TypeCraft.Domain.Enums.GameMode.Mining) user.ActivePickaxeId = null;
                        if (gameMode == TypeCraft.Domain.Enums.GameMode.Survival) user.ActiveSwordId = null;
                    }
                }
            }
        }

        // Calculate weak keys from KeyFrequencies
        var weakKeys = Array.Empty<string>();
        if (request.KeyFrequencies != null && request.KeyFrequencies.Any())
        {
            // Keys with lowest frequencies are "weak"
            var avgFreq = request.KeyFrequencies.Values.Average();
            weakKeys = request.KeyFrequencies
                .Where(kvp => kvp.Value < avgFreq)
                .OrderBy(kvp => kvp.Value)
                .Take(3)
                .Select(kvp => kvp.Key)
                .ToArray();
        }

        // Generate AI Coach message
        try
        {
            var feedback = await _openAiService.GetSteveFeedbackAsync(
                request.AverageBPM, 
                (int)request.Accuracy, 
                request.PeckingWarnings, 
                request.Score, 
                session.Lesson.GameMode.ToString(),
                request.RhythmScore,
                weakKeys,
                session.TelexAnalytics);
                
            session.AiCoachMessage = brokenToolMessage != null 
                ? $"{brokenToolMessage} {feedback.Message}" 
                : feedback.Message;
            session.User.TotalInputTokens += feedback.InputTokens;
            session.User.TotalOutputTokens += feedback.OutputTokens;
        }
        catch
        {
            // Fallback in case of error
            string fallbackMsg = request.PeckingWarnings > 2
                ? "Hey miner! Steve noticed you're hunting for keys. Keep your fingers on the home row!"
                : "Great job mining those blocks! Your rhythm is getting better!";
            session.AiCoachMessage = brokenToolMessage != null ? $"{brokenToolMessage} {fallbackMsg}" : fallbackMsg;
        }

        // Merge KeyboardHeatmap
        if (request.KeyFrequencies != null && request.KeyFrequencies.Any())
        {
            var heatmap = new Dictionary<string, int>();
            try
            {
                if (!string.IsNullOrEmpty(session.User.KeyboardHeatmap))
                    heatmap = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, int>>(session.User.KeyboardHeatmap) ?? new Dictionary<string, int>();
            }
            catch { }

            foreach (var kvp in request.KeyFrequencies)
            {
                var key = kvp.Key.ToUpper();
                if (heatmap.ContainsKey(key))
                    heatmap[key] += kvp.Value;
                else
                    heatmap[key] = kvp.Value;
            }
            session.User.KeyboardHeatmap = System.Text.Json.JsonSerializer.Serialize(heatmap);
        }

        await _db.SaveChangesAsync();
        var dto = ToDto(session);
        return dto with { Loot = loot, XpGained = xpGained, NewTotalXP = newTotalXP, NewLevel = newLevel, NewGoldBalance = user?.GoldBalance ?? 0 };
    }

    public async Task CancelSessionAsync(Guid sessionId)
    {
        var session = await _db.TypingSessions.FindAsync(sessionId);
        if (session != null && session.EndTime == null)
        {
            _db.TypingSessions.Remove(session);
            await _db.SaveChangesAsync();
        }
    }

    private record LootResult(Dictionary<string, int> Items, int GoldAmount);

    private LootResult GenerateLoot(TypeCraft.Domain.Enums.GameMode mode, int score)
    {
        var loot = new Dictionary<string, int>();
        var rand = new Random();
        int goldAmount = 0;
        
        // Multiplier based on score (e.g., 500 score -> 1.5x)
        double mult = 1.0 + Math.Min(2.0, score / 1000.0);

        if (mode == TypeCraft.Domain.Enums.GameMode.DarkCave)
        {
            loot["I_WOOD"] = (int)(rand.Next(3, 6) * mult);
            if (rand.NextDouble() > 0.3) loot["I_STONE"] = (int)(rand.Next(1, 4) * mult);
        }
        else if (mode == TypeCraft.Domain.Enums.GameMode.Mining)
        {
            loot["I_STONE"] = (int)(rand.Next(3, 6) * mult);
            if (rand.NextDouble() > 0.2) loot["I_IRON"] = (int)(rand.Next(1, 3) * mult);
            if (rand.NextDouble() > 0.7) goldAmount = (int)(1 * mult);
        }
        else if (mode == TypeCraft.Domain.Enums.GameMode.Survival)
        {
            loot["I_IRON"] = (int)(rand.Next(2, 5) * mult);
            if (rand.NextDouble() > 0.4) goldAmount = (int)(rand.Next(1, 3) * mult);
            if (rand.NextDouble() > 0.8) loot["I_DIAMOND"] = (int)(1 * mult);
        }
        else if (mode == TypeCraft.Domain.Enums.GameMode.Builder)
        {
            goldAmount = (int)(rand.Next(2, 4) * mult);
            if (rand.NextDouble() > 0.3) loot["I_DIAMOND"] = (int)(rand.Next(1, 3) * mult);
            if (rand.NextDouble() > 0.5) loot["I_IRON"] = (int)(rand.Next(2, 5) * mult);
        }
        else if (mode == TypeCraft.Domain.Enums.GameMode.EnchantingTable)
        {
            goldAmount = (int)(rand.Next(3, 6) * mult);
            if (rand.NextDouble() > 0.4) loot["I_DIAMOND"] = (int)(rand.Next(1, 4) * mult);
            if (rand.NextDouble() > 0.3) loot["I_GOLD"] = (int)(rand.Next(2, 5) * mult); // Note: Should we give Gold resource?
        }

        return new LootResult(loot, goldAmount);
    }

    private static SessionDto ToDto(TypingSession s)
    {
        Dictionary<string, object>? telex = null;
        if (!string.IsNullOrEmpty(s.TelexAnalytics))
        {
            try { telex = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object>>(s.TelexAnalytics); } catch { }
        }
        return new(s.SessionId, s.LessonId, s.StartTime, s.EndTime, s.AverageBPM, s.Accuracy, s.PeckingWarnings, s.AiCoachMessage, null, 0, 0, 1, 0, telex);
    }
}
