using System.Collections.Generic;

namespace BackEndSite1.Dtos
{
    public class ConfiguracaoEstabelecimentoDto
    {
        public int EstabelecimentoId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string? Slug { get; set; }
        public string? Logo { get; set; }
        public string? Banner { get; set; }
        public string? Whatsapp { get; set; }
        public string? Instagram { get; set; }
        public string? Documento { get; set; }
        public string? Endereco { get; set; }
        public string? CorTema { get; set; }
        public decimal TaxaEntrega { get; set; }
        public decimal RaioEntrega { get; set; }
        public int TempoMedioPreparo { get; set; }
        public bool AceitarPedidosAgendados { get; set; }
        public int AceitarPedidosAte { get; set; }
        public bool AbrirAutomaticamente { get; set; }
        public bool FecharAutomaticamente { get; set; }
        public List<HorarioFuncionamentoDto> Horarios { get; set; } = new();
    }
}
