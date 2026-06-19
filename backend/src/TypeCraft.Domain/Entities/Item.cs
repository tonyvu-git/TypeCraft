using TypeCraft.Domain.Enums;

namespace TypeCraft.Domain.Entities;

public class Item
{
    public string ItemId { get; set; } = string.Empty; // e.g. "I_WOOD"
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ItemType ItemType { get; set; }
    public Rarity Rarity { get; set; }
    public int MaxStackSize { get; set; } = 64; // Resources: 64, Tools/Skins: 1
    public int? BuyPrice { get; set; }  // Gold cost to buy (null = not for sale)
    public int? SellPrice { get; set; } // Gold received on sell (null = cannot sell)
    public int? MaxDurability { get; set; } // Null for non-durable items
    public int SpriteCol { get; set; } = 0;
    public int SpriteRow { get; set; } = 0;
}
