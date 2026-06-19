using TypeCraft.Application.DTOs;
using TypeCraft.Domain.Enums;

namespace TypeCraft.Application.Interfaces;

public interface IAdminService
{
    Task<List<UserAdminDto>> GetUsersAsync(UserRole currentUserRole, Guid? tenantId);
    Task<UserAdminDto> CreateUserAsync(UserRole currentUserRole, Guid? tenantId, CreateUserRequest request);
    Task<UserAdminDto> UpdateUserAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId, UpdateUserRequest request);
    Task DeleteUserAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId);
    Task ResetPasswordAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId, string newPassword);
    Task ResetProgressAsync(UserRole currentUserRole, Guid? tenantId, Guid targetUserId);
    Task<List<TenantDto>> GetTenantsAsync();
}
