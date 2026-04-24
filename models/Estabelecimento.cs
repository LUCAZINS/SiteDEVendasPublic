using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BackEndSite1.Dtos;


namespace BackEndSite1.models
{
    public class Estabelecimento
    {
        public string Token { get; set; } = string.Empty; 
        public int EstabelecimentoId { get; set; }
        public int Id { get; set; } 
        public string Nome { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string GoogleId { get; set; } = string.Empty; 
        public string? ImagemUrl { get; set; } = string.Empty;
        public string? Telefone { get; set; }
        public string? Endereco { get; set; }
        public string? HorarioFuncionamento { get; set; }
        public EnumStatusEstabelecimento Status { get; set; } = EnumStatusEstabelecimento.Pendente;
        public bool ConfiguracaoInicialConcluida { get; set; }

    }
}