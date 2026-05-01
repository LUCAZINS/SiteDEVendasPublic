using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BackEndSite1.Dtos;
using System.ComponentModel.DataAnnotations.Schema;


namespace BackEndSite1.models
{
    public class Estabelecimento
    {
        public string Token { get; set; } = string.Empty; 
        public int EstabelecimentoId { get; set; }
        public int Id { get; set; } 
        public string Slug { get; set; } = string.Empty;
        public string Nome { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string GoogleId { get; set; } = string.Empty; 
        public string SenhaHash { get; set; } = string.Empty;
        public string? Documento { get; set; }
        public string? LogoUrl { get; set; }
        public string? BannerUrl { get; set; }
        public string? ImagemUrl { get; set; } = string.Empty;
        public string CorTema { get; set; } = "#7bdff2";
        public decimal TaxaEntrega { get; set; }
        public string? Telefone { get; set; }
        public string? Endereco { get; set; }
        public string? HorarioInicio { get; set; }
        public string? HorarioFim { get; set; }
        public string? HorarioFuncionamento { get; set; }
        public string? ConfiguracaoJson { get; set; }
        public EnumTipoAcesso TipoAcessoPermitido { get; set; } = EnumTipoAcesso.Estabelecimento;
        public bool TemDelivery { get; set; } = true;
        public bool TemDashboard { get; set; } = true;
        public bool TemCliente { get; set; } = true;
        public bool TemPagamentoAutomatico { get; set; }
        public EnumStatusEstabelecimento Status { get; set; } = EnumStatusEstabelecimento.Pendente;
        public EnumStatusLoja StatusLoja { get; set; } = EnumStatusLoja.Fechado;
        public bool ConfiguracaoInicialConcluida { get; set; }

        [NotMapped]
        public bool OnlineAgora => StatusLoja == EnumStatusLoja.Aberto || EstaAbertoAgora();

        [NotMapped]
        public string StatusOnline => StatusLoja == EnumStatusLoja.Aberto ? "Online" : "Offline";

        private bool EstaAbertoAgora()
        {
            if (!TimeSpan.TryParse(HorarioInicio, out var inicio) || !TimeSpan.TryParse(HorarioFim, out var fim))
            {
                return false;
            }

            var agora = DateTime.Now.TimeOfDay;

            if (inicio <= fim)
            {
                return agora >= inicio && agora <= fim;
            }

            return agora >= inicio || agora <= fim;
        }

    }
}
