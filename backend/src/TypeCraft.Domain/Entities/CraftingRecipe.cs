namespace TypeCraft.Domain.Entities;

public class CraftingRecipe
{
    public string RecipeId { get; set; } = string.Empty;
    public string ResultItemId { get; set; } = string.Empty;
    public string Requirements { get; set; } = "{}"; // JSON
    public string TypingChallenge { get; set; } = "[]"; // JSON

    // Navigation
    public Item ResultItem { get; set; } = null!;
}
