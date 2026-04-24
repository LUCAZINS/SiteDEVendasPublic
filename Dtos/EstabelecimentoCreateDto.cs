using Microsoft.AspNetCore.Http;

namespace BackEndSite1.Dtos
{
    public class EstabelecimentoCreateDto
    {
        public string? AdminEmail { get; set; }
        public int EstabelecimentoId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string GoogleId { get; set; } = string.Empty;
        public string? Telefone { get; set; }
        public string? Endereco { get; set; }
        public string? HorarioFuncionamento { get; set; }
        public IFormFile? Imagem { get; set; }
    }
}