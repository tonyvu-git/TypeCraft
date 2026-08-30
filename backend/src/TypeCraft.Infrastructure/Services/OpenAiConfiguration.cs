using Microsoft.Extensions.Configuration;

namespace TypeCraft.Infrastructure.Services;

internal static class OpenAiConfiguration
{
    private static readonly string[] Placeholders =
    {
        "YOUR_API_KEY",
        "SET_VIA_USER_SECRETS_OR_ENV_VAR",
    };

    public static string? ResolveApiKey(IConfiguration configuration)
    {
        var apiKey = configuration["OpenAI:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            apiKey = configuration["OPENAI_API_KEY"];
        }

        apiKey = apiKey?.Trim();
        return string.IsNullOrWhiteSpace(apiKey) || Placeholders.Contains(apiKey)
            ? null
            : apiKey;
    }
}
