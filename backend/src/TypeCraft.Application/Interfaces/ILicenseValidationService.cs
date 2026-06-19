namespace TypeCraft.Application.Interfaces;

public interface ILicenseValidationService
{
    Task<bool> IsLicenseValidAsync();
}
