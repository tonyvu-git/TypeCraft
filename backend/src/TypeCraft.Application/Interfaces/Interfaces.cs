using TypeCraft.Application.DTOs;

namespace TypeCraft.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
}

public interface IGameService
{
    Task<SessionDto> StartSessionAsync(Guid userId, StartSessionRequest request);
    Task<SessionDto> EndSessionAsync(Guid sessionId, EndSessionRequest request);
    Task CancelSessionAsync(Guid sessionId);
}

public interface ILessonService
{
    Task<List<LessonDto>> GetAllAsync(Guid? tenantId);
    Task<LessonDto?> GetByIdAsync(Guid lessonId);
}

public interface IInventoryService
{
    Task<List<InventoryItemDto>> GetByUserAsync(Guid userId);
    Task<List<CraftingRecipeDto>> GetRecipesAsync();
    Task<CraftStartResponse> StartCraftAsync(Guid userId, string recipeId);
    Task<InventoryItemDto> CompleteCraftAsync(Guid userId, CraftCompleteRequest request);
    Task MergeItemsAsync(Guid userId, Guid sourceId, Guid targetId);
    Task<UserDto> UseItemAsync(Guid userId, string itemId);
    Task<UserDto> EquipToolAsync(Guid userId, Guid inventoryId);
}

public interface IShopService
{
    Task<List<ShopItemDto>> GetShopItemsAsync();
    Task<ShopTransactionDto> BuyAsync(Guid userId, BuyRequest request);
    Task<ShopTransactionDto> SellAsync(Guid userId, SellRequest request);
    Task<UserDto> EquipSkinAsync(Guid userId, string? skinId);
    Task<AnalyticsDto> GetAnalyticsAsync(Guid userId);
}

public interface ITenantProvider
{
    Guid? GetCurrentTenantId();
    void SetCurrentTenantId(Guid? tenantId);
}
