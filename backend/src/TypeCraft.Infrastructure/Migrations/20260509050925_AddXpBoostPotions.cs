using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TypeCraft.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddXpBoostPotions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<float>(
                name: "ActiveXpBoostMultiplier",
                table: "Users",
                type: "REAL",
                nullable: false,
                defaultValue: 0f);

            migrationBuilder.AddColumn<DateTime>(
                name: "XpBoostEndTime",
                table: "Users",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ActiveXpBoostMultiplier",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "XpBoostEndTime",
                table: "Users");
        }
    }
}
