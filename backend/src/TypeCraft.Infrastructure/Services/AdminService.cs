using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;
using TypeCraft.Domain.Entities;
using TypeCraft.Domain.Enums;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.Infrastructure.Services;

public class AdminService : IAdminService
{
    private readonly AppDbContext _db;

    public AdminService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<UserAdminDto>> GetUsersAsync(UserRole currentUserRole, Guid? tenantId)
    {
        var query = _db.Users.AsQueryable();

        // If TenantAdmin, only show users in the same tenant
        if (currentUserRole == UserRole.TenantAdmin)
        {
            if (tenantId == null) throw new UnauthorizedAccessException("TenantAdmin must belong to a tenant.");
            query = query.Where(u => u.TenantId == tenantId);
        }
        else if (currentUserRole != UserRole.SystemAdmin)
        {
            throw new UnauthorizedAccessException("Only SystemAdmin or TenantAdmin can view users.");
        }

        var users = await query.ToListAsync();

        return users.Select(u => new UserAdminDto(
            u.UserId, 
            u.Username, 
            u.DisplayName, 
            u.Role, 
            u.TenantId, 
            u.IsDeleted,
            u.TotalInputTokens,
            u.TotalOutputTokens,
            u.CurrentLevel,
            u.TotalXP
        )).ToList();
    }

    public async Task<UserAdminDto> CreateUserAsync(UserRole currentUserRole, Guid? tenantId, CreateUserRequest request)
    {
        if (currentUserRole == UserRole.TenantAdmin)
        {
            if (tenantId == null) throw new UnauthorizedAccessException("TenantAdmin must belong to a tenant.");
            if (request.Role == UserRole.SystemAdmin || request.Role == UserRole.TenantAdmin)
                throw new UnauthorizedAccessException("TenantAdmin cannot create Admin roles.");
            if (request.TenantId != null && request.TenantId != tenantId)
                throw new UnauthorizedAccessException("TenantAdmin can only create users in their own tenant.");
        }
        else if (currentUserRole != UserRole.SystemAdmin)
        {
            throw new UnauthorizedAccessException("Only SystemAdmin or TenantAdmin can create users.");
        }

        if (await _db.Users.AnyAsync(u => u.Username == request.Username))
            throw new InvalidOperationException("Username already exists");

        var targetTenantId = currentUserRole == UserRole.TenantAdmin ? tenantId : request.TenantId;

        var user = new User
        {
            Username = request.Username,
            PasswordHash = HashPassword(request.Password),
            DisplayName = request.DisplayName,
            Role = request.Role,
            TenantId = targetTenantId
        };

        _db.Users.Add(user);
        
        if (request.Role == UserRole.Student)
        {
            _db.UserInventories.AddRange(
                new UserInventory { UserId = user.UserId, ItemId = "I_WOOD", Quantity = 20 },
                new UserInventory { UserId = user.UserId, ItemId = "I_STONE", Quantity = 10 },
                new UserInventory { UserId = user.UserId, ItemId = "I_WOODEN_PICKAXE", Quantity = 1, Durability = 50 },
                new UserInventory { UserId = user.UserId, ItemId = "I_POTION_XP_30", Quantity = 1 }
            );
        }

        await _db.SaveChangesAsync();

        return new UserAdminDto(user.UserId, user.Username, user.DisplayName, user.Role, user.TenantId, user.IsDeleted, user.TotalInputTokens, user.TotalOutputTokens, user.CurrentLevel, user.TotalXP);
    }

    public async Task<List<TenantDto>> GetTenantsAsync()
    {
        var tenants = await _db.Tenants.ToListAsync();
        return tenants.Select(t => new TenantDto(t.TenantId, t.Name, t.Domain, t.IsActive)).ToList();
    }

    private async Task<User> GetAuthorizedUserAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId)
    {
        var user = await _db.Users.FindAsync(targetUserId);
        if (user == null) throw new InvalidOperationException("User not found");

        if (currentUserRole == UserRole.TenantAdmin)
        {
            if (user.TenantId != tenantId)
                throw new UnauthorizedAccessException("Cannot modify user from another tenant");
            if (user.Role == UserRole.SystemAdmin || user.Role == UserRole.TenantAdmin)
                throw new UnauthorizedAccessException("Cannot modify Admin roles");
        }
        return user;
    }

    public async Task<UserAdminDto> UpdateUserAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId, UpdateUserRequest request)
    {
        var user = await GetAuthorizedUserAsync(currentUserRole, tenantId, targetUserId);
        
        if (currentUserRole == UserRole.TenantAdmin && (request.Role == UserRole.SystemAdmin || request.Role == UserRole.TenantAdmin))
            throw new UnauthorizedAccessException("TenantAdmin cannot assign Admin roles.");
            
        user.DisplayName = request.DisplayName;
        user.Role = request.Role;
        
        if (request.Role == UserRole.Student)
        {
            if (request.CurrentLevel.HasValue) user.CurrentLevel = request.CurrentLevel.Value;
            if (request.TotalXP.HasValue) user.TotalXP = request.TotalXP.Value;
        }
        
        await _db.SaveChangesAsync();
        return new UserAdminDto(user.UserId, user.Username, user.DisplayName, user.Role, user.TenantId, user.IsDeleted, user.TotalInputTokens, user.TotalOutputTokens, user.CurrentLevel, user.TotalXP);
    }

    public async Task DeleteUserAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId)
    {
        var user = await GetAuthorizedUserAsync(currentUserRole, tenantId, targetUserId);
        user.IsDeleted = true;
        user.DeletedAt = DateTime.UtcNow;
        user.Username = $"{user.Username}_del_{DateTime.UtcNow.Ticks}";
        await _db.SaveChangesAsync();
    }

    public async Task ResetPasswordAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId, string newPassword)
    {
        var user = await GetAuthorizedUserAsync(currentUserRole, tenantId, targetUserId);
        user.PasswordHash = HashPassword(newPassword);
        await _db.SaveChangesAsync();
    }

    public async Task ResetProgressAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId)
    {
        var user = await GetAuthorizedUserAsync(currentUserRole, tenantId, targetUserId);
        if (user.Role != UserRole.Student)
            throw new InvalidOperationException("Can only reset progress for students");
            
        user.CurrentLevel = 1;
        user.TotalXP = 0;
        user.KeyboardHeatmap = "{}";
        
        var sessions = await _db.TypingSessions.Where(s => s.UserId == targetUserId).ToListAsync();
        _db.TypingSessions.RemoveRange(sessions);
        
        await _db.SaveChangesAsync();
    }

    private static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return Convert.ToBase64String(salt) + ":" + Convert.ToBase64String(hash);
    }
}
