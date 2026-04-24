using BackEndSite1.Context;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BackEndSite1.Migrations
{
    [DbContext(typeof(OrganizadorContext))]
    [Migration("20260424193000_SyncItensCompraColumns")]
    public partial class SyncItensCompraColumns : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""ItensCompra""
                ADD COLUMN IF NOT EXISTS ""StatusPedido"" integer NOT NULL DEFAULT 0;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""ItensCompra""
                DROP COLUMN IF EXISTS ""StatusPedido"";
            ");
        }
    }
}