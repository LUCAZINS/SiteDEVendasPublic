using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace BackEndSite1.Migrations
{
    /// <inheritdoc />
    public partial class NotasFiscaisManuais : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "NotasFiscaisManuais",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EstabelecimentoId = table.Column<int>(type: "integer", nullable: false),
                    PedidoId = table.Column<int>(type: "integer", nullable: false),
                    PrecisaEmitirNota = table.Column<bool>(type: "boolean", nullable: false),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    Numero = table.Column<string>(type: "text", nullable: true),
                    Serie = table.Column<string>(type: "text", nullable: true),
                    ChaveAcesso = table.Column<string>(type: "text", nullable: true),
                    PdfDanfePath = table.Column<string>(type: "text", nullable: true),
                    XmlPath = table.Column<string>(type: "text", nullable: true),
                    ObservacoesFiscais = table.Column<string>(type: "text", nullable: true),
                    CriadoEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    AtualizadoEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EmitidaEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CanceladaEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NotasFiscaisManuais", x => x.Id);
                    table.ForeignKey(
                        name: "FK_NotasFiscaisManuais_HistoricoVendas_PedidoId",
                        column: x => x.PedidoId,
                        principalTable: "HistoricoVendas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_NotasFiscaisManuais_EstabelecimentoId_PedidoId",
                table: "NotasFiscaisManuais",
                columns: new[] { "EstabelecimentoId", "PedidoId" });

            migrationBuilder.CreateIndex(
                name: "IX_NotasFiscaisManuais_PedidoId",
                table: "NotasFiscaisManuais",
                column: "PedidoId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "NotasFiscaisManuais");
        }
    }
}
