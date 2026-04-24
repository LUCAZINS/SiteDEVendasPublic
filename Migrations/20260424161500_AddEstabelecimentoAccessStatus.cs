using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    public partial class AddEstabelecimentoAccessStatus : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Telefone",
                table: "estabelecimentos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Endereco",
                table: "estabelecimentos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HorarioFuncionamento",
                table: "estabelecimentos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Status",
                table: "estabelecimentos",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "ConfiguracaoInicialConcluida",
                table: "estabelecimentos",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Telefone",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "Endereco",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "HorarioFuncionamento",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "estabelecimentos");

            migrationBuilder.DropColumn(
                name: "ConfiguracaoInicialConcluida",
                table: "estabelecimentos");
        }
    }
}