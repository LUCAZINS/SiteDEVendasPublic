using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using BackEndSite1.Services;
using Google.Apis.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private static readonly string[] DefaultDevEmails = ["lv998393623@gmail.com"];

        private readonly OrganizadorContext _context;
        private readonly IConfiguration _configuration;
        private readonly CloudinaryService _cloudinaryService;

        public AuthController(
            OrganizadorContext context,
            IConfiguration configuration,
            CloudinaryService cloudinaryService)
        {
            _context = context;
            _configuration = configuration;
            _cloudinaryService = cloudinaryService;
        }

        [HttpPost("google")]
        public async Task<IActionResult> LoginGoogle([FromBody] GoogleLoginRequest request)
        {
            try
            {
                var clientId = _configuration["Authentication:Google:ClientId"];
                var settings = new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = new[] { clientId }
                };

                var payload = await GoogleJsonWebSignature.ValidateAsync(request.Token, settings);

                if (IsDevUser(payload.Email))
                {
                    return Ok(new LoginGoogleResponseDto
                    {
                        Mensagem = "Login DEV realizado com sucesso.",
                        TipoAcesso = EnumTipoAcesso.Dev,
                        EstabelecimentoId = null,
                        Slug = null,
                        Email = payload.Email,
                        Nome = payload.Name,
                        ImagemUrl = payload.Picture,
                        StatusEstabelecimento = null,
                        TipoAcessoPermitido = EnumTipoAcesso.Dev,
                        TemDelivery = true,
                        TemDashboard = true,
                        TemCliente = true,
                        TemPagamentoAutomatico = true,
                        PodeAcessarPainel = true,
                        PrecisaConfiguracaoInicial = false
                    });
                }

                var estabelecimento = await _context.estabelecimentos
                    .FirstOrDefaultAsync(x => x.Email == payload.Email);

                if (estabelecimento == null)
                {
                    estabelecimento = new Estabelecimento
                    {
                        Nome = payload.Name,
                        Email = payload.Email,
                        GoogleId = payload.Subject,
                        ImagemUrl = payload.Picture,
                        CorTema = "#7bdff2",
                        TaxaEntrega = 0,
                        TipoAcessoPermitido = EnumTipoAcesso.Estabelecimento,
                        TemDelivery = true,
                        TemDashboard = true,
                        TemCliente = true,
                        TemPagamentoAutomatico = false,
                        Status = EnumStatusEstabelecimento.Pendente,
                        ConfiguracaoInicialConcluida = false
                    };

                    _context.estabelecimentos.Add(estabelecimento);
                    await _context.SaveChangesAsync();
                    estabelecimento.EstabelecimentoId = estabelecimento.Id;
                    estabelecimento.Slug = await EnsureUniqueSlugAsync(estabelecimento.Nome, estabelecimento.Id);
                    await _context.SaveChangesAsync();
                }
                else if (string.IsNullOrWhiteSpace(estabelecimento.Slug))
                {
                    estabelecimento.Slug = await EnsureUniqueSlugAsync(estabelecimento.Nome, estabelecimento.Id);
                    await _context.SaveChangesAsync();
                }

                return Ok(new LoginGoogleResponseDto
                {
                    Mensagem = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado
                        ? "Login Google realizado com sucesso."
                        : "Seu cadastro foi recebido e aguarda aprovacao do DEV.",
                    TipoAcesso = EnumTipoAcesso.Estabelecimento,
                    EstabelecimentoId = estabelecimento.Id,
                        Slug = estabelecimento.Slug,
                    Email = estabelecimento.Email,
                    Nome = estabelecimento.Nome,
                    ImagemUrl = estabelecimento.LogoUrl ?? estabelecimento.ImagemUrl,
                    StatusEstabelecimento = estabelecimento.Status,
                    TipoAcessoPermitido = estabelecimento.TipoAcessoPermitido,
                    TemDelivery = estabelecimento.TemDelivery,
                    TemDashboard = estabelecimento.TemDashboard,
                    TemCliente = estabelecimento.TemCliente,
                    TemPagamentoAutomatico = estabelecimento.TemPagamentoAutomatico,
                    PodeAcessarPainel = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado,
                    PrecisaConfiguracaoInicial = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado && !estabelecimento.ConfiguracaoInicialConcluida
                });
            }
            catch
            {
                return BadRequest(new LoginGoogleResponseDto
                {
                    Mensagem = "Token Google invalido",
                    PodeAcessarPainel = false
                });
            }
        }

        [HttpPost("dev-login")]
        public IActionResult LoginDevManual([FromBody] DevManualLoginRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Senha))
            {
                return BadRequest(new LoginGoogleResponseDto
                {
                    Mensagem = "Informe email e senha.",
                    PodeAcessarPainel = false
                });
            }

            var configuredPassword = _configuration["Authentication:DevManualPassword"];
            if (string.IsNullOrWhiteSpace(configuredPassword))
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new LoginGoogleResponseDto
                {
                    Mensagem = "Senha manual DEV nao configurada no servidor.",
                    PodeAcessarPainel = false
                });
            }

            if (!IsDevUser(request.Email) || !string.Equals(request.Senha, configuredPassword, StringComparison.Ordinal))
            {
                return Unauthorized(new LoginGoogleResponseDto
                {
                    Mensagem = "Credenciais DEV invalidas.",
                    PodeAcessarPainel = false
                });
            }

            return Ok(new LoginGoogleResponseDto
            {
                Mensagem = "Login DEV manual realizado com sucesso.",
                TipoAcesso = EnumTipoAcesso.Dev,
                EstabelecimentoId = null,
                Slug = null,
                Email = request.Email.Trim(),
                Nome = "Administrador DEV",
                ImagemUrl = null,
                StatusEstabelecimento = null,
                TipoAcessoPermitido = EnumTipoAcesso.Dev,
                TemDelivery = true,
                TemDashboard = true,
                TemCliente = true,
                TemPagamentoAutomatico = true,
                PodeAcessarPainel = true,
                PrecisaConfiguracaoInicial = false
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> LoginEstabelecimento([FromBody] EstabelecimentoLoginRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Senha))
            {
                return BadRequest(new LoginGoogleResponseDto
                {
                    Mensagem = "Informe email e senha.",
                    PodeAcessarPainel = false
                });
            }

            var email = request.Email.Trim().ToLowerInvariant();
            var estabelecimento = await _context.estabelecimentos
                .FirstOrDefaultAsync(x => x.Email.ToLower() == email);

            if (estabelecimento == null || !VerifyPassword(request.Senha, estabelecimento.SenhaHash))
            {
                return Unauthorized(new LoginGoogleResponseDto
                {
                    Mensagem = "E-mail ou senha inválidos.",
                    PodeAcessarPainel = false
                });
            }

            return Ok(new LoginGoogleResponseDto
            {
                Mensagem = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado
                    ? "Login realizado com sucesso."
                    : "Seu cadastro foi recebido e aguarda aprovação do DEV.",
                TipoAcesso = EnumTipoAcesso.Estabelecimento,
                EstabelecimentoId = estabelecimento.Id,
                Slug = estabelecimento.Slug,
                Email = estabelecimento.Email,
                Nome = estabelecimento.Nome,
                ImagemUrl = estabelecimento.LogoUrl ?? estabelecimento.ImagemUrl,
                StatusEstabelecimento = estabelecimento.Status,
                TipoAcessoPermitido = estabelecimento.TipoAcessoPermitido,
                TemDelivery = estabelecimento.TemDelivery,
                TemDashboard = estabelecimento.TemDashboard,
                TemCliente = estabelecimento.TemCliente,
                TemPagamentoAutomatico = estabelecimento.TemPagamentoAutomatico,
                PodeAcessarPainel = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado,
                PrecisaConfiguracaoInicial = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado && !estabelecimento.ConfiguracaoInicialConcluida
            });
        }

        [HttpPost("estabelecimento")]
        public async Task<IActionResult> PostEstabelecimento([FromForm] EstabelecimentoCreateDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Nome) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Senha))
            {
                return BadRequest("Nome, Email e Senha sao obrigatorios.");
            }

            var estabelecimento = new Estabelecimento
            {
                EstabelecimentoId = request.EstabelecimentoId,
                Nome = request.Nome,
                Email = request.Email,
                Documento = request.Documento,
                GoogleId = request.GoogleId,
                SenhaHash = HashPassword(request.Senha),
                CorTema = string.IsNullOrWhiteSpace(request.CorTema) ? "#7bdff2" : request.CorTema,
                TaxaEntrega = request.TaxaEntrega,
                Telefone = request.Telefone,
                Endereco = request.Endereco,
                HorarioInicio = request.HorarioInicio,
                HorarioFim = request.HorarioFim,
                HorarioFuncionamento = BuildHorarioFuncionamento(request.HorarioInicio, request.HorarioFim, request.HorarioFuncionamento),
                TipoAcessoPermitido = request.TipoAcessoPermitido ?? EnumTipoAcesso.Estabelecimento,
                TemDelivery = request.TemDelivery ?? true,
                TemDashboard = request.TemDashboard ?? true,
                TemCliente = request.TemCliente ?? true,
                TemPagamentoAutomatico = request.TemPagamentoAutomatico ?? false,
                Status = EnumStatusEstabelecimento.Pendente,
                ConfiguracaoInicialConcluida = false
            };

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

            _context.estabelecimentos.Add(estabelecimento);
            await _context.SaveChangesAsync();

            estabelecimento.EstabelecimentoId = estabelecimento.Id;
            estabelecimento.Slug = await EnsureUniqueSlugAsync(
                string.IsNullOrWhiteSpace(request.Slug) ? estabelecimento.Nome : request.Slug,
                estabelecimento.Id);
            await _context.SaveChangesAsync();

            return Ok(estabelecimento);
        }

        private static string HashPassword(string password)
        {
            if (string.IsNullOrWhiteSpace(password))
            {
                return string.Empty;
            }

            using var sha = SHA256.Create();
            var hash = sha.ComputeHash(Encoding.UTF8.GetBytes(password));
            return Convert.ToBase64String(hash);
        }

        private static bool VerifyPassword(string password, string hash)
        {
            if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(hash))
            {
                return false;
            }

            return string.Equals(HashPassword(password), hash, StringComparison.Ordinal);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Estabelecimento>> GetEstabelecimento(int id)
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

            return Ok(estabelecimento);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> PutEstabelecimento(int id, [FromForm] EstabelecimentoCreateDto request)
        {
            if (id <= 0)
            {
                return BadRequest("Informe um id valido.");
            }

            if (request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (id != request.EstabelecimentoId)
            {
                return BadRequest("Id nao corresponde ao estabelecimentoId.");
            }

            if (string.IsNullOrWhiteSpace(request.Nome) || string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest("Nome e Email sao obrigatorios.");
            }

            var estabelecimento = await _context.estabelecimentos.FindAsync(id);
            if (estabelecimento == null)
            {
                return NotFound("Estabelecimento nao encontrado.");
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
            estabelecimento.TipoAcessoPermitido = request.TipoAcessoPermitido ?? estabelecimento.TipoAcessoPermitido;
            estabelecimento.TemDelivery = request.TemDelivery ?? estabelecimento.TemDelivery;
            estabelecimento.TemDashboard = request.TemDashboard ?? estabelecimento.TemDashboard;
            estabelecimento.TemCliente = request.TemCliente ?? estabelecimento.TemCliente;
            estabelecimento.TemPagamentoAutomatico = request.TemPagamentoAutomatico ?? estabelecimento.TemPagamentoAutomatico;

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
            }

            if (request.RemoverLogo)
            {
                estabelecimento.LogoUrl = null;
                estabelecimento.ImagemUrl = null;
            }
            else if (request.Logo != null && request.Logo.Length > 0)
            {
                estabelecimento.LogoUrl = await _cloudinaryService.UploadImagem(request.Logo);
                estabelecimento.ImagemUrl = estabelecimento.LogoUrl;
            }

            if (request.RemoverBanner)
            {
                estabelecimento.BannerUrl = null;
            }
            else if (request.Banner != null && request.Banner.Length > 0)
            {
                estabelecimento.BannerUrl = await _cloudinaryService.UploadImagem(request.Banner);
            }

            _context.Entry(estabelecimento).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(estabelecimento);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEstabelecimento(int id)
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
