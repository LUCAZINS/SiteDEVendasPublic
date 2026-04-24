using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    public partial class AddItensCompraStatusPedido : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "StatusPedido",
                table: "ItensCompra",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "StatusPedido",
                table: "ItensCompra");
        }
    }
}