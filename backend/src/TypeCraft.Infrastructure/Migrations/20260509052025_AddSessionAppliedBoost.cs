using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TypeCraft.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSessionAppliedBoost : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<float>(
                name: "AppliedXpBoostMultiplier",
                table: "TypingSessions",
                type: "REAL",
                nullable: false,
                defaultValue: 0f);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AppliedXpBoostMultiplier",
                table: "TypingSessions");
        }
    }
}
