using System.Security.Cryptography;
using System.Text;
using BackEndSite1.Context;
using BackEndSite1.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClienteAuthController : ControllerBase
    {
        private readonly OrganizadorContext _context;

        public ClienteAuthController(OrganizadorContext context)
        {
            _context = context;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] ClienteLoginRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0 || string.IsNullOrWhiteSpace(request.EmailOuCpf) || string.IsNullOrWhiteSpace(request.Senha))
            {
                return BadRequest("Informe estabelecimento, e-mail/CPF e senha.");
            }

            var email = request.EmailOuCpf.Trim().ToLowerInvariant();
            var cliente = await _context.Cliente
                .FirstOrDefaultAsync(c => c.EstabelecimentoId == request.EstabelecimentoId && c.Email != null && c.Email.ToLower() == email);

            if (cliente == null || !VerifyPassword(request.Senha, cliente.SenhaHash))
            {
                return Unauthorized("E-mail ou senha invalidos.");
            }

            if (string.IsNullOrWhiteSpace(cliente.ClienteToken))
            {
                cliente.ClienteToken = Guid.NewGuid().ToString("N");
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                cliente.Id,
                cliente.EstabelecimentoId,
                cliente.Email,
                cliente.Nome,
                cliente.Telefone,
                cliente.Endereco,
                cliente.ClienteToken,
                cliente.Anonimo
            });
        }

        [HttpPost("criar")]
        public async Task<IActionResult> CriarPerfil([FromBody] ClienteCriarPerfilRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0 || string.IsNullOrWhiteSpace(request.EmailOuCpf) || string.IsNullOrWhiteSpace(request.Senha))
            {
                return BadRequest("Informe estabelecimento, e-mail/CPF e senha.");
            }

            var email = request.EmailOuCpf.Trim().ToLowerInvariant();
            var existente = await _context.Cliente
                .FirstOrDefaultAsync(c => c.EstabelecimentoId == request.EstabelecimentoId && c.Email != null && c.Email.ToLower() == email);

            if (existente != null)
            {
                return Conflict("Perfil ja existe. Use Entrar.");
            }

            var cliente = new Cliente
            {
                EstabelecimentoId = request.EstabelecimentoId,
                Email = email,
                Nome = string.IsNullOrWhiteSpace(request.Nome) ? (email.Contains('@') ? email.Split('@')[0] : "Cliente") : request.Nome.Trim(),
                Telefone = request.Telefone,
                SenhaHash = HashPassword(request.Senha),
                ClienteToken = Guid.NewGuid().ToString("N"),
                Anonimo = false,
                ModoCliente = EnumModoCliente.Retirada
            };

            _context.Cliente.Add(cliente);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                cliente.Id,
                cliente.EstabelecimentoId,
                cliente.Email,
                cliente.Nome,
                cliente.Telefone,
                cliente.Endereco,
                cliente.ClienteToken,
                cliente.Anonimo
            });
        }

        [HttpPost("anonimo")]
        public async Task<IActionResult> CriarAnonimo([FromBody] ClienteAnonimoRequest request)
        {
            if (request == null || request.EstabelecimentoId <= 0)
            {
                return BadRequest("Informe um estabelecimentoId valido.");
            }

            var token = Guid.NewGuid().ToString("N");
            var cliente = new Cliente
            {
                EstabelecimentoId = request.EstabelecimentoId,
                Email = $"anonimo-{token}@anonimo.local",
                Nome = "Cliente anonimo",
                SenhaHash = string.Empty,
                ClienteToken = token,
                Anonimo = true,
                ModoCliente = EnumModoCliente.Retirada
            };

            _context.Cliente.Add(cliente);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                cliente.Id,
                cliente.EstabelecimentoId,
                Email = string.Empty,
                cliente.Nome,
                cliente.Telefone,
                cliente.Endereco,
                cliente.ClienteToken,
                cliente.Anonimo
            });
        }

        private static string HashPassword(string password)
        {
            using var sha = SHA256.Create();
            return Convert.ToBase64String(sha.ComputeHash(Encoding.UTF8.GetBytes(password)));
        }

        private static bool VerifyPassword(string password, string hash)
        {
            return !string.IsNullOrWhiteSpace(hash)
                && string.Equals(HashPassword(password), hash, StringComparison.Ordinal);
        }
    }

    public class ClienteLoginRequest
    {
        public int EstabelecimentoId { get; set; }
        public string EmailOuCpf { get; set; } = string.Empty;
        public string Senha { get; set; } = string.Empty;
    }

    public class ClienteCriarPerfilRequest : ClienteLoginRequest
    {
        public string? Nome { get; set; }
        public string? Telefone { get; set; }
    }

    public class ClienteAnonimoRequest
    {
        public int EstabelecimentoId { get; set; }
    }
}
