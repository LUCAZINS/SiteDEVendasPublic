using BackEndSite1.models;

namespace BackEndSite1.Dtos
{
    public class AlterarStatusEstabelecimentoDto
    {
        public string AdminEmail { get; set; } = string.Empty;
        public EnumStatusEstabelecimento Status { get; set; }
    }
}