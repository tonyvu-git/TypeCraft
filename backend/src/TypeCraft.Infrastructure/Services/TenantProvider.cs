using TypeCraft.Application.Interfaces;

namespace TypeCraft.Infrastructure.Services;

public class TenantProvider : ITenantProvider
{
    private Guid? _tenantId;

    public Guid? GetCurrentTenantId() => _tenantId;
    public void SetCurrentTenantId(Guid? tenantId) => _tenantId = tenantId;
}
