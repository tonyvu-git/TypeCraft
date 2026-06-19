using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/inventory")]
[Authorize]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService) => _inventoryService = inventoryService;

    [HttpGet]
    public async Task<ActionResult<List<InventoryItemDto>>> GetMyInventory()
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var items = await _inventoryService.GetByUserAsync(userId);
        return Ok(items);
    }

    [HttpPost("merge")]
    public async Task<ActionResult> Merge([FromBody] MergeInventoryRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            await _inventoryService.MergeItemsAsync(userId, request.SourceId, request.TargetId);
            return Ok(new { message = "Items merged successfully" });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("use")]
    public async Task<ActionResult<UserDto>> UseItem([FromBody] UseItemRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var user = await _inventoryService.UseItemAsync(userId, request.ItemId);
            return Ok(user);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("equip-tool")]
    public async Task<ActionResult<UserDto>> EquipTool([FromBody] EquipToolRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var user = await _inventoryService.EquipToolAsync(userId, request.InventoryId);
            return Ok(user);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
}

[ApiController]
[Route("api/crafting")]
[Authorize]
public class CraftingController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public CraftingController(IInventoryService inventoryService) => _inventoryService = inventoryService;

    [HttpGet("recipes")]
    public async Task<ActionResult<List<CraftingRecipeDto>>> GetRecipes()
    {
        var recipes = await _inventoryService.GetRecipesAsync();
        return Ok(recipes);
    }

    [HttpPost("start")]
    public async Task<ActionResult<CraftStartResponse>> StartCraft([FromBody] CraftItemRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var result = await _inventoryService.StartCraftAsync(userId, request.RecipeId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("complete")]
    public async Task<ActionResult<InventoryItemDto>> CompleteCraft([FromBody] CraftCompleteRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var result = await _inventoryService.CompleteCraftAsync(userId, request);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
}

