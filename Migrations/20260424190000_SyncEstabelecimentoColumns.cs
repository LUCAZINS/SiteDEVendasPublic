using BackEndSite1.Context;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    [DbContext(typeof(OrganizadorContext))]
    [Migration("20260424190000_SyncEstabelecimentoColumns")]
    public partial class SyncEstabelecimentoColumns : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                ADD COLUMN IF NOT EXISTS ""Telefone"" text;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                ADD COLUMN IF NOT EXISTS ""Endereco"" text;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                ADD COLUMN IF NOT EXISTS ""HorarioFuncionamento"" text;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                ADD COLUMN IF NOT EXISTS ""Status"" integer NOT NULL DEFAULT 0;
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                ADD COLUMN IF NOT EXISTS ""ConfiguracaoInicialConcluida"" boolean NOT NULL DEFAULT false;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                DROP COLUMN IF EXISTS ""ConfiguracaoInicialConcluida"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                DROP COLUMN IF EXISTS ""Status"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                DROP COLUMN IF EXISTS ""HorarioFuncionamento"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                DROP COLUMN IF EXISTS ""Endereco"";
            ");

            migrationBuilder.Sql(@"
                ALTER TABLE estabelecimentos
                DROP COLUMN IF EXISTS ""Telefone"";
            ");
        }
    }
}