using System.Net;
using System.Net.Http.Headers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.Infrastructure.Services;

public class LicenseValidationService : ILicenseValidationService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _config;
    private readonly ILogger<LicenseValidationService> _logger;
    
    private static bool _isLicenseValid = true;
    private static DateTime _lastChecked = DateTime.MinValue;
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);
    private static readonly SemaphoreSlim _semaphore = new SemaphoreSlim(1, 1);

    public LicenseValidationService(HttpClient httpClient, IConfiguration config, ILogger<LicenseValidationService> logger)
    {
        _httpClient = httpClient;
        _config = config;
        _logger = logger;
        
        _httpClient.BaseAddress = new Uri("https://api.openai.com/v1/");
    }

    public async Task<bool> IsLicenseValidAsync()
    {
        if (DateTime.UtcNow - _lastChecked < CacheDuration)
        {
            return _isLicenseValid;
        }

        await _semaphore.WaitAsync();
        try
        {
            // Double-check
            if (DateTime.UtcNow - _lastChecked < CacheDuration)
            {
                return _isLicenseValid;
            }

            var apiKey = ApiKeyProtector.ResolveApiKey(_config["OpenAI:ApiKey"]);
            if (string.IsNullOrEmpty(apiKey) || apiKey == "YOUR_API_KEY")
            {
                _logger.LogWarning("OpenAI API Key is missing or invalid. Application is locked.");
                _isLicenseValid = false;
                _lastChecked = DateTime.UtcNow;
                return false;
            }

            var request = new HttpRequestMessage(HttpMethod.Get, "models");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            try
            {
                var response = await _httpClient.SendAsync(request);
                
                if (response.IsSuccessStatusCode)
                {
                    _isLicenseValid = true;
                }
                else if (response.StatusCode == HttpStatusCode.Unauthorized)
                {
                    _logger.LogError("OpenAI API Key is unauthorized (deleted or expired). Application locked.");
                    _isLicenseValid = false;
                }
                else
                {
                    _logger.LogWarning($"OpenAI API returned {response.StatusCode}. Assuming license is temporarily valid.");
                    _isLicenseValid = true;
                }
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "Network error checking license. Assuming valid to prevent false positives.");
                // Retain previous state or assume valid
            }

            _lastChecked = DateTime.UtcNow;
            return _isLicenseValid;
        }
        finally
        {
            _semaphore.Release();
        }
    }
}
