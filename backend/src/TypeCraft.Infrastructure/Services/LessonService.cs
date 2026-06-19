using Microsoft.EntityFrameworkCore;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class LessonService : ILessonService
{
    private readonly AppDbContext _db;

    public LessonService(AppDbContext db) => _db = db;

    public async Task<List<LessonDto>> GetAllAsync(Guid? tenantId)
    {
        return await _db.Lessons
            .Where(l => l.TenantId == null || l.TenantId == tenantId)
            .Select(l => new LessonDto(l.LessonId, l.Title, l.GameMode, l.TargetBPM, l.RequiredLevel, l.ContentData))
            .ToListAsync();
    }

    public async Task<LessonDto?> GetByIdAsync(Guid lessonId)
    {
        return await _db.Lessons
            .Where(l => l.LessonId == lessonId)
            .Select(l => new LessonDto(l.LessonId, l.Title, l.GameMode, l.TargetBPM, l.RequiredLevel, l.ContentData))
            .FirstOrDefaultAsync();
    }
}
