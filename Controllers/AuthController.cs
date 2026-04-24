using BackEndSite1.Context;
using BackEndSite1.Dtos;
using BackEndSite1.models;
using BackEndSite1.Services;
using Google.Apis.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private static readonly string[] DefaultDevAdminEmails = ["lv998393623@gmail.com"];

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

                if (IsDevAdmin(payload.Email))
                {
                    return Ok(new LoginGoogleResponseDto
                    {
                        Mensagem = "Login DEV realizado com sucesso.",
                        TipoAcesso = EnumTipoAcesso.Dev,
                        EstabelecimentoId = null,
                        Email = payload.Email,
                        Nome = payload.Name,
                        ImagemUrl = payload.Picture,
                        StatusEstabelecimento = null,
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
                        Status = EnumStatusEstabelecimento.Pendente,
                        ConfiguracaoInicialConcluida = false
                    };

                    _context.estabelecimentos.Add(estabelecimento);
                    await _context.SaveChangesAsync();
                    estabelecimento.EstabelecimentoId = estabelecimento.Id;
                    await _context.SaveChangesAsync();
                }

                return Ok(new LoginGoogleResponseDto
                {
                    Mensagem = estabelecimento.Status == EnumStatusEstabelecimento.Aprovado
                        ? "Login Google realizado com sucesso."
                        : "Seu cadastro foi recebido e aguarda aprovacao do DEV.",
                    TipoAcesso = EnumTipoAcesso.Estabelecimento,
                    EstabelecimentoId = estabelecimento.Id,
                    Email = estabelecimento.Email,
                    Nome = estabelecimento.Nome,
                    ImagemUrl = estabelecimento.ImagemUrl,
                    StatusEstabelecimento = estabelecimento.Status,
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

            if (!IsDevAdmin(request.Email) || !string.Equals(request.Senha, configuredPassword, StringComparison.Ordinal))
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
                Email = request.Email.Trim(),
                Nome = "Administrador DEV",
                ImagemUrl = null,
                StatusEstabelecimento = null,
                PodeAcessarPainel = true,
                PrecisaConfiguracaoInicial = false
            });
        }

        [HttpPost("estabelecimento")]
        public async Task<IActionResult> PostEstabelecimento([FromForm] EstabelecimentoCreateDto request)
        {
            if (request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            if (string.IsNullOrWhiteSpace(request.Nome) || string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest("Nome e Email sao obrigatorios.");
            }

            var estabelecimento = new Estabelecimento
            {
                EstabelecimentoId = request.EstabelecimentoId,
                Nome = request.Nome,
                Email = request.Email,
                GoogleId = request.GoogleId,
                Telefone = request.Telefone,
                Endereco = request.Endereco,
                HorarioFuncionamento = request.HorarioFuncionamento,
                Status = EnumStatusEstabelecimento.Pendente,
                ConfiguracaoInicialConcluida = false
            };

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
            }

            _context.estabelecimentos.Add(estabelecimento);
            await _context.SaveChangesAsync();

            estabelecimento.EstabelecimentoId = estabelecimento.Id;
            await _context.SaveChangesAsync();

            return Ok(estabelecimento);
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
            estabelecimento.GoogleId = request.GoogleId;
            estabelecimento.Telefone = request.Telefone;
            estabelecimento.Endereco = request.Endereco;
            estabelecimento.HorarioFuncionamento = request.HorarioFuncionamento;

            if (request.Imagem != null && request.Imagem.Length > 0)
            {
                estabelecimento.ImagemUrl = await _cloudinaryService.UploadImagem(request.Imagem);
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

        private bool IsDevAdmin(string? email)
        {
            var normalized = NormalizeEmail(email);
            if (string.IsNullOrEmpty(normalized))
            {
                return false;
            }

            var configured = _configuration
                .GetSection("Authentication:DevAdminEmails")
                .Get<string[]>() ?? DefaultDevAdminEmails;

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
    }
}
