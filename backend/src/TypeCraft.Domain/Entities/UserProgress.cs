using TypeCraft.Domain.Enums;

namespace TypeCraft.Domain.Entities;

public class UserProgress
{
    public Guid ProgressId { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid LessonId { get; set; }
    public ProgressStatus Status { get; set; } = ProgressStatus.Locked;
    public int HighestBPM { get; set; }
    public float HighestAccuracy { get; set; }
    public int StarsEarned { get; set; }

    // Navigation
    public User User { get; set; } = null!;
    public Lesson Lesson { get; set; } = null!;
}
