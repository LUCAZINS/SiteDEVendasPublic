using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class MarcarNotaFiscalRequest
    {
        public int EstabelecimentoId { get; set; }
        public bool PrecisaEmitirNota { get; set; } = true;
    }

    public class AtualizarNotaFiscalManualRequest
    {
        public int EstabelecimentoId { get; set; }
        public EnumStatusNotaFiscalManual Status { get; set; }
        public string? Numero { get; set; }
        public string? Serie { get; set; }
        public string? ChaveAcesso { get; set; }
        public string? Descricao { get; set; }
        public string? ClienteNome { get; set; }
        public string? ClienteDocumento { get; set; }
        public string? ClienteCpf { get; set; }
        public string? ClienteCnpj { get; set; }
        public string? ObservacoesFiscais { get; set; }
        public IFormFile? PdfDanfe { get; set; }
        public IFormFile? Xml { get; set; }
    }

    public class NotaFiscalManualResponse
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public int PedidoId { get; set; }
        public bool PrecisaEmitirNota { get; set; }
        public EnumStatusNotaFiscalManual Status { get; set; }
        public string? Numero { get; set; }
        public string? Serie { get; set; }
        public string? ChaveAcesso { get; set; }
        public bool TemPdfDanfe { get; set; }
        public bool TemXml { get; set; }
        public bool TemArquivoNota { get; set; }
        public string? Descricao { get; set; }
        public string? ClienteNome { get; set; }
        public string? ClienteDocumento { get; set; }
        public string? ClienteCpf { get; set; }
        public string? ClienteCnpj { get; set; }
        public string? ObservacoesFiscais { get; set; }
        public DateTime CriadoEm { get; set; }
        public DateTime AtualizadoEm { get; set; }
        public DateTime? EmitidaEm { get; set; }
        public DateTime? CanceladaEm { get; set; }
        public PedidoFiscalResumoResponse? Pedido { get; set; }
    }

    public class PedidoFiscalResumoResponse
    {
        public int Id { get; set; }
        public int ClienteId { get; set; }
        public DateTime DataVenda { get; set; }
        public string? NomeProduto { get; set; }
        public string? NumeroPedido { get; set; }
        public string? ClienteNome { get; set; }
        public string? ClienteTelefone { get; set; }
        public string? TipoEntrega { get; set; }
        public int Quantidade { get; set; }
        public decimal ValorUnitario { get; set; }
        public decimal TaxaEntrega { get; set; }
        public decimal Total { get; set; }
        public string StatusPedido { get; set; } = string.Empty;
        public NotaFiscalManualResponse? UltimaNota { get; set; }
    }
}
