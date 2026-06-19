namespace TypeCraft.Domain.Entities;

public class UserInventory
{
    public Guid InventoryId { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public int? Durability { get; set; } // Current durability for tools/weapons

    // Navigation
    public User User { get; set; } = null!;
    public Item Item { get; set; } = null!;
}
