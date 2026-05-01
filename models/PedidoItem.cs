namespace BackEndSite1.models
{
    public class PedidoItem
    {
        public int Id { get; set; }
        public int PedidoId { get; set; }
        public Pedido Pedido { get; set; }
        public int ProdutoId { get; set; }
        public int? TamanhoId { get; set; }
        public string ProdutoNome { get; set; } = string.Empty;
        public string? TamanhoNome { get; set; }
        public int Quantidade { get; set; }
        public decimal PrecoUnitario { get; set; }
        public decimal Subtotal { get; set; }
        public string? Observacoes { get; set; }
    }
}
