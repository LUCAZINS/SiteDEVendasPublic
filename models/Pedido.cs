namespace BackEndSite1.models
{
    public class Pedido
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public string Numero { get; set; } = string.Empty;
        public string ClienteNome { get; set; } = string.Empty;
        public string ClienteToken { get; set; } = string.Empty;
        public string ClienteTelefone { get; set; } = string.Empty;
        public string ClienteEmail { get; set; } = string.Empty;
        public string TipoEntrega { get; set; } = "Retirada";
        public string? EnderecoEntrega { get; set; }
        public string? Observacoes { get; set; }
        public decimal Subtotal { get; set; }
        public decimal TaxaEntrega { get; set; }
        public decimal Total { get; set; }
        public int EstimadoEmMinutos { get; set; }
        public EnumStatusPedido Status { get; set; } = EnumStatusPedido.PedidoFeito;
        public string? MotivoRecusa { get; set; }
        public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        public List<PedidoItem> Itens { get; set; } = new();
    }
}
