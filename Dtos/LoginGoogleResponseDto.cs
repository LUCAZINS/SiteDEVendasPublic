using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class LoginGoogleResponseDto
    {
        public string Mensagem { get; set; } = string.Empty;
        public EnumTipoAcesso TipoAcesso { get; set; }
        public int? EstabelecimentoId { get; set; }
        public string? Slug { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Nome { get; set; } = string.Empty;
        public string? ImagemUrl { get; set; }
        public EnumStatusEstabelecimento? StatusEstabelecimento { get; set; }
        public EnumTipoAcesso TipoAcessoPermitido { get; set; } = EnumTipoAcesso.Estabelecimento;
        public bool TemDelivery { get; set; }
        public bool TemDashboard { get; set; }
        public bool TemCliente { get; set; }
        public bool TemPagamentoAutomatico { get; set; }
        public bool PodeAcessarPainel { get; set; }
        public bool PrecisaConfiguracaoInicial { get; set; }
    }
}