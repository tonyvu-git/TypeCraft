using System.Text.Json;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.API.Middlewares;

public class LicenseMiddleware
{
    private readonly RequestDelegate _next;

    public LicenseMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, ILicenseValidationService licenseService)
    {
        // Check license state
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

        await _next(context);
    }
}
