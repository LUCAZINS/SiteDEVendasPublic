namespace BackEndSite1.Dtos
{
    public class HorarioFuncionamentoDto
    {
        public string DiaSemana { get; set; } = string.Empty;
        public bool Aberto { get; set; }
        public string HorarioAbertura { get; set; } = string.Empty;
        public string HorarioFechamento { get; set; } = string.Empty;
        public bool TemIntervalo { get; set; }
        public string? IntervaloFechaAs { get; set; }
        public string? IntervaloReabreAs { get; set; }
    }
}
