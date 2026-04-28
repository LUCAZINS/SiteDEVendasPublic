using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using BackEndSite1.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AdminController : ControllerBase
    {
        private static readonly string[] DefaultDevEmails = ["lv998393623@gmail.com"];

        private readonly OrganizadorContext _context;
        private readonly CloudinaryService _cloudinaryService;
        private readonly IConfiguration _configuration;

        public AdminController(OrganizadorContext context, CloudinaryService cloudinaryService, IConfiguration configuration)
        {
            _context = context;
            _cloudinaryService = cloudinaryService;
            _configuration = configuration;
        }

        [HttpGet("estabelecimentos")]
        public async Task<IActionResult> GetEstabelecimentos([FromQuery] string adminEmail, [FromQuery] EnumStatusEstabelecimento? status = null)
        {
            if (!IsDevUser(adminEmail))
            {
                return Unauthorized("Acesso restrito ao administrador DEV.");
            }

            var query = _context.estabelecimentos.AsQueryable();
            if (status.HasValue)
            {
                query = query.Where(x => x.Status == status.Value);
            }

            var estabelecimentos = await query
                .OrderByDescending(x => x.Id)
                .ToListAsync();

            return Ok(estabelecimentos);
        }

        [HttpPut("estabelecimentos/{id}/status")]
        public async Task<IActionResult> AlterarStatus(int id, [FromForm] AlterarStatusEstabelecimentoDto request)
        {
            if (!IsDevUser(request.AdminEmail))
            {
                return Unauthorized("Acesso restrito ao administrador DEV.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            estabelecimento.Status = request.Status;
            if (request.Status == EnumStatusEstabelecimento.Aprovado && estabelecimento.EstabelecimentoId == 0)
            {
                estabelecimento.EstabelecimentoId = estabelecimento.Id;
            }

            await _context.SaveChangesAsync();

            return Ok(estabelecimento);
        }

        [HttpPut("estabelecimentos/{id}")]
        public async Task<IActionResult> AtualizarDados(int id, [FromForm] EstabelecimentoCreateDto request)
        {
            if (!IsDevUser(request.AdminEmail))
            {
                return Unauthorized("Acesso restrito ao administrador DEV.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            estabelecimento.Nome = request.Nome;
            estabelecimento.Email = request.Email;
            estabelecimento.GoogleId = request.GoogleId;
            estabelecimento.Slug = await EnsureUniqueSlugAsync(
                string.IsNullOrWhiteSpace(request.Slug) ? request.Nome : request.Slug,
                estabelecimento.Id);
            estabelecimento.CorTema = string.IsNullOrWhiteSpace(request.CorTema) ? "#7bdff2" : request.CorTema;
            estabelecimento.TaxaEntrega = request.TaxaEntrega;
            estabelecimento.Telefone = request.Telefone;
            estabelecimento.Endereco = request.Endereco;
            estabelecimento.HorarioInicio = request.HorarioInicio;
            estabelecimento.HorarioFim = request.HorarioFim;
            estabelecimento.HorarioFuncionamento = BuildHorarioFuncionamento(request.HorarioInicio, request.HorarioFim, request.HorarioFuncionamento);
            estabelecimento.TipoAcessoPermitido = request.TipoAcessoPermitido ?? estabelecimento.TipoAcessoPermitido;
            estabelecimento.TemDelivery = request.TemDelivery ?? estabelecimento.TemDelivery;
            estabelecimento.TemDashboard = request.TemDashboard ?? estabelecimento.TemDashboard;
            estabelecimento.TemCliente = request.TemCliente ?? estabelecimento.TemCliente;
            estabelecimento.TemPagamentoAutomatico = request.TemPagamentoAutomatico ?? estabelecimento.TemPagamentoAutomatico;

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
            }

            if (estabelecimento.EstabelecimentoId == 0)
            {
                estabelecimento.EstabelecimentoId = estabelecimento.Id;
            }

            await _context.SaveChangesAsync();
            return Ok(estabelecimento);
        }

        [HttpPost("estabelecimentos/{id}/reset")]
        public async Task<IActionResult> ResetarAcesso(int id, [FromBody] AdminEmailRequestDto request)
        {
            if (!IsDevUser(request.AdminEmail))
            {
                return Unauthorized("Acesso restrito ao administrador DEV.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            estabelecimento.Status = EnumStatusEstabelecimento.Pendente;
            estabelecimento.ConfiguracaoInicialConcluida = false;
            await _context.SaveChangesAsync();

            return Ok(new { mensagem = "Acesso resetado com sucesso." });
        }

        [HttpDelete("estabelecimentos/{id}")]
        public async Task<IActionResult> DeletarEstabelecimento(int id, [FromQuery] string adminEmail)
        {
            if (!IsDevUser(adminEmail))
            {
                return Unauthorized("Acesso restrito ao administrador DEV.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            _context.estabelecimentos.Remove(estabelecimento);
            await _context.SaveChangesAsync();

            return Ok(new { mensagem = "Estabelecimento deletado com sucesso." });
        }

        private bool IsDevUser(string? email)
        {
            var normalized = NormalizeEmail(email);
            if (string.IsNullOrEmpty(normalized))
            {
                return false;
            }

            var configured = _configuration
                .GetSection("Authentication:DevEmails")
                .Get<string[]>() ?? DefaultDevEmails;

            return configured.Any(x => NormalizeEmail(x) == normalized);
        }

        private static string NormalizeEmail(string? email)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                return string.Empty;
            }

            var value = email.Trim().ToLowerInvariant();
            var atIndex = value.IndexOf('@');
            if (atIndex <= 0 || atIndex == value.Length - 1)
            {
                return value;
            }

            var local = value[..atIndex];
            var domain = value[(atIndex + 1)..];

            if (domain == "googlemail.com")
            {
                domain = "gmail.com";
            }

            if (domain == "gmail.com")
            {
                var plusIndex = local.IndexOf('+');
                if (plusIndex >= 0)
                {
                    local = local[..plusIndex];
                }

                local = local.Replace(".", string.Empty, ignoreCase: false, CultureInfo.InvariantCulture);
            }

            return $"{local}@{domain}";
        }

        private async Task<string> EnsureUniqueSlugAsync(string baseValue, int currentId)
        {
            var baseSlug = SlugHelper.Generate(baseValue);
            var slug = baseSlug;
            var counter = 2;

            while (await _context.estabelecimentos.AnyAsync(x => x.Id != currentId && x.Slug == slug))
            {
                slug = $"{baseSlug}-{counter}";
                counter++;
            }

            return slug;
        }

        private static string? BuildHorarioFuncionamento(string? inicio, string? fim, string? legacy)
        {
            if (!string.IsNullOrWhiteSpace(inicio) && !string.IsNullOrWhiteSpace(fim))
            {
                return $"{inicio} às {fim}";
            }

            return legacy;
        }
    }
}