using BackEndSite1.Context;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    [DbContext(typeof(OrganizadorContext))]
    [Migration("20260424194000_SyncProdutoColumns")]
    public partial class SyncProdutoColumns : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                ADD COLUMN IF NOT EXISTS ""Categoria"" text;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                ADD COLUMN IF NOT EXISTS ""EstoqueMinimo"" integer NOT NULL DEFAULT 0;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                ADD COLUMN IF NOT EXISTS ""UnidadeMedida"" integer NOT NULL DEFAULT 0;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                DROP COLUMN IF EXISTS ""UnidadeMedida"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                DROP COLUMN IF EXISTS ""EstoqueMinimo"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE ""PRODUTOS""
                DROP COLUMN IF EXISTS ""Categoria"";
            ");
        }
    }
}