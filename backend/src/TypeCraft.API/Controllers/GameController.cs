using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/game")]
[Authorize]
public class GameController : ControllerBase
{
    private readonly IGameService _gameService;

    public GameController(IGameService gameService) => _gameService = gameService;

    [HttpPost("sessions")]
    public async Task<ActionResult<SessionDto>> StartSession(StartSessionRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var session = await _gameService.StartSessionAsync(userId, request);
        return Ok(session);
    }

    [HttpPut("sessions/{id}")]
    public async Task<ActionResult<SessionDto>> EndSession(Guid id, EndSessionRequest request)
    {
        var session = await _gameService.EndSessionAsync(id, request);
        return Ok(session);
    }

    [HttpDelete("sessions/{id}")]
    public async Task<IActionResult> CancelSession(Guid id)
    {
        await _gameService.CancelSessionAsync(id);
        return NoContent();
    }
}
