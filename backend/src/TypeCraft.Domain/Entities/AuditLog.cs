namespace TypeCraft.Domain.Entities;

public class AuditLog
{
    public Guid LogId { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public Guid RecordId { get; set; }
    public string? OldValues { get; set; } // JSON
    public string? NewValues { get; set; } // JSON
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
