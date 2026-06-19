using TypeCraft.Domain.Enums;

namespace TypeCraft.Application.DTOs;

public record LoginRequest(string Username, string Password);
public record RegisterRequest(string Username, string Password, string DisplayName);
public record AuthResponse(string Token, UserDto User);

public record UserDto(Guid UserId, string Username, string DisplayName, UserRole Role, int TotalXP, int CurrentLevel, int StreakDays, int GoldBalance = 0, string? ActiveSkinId = null, Guid? ActivePickaxeId = null, Guid? ActiveSwordId = null, float ActiveXpBoostMultiplier = 0f, DateTime? XpBoostEndTime = null);
public record LessonDto(Guid LessonId, string Title, GameMode GameMode, int TargetBPM, int RequiredLevel, string? ContentData = null);
public record InventoryItemDto(Guid InventoryId, string ItemId, string ItemName, int Quantity, int MaxStackSize = 64, int? Durability = null, int? MaxDurability = null);
public record SessionDto(Guid SessionId, Guid LessonId, DateTime StartTime, DateTime? EndTime, int AverageBPM, float Accuracy, int PeckingWarnings, string? AiCoachMessage, Dictionary<string, int>? Loot = null, int XpGained = 0, int NewTotalXP = 0, int NewLevel = 1, int NewGoldBalance = 0, Dictionary<string, object>? TelexAnalytics = null);
public record StartSessionRequest(Guid LessonId);
public record EndSessionRequest(int AverageBPM, float Accuracy, int PeckingWarnings, int Score = 0, Dictionary<string, int>? KeyFrequencies = null, int RhythmScore = 100, Dictionary<string, object>? TelexAnalytics = null);
public record AnalyticsSummaryDto(int TotalSessions, double AverageWPM, double AverageAccuracy, int TotalPeckingWarnings);
public record CraftingRecipeDto(string RecipeId, string ResultItemId, string ResultItemName, string Requirements, string TypingChallenge);
public record CraftItemRequest(string RecipeId);
public record CraftStartResponse(string Token, string[] TypingChallenge, string RecipeName);
public record CraftCompleteRequest(string Token, int WPM, float Accuracy);
public record MergeInventoryRequest(Guid SourceId, Guid TargetId);
public record UseItemRequest(string ItemId);

// Shop DTOs
public record ShopItemDto(string ItemId, string Name, string Description, int? BuyPrice, int? SellPrice, string ItemType, string Rarity);
public record BuyRequest(string ItemId, int Quantity);
public record SellRequest(string ItemId, int Quantity);

// Analytics DTOs
public record SessionHistoryDto(DateTime StartTime, int AverageBPM, float Accuracy, int Score);
public record AnalyticsDto(int TotalSessions, double AverageWPM, double AverageAccuracy, List<SessionHistoryDto> RecentSessions, Dictionary<string, int>? KeyboardHeatmap);

// Skin DTOs
public record EquipSkinRequest(string? SkinId);
public record EquipToolRequest(Guid InventoryId);
public record ShopTransactionDto(InventoryItemDto Item, int NewGoldBalance);

// Admin DTOs
public record CreateUserRequest(string Username, string Password, string DisplayName, UserRole Role, Guid? TenantId = null);
public record UpdateUserRequest(string DisplayName, UserRole Role, int? CurrentLevel = null, int? TotalXP = null);
public record UserAdminDto(Guid UserId, string Username, string DisplayName, UserRole Role, Guid? TenantId, bool IsDeleted, int TotalInputTokens = 0, int TotalOutputTokens = 0, int CurrentLevel = 1, int TotalXP = 0);
public record TenantDto(Guid TenantId, string Name, string Domain, bool IsActive);
public record AdminItemDto(string ItemId, string Name, string Description, string ItemType, string Rarity, int MaxStackSize, int? BuyPrice, int? SellPrice, int SpriteCol, int SpriteRow);
public record UpdateItemSpriteRequest(int SpriteCol, int SpriteRow);

// Lesson Admin DTOs
public record AdminLessonDto(Guid LessonId, string Title, string GameMode, int TargetBPM, int RequiredLevel, string? ContentData, Guid? TenantId);
public record UpdateLessonContentRequest(string ContentData);

// Game Data DTOs
public record ItemManifestDto(string ItemId, int SpriteCol, int SpriteRow);
