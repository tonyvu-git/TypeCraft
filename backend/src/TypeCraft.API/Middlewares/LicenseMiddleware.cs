using System.Text.Json;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Middlewares;

public class LicenseMiddleware
{
    private readonly RequestDelegate _next;
    private readonly IConfiguration _configuration;

    public LicenseMiddleware(RequestDelegate next, IConfiguration configuration)
    {
        _next = next;
        _configuration = configuration;
    }

    public async Task InvokeAsync(HttpContext context, ILicenseValidationService licenseService)
    {
        var enforceKillSwitch = _configuration.GetValue<bool>("License:EnforceKillSwitch");

        if (enforceKillSwitch)
        {
            // Check license state only when kill-switch enforcement is enabled
            var isLicenseValid = await licenseService.IsLicenseValidAsync();

            if (!isLicenseValid)
            {
                // Block all /api requests
                if (context.Request.Path.StartsWithSegments("/api"))
                {
                    context.Response.StatusCode = StatusCodes.Status402PaymentRequired;
                    context.Response.ContentType = "application/json";
                    
                    var result = JsonSerializer.Serialize(new { error = "API_EXPIRED" });
                    await context.Response.WriteAsync(result);
                    return;
                }
            }
        }

        await _next(context);
    }
}
