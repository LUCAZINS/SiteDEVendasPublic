using BackEndSite1.models;
using System.Collections.Generic;

namespace BackEndSite1.Dtos
{
    public class ProdutoResponseDto
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public string? Categoria { get; set; }
        public string? Nome { get; set; }
        public string? Descricao { get; set; }
        public decimal PrecoDeCusto { get; set; }
        public decimal PrecoDeVenda { get; set; }
        public int Quantidade { get; set; }
        public int EstoqueMinimo { get; set; }
        public EnumUnidadeMedida UnidadeMedida { get; set; }
        public EnumStatusProduto Status { get; set; }
        public string? ImagemUrl { get; set; }
        public List<TamanhoProdutoDto>? Tamanhos { get; set; }
    }
}
