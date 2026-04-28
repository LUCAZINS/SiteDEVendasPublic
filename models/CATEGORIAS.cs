namespace BackEndSite1.models
{
    public class CATEGORIAS
    {
        public int Id { get; set; }
        public int EstabelecimentoId { get; set; }
        public Estabelecimento Estabelecimento { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string? ImagemUrl { get; set; }
    }
}
