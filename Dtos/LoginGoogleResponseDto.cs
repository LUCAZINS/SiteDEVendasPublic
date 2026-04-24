using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class LoginGoogleResponseDto
    {
        public string Mensagem { get; set; } = string.Empty;
        public EnumTipoAcesso TipoAcesso { get; set; }
        public int? EstabelecimentoId { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Nome { get; set; } = string.Empty;
        public string? ImagemUrl { get; set; }
        public EnumStatusEstabelecimento? StatusEstabelecimento { get; set; }
        public bool PodeAcessarPainel { get; set; }
        public bool PrecisaConfiguracaoInicial { get; set; }
    }
}