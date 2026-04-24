using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    public partial class AddProdutoCategoriaUnidade : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Categoria",
                table: "PRODUTOS",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "EstoqueMinimo",
                table: "PRODUTOS",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "UnidadeMedida",
                table: "PRODUTOS",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Categoria",
                table: "PRODUTOS");

            migrationBuilder.DropColumn(
                name: "EstoqueMinimo",
                table: "PRODUTOS");

            migrationBuilder.DropColumn(
                name: "UnidadeMedida",
                table: "PRODUTOS");
        }
    }
}