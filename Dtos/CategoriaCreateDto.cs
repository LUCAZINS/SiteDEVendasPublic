using Microsoft.AspNetCore.Http;

namespace BackEndSite1.Dtos
{
    public class CategoriaCreateDto
    {
        public int EstabelecimentoId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public IFormFile? Imagem { get; set; }
    }
}
