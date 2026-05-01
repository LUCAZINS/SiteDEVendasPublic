using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    /// <inheritdoc />
    public partial class NotasFiscaisPedidosArquivo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_NotasFiscaisManuais_HistoricoVendas_PedidoId",
                table: "NotasFiscaisManuais");

            migrationBuilder.AddColumn<string>(
                name: "ArquivoNotaPath",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ClienteCnpj",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ClienteCpf",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ClienteDocumento",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ClienteNome",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Descricao",
                table: "NotasFiscaisManuais",
                type: "text",
                nullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_NotasFiscaisManuais_Pedidos_PedidoId",
                table: "NotasFiscaisManuais",
                column: "PedidoId",
                principalTable: "Pedidos",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_NotasFiscaisManuais_Pedidos_PedidoId",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "ArquivoNotaPath",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "ClienteCnpj",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "ClienteCpf",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "ClienteDocumento",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "ClienteNome",
                table: "NotasFiscaisManuais");

            migrationBuilder.DropColumn(
                name: "Descricao",
                table: "NotasFiscaisManuais");

            migrationBuilder.AddForeignKey(
                name: "FK_NotasFiscaisManuais_HistoricoVendas_PedidoId",
                table: "NotasFiscaisManuais",
                column: "PedidoId",
                principalTable: "HistoricoVendas",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
