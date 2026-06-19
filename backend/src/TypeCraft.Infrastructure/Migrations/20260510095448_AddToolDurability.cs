using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TypeCraft.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddToolDurability : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ActivePickaxeId",
                table: "Users",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ActiveSwordId",
                table: "Users",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Durability",
                table: "UserInventories",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxDurability",
                table: "Items",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SpriteCol",
                table: "Items",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "SpriteRow",
                table: "Items",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ActivePickaxeId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ActiveSwordId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Durability",
                table: "UserInventories");

            migrationBuilder.DropColumn(
                name: "MaxDurability",
                table: "Items");

            migrationBuilder.DropColumn(
                name: "SpriteCol",
                table: "Items");

            migrationBuilder.DropColumn(
                name: "SpriteRow",
                table: "Items");
        }
    }
}
