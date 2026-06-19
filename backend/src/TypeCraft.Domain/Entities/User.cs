using TypeCraft.Domain.Enums;
using TypeCraft.Domain.Interfaces;

namespace TypeCraft.Domain.Entities;

public class User : ISoftDeletable
{
    public Guid UserId { get; set; } = Guid.NewGuid();
    public Guid? TenantId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Student;
    public int TotalXP { get; set; }
    public int CurrentLevel { get; set; } = 1;
    public int StreakDays { get; set; }
    public int TotalInputTokens { get; set; } = 0;
    public int TotalOutputTokens { get; set; } = 0;
    public string KeyboardHeatmap { get; set; } = "{}";
    public int GoldBalance { get; set; } = 0; // In-game currency (separated from inventory)
    public string? ActiveSkinId { get; set; } // Currently equipped keyboard skin
    public Guid? ActivePickaxeId { get; set; } // Currently equipped pickaxe (UserInventory.InventoryId)
    public Guid? ActiveSwordId { get; set; } // Currently equipped sword (UserInventory.InventoryId)
    public float ActiveXpBoostMultiplier { get; set; } = 0f;
    public DateTime? XpBoostEndTime { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    // Navigation
    public Tenant? Tenant { get; set; }
    public ICollection<TypingSession> TypingSessions { get; set; } = new List<TypingSession>();
    public ICollection<UserInventory> Inventory { get; set; } = new List<UserInventory>();
    public ICollection<UserProgress> Progress { get; set; } = new List<UserProgress>();
}
