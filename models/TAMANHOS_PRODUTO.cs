namespace BackEndSite1.models
{
    public class TAMANHOS_PRODUTO
    {
        public int Id { get; set; }
        public int ProdutoId { get; set; }
        public PRODUTOS Produto { get; set; }
        public string Nome { get; set; } = string.Empty;
        public decimal ConsumoQuantidade { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; } = EnumUnidadeMedida.Unidade;
        public decimal? PrecoDeVenda { get; set; }
    }
}
