using BackEndSite1.models;
using Microsoft.AspNetCore.Http;

namespace BackEndSite1.Dtos
{
    public class ProdutoCreateDto
    {
        public int EstabelecimentoId { get; set; }
        public string? Categoria { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string Descricao { get; set; } = string.Empty;
        public decimal PrecoDeCusto { get; set; }
        public decimal PrecoDeVenda { get; set; }
        public int Quantidade { get; set; }
        public int EstoqueMinimo { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; } = EnumUnidadeMedida.Unidade;
        public EnumStatusProduto Status { get; set; } = EnumStatusProduto.Ativo;
        public IFormFile? Imagem { get; set; }
        public string? TamanhosJson { get; set; }
    }
}