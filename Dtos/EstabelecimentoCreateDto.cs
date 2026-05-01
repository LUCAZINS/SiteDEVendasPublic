using BackEndSite1.models;
using Microsoft.AspNetCore.Http;

namespace BackEndSite1.Dtos
{
    public class EstabelecimentoCreateDto
    {
        public string? AdminEmail { get; set; }
        public int EstabelecimentoId { get; set; }
        public string? Slug { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Documento { get; set; }
        public string GoogleId { get; set; } = string.Empty;
        public string? CorTema { get; set; }
        public decimal TaxaEntrega { get; set; }
        public string? Telefone { get; set; }
        public string? Endereco { get; set; }
        public string? HorarioInicio { get; set; }
        public string? HorarioFim { get; set; }
        public string? HorarioFuncionamento { get; set; }
        public EnumTipoAcesso? TipoAcessoPermitido { get; set; }
        public bool? TemDelivery { get; set; }
        public bool? TemDashboard { get; set; }
        public bool? TemCliente { get; set; }
        public bool? TemPagamentoAutomatico { get; set; }
        public IFormFile? Imagem { get; set; }
        public IFormFile? Logo { get; set; }
        public IFormFile? Banner { get; set; }
        public bool RemoverLogo { get; set; }
        public bool RemoverBanner { get; set; }
        public string Senha { get; set; } = string.Empty;
    }
}
