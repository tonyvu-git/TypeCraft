using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TypeCraft.Application.DTOs;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Controllers;

[ApiController]
[Route("api/lessons")]
[Authorize]
public class LessonController : ControllerBase
{
    private readonly ILessonService _lessonService;
    private readonly ITenantProvider _tenantProvider;

    public LessonController(ILessonService lessonService, ITenantProvider tenantProvider)
    {
        _lessonService = lessonService;
        _tenantProvider = tenantProvider;
    }

    [HttpGet]
    public async Task<ActionResult<List<LessonDto>>> GetAll()
    {
        var lessons = await _lessonService.GetAllAsync(_tenantProvider.GetCurrentTenantId());
        return Ok(lessons);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<LessonDto>> GetById(Guid id)
    {
        var lesson = await _lessonService.GetByIdAsync(id);
        return lesson != null ? Ok(lesson) : NotFound();
    }
}
