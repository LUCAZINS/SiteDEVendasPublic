namespace BackEndSite1.models
{
    public class PRODUTOS
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public Estabelecimento Estabelecimento { get; set; }
        public string? Categoria { get; set; }
        public string? Nome { get; set; }
        public decimal PrecoDeCusto { get; set; }
        public decimal PrecoDeVenda { get; set; }
        public int Quantidade { get; set; }
        public int EstoqueMinimo { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; } = EnumUnidadeMedida.Unidade;
        public string? Descricao { get; set; }
        public EnumStatusProduto Status { get; set; }
        public string? ImagemUrl { get; set; }
        public List<TAMANHOS_PRODUTO> Tamanhos { get; set; } = new();
    }
}