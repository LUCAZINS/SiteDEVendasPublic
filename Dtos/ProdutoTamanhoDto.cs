using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class ProdutoTamanhoDto
    {
        public string Nome { get; set; } = string.Empty;
        public decimal ConsumoQuantidade { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; } = EnumUnidadeMedida.Unidade;
        public decimal? PrecoDeVenda { get; set; }
    }
}
