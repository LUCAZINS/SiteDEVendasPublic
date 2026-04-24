namespace BackEndSite1.models
{
    public class ItensCompra
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public int ClienteId { get; set; }
        public string? NomeCliente { get; set; }
        public int ProdutoId { get; set; }
        public string? NomeProduto { get; set; }
        public int Quantidade { get; set; }
        public decimal ValorUnitario { get; set; }
        public decimal Subtotal => Quantidade * ValorUnitario;
        public EnumStatusProduto Status { get; set; }
        public EnumStatusPedido StatusPedido { get; set; } = EnumStatusPedido.PedidoFeito;
    }
}
