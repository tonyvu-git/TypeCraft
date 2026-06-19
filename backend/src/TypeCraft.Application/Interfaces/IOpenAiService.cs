using System.Threading.Tasks;

namespace TypeCraft.Application.Interfaces
{
    public interface IOpenAiService
    {
        Task<(string Message, int InputTokens, int OutputTokens)> GetSteveFeedbackAsync(int wpm, int accuracy, int peckingWarnings, int score, string gameMode, int rhythmScore, string[] weakKeys, string? telexAnalytics = null);
    }
}
