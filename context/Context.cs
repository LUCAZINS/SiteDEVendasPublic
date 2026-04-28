using Microsoft.EntityFrameworkCore;
using BackEndSite1.models;

namespace BackEndSite1.Context
{
    public class OrganizadorContext : DbContext
    {
        public OrganizadorContext(DbContextOptions<OrganizadorContext> options) : base(options)
        {
            
        }

        public DbSet<Cliente> Cliente { get; set; }
        public DbSet<HistoricoVendas> HistoricoVendas { get; set; }
        public DbSet<ItensCompra> ItensCompra { get; set; }
        public DbSet<PRODUTOS> PRODUTOS { get; set; }
        public DbSet<CATEGORIAS> CATEGORIAS { get; set; }
        public DbSet<TAMANHOS_PRODUTO> TAMANHOS_PRODUTO { get; set; }
        public DbSet<Estabelecimento> estabelecimentos { get; set; }
        public DbSet<NotaFiscalManual> NotasFiscaisManuais { get; set; }

        // Configura as propriedades do modelo para melhor compatibilidade com banco de dados.
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Define precisao para decimais de ItensCompra.
            modelBuilder.Entity<ItensCompra>()
                .Property(i => i.ValorUnitario)
                .HasPrecision(10, 2);

            // Define precisao para decimais de PRODUTOS.
            modelBuilder.Entity<PRODUTOS>()
                .Property(p => p.PrecoDeCusto)
                .HasPrecision(10, 2);

            modelBuilder.Entity<PRODUTOS>()
                .Property(p => p.PrecoDeVenda)
                .HasPrecision(10, 2);

            modelBuilder.Entity<TAMANHOS_PRODUTO>()
                .Property(t => t.ConsumoQuantidade)
                .HasPrecision(10, 2);

            modelBuilder.Entity<TAMANHOS_PRODUTO>()
                .Property(t => t.PrecoDeVenda)
                .HasPrecision(10, 2);

            modelBuilder.Entity<NotaFiscalManual>()
                .HasOne(n => n.Pedido)
                .WithMany()
                .HasForeignKey(n => n.PedidoId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<NotaFiscalManual>()
                .HasIndex(n => new { n.EstabelecimentoId, n.PedidoId });
        }
    }
}
