using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class TamanhoProdutoDto
    {
        public int Id { get; set; }
        public string? Nome { get; set; }
        public decimal ConsumoQuantidade { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; }
        public decimal PrecoDeVenda { get; set; }
    }
}
