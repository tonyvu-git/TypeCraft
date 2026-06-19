using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Enums;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "SystemAdmin,TenantAdmin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;
    private readonly TypeCraft.Infrastructure.Data.AppDbContext _db;

    public AdminController(IAdminService adminService, TypeCraft.Infrastructure.Data.AppDbContext db)
    {
        _adminService = adminService;
        _db = db;
    }

    private UserRole GetCurrentUserRole() => Enum.Parse<UserRole>(User.FindFirstValue(ClaimTypes.Role)!);
    
    private Guid? GetCurrentUserTenantId()
    {
        var tenantClaim = User.FindFirstValue("tenantId");
        return string.IsNullOrEmpty(tenantClaim) ? null : Guid.Parse(tenantClaim);
    }

    [HttpGet("users")]
    public async Task<ActionResult<List<UserAdminDto>>> GetUsers()
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            var users = await _adminService.GetUsersAsync(role, tenantId);
            return Ok(users);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
    }

    [HttpPost("users")]
    public async Task<ActionResult<UserAdminDto>> CreateUser([FromBody] CreateUserRequest request)
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            var user = await _adminService.CreateUserAsync(role, tenantId, request);
            return Ok(user);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPut("users/{id}")]
    public async Task<ActionResult<UserAdminDto>> UpdateUser(Guid id, [FromBody] UpdateUserRequest request)
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            var user = await _adminService.UpdateUserAsync(role, tenantId, id, request);
            return Ok(user);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    [HttpDelete("users/{id}")]
    public async Task<ActionResult> DeleteUser(Guid id)
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            await _adminService.DeleteUserAsync(role, tenantId, id);
            return NoContent();
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    [HttpPost("users/{id}/reset-password")]
    public async Task<ActionResult> ResetPassword(Guid id)
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            await _adminService.ResetPasswordAsync(role, tenantId, id, "123");
            return Ok(new { message = "Password reset to '123'" });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    [HttpPost("users/{id}/reset-progress")]
    public async Task<ActionResult> ResetProgress(Guid id)
    {
        try
        {
            var role = GetCurrentUserRole();
            var tenantId = GetCurrentUserTenantId();
            await _adminService.ResetProgressAsync(role, tenantId, id);
            return Ok(new { message = "Progress reset successfully" });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("tenants")]
    [Authorize(Roles = "SystemAdmin")]
    public async Task<ActionResult<List<TenantDto>>> GetTenants()
    {
        var tenants = await _adminService.GetTenantsAsync();
        return Ok(tenants);
    }

    [HttpGet("items")]
    public async Task<ActionResult<List<AdminItemDto>>> GetItems()
    {
        var items = await _db.Items.Select(i => new AdminItemDto(
            i.ItemId, i.Name, i.Description, i.ItemType.ToString(), i.Rarity.ToString(), 
            i.MaxStackSize, i.BuyPrice, i.SellPrice, i.SpriteCol, i.SpriteRow
        )).ToListAsync();
        return Ok(items);
    }

    [HttpPut("items/{id}/sprite")]
    public async Task<ActionResult> UpdateItemSprite(string id, [FromBody] UpdateItemSpriteRequest request)
    {
        var item = await _db.Items.FindAsync(id);
        if (item == null) return NotFound(new { error = "Item not found" });

        item.SpriteCol = request.SpriteCol;
        item.SpriteRow = request.SpriteRow;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Sprite updated successfully" });
    }

    // ── Lesson Management ──

    [HttpGet("lessons")]
    public async Task<ActionResult<List<AdminLessonDto>>> GetLessons()
    {
        var role = GetCurrentUserRole();
        var tenantId = GetCurrentUserTenantId();

        var query = _db.Lessons.AsQueryable();
        if (role != UserRole.SystemAdmin)
            query = query.Where(l => l.TenantId == null || l.TenantId == tenantId);

        var lessons = await query
            .OrderBy(l => l.RequiredLevel)
            .Select(l => new AdminLessonDto(
                l.LessonId, l.Title, l.GameMode.ToString(), l.TargetBPM,
                l.RequiredLevel, l.ContentData, l.TenantId))
            .ToListAsync();

        return Ok(lessons);
    }

    [HttpPut("lessons/{id}/content")]
    public async Task<ActionResult> UpdateLessonContent(Guid id, [FromBody] UpdateLessonContentRequest request)
    {
        var lesson = await _db.Lessons.FindAsync(id);
        if (lesson == null) return NotFound(new { error = "Lesson not found" });

        // Verify ownership: SystemAdmin can edit any, TenantAdmin only their own
        var role = GetCurrentUserRole();
        var tenantId = GetCurrentUserTenantId();
        if (role != UserRole.SystemAdmin && lesson.TenantId != tenantId)
            return Forbid();

        lesson.ContentData = request.ContentData;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Lesson content updated successfully" });
    }
}
