using Microsoft.EntityFrameworkCore;
using TypeCraft.Domain.Entities;
using TypeCraft.Domain.Interfaces;
using System.Text.Json;

namespace TypeCraft.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Lesson> Lessons => Set<Lesson>();
    public DbSet<UserProgress> UserProgress => Set<UserProgress>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<UserInventory> UserInventories => Set<UserInventory>();
    public DbSet<TypingSession> TypingSessions => Set<TypingSession>();
    public DbSet<CraftingRecipe> CraftingRecipes => Set<CraftingRecipe>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Keys
        modelBuilder.Entity<Tenant>().HasKey(t => t.TenantId);
        modelBuilder.Entity<User>().HasKey(u => u.UserId);
        modelBuilder.Entity<Lesson>().HasKey(l => l.LessonId);
        modelBuilder.Entity<UserProgress>().HasKey(p => p.ProgressId);
        modelBuilder.Entity<Item>().HasKey(i => i.ItemId);
        modelBuilder.Entity<UserInventory>().HasKey(i => i.InventoryId);
        modelBuilder.Entity<TypingSession>().HasKey(s => s.SessionId);
        modelBuilder.Entity<CraftingRecipe>().HasKey(r => r.RecipeId);
        modelBuilder.Entity<AuditLog>().HasKey(a => a.LogId);

        // Relationships
        modelBuilder.Entity<User>()
            .HasOne(u => u.Tenant)
            .WithMany(t => t.Users)
            .HasForeignKey(u => u.TenantId)
            .IsRequired(false);

        modelBuilder.Entity<Lesson>()
            .HasOne(l => l.Tenant)
            .WithMany(t => t.Lessons)
            .HasForeignKey(l => l.TenantId)
            .IsRequired(false);

        modelBuilder.Entity<UserProgress>()
            .HasOne(p => p.User).WithMany(u => u.Progress).HasForeignKey(p => p.UserId);
        modelBuilder.Entity<UserProgress>()
            .HasOne(p => p.Lesson).WithMany(l => l.UserProgress).HasForeignKey(p => p.LessonId);

        modelBuilder.Entity<UserInventory>()
            .HasOne(i => i.User).WithMany(u => u.Inventory).HasForeignKey(i => i.UserId);
        modelBuilder.Entity<UserInventory>()
            .HasOne(i => i.Item).WithMany().HasForeignKey(i => i.ItemId);

        modelBuilder.Entity<TypingSession>()
            .HasOne(s => s.User).WithMany(u => u.TypingSessions).HasForeignKey(s => s.UserId);
        modelBuilder.Entity<TypingSession>()
            .HasOne(s => s.Lesson).WithMany(l => l.TypingSessions).HasForeignKey(s => s.LessonId);

        modelBuilder.Entity<CraftingRecipe>()
            .HasOne(r => r.ResultItem).WithMany().HasForeignKey(r => r.ResultItemId);

        // Soft Delete global query filters
        modelBuilder.Entity<Tenant>().HasQueryFilter(t => !t.IsDeleted);
        modelBuilder.Entity<User>().HasQueryFilter(u => !u.IsDeleted);
        modelBuilder.Entity<Lesson>().HasQueryFilter(l => !l.IsDeleted);

        // Unique constraints
        modelBuilder.Entity<User>().HasIndex(u => u.Username).IsUnique();
        modelBuilder.Entity<Tenant>().HasIndex(t => t.Domain).IsUnique();

        // Enums stored as strings
        modelBuilder.Entity<User>().Property(u => u.Role).HasConversion<string>();
        modelBuilder.Entity<Lesson>().Property(l => l.GameMode).HasConversion<string>();
        modelBuilder.Entity<UserProgress>().Property(p => p.Status).HasConversion<string>();
        modelBuilder.Entity<Item>().Property(i => i.ItemType).HasConversion<string>();
        modelBuilder.Entity<Item>().Property(i => i.Rarity).HasConversion<string>();
    }

    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        // Auto-set Soft Delete timestamps
        foreach (var entry in ChangeTracker.Entries<ISoftDeletable>())
        {
            if (entry.State == EntityState.Deleted)
            {
                entry.State = EntityState.Modified;
                entry.Entity.IsDeleted = true;
                entry.Entity.DeletedAt = DateTime.UtcNow;
            }
        }

        // Audit Logging
        var auditEntries = new List<AuditLog>();
        foreach (var entry in ChangeTracker.Entries()
            .Where(e => e.State == EntityState.Modified || e.State == EntityState.Added))
        {
            if (entry.Entity is AuditLog) continue; // skip self

            var audit = new AuditLog
            {
                Action = entry.State == EntityState.Added ? "Create" : "Update",
                TableName = entry.Entity.GetType().Name,
                CreatedAt = DateTime.UtcNow,
            };

            if (entry.State == EntityState.Modified)
            {
                var oldValues = new Dictionary<string, object?>();
                var newValues = new Dictionary<string, object?>();
                foreach (var prop in entry.Properties.Where(p => p.IsModified))
                {
                    oldValues[prop.Metadata.Name] = prop.OriginalValue;
                    newValues[prop.Metadata.Name] = prop.CurrentValue;
                }
                audit.OldValues = JsonSerializer.Serialize(oldValues);
                audit.NewValues = JsonSerializer.Serialize(newValues);
            }
            else
            {
                var newValues = new Dictionary<string, object?>();
                foreach (var prop in entry.Properties)
                {
                    newValues[prop.Metadata.Name] = prop.CurrentValue;
                }
                audit.NewValues = JsonSerializer.Serialize(newValues);
            }

            auditEntries.Add(audit);
        }

        if (auditEntries.Any())
            AuditLogs.AddRange(auditEntries);

        return await base.SaveChangesAsync(ct);
    }
}
