using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/shop")]
[Authorize]
public class ShopController : ControllerBase
{
    private readonly IShopService _shopService;

    public ShopController(IShopService shopService) => _shopService = shopService;

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("items")]
    public async Task<ActionResult<List<ShopItemDto>>> GetShopItems()
    {
        var items = await _shopService.GetShopItemsAsync();
        return Ok(items);
    }

    [HttpPost("buy")]
    public async Task<ActionResult<ShopTransactionDto>> Buy([FromBody] BuyRequest request)
    {
        try
        {
            var result = await _shopService.BuyAsync(GetUserId(), request);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("sell")]
    public async Task<ActionResult<ShopTransactionDto>> Sell([FromBody] SellRequest request)
    {
        try
        {
            var result = await _shopService.SellAsync(GetUserId(), request);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("equip-skin")]
    public async Task<ActionResult<UserDto>> EquipSkin([FromBody] EquipSkinRequest request)
    {
        try
        {
            var result = await _shopService.EquipSkinAsync(GetUserId(), request.SkinId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<AnalyticsDto>> GetAnalytics()
    {
        var result = await _shopService.GetAnalyticsAsync(GetUserId());
        return Ok(result);
    }
}
