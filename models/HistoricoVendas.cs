namespace BackEndSite1.models
{
    public class HistoricoVendas
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public int ClienteId { get; set; }
        public DateTime DataVenda { get; set; }
        public EnumStatusPedido StatusPedido { get; set; }
        public string? ModoAtendimento { get; set; }
        public int? NumeroMesa { get; set; }
        public int ProdutoId { get; set; }
        public string? NomeProduto { get; set; }
        public string? DescricaoProduto { get; set; }
        public int Quantidade { get; set; }
        public decimal ValorUnitario { get; set; }
        public decimal ValorCusto { get; set; }
        public EnumStatusProduto Status { get; set; }
    }
}
