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
        public async Task<IActionResult> GetLojaPorSlug(string slug, [FromQuery] int estabelecimentoId)
        {
            var loja = await BuscarLojaPorSlug(slug, estabelecimentoId);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            return Ok(new
            {
                loja.Id,
                loja.Nome,
                loja.Slug,
                loja.ImagemUrl,
                loja.LogoUrl,
                loja.BannerUrl,
                loja.CorTema,
                loja.TaxaEntrega,
                loja.Endereco,
                loja.Telefone,
                loja.StatusLoja,
                loja.StatusOnline
            });
        }

        [HttpGet("lojas/id/{estabelecimentoId}")]
        public async Task<IActionResult> GetLojaPorId(int estabelecimentoId)
        {
            var loja = await _context.estabelecimentos
                .FirstOrDefaultAsync(x => x.Id == estabelecimentoId);

            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            return Ok(MapLojaPublica(loja));
        }

        [HttpGet("produtos/{slug}")]
        public async Task<IActionResult> GetProdutosPorSlug(string slug, [FromQuery] int estabelecimentoId)
        {
            var loja = await BuscarLojaPorSlug(slug, estabelecimentoId);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            var produtos = await _context.PRODUTOS
                .Include(x => x.Tamanhos)
                .Where(x => x.EstabelecimentoId == loja.Id && x.Status == models.EnumStatusProduto.Ativo)
                .OrderBy(x => x.Categoria)
                .ThenBy(x => x.Nome)
                .ToListAsync();

            return Ok(produtos.Select(MapProdutoPublico));
        }

        [HttpGet("produtos/estabelecimento/{estabelecimentoId}")]
        public async Task<IActionResult> GetProdutosPorEstabelecimentoId(int estabelecimentoId)
        {
            var lojaExiste = await _context.estabelecimentos
                .AnyAsync(x => x.Id == estabelecimentoId);

            if (!lojaExiste)
            {
                return NotFound("Loja nao encontrada.");
            }

            var produtos = await _context.PRODUTOS
                .Include(x => x.Tamanhos)
                .Where(x => x.EstabelecimentoId == estabelecimentoId && x.Status == models.EnumStatusProduto.Ativo)
                .OrderBy(x => x.Categoria)
                .ThenBy(x => x.Nome)
                .ToListAsync();

            return Ok(produtos.Select(MapProdutoPublico));
        }

        [HttpGet("categorias/{slug}")]
        public async Task<IActionResult> GetCategoriasPorSlug(string slug, [FromQuery] int estabelecimentoId)
        {
            var loja = await BuscarLojaPorSlug(slug, estabelecimentoId);
            if (loja == null)
            {
                return NotFound("Loja nao encontrada.");
            }

            var categorias = await _context.CATEGORIAS
                .Where(x => x.EstabelecimentoId == loja.Id)
                .OrderBy(x => x.Nome)
                .Select(x => new
                {
                    x.Id,
                    x.Nome,
                    x.ImagemUrl
                })
                .ToListAsync();

            return Ok(categorias);
        }

        [HttpGet("categorias/estabelecimento/{estabelecimentoId}")]
        public async Task<IActionResult> GetCategoriasPorEstabelecimentoId(int estabelecimentoId)
        {
            var lojaExiste = await _context.estabelecimentos
                .AnyAsync(x => x.Id == estabelecimentoId);

            if (!lojaExiste)
            {
                return NotFound("Loja nao encontrada.");
            }

            var categorias = await _context.CATEGORIAS
                .Where(x => x.EstabelecimentoId == estabelecimentoId)
                .OrderBy(x => x.Nome)
                .Select(x => new
                {
                    x.Id,
                    x.Nome,
                    x.ImagemUrl
                })
                .ToListAsync();

            return Ok(categorias);
        }

        [HttpGet("pedidos/{slug}")]
        public async Task<IActionResult> GetPedidosPorSlug(string slug, [FromQuery] int estabelecimentoId)
        {
            var loja = await BuscarLojaPorSlug(slug, estabelecimentoId);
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
        public async Task<IActionResult> GetRelatoriosPorSlug(string slug, [FromQuery] int estabelecimentoId)
        {
            var loja = await BuscarLojaPorSlug(slug, estabelecimentoId);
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
                    loja.LogoUrl,
                    loja.BannerUrl,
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

        private async Task<models.Estabelecimento?> BuscarLojaPorSlug(string slug, int estabelecimentoId)
        {
            if (estabelecimentoId <= 0)
            {
                return null;
            }

            if (int.TryParse(slug, out var lojaId) && lojaId != estabelecimentoId)
            {
                return null;
            }

            var loja = await _context.estabelecimentos
                .FirstOrDefaultAsync(x => x.Id == estabelecimentoId);

            if (loja == null)
            {
                return null;
            }

            var normalized = SlugHelper.Generate(slug);
            var nomeSemEspaco = loja.Nome.Replace(" ", "", StringComparison.OrdinalIgnoreCase);
            var slugSemEspaco = slug.Replace(" ", "", StringComparison.OrdinalIgnoreCase);
            var correspondeAoEndereco = loja.Id.ToString() == slug
                || loja.Slug == normalized
                || string.Equals(nomeSemEspaco, slugSemEspaco, StringComparison.OrdinalIgnoreCase);

            if (!correspondeAoEndereco)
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

        private static object MapLojaPublica(models.Estabelecimento loja)
        {
            return new
            {
                loja.Id,
                loja.Nome,
                loja.Slug,
                loja.ImagemUrl,
                loja.LogoUrl,
                loja.BannerUrl,
                loja.CorTema,
                loja.TaxaEntrega,
                loja.Endereco,
                loja.Telefone,
                loja.StatusLoja,
                loja.StatusOnline
            };
        }

        private static object MapProdutoPublico(models.PRODUTOS produto)
        {
            return new
            {
                produto.Id,
                produto.EstabelecimentoId,
                produto.Categoria,
                produto.Nome,
                produto.Descricao,
                produto.PrecoDeVenda,
                produto.Quantidade,
                produto.Status,
                produto.ImagemUrl,
                Tamanhos = produto.Tamanhos.Select(t => new
                {
                    t.Id,
                    t.Nome,
                    t.ConsumoQuantidade,
                    t.UnidadeMedida,
                    PrecoDeVenda = t.PrecoDeVenda ?? produto.PrecoDeVenda
                })
            };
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
