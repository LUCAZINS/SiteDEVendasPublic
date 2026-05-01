namespace BackEndSite1.models
{
    public class NotaFiscalManual
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public int PedidoId { get; set; }
        public bool PrecisaEmitirNota { get; set; }
        public EnumStatusNotaFiscalManual Status { get; set; } = EnumStatusNotaFiscalManual.NaoSolicitada;
        public string? Numero { get; set; }
        public string? Serie { get; set; }
        public string? ChaveAcesso { get; set; }
        public string? PdfDanfePath { get; set; }
        public string? XmlPath { get; set; }
        public string? ArquivoNotaPath { get; set; }
        public string? Descricao { get; set; }
        public string? ClienteNome { get; set; }
        public string? ClienteDocumento { get; set; }
        public string? ClienteCpf { get; set; }
        public string? ClienteCnpj { get; set; }
        public string? ObservacoesFiscais { get; set; }
        public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        public DateTime? EmitidaEm { get; set; }
        public DateTime? CanceladaEm { get; set; }

        public Pedido? Pedido { get; set; }
    }
}
