using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TypeCraft.Application.DTOs;
using TypeCraft.Infrastructure.Data;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/gamedata")]
public class GameDataController : ControllerBase
{
    private readonly AppDbContext _db;

    public GameDataController(AppDbContext db) => _db = db;

    [HttpGet("items")]
    public async Task<ActionResult<List<ItemManifestDto>>> GetItemManifest()
    {
        var items = await _db.Items
            .Select(i => new ItemManifestDto(i.ItemId, i.SpriteCol, i.SpriteRow))
            .ToListAsync();
        
        return Ok(items);
    }
}
