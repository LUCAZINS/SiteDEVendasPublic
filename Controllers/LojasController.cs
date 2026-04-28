using BackEndSite1.Context;
using BackEndSite1.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BackEndSite1.Controllers
{
    [ApiController]
    [Route("api")]
    public class LojasController : ControllerBase
    {
        private readonly OrganizadorContext _context;

        public LojasController(OrganizadorContext context)
        {
            _context = context;
        }

        [HttpGet("lojas/{slug}")]
        public async Task<IActionResult> GetLojaPorSlug(string slug)
        {
            var loja = await BuscarLojaAprovadaPorSlug(slug);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            return Ok(loja);
        }

        [HttpGet("produtos/{slug}")]
        public async Task<IActionResult> GetProdutosPorSlug(string slug)
        {
            var loja = await BuscarLojaAprovadaPorSlug(slug);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            var produtos = await _context.PRODUTOS
                .Where(x => x.EstabelecimentoId == loja.Id)
                .OrderBy(x => x.Categoria)
                .ThenBy(x => x.Nome)
                .ToListAsync();

            return Ok(produtos);
        }

        [HttpGet("pedidos/{slug}")]
        public async Task<IActionResult> GetPedidosPorSlug(string slug)
        {
            var loja = await BuscarLojaAprovadaPorSlug(slug);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            var pedidos = await _context.ItensCompra
                .Where(x => x.EstabelecimentoId == loja.Id)
                .OrderByDescending(x => x.Id)
                .ToListAsync();

            return Ok(pedidos);
        }

        [HttpGet("relatorios/{slug}")]
        public async Task<IActionResult> GetRelatoriosPorSlug(string slug)
        {
            var loja = await BuscarLojaAprovadaPorSlug(slug);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            var historico = await _context.HistoricoVendas
                .Where(x => x.EstabelecimentoId == loja.Id)
                .ToListAsync();

            var now = DateTime.UtcNow;
            var today = now.Date;
            var monthStart = new DateTime(now.Year, now.Month, 1);

            var vendasHoje = historico
                .Where(x => x.DataVenda.ToLocalTime().Date == today)
                .Sum(x => x.Quantidade * x.ValorUnitario);

            var vendasMes = historico
                .Where(x => x.DataVenda >= monthStart)
                .Sum(x => x.Quantidade * x.ValorUnitario);

            var pedidosTotal = historico.Count;
            var ticketMedio = pedidosTotal == 0 ? 0 : historico.Sum(x => x.Quantidade * x.ValorUnitario) / pedidosTotal;

            var produtoMaisVendido = historico
                .GroupBy(x => x.NomeProduto)
                .Select(group => new
                {
                    produto = group.Key,
                    quantidade = group.Sum(x => x.Quantidade)
                })
                .OrderByDescending(x => x.quantidade)
                .FirstOrDefault();

            return Ok(new
            {
                loja = new
                {
                    loja.Id,
                    loja.Nome,
                    loja.Slug,
                    loja.ImagemUrl,
                    loja.CorTema,
                    loja.TaxaEntrega
                },
                vendasHoje,
                vendasMes,
                pedidosTotal,
                ticketMedio,
                produtoMaisVendido
            });
        }

        private async Task<models.Estabelecimento?> BuscarLojaAprovadaPorSlug(string slug)
        {
            var normalized = SlugHelper.Generate(slug);

            var loja = await _context.estabelecimentos
                .FirstOrDefaultAsync(x => x.Slug == normalized && x.Status == models.EnumStatusEstabelecimento.Aprovado);

            if (loja == null)
            {
                return null;
            }

            if (string.IsNullOrWhiteSpace(loja.Slug))
            {
                loja.Slug = await GarantirSlugUnico(loja.Nome, loja.Id);
                await _context.SaveChangesAsync();
            }

            return loja;
        }

        private async Task<string> GarantirSlugUnico(string baseValue, int currentId)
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
    }
}
