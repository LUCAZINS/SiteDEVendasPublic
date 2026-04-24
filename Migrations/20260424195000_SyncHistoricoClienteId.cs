using BackEndSite1.Context;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    [DbContext(typeof(OrganizadorContext))]
    [Migration("20260424195000_SyncHistoricoClienteId")]
    public partial class SyncHistoricoClienteId : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""HistoricoVendas""
                ADD COLUMN IF NOT EXISTS ""ClienteId"" integer NOT NULL DEFAULT 0;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""HistoricoVendas""
                DROP COLUMN IF EXISTS ""ClienteId"";
            ");
        }
    }
}