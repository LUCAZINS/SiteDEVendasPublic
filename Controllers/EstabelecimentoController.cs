using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using BackEndSite1.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EstabelecimentoController : ControllerBase
    {
        private readonly OrganizadorContext _context;
        private readonly CloudinaryService _cloudinaryService;

        public EstabelecimentoController(OrganizadorContext context, CloudinaryService cloudinaryService)
        {
            _context = context;
            _cloudinaryService = cloudinaryService;
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            return Ok(estabelecimento);
        }

        [HttpGet("{id}/configuracao")]
        public async Task<IActionResult> GetConfiguracao(int id)
        {
            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            return Ok(MapConfiguracao(estabelecimento));
        }

        [HttpPost("{id}/configuracao")]
        public async Task<IActionResult> CriarConfiguracao(int id, [FromBody] ConfiguracaoEstabelecimentoDto request)
        {
            return await SalvarConfiguracaoInterna(id, request, StatusCodes.Status201Created);
        }

        [HttpPut("{id}/configuracao")]
        public async Task<IActionResult> AtualizarConfiguracao(int id, [FromBody] ConfiguracaoEstabelecimentoDto request)
        {
            return await SalvarConfiguracaoInterna(id, request, StatusCodes.Status200OK);
        }

        [HttpDelete("{id}/configuracao")]
        public async Task<IActionResult> RemoverConfiguracao(int id)
        {
            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            estabelecimento.ConfiguracaoJson = null;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpPut("{id}/status-loja")]
        public async Task<IActionResult> AtualizarStatusLoja(int id, [FromBody] AtualizarStatusLojaDto request)
        {
            if (id <= 0)
            {
                return BadRequest("Informe um id valido.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            estabelecimento.StatusLoja = request.StatusLoja;
            await _context.SaveChangesAsync();

            return Ok(estabelecimento);
        }

        [HttpPut("{id}/configuracao-inicial")]
        public async Task<IActionResult> ConfigurarInicialmente(int id, [FromForm] EstabelecimentoCreateDto request)
        {
            if (id <= 0)
            {
                return BadRequest("Informe um id valido.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            if (estabelecimento.Status != EnumStatusEstabelecimento.Aprovado)
            {
                return BadRequest("O estabelecimento precisa estar aprovado pelo DEV.");
            }

            estabelecimento.Nome = request.Nome;
            estabelecimento.Email = request.Email;
            estabelecimento.Documento = request.Documento;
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
            estabelecimento.ConfiguracaoInicialConcluida = true;

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
            }

            if (request.Logo != null && request.Logo.Length > 0)
            {
                estabelecimento.LogoUrl = await _cloudinaryService.UploadImagem(request.Logo);
                estabelecimento.ImagemUrl = estabelecimento.LogoUrl;
            }

            if (request.Banner != null && request.Banner.Length > 0)
            {
                estabelecimento.BannerUrl = await _cloudinaryService.UploadImagem(request.Banner);
            }

            if (estabelecimento.EstabelecimentoId == 0)
            {
                estabelecimento.EstabelecimentoId = estabelecimento.Id;
            }

            await _context.SaveChangesAsync();
            return Ok(estabelecimento);
        }

        private async Task<IActionResult> SalvarConfiguracaoInterna(int id, ConfiguracaoEstabelecimentoDto request, int successStatusCode)
        {
            if (id <= 0)
            {
                return BadRequest("Informe um id valido.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
            }

            request.EstabelecimentoId = id;
            estabelecimento.Nome = request.Nome;
            estabelecimento.Slug = await EnsureUniqueSlugAsync(string.IsNullOrWhiteSpace(request.Slug) ? request.Nome : request.Slug, estabelecimento.Id);
            estabelecimento.CorTema = string.IsNullOrWhiteSpace(request.CorTema) ? estabelecimento.CorTema : request.CorTema;
            estabelecimento.TaxaEntrega = request.TaxaEntrega;
            estabelecimento.Telefone = request.Whatsapp;
            estabelecimento.Endereco = request.Endereco;
            estabelecimento.Documento = request.Documento;
            estabelecimento.LogoUrl = string.IsNullOrWhiteSpace(request.Logo) ? null : request.Logo;
            estabelecimento.BannerUrl = string.IsNullOrWhiteSpace(request.Banner) ? null : request.Banner;
            estabelecimento.ImagemUrl = estabelecimento.LogoUrl ?? estabelecimento.ImagemUrl;
            estabelecimento.ConfiguracaoJson = JsonSerializer.Serialize(request);
            estabelecimento.ConfiguracaoInicialConcluida = true;

            if (estabelecimento.EstabelecimentoId == 0)
            {
                estabelecimento.EstabelecimentoId = estabelecimento.Id;
            }

            await _context.SaveChangesAsync();

            return successStatusCode == StatusCodes.Status201Created
                ? CreatedAtAction(nameof(GetConfiguracao), new { id = estabelecimento.Id }, MapConfiguracao(estabelecimento))
                : Ok(MapConfiguracao(estabelecimento));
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

        private static ConfiguracaoEstabelecimentoDto MapConfiguracao(Estabelecimento estabelecimento)
        {
            ConfiguracaoEstabelecimentoDto? configuracao = null;

            if (!string.IsNullOrWhiteSpace(estabelecimento.ConfiguracaoJson))
            {
                try
                {
                    configuracao = JsonSerializer.Deserialize<ConfiguracaoEstabelecimentoDto>(estabelecimento.ConfiguracaoJson);
                }
                catch
                {
                    configuracao = null;
                }
            }

            configuracao ??= new ConfiguracaoEstabelecimentoDto();
            configuracao.EstabelecimentoId = estabelecimento.Id;
            configuracao.Nome = string.IsNullOrWhiteSpace(configuracao.Nome) ? estabelecimento.Nome : configuracao.Nome;
            configuracao.Slug = string.IsNullOrWhiteSpace(configuracao.Slug) ? estabelecimento.Slug : configuracao.Slug;
            configuracao.CorTema = string.IsNullOrWhiteSpace(configuracao.CorTema) ? estabelecimento.CorTema : configuracao.CorTema;
            configuracao.Whatsapp = string.IsNullOrWhiteSpace(configuracao.Whatsapp) ? estabelecimento.Telefone : configuracao.Whatsapp;
            configuracao.Documento = string.IsNullOrWhiteSpace(configuracao.Documento) ? estabelecimento.Documento : configuracao.Documento;
            configuracao.Endereco = string.IsNullOrWhiteSpace(configuracao.Endereco) ? estabelecimento.Endereco : configuracao.Endereco;
            configuracao.Logo = string.IsNullOrWhiteSpace(configuracao.Logo) ? (estabelecimento.LogoUrl ?? estabelecimento.ImagemUrl) : configuracao.Logo;
            configuracao.Banner = string.IsNullOrWhiteSpace(configuracao.Banner) ? (estabelecimento.BannerUrl ?? string.Empty) : configuracao.Banner;
            if (configuracao.Horarios.Count == 0)
            {
                configuracao.Horarios = CriarHorariosPadrao();
            }

            return configuracao;
        }

        private static List<HorarioFuncionamentoDto> CriarHorariosPadrao()
        {
            return new List<HorarioFuncionamentoDto>
            {
                new() { DiaSemana = "Segunda", Aberto = true, HorarioAbertura = "08:00", HorarioFechamento = "22:00", TemIntervalo = false },
                new() { DiaSemana = "Terça", Aberto = true, HorarioAbertura = "08:00", HorarioFechamento = "22:00", TemIntervalo = false },
                new() { DiaSemana = "Quarta", Aberto = true, HorarioAbertura = "08:00", HorarioFechamento = "22:00", TemIntervalo = false },
                new() { DiaSemana = "Quinta", Aberto = true, HorarioAbertura = "08:00", HorarioFechamento = "22:00", TemIntervalo = false },
                new() { DiaSemana = "Sexta", Aberto = true, HorarioAbertura = "08:00", HorarioFechamento = "23:00", TemIntervalo = false },
                new() { DiaSemana = "Sábado", Aberto = true, HorarioAbertura = "10:00", HorarioFechamento = "23:00", TemIntervalo = false },
                new() { DiaSemana = "Domingo", Aberto = true, HorarioAbertura = "10:00", HorarioFechamento = "22:00", TemIntervalo = false }
            };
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
