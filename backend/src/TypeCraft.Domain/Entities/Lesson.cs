using TypeCraft.Domain.Enums;
using TypeCraft.Domain.Interfaces;

namespace TypeCraft.Domain.Entities;

public class Lesson : ISoftDeletable
{
    public Guid LessonId { get; set; } = Guid.NewGuid();
    public Guid? TenantId { get; set; }
    public string Title { get; set; } = string.Empty;
    public GameMode GameMode { get; set; }
    public string ContentData { get; set; } = "{}"; // JSON
    public int TargetBPM { get; set; }
    public int RequiredLevel { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    // Navigation
    public Tenant? Tenant { get; set; }
    public ICollection<UserProgress> UserProgress { get; set; } = new List<UserProgress>();
    public ICollection<TypingSession> TypingSessions { get; set; } = new List<TypingSession>();
}
