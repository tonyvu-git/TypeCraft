using System;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TypeCraft.Application.Interfaces;

namespace TypeCraft.Infrastructure.Services
{
    public class OpenAiService : IOpenAiService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;
        private readonly ILogger<OpenAiService> _logger;

        public OpenAiService(HttpClient httpClient, IConfiguration config, ILogger<OpenAiService> logger)
        {
            _httpClient = httpClient;
            _config = config;
            _logger = logger;
            
            _httpClient.BaseAddress = new Uri("https://api.openai.com/v1/");
        }

        public async Task<(string Message, int InputTokens, int OutputTokens)> GetSteveFeedbackAsync(int wpm, int accuracy, int peckingWarnings, int score, string gameMode, int rhythmScore, string[] weakKeys, string? telexAnalytics = null)
        {
            var apiKey = ApiKeyProtector.ResolveApiKey(_config["OpenAI:ApiKey"]);
            var model = _config["OpenAI:Model"] ?? "gpt-4o-mini";

            if (string.IsNullOrEmpty(apiKey) || apiKey == "YOUR_API_KEY")
            {
                _logger.LogWarning("OpenAI API Key is missing or invalid. Using fallback message.");
                return (GetFallbackMessage(peckingWarnings), 0, 0);
            }

            var requestUri = "chat/completions";
            var systemPrompt = @"You are Steve from Minecraft, acting as a typing coach for children (8-12 years old). Speak briefly (1-2 sentences max), cheerfully, and use Minecraft metaphors (mining, crafting, diamonds, creepers, endermen, redstone, pickaxes, etc.). 
CRITICAL RULE: Always be highly creative and VARY your phrasing and metaphors. DO NOT use the same sentence structure or the exact same words twice!
You MUST speak in Vietnamese (Tiếng Việt). Evaluate their performance based on the provided JSON data. 
If peckingWarnings > 2, gently remind them to stop hunting for keys like a zombie and use all their fingers. 
If rhythmScore is low (< 70), tell them to keep a steady rhythm. 
If there are weakKeys, suggest practicing those keys. 
If the mode is EnchantingTable and telexAnalytics has high misplacedTones or confusionMap values, remind them to type the base letters before the tone keys or pay attention to specific confusing keys.";
            
            var userPrompt = $"{{\"wpm\": {wpm}, \"accuracy\": {accuracy}, \"peckingWarnings\": {peckingWarnings}, \"score\": {score}, \"mode\": \"{gameMode}\", \"rhythmScore\": {rhythmScore}, \"weakKeys\": [{string.Join(", ", weakKeys.Select(k => $"\"{k}\""))}]";
            if (!string.IsNullOrEmpty(telexAnalytics))
            {
                userPrompt += $", \"telexAnalytics\": {telexAnalytics}";
            }
            userPrompt += "}";

            var payload = new
            {
                model = model,
                messages = new[]
                {
                    new { role = "system", content = systemPrompt },
                    new { role = "user", content = userPrompt }
                },
                max_tokens = 150,
                temperature = 0.9
            };

            var jsonPayload = JsonSerializer.Serialize(payload);
            var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");

            var request = new HttpRequestMessage(HttpMethod.Post, requestUri)
            {
                Content = content
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            try
            {
                var response = await _httpClient.SendAsync(request);
                response.EnsureSuccessStatusCode();

                var responseString = await response.Content.ReadAsStringAsync();
                using var jsonDoc = JsonDocument.Parse(responseString);
                var message = jsonDoc.RootElement
                    .GetProperty("choices")[0]
                    .GetProperty("message")
                    .GetProperty("content")
                    .GetString();

                int inputTokens = 0;
                int outputTokens = 0;
                
                if (jsonDoc.RootElement.TryGetProperty("usage", out var usageProp))
                {
                    if (usageProp.TryGetProperty("prompt_tokens", out var promptTokensProp))
                        inputTokens = promptTokensProp.GetInt32();
                        
                    if (usageProp.TryGetProperty("completion_tokens", out var completionTokensProp))
                        outputTokens = completionTokensProp.GetInt32();
                }

                return (message?.Trim() ?? GetFallbackMessage(peckingWarnings), inputTokens, outputTokens);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calling OpenAI API. Using fallback message.");
                return (GetFallbackMessage(peckingWarnings), 0, 0);
            }
        }

        private string GetFallbackMessage(int peckingWarnings)
        {
            return peckingWarnings > 2
                ? "Chào thợ mỏ! Steve thấy bạn đang mổ cò tìm phím giống Zombie quá. Hãy dùng cả 10 ngón tay để đào khoáng sản nhanh hơn nhé!"
                : "Tuyệt vời! Nhịp gõ của bạn ngày càng giống một chiếc cuốc kim cương siêu tốc!";
        }
    }
}
