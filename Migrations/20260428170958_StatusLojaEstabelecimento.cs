using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    /// <inheritdoc />
    public partial class StatusLojaEstabelecimento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE \"estabelecimentos\" ADD COLUMN IF NOT EXISTS \"StatusLoja\" integer NOT NULL DEFAULT 0;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "StatusLoja",
                table: "estabelecimentos");
        }
    }
}
