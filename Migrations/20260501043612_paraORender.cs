using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    /// <inheritdoc />
    public partial class paraORender : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "BannerUrl",
                table: "estabelecimentos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Documento",
                table: "estabelecimentos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LogoUrl",
                table: "estabelecimentos",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BannerUrl",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "Documento",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "LogoUrl",
                table: "estabelecimentos");
        }
    }
}
