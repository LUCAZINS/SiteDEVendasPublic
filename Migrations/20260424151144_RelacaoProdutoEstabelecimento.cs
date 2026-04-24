using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    /// <inheritdoc />
    public partial class RelacaoProdutoEstabelecimento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_PRODUTOS_EstabelecimentoId",
                table: "PRODUTOS",
                column: "EstabelecimentoId");

            migrationBuilder.AddForeignKey(
                name: "FK_PRODUTOS_estabelecimentos_EstabelecimentoId",
                table: "PRODUTOS",
                column: "EstabelecimentoId",
                principalTable: "estabelecimentos",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PRODUTOS_estabelecimentos_EstabelecimentoId",
                table: "PRODUTOS");

            migrationBuilder.DropIndex(
                name: "IX_PRODUTOS_EstabelecimentoId",
                table: "PRODUTOS");
        }
    }
}
