namespace TypeCraft.Domain.Entities;

public class TypingSession
{
    public Guid SessionId { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid LessonId { get; set; }
    public DateTime StartTime { get; set; } = DateTime.UtcNow;
    public DateTime? EndTime { get; set; }
    public int AverageBPM { get; set; }
    public float Accuracy { get; set; }
    public int PeckingWarnings { get; set; }
    public string? AiCoachMessage { get; set; }
    public string? TelexAnalytics { get; set; }
    public float AppliedXpBoostMultiplier { get; set; } = 0f;

    // Navigation
    public User User { get; set; } = null!;
    public Lesson Lesson { get; set; } = null!;
}
